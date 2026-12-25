from datetime import datetime, timezone
from pathlib import Path
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query, status
from fastapi.responses import Response
from sqlalchemy import inspect, text
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_admin
from app.models.admin import Admin
from app.models.gallery_image import DisplayGalleryImage
from app.schemas.gallery import (
    PublicGalleryImageItem,
    AdminGalleryImageItem,
    GalleryImageUpdate,
    GalleryReorderRequest,
)

router = APIRouter(tags=["Display Gallery"])

DEFAULT_HERO_DIR = Path(__file__).resolve().parent.parent / "assets" / "hero"

DEFAULT_HERO_SLIDES = [
    {
        "filename": "classroom-training.webp",
        "title": "Classroom Technical Training",
        "alt_text": "Classroom practical technical training workshop with students on laptops",
    },
    {
        "filename": "kailash-college-training.webp",
        "title": "Kailash College Training Cohort",
        "alt_text": "Kailash College student cohort with Aadhira training instructors",
    },
    {
        "filename": "mou-signing-ceremony.webp",
        "title": "MoU Signing Ceremony",
        "alt_text": "Institutional partnership MoU signing ceremony with collegiate leadership",
    },
    {
        "filename": "sri-kailash-recruitment-batch.webp",
        "title": "Sri Kailash Recruitment Batch",
        "alt_text": "Campus placement and recruitment drive batch at Sri Kailash College",
    },
    {
        "filename": "institutional-seminar-hall.webp",
        "title": "Placement Orientation Seminar",
        "alt_text": "Student assembly and placement orientation session in college auditorium",
    },
]

DEFAULT_MOU_SLIDES = [
    {
        "filename": "mou-signing-ceremony.webp",
        "title": "Institutional MoU Signing Ceremony",
        "alt_text": "Institutional partnership MoU signing ceremony with collegiate leadership",
    },
]

DEFAULT_ABOUT_SLIDES = [
    {
        "filename": "kailash-college-training.webp",
        "title": "Kailash College Training Cohort",
        "alt_text": "College collaboration training cohort with Aadhira instructors",
    },
    {
        "filename": "classroom-training.webp",
        "title": "Classroom Technical Training",
        "alt_text": "Practical technical training session conducted for students with laptops",
    },
    {
        "filename": "sri-kailash-recruitment-batch.webp",
        "title": "Sri Kailash Recruitment Batch",
        "alt_text": "Campus collaboration and recruitment training batch at Sri Kailash College",
    },
    {
        "filename": "institutional-seminar-hall.webp",
        "title": "Placement Orientation Seminar",
        "alt_text": "Student assembly and placement orientation program in college auditorium",
    },
]

VALID_SECTIONS = {"hero", "mou", "about"}


def ensure_gallery_section_column(engine) -> None:
    """Safely adds the 'section' column to existing display_gallery_images tables."""
    inspector = inspect(engine)
    if "display_gallery_images" not in inspector.get_table_names():
        return
    columns = {col["name"] for col in inspector.get_columns("display_gallery_images")}
    if "section" not in columns:
        with engine.begin() as conn:
            conn.execute(
                text("ALTER TABLE display_gallery_images ADD COLUMN section VARCHAR(32) NOT NULL DEFAULT 'hero'")
            )


def _normalize_section(section: Optional[str]) -> str:
    clean = (section or "hero").strip().lower()
    if clean not in VALID_SECTIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid gallery section. Use 'hero', 'mou', or 'about'.",
        )
    return clean


def _seed_section_defaults(db: Session, section: str, slides: List[dict]) -> int:
    existing_count = (
        db.query(DisplayGalleryImage)
        .filter(DisplayGalleryImage.section == section)
        .count()
    )
    if existing_count > 0:
        return 0

    now = datetime.now(timezone.utc)
    seeded = 0
    for idx, slide in enumerate(slides):
        file_path = DEFAULT_HERO_DIR / slide["filename"]
        if not file_path.exists():
            continue
        data = file_path.read_bytes()
        item = DisplayGalleryImage(
            section=section,
            title=slide["title"],
            alt_text=slide["alt_text"],
            display_order=idx,
            is_active=True,
            image_url=None,
            image_data=data,
            content_type="image/webp",
            file_size=len(data),
            created_at=now,
            updated_at=now,
        )
        db.add(item)
        seeded += 1
    if seeded:
        db.commit()
    return seeded


def seed_default_mou_images(db: Session) -> int:
    """Seeds default MoU Sign Ups photos once when the 'mou' section is empty."""
    return _seed_section_defaults(db, "mou", DEFAULT_MOU_SLIDES)


def seed_default_about_images(db: Session) -> int:
    """Seeds default Collaborations & Training photos once when the 'about' section is empty."""
    return _seed_section_defaults(db, "about", DEFAULT_ABOUT_SLIDES)


