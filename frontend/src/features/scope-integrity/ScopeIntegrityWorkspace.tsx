/** Human-review workspace for scope changes, exclusions, estimate prompts, and evidence. */

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

import { compareScopeChanges } from "../../services/scopeChangeApi";
import type { AnalysisResult } from "../../types/analysis";
import type {
  ScopeChangeDecision,
  ScopeChangeItem,
} from "../../types/scopeChange";
import { MAX_SCOPE_TEXT_CHARS } from "../../types/scopeChange";
import {
  buildClientDecisionPacket,
  decisionKey,
  findExclusionCandidates,
  getEstimateReviewItems,
  quoteLinkedConflicts,
} from "./scopeIntegrityUtils";
import type {
  ComparisonBasis,
  DecisionMap,
  TimelineEntry,
} from "./scopeIntegrityUtils";

const MAX_FOLLOW_UPS = 5;

const KIND_LABELS = {
  potential_new_request: "Potential new request",
  possible_conflict: "Possible conflict",
  unclear: "Needs clarification",
} as const;

const DECISIONS: Array<[ScopeChangeDecision, string]> = [
  ["include", "Include in working draft"],
  ["ask", "Ask client"],
  ["leave_out", "Leave out of this draft"],
];

async function copyText(text: string): Promise<boolean> {
  try {
    if (!navigator.clipboard?.writeText) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function FindingCard({
  entry,
  finding,
  decision,
  onDecision,
}: {
  entry: TimelineEntry;
  finding: ScopeChangeItem;
  decision: ScopeChangeDecision | undefined;
  onDecision: (value: ScopeChangeDecision) => void;
}) {
  return (
    <article className="min-w-0 space-y-3 rounded-xl border border-[#47484c] bg-[#1e2023] p-4">
      <h4 className="font-semibold text-[#f3f4f6]">
        {KIND_LABELS[finding.kind]}
      </h4>

      {finding.original_quote && (
        <div>
          <p className="text-sm font-medium text-[#d1d5db]">
            Earlier source ({entry.sourceLabel})
          </p>
          <blockquote className="mt-1 break-words border-l-2 border-[#47484c] pl-3 text-[#d1d5db]">
            {finding.original_quote}
          </blockquote>
        </div>
      )}

      <div>
        <p className="text-sm font-medium text-[#d1d5db]">
          Follow-up source
        </p>
        <blockquote className="mt-1 break-words border-l-2 border-[#9ca3af] pl-3 text-[#d1d5db]">
          {finding.follow_up_quote}
        </blockquote>
      </div>

      <p className="break-words text-sm text-[#d1d5db]">
        <strong className="text-[#f3f4f6]">AI interpretation — review:</strong> {finding.explanation}
      </p>
      <p className="break-words text-sm text-[#d1d5db]">
        <strong className="text-[#f3f4f6]">Question to confirm:</strong> {finding.question}
      </p>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {DECISIONS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={decision === value}
            onClick={() => onDecision(value)}
            className={`min-h-11 w-full rounded-lg border px-3 py-2 text-sm font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3f4f6] sm:w-auto ${
              decision === value
                ? "border-[#f3f4f6] bg-[#f3f4f6] text-[#1e1f22]"
                : "border-[#47484c] bg-[#26282c] text-[#f3f4f6] hover:bg-[#4c4e51]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <p className="text-sm text-amber-200">
        {decision === "include"
          ? "Included in a working draft only; this is not client-approved."
          : decision === "ask"
            ? "Marked to ask the client; it has not been added to the draft."
            : decision === "leave_out"
              ? "Left out of this draft; this does not mean the client rejected it."
              : "Awaiting your review and decision."}
      </p>
    </article>
  );
}

function ExclusionsShield({
  originalRequest,
  entries,
}: {
  originalRequest: string;
  entries: TimelineEntry[];
}) {
  const candidates = findExclusionCandidates(originalRequest);

  return (
    <section aria-labelledby="exclusion-shield-heading" className="space-y-3">
      <h3 id="exclusion-shield-heading" className="text-lg font-semibold text-[#f3f4f6]">
        Explicit Exclusions Shield
      </h3>
      <p className="text-sm text-[#9ca3af]">
        Common exclusion phrases are shown as candidates for review. Detection
        is not exhaustive, and a quoted phrase does not prove the
        interpretation is correct.
      </p>

      {candidates.length === 0 ? (
        <p className="rounded-lg border border-[#47484c] bg-[#26282c] p-3 text-sm text-[#d1d5db]">
          No common exclusion phrase was detected. Review the original request
          manually; this does not mean there are no exclusions.
        </p>
      ) : (
        candidates.map((candidate) => {
          const matches = quoteLinkedConflicts(candidate.quote, entries);

          return (
            <article
              key={candidate.id}
              className="min-w-0 rounded-xl border border-amber-700/60 bg-amber-950/40 p-4"
            >
              <p className="text-sm font-medium text-amber-200">
                Potential exclusion wording — review
              </p>
              <blockquote className="mt-2 break-words border-l-2 border-amber-500 pl-3 text-[#f3f4f6]">
                {candidate.quote}
              </blockquote>

              {matches.length > 0 ? (
                matches.map(({ entry, finding }) => (
                  <div key={`${entry.id}:${finding.id}`} className="mt-3">
                    <p className="text-sm font-medium text-amber-200">
                      Possible conflict in {entry.id} — quote-matched to this
                      original wording. Human review is required.
                    </p>
                    <blockquote className="mt-1 break-words border-l-2 border-amber-500 pl-3 text-[#d1d5db]">
                      {finding.follow_up_quote}
                    </blockquote>
                  </div>
                ))
              ) : (
                <p className="mt-3 text-sm text-[#d1d5db]">
                  No quote-linked conflict candidate was returned in an
                  original-based comparison. This is not proof that no conflict
                  exists.
                </p>
              )}
            </article>
          );
        })
      )}

      {entries.some((entry) => entry.basis === "previous") && (
        <p className="text-sm text-[#9ca3af]">
          Follow-ups compared with a previous follow-up are not automatically
          checked against the original exclusions.
        </p>
      )}
    </section>
  );
}

function EstimateGate({
  items,
  reviewed,
  totalScopeFindings,
  pendingScopeFindings,
  onToggle,
}: {
  items: ReturnType<typeof getEstimateReviewItems>;
  reviewed: Record<string, boolean>;
  totalScopeFindings: number;
  pendingScopeFindings: number;
  onToggle: (key: string) => void;
}) {
  const pendingItems = items.filter((item) => !reviewed[item.key]);
  const totalPrompts = items.length + totalScopeFindings;
  const pendingPrompts = pendingItems.length + pendingScopeFindings;

  const status =
    totalPrompts === 0
      ? "No estimate review prompts were detected. Review the request manually."
      : pendingPrompts > 0
        ? `${pendingPrompts} review prompt(s) remain open.`
        : "You marked all review prompts as reviewed; this is not a readiness guarantee.";

  return (
    <section aria-labelledby="estimate-gate-heading" className="space-y-3">
      <h3 id="estimate-gate-heading" className="text-lg font-semibold text-[#f3f4f6]">
        Estimate Readiness Gate
      </h3>
      <p role="status" className="rounded-lg border border-[#47484c] bg-[#26282c] p-3 text-sm text-[#f3f4f6]">
        {status}
      </p>
      <p className="text-sm text-[#9ca3af]">
        This checklist does not generate a price or schedule, and it cannot
        certify that an estimate is accurate or that a project is ready.
      </p>

      {pendingScopeFindings > 0 && (
        <p className="text-sm text-amber-200">
          {pendingScopeFindings} scope-change finding(s) still need a decision
          in the timeline above.
        </p>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {items.map((item) => (
          <article
            key={item.key}
            className="min-w-0 rounded-xl border border-[#47484c] bg-[#26282c] p-4"
          >
            <p className="break-words font-medium text-[#f3f4f6]">{item.label}</p>
            <p className="mt-1 text-sm text-[#d1d5db]">
              {item.kind === "missing"
                ? "Not stated"
                : item.kind === "unclear"
                  ? "Unclear — confirm details"
                  : "AI-classified as confirmed — review"}
            </p>
            <p className="mt-1 break-words text-sm text-[#9ca3af]">{item.detail}</p>
            {item.quote && (
              <blockquote className="mt-2 break-words border-l-2 border-[#47484c] pl-3 text-sm text-[#d1d5db]">
                {item.quote}
              </blockquote>
            )}
            <button
              type="button"
              aria-pressed={Boolean(reviewed[item.key])}
              onClick={() => onToggle(item.key)}
              className={`mt-3 min-h-11 w-full rounded-lg border px-3 py-2 text-sm font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3f4f6] sm:w-auto ${
                reviewed[item.key]
                  ? "border-[#f3f4f6] bg-[#f3f4f6] text-[#1e1f22]"
                  : "border-[#47484c] bg-[#1e2023] text-[#f3f4f6] hover:bg-[#4c4e51]"
              }`}
            >
              {reviewed[item.key] ? "Undo review" : "Mark reviewed"}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}

function BriefEvidenceMap({ analysis }: { analysis: AnalysisResult }) {
  const confirmedById = new Map(
    analysis.confirmed.map((item) => [item.id, item]),
  );

  return (
    <section aria-labelledby="evidence-map-heading" className="space-y-3">
      <h3 id="evidence-map-heading" className="text-lg font-semibold text-[#f3f4f6]">
        Brief-to-Evidence Map
      </h3>
      <p className="text-sm text-[#9ca3af]">
        Quotes show where text appears in the request; they do not prove that an
        AI interpretation is correct.
      </p>

      {analysis.brief.length === 0 ? (
        <p className="rounded-lg border border-[#47484c] bg-[#26282c] p-3 text-sm text-[#d1d5db]">
          No confirmed brief sections were returned.
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {analysis.brief.map((section) => (
            <article
              key={section.title}
              className="min-w-0 rounded-xl border border-[#47484c] bg-[#26282c] p-4"
            >
              <h4 className="font-medium text-[#f3f4f6]">{section.title}</h4>
              {section.requirement_ids.map((id) => {
                const item = confirmedById.get(id);

                return (
                  <div key={id} className="mt-3">
                    {item ? (
                      <>
                        <p className="break-words text-sm text-[#d1d5db]">
                          Draft wording for review: {item.requirement}
                        </p>
                        <blockquote className="mt-1 break-words border-l-2 border-[#47484c] pl-3 text-sm text-[#9ca3af]">
                          {item.evidence_quote}
                        </blockquote>
                      </>
                    ) : (
                      <p className="text-sm text-amber-200">
                        No verified source item is linked to {id}; do not treat it
                        as confirmed.
                      </p>
                    )}
                  </div>
                );
              })}
            </article>
          ))}
        </div>
      )}

      {analysis.unclear.length > 0 && (
        <div>
          <h4 className="font-medium text-[#f3f4f6]">Unclear — review</h4>
          <div className="mt-2 grid gap-3 md:grid-cols-2">
            {analysis.unclear.map((item) => (
              <article key={item.id} className="min-w-0 rounded-lg border border-amber-700/60 bg-amber-950/40 p-3">
                <p className="break-words text-sm font-medium text-amber-200">{item.original_phrase}</p>
                <blockquote className="mt-1 break-words border-l-2 border-amber-500 pl-3 text-sm text-[#f3f4f6]">
                  {item.evidence_quote}
                </blockquote>
                <p className="mt-1 break-words text-sm text-[#d1d5db]">{item.explanation}</p>
              </article>
            ))}
          </div>
        </div>
      )}

      {analysis.missing.length > 0 && (
        <div>
          <h4 className="font-medium text-[#f3f4f6]">Missing from the request</h4>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#9ca3af]">
            {analysis.missing.map((item) => (
              <li key={item.id}>{item.label}: Not stated — no quote.</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export function ScopeIntegrityWorkspace({
  originalRequest,
  analysis,
}: {
  originalRequest: string;
  analysis: AnalysisResult;
}) {
  const [entries, setEntries] = useState<TimelineEntry[]>([]);
  const [decisions, setDecisions] = useState<DecisionMap>({});
  const [reviewed, setReviewed] = useState<Record<string, boolean>>({});
  const [followUpDraft, setFollowUpDraft] = useState("");
  const [basis, setBasis] = useState<ComparisonBasis>("original");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [packetVisible, setPacketVisible] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");

  const estimateItems = useMemo(
    () => getEstimateReviewItems(analysis),
    [analysis],
  );

  useEffect(() => {
    setEntries([]);
    setDecisions({});
    setReviewed({});
    setFollowUpDraft("");
    setBasis("original");
    setError("");
    setPacketVisible(false);
    setCopyStatus("");
  }, [analysis, originalRequest]);

  const totalScopeFindings = entries.reduce(
    (total, entry) => total + entry.result.findings.length,
    0,
  );
  const pendingScopeFindings = entries.reduce(
    (total, entry) =>
      total +
      entry.result.findings.filter(
        (finding) => !decisions[decisionKey(entry.id, finding.id)],
      ).length,
    0,
  );

  async function addFollowUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = followUpDraft.trim();

    if (!text || loading || entries.length >= MAX_FOLLOW_UPS) return;

    const previous = entries[entries.length - 1];
    const selectedBasis = previous ? basis : "original";
    const sourceText =
      selectedBasis === "previous" && previous
        ? previous.followUp
        : originalRequest;
    const sourceLabel =
      selectedBasis === "previous" && previous
        ? `previous follow-up ${entries.length}`
        : "original request";

    setLoading(true);
    setError("");

    try {
      const result = await compareScopeChanges(sourceText, text);
      setEntries((current) => [
        ...current,
        {
          id: `F${current.length + 1}`,
          basis: selectedBasis,
          sourceLabel,
          sourceText,
          followUp: text,
          result,
        },
      ]);
      setFollowUpDraft("");
      setBasis("previous");
      setCopyStatus("");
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

  function setFindingDecision(
    entryId: string,
    findingId: string,
    decision: ScopeChangeDecision,
  ) {
    setDecisions((current) => ({
      ...current,
      [decisionKey(entryId, findingId)]: decision,
    }));
    setCopyStatus("");
  }

  function toggleReviewed(key: string) {
    setReviewed((current) => ({ ...current, [key]: !current[key] }));
  }

  function clearTimeline() {
    setEntries([]);
    setDecisions({});
    setFollowUpDraft("");
    setBasis("original");
    setError("");
    setCopyStatus("");
  }

  const packet = buildClientDecisionPacket(
    originalRequest,
    analysis,
    entries,
    decisions,
  );

  async function copyPacket() {
    setCopyStatus(
      (await copyText(packet))
        ? "Client discussion packet copied."
        : "Clipboard unavailable. Select and copy the packet text below.",
    );
  }

  return (
    <section
      aria-labelledby="scope-integrity-heading"
      className="animate-enter mt-8 space-y-8 rounded-2xl border border-white/15 bg-slate-950/35 p-4 backdrop-blur-sm sm:p-6"
    >
      <header>
        <h2 id="scope-integrity-heading" className="text-xl font-semibold text-[#f3f4f6] sm:text-2xl">
          Scope Integrity Workspace
        </h2>
        <p className="mt-2 text-sm text-[#d1d5db]">
          Never turn an assumption into a requirement. Quote it or flag it.
          Nothing here is automatically accepted or added to agreed scope.
        </p>
        <p className="mt-1 text-sm text-[#9ca3af]">
          Your comparisons and review choices stay in this browser session.
          Refreshing clears them.
        </p>
      </header>

      <ExclusionsShield originalRequest={originalRequest} entries={entries} />

      <section aria-labelledby="timeline-heading" className="space-y-4">
        <h3 id="timeline-heading" className="text-lg font-semibold text-[#f3f4f6]">
          Follow-up Timeline
        </h3>
        <p className="text-sm text-[#9ca3af]">
          Compare each follow-up with the original request or the previous
          follow-up. Messages are not merged or treated as approved scope.
        </p>

        <details className="rounded-lg border border-[#47484c] bg-[#26282c] p-3">
          <summary className="cursor-pointer font-medium text-[#f3f4f6]">
            Original request used for this analysis
          </summary>
          <blockquote className="mt-2 whitespace-pre-wrap break-words border-l-2 border-[#47484c] pl-3 text-sm text-[#d1d5db]">
            {originalRequest}
          </blockquote>
        </details>

        <form onSubmit={addFollowUp} className="space-y-3">
          <label
            htmlFor="scope-follow-up"
            className="block font-medium text-[#f3f4f6]"
          >
            Client follow-up message
          </label>
          <textarea
            id="scope-follow-up"
            value={followUpDraft}
            onChange={(event) => setFollowUpDraft(event.target.value)}
            maxLength={MAX_SCOPE_TEXT_CHARS}
            required
            rows={5}
            className="w-full rounded-lg border border-[#47484c] bg-[#1e1f22] p-3 text-base text-[#f3f4f6] transition-colors duration-200 focus:border-[#9ca3af] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3f4f6]"
          />
          <p className="text-right text-xs text-[#9ca3af]">
            {followUpDraft.length}/{MAX_SCOPE_TEXT_CHARS}
          </p>

          <label
            htmlFor="comparison-basis"
            className="block text-sm font-medium text-[#d1d5db]"
          >
            Compare against
          </label>
          <select
            id="comparison-basis"
            value={basis}
            disabled={entries.length === 0}
            onChange={(event) =>
              setBasis(
                event.target.value === "previous" ? "previous" : "original",
              )
            }
            className="min-h-11 w-full rounded-lg border border-[#47484c] bg-[#1e1f22] px-3 py-2 text-base text-[#f3f4f6] sm:w-auto"
          >
            <option value="original">Original request</option>
            <option value="previous">Previous follow-up</option>
          </select>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <button
              type="submit"
              disabled={
                loading ||
                !followUpDraft.trim() ||
                entries.length >= MAX_FOLLOW_UPS
              }
              className="min-h-11 w-full rounded-lg bg-[#f3f4f6] px-4 py-2 font-medium text-[#1e1f22] transition-all duration-200 hover:bg-[#d1d5db] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#47484c] disabled:text-[#9ca3af] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3f4f6] sm:w-auto"
            >
              {loading ? "Comparing…" : "Compare follow-up"}
            </button>
            <button
              type="button"
              onClick={clearTimeline}
              className="min-h-11 w-full rounded-lg border border-[#47484c] bg-[#26282c] px-4 py-2 font-medium text-[#f3f4f6] transition-all duration-200 hover:bg-[#4c4e51] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3f4f6] sm:w-auto"
            >
              Clear timeline
            </button>
          </div>
          <p className="text-xs text-[#9ca3af]">
            Up to {MAX_FOLLOW_UPS} follow-ups per session.
          </p>
        </form>

        {error && (
          <p role="alert" className="rounded-lg border border-red-800/70 bg-red-950/60 p-3 text-red-200">
            {error}
          </p>
        )}

        {entries.map((entry) => (
          <article
            key={entry.id}
            className="min-w-0 space-y-3 rounded-xl border border-[#47484c] bg-[#26282c] p-4"
          >
            <h4 className="font-semibold text-[#f3f4f6]">
              Follow-up {entry.id.slice(1)} — compared with {entry.sourceLabel}
            </h4>

            <details>
              <summary className="cursor-pointer text-sm font-medium text-[#d1d5db]">
                View comparison source
              </summary>
              <blockquote className="mt-2 whitespace-pre-wrap break-words border-l-2 border-[#47484c] pl-3 text-sm text-[#d1d5db]">
                {entry.sourceText}
              </blockquote>
            </details>

            <blockquote className="whitespace-pre-wrap break-words border-l-2 border-[#9ca3af] pl-3 text-sm text-[#d1d5db]">
              {entry.followUp}
            </blockquote>

            <p className="text-sm text-[#9ca3af]">
              A verified quote confirms the text appears in a message; it does
              not prove the interpretation is correct.
            </p>

            {entry.result.findings.length === 0 ? (
              <p className="rounded-lg border border-[#47484c] bg-[#1e2023] p-3 text-sm text-[#d1d5db]">
                No candidate findings were returned. This does not prove that
                there is no scope change.
              </p>
            ) : (
              entry.result.findings.map((finding) => (
                <FindingCard
                  key={finding.id}
                  entry={entry}
                  finding={finding}
                  decision={decisions[decisionKey(entry.id, finding.id)]}
                  onDecision={(decision) =>
                    setFindingDecision(entry.id, finding.id, decision)
                  }
                />
              ))
            )}

            {entry.result.warnings.length > 0 && (
              <ul className="list-disc pl-5 text-sm text-amber-200">
                {entry.result.warnings.map((warning, index) => (
                  <li key={`${entry.id}-${index}`}>{warning}</li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </section>

      <EstimateGate
        items={estimateItems}
        reviewed={reviewed}
        totalScopeFindings={totalScopeFindings}
        pendingScopeFindings={pendingScopeFindings}
        onToggle={toggleReviewed}
      />

      <BriefEvidenceMap analysis={analysis} />

      <section aria-labelledby="decision-packet-heading" className="space-y-3">
        <h3 id="decision-packet-heading" className="text-lg font-semibold text-[#f3f4f6]">
          Client Decision Packet
        </h3>
        <p className="text-sm text-[#9ca3af]">
          Generate a copyable discussion draft from the source quotes, open
          questions, follow-ups, and your review choices. Nothing is sent
          automatically.
        </p>
        <button
          type="button"
          onClick={() => setPacketVisible(true)}
          className="min-h-11 w-full rounded-lg border border-[#47484c] bg-[#26282c] px-4 py-2 font-medium text-[#f3f4f6] transition-all duration-200 hover:bg-[#4c4e51] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3f4f6] sm:w-auto"
        >
          Generate client decision packet
        </button>

        {packetVisible && (
          <>
            <label
              htmlFor="client-decision-packet"
              className="block font-medium text-[#d1d5db]"
            >
              Client decision packet
            </label>
            <textarea
              id="client-decision-packet"
              readOnly
              rows={16}
              value={packet}
              className="w-full rounded-lg border border-[#47484c] bg-[#1e1f22] p-3 font-mono text-sm text-[#f3f4f6]"
            />
            <button
              type="button"
              onClick={() => void copyPacket()}
              className="min-h-11 w-full rounded-lg border border-[#47484c] bg-[#26282c] px-4 py-2 font-medium text-[#f3f4f6] transition-all duration-200 hover:bg-[#4c4e51] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3f4f6] sm:w-auto"
            >
              Copy client decision packet
            </button>
            {copyStatus && (
              <p role="status" className="text-sm text-[#d1d5db]">
                {copyStatus}
              </p>
            )}
          </>
        )}
      </section>
    </section>
  );
}
