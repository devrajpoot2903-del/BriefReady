// Provides quote normalization, evidence verification, highlighting, readiness scoring, and local rule-based extraction.
import type {
  AnalysisResult,
  BriefSection,
  ChecklistItem,
  ConfirmedItem,
  MissingItem,
  Question,
  UnclearItem,
} from "../types/analysis";

export type HighlightSegment = {
  text: string;
  kind: "plain" | "confirmed" | "unclear";
};

export type ReadinessSummary = {
  score: number;
  label: string;
  tone: "red" | "amber" | "green";
};

type FieldDefinition = {
  field: string;
  label: string;
  defaultQuestion: string;
  priority: "high" | "medium" | "low";
};

export const FIELD_CATALOGUE: FieldDefinition[] = [
  {
    field: "project_overview",
    label: "Project overview",
    defaultQuestion: "What is the main purpose and target audience of the project?",
    priority: "high",
  },
  {
    field: "pages_and_sections",
    label: "Pages and sections",
    defaultQuestion: "Which specific pages or screens are required?",
    priority: "high",
  },
  {
    field: "features_and_functionalities",
    label: "Features and functionalities",
    defaultQuestion: "Which interactive features or integrations are needed?",
    priority: "high",
  },
  {
    field: "content_responsibilities",
    label: "Content responsibilities",
    defaultQuestion: "Who is responsible for providing copy, images, and brand assets?",
    priority: "medium",
  },
  {
    field: "technology_preferences",
    label: "Technology preferences",
    defaultQuestion: "Are there preferred technologies, platforms, or hosting requirements?",
    priority: "medium",
  },
  {
    field: "constraints",
    label: "Constraints",
    defaultQuestion: "Are there any technical, brand, or launch constraints?",
    priority: "medium",
  },
  {
    field: "budget",
    label: "Budget",
    defaultQuestion: "What budget range is allocated for this project?",
    priority: "high",
  },
  {
    field: "timeline",
    label: "Timeline",
    defaultQuestion: "What is the target launch date or delivery timeline?",
    priority: "high",
  },
];

const UNCLEAR_PATTERNS: Array<{
  regex: RegExp;
  field: string;
  explanation: string;
  question: string;
}> = [
  {
    regex: /\b(modern|clean|sleek|nice|professional|attractive|cool)\b/gi,
    field: "design_style",
    explanation: "Subjective design term without visual references or criteria.",
    question: "What examples, brand guidelines, or visual style define this look?",
  },
  {
    regex: /\b(quickly|asap|soon|urgent|urgently|fast)\b/gi,
    field: "timeline",
    explanation: "Relative urgency without a specific target date or milestone.",
    question: "What exact calendar date or timeframe is required for delivery?",
  },
  {
    regex: /\b(limited|tight|cheap|affordable|flexible|tbd)\b/gi,
    field: "budget",
    explanation: "Budget is described vaguely without a numeric range.",
    question: "What is the specific numeric budget range for this project?",
  },
];

