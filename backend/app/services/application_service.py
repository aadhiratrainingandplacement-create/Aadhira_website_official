import re
import secrets
from typing import Optional, Tuple, List
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc, func

from app.models.application import Application
from app.schemas.application import ApplicationListItem, ApplicationDetail, ApplicationListResponse


# Max 1MB in bytes
MAX_RESUME_SIZE = 1 * 1024 * 1024

# Allowed file extensions and MIME headers
ALLOWED_EXTENSIONS = {".pdf", ".doc", ".docx"}


def validate_resume_file(filename: str, content: bytes) -> Tuple[str, str]:
    """
    Validates resume file size, extension, and magic numbers.
    Returns sanitized (filename, mime_type).
    Raises HTTPException on invalid input.
    """
    if len(content) > MAX_RESUME_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Resume file size exceeds maximum limit of 1MB (file size: {len(content) / (1024*1024):.2f}MB)"
        )

    # Sanitize filename
    clean_filename = re.sub(r"[^\w\.-]", "_", filename).strip()
    ext = "." + clean_filename.split(".")[-1].lower() if "." in clean_filename else ""

    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid file extension '{ext}'. Only .pdf, .doc, and .docx files are permitted."
        )

    # Magic byte validation
    if ext == ".pdf":
        if not content.startswith(b"%PDF-"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File content does not match a valid PDF document."
            )
        mime_type = "application/pdf"
    elif ext == ".doc":
        # Standard OLE Compound Document Header
        if not content.startswith(b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File content does not match a valid Word (.doc) document."
            )
        mime_type = "application/msword"
    elif ext == ".docx":
        # ZIP file header for OpenXML (.docx)
        if not content.startswith(b"PK\x03\x04"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File content does not match a valid Word (.docx) document."
            )
        mime_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file format."
        )

    return clean_filename, mime_type


def generate_reference_id(db: Session, profile_type: str) -> str:
    """
    Generates reference ID following format: ADH-{TYPE}-2026-XXXXXX
    """
    prefix_map = {
        "student": "STU",
        "trainer": "TRN",
        "faculty": "FAC",
        "institution": "INS",
        "professional": "PRO",
        "freelancer": "FLC",
        "available_for_job": "JOB",
    }
    type_code = prefix_map.get(profile_type.lower(), "APP")
    year = "2026"

    for _ in range(10):
        random_suffix = secrets.token_hex(3).upper()  # 6 hex chars
        ref_id = f"ADH-{type_code}-{year}-{random_suffix}"
        exists = db.query(Application.id).filter(Application.reference_id == ref_id).first()
        if not exists:
            return ref_id

    # Fallback with timestamp hex
    import time
    ts_hex = hex(int(time.time()))[-6:].upper()
    return f"ADH-{type_code}-{year}-{ts_hex}"


def map_application_to_list_item(app: Application) -> ApplicationListItem:
    interview_status = "NOT_INVITED"
    availability_status = "PENDING"
    if getattr(app, "invitations", None) and len(app.invitations) > 0:
        latest_inv = sorted(app.invitations, key=lambda x: x.created_at, reverse=True)[0]
        availability_status = latest_inv.availability_status or "PENDING"

    return ApplicationListItem(
        id=app.id,
        reference_id=app.reference_id,
        profile_type=app.profile_type,
        interest_category=getattr(app, "interest_category", None),
        interested_area=app.interested_area,
        name=app.name,
        email=app.email,
        phone=app.phone,
        city=app.city,
        state=app.state,
        status=app.status,
        has_resume=bool(app.resume_content),
        resume_filename=app.resume_filename,
        resume_size=app.resume_size,
        availability_status=availability_status,
        created_at=app.created_at,
        updated_at=app.updated_at,
    )


def map_application_to_detail(app: Application) -> ApplicationDetail:
    availability_status = "PENDING"
    if getattr(app, "invitations", None) and len(app.invitations) > 0:
        latest_inv = sorted(app.invitations, key=lambda x: x.created_at, reverse=True)[0]
        availability_status = latest_inv.availability_status or "PENDING"

    return ApplicationDetail(
        id=app.id,
        reference_id=app.reference_id,
        profile_type=app.profile_type,
        interest_category=getattr(app, "interest_category", None),
        interested_area=app.interested_area,
        name=app.name,
        email=app.email,
        phone=app.phone,
        address_line1=app.address_line1,
        address_line2=app.address_line2,
        city=app.city,
        state=app.state,
        pincode=app.pincode,
        country=app.country,
        college=app.college,
        department=app.department,
        year_of_study=app.year_of_study,
        current_role=app.current_role,
        experience=app.experience,
        expertise=app.expertise,
        institution_name=app.institution_name,
        contact_person=app.contact_person,
        training_requirement=app.training_requirement,
        number_of_students=app.number_of_students,
        additional_information=app.additional_information,
        has_resume=bool(app.resume_content),
        resume_filename=app.resume_filename,
        resume_content_type=app.resume_content_type,
        resume_size=app.resume_size,
        status=app.status,
        admin_notes=app.admin_notes,
        availability_status=availability_status,
        created_at=app.created_at,
        updated_at=app.updated_at,
    )


def list_applications(
    db: Session,
    page: int = 1,
    page_size: int = 20,
    profile_type: Optional[str] = None,
    status_filter: Optional[str] = None,
    role: Optional[str] = None,
    category: Optional[str] = None,
    search: Optional[str] = None,
) -> ApplicationListResponse:
    query = db.query(Application)

    if profile_type:
        query = query.filter(Application.profile_type.ilike(profile_type))

    if status_filter:
        query = query.filter(Application.status == status_filter)

    if role and role.strip():
        role_term = f"%{role.strip()}%"
        query = query.filter(
            or_(
                Application.current_role.ilike(role_term),
                Application.expertise.ilike(role_term),
            )
        )

    if category and category.strip():
        cat_term = f"%{category.strip()}%"
        query = query.filter(
            or_(
                Application.interest_category.ilike(cat_term),
                Application.interested_area.ilike(cat_term),
            )
        )

    if search and search.strip():
        search_term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Application.name.ilike(search_term),
                Application.email.ilike(search_term),
                Application.phone.ilike(search_term),
                Application.reference_id.ilike(search_term),
                Application.interest_category.ilike(search_term),
                Application.interested_area.ilike(search_term),
                Application.current_role.ilike(search_term),
                Application.expertise.ilike(search_term),
                Application.city.ilike(search_term),
                Application.state.ilike(search_term),
            )
        )

    total = query.count()
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1

    items_db = query.order_by(desc(Application.created_at)).offset((page - 1) * page_size).limit(page_size).all()
    items = [map_application_to_list_item(app) for app in items_db]

    return ApplicationListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
