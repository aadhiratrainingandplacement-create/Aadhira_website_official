import json
import logging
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
from app.ai.providers.gemini import extract_json_payload
from app.ai.prompts import SYSTEM_PROMPT, build_question_prompt

logger = logging.getLogger(__name__)


class LlamaCppProvider(AIInterviewerProvider):
    """
    llama.cpp local server provider implementation using OpenAI-compatible /chat/completions HTTP API.
    """
    provider_name: str = "llamacpp"

    def __init__(
        self,
        base_url: str = "http://localhost:8080/v1",
        model: Optional[str] = None,
        timeout_seconds: float = 180.0,
    ):
        self.base_url = (base_url or "http://localhost:8080/v1").rstrip("/")
        self.model_name = model or "llama-cpp"
        self.timeout_seconds = timeout_seconds

    async def generate_question(self, context: InterviewContext) -> AIQuestionResponse:
        if not self.base_url:
            raise AIProviderConfigError(
                "llama.cpp base URL is not configured. Set LLAMACPP_BASE_URL.",
                provider=self.provider_name
            )

        url = f"{self.base_url}/chat/completions"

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
            "model": self.model_name,
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt}
            ],
            "temperature": 0.4,
            "max_tokens": 400,
        }

        try:
            async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                response = await client.post(url, json=payload)

            if response.status_code != 200:
                logger.error(f"llama.cpp API returned status {response.status_code}: {response.text[:300]}")
                raise AIProviderUnavailableError(
                    f"llama.cpp returned status code {response.status_code}",
                    provider=self.provider_name,
                    details=response.text[:200]
                )

            data = response.json()
            choices = data.get("choices", [])
            if not choices:
                raise AIProviderResponseError("llama.cpp returned empty choices array.", provider=self.provider_name)

            message = choices[0].get("message", {})
            # Fall back to reasoning_content when content is empty or missing (reasoning
            # models like DeepSeek-R1 derivatives put final output there when content
            # is empty).
            raw_text = message.get("content") or message.get("reasoning_content") or ""
            if not raw_text:
                raise AIProviderResponseError(
                    "llama.cpp returned empty message content (both content and "
                    "reasoning_content were empty).",
                    provider=self.provider_name
                )

            parsed_json = extract_json_payload(raw_text)

            # Enforce TOPIC_EXPLANATION on final question if model didn't set it
            if context.question_number == context.total_questions:
                parsed_json["question_type"] = "TOPIC_EXPLANATION"

            return AIQuestionResponse(**parsed_json)

        except (httpx.TimeoutException, httpx.ConnectError, httpx.NetworkError) as exc:
            logger.error(f"llama.cpp connection error: {exc}")
            raise AIProviderUnavailableError(
                f"llama.cpp service unreachable at {self.base_url}. Please ensure llama.cpp server is running.",
                provider=self.provider_name,
                details=str(exc)
            ) from exc
        except (ValueError, KeyError) as exc:
            logger.error(f"llama.cpp response validation error: {exc}")
            raise AIProviderResponseError(
                "Failed to parse structured output from llama.cpp response.",
                provider=self.provider_name,
                details=str(exc)
            ) from exc