export function normalize(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

export function verifyQuote(quote: string, originalRequest: string): boolean {
  const normalizedQuote = normalize(quote);
  const normalizedSource = normalize(originalRequest);
  if (!normalizedQuote || !normalizedSource) {
    return false;
  }
  return normalizedSource.includes(normalizedQuote);
}

export function enforceEvidenceVerification(
  result: AnalysisResult,
  originalRequest: string,
): AnalysisResult {
  const verifiedConfirmed: ConfirmedItem[] = [];
  const nextUnclear: UnclearItem[] = [...result.unclear];
  const rejectedIds = new Set<string>();

  let unclearCounter = nextUnclear.length;

  for (const item of result.confirmed) {
    if (verifyQuote(item.evidence_quote, originalRequest)) {
      verifiedConfirmed.push(item);
    } else {
      rejectedIds.add(item.id);
      unclearCounter += 1;
      nextUnclear.push({
        id: `U${unclearCounter}`,
        field: item.field,
        original_phrase: item.evidence_quote || item.requirement,
        explanation: "Quote not found in original, needs human review.",
        evidence_quote: item.evidence_quote,
      });
    }
  }

  const verifiedBrief = result.brief
    .map((section) => ({
      ...section,
      requirement_ids: section.requirement_ids.filter((id) => !rejectedIds.has(id)),
    }))
    .filter((section) => section.requirement_ids.length > 0);

  const verifiedChecklist = result.checklist.filter(
    (item) => !rejectedIds.has(item.requirement_id),
  );

  return {
    ...result,
    confirmed: verifiedConfirmed,
    unclear: nextUnclear,
    brief: verifiedBrief,
    checklist: verifiedChecklist,
  };
}

export function buildHighlightedSegments(
  originalRequest: string,
  result: AnalysisResult,
): HighlightSegment[] {
  if (!originalRequest) {
    return [];
  }

  type Span = { start: number; end: number; kind: "confirmed" | "unclear" };
  const spans: Span[] = [];
  const lowerSource = originalRequest.toLowerCase();

  const collectSpans = (quotes: string[], kind: "confirmed" | "unclear") => {
    for (const quote of quotes) {
      const trimmed = quote.trim();
      if (!trimmed) continue;
      const idx = lowerSource.indexOf(trimmed.toLowerCase());
      if (idx !== -1) {
        spans.push({ start: idx, end: idx + trimmed.length, kind });
      }
    }
  };

  collectSpans(
    result.confirmed.map((c) => c.evidence_quote),
    "confirmed",
  );
  collectSpans(
    result.unclear.map((u) => u.evidence_quote),
    "unclear",
  );

  spans.sort((a, b) => a.start - b.start || b.end - a.end);

  const nonOverlapping: Span[] = [];
  let cursor = 0;
  for (const span of spans) {
    if (span.start >= cursor) {
      nonOverlapping.push(span);
      cursor = span.end;
    }
  }

  const segments: HighlightSegment[] = [];
  let pos = 0;
  for (const span of nonOverlapping) {
    if (span.start > pos) {
      segments.push({ text: originalRequest.slice(pos, span.start), kind: "plain" });
    }
    segments.push({ text: originalRequest.slice(span.start, span.end), kind: span.kind });
    pos = span.end;
  }
  if (pos < originalRequest.length) {
    segments.push({ text: originalRequest.slice(pos), kind: "plain" });
  }

  return segments;
}

export function calculateReadinessScore(result: AnalysisResult): ReadinessSummary {
  const raw = 100 - result.missing.length * 10 - result.unclear.length * 5;
  const score = Math.max(5, Math.min(98, raw));

  if (score <= 40) {
    return { score, label: "Not Ready", tone: "red" };
  }
  if (score <= 70) {
    return { score, label: "Needs Clarification", tone: "amber" };
  }
  return { score, label: "Ready to Draft Proposal", tone: "green" };
}

function matchFirstSentenceOrClause(requestText: string, pattern: RegExp): string | null {
  const match = requestText.match(pattern);
  if (!match || !match[0]) {
    return null;
  }
  return match[0].trim();
}

export function extractAndVerifyLocal(requestText: string): AnalysisResult {
  const confirmed: ConfirmedItem[] = [];
  const unclear: UnclearItem[] = [];
  const missing: MissingItem[] = [];
  const questions: Question[] = [];
  const confirmedFields = new Set<string>();

  const addConfirmed = (field: string, quote: string | null, requirementPrefix: string) => {
    if (!quote) return;
    const id = `C${confirmed.length + 1}`;
    confirmedFields.add(field);
    confirmed.push({
      id,
      field,
      requirement: `${requirementPrefix}: ${quote}`,
      evidence_quote: quote,
    });
  };

  addConfirmed(
    "project_overview",
    matchFirstSentenceOrClause(
      requestText,
      /(?:need|build|create|develop|design)\s+(?:a\s+)?(?:\d+-page\s+)?(?:website|web app|mobile app|app|platform|portal)\s+for\s+[^.!?\n]+/i,
    ),
    "Project scope stated",
  );

  addConfirmed(
    "pages_and_sections",
    matchFirstSentenceOrClause(requestText, /(?:pages|screens|sections)\s*:\s*[^.!?\n]+/i),
    "Pages or sections specified",
  );

  addConfirmed(
    "features_and_functionalities",
    matchFirstSentenceOrClause(requestText, /(?:features|functionalities)\s*:\s*[^.!?\n]+/i),
    "Features specified",
  );

  addConfirmed(
    "content_responsibilities",
    matchFirstSentenceOrClause(
      requestText,
      /(?:client|we|team|you)\s+will\s+provide\s+[^.!?\n]+/i,
    ),
    "Content responsibility stated",
  );

  addConfirmed(
    "technology_preferences",
    matchFirstSentenceOrClause(requestText, /(?:tech|stack|platform)\s*:\s*[^.!?\n]+/i),
    "Technology preference stated",
  );

  addConfirmed(
    "constraints",
    matchFirstSentenceOrClause(
      requestText,
      /(?:need launch before|must support|constraint\s*:)\s*[^.!?\n]+/i,
    ),
    "Constraint stated",
  );

  addConfirmed(
    "budget",
    matchFirstSentenceOrClause(
      requestText,
      /(?:budget\s*:?\s*(?:rs\.?|inr|usd|eur|\$|€|£)?\s*\d[\d,]*(?:\s*k)?)/i,
    ),
    "Budget stated",
  );

  addConfirmed(
    "timeline",
    matchFirstSentenceOrClause(
      requestText,
      /(?:deadline|launch(?:ing)?\s+by|due\s+by)\s*:?\s*[^.!?\n]+/i,
    ),
    "Timeline stated",
  );

  // Detect unclear phrases in order of appearance in the source text.
  const unclearMatches: Array<{
    index: number;
    phrase: string;
    field: string;
    explanation: string;
    question: string;
  }> = [];

  for (const pattern of UNCLEAR_PATTERNS) {
    const regex = new RegExp(pattern.regex.source, pattern.regex.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(requestText)) !== null) {
      unclearMatches.push({
        index: match.index,
        phrase: match[0],
        field: pattern.field,
        explanation: pattern.explanation,
        question: pattern.question,
      });
    }
  }

  unclearMatches.sort((a, b) => a.index - b.index);
  const seenPhrases = new Set<string>();

  for (const item of unclearMatches) {
    const key = item.phrase.toLowerCase();
    if (seenPhrases.has(key)) continue;
    seenPhrases.add(key);

    const id = `U${unclear.length + 1}`;
    unclear.push({
      id,
      field: item.field,
      original_phrase: item.phrase,
      explanation: item.explanation,
      evidence_quote: item.phrase,
    });
    questions.push({
      id: `Q${questions.length + 1}`,
      text: item.question,
      priority: "high",
      linked_item_ids: [id],
    });
  }

  for (const def of FIELD_CATALOGUE) {
    if (!confirmedFields.has(def.field)) {
      const id = `M${missing.length + 1}`;
      missing.push({
        id,
        field: def.field,
        label: def.label,
        status: "not_stated",
      });
      questions.push({
        id: `Q${questions.length + 1}`,
        text: def.defaultQuestion,
        priority: def.priority,
        linked_item_ids: [id],
      });
    }
  }

  const brief: BriefSection[] = confirmed.map((item) => ({
    title: item.field.replaceAll("_", " "),
    requirement_ids: [item.id],
  }));

  const checklist: ChecklistItem[] = confirmed.map((item, idx) => ({
    id: `K${idx + 1}`,
    text: `Verify delivery of: ${item.requirement}`,
    requirement_id: item.id,
  }));

  return enforceEvidenceVerification(
    {
      confirmed,
      unclear,
      missing,
      brief,
      checklist,
      questions,
      warnings: [],
    },
    requestText,
  );
}
