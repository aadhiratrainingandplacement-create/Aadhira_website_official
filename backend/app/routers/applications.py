import json
import logging
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Form, UploadFile, File, Query, Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.admin import Admin
from app.models.application import Application
from app.schemas.application import (
    ApplicationListResponse,
    ApplicationDetail,
    ApplicationUpdate,
    PublicApplicationResponse,
)
from app.services.application_service import (
    validate_resume_file,
    generate_reference_id,
    list_applications,
    map_application_to_detail,
)
from app.services.email_service import send_application_received_email
from app.dependencies.auth import get_current_admin

logger = logging.getLogger("aadhira.applications")

router = APIRouter(tags=["Applications"])


# =====================================================================
# PUBLIC ENDPOINT: Submit Application
# =====================================================================
@router.post("/api/applications", response_model=PublicApplicationResponse, status_code=status.HTTP_201_CREATED)
async def submit_application(
    profile_type: str = Form(...),
    interest_category: Optional[str] = Form(None),
    interested_subtopics: Optional[str] = Form(None),
    interested_area: Optional[str] = Form(None),
    name: str = Form(...),
    email: str = Form(...),
    phone: str = Form(...),
    address_line1: Optional[str] = Form(None),
    address_line2: Optional[str] = Form(None),
    city: Optional[str] = Form(None),
    state: Optional[str] = Form(None),
    pincode: Optional[str] = Form(None),
    country: Optional[str] = Form("India"),
    college: Optional[str] = Form(None),
    department: Optional[str] = Form(None),
    year_of_study: Optional[str] = Form(None),
    current_role: Optional[str] = Form(None),
    experience: Optional[str] = Form(None),
    expertise: Optional[str] = Form(None),
    institution_name: Optional[str] = Form(None),
    contact_person: Optional[str] = Form(None),
    training_requirement: Optional[str] = Form(None),
    number_of_students: Optional[str] = Form(None),
    additional_information: Optional[str] = Form(None),
    resume: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    # Normalize profile type
    raw_type = profile_type.lower().strip()
    profile_map = {
        "trainer": "trainer",
        "faculty": "faculty",
        "working professional": "professional",
        "professional": "professional",
        "freelancer": "freelancer",
        "available for job": "available_for_job",
        "available_for_job": "available_for_job",
    }
    clean_profile = profile_map.get(raw_type)
    if not clean_profile:
        if raw_type in ["student", "institution", "institution representative"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Registration for '{profile_type}' is no longer accepted. Please apply as Trainer, Faculty, Working Professional, Freelancer, or Available for Job."
            )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid profile type '{profile_type}'. Must be Trainer, Faculty, Working Professional, Freelancer, or Available for Job."
        )

    # Subtopics parsing & validation
    subtopics: list[str] = []
    if interested_subtopics and interested_subtopics.strip():
        try:
            parsed = json.loads(interested_subtopics)
            if isinstance(parsed, list):
                subtopics = [str(s).strip() for s in parsed if str(s).strip()]
            elif isinstance(parsed, str) and parsed.strip():
                subtopics = [s.strip() for s in parsed.split(",") if s.strip()]
        except Exception:
            subtopics = [s.strip() for s in interested_subtopics.split(",") if s.strip()]
    elif interested_area and interested_area.strip():
        subtopics = [s.strip() for s in interested_area.split(",") if s.strip()]

    if not subtopics:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one area of interest subtopic must be provided."
        )

    clean_interested_area = ", ".join(subtopics)
    clean_category = interest_category.strip() if interest_category else None

    if not name.strip() or not email.strip() or not phone.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Name, email, and phone number are required."
        )

    # Address & Location validation
    clean_addr1 = address_line1.strip() if address_line1 else None
    clean_addr2 = address_line2.strip() if address_line2 else None
    clean_city = city.strip() if city else None
    clean_state = state.strip() if state else None
    clean_pincode = pincode.strip() if pincode else None
    clean_country = country.strip() if country else "India"

    if not clean_addr1 or not clean_city or not clean_state or not clean_pincode:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Address Line 1, City, State, and Pincode are required location fields."
        )

    if clean_country.lower() == "india":
        normalized_pin = clean_pincode.replace(" ", "")
        import re
        if not re.match(r"^[1-9][0-9]{5}$", normalized_pin):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Please enter a valid 6-digit Indian PIN code."
            )
        clean_pincode = normalized_pin

    if not resume or not resume.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Resume / Profile document is required."
        )

    raw_bytes = await resume.read()
    if len(raw_bytes) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded resume file is empty."
        )

    clean_filename, mime_type = validate_resume_file(resume.filename, raw_bytes)
    resume_filename = clean_filename
    resume_content = raw_bytes
    resume_content_type = mime_type
    resume_size = len(raw_bytes)

    reference_id = generate_reference_id(db, clean_profile)

    new_app = Application(
        reference_id=reference_id,
        profile_type=clean_profile,
        interest_category=clean_category,
        interested_area=clean_interested_area,
        name=name.strip(),
        email=email.strip().lower(),
        phone=phone.strip(),
        address_line1=clean_addr1,
        address_line2=clean_addr2,
        city=clean_city,
        state=clean_state,
        pincode=clean_pincode,
        country=clean_country,
        college=college.strip() if college else None,
        department=department.strip() if department else None,
        year_of_study=year_of_study.strip() if year_of_study else None,
        current_role=current_role.strip() if current_role else None,
        experience=experience.strip() if experience else None,
        expertise=expertise.strip() if expertise else None,
        institution_name=institution_name.strip() if institution_name else None,
        contact_person=contact_person.strip() if contact_person else None,
        training_requirement=training_requirement.strip() if training_requirement else None,
        number_of_students=number_of_students.strip() if number_of_students else None,
        additional_information=additional_information.strip() if additional_information else None,
        resume_filename=resume_filename,
        resume_content=resume_content,
        resume_content_type=resume_content_type,
        resume_size=resume_size,
        status="NEW",
    )

    db.add(new_app)
    db.commit()
    db.refresh(new_app)

    # Automatic acknowledgment email on application submission (Part F)
    try:
        send_application_received_email(
            to_email=new_app.email,
            candidate_name=new_app.name,
            reference_id=new_app.reference_id,
        )
    except Exception as exc:
        logger.warning(f"Could not dispatch automatic application acknowledgment email: {exc}")

    return PublicApplicationResponse(
        success=True,
        reference_id=new_app.reference_id,
        message="Application submitted successfully. Our team will review your application soon."
    )


