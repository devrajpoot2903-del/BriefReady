# Tests the analysis pipeline with fixed model outputs: verification, rejection, missing fields, and references.
import json

import pytest

from app.services.analysis import AnalysisError, build_response

REQUEST = "Build a modern website quickly, budget limited."


def model_json(**overrides):
    data = {
        "confirmed": [
            {
                "field": "project_type",
                "requirement": "The client wants a website.",
                "evidence_quote": "Build a modern website",
            }
        ],
        "unclear": [
            {
                "field": "design_style",
                "original_phrase": "modern",
                "explanation": "'Modern' is not defined.",
                "evidence_quote": "modern",
                "question": "What does modern design mean for you?",
                "priority": "medium",
            },
            {
                "field": "timeline",
                "original_phrase": "quickly",
                "explanation": "No delivery date is given.",
                "evidence_quote": "quickly",
                "question": "What date do you need the website by?",
                "priority": "high",
            },
        ],
    }
    data.update(overrides)
    return json.dumps(data)


def test_verified_items_are_kept_with_source_quotes():
    response = build_response(REQUEST, model_json())

    assert response.confirmed[0].id == "C1"
    assert response.confirmed[0].evidence_quote == "Build a modern website"
    assert [item.id for item in response.unclear] == ["U1", "U2"]


def test_missing_fields_are_computed_from_catalog():
    response = build_response(REQUEST, model_json())
    missing_fields = {item.field for item in response.missing}

    assert "project_type" not in missing_fields
    assert "design_style" not in missing_fields
    assert "budget" in missing_fields


def test_unverified_confirmed_quote_is_removed():
    raw = model_json(
        confirmed=[
            {"field": "project_type", "requirement": "Fast delivery.", "evidence_quote": "fast delivery"}
        ]
    )
    response = build_response(REQUEST, raw)

    assert response.confirmed == []
    assert "project_type" in {item.field for item in response.missing}
    assert "fast delivery" not in " ".join(response.warnings)


def test_unknown_field_is_removed():
    raw = model_json(
        confirmed=[{"field": "invented_field", "requirement": "Website.", "evidence_quote": "Build a modern website"}]
    )
    response = build_response(REQUEST, raw)

    assert response.confirmed == []


def test_brief_and_checklist_use_only_confirmed_items():
    response = build_response(REQUEST, model_json())

    assert response.brief[0].requirement_ids == ["C1"]
    assert len(response.checklist) == 1
    assert response.checklist[0].requirement_id == "C1"


def test_questions_link_only_to_unresolved_items():
    response = build_response(REQUEST, model_json())
    unresolved = {item.id for item in [*response.unclear, *response.missing]}

    assert response.questions
    for question in response.questions:
        assert set(question.linked_item_ids) <= unresolved


def test_high_priority_questions_come_first():
    response = build_response(REQUEST, model_json())

    assert response.questions[0].priority == "high"


def test_invalid_json_is_rejected_safely():
    with pytest.raises(AnalysisError) as error:
        build_response(REQUEST, "not json")

    assert error.value.status_code == 502
