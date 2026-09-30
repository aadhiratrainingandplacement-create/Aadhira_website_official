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


class LMStudioEvaluatorProvider(AnswerEvaluatorProvider):
    """
    LM Studio local LLM provider for evaluating answer transcripts using OpenAI-compatible /chat/completions API.
    """
    provider_name: str = "lmstudio"

    def __init__(
        self,
        base_url: str = "http://localhost:1234/v1",
        model: Optional[str] = None,
        timeout_seconds: float = 180.0,
    ):
        self.base_url = (base_url or "http://localhost:1234/v1").rstrip("/")
        self.model_name = model or "local-model"
        self.timeout_seconds = timeout_seconds

    async def evaluate_answer(self, context: EvaluationContext) -> AnswerEvaluationResponse:
        if not self.base_url:
            raise EvaluationConfigError(
                "LM Studio base URL is not configured. Set LMSTUDIO_BASE_URL.",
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

        payload = {
            "model": self.model_name,
            "messages": [
                {"role": "system", "content": EVALUATOR_SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt}
            ],
            "temperature": 0.2,
        }

        try:
            async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                response = await client.post(url, json=payload)

            if response.status_code != 200:
                logger.error(f"LM Studio Evaluator API returned status {response.status_code}: {response.text[:300]}")
                raise EvaluationUnavailableError(
                    f"LM Studio returned status code {response.status_code}",
                    provider=self.provider_name,
                    details=response.text[:200]
                )

            data = response.json()
            choices = data.get("choices", [])
            if not choices:
                raise EvaluationResponseError("LM Studio returned empty choices array.", provider=self.provider_name)

            message = choices[0].get("message", {})
            # Fall back to reasoning_content when content is empty or missing (reasoning
            # models like DeepSeek-R1 derivatives put final output there when content
            # is empty).
            raw_text = message.get("content") or message.get("reasoning_content") or ""
            if not raw_text:
                raise EvaluationResponseError(
                    "LM Studio returned empty message content (both content and "
                    "reasoning_content were empty).",
                    provider=self.provider_name
                )

            parsed_json = extract_json_payload(raw_text)

            # Clamp and ensure rubric dimensions match required bounds
            for field, max_val in [
                ("technical_knowledge", 25),
                ("accuracy", 15),
                ("problem_solving", 15),
                ("communication", 15),
                ("teaching_ability", 15),
                ("topic_explanation", 15),
            ]:
                try:
                    val = int(parsed_json.get(field, 0))
                    parsed_json[field] = max(0, min(val, max_val))
                except (ValueError, TypeError):
                    parsed_json[field] = 0

            return AnswerEvaluationResponse(**parsed_json)

        except (httpx.TimeoutException, httpx.ConnectError, httpx.NetworkError) as exc:
            logger.error(f"LM Studio Evaluator connection error: {exc}")
            raise EvaluationUnavailableError(
                f"LM Studio evaluator unreachable at {self.base_url}.",
                provider=self.provider_name,
                details=str(exc)
            ) from exc
        except (ValueError, KeyError) as exc:
            logger.error(f"LM Studio Evaluator response validation error: {exc}")
            raise EvaluationResponseError(
                "Failed to parse structured output from LM Studio evaluator response.",
                provider=self.provider_name,
                details=str(exc)
            ) from exc
