from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List, Optional


class Settings(BaseSettings):
    # Database
    database_url: str = "postgresql+psycopg://postgres:@127.0.0.1:5432/aadhira"

    # Security & JWT
    jwt_secret_key: str = "default_secret_key_change_in_production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    # Server & CORS
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    port: int = 8000
    host: str = "0.0.0.0"
    frontend_base_url: str = "http://localhost:5173"
    timezone_name: str = "Asia/Kolkata"

    # Email Service Settings
    email_backend: str = "smtp"
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from_email: str = "noreply@aadhira.org"
    smtp_use_tls: bool = True

    # AI Interviewer Provider Settings
    ai_provider: str = "gemini"  # gemini | lmstudio | llamacpp | mock
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash"
    lmstudio_base_url: str = "http://localhost:1234/v1"
    lmstudio_model: str = ""
    llamacpp_base_url: str = "http://localhost:8080/v1"
    llamacpp_model: str = ""
    prompt_version: str = "v1"

    # Groq Provider Settings
    groq_api_key: str = ""
    groq_model: str = "llama-3.3-70b-versatile"
    groq_base_url: str = "https://api.groq.com/openai/v1"

    # Fallback Provider Settings
    ai_fallback_provider: Optional[str] = None  # None | gemini | lmstudio | llamacpp | groq | mock
    evaluator_fallback_provider: Optional[str] = None

    # llama.cpp Subprocess Lifecycle Settings
    llamacpp_auto_start: bool = False
    llamacpp_binary_path: str = ""   # full path to llama-server.exe
    llamacpp_model_path: str = ""    # full path to the .gguf file

    # Phase 5: Speech-to-Text (STT) Settings
    stt_provider: str = "mock"  # mock | whisper
    stt_model: str = "base"
    whisper_device: str = "cpu"

    # Phase 5: AI Evaluator Settings
    evaluator_provider: str = "mock"  # mock | gemini | lmstudio | llamacpp
    evaluator_model: str = ""

    # Phase 5: Audio Storage Settings
    max_interview_audio_mb: int = 25
    audio_upload_dir: str = "uploads/interview_audio"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def max_interview_audio_bytes(self) -> int:
        return self.max_interview_audio_mb * 1024 * 1024


settings = Settings()



