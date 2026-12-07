// Provides deterministic quote normalization, evidence verification, 8-field extraction, and highlight segmentation.
import type {
  AnalysisResult,
  BriefSection,
  ChecklistItem,
  ConfirmedItem,
  MissingItem,
  Question,
  UnclearItem,
} from "../types/analysis";

export type ReadinessSummary = {
  score: number;
  label: "Not Ready" | "Needs Clarification" | "Ready";
  tone: "red" | "yellow" | "green";
};

/** Information-completeness indicator: 100 - (Missing * 10) - (Unclear * 5), clamped to 5-98. */
export function calculateReadinessScore(result: AnalysisResult): ReadinessSummary {
  const raw = 100 - result.missing.length * 10 - result.unclear.length * 5;
  const score = Math.max(5, Math.min(98, raw));
  if (score < 50) {
    return { score, label: "Not Ready", tone: "red" };
  }
  if (score < 80) {
    return { score, label: "Needs Clarification", tone: "yellow" };
  }
  return { score, label: "Ready", tone: "green" };
}

export function normalize(s: string): string {
  return s.toLowerCase().trim().replace(/\s+/g, " ");
}

export function verifyQuote(quote: string, original: string): boolean {
  const normQuote = normalize(quote);
  if (!normQuote) return false;
  return normalize(original).includes(normQuote);
}

/** Rejects any Confirmed item whose quote fails verifyQuote() and moves it to Unclear for human review. */
export function enforceEvidenceVerification(
  result: AnalysisResult,
  originalRequest: string,
): AnalysisResult {
  const verifiedConfirmed: ConfirmedItem[] = [];
  const rejectedUnclear: UnclearItem[] = [];
  const rejectedIds = new Set<string>();
  const warnings = [...result.warnings];

  for (const item of result.confirmed) {
    if (verifyQuote(item.evidence_quote, originalRequest)) {
      verifiedConfirmed.push(item);
    } else {
      rejectedIds.add(item.id);
      rejectedUnclear.push({
        id: `U_VER_${rejectedUnclear.length + 1}`,
        field: item.field,
        original_phrase: item.evidence_quote,
        explanation: "Quote not found in original, needs human review.",
        evidence_quote: item.evidence_quote,
      });
      warnings.push(
        `Rejected confirmed item "${item.field}" because its quotation could not be verified.`,
      );
    }
  }

  const filteredBrief: BriefSection[] = result.brief
    .map((section) => ({
      ...section,
      requirement_ids: section.requirement_ids.filter((id) => !rejectedIds.has(id)),
    }))
    .filter((section) => section.requirement_ids.length > 0);

  const filteredChecklist: ChecklistItem[] = result.checklist.filter(
    (item) => !rejectedIds.has(item.requirement_id),
  );

  return {
    ...result,
    confirmed: verifiedConfirmed,
    unclear: [...result.unclear, ...rejectedUnclear],
    brief: filteredBrief,
    checklist: filteredChecklist,
    warnings,
  };
}

export const EIGHT_FIELDS: Array<{ key: string; label: string; question: string }> = [
  { key: "project_overview", label: "Project overview", question: "What is the main purpose and type of this project?" },
  { key: "pages_and_deliverables", label: "Pages and deliverables", question: "How many pages are required?" },
  { key: "features_and_functionalities", label: "Features and functionalities", question: "Which features should be included?" },
  { key: "budget", label: "Budget", question: "What is the exact project budget?" },
  { key: "timeline_and_deadlines", label: "Timeline and deadlines", question: "What is the expected deadline?" },
  { key: "technology_preferences", label: "Technology preferences", question: "Any preferred technology?" },
  { key: "content_responsibilities", label: "Content responsibilities", question: "Who will provide text and images?" },
  { key: "project_constraints", label: "Project constraints", question: "What will you consider as project done?" },
];

