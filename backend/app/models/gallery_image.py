from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, LargeBinary, DateTime
from app.database import Base


class DisplayGalleryImage(Base):
    __tablename__ = "display_gallery_images"

    id = Column(Integer, primary_key=True, index=True)
    section = Column(String(32), nullable=False, default="hero", index=True)  # "hero" | "mou"
    title = Column(String(160), nullable=True)
    alt_text = Column(String(300), nullable=False)
    display_order = Column(Integer, nullable=False, default=0, index=True)
    is_active = Column(Boolean, nullable=False, default=True, index=True)

    # Either an external image URL or binary data stored directly in Postgres (Vercel serverless friendly)
    image_url = Column(String(1000), nullable=True)
    image_data = Column(LargeBinary, nullable=True)
    content_type = Column(String(100), nullable=True)
    file_size = Column(Integer, nullable=True)

    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
