import json
import logging
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_admin
from app.models.admin import Admin
from app.models.contact_inquiry import ContactInquiry
from app.schemas.contact_inquiry import (
    ContactInquiryCreate,
    ContactInquiryUpdate,
    ContactInquiryResponse,
    ContactInquiryListResponse,
)

logger = logging.getLogger("aadhira.inquiries")

router = APIRouter(tags=["Contact Inquiries"])

SUBCATEGORY_REQUIRED_TYPES = {
    "Student Course Enrollment",
    "Become a Trainer",
}


def _serialize_inquiry(row: ContactInquiry) -> ContactInquiryResponse:
    parsed_subs: list[str] = []
    if row.sub_categories:
        try:
            loaded = json.loads(row.sub_categories)
            if isinstance(loaded, list):
                parsed_subs = [str(item) for item in loaded]
        except Exception:
            parsed_subs = []
    return ContactInquiryResponse(
        id=row.id,
        name=row.name,
        email=row.email,
        phone=row.phone,
        inquiry_type=row.inquiry_type,
        sub_categories=parsed_subs,
        message=row.message,
        status=row.status,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


@router.post(
    "/api/inquiries",
    response_model=ContactInquiryResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_contact_inquiry(
    payload: ContactInquiryCreate,
    db: Session = Depends(get_db),
):
    inquiry_type = payload.inquiry_type.strip()
    cleaned_subs = [s.strip() for s in payload.sub_categories if s and s.strip()]

    if inquiry_type in SUBCATEGORY_REQUIRED_TYPES and len(cleaned_subs) == 0:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please select at least one course or domain.",
        )

    record = ContactInquiry(
        name=payload.name.strip(),
        email=str(payload.email).strip().lower(),
        phone=payload.phone.strip(),
        inquiry_type=inquiry_type,
        sub_categories=json.dumps(cleaned_subs) if cleaned_subs else None,
        message=payload.message.strip(),
        status="New",
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    logger.info("New contact inquiry #%d (%s) from %s", record.id, record.inquiry_type, record.email)
    return _serialize_inquiry(record)


@router.get(
    "/api/admin/inquiries",
    response_model=ContactInquiryListResponse,
)
def list_contact_inquiries(
    inquiry_type: Optional[str] = Query(default=None),
    sub_category: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    query = db.query(ContactInquiry)

    if inquiry_type and inquiry_type != "all":
        query = query.filter(ContactInquiry.inquiry_type == inquiry_type)

    if sub_category and sub_category != "all":
        # Match exact quoted item inside JSON-encoded list
        query = query.filter(ContactInquiry.sub_categories.ilike(f'%"{sub_category.strip()}"%'))

    if status_filter and status_filter != "all":
        query = query.filter(ContactInquiry.status == status_filter)

    if search and search.strip():
        like = f"%{search.strip()}%"
        query = query.filter(
            or_(
                ContactInquiry.name.ilike(like),
                ContactInquiry.email.ilike(like),
                ContactInquiry.phone.ilike(like),
                ContactInquiry.message.ilike(like),
                ContactInquiry.sub_categories.ilike(like),
            )
        )

    rows = query.order_by(ContactInquiry.created_at.desc()).all()
    new_count = (
        db.query(ContactInquiry)
        .filter(ContactInquiry.status == "New")
        .count()
    )
    return ContactInquiryListResponse(
        items=[_serialize_inquiry(r) for r in rows],
        total=len(rows),
        new_count=new_count,
    )


@router.patch(
    "/api/admin/inquiries/{inquiry_id}",
    response_model=ContactInquiryResponse,
)
def update_contact_inquiry_status(
    inquiry_id: int,
    payload: ContactInquiryUpdate,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    record = db.query(ContactInquiry).filter(ContactInquiry.id == inquiry_id).first()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Inquiry not found.",
        )

    record.status = payload.status
    record.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(record)
    return _serialize_inquiry(record)


@router.delete(
    "/api/admin/inquiries/{inquiry_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_contact_inquiry(
    inquiry_id: int,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    record = db.query(ContactInquiry).filter(ContactInquiry.id == inquiry_id).first()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Inquiry not found.",
        )
    db.delete(record)
    db.commit()
    return None
