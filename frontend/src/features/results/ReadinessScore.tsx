// Displays the information-completeness Readiness Score with a circular SVG progress ring and breakdown.
type Props = {
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
};

export function ReadinessScore({ confirmedCount, unclearCount, missingCount }: Props) {
  const raw = 100 - missingCount * 10 - unclearCount * 5;
  const score = Math.max(0, Math.min(98, raw));

  const status =
    score <= 40
      ? { color: "#EF4444", label: "Not Ready - Don't Start" }
      : score <= 70
        ? { color: "#F59E0B", label: "Needs Clarification" }
        : { color: "#10B981", label: "Ready to Draft Proposal" };

  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (score / 100) * circumference;

  return (
    <section
      aria-labelledby="readiness-heading"
      className="flex flex-col gap-4 rounded-xl border border-white/15 bg-slate-950/35 p-4 sm:flex-row sm:items-center"
    >
      <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
        <svg className="h-20 w-20 -rotate-90" viewBox="0 0 72 72" aria-hidden="true">
          <circle
            cx="36"
            cy="36"
            r={radius}
            fill="none"
            stroke="rgba(255, 255, 255, 0.15)"
            strokeWidth="6"
          />
          <circle
            cx="36"
            cy="36"
            r={radius}
            fill="none"
            stroke={status.color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <span
          data-testid="readiness-score-value"
          className="absolute text-lg font-bold text-slate-50"
          style={{ color: status.color }}
        >
          {score}
        </span>
      </div>

      <div className="min-w-0 space-y-1">
        <h3 id="readiness-heading" className="text-lg font-semibold text-slate-50">
          Readiness Score: <span style={{ color: status.color }}>{status.label}</span>
        </h3>
        <p className="text-sm font-medium text-slate-200">
          {confirmedCount} Confirmed | {unclearCount} Unclear (-5 each) | {missingCount} Missing (-10 each)
        </p>
        <p className="text-xs text-slate-300">
          Information-completeness indicator (100 - Missing×10 - Unclear×5, clamped 0–98), not a guarantee to start development.
        </p>
      </div>
    </section>
  );
}
