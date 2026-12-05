// Provides the request input with a length counter, a privacy notice, and submit and clear controls.
import { MAX_REQUEST_CHARS } from "../../types/analysis";

type Props = {
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
  onClear: () => void;
};

export function RequestForm({ value, disabled, onChange, onSubmit, onCancel, onClear }: Props) {
  const canSubmit = !disabled && value.trim().length > 0;
  const remaining = MAX_REQUEST_CHARS - value.length;

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSubmit) onSubmit();
      }}
    >
      <div>
        <label htmlFor="request-text" className="block font-semibold">
          Client request
        </label>
        <textarea
          id="request-text"
          rows={8}
          maxLength={MAX_REQUEST_CHARS}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          aria-describedby="request-help"
          className="mt-2 min-h-40 w-full rounded-lg border border-slate-300 bg-white p-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:bg-slate-100 sm:min-h-48"
        />
        <p id="request-help" className="mt-2 text-sm text-slate-600">
          {remaining.toLocaleString()} characters remaining. Do not paste unnecessary personal or confidential
          information.
        </p>
      </div>

      <p className="text-sm text-slate-600">
        The submitted text is sent to Google Gemini for analysis. BriefReady does not save requests in this version.
      </p>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button
          type="submit"
          disabled={!canSubmit}
          className="min-h-11 w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto"
        >
          {disabled ? "Analysing…" : "Analyse request"}
        </button>
        {disabled && (
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 w-full rounded-md border border-slate-400 bg-white px-4 py-2 font-medium hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto"
          >
            Cancel
          </button>
        )}
        <button
          type="button"
          onClick={onClear}
          disabled={disabled}
          className="min-h-11 w-full rounded-md border border-slate-400 bg-white px-4 py-2 font-medium hover:bg-slate-100 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto"
        >
          Clear
        </button>
      </div>
    </form>
  );
}
