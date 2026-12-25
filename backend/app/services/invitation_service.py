import secrets
from datetime import datetime, timezone, timedelta
from typing import Optional, Tuple, List, Dict, Any
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc

from app.config import settings
from app.models.application import Application
from app.models.project import Project
from app.models.invitation import CandidateInvitation
from app.schemas.project import ProjectCreate
from app.schemas.invitation import (
    CandidateInvitationResponse,
    InvitationListResponse,
    PublicAvailabilityVerifyResponse,
    PublicAvailabilitySubmitResponse,
    InvitationPreviewResponse,
)
from app.services.email_service import format_invitation_email, send_invitation_email


def generate_secure_token() -> str:
    """Generates a cryptographically random, URL-safe token (43+ chars)."""
    return secrets.token_urlsafe(32)


def get_invitation_urls(availability_token: str) -> Tuple[str, str]:
    """Builds standard, secure absolute URLs for YES RSVP and NO RSVP."""
    base_url = settings.frontend_base_url.rstrip("/")
    yes_url = f"{base_url}/availability/respond?t={availability_token}&a=YES"
    no_url = f"{base_url}/availability/respond?t={availability_token}&a=NO"
    return yes_url, no_url


def format_project_work_time(start_time: str, end_time: Optional[str] = None) -> str:
    """Formats start and optional end time cleanly."""
    if end_time and end_time.strip():
        return f"{start_time.strip()} - {end_time.strip()}"
    return start_time.strip()


def preview_candidate_invitation(
    db: Session,
    application_id: int,
    project_id: Optional[int] = None,
    project_data: Optional[ProjectCreate] = None,
) -> InvitationPreviewResponse:
    """Generates preview payload for the admin before sending."""
    app = db.query(Application).filter(Application.id == application_id).first()
    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Candidate Application #{application_id} not found."
        )

    if project_id:
        proj = db.query(Project).filter(Project.id == project_id).first()
        if not proj:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Project #{project_id} not found."
            )
        p_name = proj.name
        p_inst = proj.institution
        p_role = proj.role
        p_category = proj.category
        p_domain = proj.domain
        p_date = proj.work_date
        p_to_date = proj.to_date
        p_duration_days = proj.duration_days
        p_time = proj.work_time
        p_mode = proj.mode
        p_loc = proj.location
        p_venue = proj.venue
        p_notes = proj.admin_notes
        p_reqs = proj.requirements
    elif project_data:
        p_name = project_data.name.strip()
        p_inst = project_data.institution.strip()
        p_role = project_data.role.strip() if project_data.role else None
        p_category = project_data.category.strip() if project_data.category else None
        p_domain = project_data.domain.strip()
        p_date = project_data.work_date.strip()
        p_to_date = project_data.to_date.strip() if project_data.to_date else None
        p_duration_days = project_data.duration_days
        p_time = format_project_work_time(project_data.start_time, project_data.end_time)
        p_mode = project_data.mode.strip().upper()
        p_loc = project_data.location.strip()
        p_venue = project_data.venue.strip() if project_data.venue else None
        p_notes = project_data.admin_notes.strip() if project_data.admin_notes else None
        p_reqs = project_data.requirements.strip() if project_data.requirements else None
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Either project_id or project_data must be provided for preview."
        )

    # Temporary sample token for preview display
    sample_avail_token = "PREVIEW_AVAILABILITY_TOKEN"
    yes_url, no_url = get_invitation_urls(sample_avail_token)

    subject, text_body, _ = format_invitation_email(
        candidate_name=app.name,
        project_name=p_name,
        institution=p_inst,
        role=p_role,
        category=p_category,
        domain=p_domain,
        work_date=p_date,
        to_date=p_to_date,
        duration_days=p_duration_days,
        work_time=p_time,
        mode=p_mode,
        location=p_loc,
        venue=p_venue,
        admin_notes=p_notes,
        requirements=p_reqs,
        yes_url=yes_url,
        no_url=no_url,
    )

    return InvitationPreviewResponse(
        candidate_id=app.id,
        candidate_name=app.name,
        candidate_email=app.email,
        subject=subject,
        email_body=text_body,
        project_summary={
            "name": p_name,
            "institution": p_inst,
            "role": p_role,
            "category": p_category,
            "domain": p_domain,
            "work_date": p_date,
            "to_date": p_to_date,
            "duration_days": p_duration_days,
            "work_time": p_time,
            "mode": p_mode,
            "location": p_loc,
            "venue": p_venue,
            "admin_notes": p_notes,
            "requirements": p_reqs,
        },
    )


