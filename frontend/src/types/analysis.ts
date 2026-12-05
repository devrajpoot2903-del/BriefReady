// Defines frontend types that mirror the backend analysis contract, plus the shared request length limit.
export const MAX_REQUEST_CHARS = 10_000;
export const MAX_INPUT_CHARS = 3_000;

export type ConfirmedItem = {
  id: string;
  field: string;
  requirement: string;
  evidence_quote: string;
};

export type UnclearItem = {
  id: string;
  field: string;
  original_phrase: string;
  explanation: string;
  evidence_quote: string;
};

export type MissingItem = {
  id: string;
  field: string;
  label: string;
  status: "not_stated";
};

export type BriefSection = {
  title: string;
  requirement_ids: string[];
};

export type ChecklistItem = {
  id: string;
  text: string;
  requirement_id: string;
};

export type Question = {
  id: string;
  text: string;
  priority: "high" | "medium" | "low";
  linked_item_ids: string[];
};

export type AnalysisResult = {
  confirmed: ConfirmedItem[];
  unclear: UnclearItem[];
  missing: MissingItem[];
  brief: BriefSection[];
  checklist: ChecklistItem[];
  questions: Question[];
  warnings: string[];
};
