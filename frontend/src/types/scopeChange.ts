/** Types for verified Scope Change Radar results and browser-session decisions. */

export type ScopeChangeKind =
  | "potential_new_request"
  | "possible_conflict"
  | "unclear";

export interface ScopeChangeItem {
  id: string;
  kind: ScopeChangeKind;
  explanation: string;
  original_quote: string | null;
  follow_up_quote: string;
  question: string;
}

export interface ScopeChangeResponse {
  findings: ScopeChangeItem[];
  warnings: string[];
}

export type ScopeChangeDecision = "include" | "ask" | "leave_out";
export type ScopeChangeDecisions = Record<string, ScopeChangeDecision | undefined>;

export const MAX_SCOPE_TEXT_CHARS = 10_000;
