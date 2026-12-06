// Runs deterministic 8-field analysis and applies project-type template question wording without changing counts.
import { PROJECT_TEMPLATES, type ProjectType } from "../config/templates";
import type { AnalysisResult } from "../types/analysis";
import { extractAndVerifyLocal } from "../utils/evidence";

const FIELD_ALIASES: Record<string, keyof (typeof PROJECT_TEMPLATES)["website"]["questions"]> = {
  technology_preferences: "technology_preferences",
  technical_constraints: "technology_preferences",
  features_and_functionalities: "features_and_functionalities",
  pages_and_features: "features_and_functionalities",
  content_responsibilities: "content_responsibilities",
  content: "content_responsibilities",
};

/** Customizes Missing clarification questions and checklist wording based on the selected template. */
export function applyProjectTemplate(
  result: AnalysisResult,
  projectType: ProjectType = "website",
): AnalysisResult {
  const template = PROJECT_TEMPLATES[projectType];
  const missingById = new Map(result.missing.map((m) => [m.id, m]));

  const questions = result.questions.map((q) => {
    const linkedMissing = q.linked_item_ids
      .map((id) => missingById.get(id))
      .find((m) => m !== undefined);
    if (!linkedMissing) return q;
    const alias = FIELD_ALIASES[linkedMissing.field];
    if (!alias) return q;
    return { ...q, text: template.questions[alias] };
  });

  const checklist = result.checklist.map((item) => ({
    ...item,
    text: item.text.startsWith(`${template.checklistPrefix}:`)
      ? item.text
      : `${template.checklistPrefix}: ${item.text}`,
  }));

  return {
    ...result,
    projectType,
    questions,
    checklist,
  };
}

export function analyzeLocally(
  text: string,
  projectType: ProjectType = "website",
): AnalysisResult {
  const base = extractAndVerifyLocal(text);
  return applyProjectTemplate(base, projectType);
}
