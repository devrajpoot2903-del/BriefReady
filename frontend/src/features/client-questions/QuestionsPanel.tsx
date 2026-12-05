// Lists clarification questions linked to unclear or missing items, with priority and a copy action.
import { CopyButton } from "../../components/CopyButton";
import type { Question } from "../../types/analysis";

type Props = {
  questions: Question[];
};

export function QuestionsPanel({ questions }: Props) {
  const text = questions.map((question, index) => `${index + 1}. ${question.text}`).join("\n");

  return (
    <section aria-labelledby="questions-heading" className="space-y-3">
      <h3 id="questions-heading" className="text-lg font-semibold">
        Client clarification questions
      </h3>
      {questions.length === 0 ? (
        <p className="text-slate-700">No clarification questions were generated.</p>
      ) : (
        <>
          <ol className="list-decimal space-y-3 rounded-lg border border-slate-200 bg-white p-4 pl-8">
            {questions.map((question) => (
              <li key={question.id} className="min-w-0">
                <p className="break-words">{question.text}</p>
                <p className="mt-1 text-sm text-slate-600">
                  Priority: {question.priority}. Linked to: {question.linked_item_ids.join(", ")}.
                </p>
              </li>
            ))}
          </ol>
          <CopyButton text={text} label="Copy questions" />
        </>
      )}
    </section>
  );
}