const VAGUE_WORDS: Array<{ word: string; field: string; reason: string; question: string }> = [
  {
    word: "modern",
    field: "project_overview",
    reason: "Modern is subjective. Minimalist, corporate, dark-mode or animated?",
    question: "What design style do you mean by modern (minimalist, corporate, dark-mode)?",
  },
  {
    word: "quickly",
    field: "timeline_and_deadlines",
    reason: "No exact date. Is it 3 days, 1 week or 2 weeks?",
    question: "What is the expected deadline?",
  },
  {
    word: "fast",
    field: "timeline_and_deadlines",
    reason: "No exact date. Is it 3 days, 1 week or 2 weeks?",
    question: "What is the expected deadline?",
  },
  {
    word: "soon",
    field: "timeline_and_deadlines",
    reason: "No exact date. Is it 3 days, 1 week or 2 weeks?",
    question: "What is the expected deadline?",
  },
  {
    word: "asap",
    field: "timeline_and_deadlines",
    reason: "No exact date. Is it 3 days, 1 week or 2 weeks?",
    question: "What is the expected deadline?",
  },
  {
    word: "limited",
    field: "budget",
    reason: "No exact amount. Need exact budget range.",
    question: "What is the exact project budget?",
  },
  {
    word: "cheap",
    field: "budget",
    reason: "No exact amount. Need exact budget range.",
    question: "What is the exact project budget?",
  },
  {
    word: "good",
    field: "project_overview",
    reason: "Subjective word. Need specific reference.",
    question: "Can you share specific examples or references for what you consider good?",
  },
  {
    word: "nice",
    field: "project_overview",
    reason: "Subjective word. Need specific reference.",
    question: "Can you share specific examples or references?",
  },
  {
    word: "premium",
    field: "project_overview",
    reason: "Subjective word. Need specific reference.",
    question: "What specific visual or functional qualities define premium for this project?",
  },
  {
    word: "simple",
    field: "project_overview",
    reason: "Subjective word. Need specific reference.",
    question: "Which specific features or pages should be kept minimal?",
  },
  {
    word: "attractive",
    field: "project_overview",
    reason: "Subjective word. Need specific reference.",
    question: "What design references or brand guidelines should be followed?",
  },
  {
    word: "user-friendly",
    field: "project_constraints",
    reason: "Subjective word. Need specific usability or accessibility criteria.",
    question: "What specific usability or device requirements are needed?",
  },
  {
    word: "responsive",
    field: "project_constraints",
    reason: "Subjective scope unless target screen sizes or breakpoints are specified.",
    question: "Which devices and screen sizes must be supported?",
  },
];

const FIELD_PATTERNS: Array<{ field: string; label: string; patterns: RegExp[]; requirementPrefix: string }> = [
  {
    field: "project_overview",
    label: "Project overview",
    patterns: [/\b(portfolio|bakery|photography|e-?commerce|blog|landing page|dashboard)\b/i],
    requirementPrefix: "Project domain/type stated",
  },
  {
    field: "pages_and_deliverables",
    label: "Pages and deliverables",
    patterns: [/\b\d+-page\b[^.,;\n]*/i, /\bpages?:\s*[^.\n]+/i],
    requirementPrefix: "Pages/deliverables specified",
  },
  {
    field: "features_and_functionalities",
    label: "Features and functionalities",
    patterns: [/\b(contact form|whatsapp(?:\s+button)?|online\s+booking|payment|menu|gallery|checkout)\b/i],
    requirementPrefix: "Requested feature",
  },
  {
    field: "budget",
    label: "Budget",
    patterns: [/\b(?:rs\.?|inr|\$|€|£)\s*\d[\d,]*(?:\s*k)?\b/i, /\bbudget\s+(?:is\s+)?(?:rs\.?|inr|\$|€|£)?\s*\d[\d,]*/i],
    requirementPrefix: "Budget stated",
  },
  {
    field: "timeline_and_deadlines",
    label: "Timeline and deadlines",
    patterns: [/\b\d+\s+(?:days?|weeks?|months?)\b/i, /\b(?:dec|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov)[a-z]*\s+\d{1,2}\b/i, /\bbefore\s+christmas\b/i],
    requirementPrefix: "Deadline/timeline stated",
  },
  {
    field: "technology_preferences",
    label: "Technology preferences",
    patterns: [/\b(wordpress|shopify|webflow|wix|squarespace)\b/i, /\btech:\s*[^.\n]+/i],
    requirementPrefix: "Technology preference stated",
  },
  {
    field: "content_responsibilities",
    label: "Content responsibilities",
    patterns: [/\b(?:client\s+will\s+provide|will\s+provide)\s+[^.\n]+/i],
    requirementPrefix: "Content responsibility stated",
  },
  {
    field: "project_constraints",
    label: "Project constraints",
    patterns: [/\b(?:must\s+not|do\s+not\s+include|no\s+mobile\s+app|accessibility|wcag)\b[^.\n]*/i],
    requirementPrefix: "Project constraint stated",
  },
];

