import asyncio
import logging
import random
from typing import Optional
from app.config import settings
from app.evaluation.providers.base import (
    AnswerEvaluatorProvider,
    EvaluationContext,
    AnswerEvaluationResponse,
    EvaluationException,
    EvaluationConfigError,
    EvaluationUnavailableError,
    EvaluationResponseError,
)
from app.evaluation.providers.mock import MockEvaluator
from app.evaluation.providers.gemini import GeminiEvaluatorProvider
from app.evaluation.providers.lmstudio import LMStudioEvaluatorProvider
from app.evaluation.providers.llamacpp import LlamaCppEvaluatorProvider
from app.evaluation.providers.groq import GroqEvaluatorProvider

logger = logging.getLogger("aadhira.evaluator")


def create_evaluator_provider(provider_name: Optional[str] = None) -> AnswerEvaluatorProvider:
    """Factory to instantiate the appropriate AI answer evaluation provider based on configuration."""
    name = (provider_name or settings.evaluator_provider or "mock").lower().strip()

    if name == "gemini":
        return GeminiEvaluatorProvider(
            api_key=settings.gemini_api_key,
            model=settings.gemini_model,
        )
    elif name == "lmstudio":
        return LMStudioEvaluatorProvider(
            base_url=settings.lmstudio_base_url,
            model=settings.lmstudio_model,
        )
    elif name == "llamacpp":
        return LlamaCppEvaluatorProvider(
            base_url=settings.llamacpp_base_url,
            model=settings.llamacpp_model,
        )
    elif name == "groq":
        return GroqEvaluatorProvider(
            api_key=settings.groq_api_key,
            model=settings.groq_model,
            base_url=settings.groq_base_url,
        )
    elif name == "mock":
        return MockEvaluator()
    else:
        logger.warning(f"Unknown evaluator provider '{name}'. Falling back to MockEvaluator.")
        return MockEvaluator()


class AIEvaluatorService:
    """
    Orchestration service for evaluating candidate answer transcripts against the 100-point rubric.
    """

    def __init__(
        self,
        provider: Optional[AnswerEvaluatorProvider] = None,
        fallback_provider: Optional[AnswerEvaluatorProvider] = None,
        max_retries: int = 2,
    ):
        self.provider = provider or create_evaluator_provider()
        self.fallback_provider = fallback_provider
        if not self.fallback_provider and getattr(settings, "evaluator_fallback_provider", None):
            fb_name = settings.evaluator_fallback_provider.strip().lower()
            if fb_name and fb_name != self.provider_name:
                self.fallback_provider = create_evaluator_provider(fb_name)
        self.max_retries = max_retries

    @property
    def provider_name(self) -> str:
        return getattr(self.provider, "provider_name", "mock")

    @property
    def fallback_provider_name(self) -> Optional[str]:
        return getattr(self.fallback_provider, "provider_name", None) if self.fallback_provider else None

    @property
    def model_name(self) -> str:
        return getattr(self.provider, "model_name", "mock-evaluator-v1")

    async def _try_evaluate(
        self,
        provider: AnswerEvaluatorProvider,
        context: EvaluationContext,
        max_retries: Optional[int] = None,
    ) -> AnswerEvaluationResponse:
        p_name = getattr(provider, "provider_name", "mock")
        effective_retries = self.max_retries if max_retries is None else max_retries
        last_exception: Optional[Exception] = None

        for attempt in range(1, effective_retries + 2):
            try:
                logger.info(
                    f"Evaluating answer #{context.question_index} using provider '{p_name}' (attempt {attempt})"
                )
                response = await provider.evaluate_answer(context)
                response.provider_used = p_name
                response.model_used = getattr(provider, "model_name", "unknown")
                return response

            except EvaluationConfigError as exc:
                # Do not retry configuration errors
                logger.error(f"Configuration error for evaluator provider '{p_name}': {exc}")
                raise exc
            except (EvaluationUnavailableError, EvaluationResponseError) as exc:
                last_exception = exc
                logger.warning(
                    f"Evaluation attempt {attempt} failed on provider '{p_name}': {exc}"
                )
                if attempt > effective_retries:
                    break
                delay = 0.75 * (2 ** (attempt - 1)) + random.uniform(0, 0.5)
                logger.info(f"Retrying in {delay:.1f}s (attempt {attempt + 1}/{effective_retries + 1})...")
                await asyncio.sleep(delay)
            except Exception as exc:
                last_exception = exc
                logger.error(f"Unexpected error during evaluation on '{p_name}': {exc}")
                if attempt > effective_retries:
                    break
                delay = 0.75 * (2 ** (attempt - 1)) + random.uniform(0, 0.5)
                logger.info(f"Retrying in {delay:.1f}s (attempt {attempt + 1}/{effective_retries + 1})...")
                await asyncio.sleep(delay)

        raise last_exception or EvaluationException(
            f"Failed to evaluate answer after {effective_retries + 1} attempts with provider '{p_name}'.",
            provider=p_name,
        )

    async def evaluate_answer(self, context: EvaluationContext) -> AnswerEvaluationResponse:
        """
        Evaluates a candidate answer transcript with retry handling and fallback provider support.
        """
        try:
            return await self._try_evaluate(self.provider, context)
        except Exception as primary_exc:
            if self.fallback_provider:
                fb_p_name = self.fallback_provider_name or ""
                # Single attempt (0 retries) if fallback is llamacpp to fail fast
                fb_retries = 0 if "llamacpp" in fb_p_name.lower() else self.max_retries
                logger.warning(
                    f"Primary provider '{self.provider_name}' failed, attempting fallback provider '{self.fallback_provider_name}' (max_retries={fb_retries})..."
                )
                try:
                    return await self._try_evaluate(self.fallback_provider, context, max_retries=fb_retries)
                except Exception as fallback_exc:
                    err_msg = (
                        f"Both primary provider '{self.provider_name}' and fallback provider "
                        f"'{self.fallback_provider_name}' failed to evaluate answer."
                    )
                    raise EvaluationException(
                        message=err_msg,
                        provider=self.fallback_provider_name or self.provider_name,
                        details=f"Primary: {primary_exc}; Fallback: {fallback_exc}",
                    ) from fallback_exc

            err_msg = f"Failed to evaluate answer after {self.max_retries + 1} attempts with provider '{self.provider_name}'."
            raise EvaluationException(
                message=err_msg,
                provider=self.provider_name,
                details=str(primary_exc),
            ) from primary_exc


# Default singleton instance
ai_evaluator_service = AIEvaluatorService()
