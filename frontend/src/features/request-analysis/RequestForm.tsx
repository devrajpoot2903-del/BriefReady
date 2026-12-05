// Provides the request input with project-type selector, sample presets, counts, and submit/clear controls.
import type { ProjectType } from "../../types/analysis";
import { MAX_INPUT_CHARS } from "../../types/analysis";

const SAMPLES = [
  {
    label: "Sample A: Vague",
    text: "Build a modern website quickly, budget limited",
  },
  {
    label: "Sample B: Medium",
    text: "Need a 5-page portfolio website for my photography business with contact form and WhatsApp button. Deadline 2 weeks.",
  },
  {
    label: "Sample C: Detailed",
    text: "Need 5-page website for bakery in Pune. Pages: Home, Menu, About, Gallery, Contact. Client will provide photos and text. Budget Rs 25000. Deadline Dec 25. Tech: WordPress. Need launch before Christmas.",
  },
] as const;

type Props = {
  value: string;
  projectType: ProjectType;
  disabled: boolean;
  onChange: (value: string) => void;
  onProjectTypeChange: (value: ProjectType) => void;
  onSubmit: () => void;
  onCancel: () => void;
  onClear: () => void;
};

export function RequestForm({
  value,
  projectType,
  disabled,
  onChange,
  onProjectTypeChange,
  onSubmit,
  onCancel,
  onClear,
}: Props) {
  const canSubmit = !disabled && value.trim().length > 0;
  const trimmed = value.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSubmit) onSubmit();
      }}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-slate-200">Samples:</span>
          {SAMPLES.map((sample) => (
            <button
              key={sample.label}
              type="button"
              disabled={disabled}
              onClick={() => onChange(sample.text)}
              className="min-h-9 rounded-lg border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-slate-100 transition-colors duration-200 hover:bg-white/20 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100"
            >
              {sample.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="project-type-select" className="text-sm font-medium text-slate-200">
            Project type
          </label>
          <select
            id="project-type-select"
            value={projectType}
            disabled={disabled}
            onChange={(event) => onProjectTypeChange(event.target.value as ProjectType)}
            className="min-h-9 rounded-lg border border-white/20 bg-slate-950/60 px-3 py-1 text-sm text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100 disabled:opacity-50"
          >
            <option value="website">Website Development</option>
            <option value="app">App Development</option>
            <option value="design">UI/UX Design</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="request-text" className="block font-semibold text-slate-50">
          Client request
        </label>
        <textarea
          id="request-text"
          rows={8}
          maxLength={MAX_INPUT_CHARS}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          aria-describedby="request-help"
          className="mt-2 min-h-[200px] w-full rounded-xl border border-white/15 bg-slate-950/45 p-3 text-base text-slate-50 transition-colors duration-200 focus:border-white/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100 disabled:opacity-60"
        />
        <div id="request-help" className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-300">
          <span>Do not paste unnecessary personal or confidential information.</span>
          <span className="font-mono text-xs">
            {value.length}/{MAX_INPUT_CHARS} chars · {wordCount} words
          </span>
        </div>
      </div>

      <p className="text-sm text-slate-300">
        The submitted text is sent to Google Gemini for analysis. BriefReady does not save requests in this version.
      </p>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button
          type="submit"
          disabled={!canSubmit}
          className="min-h-11 w-full rounded-xl bg-[#2563EB] px-6 py-2.5 text-base font-semibold text-white shadow-sm transition-all duration-200 hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 sm:w-auto"
        >
          {disabled ? "Analysing…" : "Analyze Request"}
        </button>
        {disabled && (
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 w-full rounded-xl border border-white/25 bg-white/10 px-4 py-2 font-medium text-slate-50 transition-all duration-200 hover:bg-white/20 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100 sm:w-auto"
          >
            Cancel
          </button>
        )}
        <button
          type="button"
          onClick={onClear}
          disabled={disabled}
          className="min-h-11 w-full rounded-xl border border-white/25 bg-white/10 px-4 py-2 font-medium text-slate-50 transition-all duration-200 hover:bg-white/20 active:scale-[0.99] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-100 sm:w-auto"
        >
          Clear / Reset
        </button>
      </div>
    </form>
  );
}
