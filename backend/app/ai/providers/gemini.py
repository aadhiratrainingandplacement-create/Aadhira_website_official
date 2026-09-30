import json
import logging
import re
from typing import Optional
import httpx
from app.ai.providers.base import (
    AIInterviewerProvider,
    InterviewContext,
    AIQuestionResponse,
    AIProviderConfigError,
    AIProviderUnavailableError,
    AIProviderResponseError,
)
from app.ai.prompts import SYSTEM_PROMPT, build_question_prompt

logger = logging.getLogger(__name__)


def extract_json_payload(text: str) -> dict:
    """
    Extracts and parses JSON object from model output text.
    Tries extraction strategies in order:
    1. Fenced code block (```json ... ``` or ``` ... ```)
    2. Full trimmed text as valid JSON
    3. Balanced-brace substring extraction ({...}) tracking brace depth
    """
    text = text.strip()

    # Strip reasoning model thinking tags (e.g. <think>...</think>)
    text = re.sub(r"<think>[\s\S]*?</think>", "", text, flags=re.IGNORECASE).strip()

    strategies_tried = []

    # 1. Try fenced code block extraction first
    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", text, re.IGNORECASE)
    if fence_match:
        strategies_tried.append("fenced_code_block")
        fenced_text = fence_match.group(1).strip()
        try:
            return json.loads(fenced_text)
        except json.JSONDecodeError:
            pass

    # 2. Try json.loads on full trimmed text
    strategies_tried.append("full_trimmed_text")
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    # 3. Balanced-brace substring scan tracking brace depth character-by-character
    strategies_tried.append("balanced_brace_substring")
    start_idx = -1
    depth = 0
    in_string = False
    escape = False
    candidates = []

    for i, ch in enumerate(text):
        if in_string:
            if escape:
                escape = False
            elif ch == "\\":
                escape = True
            elif ch == '"':
                in_string = False
            continue

        if ch == '"':
            in_string = True
            continue

        if ch == "{":
            if depth == 0:
                start_idx = i
            depth += 1
        elif ch == "}":
            if depth > 0:
                depth -= 1
                if depth == 0 and start_idx != -1:
                    candidates.append((start_idx, i))
                    start_idx = -1

    if candidates:
        # Try extracted balanced-brace candidate substrings in reversed order (last-found first)
        for s_idx, e_idx in reversed(candidates):
            substr = text[s_idx : e_idx + 1]
            try:
                parsed = json.loads(substr)
                if isinstance(parsed, dict):
                    return parsed
            except json.JSONDecodeError:
                pass

    raise ValueError(
        f"Failed to parse JSON response. Strategies tried: {strategies_tried}. "
        f"Raw text: {text[:200]}"
    )


class GeminiProvider(AIInterviewerProvider):
    """
    Google Gemini cloud provider implementation using direct async HTTP calls.
    Ensures zero dependency bloat and predictable timeout handling.
    """
    provider_name: str = "gemini"

    def __init__(self, api_key: Optional[str] = None, model: str = "gemini-1.5-flash", timeout_seconds: float = 20.0):
        self.api_key = api_key
        self.model_name = model or "gemini-1.5-flash"
        self.timeout_seconds = timeout_seconds

    async def generate_question(self, context: InterviewContext) -> AIQuestionResponse:
        if not self.api_key or not self.api_key.strip():
            raise AIProviderConfigError(
                "Gemini API key is not configured. Set GEMINI_API_KEY in environment.",
                provider=self.provider_name
            )

        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model_name}:generateContent"
        params = {"key": self.api_key}

        user_prompt = build_question_prompt(
            candidate_name=context.candidate_name,
            domain=context.domain,
            project_name=context.project_name or "Assessment",
            question_number=context.question_number,
            total_questions=context.total_questions,
            previous_questions=context.previous_questions,
            previous_answers=context.previous_answers,
        )

        payload = {
            "contents": [
                {
                    "role": "user",
                    "parts": [
                        {"text": f"{SYSTEM_PROMPT}\n\n---\n\n{user_prompt}"}
                    ]
                }
            ],
            "generationConfig": {
                "responseMimeType": "application/json",
                "temperature": 0.4,
            }
        }

        try:
            async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                response = await client.post(url, params=params, json=payload)

            if response.status_code != 200:
                logger.error(f"Gemini API returned status {response.status_code}: {response.text[:300]}")
                raise AIProviderUnavailableError(
                    f"Gemini API returned status code {response.status_code}",
                    provider=self.provider_name,
                    details=response.text[:200]
                )

            data = response.json()
            candidates = data.get("candidates", [])
            if not candidates:
                raise AIProviderResponseError("Gemini returned empty candidates list.", provider=self.provider_name)

            first_candidate = candidates[0]
            parts = first_candidate.get("content", {}).get("parts", [])
            if not parts or "text" not in parts[0]:
                raise AIProviderResponseError("Gemini response missing text parts.", provider=self.provider_name)

            raw_text = parts[0]["text"]
            parsed_json = extract_json_payload(raw_text)

            # Enforce TOPIC_EXPLANATION on final question if model didn't set it
            if context.question_number == context.total_questions:
                parsed_json["question_type"] = "TOPIC_EXPLANATION"

            return AIQuestionResponse(**parsed_json)

        except (httpx.TimeoutException, httpx.ConnectError, httpx.NetworkError) as exc:
            logger.error(f"Gemini connection error: {exc}")
            raise AIProviderUnavailableError(
                "Gemini service unreachable or request timed out.",
                provider=self.provider_name,
                details=str(exc)
            ) from exc
        except (ValueError, KeyError) as exc:
            logger.error(f"Gemini response validation error: {exc}")
            raise AIProviderResponseError(
                "Failed to parse structured output from Gemini response.",
                provider=self.provider_name,
                details=str(exc)
            ) from exc
