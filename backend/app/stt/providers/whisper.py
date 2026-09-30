import os
import tempfile
import logging
import threading
from typing import Optional, Tuple
import anyio.to_thread
from app.stt.base import (
    SpeechToTextProvider,
    STTResult,
    STTUnavailableError,
    STTValidationError,
)

logger = logging.getLogger(__name__)


class WhisperSTTProvider(SpeechToTextProvider):
    """
    Local Whisper / faster-whisper Speech-To-Text provider.
    Safely isolates model loading and handles missing optional ML dependencies.
    """
    provider_name: str = "whisper"

    def __init__(self, model_size: str = "base", device: str = "cpu"):
        self.model_name = f"whisper-{model_size}"
        self.model_size = model_size
        self.device = device
        self._model = None
        self._model_lock = threading.Lock()

    def _get_model(self):
        if self._model is not None:
            return self._model

        with self._model_lock:
            if self._model is not None:
                return self._model
            try:
                from faster_whisper import WhisperModel
                self._model = WhisperModel(self.model_size, device=self.device, compute_type="int8")
                return self._model
            except ImportError:
                pass

            try:
                import whisper
                self._model = whisper.load_model(self.model_size, device=self.device)
                return self._model
            except ImportError as exc:
                raise STTUnavailableError(
                    "Whisper or faster-whisper is not installed in current environment. Use STT_PROVIDER=mock or install faster-whisper.",
                    provider=self.provider_name,
                    details=str(exc)
                ) from exc

    def _run_inference(
        self,
        model,
        file_path: str,
        language: Optional[str] = None,
    ) -> Tuple[str, str, Optional[int]]:
        """Synchronous CPU/GPU-bound Whisper inference executed in worker thread."""
        # Check if faster_whisper or openai-whisper
        if hasattr(model, "transcribe") and not hasattr(model, "encoder"):
            # faster-whisper
            segments, info = model.transcribe(file_path, language=language, beam_size=5)
            transcript_text = " ".join([seg.text.strip() for seg in segments]).strip()
            detected_lang = info.language if info else (language or "en")
            duration = int(info.duration) if info and info.duration else None
            return transcript_text, detected_lang, duration
        else:
            # standard whisper
            result = model.transcribe(file_path, language=language)
            transcript_text = result.get("text", "").strip()
            detected_lang = result.get("language", language or "en")
            return transcript_text, detected_lang, None

    async def transcribe(
        self,
        audio_data: bytes,
        mime_type: str,
        language: Optional[str] = None,
        context_prompt: Optional[str] = None,
    ) -> STTResult:
        if not audio_data or len(audio_data) == 0:
            raise STTValidationError("Cannot transcribe empty audio payload.", provider=self.provider_name)

        # Offload blocking model loading to thread pool
        model = await anyio.to_thread.run_sync(self._get_model)

        # Write audio data to temporary file for Whisper processing
        ext = ".webm"
        if "wav" in mime_type:
            ext = ".wav"
        elif "mp4" in mime_type or "m4a" in mime_type:
            ext = ".m4a"
        elif "mp3" in mime_type or "mpeg" in mime_type:
            ext = ".mp3"

        with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as tmp:
            tmp.write(audio_data)
            tmp_path = tmp.name

        try:
            # Offload blocking Whisper inference to thread pool
            transcript_text, detected_lang, duration = await anyio.to_thread.run_sync(
                self._run_inference, model, tmp_path, language
            )

            if not transcript_text:
                raise STTUnavailableError("Whisper generated an empty transcript.", provider=self.provider_name)

            return STTResult(
                transcript=transcript_text,
                language=detected_lang,
                provider=self.provider_name,
                model=self.model_name,
                confidence=0.92,
                duration_seconds=duration,
            )

        except (STTUnavailableError, STTValidationError):
            raise
        except Exception as exc:
            logger.error(f"Whisper transcription failed: {exc}")
            raise STTUnavailableError(
                f"Whisper transcription failed: {exc}",
                provider=self.provider_name,
                details=str(exc)
            ) from exc
        finally:
            if os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except Exception:
                    pass
