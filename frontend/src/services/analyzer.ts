// Runs local Demo Mode analysis and applies project-type template wording without altering evidence counts.
import { PROJECT_TEMPLATES, type ProjectType } from "../config/templates";
import type { AnalysisResult } from "../types/analysis";
import { extractAndVerifyLocal } from "../utils/evidence";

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
      ? item.text
      : `${template.checklistPrefix}: ${item.text}`,
  }));

  return {
    ...result,
    projectType,
    questions: updatedQuestions,
    checklist: updatedChecklist,
  };
}

export function analyzeLocally(
  requestText: string,
  projectType: ProjectType = "website",
): AnalysisResult {
  const base = extractAndVerifyLocal(requestText);
  return {
    ...applyProjectTemplate(base, projectType),
    sourceMode: "demo_mode",
  };
}
