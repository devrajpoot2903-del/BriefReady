// Lists deliverables derived only from confirmed requirements, with a copy action.
import { CopyButton } from "../../components/CopyButton";
import type { ChecklistItem } from "../../types/analysis";

type Props = {
  items: ChecklistItem[];
};

export function ChecklistPanel({ items }: Props) {
  const text = items.map((item) => `[ ] ${item.text}`).join("\n");

  return (
    <section aria-labelledby="checklist-heading" className="space-y-3">
      <h3 id="checklist-heading" className="text-lg font-semibold">
        Deliverables checklist
      </h3>
      {items.length === 0 ? (
        <p className="text-slate-700">No checklist items yet. Items are created only from confirmed requirements.</p>
      ) : (
        <>
          <ul className="space-y-2 rounded-lg border border-slate-200 bg-white p-4">
            {items.map((item) => (
              <li key={item.id} className="flex min-w-0 gap-2">
                <span aria-hidden="true" className="shrink-0">☐</span>
                <span className="break-words">{item.text}</span>
              </li>
            ))}
          </ul>
          <CopyButton text={text} label="Copy checklist" />
        </>
      )}
    </section>
  );
}
