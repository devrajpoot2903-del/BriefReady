// Displays readiness score, evidence highlighting, and Confirmed, Unclear, and Missing cards.
import type { AnalysisResult } from "../../types/analysis";
import { buildHighlightedSegments } from "../../utils/evidence";
import { ReadinessScore } from "./ReadinessScore";

type Props = {
  originalRequest?: string;
  result: AnalysisResult;
};

export function ResultsPanel({ originalRequest = "", result }: Props) {
  const segments = originalRequest ? buildHighlightedSegments(originalRequest, result) : [];

  function questionForMissing(missingId: string): string {
    const linked = result.questions.find((q) => q.linked_item_ids.includes(missingId));
    return linked ? linked.text : "Please provide this detail before starting.";
  }

  return (
    <div className="space-y-8">
      <ReadinessScore
        confirmedCount={result.confirmed.length}
        unclearCount={result.unclear.length}
        missingCount={result.missing.length}
      />
      {originalRequest && (
        <section
          aria-labelledby="evidence-highlight-heading"
          className="rounded-xl border border-white/15 bg-slate-950/35 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="evidence-highlight-heading" className="text-lg font-semibold text-slate-50">
              Original Request with Evidence Highlighting
            </h3>
            <div className="flex flex-wrap gap-3 text-xs text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-xs bg-[#bbf7d0]" aria-hidden="true" />
                Confirmed quote
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-xs bg-[#fde68a]" aria-hidden="true" />
                Unclear phrase
              </span>
            </div>
          </div>
          <p className="mt-3 whitespace-pre-wrap break-words rounded-lg border border-white/10 bg-slate-950/45 p-3 text-sm leading-relaxed text-slate-100">
            {segments.map((seg, index) => {
              if (seg.kind === "confirmed") {
                return (
                  <mark key={index} className="rounded-xs bg-[#bbf7d0] px-1 text-slate-950">
                    {seg.text}
                  </mark>
                );
              }
              if (seg.kind === "unclear") {
                return (
                  <mark key={index} className="rounded-xs bg-[#fde68a] px-1 text-slate-950">
                    {seg.text}
                  </mark>
                );
              }
              return <span key={index}>{seg.text}</span>;
            })}
          </p>
        </section>
      )}

      {result.warnings.length > 0 && (
        <div className="rounded-xl border border-amber-400/40 bg-amber-950/60 p-4 text-amber-100">
          <h3 className="font-semibold">Warnings</h3>
          <ul className="mt-2 list-disc pl-5 text-sm">
            {result.warnings.map((warning, index) => (
              <li key={index}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      <section aria-labelledby="confirmed-heading" className="space-y-3">
        <h3 id="confirmed-heading" className="text-lg font-semibold text-slate-50">
          Confirmed ({result.confirmed.length})
        </h3>
        {result.confirmed.length === 0 ? (
          <p className="text-slate-300">No requirements were confirmed with exact evidence.</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {result.confirmed.map((item) => (
              <li
                key={item.id}
                className="min-w-0 rounded-xl border-l-4 border-green-500 bg-green-50 p-4 text-slate-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-md bg-green-200 px-2 py-0.5 text-xs font-semibold text-green-900">
                    {item.field.replaceAll("_", " ")}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-800">
                    <span aria-hidden="true">✓</span> Verified
                  </span>
                </div>
                <p className="mt-2 break-words font-medium">{item.requirement}</p>
                <blockquote className="mt-2 break-words rounded-md bg-slate-200/80 p-2 text-sm text-slate-800">
                  "{item.evidence_quote}"
                </blockquote>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="unclear-heading" className="space-y-3">
        <h3 id="unclear-heading" className="text-lg font-semibold text-slate-50">
          Unclear ({result.unclear.length})
        </h3>
        {result.unclear.length === 0 ? (
          <p className="text-slate-300">No unclear statements were found.</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {result.unclear.map((item) => (
              <li
                key={item.id}
                className="min-w-0 rounded-xl border-l-4 border-yellow-500 bg-yellow-50 p-4 text-slate-900"
              >
                <p className="break-words font-medium">Unclear wording: "{item.original_phrase}"</p>
                <blockquote className="mt-2 break-words rounded-md bg-orange-100 p-2 text-sm text-orange-950">
                  "{item.evidence_quote}"
                </blockquote>
                <p className="mt-2 break-words text-sm italic text-slate-700">
                  Why?: {item.explanation}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="missing-heading" className="space-y-3">
        <h3 id="missing-heading" className="text-lg font-semibold text-slate-50">
          Missing ({result.missing.length})
        </h3>
        {result.missing.length === 0 ? (
          <p className="text-slate-300">No missing fields were found.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {result.missing.map((item) => (
              <li
                key={item.id}
                className="min-w-0 rounded-xl border-l-4 border-red-500 bg-red-50 p-4 text-slate-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="break-words font-medium">{item.label}</p>
                  <span className="rounded-md bg-red-200 px-2 py-0.5 text-xs font-semibold text-red-900">
                    NOT STATED
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-700">Not stated</p>
                <p className="mt-2 break-words text-sm text-slate-800">{questionForMissing(item.id)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
