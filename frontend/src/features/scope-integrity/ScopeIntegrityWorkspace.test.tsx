/** Tests the follow-up review and copyable decision-packet flow. */

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { compareScopeChanges } from "../../services/scopeChangeApi";
import type { AnalysisResult } from "../../types/analysis";
import type { ScopeChangeResponse } from "../../types/scopeChange";
import { ScopeIntegrityWorkspace } from "./ScopeIntegrityWorkspace";

vi.mock("../../services/scopeChangeApi", () => ({
  compareScopeChanges: vi.fn(),
}));

const originalRequest = "Build a website. Do not include online payments.";

const analysis: AnalysisResult = {
  confirmed: [
    {
      id: "C1",
      field: "project_type",
      requirement: "Build a website",
      evidence_quote: "website",
    },
  ],
  unclear: [],
  missing: [],
  brief: [{ title: "Project type", requirement_ids: ["C1"] }],
  checklist: [],
  questions: [],
  warnings: [],
};

const comparison: ScopeChangeResponse = {
  findings: [
    {
      id: "S1",
      kind: "possible_conflict",
      explanation: "The follow-up may change an earlier exclusion.",
      original_quote: "Do not include online payments.",
      follow_up_quote: "Add online checkout.",
      question: "Should this change the earlier request?",
    },
  ],
  warnings: [],
};

const compareMock = vi.mocked(compareScopeChanges);

describe("ScopeIntegrityWorkspace", () => {
  beforeEach(() => {
    compareMock.mockReset();
  });

  it("compares a follow-up, lets the freelancer review it, and builds a packet", async () => {
    compareMock.mockResolvedValue(comparison);

    render(
      <ScopeIntegrityWorkspace
        originalRequest={originalRequest}
        analysis={analysis}
      />,
    );

    fireEvent.change(screen.getByLabelText("Client follow-up message"), {
      target: { value: "Add online checkout." },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Compare follow-up" }),
    );

    await waitFor(() => {
      expect(compareMock).toHaveBeenCalledWith(
        originalRequest,
        "Add online checkout.",
      );
    });

    expect(
      await screen.findByText(/quote-matched to this original wording/),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Ask client" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Generate client decision packet" }),
    );

    const packet = screen.getByLabelText(
      "Client decision packet",
    ) as HTMLTextAreaElement;

    expect(packet.value).toContain("Do not include online payments.");
    expect(packet.value).toContain("Add online checkout.");
    expect(packet.value).toContain("Selected for client clarification.");
  });
});
