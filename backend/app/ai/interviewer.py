import asyncio
import logging
import random
from typing import Optional
from app.config import settings
from app.ai.providers.base import (
    AIInterviewerProvider,
    InterviewContext,
    AIQuestionResponse,
    AIProviderException,
    AIProviderConfigError,
    AIProviderUnavailableError,
    AIProviderResponseError,
)
from app.ai.providers.mock import MockProvider
from app.ai.providers.gemini import GeminiProvider
from app.ai.providers.lmstudio import LMStudioProvider
from app.ai.providers.llamacpp import LlamaCppProvider
from app.ai.providers.groq import GroqProvider

logger = logging.getLogger("aadhira.ai")


def create_ai_provider(provider_name: Optional[str] = None) -> AIInterviewerProvider:
    """
    Factory to instantiate the appropriate AI interviewer provider based on configuration.
    """
    name = (provider_name or settings.ai_provider or "mock").lower().strip()

    if name == "gemini":
        return GeminiProvider(
            api_key=settings.gemini_api_key,
            model=settings.gemini_model,
        )
    elif name == "lmstudio":
        return LMStudioProvider(
            base_url=settings.lmstudio_base_url,
            model=settings.lmstudio_model,
        )
    elif name == "llamacpp":
        return LlamaCppProvider(
            base_url=settings.llamacpp_base_url,
            model=settings.llamacpp_model,
        )
    elif name == "groq":
        return GroqProvider(
            api_key=settings.groq_api_key,
            model=settings.groq_model,
            base_url=settings.groq_base_url,
        )
    elif name == "mock":
        return MockProvider()
    else:
        logger.warning(f"Unknown AI provider '{name}'. Falling back to MockProvider.")
        return MockProvider()


class AIInterviewerService:
    """
    Orchestration service for AI-generated interview questions with retry handling.
    Server remains authoritative for question indexing, state progression, and persistence.
    """

    def __init__(
        self,
        provider: Optional[AIInterviewerProvider] = None,
        fallback_provider: Optional[AIInterviewerProvider] = None,
        max_retries: int = 2,
    ):
        self.provider = provider or create_ai_provider()
        self.fallback_provider = fallback_provider
        if not self.fallback_provider and getattr(settings, "ai_fallback_provider", None):
            fb_name = settings.ai_fallback_provider.strip().lower()
            if fb_name and fb_name != self.provider_name:
                self.fallback_provider = create_ai_provider(fb_name)
        self.max_retries = max_retries

    @property
    def provider_name(self) -> str:
        return getattr(self.provider, "provider_name", "mock")

    @property
    def fallback_provider_name(self) -> Optional[str]:
        return getattr(self.fallback_provider, "provider_name", None) if self.fallback_provider else None

    @property
    def model_name(self) -> str:
        return getattr(self.provider, "model_name", "mock-deterministic-v1")

    async def _try_generate(
        self,
        provider: AIInterviewerProvider,
        context: InterviewContext,
        max_retries: Optional[int] = None,
    ) -> AIQuestionResponse:
        p_name = getattr(provider, "provider_name", "mock")
        effective_retries = self.max_retries if max_retries is None else max_retries
        last_exception: Optional[Exception] = None

        for attempt in range(1, effective_retries + 2):  # e.g. effective_retries=0 -> attempt 1
            try:
                logger.info(
                    f"Generating question #{context.question_number} using provider '{p_name}' (attempt {attempt})"
                )
                response = await provider.generate_question(context)

                # Validation guardrails
                if not response.question or len(response.question.strip()) < 5:
                    raise AIProviderResponseError(
                        "Generated question was too short or empty.",
                        provider=p_name
                    )

                response.provider_used = p_name
                response.model_used = getattr(provider, "model_name", "unknown")
                return response

            except (AIProviderUnavailableError, AIProviderResponseError) as exc:
                last_exception = exc
                logger.warning(
                    f"AI generation attempt {attempt} failed on provider '{p_name}': {exc}"
                )
                if attempt > effective_retries:
                    break
                delay = 0.75 * (2 ** (attempt - 1)) + random.uniform(0, 0.5)
                logger.info(f"Retrying in {delay:.1f}s (attempt {attempt + 1}/{effective_retries + 1})...")
                await asyncio.sleep(delay)
            except AIProviderConfigError as exc:
                # Do not retry configuration errors
                logger.error(f"Configuration error for provider '{p_name}': {exc}")
                raise exc
            except Exception as exc:
                last_exception = exc
                logger.error(f"Unexpected error during AI question generation on '{p_name}': {exc}")
                if attempt > effective_retries:
                    break
                delay = 0.75 * (2 ** (attempt - 1)) + random.uniform(0, 0.5)
                logger.info(f"Retrying in {delay:.1f}s (attempt {attempt + 1}/{effective_retries + 1})...")
                await asyncio.sleep(delay)

        raise last_exception or AIProviderException(
            f"Failed to generate interview question after {effective_retries + 1} attempts with provider '{p_name}'.",
            provider=p_name,
        )

    async def generate_question(self, context: InterviewContext) -> AIQuestionResponse:
        """
        Executes question generation with retry handling and fallback provider support.
        """
        try:
            return await self._try_generate(self.provider, context)
        except Exception as primary_exc:
            if self.fallback_provider:
                fb_p_name = self.fallback_provider_name or ""
                # Single attempt (0 retries) if fallback is llamacpp to fail fast
                fb_retries = 0 if "llamacpp" in fb_p_name.lower() else self.max_retries
                logger.warning(
                    f"Primary provider '{self.provider_name}' failed, attempting fallback provider '{self.fallback_provider_name}' (max_retries={fb_retries})..."
                )
                try:
                    return await self._try_generate(self.fallback_provider, context, max_retries=fb_retries)
                except Exception as fallback_exc:
                    err_msg = (
                        f"Both primary provider '{self.provider_name}' and fallback provider "
                        f"'{self.fallback_provider_name}' failed to generate interview question."
                    )
                    raise AIProviderException(
                        message=err_msg,
                        provider=self.fallback_provider_name or self.provider_name,
                        details=f"Primary: {primary_exc}; Fallback: {fallback_exc}",
                    ) from fallback_exc

            # If all retries exhausted and no fallback, raise controlled AIProviderException
            err_msg = f"Failed to generate interview question after {self.max_retries + 1} attempts with provider '{self.provider_name}'."
            raise AIProviderException(
                message=err_msg,
                provider=self.provider_name,
                details=str(primary_exc),
            ) from primary_exc


# Default singleton instance using application settings
ai_interviewer_service = AIInterviewerService()
