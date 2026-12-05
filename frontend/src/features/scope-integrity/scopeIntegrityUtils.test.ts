/** Tests quote-based scope helpers and estimate-review prompts. */

import { describe, expect, it } from "vitest";

import type { AnalysisResult } from "../../types/analysis";
import type { TimelineEntry } from "./scopeIntegrityUtils";
import {
  findExclusionCandidates,
  getEstimateReviewItems,
  quoteLinkedConflicts,
} from "./scopeIntegrityUtils";

const analysis: AnalysisResult = {
  confirmed: [
    {
      id: "C1",
      field: "project_type",
      requirement: "Build a website",
      evidence_quote: "website",
    },
  ],
  unclear: [
    {
      id: "U1",
      field: "timeline",
      original_phrase: "quickly",
      explanation: "No specific timeframe is stated.",
      evidence_quote: "quickly",
    },
  ],
  missing: [
    {
      id: "M1",
      field: "pages_and_features",
      label: "Pages and features",
      status: "not_stated",
    },
  ],
  brief: [{ title: "Project type", requirement_ids: ["C1"] }],
  checklist: [],
  questions: [],
  warnings: [],
};

describe("scope integrity helpers", () => {
  it("detects an exclusion candidate using its exact source wording", () => {
    const candidates = findExclusionCandidates(
      "Build a website. Do not include online payments.",
    );

    expect(candidates.map((item) => item.quote)).toEqual([
      "Do not include online payments.",
    ]);
  });

  it("links a possible conflict only when its quoted source overlaps exactly", () => {
    const entry: TimelineEntry = {
      id: "F1",
      basis: "original",
      sourceLabel: "original request",
      sourceText: "Do not include online payments.",
      followUp: "Add online checkout.",
      result: {
        findings: [
          {
            id: "S1",
            kind: "possible_conflict",
            explanation: "The messages may conflict.",
            original_quote: "Do not include online payments.",
            follow_up_quote: "Add online checkout.",
            question: "Should this change the earlier request?",
          },
        ],
        warnings: [],
      },
    };

    expect(
      quoteLinkedConflicts("Do not include online payments.", [entry]),
    ).toHaveLength(1);
    expect(quoteLinkedConflicts("Payments are excluded.", [entry])).toHaveLength(
      0,
    );
  });

  it("creates estimate review prompts without inventing a quote for missing fields", () => {
    const items = getEstimateReviewItems(analysis);

    expect(items.map((item) => item.kind)).toEqual([
      "confirmed",
      "unclear",
      "missing",
    ]);
    expect(items.find((item) => item.kind === "missing")?.quote).toBeUndefined();
  });
});
