# Calls the Gemini API from the backend and requests JSON output. The API key never leaves the server.
import time

import httpx
from google import genai
from google.genai import errors, types

from app.config import Settings
from app.schemas.model_output import ModelAnalysis

MAX_RETRIES = 1
RETRY_BACKOFF_SECONDS = 0.5


class GeminiUnavailableError(Exception):
    pass


def _is_retryable(exc: Exception) -> bool:
    if isinstance(exc, (TimeoutError, httpx.TimeoutException, httpx.TransportError, OSError)):
        return True
    if isinstance(exc, errors.APIError):
        return exc.code == 429 or (exc.code is not None and 500 <= exc.code < 600)
    return False


def generate_analysis_json(prompt: str, settings: Settings) -> str:
    client = genai.Client(
        api_key=settings.gemini_api_key.get_secret_value(),
        http_options=types.HttpOptions(timeout=settings.gemini_timeout_seconds * 1000),
    )
    config = types.GenerateContentConfig(
        response_mime_type="application/json",
        response_json_schema=ModelAnalysis.model_json_schema(),
        temperature=0,
    )

    for attempt in range(MAX_RETRIES + 1):
        try:
            response = client.models.generate_content(
                model=settings.gemini_model,
                contents=prompt,
                config=config,
            )
            break
        except Exception as exc:
            if attempt < MAX_RETRIES and _is_retryable(exc):
                time.sleep(RETRY_BACKOFF_SECONDS)
                continue
            raise GeminiUnavailableError from None

    if not response.text:
        raise GeminiUnavailableError
    return response.text
