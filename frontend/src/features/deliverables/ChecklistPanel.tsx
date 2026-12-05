// Lists interactive deliverables checkboxes derived only from confirmed requirements, with a copy action.
import { useState } from "react";

import { CopyButton } from "../../components/CopyButton";
import type { ChecklistItem } from "../../types/analysis";

type Props = {
  items: ChecklistItem[];
};

export function ChecklistPanel({ items }: Props) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const text = items
    .map((item) => `[${checked[item.id] ? "x" : " "}] ${item.text}`)
    .join("\n");

  function toggle(id: string) {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <section aria-labelledby="checklist-heading" className="space-y-3">
      <h3 id="checklist-heading" className="text-lg font-semibold text-slate-50">
        Deliverables checklist
      </h3>
      {items.length === 0 ? (
        <p className="text-slate-300">No checklist items yet. Items are created only from confirmed requirements.</p>
      ) : (
        <>
          <ul className="space-y-2 rounded-xl border border-white/15 bg-slate-950/35 p-4">
            {items.map((item) => (
              <li key={item.id} className="min-w-0">
                <label className="flex cursor-pointer items-start gap-3 text-slate-100">
                  <input
                    type="checkbox"
                    checked={Boolean(checked[item.id])}
                    onChange={() => toggle(item.id)}
                    className="mt-1 h-4 w-4 shrink-0 rounded border-white/30 accent-[#2563EB]"
                  />
                  <span className={`break-words ${checked[item.id] ? "line-through text-slate-400" : ""}`}>
                    {item.text}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <CopyButton text={text} label="Copy checklist" />
        </>
      )}
    </section>
  );
}
