// Coordinates the two-page BriefReady workflow: Request input page and Results review page.
import { useEffect, useRef, useState } from "react";

import { ComparisonTable } from "./components/ComparisonTable";
import { Footer } from "./components/Footer";
import { Hero } from "./components/Hero";
import { HowItWorks } from "./components/HowItWorks";
import { ScopeChangeRadar } from "./features/scope-change/ScopeChangeRadar";
import { RequestPage } from "./pages/RequestPage";
import { ResultsPage } from "./pages/ResultsPage";
import { analyzeWithMode } from "./services/api";
import type {
  AnalysisMode,
  AnalysisResult,
  ProjectType,
  ResultSourceMode,
} from "./types/analysis";

type Status = "idle" | "loading" | "success" | "cancelled" | "error";
type Page = "request" | "results";

export default function App() {
  const [page, setPage] = useState<Page>("request");
  const [requestText, setRequestText] = useState("");
  const [projectType, setProjectType] = useState<ProjectType>("website");
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>("backend");
  const [resultSourceMode, setResultSourceMode] = useState<ResultSourceMode | null>(null);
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
    setResultSourceMode(null);
    setErrorMessage("");

    try {
      const { result: analyzed, sourceMode } = await analyzeWithMode(
        requestText,
        analysisMode,
        projectType,
        controller.signal,
      );
      setResult(analyzed);
      setResultSourceMode(sourceMode);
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
    setResultSourceMode(null);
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
          <nav aria-label="Primary" className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setAnalysisMode((mode) => (mode === "backend" ? "demo" : "backend"))
              }
              aria-label="Toggle analysis mode"
              className={`min-h-10 rounded-md border px-3 py-1.5 text-xs font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100 ${
                analysisMode === "backend"
                  ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30"
                  : "border-white/25 bg-white/10 text-slate-200 hover:bg-white/20"
              }`}
            >
              {analysisMode === "backend" ? "Backend Gemini AI" : "Demo Mode"}
            </button>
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

      <main id="main" className="mx-auto max-w-5xl space-y-10 px-4 py-8 sm:px-6 sm:py-12">
        <Hero onStartDemo={() => setPage("request")} />

        <div id="demo">
          {page === "results" && result ? (
            <ResultsPage
              originalRequest={lastAnalyzedRequest}
              result={result}
              sourceMode={resultSourceMode}
              runId={runId}
              onBackToRequest={() => setPage("request")}
              onStartOver={handleClear}
            />
          ) : (
            <>
              <RequestPage
                requestText={requestText}
                projectType={projectType}
                status={status}
                errorMessage={errorMessage}
                hasResult={result !== null}
                onChange={setRequestText}
                onProjectTypeChange={setProjectType}
                onSubmit={handleAnalyze}
                onCancel={handleCancel}
                onClear={handleClear}
                onViewResults={() => setPage("results")}
                onSwitchToDemo={() => setAnalysisMode("demo")}
              />
              <ScopeChangeRadar />
            </>
          )}
        </div>

        <HowItWorks />
        <ComparisonTable />
      </main>

      <Footer />
    </div>
  );
}
