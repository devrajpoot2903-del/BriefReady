// Builds a draft brief from confirmed requirements and open items, and lets the user edit and copy it.
import { useState } from "react";

import { CopyButton } from "../../components/CopyButton";
import type { AnalysisResult } from "../../types/analysis";

export function buildBriefText(result: AnalysisResult): string {
  const sections = result.brief.map((section) => {
    const lines = section.requirement_ids.flatMap((id) => {
      const item = result.confirmed.find((confirmed) => confirmed.id === id);
      return item ? [`- ${item.requirement} (Source: "${item.evidence_quote}")`] : [];
    });
    return [`${section.title}:`, ...lines].join("\n");
  });

  const openItems = [
    ...result.unclear.map((item) => `- Unclear: "${item.original_phrase}". ${item.explanation}`),
    ...result.missing.map((item) => `- ${item.label}: Not stated`),
  ];

  const parts = [
    sections.length > 0 ? sections.join("\n\n") : "No requirements have been confirmed yet.",
    openItems.length > 0 ? `Open items (not confirmed):\n${openItems.join("\n")}` : "",
  ];

  return parts.filter(Boolean).join("\n\n");
}

type Props = {
  initialText: string;
};

export function BriefEditor({ initialText }: Props) {
  const [text, setText] = useState(initialText);

  return (
    <section aria-labelledby="brief-heading" className="space-y-3">
      <h3 id="brief-heading" className="text-lg font-semibold">
        Editable brief
      </h3>
      <p className="text-sm text-slate-600">Draft for human review. Edit it before you copy or use it.</p>
      <label htmlFor="brief-text" className="block font-medium">
        Project brief
      </label>
      <textarea
        id="brief-text"
        rows={12}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="min-h-60 w-full rounded-lg border border-slate-300 bg-white p-3 font-mono text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:min-h-72"
      />
      <CopyButton text={text} label="Copy brief" />
    </section>
  );
}