def seed_default_gallery_images(db: Session, prepend_missing: bool = False) -> int:
    """
    Seeds the 5 built-in hero slideshow photos into display_gallery_images.
    - When prepend_missing=False (startup): only seeds if the table is completely empty.
    - When prepend_missing=True: inserts any missing default photos at the front
      and shifts existing custom slides right after them.
    """
    existing = (
        db.query(DisplayGalleryImage)
        .filter(DisplayGalleryImage.section == "hero")
        .order_by(DisplayGalleryImage.display_order.asc(), DisplayGalleryImage.id.asc())
        .all()
    )
    if not prepend_missing and len(existing) > 0:
        return 0

    existing_alts = {item.alt_text.strip().lower() for item in existing}
    to_insert = [s for s in DEFAULT_HERO_SLIDES if s["alt_text"].strip().lower() not in existing_alts]
    if not to_insert:
        return 0

    now = datetime.now(timezone.utc)
    inserted_items: List[DisplayGalleryImage] = []
    for slide in to_insert:
        file_path = DEFAULT_HERO_DIR / slide["filename"]
        if not file_path.exists():
            continue
        data = file_path.read_bytes()
        item = DisplayGalleryImage(
            section="hero",
            title=slide["title"],
            alt_text=slide["alt_text"],
            display_order=0,
            is_active=True,
            image_url=None,
            image_data=data,
            content_type="image/webp",
            file_size=len(data),
            created_at=now,
            updated_at=now,
        )
        db.add(item)
        inserted_items.append(item)

    if not inserted_items:
        return 0

    # Assign sequential order: newly seeded defaults first, existing custom slides after
    order_idx = 0
    for item in inserted_items:
        item.display_order = order_idx
        order_idx += 1
    for item in existing:
        item.display_order = order_idx
        item.updated_at = now
        order_idx += 1

    db.commit()
    return len(inserted_items)

ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB hard limit (client compresses to ~100-250 KB)


def _build_src(item: DisplayGalleryImage) -> str:
    if item.image_url:
        return item.image_url
    ts = int(item.updated_at.timestamp()) if item.updated_at else 0
    return f"/api/public/gallery/{item.id}/image?v={ts}"


def _to_admin_schema(item: DisplayGalleryImage) -> AdminGalleryImageItem:
    return AdminGalleryImageItem(
        id=item.id,
        section=item.section or "hero",
        title=item.title,
        alt_text=item.alt_text,
        display_order=item.display_order,
        is_active=item.is_active,
        source_type="url" if item.image_url else "upload",
        src=_build_src(item),
        content_type=item.content_type,
        file_size=item.file_size,
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


# ==========================================
# PUBLIC ENDPOINTS
# ==========================================


@router.get("/api/public/gallery", response_model=List[PublicGalleryImageItem])
def get_public_gallery(
    section: str = Query("hero", description="Gallery section: 'hero', 'mou', or 'about'"),
    db: Session = Depends(get_db),
):
    clean_section = _normalize_section(section)
    items = (
        db.query(DisplayGalleryImage)
        .filter(
            DisplayGalleryImage.section == clean_section,
            DisplayGalleryImage.is_active.is_(True),
        )
        .order_by(DisplayGalleryImage.display_order.asc(), DisplayGalleryImage.id.asc())
        .all()
    )
    return [
        PublicGalleryImageItem(
            id=item.id,
            section=item.section or "hero",
            title=item.title,
            alt_text=item.alt_text,
            display_order=item.display_order,
            src=_build_src(item),
        )
        for item in items
    ]


@router.get("/api/public/gallery/{image_id}/image")
def get_gallery_image_bytes(image_id: int, db: Session = Depends(get_db)):
    item = (
        db.query(DisplayGalleryImage)
        .filter(DisplayGalleryImage.id == image_id)
        .first()
    )
    if not item or not item.image_data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Gallery image not found.")

    media_type = item.content_type or "image/webp"
    return Response(
        content=item.image_data,
        media_type=media_type,
        headers={
            "Cache-Control": "public, max-age=31536000, immutable",
        },
    )


# ==========================================
# ADMIN ENDPOINTS
# ==========================================


@router.get("/api/admin/gallery", response_model=List[AdminGalleryImageItem])
def list_admin_gallery(
    section: Optional[str] = Query(None, description="Filter by gallery section: 'hero', 'mou', or 'about'"),
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    query = db.query(DisplayGalleryImage)
    if section is not None:
        query = query.filter(DisplayGalleryImage.section == _normalize_section(section))
    items = (
        query
        .order_by(DisplayGalleryImage.display_order.asc(), DisplayGalleryImage.id.asc())
        .all()
    )
    return [_to_admin_schema(item) for item in items]


@router.post("/api/admin/gallery", response_model=AdminGalleryImageItem, status_code=status.HTTP_201_CREATED)
async def create_gallery_image(
    alt_text: str = Form(..., min_length=1, max_length=300),
    title: Optional[str] = Form(None, max_length=160),
    section: str = Form("hero"),
    image_url: Optional[str] = Form(None, max_length=1000),
    is_active: bool = Form(True),
    file: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    clean_section = _normalize_section(section)
    clean_alt = alt_text.strip()
    if not clean_alt:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Alt text is required.")

    clean_title = title.strip() if title and title.strip() else None
    clean_url = image_url.strip() if image_url and image_url.strip() else None

    if not file and not clean_url:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide either an image file upload or an image URL.",
        )

    image_bytes: Optional[bytes] = None
    content_type: Optional[str] = None
    file_size: Optional[int] = None

    if file:
        ct = (file.content_type or "").lower()
        if ct not in ALLOWED_CONTENT_TYPES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unsupported image format. Use JPEG, PNG, WebP, or GIF.",
            )
        image_bytes = await file.read()
        if not image_bytes:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")
        if len(image_bytes) > MAX_IMAGE_BYTES:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail="Image exceeds the 5 MB upload limit.",
            )
        content_type = "image/jpeg" if ct == "image/jpg" else ct
        file_size = len(image_bytes)
        clean_url = None
    elif clean_url:
        if not (clean_url.startswith("https://") or clean_url.startswith("http://")):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Image URL must start with http:// or https://.",
            )

    last_item = (
        db.query(DisplayGalleryImage)
        .filter(DisplayGalleryImage.section == clean_section)
        .order_by(DisplayGalleryImage.display_order.desc(), DisplayGalleryImage.id.desc())
        .first()
    )
    next_order = (last_item.display_order + 1) if last_item else 0

    now = datetime.now(timezone.utc)
    new_item = DisplayGalleryImage(
        section=clean_section,
        title=clean_title,
        alt_text=clean_alt,
        display_order=next_order,
        is_active=is_active,
        image_url=clean_url,
        image_data=image_bytes,
        content_type=content_type,
        file_size=file_size,
        created_at=now,
        updated_at=now,
    )
    db.add(new_item)
    db.commit()
    db.refresh(new_item)

    return _to_admin_schema(new_item)


