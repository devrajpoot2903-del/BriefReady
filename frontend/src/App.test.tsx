// Tests the BriefReady workflow: backend status, input rules, results display, safe errors, and clearing.
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import App from "./App";
import type { AnalysisResult } from "./types/analysis";

const REQUEST = "Build a modern website quickly, budget limited.";

const RESULT: AnalysisResult = {
  confirmed: [
    {
      id: "C1",
      field: "project_type",
      requirement: "The client wants a website.",
      evidence_quote: "Build a modern website",
    },
  ],
  unclear: [
    {
      id: "U1",
      field: "timeline",
      original_phrase: "quickly",
      explanation: "No delivery date is given.",
      evidence_quote: "quickly",
    },
  ],
  missing: [{ id: "M1", field: "budget", label: "Budget", status: "not_stated" }],
  brief: [{ title: "Project type", requirement_ids: ["C1"] }],
  checklist: [{ id: "K1", text: "Verify delivery of: The client wants a website.", requirement_id: "C1" }],
  questions: [
    { id: "Q1", text: "What budget range is available?", priority: "high", linked_item_ids: ["M1"] },
  ],
  warnings: [],
};

const healthOk = { ok: true, status: 200, json: async () => ({ status: "ok", service: "briefready-api" }) };

function stubApi(analyze: () => unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) => Promise.resolve(url.endsWith("/health") ? healthOk : analyze())),
  );
}

function typeRequest(text: string) {
  fireEvent.change(screen.getByLabelText("Client request"), { target: { value: text } });
}

describe("App shell", () => {
  it("shows the product name and tagline", () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    render(<App />);

    expect(screen.getByRole("heading", { level: 1, name: "BriefReady" })).toBeInTheDocument();
    expect(screen.getByText("We Never Guess. We Quote.")).toBeInTheDocument();
  });

  it("reports when the backend is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    render(<App />);

    expect(await screen.findByText(/Backend is unavailable/)).toBeInTheDocument();
  });

  it("reports when the backend is available", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(healthOk));

    render(<App />);

    expect(await screen.findByText("Backend is available.")).toBeInTheDocument();
  });
});

describe("request analysis", () => {
  it("disables analysis until a request is entered", () => {
    stubApi(() => healthOk);

    render(<App />);

    expect(screen.getByRole("button", { name: "Analyse request" })).toBeDisabled();
  });

  it("shows verified results on the results page and lets the user return to edit the request", async () => {
    stubApi(() => ({ ok: true, status: 200, json: async () => RESULT }));

    render(<App />);
    typeRequest(REQUEST);
    fireEvent.click(screen.getByRole("button", { name: "Analyse request" }));

    expect(await screen.findByRole("heading", { name: "Confirmed (1)" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Client request")).not.toBeInTheDocument();
    expect(screen.getByText("Build a modern website")).toBeInTheDocument();
    expect(screen.getByText("Not stated")).toBeInTheDocument();
    expect(screen.getByText("What budget range is available?")).toBeInTheDocument();

    const brief = screen.getByLabelText("Project brief") as HTMLTextAreaElement;
    expect(brief.value).toContain("Project type:");
    expect(brief.value).toContain("Open items (not confirmed):");

    fireEvent.click(screen.getByRole("button", { name: "Edit request" }));
    expect(screen.getByLabelText("Client request")).toHaveValue(REQUEST);
    expect(screen.getByRole("button", { name: "View latest results" })).toBeInTheDocument();
  });

  it("keeps the request and shows a safe message when analysis fails", async () => {
    stubApi(() => ({
      ok: false,
      status: 503,
      json: async () => ({ detail: "AI analysis is not configured on the server." }),
    }));

    render(<App />);
    typeRequest(REQUEST);
    fireEvent.click(screen.getByRole("button", { name: "Analyse request" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("AI analysis is not configured on the server.");
    expect(screen.getByLabelText("Client request")).toHaveValue(REQUEST);
  });

  it("clears the request and results", async () => {
    stubApi(() => ({ ok: true, status: 200, json: async () => RESULT }));

    render(<App />);
    typeRequest(REQUEST);
    fireEvent.click(screen.getByRole("button", { name: "Analyse request" }));
    await screen.findByRole("heading", { name: "Confirmed (1)" });

    fireEvent.click(screen.getByRole("button", { name: "Clear" }));

    expect(screen.getByLabelText("Client request")).toHaveValue("");
    expect(screen.queryByRole("heading", { name: "Confirmed (1)" })).not.toBeInTheDocument();
  });

  it("cancels an in-flight request and keeps the request text", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string, init?: RequestInit) => {
        if (url.endsWith("/health")) {
          return Promise.resolve(healthOk);
        }
        return new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        });
      }),
    );

    render(<App />);
    typeRequest(REQUEST);
    fireEvent.click(screen.getByRole("button", { name: "Analyse request" }));

    const cancelButton = screen.getByRole("button", { name: "Cancel" });
    fireEvent.click(cancelButton);

    expect(await screen.findByText("Analysis cancelled. Your request text is still here.")).toBeInTheDocument();
    expect(screen.getByLabelText("Client request")).toHaveValue(REQUEST);
  });
});