/** Deterministic 8-field Quote-or-Flag analyzer with strict verifyQuote() checking. */
export function extractAndVerifyLocal(originalRequest: string): AnalysisResult {
  const confirmed: ConfirmedItem[] = [];
  const unclear: UnclearItem[] = [];
  const confirmedFields = new Set<string>();

  for (const spec of FIELD_PATTERNS) {
    for (const pattern of spec.patterns) {
      const match = pattern.exec(originalRequest);
      if (match && match[0]) {
        const quote = match[0].trim();
        if (verifyQuote(quote, originalRequest)) {
          confirmedFields.add(spec.field);
          confirmed.push({
            id: `C${confirmed.length + 1}`,
            field: spec.field,
            requirement: `${spec.requirementPrefix}: ${quote}`,
            evidence_quote: quote,
          });
          break;
        }
      }
    }
  }

  const seenVague = new Set<string>();
  const lower = originalRequest.toLowerCase();
  for (const entry of VAGUE_WORDS) {
    const regex = new RegExp(`\\b${entry.word}\\b`, "i");
    const match = regex.exec(originalRequest);
    if (match && !seenVague.has(entry.word) && lower.includes(entry.word)) {
      seenVague.add(entry.word);
      unclear.push({
        id: `U${unclear.length + 1}`,
        field: entry.field,
        original_phrase: match[0],
        explanation: entry.reason,
        evidence_quote: match[0],
      });
    }
  }

  const missing: MissingItem[] = [];
  for (const field of EIGHT_FIELDS) {
    if (!confirmedFields.has(field.key)) {
      missing.push({
        id: `M${missing.length + 1}`,
        field: field.key,
        label: field.label,
        status: "not_stated",
      });
    }
  }

  const brief: BriefSection[] = confirmed.map((c) => ({
    title: EIGHT_FIELDS.find((f) => f.key === c.field)?.label ?? c.field,
    requirement_ids: [c.id],
  }));

  const checklist: ChecklistItem[] = confirmed.map((c, idx) => ({
    id: `K${idx + 1}`,
    text: `Verify delivery of: ${c.requirement}`,
    requirement_id: c.id,
  }));

  const questions: Question[] = [];
  const seenQuestions = new Set<string>();

  for (const u of unclear) {
    const spec = VAGUE_WORDS.find((v) => v.word === u.original_phrase.toLowerCase());
    const text = spec?.question ?? `Please clarify "${u.original_phrase}".`;
    if (!seenQuestions.has(text)) {
      seenQuestions.add(text);
      questions.push({
        id: `Q${questions.length + 1}`,
        text,
        priority: "high",
        linked_item_ids: [u.id],
      });
    }
  }

  for (const m of missing) {
    const spec = EIGHT_FIELDS.find((f) => f.key === m.field);
    const text = spec?.question ?? `Please specify ${m.label.toLowerCase()}.`;
    if (!seenQuestions.has(text)) {
      seenQuestions.add(text);
      questions.push({
        id: `Q${questions.length + 1}`,
        text,
        priority: "medium",
        linked_item_ids: [m.id],
      });
    }
  }

  return enforceEvidenceVerification(
    {
      confirmed,
      unclear,
      missing,
      brief,
      checklist,
      questions: questions.slice(0, 8),
      warnings: [],
    },
    originalRequest,
  );
}

export type HighlightSegment = {
  text: string;
  kind: "plain" | "confirmed" | "unclear";
};

/** Splits original text into safe non-overlapping segments for <mark> evidence highlighting. */
export function buildHighlightedSegments(
  originalText: string,
  result: AnalysisResult,
): HighlightSegment[] {
  if (!originalText) return [];

  const ranges: Array<{ start: number; end: number; kind: "confirmed" | "unclear" }> = [];
  const lowerSource = originalText.toLowerCase();

  for (const item of result.confirmed) {
    const idx = lowerSource.indexOf(item.evidence_quote.toLowerCase());
    if (idx !== -1) {
      ranges.push({ start: idx, end: idx + item.evidence_quote.length, kind: "confirmed" });
    }
  }

  for (const item of result.unclear) {
    const idx = lowerSource.indexOf(item.evidence_quote.toLowerCase());
    if (idx !== -1) {
      ranges.push({ start: idx, end: idx + item.evidence_quote.length, kind: "unclear" });
    }
  }

  ranges.sort((a, b) => a.start - b.start);

  const segments: HighlightSegment[] = [];
  let cursor = 0;

  for (const range of ranges) {
    if (range.start < cursor) continue;
    if (range.start > cursor) {
      segments.push({ text: originalText.slice(cursor, range.start), kind: "plain" });
    }
    segments.push({ text: originalText.slice(range.start, range.end), kind: "unclear" === range.kind ? "unclear" : "confirmed" });
    cursor = range.end;
  }

  if (cursor < originalText.length) {
    segments.push({ text: originalText.slice(cursor), kind: "plain" });
  }

  return segments;
}