@router.patch("/api/admin/gallery/{image_id}", response_model=AdminGalleryImageItem)
def update_gallery_image(
    image_id: int,
    payload: GalleryImageUpdate,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    item = db.query(DisplayGalleryImage).filter(DisplayGalleryImage.id == image_id).first()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Gallery image not found.")

    if payload.title is not None:
        item.title = payload.title.strip() or None
    if payload.alt_text is not None:
        clean_alt = payload.alt_text.strip()
        if not clean_alt:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Alt text cannot be empty.")
        item.alt_text = clean_alt
    if payload.is_active is not None:
        item.is_active = payload.is_active
    if payload.display_order is not None:
        item.display_order = payload.display_order

    item.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(item)
    return _to_admin_schema(item)


@router.post("/api/admin/gallery/reorder", response_model=List[AdminGalleryImageItem])
def reorder_gallery_images(
    payload: GalleryReorderRequest,
    section: Optional[str] = Query(None, description="Optional section scope: 'hero', 'mou', or 'about'"),
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    query = db.query(DisplayGalleryImage)
    if section is not None:
        query = query.filter(DisplayGalleryImage.section == _normalize_section(section))
    items = query.all()
    item_map = {item.id: item for item in items}

    # Update order for supplied IDs first
    order_idx = 0
    seen = set()
    now = datetime.now(timezone.utc)
    for img_id in payload.ordered_ids:
        if img_id in item_map and img_id not in seen:
            item_map[img_id].display_order = order_idx
            item_map[img_id].updated_at = now
            seen.add(img_id)
            order_idx += 1

    # Keep any remaining items after in their existing relative order
    remaining = sorted(
        [i for i in items if i.id not in seen],
        key=lambda x: (x.display_order, x.id),
    )
    for item in remaining:
        item.display_order = order_idx
        item.updated_at = now
        order_idx += 1

    db.commit()

    refreshed_query = db.query(DisplayGalleryImage)
    if section is not None:
        refreshed_query = refreshed_query.filter(DisplayGalleryImage.section == _normalize_section(section))
    refreshed = (
        refreshed_query
        .order_by(DisplayGalleryImage.display_order.asc(), DisplayGalleryImage.id.asc())
        .all()
    )
    return [_to_admin_schema(i) for i in refreshed]


@router.delete("/api/admin/gallery/{image_id}", status_code=status.HTTP_200_OK)
def delete_gallery_image(
    image_id: int,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    item = db.query(DisplayGalleryImage).filter(DisplayGalleryImage.id == image_id).first()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Gallery image not found.")

    db.delete(item)
    db.commit()
    return {"success": True, "deleted_id": image_id}
