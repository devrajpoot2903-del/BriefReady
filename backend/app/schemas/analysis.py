# Defines the planned analysis request and response contract, including evidence and reference rules.
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

MAX_REQUEST_CHARS = 10_000


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class AnalyzeRequest(StrictModel):
    request_text: str = Field(min_length=1, max_length=MAX_REQUEST_CHARS)

    @field_validator("request_text")
    @classmethod
    def not_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("request_text must not be blank")
        return value


class ConfirmedItem(StrictModel):
    id: str = Field(min_length=1)
    field: str = Field(min_length=1)
    requirement: str = Field(min_length=1)
    evidence_quote: str = Field(min_length=1)


class UnclearItem(StrictModel):
    id: str = Field(min_length=1)
    field: str = Field(min_length=1)
    original_phrase: str = Field(min_length=1)
    explanation: str = Field(min_length=1)
    evidence_quote: str = Field(min_length=1)


class MissingItem(StrictModel):
    id: str = Field(min_length=1)
    field: str = Field(min_length=1)
    label: str = Field(min_length=1)
    status: Literal["not_stated"] = "not_stated"


class BriefSection(StrictModel):
    title: str = Field(min_length=1)
    requirement_ids: list[str] = Field(default_factory=list)


class ChecklistItem(StrictModel):
    id: str = Field(min_length=1)
    text: str = Field(min_length=1)
    requirement_id: str = Field(min_length=1)


class Question(StrictModel):
    id: str = Field(min_length=1)
    text: str = Field(min_length=1)
    priority: Literal["high", "medium", "low"]
    linked_item_ids: list[str] = Field(min_length=1)


class AnalysisResponse(StrictModel):
    confirmed: list[ConfirmedItem]
    unclear: list[UnclearItem]
    missing: list[MissingItem]
    brief: list[BriefSection]
    checklist: list[ChecklistItem]
    questions: list[Question]
    warnings: list[str]

    @model_validator(mode="after")
    def check_references(self):
        all_ids = [item.id for item in [*self.confirmed, *self.unclear, *self.missing]]
        if len(all_ids) != len(set(all_ids)):
            raise ValueError("Item IDs must be unique")

        confirmed_ids = {item.id for item in self.confirmed}
        unresolved_ids = {item.id for item in [*self.unclear, *self.missing]}

        for section in self.brief:
            if not set(section.requirement_ids) <= confirmed_ids:
                raise ValueError(f"Brief section '{section.title}' references unconfirmed requirements")

        for item in self.checklist:
            if item.requirement_id not in confirmed_ids:
                raise ValueError(f"Checklist item {item.id} references an unconfirmed requirement")

        for question in self.questions:
            if not set(question.linked_item_ids) <= unresolved_ids:
                raise ValueError(f"Question {question.id} must link only to unclear or missing items")

        return self
