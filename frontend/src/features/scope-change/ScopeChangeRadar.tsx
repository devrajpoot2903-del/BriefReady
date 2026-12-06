/** UI for reviewing evidence-backed scope changes without silently updating a brief. */

import { useState } from "react";
import type { FormEvent } from "react";

import { compareScopeChanges } from "../../services/scopeChangeApi";
import type {
  ScopeChangeDecision,
  ScopeChangeItem,
  ScopeChangeResponse,
} from "../../types/scopeChange";
import { MAX_SCOPE_TEXT_CHARS } from "../../types/scopeChange";
import {
  buildConfirmationNote,
  buildWorkingDraft,
} from "../../utils/scopeChangeText";

const KIND_LABELS = {
  potential_new_request: "Potential new request",
  possible_conflict: "Possible conflict",
  unclear: "Needs clarification",
} as const;

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (!navigator.clipboard?.writeText) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function FindingCard({
  item,
  decision,
  onDecide,
}: {
  item: ScopeChangeItem;
  decision: ScopeChangeDecision | undefined;
  onDecide: (decision: ScopeChangeDecision) => void;
}) {
  return (
    <article className="min-w-0 rounded-xl border border-[#47484c] bg-[#26282c] p-4">
      <h3 className="font-semibold text-[#f3f4f6]">
        {KIND_LABELS[item.kind]}
      </h3>

      {item.original_quote && (
        <div className="mt-3">
          <p className="text-sm font-medium text-[#d1d5db]">Original request</p>
          <blockquote className="mt-1 break-words border-l-2 border-[#47484c] pl-3 text-[#d1d5db]">
            {item.original_quote}
          </blockquote>
        </div>
      )}

      <div className="mt-3">
        <p className="text-sm font-medium text-[#d1d5db]">Follow-up</p>
        <blockquote className="mt-1 break-words border-l-2 border-[#9ca3af] pl-3 text-[#d1d5db]">
          {item.follow_up_quote}
        </blockquote>
      </div>

      <p className="mt-3 break-words text-sm text-[#d1d5db]">
        <span className="font-medium text-[#f3f4f6]">AI interpretation — review:</span>{" "}
        {item.explanation}
      </p>
      <p className="mt-2 break-words text-sm text-[#d1d5db]">
        <span className="font-medium text-[#f3f4f6]">Question to confirm:</span>{" "}
        {item.question}
      </p>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <button
          type="button"
          aria-pressed={decision === "include"}
          onClick={() => onDecide("include")}
          className={`min-h-11 w-full rounded-lg border px-3 py-2 text-sm font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3f4f6] sm:w-auto ${
            decision === "include"
              ? "border-[#f3f4f6] bg-[#f3f4f6] text-[#1e1f22]"
              : "border-[#47484c] bg-[#1e2023] text-[#f3f4f6] hover:bg-[#4c4e51]"
          }`}
        >
          Include in working draft
        </button>
        <button
          type="button"
          aria-pressed={decision === "ask"}
          onClick={() => onDecide("ask")}
          className={`min-h-11 w-full rounded-lg border px-3 py-2 text-sm font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3f4f6] sm:w-auto ${
            decision === "ask"
              ? "border-[#f3f4f6] bg-[#f3f4f6] text-[#1e1f22]"
              : "border-[#47484c] bg-[#1e2023] text-[#f3f4f6] hover:bg-[#4c4e51]"
          }`}
        >
          Ask client
        </button>
        <button
          type="button"
          aria-pressed={decision === "leave_out"}
          onClick={() => onDecide("leave_out")}
          className={`min-h-11 w-full rounded-lg border px-3 py-2 text-sm font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3f4f6] sm:w-auto ${
            decision === "leave_out"
              ? "border-[#f3f4f6] bg-[#f3f4f6] text-[#1e1f22]"
              : "border-[#47484c] bg-[#1e2023] text-[#f3f4f6] hover:bg-[#4c4e51]"
          }`}
        >
          Leave out of this draft
        </button>
      </div>

      {decision === "include" && (
        <p className="mt-3 text-sm text-amber-200">
          Included in a working draft only; this is not client-approved.
        </p>
      )}
      {decision === "ask" && (
        <p className="mt-3 text-sm text-[#9ca3af]">
          Marked to ask the client; it has not been added to the draft.
        </p>
      )}
      {decision === "leave_out" && (
        <p className="mt-3 text-sm text-[#9ca3af]">
          Left out of this draft. This does not mean the client rejected it.
        </p>
      )}
    </article>
  );
}

