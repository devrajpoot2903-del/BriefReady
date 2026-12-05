// Calls the BriefReady backend health and analysis endpoints using the public API base URL.
import type {
  AnalysisMode,
  AnalysisResult,
  ProjectType,
  ResultSourceMode,
} from "../types/analysis";
import { enforceEvidenceVerification } from "../utils/evidence";
import { analyzeLocally, applyProjectTemplate } from "./analyzer";

export type HealthResponse = {
  status: "ok";
  service: string;
};

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";

export async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const response = await fetch(`${API_BASE_URL}/health`, { signal });

  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}`);
  }

  const data: unknown = await response.json();

  if (typeof data !== "object" || data === null || (data as HealthResponse).status !== "ok") {
    throw new Error("Unexpected health response");
  }

  return data as HealthResponse;
}

export async function analyzeRequest(requestText: string, signal?: AbortSignal): Promise<AnalysisResult> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/api/v1/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ request_text: requestText }),
      signal,
    });
  } catch (error) {
    if (signal?.aborted || (error instanceof DOMException && error.name === "AbortError")) {
      throw new DOMException("Analysis request was cancelled.", "AbortError");
    }
    throw new Error("Could not reach the BriefReady server. Check that the backend is running.");
  }

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  const data = (await response.json()) as AnalysisResult;
  return enforceEvidenceVerification(data, requestText);
}

export async function analyzeWithMode(
  requestText: string,
  mode: AnalysisMode,
  projectType: ProjectType,
  signal?: AbortSignal,
): Promise<{ result: AnalysisResult; sourceMode: ResultSourceMode }> {
  if (mode === "demo") {
    return {
      result: analyzeLocally(requestText, projectType),
      sourceMode: "demo_mode",
    };
  }

  const backendResult = await analyzeRequest(requestText, signal);
  return {
    result: applyProjectTemplate(backendResult, projectType),
    sourceMode: "backend_ai",
  };
}

async function readErrorMessage(response: Response): Promise<string> {
  const fallback = `Analysis failed (status ${response.status}). Please try again.`;

  try {
    const body = (await response.json()) as { detail?: unknown };
    return typeof body.detail === "string" ? body.detail : fallback;
  } catch {
    return fallback;
  }
}
