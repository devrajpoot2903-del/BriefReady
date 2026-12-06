"""Tests for quote verification and the Scope Change Radar API."""
import json

from fastapi.testclient import TestClient

from app.api import scope_change_routes
from app.main import app
from app.schemas.scope_change import ScopeChangeResponse
from app.services.scope_change import (
    ScopeChangeError,
    build_scope_change_response,
)

client = TestClient(app)


def test_conflict_keeps_only_exact_source_quotes():
    response = build_scope_change_response(
        "Build a website. Do not include online payments.",
        "Add online checkout.",
        json.dumps(
            {
                "findings": [
                    {
                        "kind": "possible_conflict",
                        "explanation": "The follow-up may change the earlier exclusion.",
                        "original_quote": "Do not include online payments.",
                        "follow_up_quote": "Add online checkout.",
                    }
                ]
            }
        ),
    )

    assert len(response.findings) == 1
    finding = response.findings[0]
    assert finding.original_quote == "Do not include online payments."
    assert finding.follow_up_quote == "Add online checkout."
    assert finding.question == "Should the follow-up replace or change the earlier request?"


def test_unverifiable_quote_is_removed_with_safe_warning():
    response = build_scope_change_response(
        "Build a website.",
        "Add online checkout.",
        json.dumps(
            {
                "findings": [
                    {
                        "kind": "potential_new_request",
                        "explanation": "A possible addition.",
                        "original_quote": None,
                        "follow_up_quote": "Add online payments.",
                    }
                ]
            }
        ),
    )

    assert response.findings == []
    assert response.warnings


def test_invalid_conflict_evidence_is_rejected():
    try:
        build_scope_change_response(
            "Build a website.",
            "Add online checkout.",
            json.dumps(
                {
                    "findings": [
                        {
                            "kind": "possible_conflict",
                            "explanation": "Possible conflict.",
                            "original_quote": None,
                            "follow_up_quote": "Add online checkout.",
                        }
                    ]
                }
            ),
        )
    except ScopeChangeError as error:
        assert error.status_code == 502
    else:
        raise AssertionError("Invalid conflict output should be rejected.")


def test_scope_change_route_returns_contract_shape(monkeypatch):
    def fake_analysis(original_request, follow_up, settings):
        return ScopeChangeResponse(findings=[], warnings=[])

    monkeypatch.setattr(
        scope_change_routes,
        "run_scope_change_analysis",
        fake_analysis,
    )

    response = client.post(
        "/api/v1/scope-changes",
        json={
            "original_request": "Build a website.",
            "follow_up": "Add online checkout.",
        },
    )

    assert response.status_code == 200
    assert response.json() == {"findings": [], "warnings": []}
