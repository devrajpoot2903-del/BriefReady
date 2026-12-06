// Compares General AI, Manual review, and BriefReady across evidence and scope-safety criteria.
const ROWS = [
  {
    capability: "Evidence",
    generalAi: "Often paraphrases without proof",
    manual: "Copy-pasted by hand",
    briefReady: "Exact quote verified against source",
  },
  {
    capability: "Missing detection",
    generalAi: "Frequently fills in defaults",
    manual: "Easy to overlook gaps",
    briefReady: "Explicitly flagged as Not Stated",
  },
  {
    capability: "Prevents assumptions",
    generalAi: "Guesses vague terms",
    manual: "Depends on reviewer discipline",
    briefReady: "Quote-or-Flag rejects unverified items",
  },
  {
    capability: "Client Questions",
    generalAi: "Generic or assumptive",
    manual: "Written from scratch",
    briefReady: "Neutral questions linked to gaps",
  },
] as const;

export function ComparisonTable() {
  return (
    <section
      aria-labelledby="comparison-heading"
      className="space-y-4 rounded-xl border border-white/15 bg-slate-950/35 p-4 backdrop-blur-sm sm:p-6"
    >
      <h2 id="comparison-heading" className="text-xl font-semibold text-slate-50">
        Why BriefReady
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-0 text-left text-sm text-slate-200">
          <thead>
            <tr className="text-slate-50">
              <th className="border-b border-white/15 py-2.5 pr-4 font-semibold">Capability</th>
              <th className="border-b border-white/15 py-2.5 pr-4 font-semibold">General AI</th>
              <th className="border-b border-white/15 py-2.5 pr-4 font-semibold">Manual</th>
              <th className="rounded-t-lg border-x border-t border-b border-sky-300/20 border-t-sky-300/40 bg-sky-400/[0.08] px-3.5 py-2.5 font-semibold text-slate-100">
                BriefReady
              </th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row, index) => {
              const isLast = index === ROWS.length - 1;
              const rowBorder = isLast ? "" : "border-b border-white/10";
              return (
                <tr key={row.capability}>
                  <td className={`${rowBorder} py-2.5 pr-4 font-medium text-slate-100`}>
                    {row.capability}
                  </td>
                  <td className={`${rowBorder} py-2.5 pr-4 text-slate-300`}>{row.generalAi}</td>
                  <td className={`${rowBorder} py-2.5 pr-4 text-slate-300`}>{row.manual}</td>
                  <td
                    className={`border-x border-sky-300/15 bg-sky-400/[0.04] px-3.5 py-2.5 font-medium text-slate-200 ${
                      isLast ? "rounded-b-lg border-b border-b-sky-300/15" : "border-b border-b-white/10"
                    }`}
                  >
                    {row.briefReady}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