# =====================================================================
# ADMIN ENDPOINTS: Manage Applications (Protected)
# =====================================================================
@router.get("/api/admin/applications", response_model=ApplicationListResponse)
def get_admin_applications(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    profile_type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    role: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return list_applications(
        db=db,
        page=page,
        page_size=page_size,
        profile_type=profile_type,
        status_filter=status,
        role=role,
        category=category,
        search=search,
    )


@router.get("/api/admin/applications/{application_id}", response_model=ApplicationDetail)
def get_admin_application_detail(
    application_id: int,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    app = db.query(Application).filter(Application.id == application_id).first()
    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Application #{application_id} not found."
        )
    return map_application_to_detail(app)


@router.patch("/api/admin/applications/{application_id}", response_model=ApplicationDetail)
def update_admin_application(
    application_id: int,
    update_data: ApplicationUpdate,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    app = db.query(Application).filter(Application.id == application_id).first()
    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Application #{application_id} not found."
        )

    if update_data.status is not None:
        app.status = update_data.status

    if update_data.admin_notes is not None:
        app.admin_notes = update_data.admin_notes

    db.commit()
    db.refresh(app)

    return map_application_to_detail(app)


@router.get("/api/admin/applications/{application_id}/resume")
def download_admin_application_resume(
    application_id: int,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    app = db.query(Application).filter(Application.id == application_id).first()
    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Application #{application_id} not found."
        )

    if not app.resume_content or not app.resume_filename:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No resume file is attached to this application."
        )

    return Response(
        content=bytes(app.resume_content),
        media_type=app.resume_content_type or "application/octet-stream",
        headers={
            "Content-Disposition": f'inline; filename="{app.resume_filename}"',
            "Content-Length": str(len(app.resume_content)),
        },
    )
