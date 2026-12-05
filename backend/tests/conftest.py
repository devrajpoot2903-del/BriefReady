"""Shared test setup: clears the in-memory rate limiter before each test."""
import pytest

from app.api.routes import analyze_limiter


@pytest.fixture(autouse=True)
def reset_rate_limit() -> None:
    analyze_limiter.reset()
