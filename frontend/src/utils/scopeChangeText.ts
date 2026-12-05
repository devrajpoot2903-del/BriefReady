/** Builds copyable draft text from findings explicitly reviewed by the freelancer. */

import type {
  ScopeChangeDecisions,
  ScopeChangeResponse,
} from "../types/scopeChange";

export function buildWorkingDraft(
  result: ScopeChangeResponse,
  decisions: ScopeChangeDecisions,
): string {
  return result.findings
    .filter((item) => decisions[item.id] === "include")
    .map(
      (item, index) =>
        `${index + 1}. Follow-up wording (unconfirmed): “${item.follow_up_quote}”`,
    )
    .join("\n");
}

export function buildConfirmationNote(
  result: ScopeChangeResponse,
  decisions: ScopeChangeDecisions,
): string {
  const selected = result.findings.filter(
    (item) =>
      decisions[item.id] === "include" || decisions[item.id] === "ask",
  );

  if (selected.length === 0) return "";

  const lines = [
    "Hi,",
    "",
    "I compared your follow-up with the original request. Please review and confirm these proposed scope updates:",
    "",
  ];

  selected.forEach((item, index) => {
    lines.push(`${index + 1}.`);

    if (item.original_quote) {
      lines.push(`Original request: “${item.original_quote}”`);
    }

    lines.push(`Follow-up: “${item.follow_up_quote}”`);
    lines.push(`Question: ${item.question}`);
    lines.push(
      decisions[item.id] === "include"
        ? "Draft status: Included in a working draft only, pending your confirmation."
        : "Draft status: Not added; clarification requested.",
    );
    lines.push("");
  });

  lines.push(
    "These are proposed discussion items only. None is treated as an approved requirement or agreed scope until you confirm.",
  );

  return lines.join("\n");
}
