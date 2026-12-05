// Explains the three core Quote-or-Flag principles in a 3-card grid.
const STEPS = [
  {
    title: "1. Quote",
    description:
      "Every confirmed requirement must carry an exact quotation verified against the original client message.",
  },
  {
    title: "2. Flag",
    description:
      "Subjective or unmeasured phrases like 'modern', 'quickly', or 'limited' are flagged as Unclear with why.",
  },
  {
    title: "3. Never Guess",
    description:
      "Unstated fields are marked Not Stated instead of inventing tech stacks, timelines, or pricing.",
  },
] as const;

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-it-works-heading" className="space-y-4">
      <h2 id="how-it-works-heading" className="text-xl font-semibold text-slate-50">
        How It Works
      </h2>
      <div className="grid gap-4 md:grid-cols-3">
        {STEPS.map((step) => (
          <article
            key={step.title}
            className="rounded-xl border border-white/15 bg-slate-950/35 p-4 backdrop-blur-sm"
          >
            <h3 className="font-semibold text-slate-50">{step.title}</h3>
            <p className="mt-2 text-sm text-slate-200">{step.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
