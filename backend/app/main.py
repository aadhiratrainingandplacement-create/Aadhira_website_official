import logging
from logging.handlers import RotatingFileHandler
from pathlib import Path
import sys
from contextlib import asynccontextmanager

# ---------------------------------------------------------
# Application Logging Configuration (Console + Rotating File Log)
# Configured before application imports to capture early startup logs.
# ---------------------------------------------------------
LOG_DIR = Path(__file__).resolve().parent.parent / "logs"
LOG_DIR.mkdir(parents=True, exist_ok=True)
LOG_FILE_PATH = LOG_DIR / "app.log"

LOG_FORMAT = "%(asctime)s [%(levelname)s] %(name)s: %(message)s"
log_formatter = logging.Formatter(LOG_FORMAT)

root_logger = logging.getLogger()
root_logger.setLevel(logging.INFO)

# File handler: rotating at 5MB, keeping 3 backups
file_handler = RotatingFileHandler(
    LOG_FILE_PATH,
    maxBytes=5_000_000,
    backupCount=3,
    encoding="utf-8",
)
file_handler.setLevel(logging.INFO)
file_handler.setFormatter(log_formatter)
if not any(isinstance(h, RotatingFileHandler) for h in root_logger.handlers):
    root_logger.addHandler(file_handler)

# Console handler: preserve existing console/terminal output
if not any(isinstance(h, logging.StreamHandler) and not isinstance(h, RotatingFileHandler) for h in root_logger.handlers):
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(logging.INFO)
    console_handler.setFormatter(log_formatter)
    root_logger.addHandler(console_handler)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import engine, Base
from app.ai.llamacpp_process_manager import start_llamacpp_server, stop_llamacpp_server
from app.routers import (
    auth_router,
    applications_router,
    dashboard_router,
    projects_router,
    invitations_router,
    interviews_router,
    rankings_router,
    allocations_router,
)

logger = logging.getLogger("aadhira.startup")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure database schema is ready
    Base.metadata.create_all(bind=engine)

    # Startup Provider Configuration Checks & Loud Warnings
    if settings.ai_provider == "mock":
        logger.warning(
            "⚠️  Running with MOCK AI provider — interview questions are NOT real AI-generated. "
            "Set AI_PROVIDER (e.g. 'gemini', 'lmstudio', 'llamacpp') and relevant credentials in .env to enable live interviews."
        )

    if settings.stt_provider == "mock":
        logger.warning(
            "⚠️  Running with MOCK STT provider — candidate voice recordings are NOT transcribed with real speech-to-text. "
            "Set STT_PROVIDER='whisper' in .env to enable local Whisper transcription."
        )

    if settings.evaluator_provider == "mock":
        logger.warning(
            "⚠️  Running with MOCK evaluator provider — interview evaluations and rubric scores are NOT evaluated by AI. "
            "Set EVALUATOR_PROVIDER (e.g. 'gemini', 'lmstudio', 'llamacpp') in .env to enable live evaluation."
        )

    if not settings.smtp_host or not settings.smtp_host.strip():
        logger.warning(
            "⚠️  SMTP not configured — emails are being logged to console in dev mode, NOT delivered to candidates. "
            "Set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASSWORD in .env to send real emails."
        )

    # Auto-start llama.cpp fallback server subprocess if configured & enabled
    auto_start_result = await start_llamacpp_server()
    if auto_start_result is True:
        logger.info("llama.cpp auto-start status: ENABLED and running successfully.")
    elif auto_start_result is False:
        logger.info("llama.cpp auto-start status: ENABLED but failed to start or become ready.")
    else:
        logger.info("llama.cpp auto-start status: DISABLED.")

    yield

    # Shutdown: Cleanly terminate llama.cpp subprocess
    await stop_llamacpp_server()


app = FastAPI(
    title="Aadhira Foundations API",
    description="Backend API for Aadhira Foundations application intake, candidate selection, and trainer management.",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list or ["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API Routers
app.include_router(auth_router)
app.include_router(applications_router)
app.include_router(dashboard_router)
app.include_router(projects_router)
app.include_router(invitations_router)
app.include_router(interviews_router)
app.include_router(rankings_router)
app.include_router(allocations_router)



@app.get("/health", tags=["Health"])
@app.get("/api/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "service": "Aadhira Foundations API",
        "version": "1.0.0"
    }