def create_and_send_invitation(
    db: Session,
    application_id: int,
    project_id: Optional[int] = None,
    project_data: Optional[ProjectCreate] = None,
    expires_in_days: int = 7,
) -> CandidateInvitationResponse:
    """
    Creates a project requirement (if needed) and dispatches an invitation to candidate.
    Enforces duplicate active invitation protection.
    """
    app = db.query(Application).filter(Application.id == application_id).first()
    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Candidate Application #{application_id} not found."
        )

    # Resolve or create Project
    if project_id:
        project = db.query(Project).filter(Project.id == project_id).first()
        if not project:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Project #{project_id} not found."
            )
    elif project_data:
        work_time_formatted = format_project_work_time(project_data.start_time, project_data.end_time)
        project = Project(
            name=project_data.name.strip(),
            institution=project_data.institution.strip(),
            role=project_data.role.strip() if project_data.role else None,
            category=project_data.category.strip() if project_data.category else None,
            domain=project_data.domain.strip(),
            work_date=project_data.work_date.strip(),
            to_date=project_data.to_date.strip() if project_data.to_date else None,
            duration_days=project_data.duration_days,
            work_time=work_time_formatted,
            start_time=project_data.start_time.strip(),
            end_time=project_data.end_time.strip() if project_data.end_time else None,
            mode=project_data.mode.strip().upper(),
            location=project_data.location.strip(),
            venue=project_data.venue.strip() if project_data.venue else None,
            trainers_required=project_data.trainers_required or 1,
            requirements=project_data.requirements.strip() if project_data.requirements else None,
            admin_notes=project_data.admin_notes.strip() if project_data.admin_notes else None,
            status="ACTIVE",
        )
        db.add(project)
        db.commit()
        db.refresh(project)
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Either project_id or project_data must be specified."
        )

    # Duplicate invitation check: check if candidate already has an active invitation for this project
    existing_active = (
        db.query(CandidateInvitation)
        .filter(
            CandidateInvitation.application_id == app.id,
            CandidateInvitation.project_id == project.id,
            CandidateInvitation.availability_status.in_(["PENDING", "AVAILABLE"]),
        )
        .first()
    )
    if existing_active:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"An active invitation for '{project.name}' is already pending/confirmed for {app.name} (Status: {existing_active.availability_status}).",
        )

    # Generate secure token
    availability_token = generate_secure_token()
    expires_at = datetime.now(timezone.utc) + timedelta(days=expires_in_days)

    new_invitation = CandidateInvitation(
        application_id=app.id,
        project_id=project.id,
        availability_token=availability_token,
        availability_status="PENDING",
        invitation_status="SENT",
        token_expires_at=expires_at,
        invitation_sent_at=datetime.now(timezone.utc),
    )
    db.add(new_invitation)
    db.commit()
    db.refresh(new_invitation)

    # Build absolute URLs
    yes_url, no_url = get_invitation_urls(availability_token)

    # Send Email
    email_success, email_msg = send_invitation_email(
        to_email=app.email,
        candidate_name=app.name,
        project_name=project.name,
        institution=project.institution,
        role=project.role,
        category=project.category,
        domain=project.domain,
        work_date=project.work_date,
        to_date=project.to_date,
        duration_days=project.duration_days,
        work_time=project.work_time,
        mode=project.mode,
        location=project.location,
        venue=project.venue,
        admin_notes=project.admin_notes,
        requirements=project.requirements,
        yes_url=yes_url,
        no_url=no_url,
    )

    return map_invitation_to_response(
        invitation=new_invitation,
        email_sent=email_success,
        email_msg=email_msg,
    )


