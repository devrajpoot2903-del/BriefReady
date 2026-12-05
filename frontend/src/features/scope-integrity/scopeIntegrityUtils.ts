/** Evidence helpers for exclusion candidates, estimate review, and discussion packets. */

import type { AnalysisResult } from "../../types/analysis";
import type {
  ScopeChangeDecision,
  ScopeChangeResponse,
} from "../../types/scopeChange";

export type ComparisonBasis = "original" | "previous";
export type DecisionMap = Record<string, ScopeChangeDecision | undefined>;

export interface TimelineEntry {
  id: string;
  basis: ComparisonBasis;
  sourceLabel: string;
  sourceText: string;
  followUp: string;
  result: ScopeChangeResponse;
}

export interface ExclusionCandidate {
  id: string;
  quote: string;
}

export interface EstimateReviewItem {
  key: string;
  kind: "confirmed" | "unclear" | "missing";
  label: string;
  detail: string;
  quote?: string;
}

const ESTIMATE_FIELDS = new Set([
  "project_type",
  "project_goal",
  "pages_and_features",
  "target_users",
  "content",
  "timeline",
  "budget",
  "technical_constraints",
  "integrations",
  "acceptance_criteria",
]);

const FIELD_LABELS: Record<string, string> = {
  project_type: "Project type",
  project_goal: "Project goal",
  pages_and_features: "Pages and features",
  target_users: "Target users",
  content: "Content responsibility",
  timeline: "Timeline",
  budget: "Budget",
  technical_constraints: "Technical constraints",
  integrations: "Integrations",
  acceptance_criteria: "Definition of completion",
};

