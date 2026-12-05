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
        <table className="w-full border-collapse text-left text-sm text-slate-200">
          <thead>
            <tr className="border-b border-white/15 text-slate-50">
              <th className="py-2 pr-4 font-semibold">Capability</th>
              <th className="py-2 pr-4 font-semibold">General AI</th>
              <th className="py-2 pr-4 font-semibold">Manual</th>
              <th className="rounded-t-lg bg-[#2563EB] px-3 py-2 font-semibold text-white">BriefReady</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {ROWS.map((row) => (
              <tr key={row.capability}>
                <td className="py-2.5 pr-4 font-medium text-slate-100">{row.capability}</td>
                <td className="py-2.5 pr-4">{row.generalAi}</td>
                <td className="py-2.5 pr-4">{row.manual}</td>
                <td className="bg-[#2563EB]/20 px-3 py-2.5 font-medium text-slate-50">{row.briefReady}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
