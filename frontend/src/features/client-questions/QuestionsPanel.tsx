// Lists clarification questions linked to unclear or missing items, with per-question and bulk copy actions.
import { useState } from "react";

import type { Question } from "../../types/analysis";
import { copyText } from "../../utils/clipboard";

type Props = {
  questions: Question[];
};

export function QuestionsPanel({ questions }: Props) {
  const [toast, setToast] = useState("");
  const allText = questions.map((question, index) => `${index + 1}. ${question.text}`).join("\n");

  async function handleCopy(text: string) {
    const ok = await copyText(text);
    setToast(ok ? "Copied!" : "Copy failed. Select the text and copy it manually.");
  }

  return (
    <section aria-labelledby="questions-heading" className="space-y-3">
      <h3 id="questions-heading" className="text-lg font-semibold text-slate-50">
        Client clarification questions
      </h3>
      {questions.length === 0 ? (
        <p className="text-slate-300">No clarification questions were generated.</p>
      ) : (
        <>
          <ol className="list-decimal space-y-3 rounded-xl border border-white/15 bg-slate-950/35 p-4 pl-8">
            {questions.map((question) => (
              <li key={question.id} className="min-w-0 text-slate-50">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="break-words">{question.text}</p>
                    <p className="mt-1 text-sm text-slate-300">
                      Priority: {question.priority}. Linked to: {question.linked_item_ids.join(", ")}.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy(question.text)}
                    aria-label={`Copy question: ${question.text}`}
                    className="min-h-9 shrink-0 rounded-lg border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-slate-100 transition-colors duration-200 hover:bg-white/20"
                  >
                    Copy
                  </button>
                </div>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleCopy(allText)}
              className="min-h-11 w-full rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-sm font-medium text-slate-50 transition-all duration-200 hover:bg-white/20 sm:w-auto"
            >
              Copy All Questions
            </button>
            {toast && (
              <span role="status" className="text-sm font-medium text-slate-200">
                {toast}
              </span>
            )}
          </div>
        </>
      )}
    </section>
  );
}
