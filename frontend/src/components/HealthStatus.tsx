// Shows whether the backend is reachable, using text so status is not conveyed by colour alone.
import { useEffect, useState } from "react";

import { fetchHealth } from "../services/api";

type Status = "checking" | "available" | "unavailable";

const messages: Record<Status, string> = {
  checking: "Checking backend connection…",
  available: "Backend is available.",
  unavailable: "Backend is unavailable. Start the API server and try again.",
};

export function HealthStatus() {
  const [status, setStatus] = useState<Status>("checking");

  useEffect(() => {
    const controller = new AbortController();

    fetchHealth(controller.signal)
      .then(() => setStatus("available"))
      .catch(() => {
        if (!controller.signal.aborted) {
          setStatus("unavailable");
        }
      });

    return () => controller.abort();
  }, []);

  return <p role="status" className="mt-3 text-slate-700">{messages[status]}</p>;
}
