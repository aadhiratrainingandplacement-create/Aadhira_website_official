import logging
from typing import Optional
import httpx
from app.ai.providers.gemini import extract_json_payload
from app.evaluation.providers.base import (
    AnswerEvaluatorProvider,
    EvaluationContext,
    AnswerEvaluationResponse,
    EvaluationConfigError,
    EvaluationUnavailableError,
    EvaluationResponseError,
)
from app.evaluation.prompts import EVALUATOR_SYSTEM_PROMPT, build_evaluation_prompt

logger = logging.getLogger(__name__)


class GroqEvaluatorProvider(AnswerEvaluatorProvider):
    """
    Groq Cloud API provider for evaluating candidate answer transcripts against the rubric.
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

    async def evaluate_answer(self, context: EvaluationContext) -> AnswerEvaluationResponse:
        if not self.api_key:
            raise EvaluationConfigError(
                "Groq API key is not configured. Set GROQ_API_KEY environment variable.",
                provider=self.provider_name
            )

        url = f"{self.base_url}/chat/completions"

        user_prompt = build_evaluation_prompt(
            domain=context.candidate_domain,
            project_name=context.project_name or "Assessment",
            question_index=context.question_index,
            question_type=context.question_type,
            question_text=context.question_text,
            transcript=context.transcript,
            expected_topics=context.expected_topics,
        )

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

        payload = {
            "model": self.model_name,
            "messages": [
                {"role": "system", "content": EVALUATOR_SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt}
            ],
            "temperature": 0.2,
            "max_tokens": 1000,
        }

        try:
            async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                response = await client.post(url, json=payload, headers=headers)

            if response.status_code != 200:
                logger.error(f"Groq Evaluator API returned status {response.status_code}: {response.text[:300]}")
                raise EvaluationUnavailableError(
                    f"Groq returned status code {response.status_code}",
                    provider=self.provider_name,
                    details=response.text[:200]
                )

            data = response.json()
            choices = data.get("choices", [])
            if not choices:
                raise EvaluationResponseError("Groq returned empty choices array.", provider=self.provider_name)

            message = choices[0].get("message", {})
            raw_text = message.get("content") or message.get("reasoning_content") or ""
            if not raw_text:
                raise EvaluationResponseError(
                    "Groq returned empty message content.",
                    provider=self.provider_name
                )

            parsed_json = extract_json_payload(raw_text)
            return AnswerEvaluationResponse(**parsed_json)

        except (httpx.TimeoutException, httpx.ConnectError, httpx.NetworkError) as exc:
            logger.error(f"Groq Evaluator connection error: {exc}")
            raise EvaluationUnavailableError(
                f"Groq evaluator unreachable at {self.base_url}.",
                provider=self.provider_name,
                details=str(exc)
            ) from exc
        except (ValueError, KeyError) as exc:
            logger.error(f"Groq Evaluator response validation error: {exc}")
            raise EvaluationResponseError(
                "Failed to parse structured output from Groq evaluator response.",
                provider=self.provider_name,
                details=str(exc)
            ) from exc
