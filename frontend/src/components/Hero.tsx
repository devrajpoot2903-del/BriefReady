// Displays the top Hero section with product badge, headline, and jump links to the workspace.
type Props = {
  onStartDemo: () => void;
};

export function Hero({ onStartDemo }: Props) {
  return (
    <section
      aria-labelledby="hero-heading"
      className="rounded-xl border border-white/15 bg-slate-950/35 p-6 backdrop-blur-sm sm:p-8"
    >
      <span className="inline-block rounded-full border border-blue-400/40 bg-[#2563EB]/20 px-3 py-1 text-xs font-semibold text-blue-200">
        Built for Freelancers
      </span>
      <h1 id="hero-heading" className="mt-4 text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">
        Turn Vague Client Requests Into Clear Project Briefs
      </h1>
      <p className="mt-2 text-lg font-medium text-slate-200">
        We Never Guess. We Quote. — Every requirement backed by source evidence.
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <a
          href="#demo"
          onClick={onStartDemo}
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-blue-700"
        >
          Try the Analyzer
        </a>
        <a
          href="#how-it-works"
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-medium text-slate-50 transition-colors duration-200 hover:bg-white/20"
        >
          See How It Works
        </a>
      </div>
    </section>
  );
}
