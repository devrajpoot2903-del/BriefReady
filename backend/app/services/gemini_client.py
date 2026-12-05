# Calls the Gemini API from the backend and requests JSON output. The API key never leaves the server.
from google import genai
from google.genai import types

from app.config import Settings


class GeminiUnavailableError(Exception):
    pass


def generate_analysis_json(prompt: str, settings: Settings) -> str:
    try:
        client = genai.Client(
            api_key=settings.gemini_api_key.get_secret_value(),
            http_options=types.HttpOptions(timeout=settings.gemini_timeout_seconds * 1000),
        )
        response = client.models.generate_content(
            model=settings.gemini_model,
            contents=prompt,
            config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0),
        )
    except Exception:
        raise GeminiUnavailableError from None

    if not response.text:
        raise GeminiUnavailableError
    return response.text
