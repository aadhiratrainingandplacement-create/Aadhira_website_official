from abc import ABC, abstractmethod
from typing import Optional
from pydantic import BaseModel, Field, field_validator


class STTException(Exception):
    """Base exception for Speech-to-Text operations."""
    def __init__(self, message: str, provider: str = "unknown", details: Optional[str] = None):
        super().__init__(message)
        self.message = message
        self.provider = provider
        self.details = details


class STTConfigError(STTException):
    """Raised when STT configuration is invalid or missing."""
    pass


class STTUnavailableError(STTException):
    """Raised when STT service / model is unavailable or fails to execute."""
    pass


class STTValidationError(STTException):
    """Raised when audio payload fails validation (e.g. empty, oversized, unsupported format)."""
    pass


class STTResult(BaseModel):
    """Validated output from Speech-to-Text provider."""
    transcript: str = Field(..., min_length=1, description="Transcribed text of candidate speech")
    language: str = Field(default="en", description="Detected or configured spoken language code")
    provider: str = Field(default="mock", description="STT provider identifier")
    model: str = Field(default="mock-stt-v1", description="STT model identifier")
    confidence: Optional[float] = Field(default=None, ge=0.0, le=1.0, description="Transcription confidence score")
    duration_seconds: Optional[int] = Field(default=None, ge=0, description="Estimated or parsed duration in seconds")

    @field_validator("transcript")
    @classmethod
    def clean_transcript(cls, v: str) -> str:
        clean = v.strip()
        if not clean:
            raise ValueError("Transcript cannot be empty.")
        return clean


class SpeechToTextProvider(ABC):
    """Abstract Base Class for interchangeable Speech-To-Text providers."""
    provider_name: str = "base"
    model_name: str = "base-model"

    @abstractmethod
    async def transcribe(
        self,
        audio_data: bytes,
        mime_type: str,
        language: Optional[str] = None,
        context_prompt: Optional[str] = None,
    ) -> STTResult:
        """
        Transcribes raw audio bytes to a validated STTResult.
        """
        pass