def resend_invitation(db: Session, invitation_id: int) -> CandidateInvitationResponse:
    """Resends the invitation email with new/existing valid tokens."""
    inv = db.query(CandidateInvitation).filter(CandidateInvitation.id == invitation_id).first()
    if not inv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Invitation #{invitation_id} not found."
        )

    app = inv.application
    proj = inv.project

    # Refresh expiration
    inv.token_expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    inv.invitation_sent_at = datetime.now(timezone.utc)
    inv.invitation_status = "SENT"
    db.commit()
    db.refresh(inv)

    yes_url, no_url = get_invitation_urls(inv.availability_token)

    email_success, email_msg = send_invitation_email(
        to_email=app.email,
        candidate_name=app.name,
        project_name=proj.name,
        institution=proj.institution,
        role=proj.role,
        category=proj.category,
        domain=proj.domain,
        work_date=proj.work_date,
        to_date=proj.to_date,
        duration_days=proj.duration_days,
        work_time=proj.work_time,
        mode=proj.mode,
        location=proj.location,
        venue=proj.venue,
        admin_notes=proj.admin_notes,
        requirements=proj.requirements,
        yes_url=yes_url,
        no_url=no_url,
    )

    return map_invitation_to_response(inv, email_sent=email_success, email_msg=email_msg)


def map_invitation_to_response(
    invitation: CandidateInvitation,
    email_sent: bool = True,
    email_msg: Optional[str] = None,
) -> CandidateInvitationResponse:
    """Maps a CandidateInvitation model instance to API response with URLs."""
    app = invitation.application
    proj = invitation.project
    yes_url, no_url = get_invitation_urls(invitation.availability_token)

    return CandidateInvitationResponse(
        id=invitation.id,
        application_id=invitation.application_id,
        project_id=invitation.project_id,
        candidate_name=app.name if app else "Unknown Candidate",
        candidate_email=app.email if app else "unknown@domain.com",
        candidate_phone=app.phone if app else "",
        candidate_city=app.city if app else None,
        project_name=proj.name if proj else "Unknown Project",
        institution=proj.institution if proj else "",
        role=proj.role if proj else None,
        category=proj.category if proj else None,
        domain=proj.domain if proj else "",
        work_date=proj.work_date if proj else "",
        to_date=proj.to_date if proj else None,
        duration_days=proj.duration_days if proj else None,
        work_time=proj.work_time if proj else "",
        mode=proj.mode if proj else "OFFLINE",
        location=proj.location if proj else "",
        venue=proj.venue if proj else None,
        availability_status=invitation.availability_status,
        invitation_status=invitation.invitation_status,
        invitation_sent_at=invitation.invitation_sent_at,
        availability_responded_at=invitation.availability_responded_at,
        availability_notes=invitation.availability_notes,
        token_expires_at=invitation.token_expires_at,
        availability_yes_url=yes_url,
        availability_no_url=no_url,
        email_sent_successfully=email_sent,
        email_delivery_message=email_msg,
    )


def list_invitations(
    db: Session,
    page: int = 1,
    page_size: int = 20,
    availability_status: Optional[str] = None,
    invitation_status: Optional[str] = None,
    search: Optional[str] = None,
) -> InvitationListResponse:
    """Lists candidate invitations with filters, joins, and pagination."""
    query = db.query(CandidateInvitation).join(CandidateInvitation.application).join(CandidateInvitation.project)

    if availability_status and availability_status.upper() != "ALL":
        query = query.filter(CandidateInvitation.availability_status == availability_status.upper())

    if invitation_status and invitation_status.upper() != "ALL":
        query = query.filter(CandidateInvitation.invitation_status == invitation_status.upper())

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Application.name.ilike(term),
                Application.email.ilike(term),
                Application.phone.ilike(term),
                Project.name.ilike(term),
                Project.institution.ilike(term),
                Project.domain.ilike(term),
            )
        )

    total = query.count()
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1

    items_db = query.order_by(desc(CandidateInvitation.invitation_sent_at)).offset((page - 1) * page_size).limit(page_size).all()
    items = [map_invitation_to_response(inv) for inv in items_db]

    return InvitationListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


