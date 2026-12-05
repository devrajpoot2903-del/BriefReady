# Defines the agreed requirement fields, their labels, priorities, and controlled clarification questions.
from dataclasses import dataclass


@dataclass(frozen=True)
class FieldSpec:
    label: str
    priority: str
    question: str


FIELDS: dict[str, FieldSpec] = {
    "project_type": FieldSpec("Project type", "high", "What type of project should be delivered?"),
    "project_goal": FieldSpec("Project goal", "high", "What problem should this project solve?"),
    "pages_and_features": FieldSpec("Pages and features", "high", "Which pages and features are required?"),
    "target_users": FieldSpec("Target users", "medium", "Who is the intended audience for this project?"),
    "design_style": FieldSpec("Design style", "medium", "What design style, examples, or brand guidelines should be followed?"),
    "content": FieldSpec("Content responsibility", "high", "Who will provide the text, images, and other content?"),
    "timeline": FieldSpec("Timeline", "high", "What is the required delivery or launch date?"),
    "budget": FieldSpec("Budget", "high", "What budget range is available, and in which currency?"),
    "technical_constraints": FieldSpec("Technical constraints", "medium", "Are there required technologies, platforms, or hosting arrangements?"),
    "integrations": FieldSpec("Integrations", "low", "Must the project connect to any third-party services?"),
    "acceptance_criteria": FieldSpec("Definition of completion", "high", "How will we agree that the project is complete?"),
}
