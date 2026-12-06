// Defines project-type templates for customising missing clarification questions and checklist wording.
export type ProjectType = "website" | "app" | "design";

export type ProjectTemplate = {
  label: string;
  checklistPrefix: string;
  questions: {
    technology_preferences: string;
    features_and_functionalities: string;
    content_responsibilities: string;
  };
};

export const PROJECT_TEMPLATES: Record<ProjectType, ProjectTemplate> = {
  website: {
    label: "Website Development",
    checklistPrefix: "Website deliverable",
    questions: {
      technology_preferences: "Preferred stack? WordPress, React, Shopify or other?",
      features_and_functionalities: "How many pages? Need contact, gallery, blog?",
      content_responsibilities: "Who provides text, images, logo?",
    },
  },
  app: {
    label: "App Development",
    checklistPrefix: "App deliverable",
    questions: {
      technology_preferences: "iOS, Android or both? Native or Flutter/React Native?",
      features_and_functionalities: "Need login/auth, push notifications, backend API?",
      content_responsibilities: "Who provides app content and Play Store account?",
    },
  },
  design: {
    label: "UI/UX Design",
    checklistPrefix: "Design deliverable",
    questions: {
      technology_preferences: "Delivery format? Figma file, prototype, design system?",
      features_and_functionalities: "How many screens/pages to design?",
      content_responsibilities: "Who provides brand kit, logo, copy?",
    },
  },
};
