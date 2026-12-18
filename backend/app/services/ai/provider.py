from dataclasses import dataclass
import json
import re
from typing import Protocol
import httpx
from google import genai
from app.core.config import get_settings


def _parse_json_lenient(content: str) -> dict | None:
    text = (content or "").strip()
    if not text:
        return None
    fenced = re.search(r"```(?:json)?\s*([\s\S]*?)```", text, re.IGNORECASE)
    if fenced:
        text = fenced.group(1).strip()
    try:
        parsed = json.loads(text)
        return parsed if isinstance(parsed, dict) else None
    except json.JSONDecodeError:
        return None


@dataclass
class AIResult:
    text: str
    mode: str  # "demo" | "live"
    provider: str
    data: dict | None = None


class AIProvider(Protocol):
    mode: str
    name: str

    def generate(self, system: str, prompt: str, json_schema: dict | None = None) -> AIResult: ...


class DemoProvider:
    mode = "demo"
    name = "demo"

    def generate(self, system: str, prompt: str, json_schema: dict | None = None) -> AIResult:
        return AIResult(
            text="Demo Mode template output generated locally without an external AI model.",
            mode="demo",
            provider="demo",
            data=None,
        )


class OpenAIProvider:
    mode = "live"
    name = "openai"

    def __init__(self, api_key: str, model: str) -> None:
        self.api_key = api_key
        self.model = model or "gpt-4o-mini"

    def generate(self, system: str, prompt: str, json_schema: dict | None = None) -> AIResult:
        payload: dict = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system[:2000]},
                {"role": "user", "content": prompt[:6000]},
            ],
            "temperature": 0.4,
        }
        if json_schema:
            payload["response_format"] = {"type": "json_object"}
        with httpx.Client(timeout=20.0) as client:
            resp = client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"},
                json=payload,
            )
            resp.raise_for_status()
            content = resp.json()["choices"][0]["message"]["content"]
            parsed = _parse_json_lenient(content) if json_schema else None
            return AIResult(text=content, mode="live", provider="openai", data=parsed)


class AnthropicProvider:
    mode = "live"
    name = "anthropic"

    def __init__(self, api_key: str, model: str) -> None:
        self.api_key = api_key
        self.model = model or "claude-3-5-haiku-latest"

    def generate(self, system: str, prompt: str, json_schema: dict | None = None) -> AIResult:
        full_prompt = prompt[:6000]
        if json_schema:
            full_prompt += "\n\nRespond strictly with valid JSON matching the requested fields."
        with httpx.Client(timeout=20.0) as client:
            resp = client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": self.api_key,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                json={
                    "model": self.model,
                    "max_tokens": 1024,
                    "system": system[:2000],
                    "messages": [{"role": "user", "content": full_prompt}],
                },
            )
            resp.raise_for_status()
            content = resp.json()["content"][0]["text"]
            parsed = _parse_json_lenient(content) if json_schema else None
            return AIResult(text=content, mode="live", provider="anthropic", data=parsed)


class GeminiProvider:
    mode = "live"
    name = "gemini"

    def __init__(self, api_key: str, model: str) -> None:
        self.api_key = api_key
        self.model = model or "gemini-1.5-flash"
        self.client = genai.Client(api_key=api_key)

    def generate(self, system: str, prompt: str, json_schema: dict | None = None) -> AIResult:
        full_prompt = f"{system[:2000]}\n\n{prompt[:6000]}"
        if json_schema:
            full_prompt += "\n\nRespond strictly with valid JSON matching the requested fields."

        response = self.client.models.generate_content(
            model=self.model,
            contents=full_prompt,
        )
        content = response.text or ""
        parsed = _parse_json_lenient(content) if json_schema else None
        return AIResult(text=content, mode="live", provider="gemini", data=parsed)


def get_ai_provider() -> AIProvider:
    s = get_settings()
    if s.AI_PROVIDER == "gemini" and s.GEMINI_API_KEY:
        return GeminiProvider(s.GEMINI_API_KEY, s.AI_MODEL)
    if s.AI_PROVIDER == "openai" and s.OPENAI_API_KEY:
        return OpenAIProvider(s.OPENAI_API_KEY, s.AI_MODEL)
    if s.AI_PROVIDER == "anthropic" and s.ANTHROPIC_API_KEY:
        return AnthropicProvider(s.ANTHROPIC_API_KEY, s.AI_MODEL)
    return DemoProvider()


def get_ai_status() -> dict:
    p = get_ai_provider()
    if p.mode == "live":
        return {
            "mode": "live",
            "provider": p.name,
            "banner": f"Live AI — powered by {p.name.title()}",
        }
    return {
        "mode": "demo",
        "provider": "demo",
        "banner": "Demo Mode — template-based output, no live AI model",
    }
