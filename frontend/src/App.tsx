// Coordinates the two-page BriefReady workflow: Request input page and Results review page.
import { useEffect, useRef, useState } from "react";

import { RequestPage } from "./pages/RequestPage";
import { ResultsPage } from "./pages/ResultsPage";
import { analyzeRequest } from "./services/api";
import type { AnalysisResult } from "./types/analysis";

type Status = "idle" | "loading" | "success" | "cancelled" | "error";
type Page = "request" | "results";

export default function App() {
  const [page, setPage] = useState<Page>("request");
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
      setPage("results");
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
    setPage("request");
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
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <p className="text-lg font-bold">BriefReady</p>
          <nav aria-label="Primary" className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage("request")}
              aria-current={page === "request" ? "page" : undefined}
              className={`min-h-10 rounded-md px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                page === "request" ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              Request
            </button>
            {result && (
              <button
                type="button"
                onClick={() => setPage("results")}
                aria-current={page === "results" ? "page" : undefined}
                className={`min-h-10 rounded-md px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  page === "results" ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                Results
              </button>
            )}
          </nav>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        {page === "results" && result ? (
          <ResultsPage
            result={result}
            runId={runId}
            onBackToRequest={() => setPage("request")}
            onStartOver={handleClear}
          />
        ) : (
          <RequestPage
            requestText={requestText}
            status={status}
            errorMessage={errorMessage}
            hasResult={result !== null}
            onChange={setRequestText}
            onSubmit={handleAnalyze}
            onCancel={handleCancel}
            onClear={handleClear}
            onViewResults={() => setPage("results")}
          />
        )}
      </main>
    </div>
  );
}
