"""Run Scope Change Radar and verify every model quotation against its source."""
from google import genai
from google.genai import types
from pydantic import ValidationError

from app.config import Settings
from app.schemas.scope_change import (
    ModelScopeOutput,
    ScopeChangeItem,
    ScopeChangeResponse,
)
from app.services.evidence import find_exact_quote
from app.services.scope_change_prompt import build_scope_change_prompt


class ScopeChangeError(Exception):
    """An error with a safe HTTP status and message."""

    def __init__(self, status_code: int, message: str) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.message = message


def question_for(kind: str) -> str:
    """Return a neutral, fixed clarification question rather than model-generated wording."""
    if kind == "potential_new_request":
        return "Should this follow-up item be added to the agreed project scope?"
    if kind == "possible_conflict":
        return "Should the follow-up replace or change the earlier request?"
    return "What specific details or limits should apply to this request?"


def build_scope_change_response(
    original_request: str,
    follow_up: str,
    raw_json: str,
) -> ScopeChangeResponse:
    """Validate model output and discard findings with unverifiable quotations."""
    try:
        model_output = ModelScopeOutput.model_validate_json(raw_json)
    except (ValidationError, TypeError):
        raise ScopeChangeError(
            502, "The AI response could not be validated. Please try again."
        ) from None

    findings: list[ScopeChangeItem] = []
    warnings: list[str] = []

    for candidate in model_output.findings:
        original_quote = None
        if candidate.original_quote is not None:
            original_quote = find_exact_quote(
                original_request, candidate.original_quote
            )

        follow_up_quote = find_exact_quote(follow_up, candidate.follow_up_quote or "")

        if (
            (candidate.original_quote is not None and original_quote is None)
            or follow_up_quote is None
        ):
            warnings.append(
                "A finding was removed because its quotation could not be verified "
                "against the supplied messages."
            )
            continue

        findings.append(
            ScopeChangeItem(
                id=f"S{len(findings) + 1}",
                kind=candidate.kind,
                explanation=candidate.explanation,
                original_quote=original_quote,
                follow_up_quote=follow_up_quote,
                question=question_for(candidate.kind),
            )
        )

    return ScopeChangeResponse(findings=findings, warnings=warnings)


def run_scope_change_analysis(
    original_request: str,
    follow_up: str,
    settings: Settings,
) -> ScopeChangeResponse:
    """Call Gemini on the backend and return only schema-validated, quote-verified findings."""
    api_key = settings.gemini_api_key.get_secret_value()
    if not api_key:
        raise ScopeChangeError(
            503, "AI analysis is not configured on the server."
        )

    try:
        client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(
                timeout=settings.gemini_timeout_seconds * 1000
            ),
        )
        response = client.models.generate_content(
            model=settings.gemini_model,
            contents=build_scope_change_prompt(original_request, follow_up),
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_json_schema=ModelScopeOutput.model_json_schema(),
                temperature=0,
            ),
        )
        raw_json = response.text
    except Exception:
        # Do not log or return exception details; they may contain sensitive data.
        raise ScopeChangeError(
            503, "The AI service is unavailable. Please try again later."
        ) from None

    if not isinstance(raw_json, str) or not raw_json.strip():
        raise ScopeChangeError(
            502, "The AI response could not be validated. Please try again."
        )

    return build_scope_change_response(original_request, follow_up, raw_json)
