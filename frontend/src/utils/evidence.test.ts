// Tests normalize, verifyQuote, rejection of unverified quotes, and the 8-field acceptance test.
import { describe, expect, it } from "vitest";

import { analyzeLocally } from "../services/analyzer";
import {
  calculateReadinessScore,
  enforceEvidenceVerification,
  extractAndVerifyLocal,
  normalize,
  verifyQuote,
} from "./evidence";

describe("evidence verification", () => {
  it("normalizes whitespace and casing", () => {
    expect(normalize("  Build   a   Website  ")).toBe("build a website");
  });

  it("verifies quotes against the original request", () => {
    expect(verifyQuote("modern website", "Build a  modern\nwebsite quickly")).toBe(true);
    expect(verifyQuote("React app", "Build a modern website quickly")).toBe(false);
  });

  it("rejects unverified confirmed items and moves them to unclear", () => {
    const verified = enforceEvidenceVerification(
      {
        confirmed: [
          {
            id: "C1",
            field: "technology_preferences",
            requirement: "Use Vite and React",
            evidence_quote: "Use Vite and React",
          },
        ],
        unclear: [],
        missing: [],
        brief: [{ title: "Tech", requirement_ids: ["C1"] }],
        checklist: [{ id: "K1", text: "Use Vite", requirement_id: "C1" }],
        questions: [],
        warnings: [],
      },
      "Build a modern website quickly, budget limited",
    );

    expect(verified.confirmed).toHaveLength(0);
    expect(verified.unclear).toHaveLength(1);
    expect(verified.unclear[0].explanation).toBe("Quote not found in original, needs human review.");
    expect(verified.brief).toHaveLength(0);
    expect(verified.checklist).toHaveLength(0);
  });
});

describe("acceptance test", () => {
  it("outputs Confirmed=0, Unclear=3 (modern, quickly, limited), Missing>=6 for vague input", () => {
    const result = extractAndVerifyLocal("Build a modern website quickly, budget limited");

    expect(result.confirmed).toHaveLength(0);
    expect(result.unclear).toHaveLength(3);
    expect(result.unclear.map((u) => u.original_phrase.toLowerCase())).toEqual([
      "modern",
      "quickly",
      "limited",
    ]);
    expect(result.missing.length).toBeGreaterThanOrEqual(6);
    expect(JSON.stringify(result)).not.toMatch(/vite|react/i);
  });

  it("extracts verified quotes for detailed request without inventing unstated fields", () => {
    const sampleC =
      "Need 5-page website for bakery in Pune. Pages: Home, Menu, About, Gallery, Contact. Client will provide photos and text. Budget Rs 25000. Deadline Dec 25. Tech: WordPress. Need launch before Christmas.";
    const result = extractAndVerifyLocal(sampleC);

    expect(result.confirmed.length).toBeGreaterThanOrEqual(5);
    for (const item of result.confirmed) {
      expect(verifyQuote(item.evidence_quote, sampleC)).toBe(true);
    }
  });
});

describe("V1.1 readiness score and project templates", () => {
  it("calculates clamped readiness score and status label", () => {
    const empty = extractAndVerifyLocal("Build a modern website quickly, budget limited");
    const readiness = calculateReadinessScore(empty);
    expect(readiness.score).toBe(5);
    expect(readiness.label).toBe("Not Ready");
    expect(readiness.tone).toBe("red");
  });

  it("customizes missing questions for website, app, and design while preserving counts", () => {
    const vague = "Build a modern website quickly, budget limited";

    const web = analyzeLocally(vague, "website");
    expect(web.confirmed).toHaveLength(0);
    expect(web.unclear).toHaveLength(3);
    expect(web.missing).toHaveLength(8);
    expect(web.questions.map((q) => q.text)).toContain(
      "Preferred stack? WordPress, React, Shopify or other?",
    );

    const app = analyzeLocally(vague, "app");
    expect(app.missing).toHaveLength(8);
    expect(app.questions.map((q) => q.text)).toContain(
      "iOS, Android or both? Native or Flutter/React Native?",
    );

    const design = analyzeLocally(vague, "design");
    expect(design.missing).toHaveLength(8);
    expect(design.questions.map((q) => q.text)).toContain(
      "Delivery format? Figma file, prototype, design system?",
    );
  });
});