const EXCLUSION_CUES = [
  /\b(?:do not|don't|does not|doesn't|will not|won't|must not|mustn't|should not|shouldn't|never)\s+(?:include|add|build|provide|support|use|implement|integrate|enable|need|want|require)\b/i,
  /\b(?:not included|not in scope|out of scope|excluded|exclude from scope)\b/i,
  /\bno\s+(?:online\s+)?(?:payments?|checkout|login|authentication|accounts?|analytics|tracking|cookies?|integrations?|uploads?|subscriptions?|notifications?|forms?|database)\b/i,
];

export function decisionKey(entryId: string, findingId: string): string {
  return `${entryId}:${findingId}`;
}

/** Finds common exclusion phrases as review candidates; this detector is not exhaustive. */
export function findExclusionCandidates(source: string): ExclusionCandidate[] {
  const candidates: ExclusionCandidate[] = [];
  const seen = new Set<string>();
  const clausePattern = /[^.!?;\n]+[.!?;]?/g;
  let match: RegExpExecArray | null;

  while ((match = clausePattern.exec(source)) !== null) {
    const quote = match[0].trim();

    if (
      quote &&
      !seen.has(quote) &&
      EXCLUSION_CUES.some((cue) => cue.test(quote))
    ) {
      seen.add(quote);
      candidates.push({ id: `E${candidates.length + 1}`, quote });
    }
  }

  return candidates;
}

/** Links only exact, overlapping source quotations from original-based conflict findings. */
export function quoteLinkedConflicts(
  exclusionQuote: string,
  entries: TimelineEntry[],
) {
  return entries.flatMap((entry) => {
    if (entry.basis !== "original") return [];

    return entry.result.findings
      .filter(
        (finding) =>
          finding.kind === "possible_conflict" &&
          finding.original_quote !== null &&
          (exclusionQuote.includes(finding.original_quote) ||
            finding.original_quote.includes(exclusionQuote)),
      )
      .map((finding) => ({ entry, finding }));
  });
}

function fieldLabel(field: string): string {
  return FIELD_LABELS[field] ?? field.replaceAll("_", " ");
}

export function getEstimateReviewItems(
  analysis: AnalysisResult,
): EstimateReviewItem[] {
  const items: EstimateReviewItem[] = [];

  for (const item of analysis.confirmed) {
    if (!ESTIMATE_FIELDS.has(item.field)) continue;
    items.push({
      key: `confirmed:${item.id}`,
      kind: "confirmed",
      label: fieldLabel(item.field),
      detail: item.requirement,
      quote: item.evidence_quote,
    });
  }

  for (const item of analysis.unclear) {
    if (!ESTIMATE_FIELDS.has(item.field)) continue;
    items.push({
      key: `unclear:${item.id}`,
      kind: "unclear",
      label: `${fieldLabel(item.field)} — “${item.original_phrase}”`,
      detail: item.explanation,
      quote: item.evidence_quote,
    });
  }

  for (const item of analysis.missing) {
    if (!ESTIMATE_FIELDS.has(item.field)) continue;
    items.push({
      key: `missing:${item.id}`,
      kind: "missing",
      label: item.label,
      detail: "Not stated in the original request.",
    });
  }

  return items;
}

/** Builds copyable discussion text; it does not claim client approval or send anything. */
export function buildClientDecisionPacket(
  originalRequest: string,
  analysis: AnalysisResult,
  entries: TimelineEntry[],
  decisions: DecisionMap,
): string {
  const lines = [
    "BRIEFREADY — CLIENT DISCUSSION PACKET (DRAFT)",
    "For discussion only. This packet does not show client approval.",
    "",
    "ORIGINAL REQUEST",
    originalRequest,
    "",
    "INITIAL ANALYSIS — REVIEW AGAINST THE SOURCE",
  ];

  if (analysis.confirmed.length === 0) {
    lines.push("No confirmed items were returned.");
  } else {
    for (const item of analysis.confirmed) {
      lines.push(`- Draft wording: ${item.requirement}`);
      lines.push(`  Source quote: “${item.evidence_quote}”`);
      lines.push("  Review status: AI-classified as confirmed; human review required.");
    }
  }

  if (analysis.unclear.length > 0) {
    lines.push("", "UNCLEAR ITEMS");
    for (const item of analysis.unclear) {
      lines.push(`- ${item.field}: “${item.original_phrase}”`);
      lines.push(`  Source quote: “${item.evidence_quote}”`);
      lines.push(`  Explanation for review: ${item.explanation}`);
    }
  }

  if (analysis.missing.length > 0) {
    lines.push("", "NOT STATED IN THE ORIGINAL REQUEST");
    for (const item of analysis.missing) {
      lines.push(`- ${item.label}: Not stated — no source quote.`);
    }
  }

  if (analysis.questions.length > 0) {
    lines.push("", "SUGGESTED QUESTIONS — REVIEW BEFORE SENDING");
    for (const question of analysis.questions) {
      lines.push(`- [${question.priority}] ${question.text}`);
    }
  }

  if (entries.length === 0) {
    lines.push("", "FOLLOW-UP TIMELINE", "No follow-ups have been compared.");
  }

  for (const entry of entries) {
    lines.push(
      "",
      `${entry.id} — FOLLOW-UP`,
      `Compared against: ${entry.sourceLabel}`,
      entry.followUp,
    );

    if (entry.result.findings.length === 0) {
      lines.push(
        "No candidate findings returned. This does not prove there is no scope change.",
      );
    }

    for (const finding of entry.result.findings) {
      const decision = decisions[decisionKey(entry.id, finding.id)];
      const decisionText =
        decision === "include"
          ? "Selected for a working draft only; pending client confirmation."
          : decision === "ask"
            ? "Selected for client clarification."
            : decision === "leave_out"
              ? "Left out of this draft; this does not mean the client rejected it."
              : "Awaiting freelancer review.";

      lines.push(`- ${finding.kind.replaceAll("_", " ")}`);
      if (finding.original_quote) {
        lines.push(`  Earlier source (${entry.sourceLabel}): “${finding.original_quote}”`);
      }
      lines.push(`  Follow-up source: “${finding.follow_up_quote}”`);
      lines.push(`  Interpretation for review: ${finding.explanation}`);
      lines.push(`  Suggested question: ${finding.question}`);
      lines.push(`  Freelancer decision: ${decisionText}`);
    }

    for (const warning of entry.result.warnings) {
      lines.push(`  Warning: ${warning}`);
    }
  }

  return lines.join("\n");
}
