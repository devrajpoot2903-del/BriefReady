// Page 1: displays the BriefReady introduction, backend service status, and client request form.
import { HealthStatus } from "../components/HealthStatus";
import { RequestForm } from "../features/request-analysis/RequestForm";

type Props = {
  requestText: string;
  status: "idle" | "loading" | "success" | "cancelled" | "error";
  errorMessage: string;
  hasResult: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
  onClear: () => void;
  onViewResults: () => void;
};

export function RequestPage({
  requestText,
  status,
  errorMessage,
  hasResult,
  onChange,
  onSubmit,
  onCancel,
  onClear,
  onViewResults,
}: Props) {
  return (
    <div className="space-y-8 sm:space-y-12">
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
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="request-heading" className="text-xl font-semibold">
            Analyse a client request
          </h2>
          {hasResult && (
            <button
              type="button"
              onClick={onViewResults}
              className="min-h-11 w-full rounded-md border border-slate-400 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto"
            >
              View latest results
            </button>
          )}
        </div>

        <RequestForm
          value={requestText}
          disabled={status === "loading"}
          onChange={onChange}
          onSubmit={onSubmit}
          onCancel={onCancel}
          onClear={onClear}
        />

        <p role="status" className="text-slate-700">
          {status === "loading" && "Analysing the request. This can take a few seconds."}
          {status === "cancelled" && "Analysis cancelled. Your request text is still here."}
        </p>
        {status === "error" && (
          <p role="alert" className="rounded-md border border-red-300 bg-red-50 p-3 text-red-900">
            {errorMessage}
          </p>
        )}
      </section>
    </div>
  );
}
