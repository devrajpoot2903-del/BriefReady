"""Request, model-output, and response schemas for Scope Change Radar."""
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

MAX_SCOPE_TEXT_CHARS = 10_000
ScopeChangeKind = Literal["potential_new_request", "possible_conflict", "unclear"]


class StrictModel(BaseModel):
    """Reject unexpected fields in API and model data."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class ScopeChangeRequest(StrictModel):
    """The original request and one client follow-up to compare."""

    original_request: str = Field(min_length=1, max_length=MAX_SCOPE_TEXT_CHARS)
    follow_up: str = Field(min_length=1, max_length=MAX_SCOPE_TEXT_CHARS)

    @field_validator("original_request", "follow_up", mode="before")
    @classmethod
    def reject_blank_text(cls, value: object) -> object:
        if not isinstance(value, str) or not value.strip():
            raise ValueError("Text must not be blank.")
        return value


class ModelScopeFinding(StrictModel):
    """Untrusted candidate finding returned by Gemini."""

    kind: ScopeChangeKind
    explanation: str = Field(min_length=1, max_length=500)
    original_quote: str | None = Field(default=None, max_length=1_200)
    follow_up_quote: str | None = Field(default=None, max_length=1_200)

    @field_validator("original_quote", "follow_up_quote")
    @classmethod
    def blank_quotes_become_none(cls, value: str | None) -> str | None:
        if value is not None and not value.strip():
            return None
        return value

    @model_validator(mode="after")
    def require_source_quotes(self) -> "ModelScopeFinding":
        if self.kind == "potential_new_request":
            if not self.follow_up_quote or self.original_quote:
                raise ValueError(
                    "Potential new requests need a follow-up quote and no original quote."
                )
        elif self.kind == "possible_conflict":
            if not self.original_quote or not self.follow_up_quote:
                raise ValueError("Possible conflicts need quotes from both messages.")
        elif not self.follow_up_quote:
            raise ValueError("Unclear findings need a follow-up quote.")
        return self


class ModelScopeOutput(StrictModel):
    """Structured but unverified Gemini output."""

    findings: list[ModelScopeFinding] = Field(default_factory=list, max_length=30)


class ScopeChangeItem(StrictModel):
    """A finding whose quotation(s) were verified against the input."""

    id: str
    kind: ScopeChangeKind
    explanation: str
    original_quote: str | None = None
    follow_up_quote: str
    question: str


class ScopeChangeResponse(StrictModel):
    """Verified findings and safe warnings returned to the frontend."""

    findings: list[ScopeChangeItem]
    warnings: list[str]
