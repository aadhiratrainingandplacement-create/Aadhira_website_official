from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class PublicGalleryImageItem(BaseModel):
    id: int
    section: str = "hero"
    title: Optional[str] = None
    alt_text: str
    display_order: int
    src: str


class AdminGalleryImageItem(BaseModel):
    id: int
    section: str = "hero"
    title: Optional[str] = None
    alt_text: str
    display_order: int
    is_active: bool
    source_type: str  # "upload" | "url"
    src: str
    content_type: Optional[str] = None
    file_size: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class GalleryImageUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=160)
    alt_text: Optional[str] = Field(None, min_length=1, max_length=300)
    is_active: Optional[bool] = None
    display_order: Optional[int] = Field(None, ge=0)


class GalleryReorderRequest(BaseModel):
    ordered_ids: List[int] = Field(..., min_length=1)
