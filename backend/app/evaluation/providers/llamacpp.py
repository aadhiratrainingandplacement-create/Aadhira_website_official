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


class LlamaCppEvaluatorProvider(AnswerEvaluatorProvider):
    """
    llama.cpp local server provider for evaluating answer transcripts using OpenAI-compatible /chat/completions API.
    """
    provider_name: str = "llamacpp"

    def __init__(
        self,
        base_url: str = "http://localhost:8080/v1",
        model: Optional[str] = None,
        timeout_seconds: float = 240.0,
    ):
        self.base_url = (base_url or "http://localhost:8080/v1").rstrip("/")
        self.model_name = model or "llama-cpp"
        self.timeout_seconds = timeout_seconds

    async def evaluate_answer(self, context: EvaluationContext) -> AnswerEvaluationResponse:
        if not self.base_url:
            raise EvaluationConfigError(
                "llama.cpp base URL is not configured. Set LLAMACPP_BASE_URL.",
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
            "max_tokens": 800,
        }

        try:
            async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                response = await client.post(url, json=payload)

            if response.status_code != 200:
                logger.error(f"llama.cpp Evaluator API returned status {response.status_code}: {response.text[:300]}")
                raise EvaluationUnavailableError(
                    f"llama.cpp returned status code {response.status_code}",
                    provider=self.provider_name,
                    details=response.text[:200]
                )

            data = response.json()
            choices = data.get("choices", [])
            if not choices:
                raise EvaluationResponseError("llama.cpp returned empty choices array.", provider=self.provider_name)

            message = choices[0].get("message", {})
            # Fall back to reasoning_content when content is empty or missing (reasoning
            # models like DeepSeek-R1 derivatives put final output there when content
            # is empty).
            raw_text = message.get("content") or message.get("reasoning_content") or ""
            if not raw_text:
                raise EvaluationResponseError(
                    "llama.cpp returned empty message content (both content and "
                    "reasoning_content were empty).",
                    provider=self.provider_name
                )

            parsed_json = extract_json_payload(raw_text)
            return AnswerEvaluationResponse(**parsed_json)

        except (httpx.TimeoutException, httpx.ConnectError, httpx.NetworkError) as exc:
            logger.error(f"llama.cpp Evaluator connection error: {exc}")
            raise EvaluationUnavailableError(
                f"llama.cpp evaluator unreachable at {self.base_url}.",
                provider=self.provider_name,
                details=str(exc)
            ) from exc
        except (ValueError, KeyError) as exc:
            logger.error(f"llama.cpp Evaluator response validation error: {exc}")
            raise EvaluationResponseError(
                "Failed to parse structured output from llama.cpp evaluator response.",
                provider=self.provider_name,
                details=str(exc)
            ) from exc