export function ScopeChangeRadar() {
  const [originalRequest, setOriginalRequest] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [result, setResult] = useState<ScopeChangeResponse | null>(null);
  const [decisions, setDecisions] = useState<
    Record<string, ScopeChangeDecision | undefined>
  >({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setCopyStatus("");
    setResult(null);
    setDecisions({});
    setLoading(true);

    try {
      const response = await compareScopeChanges(originalRequest, followUp);
      setResult(response);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not compare these messages. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  function clearComparison() {
    setOriginalRequest("");
    setFollowUp("");
    setResult(null);
    setDecisions({});
    setError("");
    setCopyStatus("");
  }

  function decide(itemId: string, decision: ScopeChangeDecision) {
    setDecisions((current) => ({ ...current, [itemId]: decision }));
    setCopyStatus("");
  }

  async function copyText(text: string, label: string) {
    const copied = await copyToClipboard(text);
    setCopyStatus(
      copied
        ? `${label} copied.`
        : "Clipboard access is unavailable. Select and copy the text instead.",
    );
  }

  const confirmationNote = result
    ? buildConfirmationNote(result, decisions)
    : "";
  const workingDraft = result ? buildWorkingDraft(result, decisions) : "";

  return (
    <section
      aria-labelledby="scope-change-heading"
      className="animate-enter mt-10 space-y-6 rounded-2xl border border-white/15 bg-slate-950/40 p-4 shadow-[0_8px_24px_rgba(0,0,0,0.25)] backdrop-blur-sm sm:p-6"
    >
      <div>
        <h2
          id="scope-change-heading"
          className="text-xl font-semibold text-[#f3f4f6]"
        >
          Scope Change Radar
        </h2>
        <p className="mt-2 text-sm text-[#d1d5db]">
          Compare one original request with one follow-up. Review every finding;
          nothing is automatically accepted or added to your project brief.
        </p>
        <p className="mt-2 text-sm text-[#9ca3af]">
          Text is sent to the BriefReady backend and Google Gemini for analysis.
          This feature does not save it; refreshing clears this comparison.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="scope-original-request"
              className="mb-1 block font-medium text-[#f3f4f6]"
            >
              Original client request
            </label>
            <textarea
              id="scope-original-request"
              value={originalRequest}
              onChange={(event) => setOriginalRequest(event.target.value)}
              maxLength={MAX_SCOPE_TEXT_CHARS}
              required
              rows={5}
              className="w-full rounded-lg border border-white/15 bg-slate-950/45 p-3 text-base text-slate-50 transition-colors duration-200 focus:border-white/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100"
            />
            <p className="mt-1 text-right text-xs text-[#9ca3af]">
              {originalRequest.length}/{MAX_SCOPE_TEXT_CHARS}
            </p>
          </div>

          <div>
            <label
              htmlFor="scope-follow-up"
              className="mb-1 block font-medium text-[#f3f4f6]"
            >
              Client follow-up
            </label>
            <textarea
              id="scope-follow-up"
              value={followUp}
              onChange={(event) => setFollowUp(event.target.value)}
              maxLength={MAX_SCOPE_TEXT_CHARS}
              required
              rows={5}
              className="w-full rounded-lg border border-white/15 bg-slate-950/45 p-3 text-base text-slate-50 transition-colors duration-200 focus:border-white/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100"
            />
            <p className="mt-1 text-right text-xs text-[#9ca3af]">
              {followUp.length}/{MAX_SCOPE_TEXT_CHARS}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <button
            type="submit"
            disabled={
              loading || !originalRequest.trim() || !followUp.trim()
            }
            className="min-h-11 w-full rounded-lg bg-[#f3f4f6] px-4 py-2 font-medium text-[#1e1f22] transition-all duration-200 hover:bg-[#d1d5db] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#47484c] disabled:text-[#9ca3af] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3f4f6] sm:w-auto"
          >
            {loading ? "Comparing…" : "Compare follow-up"}
          </button>
          <button
            type="button"
            onClick={clearComparison}
            className="min-h-11 w-full rounded-lg border border-[#47484c] bg-[#26282c] px-4 py-2 font-medium text-[#f3f4f6] transition-all duration-200 hover:bg-[#4c4e51] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3f4f6] sm:w-auto"
          >
            Clear comparison
          </button>
        </div>
      </form>

      {error && (
        <p role="alert" className="rounded-lg border border-red-800/70 bg-red-950/60 p-3 text-red-200">
          {error}
        </p>
      )}

      {result && (
        <div className="space-y-4" aria-label="Scope comparison results">
          <p role="status" className="text-sm text-[#d1d5db]">
            Review these candidates. Quote verification confirms the text is
            present; it does not prove the interpretation is correct.
          </p>

          {result.findings.length === 0 ? (
            <p className="rounded-lg border border-[#47484c] bg-[#26282c] p-4 text-[#d1d5db]">
              No candidate changes were returned. This does not prove that the
              messages contain no scope changes; review both messages yourself.
            </p>
          ) : (
            <div className="space-y-3">
              {result.findings.map((item) => (
                <FindingCard
                  key={item.id}
                  item={item}
                  decision={decisions[item.id]}
                  onDecide={(decision) => decide(item.id, decision)}
                />
              ))}
            </div>
          )}

          {result.warnings.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-sm text-amber-200">
              {result.warnings.map((warning, index) => (
                <li key={`${index}-${warning}`}>{warning}</li>
              ))}
            </ul>
          )}

          {workingDraft && (
            <section className="rounded-xl border border-amber-700/60 bg-amber-950/40 p-4">
              <h3 className="font-semibold text-[#f3f4f6]">
                Working draft additions — unconfirmed
              </h3>
              <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-sm text-[#d1d5db]">
                {workingDraft}
              </pre>
              <button
                type="button"
                onClick={() =>
                  void copyText(workingDraft, "Working draft additions")
                }
                className="mt-3 min-h-11 w-full rounded-lg border border-[#47484c] bg-[#26282c] px-3 py-2 text-sm font-medium text-[#f3f4f6] transition-all duration-200 hover:bg-[#4c4e51] sm:w-auto"
              >
                Copy working-draft additions
              </button>
            </section>
          )}

          {confirmationNote && (
            <section className="rounded-xl border border-[#47484c] bg-[#26282c] p-4">
              <h3 className="font-semibold text-[#f3f4f6]">
                Client confirmation note
              </h3>
              <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-sm text-[#d1d5db]">
                {confirmationNote}
              </pre>
              <button
                type="button"
                onClick={() =>
                  void copyText(confirmationNote, "Confirmation note")
                }
                className="mt-3 min-h-11 w-full rounded-lg border border-[#47484c] bg-[#1e2023] px-3 py-2 text-sm font-medium text-[#f3f4f6] transition-all duration-200 hover:bg-[#4c4e51] sm:w-auto"
              >
                Copy client confirmation note
              </button>
            </section>
          )}

          {copyStatus && (
            <p role="status" className="text-sm text-[#d1d5db]">
              {copyStatus}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
