"""Tests for body size limit, rate limiting, CORS origin validation, and metadata-only logging."""
import logging

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.api import routes
from app.config import Settings
from app.core.safeguards import RateLimiter
from app.main import app
from app.services.analysis import AnalysisError

client = TestClient(app)
VALID = {"request_text": "Build a modern website quickly, budget limited."}


def unavailable(request_text, settings):
    raise AnalysisError(503, "AI analysis is not configured on the server.")


def test_oversized_body_is_rejected_with_413():
    response = client.post("/api/v1/analyze", json={"request_text": "a" * 70_000})
    assert response.status_code == 413
    assert response.json() == {"detail": "Request is too large."}


def test_rate_limit_blocks_after_configured_count(monkeypatch):
    monkeypatch.setattr(routes, "run_analysis", unavailable)
    limit = routes.analyze_limiter.limit
    statuses = [client.post("/api/v1/analyze", json=VALID).status_code for _ in range(limit)]
    assert statuses == [503] * limit
    blocked = client.post("/api/v1/analyze", json=VALID)
    assert blocked.status_code == 429
    assert blocked.headers["retry-after"] == str(routes.analyze_limiter.window)


def test_rate_limiter_tracks_keys_separately():
    limiter = RateLimiter(limit=1, window_seconds=60)
    assert limiter.allow("a") is True
    assert limiter.allow("a") is False
    assert limiter.allow("b") is True


def test_access_log_excludes_request_text(monkeypatch, caplog):
    monkeypatch.setattr(routes, "run_analysis", unavailable)
    with caplog.at_level(logging.INFO):
        client.post("/api/v1/analyze", json={"request_text": "SECRET CLIENT TEXT"})
    assert "/api/v1/analyze" in caplog.text
    assert "SECRET CLIENT TEXT" not in caplog.text


def test_wildcard_frontend_origin_is_rejected():
    with pytest.raises(ValidationError):
        Settings(frontend_origin="*")
