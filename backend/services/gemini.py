"""Server-side Google Gemini API wrapper using the official google-genai SDK."""

import json
import os
from typing import Any

DEFAULT_MODEL = os.getenv("GEMINI_MODEL", "gemini-4-hydrogen")


def is_gemini_configured() -> bool:
    key = os.getenv("GEMINI_API_KEY", "").strip()
    return len(key) > 8


def _get_client():
    from google import genai

    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY is not configured.")
    return genai.Client(api_key=api_key)


def generate_text(prompt: str) -> str:
    client = _get_client()
    interaction = client.interactions.create(
        model=DEFAULT_MODEL,
        input=prompt,
    )
    return (interaction.output_text or "").strip()


def generate_json(prompt: str, schema: dict[str, Any]) -> dict[str, Any]:
    client = _get_client()
    interaction = client.interactions.create(
        model=DEFAULT_MODEL,
        input=prompt,
        response_format={
            "type": "text",
            "mime_type": "application/json",
            "schema": schema,
        },
    )
    if not interaction.output_text:
        raise RuntimeError("Gemini returned an empty structured response.")
    return json.loads(interaction.output_text)
