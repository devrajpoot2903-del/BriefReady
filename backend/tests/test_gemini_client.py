# Tests that Gemini calls retry once on transient errors and never retry 4xx client errors.
from types import SimpleNamespace

import pytest
from google.genai import errors

from app.config import Settings
from app.services import gemini_client
from app.services.gemini_client import GeminiUnavailableError, generate_analysis_json


def _settings() -> Settings:
    return Settings(gemini_api_key="test-key", gemini_model="gemini-2.5-flash", gemini_timeout_seconds=5)


def _patch_client(monkeypatch, handler):
    calls = {"count": 0}

    class FakeModels:
        def generate_content(self, **kwargs):
            calls["count"] += 1
            return handler(calls["count"])

    class FakeClient:
        def __init__(self, **kwargs):
            self.models = FakeModels()

    monkeypatch.setattr(gemini_client.genai, "Client", FakeClient)
    monkeypatch.setattr(gemini_client.time, "sleep", lambda _secs: None)
    return calls


@pytest.mark.parametrize(
    "transient_exc",
    [
        TimeoutError("timed out"),
        errors.APIError(429, {"error": {"message": "rate limited"}}),
        errors.APIError(503, {"error": {"message": "unavailable"}}),
    ],
)
def test_retries_once_on_transient_errors(monkeypatch, transient_exc):
    def handler(attempt: int):
        if attempt == 1:
            raise transient_exc
        return SimpleNamespace(text='{"confirmed":[],"unclear":[]}')

    calls = _patch_client(monkeypatch, handler)
    result = generate_analysis_json("prompt", _settings())

    assert result == '{"confirmed":[],"unclear":[]}'
    assert calls["count"] == 2


def test_stops_after_one_retry(monkeypatch):
    calls = _patch_client(monkeypatch, lambda _attempt: (_ for _ in ()).throw(TimeoutError("timed out")))

    with pytest.raises(GeminiUnavailableError):
        generate_analysis_json("prompt", _settings())

    assert calls["count"] == 2


def test_does_not_retry_client_errors(monkeypatch):
    err = errors.APIError(400, {"error": {"message": "bad request"}})
    calls = _patch_client(monkeypatch, lambda _attempt: (_ for _ in ()).throw(err))

    with pytest.raises(GeminiUnavailableError):
        generate_analysis_json("prompt", _settings())

    assert calls["count"] == 1
