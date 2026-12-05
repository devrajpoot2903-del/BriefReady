// Page 2: displays the verified analysis results, editable brief, deliverables checklist, and client questions.
import { BriefEditor, buildBriefText } from "../features/brief-editor/BriefEditor";
import { QuestionsPanel } from "../features/client-questions/QuestionsPanel";
import { ChecklistPanel } from "../features/deliverables/ChecklistPanel";
import { ResultsPanel } from "../features/results/ResultsPanel";
import type { AnalysisResult } from "../types/analysis";

type Props = {
  result: AnalysisResult;
  runId: number;
  onBackToRequest: () => void;
  onStartOver: () => void;
};

export function ResultsPage({ result, runId, onBackToRequest, onStartOver }: Props) {
  return (
    <section aria-labelledby="results-heading" className="space-y-8 sm:space-y-10">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 id="results-heading" className="text-2xl font-bold sm:text-3xl">
            Review results
          </h1>
          <p className="mt-1 text-slate-700">
            Draft for human review. Confirm each item with the client before development starts.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:shrink-0">
          <button
            type="button"
            onClick={onBackToRequest}
            className="min-h-11 w-full rounded-md border border-slate-400 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto"
          >
            Edit request
          </button>
          <button
            type="button"
            onClick={onStartOver}
            className="min-h-11 w-full rounded-md border border-slate-400 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto"
          >
            Clear
          </button>
        </div>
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
  );
}
