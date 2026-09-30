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


class GroqProvider(AIInterviewerProvider):
    """
    Groq Cloud API provider using OpenAI-compatible /chat/completions endpoint.
    Ultra-fast inference on open models (e.g., llama-3.3-70b-versatile).
    """
    provider_name: str = "groq"

    def __init__(
        self,
        api_key: Optional[str] = None,
        model: Optional[str] = None,
        base_url: str = "https://api.groq.com/openai/v1",
        timeout_seconds: float = 30.0,
    ):
        self.api_key = api_key or ""
        self.base_url = (base_url or "https://api.groq.com/openai/v1").rstrip("/")
        self.model_name = model or "llama-3.3-70b-versatile"
        self.timeout_seconds = timeout_seconds

    async def generate_question(self, context: InterviewContext) -> AIQuestionResponse:
        if not self.api_key:
            raise AIProviderConfigError(
                "Groq API key is not configured. Set GROQ_API_KEY environment variable.",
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

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

        payload = {
            "model": self.model_name,
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt}
            ],
            "temperature": 0.4,
            "max_tokens": 800,
        }

        try:
            async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                response = await client.post(url, json=payload, headers=headers)

            if response.status_code != 200:
                logger.error(f"Groq API returned status {response.status_code}: {response.text[:300]}")
                raise AIProviderUnavailableError(
                    f"Groq returned status code {response.status_code}",
                    provider=self.provider_name,
                    details=response.text[:200]
                )

            data = response.json()
            choices = data.get("choices", [])
            if not choices:
                raise AIProviderResponseError("Groq returned empty choices array.", provider=self.provider_name)

            message = choices[0].get("message", {})
            raw_text = message.get("content") or message.get("reasoning_content") or ""
            if not raw_text:
                raise AIProviderResponseError(
                    "Groq returned empty message content.",
                    provider=self.provider_name
                )

            parsed_json = extract_json_payload(raw_text)

            # Enforce TOPIC_EXPLANATION on final question if model didn't set it
            if context.question_number == context.total_questions:
                parsed_json["question_type"] = "TOPIC_EXPLANATION"

            return AIQuestionResponse(**parsed_json)

        except (httpx.TimeoutException, httpx.ConnectError, httpx.NetworkError) as exc:
            logger.error(f"Groq connection error: {exc}")
            raise AIProviderUnavailableError(
                f"Groq service unreachable at {self.base_url}.",
                provider=self.provider_name,
                details=str(exc)
            ) from exc
        except (ValueError, KeyError) as exc:
            logger.error(f"Groq response validation error: {exc}")
            raise AIProviderResponseError(
                "Failed to parse structured output from Groq response.",
                provider=self.provider_name,
                details=str(exc)
            ) from exc
