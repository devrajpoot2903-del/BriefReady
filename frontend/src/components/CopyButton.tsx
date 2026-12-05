// Provides a labelled button that copies text and announces the result to assistive technology.
import { useState } from "react";

import { copyText } from "../utils/clipboard";

type Props = {
  text: string;
  label: string;
};

export function CopyButton({ text, label }: Props) {
  const [message, setMessage] = useState("");

  async function handleCopy() {
    const copied = await copyText(text);
    setMessage(copied ? "Copied." : "Copy failed. Select the text and copy it manually.");
  }

  return (
    <div className="flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <button
        type="button"
        onClick={handleCopy}
        className="min-h-11 w-full rounded-md border border-slate-400 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto"
      >
        {label}
      </button>
      <span role="status" className="text-sm text-slate-600">
        {message}
      </span>
    </div>
  );
}
