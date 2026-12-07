<<<<<<< HEAD
// Provides deterministic quote normalization, evidence verification, 8-field extraction, and highlight segmentation.
=======
// Provides quote normalization, evidence verification, highlighting, readiness scoring, and local rule-based extraction.
>>>>>>> 93474e5c95e1770261d1696eaf895bd433bc04ca
import type {
  AnalysisResult,
  BriefSection,
  ChecklistItem,
  ConfirmedItem,
  MissingItem,
  Question,
  UnclearItem,
} from "../types/analysis";

<<<<<<< HEAD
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
=======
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

>>>>>>> 93474e5c95e1770261d1696eaf895bd433bc04ca
export function enforceEvidenceVerification(
  result: AnalysisResult,
  originalRequest: string,
): AnalysisResult {
  const verifiedConfirmed: ConfirmedItem[] = [];
<<<<<<< HEAD
  const rejectedUnclear: UnclearItem[] = [];
  const rejectedIds = new Set<string>();
  const warnings = [...result.warnings];
=======
  const nextUnclear: UnclearItem[] = [...result.unclear];
  const rejectedIds = new Set<string>();

  let unclearCounter = nextUnclear.length;
>>>>>>> 93474e5c95e1770261d1696eaf895bd433bc04ca

  for (const item of result.confirmed) {
    if (verifyQuote(item.evidence_quote, originalRequest)) {
      verifiedConfirmed.push(item);
    } else {
      rejectedIds.add(item.id);
<<<<<<< HEAD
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
=======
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
>>>>>>> 93474e5c95e1770261d1696eaf895bd433bc04ca
    .map((section) => ({
      ...section,
      requirement_ids: section.requirement_ids.filter((id) => !rejectedIds.has(id)),
    }))
    .filter((section) => section.requirement_ids.length > 0);

<<<<<<< HEAD
  const filteredChecklist: ChecklistItem[] = result.checklist.filter(
=======
  const verifiedChecklist = result.checklist.filter(
>>>>>>> 93474e5c95e1770261d1696eaf895bd433bc04ca
    (item) => !rejectedIds.has(item.requirement_id),
  );

  return {
    ...result,
    confirmed: verifiedConfirmed,
<<<<<<< HEAD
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
=======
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
>>>>>>> 93474e5c95e1770261d1696eaf895bd433bc04ca
      });
    }
  }

<<<<<<< HEAD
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

=======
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

>>>>>>> 93474e5c95e1770261d1696eaf895bd433bc04ca
  return enforceEvidenceVerification(
    {
      confirmed,
      unclear,
      missing,
      brief,
      checklist,
<<<<<<< HEAD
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
=======
      questions,
      warnings: [],
    },
    requestText,
  );
}
>>>>>>> 93474e5c95e1770261d1696eaf895bd433bc04ca
