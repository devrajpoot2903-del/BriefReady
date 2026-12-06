// Page 2: tabbed review workspace for Analysis, Brief & Checklist, Client Questions, and Scope Integrity.
import { useState } from "react";

import { BriefEditor, buildBriefText } from "../features/brief-editor/BriefEditor";
import { QuestionsPanel } from "../features/client-questions/QuestionsPanel";
import { ChecklistPanel } from "../features/deliverables/ChecklistPanel";
import { ResultsPanel } from "../features/results/ResultsPanel";
import { ScopeIntegrityWorkspace } from "../features/scope-integrity/ScopeIntegrityWorkspace";
import type { AnalysisResult, ResultSourceMode } from "../types/analysis";

type Tab = "analysis" | "brief" | "questions";

type Props = {
  originalRequest: string;
  result: AnalysisResult;
  sourceMode?: ResultSourceMode | null;
  runId: number;
  onBackToRequest: () => void;
  onStartOver: () => void;
};

export function ResultsPage({
  originalRequest,
  result,
  sourceMode,
  runId,
  onBackToRequest,
  onStartOver,
}: Props) {
  const [activeTab, setActiveTab] = useState<Tab>("analysis");
  const questionsText = result.questions.map((q, i) => `${i + 1}. ${q.text}`).join("\n");

  return (
    <section
      aria-labelledby="results-heading"
      className="animate-enter space-y-8 rounded-2xl border border-white/15 bg-slate-950/40 p-4 shadow-[0_8px_24px_rgba(0,0,0,0.25)] backdrop-blur-sm sm:space-y-10 sm:p-6"
    >
      <div className="flex flex-col gap-4 border-b border-white/15 pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 id="results-heading" className="text-2xl font-bold text-slate-50 sm:text-3xl">
              Review results
            </h1>
            {sourceMode && (
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  sourceMode === "backend_ai"
                    ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-100"
                    : "border-white/25 bg-white/10 text-slate-200"
                }`}
              >
                {sourceMode === "backend_ai"
                  ? "Powered by Backend Gemini AI"
                  : "Demo Mode (Rule-Based)"}
              </span>
            )}
          </div>
          <p className="mt-1 text-slate-200">
            Draft for human review. Confirm each item with the client before development starts.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:shrink-0">
          <button
            type="button"
            onClick={onBackToRequest}
            className="min-h-11 w-full rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-sm font-medium text-slate-50 transition-all duration-200 hover:bg-white/20 sm:w-auto"
          >
            Edit request
          </button>
          <button
            type="button"
            onClick={onStartOver}
            className="min-h-11 w-full rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-sm font-medium text-slate-50 transition-all duration-200 hover:bg-white/20 sm:w-auto"
          >
            Clear / Reset
          </button>
        </div>
      </div>

      <div role="tablist" aria-label="Results sections" className="flex flex-wrap gap-2 border-b border-white/15 pb-3">
        {(
          [
            ["analysis", "Analysis"],
            ["brief", "Brief & Checklist"],
            ["questions", "Client Questions"],
          ] as const
        ).map(([tabId, label]) => (
          <button
            key={tabId}
            type="button"
            role="tab"
            aria-selected={activeTab === tabId}
            onClick={() => setActiveTab(tabId)}
            className={`min-h-10 rounded-xl px-4 py-2 text-sm font-medium transition-all duration-200 ${
              activeTab === tabId
                ? "bg-[#2563EB] text-white"
                : "border border-white/15 bg-white/10 text-slate-200 hover:bg-white/20"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === "analysis" && (
        <ResultsPanel originalRequest={originalRequest} result={result} />
      )}

      {activeTab === "brief" && (
        <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
          <div className="min-w-0">
            <BriefEditor
              key={runId}
              initialText={buildBriefText(result, originalRequest)}
              questionsText={questionsText}
            />
          </div>
          <div className="min-w-0">
            <ChecklistPanel items={result.checklist} />
          </div>
        </div>
      )}

      {activeTab === "questions" && <QuestionsPanel questions={result.questions} />}

      {originalRequest && (
        <ScopeIntegrityWorkspace
          key={runId}
          originalRequest={originalRequest}
          analysis={result}
        />
      )}
    </section>
  );
}
