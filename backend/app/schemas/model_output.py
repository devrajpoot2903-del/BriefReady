# Defines the strict JSON structure expected from Gemini before any backend verification.
from typing import Literal

from pydantic import Field

from app.schemas.analysis import StrictModel


class ModelConfirmed(StrictModel):
    field: str = Field(min_length=1, max_length=50)
    requirement: str = Field(min_length=1, max_length=500)
    evidence_quote: str = Field(min_length=1, max_length=1000)


class ModelUnclear(StrictModel):
    field: str = Field(min_length=1, max_length=50)
    original_phrase: str = Field(min_length=1, max_length=1000)
    explanation: str = Field(min_length=1, max_length=500)
    evidence_quote: str = Field(min_length=1, max_length=1000)
    question: str = Field(min_length=1, max_length=300)
    priority: Literal["high", "medium", "low"]


class ModelAnalysis(StrictModel):
    confirmed: list[ModelConfirmed] = Field(default_factory=list)
    unclear: list[ModelUnclear] = Field(default_factory=list)
