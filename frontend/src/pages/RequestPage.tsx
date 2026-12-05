// Page 1: displays the BriefReady introduction, backend service status, and client request form.
import { useEffect, useState } from "react";

import { HealthStatus } from "../components/HealthStatus";
import { RequestForm } from "../features/request-analysis/RequestForm";
import type { ProjectType } from "../types/analysis";

const LOADING_STEPS = ["Extracting...", "Verifying quotes...", "Generating brief..."];

type Props = {
  requestText: string;
  projectType: ProjectType;
  status: "idle" | "loading" | "success" | "cancelled" | "error";
  errorMessage: string;
  hasResult: boolean;
  onChange: (value: string) => void;
  onProjectTypeChange: (value: ProjectType) => void;
  onSubmit: () => void;
  onCancel: () => void;
  onClear: () => void;
  onViewResults: () => void;
  onSwitchToDemo?: () => void;
};

export function RequestPage({
  requestText,
  projectType,
  status,
  errorMessage,
  hasResult,
  onChange,
  onProjectTypeChange,
  onSubmit,
  onCancel,
  onClear,
  onViewResults,
  onSwitchToDemo,
}: Props) {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (status !== "loading") {
      setStepIndex(0);
      return;
    }
    const timer = window.setInterval(() => {
      setStepIndex((i) => (i + 1) % LOADING_STEPS.length);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  return (
    <div className="animate-enter space-y-8 sm:space-y-12">
      <section
        aria-labelledby="intro-heading"
        className="rounded-2xl border border-white/15 bg-slate-950/35 p-6 shadow-[0_8px_24px_rgba(0,0,0,0.25)] backdrop-blur-sm sm:p-8"
      >
        <h1 id="intro-heading" className="text-3xl font-bold tracking-tight text-slate-50 sm:text-5xl">
          BriefReady
        </h1>
        <p className="mt-2 text-lg font-medium text-slate-200 sm:text-xl">We Never Guess. We Quote.</p>
        <p className="mt-4 max-w-2xl text-base text-slate-200">
          Paste a client request to separate confirmed requirements, unclear wording, and missing information.
          Every confirmed or unclear item is linked to the original text.
        </p>

        <div className="mt-6 border-t border-white/15 pt-4">
          <h2 id="status-heading" className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Service status
          </h2>
          <HealthStatus />
        </div>
      </section>

      <section
        aria-labelledby="request-heading"
        className="space-y-4 rounded-2xl border border-white/15 bg-slate-950/40 p-4 shadow-[0_8px_24px_rgba(0,0,0,0.25)] backdrop-blur-sm sm:p-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="request-heading" className="text-xl font-semibold text-slate-50">
            Analyse a client request
          </h2>
          {hasResult && (
            <button
              type="button"
              onClick={onViewResults}
              className="min-h-11 w-full rounded-md border border-white/25 bg-white/10 px-4 py-2 text-sm font-medium text-slate-50 backdrop-blur-md transition-all duration-200 hover:bg-white/20 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100 sm:w-auto"
            >
              View latest results
            </button>
          )}
        </div>

        <RequestForm
          value={requestText}
          projectType={projectType}
          disabled={status === "loading"}
          onChange={onChange}
          onProjectTypeChange={onProjectTypeChange}
          onSubmit={onSubmit}
          onCancel={onCancel}
          onClear={onClear}
        />

        <p role="status" className="text-slate-200">
          {status === "loading" && LOADING_STEPS[stepIndex]}
          {status === "cancelled" && "Analysis cancelled. Your request text is still here."}
        </p>
        {status === "error" && (
          <div role="alert" className="space-y-2 rounded-md border border-red-400/40 bg-red-950/70 p-3 text-red-100 backdrop-blur-md">
            <p>{errorMessage}</p>
            {onSwitchToDemo && (
              <button
                type="button"
                onClick={onSwitchToDemo}
                className="rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-medium text-slate-50 hover:bg-white/20"
              >
                Switch to Demo Mode
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
