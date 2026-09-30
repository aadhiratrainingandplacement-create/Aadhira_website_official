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


class GeminiEvaluatorProvider(AnswerEvaluatorProvider):
    """
    Google Gemini cloud provider for evaluating candidate answer transcripts.
    """
    provider_name: str = "gemini"

    def __init__(self, api_key: Optional[str] = None, model: str = "gemini-1.5-flash", timeout_seconds: float = 25.0):
        self.api_key = api_key
        self.model_name = model or "gemini-1.5-flash"
        self.timeout_seconds = timeout_seconds

    async def evaluate_answer(self, context: EvaluationContext) -> AnswerEvaluationResponse:
        if not self.api_key or not self.api_key.strip():
            raise EvaluationConfigError(
                "Gemini API key is not configured for evaluator. Set GEMINI_API_KEY in environment.",
                provider=self.provider_name
            )

        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model_name}:generateContent"
        params = {"key": self.api_key}

        user_prompt = build_evaluation_prompt(
            domain=context.candidate_domain,
            project_name=context.project_name or "Assessment",
            question_index=context.question_index,
            question_type=context.question_type,
            question_text=context.question_text,
            transcript=context.transcript,
            expected_topics=context.expected_topics,
        )

        payload = {
            "contents": [
                {
                    "role": "user",
                    "parts": [
                        {"text": f"{EVALUATOR_SYSTEM_PROMPT}\n\n---\n\n{user_prompt}"}
                    ]
                }
            ],
            "generationConfig": {
                "responseMimeType": "application/json",
                "temperature": 0.2,
            }
        }

        try:
            async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                response = await client.post(url, params=params, json=payload)

            if response.status_code != 200:
                logger.error(f"Gemini Evaluator API returned status {response.status_code}: {response.text[:300]}")
                raise EvaluationUnavailableError(
                    f"Gemini Evaluator API returned status code {response.status_code}",
                    provider=self.provider_name,
                    details=response.text[:200]
                )

            data = response.json()
            candidates = data.get("candidates", [])
            if not candidates:
                raise EvaluationResponseError("Gemini returned empty candidates list.", provider=self.provider_name)

            first_candidate = candidates[0]
            parts = first_candidate.get("content", {}).get("parts", [])
            if not parts or "text" not in parts[0]:
                raise EvaluationResponseError("Gemini response missing text parts.", provider=self.provider_name)

            raw_text = parts[0]["text"]
            parsed_json = extract_json_payload(raw_text)
            return AnswerEvaluationResponse(**parsed_json)

        except (httpx.TimeoutException, httpx.ConnectError, httpx.NetworkError) as exc:
            logger.error(f"Gemini Evaluator connection error: {exc}")
            raise EvaluationUnavailableError(
                "Gemini evaluator service unreachable or request timed out.",
                provider=self.provider_name,
                details=str(exc)
            ) from exc
        except (ValueError, KeyError) as exc:
            logger.error(f"Gemini Evaluator response validation error: {exc}")
            raise EvaluationResponseError(
                "Failed to parse structured output from Gemini evaluator response.",
                provider=self.provider_name,
                details=str(exc)
            ) from exc
