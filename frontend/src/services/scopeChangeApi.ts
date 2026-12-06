/** Calls the backend Scope Change Radar endpoint without exposing Gemini credentials. */

import type { ScopeChangeResponse } from "../types/scopeChange";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000"
).replace(/\/+$/, "");

export async function compareScopeChanges(
  originalRequest: string,
  followUp: string,
): Promise<ScopeChangeResponse> {
  const response = await fetch(`${API_BASE_URL}/api/v1/scope-changes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      original_request: originalRequest,
      follow_up: followUp,
    }),
  });

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const detail =
      typeof body === "object" && body !== null
        ? (body as Record<string, unknown>).detail
        : undefined;

    throw new Error(
      typeof detail === "string"
        ? detail
        : "Could not compare these messages. Please try again.",
    );
  }

  return body as ScopeChangeResponse;
}
