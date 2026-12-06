# Tests that analysis schemas enforce input limits, evidence rules, unique IDs, and valid references.
import pytest
from pydantic import ValidationError

from app.schemas.analysis import MAX_REQUEST_CHARS, AnalysisResponse, AnalyzeRequest


def make_response(**overrides):
    data = {
        "confirmed": [
            {
                "id": "C1",
                "field": "project_type",
                "requirement": "The client wants a website.",
                "evidence_quote": "Build a modern website",
            }
        ],
        "unclear": [
            {
                "id": "U1",
                "field": "timeline",
                "original_phrase": "quickly",
                "explanation": "No deadline is given.",
                "evidence_quote": "quickly",
            }
        ],
        "missing": [{"id": "M1", "field": "budget", "label": "Budget range"}],
        "brief": [{"title": "Scope", "requirement_ids": ["C1"]}],
        "checklist": [{"id": "K1", "text": "Confirm the website deliverable.", "requirement_id": "C1"}],
        "questions": [{"id": "Q1", "text": "What is your budget range?", "priority": "high", "linked_item_ids": ["M1"]}],
        "warnings": [],
    }
    data.update(overrides)
    return data


def test_valid_response_is_accepted():
    AnalysisResponse.model_validate(make_response())


def test_request_length_limit():
    AnalyzeRequest(request_text="x" * MAX_REQUEST_CHARS)

    with pytest.raises(ValidationError):
        AnalyzeRequest(request_text="x" * (MAX_REQUEST_CHARS + 1))


@pytest.mark.parametrize("text", ["", "   "])
def test_blank_request_is_rejected(text):
    with pytest.raises(ValidationError):
        AnalyzeRequest(request_text=text)


def test_missing_items_cannot_carry_quotes():
    response = make_response(
        missing=[{"id": "M1", "field": "budget", "label": "Budget", "evidence_quote": "invented"}]
    )

    with pytest.raises(ValidationError):
        AnalysisResponse.model_validate(response)


def test_brief_cannot_reference_unresolved_items():
    response = make_response(brief=[{"title": "Scope", "requirement_ids": ["U1"]}])

    with pytest.raises(ValidationError):
        AnalysisResponse.model_validate(response)


def test_checklist_cannot_reference_unresolved_items():
    response = make_response(checklist=[{"id": "K1", "text": "Check timeline.", "requirement_id": "U1"}])

    with pytest.raises(ValidationError):
        AnalysisResponse.model_validate(response)


def test_questions_must_link_to_unresolved_items():
    response = make_response(
        questions=[{"id": "Q1", "text": "Confirm the website.", "priority": "low", "linked_item_ids": ["C1"]}]
    )

    with pytest.raises(ValidationError):
        AnalysisResponse.model_validate(response)


def test_questions_require_a_link():
    response = make_response(
        questions=[{"id": "Q1", "text": "Any other needs?", "priority": "low", "linked_item_ids": []}]
    )

    with pytest.raises(ValidationError):
        AnalysisResponse.model_validate(response)


def test_duplicate_ids_are_rejected():
    response = make_response(missing=[{"id": "U1", "field": "budget", "label": "Budget"}])

    with pytest.raises(ValidationError):
        AnalysisResponse.model_validate(response)
