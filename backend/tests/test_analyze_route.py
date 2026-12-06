# Tests the analyze endpoint for input validation, configuration, safe errors, and response shape.
import pytest
from fastapi.testclient import TestClient

import app.api.routes as routes
from app.config import Settings
from app.main import app
from app.schemas.analysis import AnalysisResponse
from app.services.analysis import AnalysisError

client = TestClient(app)
URL = "/api/v1/analyze"


def test_blank_request_returns_safe_422():
    response = client.post(URL, json={"request_text": "   "})

    assert response.status_code == 422
    assert "input" not in response.json()


def test_missing_api_key_returns_503(monkeypatch):
    monkeypatch.setattr(routes, "get_settings", lambda: Settings(gemini_api_key=""))

    response = client.post(URL, json={"request_text": "Build a website."})

    assert response.status_code == 503


def test_analysis_errors_are_returned_with_safe_message(monkeypatch):
    def fail(_text, _settings):
        raise AnalysisError(502, "The AI response could not be validated. Please try again.")

    monkeypatch.setattr(routes, "get_settings", lambda: Settings(gemini_api_key="test-key"))
    monkeypatch.setattr(routes, "run_analysis", fail)

    response = client.post(URL, json={"request_text": "Build a website."})

    assert response.status_code == 502
    assert response.json() == {"detail": "The AI response could not be validated. Please try again."}


def test_successful_analysis_returns_contract_shape(monkeypatch):
    empty = AnalysisResponse(
        confirmed=[], unclear=[], missing=[], brief=[], checklist=[], questions=[], warnings=[]
    )
    monkeypatch.setattr(routes, "get_settings", lambda: Settings(gemini_api_key="test-key"))
    monkeypatch.setattr(routes, "run_analysis", lambda _text, _settings: empty)

    response = client.post(URL, json={"request_text": "Build a website."})

    assert response.status_code == 200
    assert set(response.json()) == {
        "confirmed", "unclear", "missing", "brief", "checklist", "questions", "warnings",
    }
