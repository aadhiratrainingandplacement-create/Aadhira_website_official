import os
import uuid
import logging
from abc import ABC, abstractmethod
from typing import Optional, Tuple
from app.config import settings

logger = logging.getLogger(__name__)


class AudioStorageException(Exception):
    """Base exception for audio storage operations."""
    pass


class AudioStorage(ABC):
    """Abstract interface for audio storage providers (Local, S3, Cloudinary, etc.)."""

    @abstractmethod
    def save_audio(self, filename: str, audio_bytes: bytes, mime_type: str) -> str:
        """
        Saves raw audio bytes and returns a secure storage key.
        """
        pass

    @abstractmethod
    def get_audio(self, storage_key: str) -> Optional[Tuple[bytes, str]]:
        """
        Retrieves audio bytes and MIME type by storage key.
        """
        pass

    @abstractmethod
    def delete_audio(self, storage_key: str) -> bool:
        """
        Deletes audio by storage key.
        """
        pass

    @abstractmethod
    def get_local_path(self, storage_key: str) -> Optional[str]:
        """
        Returns absolute local filesystem path if available, or None.
        """
        pass


class LocalAudioStorage(AudioStorage):
    """
    Local filesystem storage provider for interview audio files.
    Safely isolates files from public directories and prevents directory traversal.
    """

    def __init__(self, base_dir: Optional[str] = None):
        self.base_dir = os.path.abspath(base_dir or settings.audio_upload_dir)
        os.makedirs(self.base_dir, exist_ok=True)

    def _safe_path(self, storage_key: str) -> str:
        # Sanitize storage_key to avoid path traversal
        clean_key = os.path.basename(storage_key.strip())
        if not clean_key:
            raise AudioStorageException("Invalid or empty audio storage key.")
        return os.path.join(self.base_dir, clean_key)

    def save_audio(self, filename: str, audio_bytes: bytes, mime_type: str) -> str:
        if not audio_bytes:
            raise AudioStorageException("Cannot save empty audio payload.")

        # Determine extension from filename or mime_type
        ext = ".webm"
        if "." in filename:
            ext = os.path.splitext(filename)[1].lower()
            if not ext.startswith("."):
                ext = f".{ext}"
        elif "wav" in mime_type:
            ext = ".wav"
        elif "mp4" in mime_type or "m4a" in mime_type:
            ext = ".m4a"
        elif "ogg" in mime_type:
            ext = ".ogg"
        elif "mpeg" in mime_type or "mp3" in mime_type:
            ext = ".mp3"

        storage_key = f"{uuid.uuid4().hex}{ext}"
        file_path = self._safe_path(storage_key)

        try:
            with open(file_path, "wb") as f:
                f.write(audio_bytes)
            logger.info(f"Saved audio file ({len(audio_bytes)} bytes) as storage key: {storage_key}")
            return storage_key
        except Exception as exc:
            logger.error(f"Failed to save audio file to disk: {exc}")
            raise AudioStorageException(f"Failed to persist audio file: {exc}") from exc

    def get_audio(self, storage_key: str) -> Optional[Tuple[bytes, str]]:
        file_path = self._safe_path(storage_key)
        if not os.path.exists(file_path):
            return None

        # Guess mime type from extension
        ext = os.path.splitext(file_path)[1].lower()
        mime_map = {
            ".webm": "audio/webm",
            ".wav": "audio/wav",
            ".mp3": "audio/mpeg",
            ".m4a": "audio/mp4",
            ".ogg": "audio/ogg",
        }
        mime_type = mime_map.get(ext, "audio/webm")

        try:
            with open(file_path, "rb") as f:
                data = f.read()
            return data, mime_type
        except Exception as exc:
            logger.error(f"Failed to read audio file {storage_key}: {exc}")
            raise AudioStorageException(f"Failed to read audio file: {exc}") from exc

    def delete_audio(self, storage_key: str) -> bool:
        file_path = self._safe_path(storage_key)
        if os.path.exists(file_path):
            try:
                os.remove(file_path)
                return True
            except Exception as exc:
                logger.error(f"Failed to delete audio file {storage_key}: {exc}")
                return False
        return False

    def get_local_path(self, storage_key: str) -> Optional[str]:
        file_path = self._safe_path(storage_key)
        return file_path if os.path.exists(file_path) else None


# Default singleton instance
audio_storage: AudioStorage = LocalAudioStorage()
