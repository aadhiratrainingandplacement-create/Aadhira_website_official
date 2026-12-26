import logging
from logging.handlers import RotatingFileHandler
import os
from pathlib import Path
import sys
from contextlib import asynccontextmanager

# ---------------------------------------------------------
# Application Logging Configuration (Console + Rotating File Log)
# Configured before application imports to capture early startup logs.
# Skip file logging on Vercel's read-only serverless filesystem.
# ---------------------------------------------------------
LOG_FORMAT = "%(asctime)s [%(levelname)s] %(name)s: %(message)s"
log_formatter = logging.Formatter(LOG_FORMAT)

root_logger = logging.getLogger()
root_logger.setLevel(logging.INFO)

if not os.getenv("VERCEL"):
    try:
        LOG_DIR = Path(__file__).resolve().parent.parent / "logs"
        LOG_DIR.mkdir(parents=True, exist_ok=True)
        LOG_FILE_PATH = LOG_DIR / "app.log"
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
    except OSError:
        pass

# Console handler: preserve existing console/terminal output
if not any(isinstance(h, logging.StreamHandler) and not isinstance(h, RotatingFileHandler) for h in root_logger.handlers):
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(logging.INFO)
    console_handler.setFormatter(log_formatter)
    root_logger.addHandler(console_handler)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import engine, Base, SessionLocal
from app.routers import (
    auth_router,
    applications_router,
    dashboard_router,
    projects_router,
    invitations_router,
    requirement_posts_router,
    gallery_router,
    inquiries_router,
)
from app.routers.gallery import (
    ensure_gallery_section_column,
    seed_default_gallery_images,
    seed_default_mou_images,
    seed_default_about_images,
)

logger = logging.getLogger("aadhira.startup")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure database schema is ready
    Base.metadata.create_all(bind=engine)
    ensure_gallery_section_column(engine)

    # Seed default gallery images once when each section is empty
    db = SessionLocal()
    try:
        seeded_hero = seed_default_gallery_images(db, prepend_missing=False)
        if seeded_hero:
            logger.info("Seeded %d default hero gallery images.", seeded_hero)
        seeded_mou = seed_default_mou_images(db)
        if seeded_mou:
            logger.info("Seeded %d default MoU Sign Ups gallery images.", seeded_mou)
        seeded_about = seed_default_about_images(db)
        if seeded_about:
            logger.info("Seeded %d default Collaborations & Training gallery images.", seeded_about)
    except Exception as exc:
        logger.warning("Could not seed default gallery images: %s", exc)
    finally:
        db.close()

    if not settings.smtp_host or not settings.smtp_host.strip():
        logger.warning(
            "⚠️  SMTP not configured — emails are being logged to console in dev mode, NOT delivered to candidates. "
            "Set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASSWORD in .env to send real emails."
        )

    yield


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
    allow_origin_regex=r"^https://[a-z0-9-]+\.trycloudflare\.com$",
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
app.include_router(requirement_posts_router)
app.include_router(gallery_router)
app.include_router(inquiries_router)



@app.get("/health", tags=["Health"])
@app.get("/api/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "service": "Aadhira Foundations API",
        "version": "1.0.0"
    }

