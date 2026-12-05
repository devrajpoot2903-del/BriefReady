# Runs the analysis pipeline: calls Gemini, validates its JSON, verifies quotations, and builds the response.
from pydantic import ValidationError

from app.catalogs.fields import FIELDS
from app.config import Settings
from app.schemas.analysis import (
    AnalysisResponse,
    BriefSection,
    ChecklistItem,
    ConfirmedItem,
    MissingItem,
    Question,
    UnclearItem,
)
from app.schemas.model_output import ModelAnalysis
from app.services.evidence import find_exact_quote
from app.services.gemini_client import GeminiUnavailableError, generate_analysis_json
from app.services.prompts import build_prompt

PRIORITY_ORDER = {"high": 0, "medium": 1, "low": 2}


class AnalysisError(Exception):
    def __init__(self, status_code: int, message: str):
        super().__init__(message)
        self.status_code = status_code
        self.message = message


def run_analysis(request_text: str, settings: Settings) -> AnalysisResponse:
    if not settings.gemini_api_key.get_secret_value():
        raise AnalysisError(503, "AI analysis is not configured on the server.")
    try:
        raw_json = generate_analysis_json(build_prompt(request_text), settings)
    except GeminiUnavailableError:
        raise AnalysisError(503, "The AI service is unavailable. Please try again later.") from None
    return build_response(request_text, raw_json)


def build_response(request_text: str, raw_json: str) -> AnalysisResponse:
    try:
        model = ModelAnalysis.model_validate_json(raw_json)
    except ValidationError:
        raise AnalysisError(502, "The AI response could not be validated. Please try again.") from None

    warnings: list[str] = []
    confirmed: list[ConfirmedItem] = []
    unclear: list[UnclearItem] = []
    pending: list[tuple[str, str, str]] = []  # (priority, question, linked item ID)

    for item in model.confirmed:
        quote = find_exact_quote(request_text, item.evidence_quote)
        if item.field not in FIELDS or quote is None:
            warnings.append("A confirmed item was removed because it could not be verified against the request.")
            continue
        confirmed.append(
            ConfirmedItem(
                id=f"C{len(confirmed) + 1}",
                field=item.field,
                requirement=item.requirement,
                evidence_quote=quote,
            )
        )

    for item in model.unclear:
        phrase = find_exact_quote(request_text, item.original_phrase)
        quote = find_exact_quote(request_text, item.evidence_quote)
        if item.field not in FIELDS or phrase is None or quote is None:
            warnings.append("An unclear item was removed because it could not be verified against the request.")
            continue
        item_id = f"U{len(unclear) + 1}"
        unclear.append(
            UnclearItem(
                id=item_id,
                field=item.field,
                original_phrase=phrase,
                explanation=item.explanation,
                evidence_quote=quote,
            )
        )
        pending.append((item.priority, item.question, item_id))

    covered = {item.field for item in [*confirmed, *unclear]}
    missing: list[MissingItem] = []
    for key, spec in FIELDS.items():
        if key not in covered:
            item_id = f"M{len(missing) + 1}"
            missing.append(MissingItem(id=item_id, field=key, label=spec.label))
            pending.append((spec.priority, spec.question, item_id))

    brief = [
        BriefSection(title=spec.label, requirement_ids=[c.id for c in confirmed if c.field == key])
        for key, spec in FIELDS.items()
        if any(c.field == key for c in confirmed)
    ]

    checklist = [
        ChecklistItem(id=f"K{i}", text=f"Verify delivery of: {c.requirement}", requirement_id=c.id)
        for i, c in enumerate(confirmed, start=1)
    ]

    pending.sort(key=lambda entry: PRIORITY_ORDER[entry[0]])
    questions = [
        Question(id=f"Q{i}", text=text, priority=priority, linked_item_ids=[item_id])
        for i, (priority, text, item_id) in enumerate(pending, start=1)
    ]

    return AnalysisResponse(
        confirmed=confirmed,
        unclear=unclear,
        missing=missing,
        brief=brief,
        checklist=checklist,
        questions=questions,
        warnings=warnings,
    )
