// Coordinates the two-page BriefReady workflow: Request input page and Results review page.
import { useEffect, useRef, useState } from "react";

import { ScopeChangeRadar } from "./features/scope-change/ScopeChangeRadar";
import { RequestPage } from "./pages/RequestPage";
import { ResultsPage } from "./pages/ResultsPage";
import { analyzeRequest } from "./services/api";
import type { AnalysisResult } from "./types/analysis";

type Status = "idle" | "loading" | "success" | "cancelled" | "error";
type Page = "request" | "results";

export default function App() {
  const [page, setPage] = useState<Page>("request");
  const [requestText, setRequestText] = useState("");
  const [lastAnalyzedRequest, setLastAnalyzedRequest] = useState("");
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
      setLastAnalyzedRequest(requestText);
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
    setLastAnalyzedRequest("");
    setResult(null);
    setErrorMessage("");
    setStatus("idle");
    setPage("request");
  }

  return (
    <div className="min-h-screen text-slate-50">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded focus:bg-slate-950/90 focus:px-3 focus:py-2 focus:text-slate-50 focus:ring-1 focus:ring-white/25"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-10 border-b border-white/15 bg-slate-950/40 backdrop-blur-sm transition-colors duration-200">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="h-3 w-3 rounded-full bg-slate-200" />
            <p className="text-lg font-bold tracking-tight text-slate-50">BriefReady</p>
          </div>
          <nav aria-label="Primary" className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage("request")}
              aria-current={page === "request" ? "page" : undefined}
              className={`min-h-10 rounded-md px-3 py-2 text-sm font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100 ${
                page === "request"
                  ? "bg-white/20 text-slate-50 ring-1 ring-white/30 backdrop-blur-md"
                  : "text-slate-200 hover:bg-white/10 hover:text-slate-50"
              }`}
            >
              Request
            </button>
            {result && (
              <button
                type="button"
                onClick={() => setPage("results")}
                aria-current={page === "results" ? "page" : undefined}
                className={`min-h-10 rounded-md px-3 py-2 text-sm font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100 ${
                  page === "results"
                    ? "bg-white/20 text-slate-50 ring-1 ring-white/30 backdrop-blur-md"
                    : "text-slate-200 hover:bg-white/10 hover:text-slate-50"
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
            originalRequest={lastAnalyzedRequest}
            result={result}
            runId={runId}
            onBackToRequest={() => setPage("request")}
            onStartOver={handleClear}
          />
        ) : (
          <>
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
            <ScopeChangeRadar />
          </>
        )}
      </main>
    </div>
  );
}
