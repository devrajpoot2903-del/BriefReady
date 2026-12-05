// Displays confirmed, unclear, and missing items with their verified evidence, using text labels rather than colour alone.
import type { AnalysisResult } from "../../types/analysis";

type Props = {
  result: AnalysisResult;
};

export function ResultsPanel({ result }: Props) {
  return (
    <div className="space-y-8">
      {result.warnings.length > 0 && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4">
          <h3 className="font-semibold">Warnings</h3>
          <ul className="mt-2 list-disc pl-5 text-sm">
            {result.warnings.map((warning, index) => (
              <li key={index}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      <section aria-labelledby="confirmed-heading" className="space-y-3">
        <h3 id="confirmed-heading" className="text-lg font-semibold">
          Confirmed ({result.confirmed.length})
        </h3>
        {result.confirmed.length === 0 ? (
          <p className="text-slate-700">No requirements were confirmed with exact evidence.</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {result.confirmed.map((item) => (
              <li key={item.id} className="min-w-0 rounded-lg border border-slate-200 bg-white p-4">
                <p className="break-words font-medium">{item.requirement}</p>
                <p className="mt-2 text-sm text-slate-600">Source quote from the request:</p>
                <blockquote className="mt-1 break-words border-l-4 border-slate-300 pl-3 text-sm sm:text-base">
                  {item.evidence_quote}
                </blockquote>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="unclear-heading" className="space-y-3">
        <h3 id="unclear-heading" className="text-lg font-semibold">
          Unclear ({result.unclear.length})
        </h3>
        {result.unclear.length === 0 ? (
          <p className="text-slate-700">No unclear statements were found.</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {result.unclear.map((item) => (
              <li key={item.id} className="min-w-0 rounded-lg border border-slate-200 bg-white p-4">
                <p className="break-words font-medium">Unclear wording: "{item.original_phrase}"</p>
                <p className="mt-1 break-words text-slate-700">{item.explanation}</p>
                <blockquote className="mt-2 break-words border-l-4 border-slate-300 pl-3 text-sm sm:text-base">
                  {item.evidence_quote}
                </blockquote>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="missing-heading" className="space-y-3">
        <h3 id="missing-heading" className="text-lg font-semibold">
          Missing ({result.missing.length})
        </h3>
        {result.missing.length === 0 ? (
          <p className="text-slate-700">No missing fields were found.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {result.missing.map((item) => (
              <li key={item.id} className="min-w-0 rounded-lg border border-slate-200 bg-white p-4">
                <p className="break-words font-medium">{item.label}</p>
                <p className="mt-1 text-slate-700">Not stated</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
