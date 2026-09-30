import logging
from typing import Optional, Set
from app.config import settings
from app.stt.base import (
    SpeechToTextProvider,
    STTResult,
    STTException,
    STTConfigError,
    STTUnavailableError,
    STTValidationError,
)
from app.stt.providers.mock import MockSTTProvider
from app.stt.providers.whisper import WhisperSTTProvider

logger = logging.getLogger(__name__)

SUPPORTED_MIME_TYPES: Set[str] = {
    "audio/webm",
    "audio/webm;codecs=opus",
    "audio/ogg",
    "audio/ogg;codecs=opus",
    "audio/wav",
    "audio/x-wav",
    "audio/mp3",
    "audio/mpeg",
    "audio/mp4",
    "audio/m4a",
    "audio/x-m4a",
    "video/webm",  # Some Web MediaRecorder outputs use video/webm container for audio
    "application/octet-stream",
}


def create_stt_provider(provider_name: Optional[str] = None) -> SpeechToTextProvider:
    """Factory to instantiate the configured Speech-to-Text provider."""
    name = (provider_name or settings.stt_provider or "mock").lower().strip()

    if name == "whisper":
        return WhisperSTTProvider(
            model_size=settings.stt_model or "base",
            device=settings.whisper_device or "cpu",
        )
    elif name == "mock":
        return MockSTTProvider()
    else:
        logger.warning(f"Unknown STT provider '{name}'. Falling back to MockSTTProvider.")
        return MockSTTProvider()


class SpeechToTextService:
    """
    Speech-To-Text service with input validation, provider selection, and retry handling.
    """

    def __init__(self, provider: Optional[SpeechToTextProvider] = None, max_retries: int = 2):
        self.provider = provider or create_stt_provider()
        self.max_retries = max_retries

    @property
    def provider_name(self) -> str:
        return getattr(self.provider, "provider_name", "mock")

    @property
    def model_name(self) -> str:
        return getattr(self.provider, "model_name", "mock-stt-v1")

    def validate_audio_payload(self, audio_bytes: bytes, mime_type: str) -> None:
        """Validates payload length, file size limits, and allowed audio formats."""
        if not audio_bytes or len(audio_bytes) == 0:
            raise STTValidationError("Empty audio file submitted.", provider=self.provider_name)

        max_bytes = settings.max_interview_audio_bytes
        if len(audio_bytes) > max_bytes:
            raise STTValidationError(
                f"Audio file size ({len(audio_bytes)} bytes) exceeds limit of {settings.max_interview_audio_mb} MB.",
                provider=self.provider_name
            )

        clean_mime = mime_type.lower().split(";")[0].strip()
        matched = any(clean_mime in m for m in SUPPORTED_MIME_TYPES)
        if not matched:
            logger.warning(f"Unusual audio MIME type '{mime_type}'. Allowing processing.")

    async def transcribe(
        self,
        audio_bytes: bytes,
        mime_type: str,
        language: Optional[str] = None,
        context_prompt: Optional[str] = None,
    ) -> STTResult:
        """
        Executes transcription with validation and retry policy.
        """
        self.validate_audio_payload(audio_bytes, mime_type)

        last_exception: Optional[Exception] = None

        for attempt in range(1, self.max_retries + 2):
            try:
                logger.info(f"Transcribing audio with provider '{self.provider_name}' (attempt {attempt})")
                result = await self.provider.transcribe(
                    audio_data=audio_bytes,
                    mime_type=mime_type,
                    language=language,
                    context_prompt=context_prompt,
                )

                if not result.transcript or not result.transcript.strip():
                    raise STTUnavailableError("STT generated an empty transcript.", provider=self.provider_name)

                return result

            except STTValidationError as exc:
                # Do not retry validation errors
                raise exc
            except (STTUnavailableError, Exception) as exc:
                last_exception = exc
                logger.warning(f"STT attempt {attempt} failed on provider '{self.provider_name}': {exc}")
                if attempt > self.max_retries:
                    break

        err_msg = f"Failed to transcribe audio after {self.max_retries + 1} attempts with provider '{self.provider_name}'."
        raise STTException(
            message=err_msg,
            provider=self.provider_name,
            details=str(last_exception) if last_exception else None
        ) from last_exception


# Default singleton instance
stt_service = SpeechToTextService()
