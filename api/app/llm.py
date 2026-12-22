"""Free, open-model chat client for Bobo and the coach.

Speaks the OpenAI-compatible chat completions format that open-source servers
share, so the same code runs against:

- Ollama on your own machine (default, free, no key): http://localhost:11434/v1
- Free hosted open models, e.g. Groq (Llama) or OpenRouter ":free" models,
  by setting SAYLESS_LLM_BASE_URL, SAYLESS_LLM_MODEL and SAYLESS_LLM_API_KEY.

Replies are requested as JSON and validated with Pydantic, with one retry when
a small model returns something that doesn't fit the schema.
"""

from __future__ import annotations

import json
import os
import re
from pathlib import Path
from typing import TypeVar

import httpx
from dotenv import load_dotenv
from pydantic import BaseModel, ValidationError

load_dotenv(Path(__file__).resolve().parents[1] / ".env", override=False)

BASE_URL = os.environ.get("SAYLESS_LLM_BASE_URL", "http://localhost:11434/v1").rstrip("/")
MODEL = os.environ.get("SAYLESS_LLM_MODEL", "llama3.2")
API_KEY = os.environ.get("SAYLESS_LLM_API_KEY", "")

T = TypeVar("T", bound=BaseModel)


class LLMError(Exception):
    """The model server failed or never returned a usable answer."""

    def __init__(self, message: str, kind: str = "error"):
        super().__init__(message)
        self.kind = kind  # "unreachable", "timeout", "busy", "status", "invalid"


def _schema_hint(model: type[BaseModel]) -> str:
    fields = []
    for name, f in model.model_fields.items():
        fields.append(f'  "{name}": {f.description or name}')
    return "Reply with only a JSON object with these keys:\n{\n" + ",\n".join(fields) + "\n}"


def _extract_json(text: str) -> dict:
    """Parse the reply, tolerating code fences or a sentence around the object."""
    text = text.strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", text, re.S)
        if not match:
            raise
        return json.loads(match.group(0))


class OpenModelClient:
    def __init__(
        self,
        base_url: str = BASE_URL,
        model: str = MODEL,
        api_key: str = API_KEY,
        timeout: float = 20,
        transport: httpx.AsyncBaseTransport | None = None,
    ):
        self.base_url = base_url
        self.model = model
        headers = {"Authorization": f"Bearer {api_key}"} if api_key else {}
        self._http = httpx.AsyncClient(timeout=timeout, headers=headers, transport=transport)

    async def parse(self, system: str, user: str, output: type[T], temperature: float = 0.4) -> T:
        messages = [
            {"role": "system", "content": f"{system}\n\n{_schema_hint(output)}"},
            {"role": "user", "content": user},
        ]
        for attempt in range(2):
            text = await self._chat(messages, temperature)
            try:
                return output.model_validate(_extract_json(text))
            except (json.JSONDecodeError, ValidationError) as exc:
                if attempt == 1:
                    raise LLMError("The model's answer didn't fit the expected format.", "invalid") from exc
                messages += [
                    {"role": "assistant", "content": text},
                    {"role": "user", "content": f"That didn't match. {_schema_hint(output)}"},
                ]
        raise AssertionError("unreachable")

    async def _chat(self, messages: list[dict], temperature: float) -> str:
        body = {
            "model": self.model,
            "messages": messages,
            "temperature": temperature,
            "response_format": {"type": "json_object"},
            "stream": False,
        }
        try:
            r = await self._http.post(f"{self.base_url}/chat/completions", json=body)
        except httpx.TimeoutException as exc:
            raise LLMError("The model took too long to answer.", "timeout") from exc
        except httpx.HTTPError as exc:
            raise LLMError(f"Can't reach the model server at {self.base_url}.", "unreachable") from exc
        if r.status_code == 429:
            raise LLMError("The model server is busy.", "busy")
        if r.status_code >= 400:
            raise LLMError(f"Model server error ({r.status_code}): {r.text[:200]}", "status")
        try:
            return r.json()["choices"][0]["message"]["content"] or ""
        except (ValueError, KeyError, IndexError, TypeError) as exc:
            raise LLMError("The model server sent an unexpected reply.", "invalid") from exc