# =====================================================================
# PUBLIC CANDIDATE AVAILABILITY METHODS
# =====================================================================
def _is_expired(expires_at: Optional[datetime]) -> bool:
    """Helper to safely check if a datetime has expired, handling naive or aware datetimes."""
    if not expires_at:
        return False
    now = datetime.now(timezone.utc)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    return expires_at < now


def verify_availability_token(db: Session, token: str) -> PublicAvailabilityVerifyResponse:
    """
    Publicly verifies availability token and returns only minimal required information for confirmation.
    Never exposes internal application data or candidate resumes.
    """
    inv = db.query(CandidateInvitation).filter(CandidateInvitation.availability_token == token.strip()).first()
    if not inv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid or unrecognized availability verification link."
        )

    is_expired = _is_expired(inv.token_expires_at)
    already_responded = inv.availability_status in ["AVAILABLE", "NOT_AVAILABLE"]

    proj = inv.project
    app = inv.application

    if is_expired:
        msg = "This invitation link has expired. Please contact Aadhira coordinators if you still wish to participate."
    elif already_responded:
        msg = f"You have already recorded your availability response as: {inv.availability_status}."
    else:
        msg = "Please confirm your availability for this training project."

    return PublicAvailabilityVerifyResponse(
        valid=True,
        is_expired=is_expired,
        already_responded=already_responded,
        current_status=inv.availability_status,
        candidate_name=app.name if app else "Candidate",
        project_name=proj.name if proj else "Trainer Engagement",
        institution=proj.institution if proj else "Educational Institution",
        role=proj.role if proj else None,
        category=proj.category if proj else None,
        domain=proj.domain if proj else "Technical Domain",
        work_date=proj.work_date if proj else "TBD",
        to_date=proj.to_date if proj else None,
        duration_days=proj.duration_days if proj else None,
        work_time=proj.work_time if proj else "TBD",
        mode=proj.mode if proj else "OFFLINE",
        location=proj.location if proj else "Location TBD",
        venue=proj.venue if proj else None,
        requirements=proj.requirements if proj else None,
        message=msg,
    )


def submit_candidate_availability(
    db: Session,
    token: str,
    action: str,
    notes: Optional[str] = None,
) -> PublicAvailabilitySubmitResponse:
    """
    Processes candidate YES / NO click.
    YES -> availability_status = AVAILABLE
    NO  -> availability_status = NOT_AVAILABLE
    Sets invitation_status = RESPONDED
    """
    inv = db.query(CandidateInvitation).filter(CandidateInvitation.availability_token == token.strip()).first()
    if not inv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid or unrecognized availability token."
        )

    now = datetime.now(timezone.utc)
    if _is_expired(inv.token_expires_at):
        # Mark as NO_RESPONSE / EXPIRED
        if inv.availability_status == "PENDING":
            inv.availability_status = "NO_RESPONSE"
            inv.invitation_status = "EXPIRED"
            db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This availability confirmation link has expired."
        )

    clean_action = action.strip().upper()
    if clean_action == "YES":
        new_status = "AVAILABLE"
        user_msg = "Thank you! Your availability has been confirmed."
    elif clean_action == "NO":
        new_status = "NOT_AVAILABLE"
        user_msg = "Thank you! We have noted that you are not available for this project schedule."
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Action must be either YES or NO."
        )

    inv.availability_status = new_status
    inv.invitation_status = "RESPONDED"
    inv.availability_responded_at = now
    if notes:
        inv.availability_notes = notes.strip()

    db.commit()
    db.refresh(inv)

    proj = inv.project
    app = inv.application

    return PublicAvailabilitySubmitResponse(
        success=True,
        availability_status=new_status,
        message=user_msg,
        candidate_name=app.name if app else "Candidate",
        project_name=proj.name if proj else "Training Project",
        work_date=proj.work_date if proj else "",
        work_time=proj.work_time if proj else "",
    )
