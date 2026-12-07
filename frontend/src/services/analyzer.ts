<<<<<<< HEAD
// Runs deterministic 8-field analysis and applies project-type template question wording without changing counts.
=======
// Runs local Demo Mode analysis and applies project-type template wording without altering evidence counts.
>>>>>>> 93474e5c95e1770261d1696eaf895bd433bc04ca
import { PROJECT_TEMPLATES, type ProjectType } from "../config/templates";
import type { AnalysisResult } from "../types/analysis";
import { extractAndVerifyLocal } from "../utils/evidence";

<<<<<<< HEAD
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
=======
export function applyProjectTemplate(
  result: AnalysisResult,
  projectType: ProjectType,
): AnalysisResult {
  const template = PROJECT_TEMPLATES[projectType];
  const missingFieldById = new Map(result.missing.map((item) => [item.id, item.field]));

  const updatedQuestions = result.questions.map((question) => {
    for (const linkedId of question.linked_item_ids) {
      const field = missingFieldById.get(linkedId);
      if (field && field in template.questions) {
        const key = field as keyof typeof template.questions;
        return {
          ...question,
          text: template.questions[key],
        };
      }
    }
    return question;
  });

  const updatedChecklist = result.checklist.map((item) => ({
    ...item,
    text: item.text.startsWith(template.checklistPrefix)
>>>>>>> 93474e5c95e1770261d1696eaf895bd433bc04ca
      ? item.text
      : `${template.checklistPrefix}: ${item.text}`,
  }));

  return {
    ...result,
    projectType,
<<<<<<< HEAD
    questions,
    checklist,
=======
    questions: updatedQuestions,
    checklist: updatedChecklist,
>>>>>>> 93474e5c95e1770261d1696eaf895bd433bc04ca
  };
}

export function analyzeLocally(
<<<<<<< HEAD
  text: string,
  projectType: ProjectType = "website",
): AnalysisResult {
  const base = extractAndVerifyLocal(text);
  return applyProjectTemplate(base, projectType);
=======
  requestText: string,
  projectType: ProjectType = "website",
): AnalysisResult {
  const base = extractAndVerifyLocal(requestText);
  return {
    ...applyProjectTemplate(base, projectType),
    sourceMode: "demo_mode",
  };
>>>>>>> 93474e5c95e1770261d1696eaf895bd433bc04ca
}
