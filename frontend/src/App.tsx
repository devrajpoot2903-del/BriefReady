// Coordinates the BriefReady workflow: backend status, request submission, and review of analysis results.
import { useEffect, useRef, useState } from "react";

import { HealthStatus } from "./components/HealthStatus";
import { BriefEditor, buildBriefText } from "./features/brief-editor/BriefEditor";
import { QuestionsPanel } from "./features/client-questions/QuestionsPanel";
import { ChecklistPanel } from "./features/deliverables/ChecklistPanel";
import { RequestForm } from "./features/request-analysis/RequestForm";
import { ResultsPanel } from "./features/results/ResultsPanel";
import { analyzeRequest } from "./services/api";
import type { AnalysisResult } from "./types/analysis";

type Status = "idle" | "loading" | "success" | "cancelled" | "error";

export default function App() {
  const [requestText, setRequestText] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [runId, setRunId] = useState(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => abortControllerRef.current?.abort();
  }, []);

  async function handleAnalyze() {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setStatus("loading");
    setResult(null);
    setErrorMessage("");

    try {
      setResult(await analyzeRequest(requestText, controller.signal));
      setRunId((id) => id + 1);
      setStatus("success");
    } catch (error) {
      if (controller.signal.aborted || (error instanceof DOMException && error.name === "AbortError")) {
        setStatus("cancelled");
        return;
      }
      setErrorMessage(error instanceof Error ? error.message : "Analysis failed. Please try again.");
      setStatus("error");
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  }

  function handleCancel() {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setStatus("cancelled");
  }

  function handleClear() {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setRequestText("");
    setResult(null);
    setErrorMessage("");
    setStatus("idle");
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:shadow"
      >
        Skip to content
      </a>

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <p className="text-lg font-bold">BriefReady</p>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:space-y-12 sm:px-6 sm:py-12">
        <section aria-labelledby="intro-heading">
          <h1 id="intro-heading" className="text-2xl font-bold sm:text-4xl">
            BriefReady
          </h1>
          <p className="mt-2 text-lg text-slate-700 sm:text-xl">We Never Guess. We Quote.</p>
          <p className="mt-4 max-w-2xl text-base text-slate-700">
            Paste a client request to separate confirmed requirements, unclear wording, and missing information.
            Every confirmed or unclear item is linked to the original text.
          </p>
        </section>

        <section aria-labelledby="status-heading" className="rounded-lg border border-slate-200 bg-white p-4 sm:p-6">
          <h2 id="status-heading" className="text-lg font-semibold">
            Service status
          </h2>
          <HealthStatus />
        </section>

        <section aria-labelledby="request-heading" className="space-y-4">
          <h2 id="request-heading" className="text-xl font-semibold">
            Analyse a client request
          </h2>
          <RequestForm
            value={requestText}
            disabled={status === "loading"}
            onChange={setRequestText}
            onSubmit={handleAnalyze}
            onCancel={handleCancel}
            onClear={handleClear}
          />
          <p role="status" className="text-slate-700">
            {status === "loading" && "Analysing the request. This can take a few seconds."}
            {status === "success" && "Analysis complete. Review and edit the results before using them."}
            {status === "cancelled" && "Analysis cancelled. Your request text is still here."}
          </p>
          {status === "error" && (
            <p role="alert" className="rounded-md border border-red-300 bg-red-50 p-3 text-red-900">
              {errorMessage}
            </p>
          )}
        </section>

        {result && (
          <section aria-labelledby="results-heading" className="space-y-8 sm:space-y-10">
            <div>
              <h2 id="results-heading" className="text-xl font-semibold">
                Review results
              </h2>
              <p className="mt-1 text-slate-700">
                Draft for human review. Confirm each item with the client before development starts.
              </p>
            </div>
            <ResultsPanel result={result} />
            <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
              <div className="min-w-0">
                <BriefEditor key={runId} initialText={buildBriefText(result)} />
              </div>
              <div className="min-w-0 space-y-8">
                <ChecklistPanel items={result.checklist} />
                <QuestionsPanel questions={result.questions} />
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
