from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.admin import Admin
from app.models.invitation import CandidateInvitation
from app.schemas.invitation import (
    InvitationCreate,
    InvitationPreviewRequest,
    InvitationPreviewResponse,
    CandidateInvitationResponse,
    InvitationListResponse,
    PublicAvailabilityVerifyResponse,
    PublicAvailabilitySubmitRequest,
    PublicAvailabilitySubmitResponse,
)
from app.services.invitation_service import (
    preview_candidate_invitation,
    create_and_send_invitation,
    resend_invitation,
    list_invitations,
    map_invitation_to_response,
    verify_availability_token,
    submit_candidate_availability,
)
from app.dependencies.auth import get_current_admin

router = APIRouter(tags=["Invitations & Availability"])


# =====================================================================
# ADMIN ENDPOINTS: Invitations & Opportunity Selection (Protected)
# =====================================================================
@router.post("/api/admin/invitations/preview", response_model=InvitationPreviewResponse)
def preview_invitation_endpoint(
    preview_in: InvitationPreviewRequest,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return preview_candidate_invitation(
        db=db,
        application_id=preview_in.application_id,
        project_id=preview_in.project_id,
        project_data=preview_in.project_data,
    )


@router.post("/api/admin/invitations", response_model=CandidateInvitationResponse, status_code=status.HTTP_201_CREATED)
def create_invitation_endpoint(
    invite_in: InvitationCreate,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return create_and_send_invitation(
        db=db,
        application_id=invite_in.application_id,
        project_id=invite_in.project_id,
        project_data=invite_in.project_data,
        expires_in_days=invite_in.expires_in_days or 7,
    )


@router.get("/api/admin/invitations", response_model=InvitationListResponse)
def list_invitations_endpoint(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    availability_status: Optional[str] = Query(None),
    invitation_status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return list_invitations(
        db=db,
        page=page,
        page_size=page_size,
        availability_status=availability_status,
        invitation_status=invitation_status,
        search=search,
    )


@router.get("/api/admin/invitations/{invitation_id}", response_model=CandidateInvitationResponse)
def get_invitation_detail_endpoint(
    invitation_id: int,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    inv = db.query(CandidateInvitation).filter(CandidateInvitation.id == invitation_id).first()
    if not inv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Invitation #{invitation_id} not found."
        )
    return map_invitation_to_response(inv)


@router.post("/api/admin/invitations/{invitation_id}/resend", response_model=CandidateInvitationResponse)
def resend_invitation_endpoint(
    invitation_id: int,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return resend_invitation(db=db, invitation_id=invitation_id)


# =====================================================================
# PUBLIC CANDIDATE ENDPOINTS: Verify Token & Submit Availability
# =====================================================================
@router.get("/api/public/availability/verify", response_model=PublicAvailabilityVerifyResponse)
def verify_candidate_availability_token(
    token: str = Query(..., min_length=10),
    db: Session = Depends(get_db),
):
    return verify_availability_token(db=db, token=token)


@router.post("/api/public/availability/respond", response_model=PublicAvailabilitySubmitResponse)
def respond_candidate_availability(
    response_in: PublicAvailabilitySubmitRequest,
    db: Session = Depends(get_db),
):
    return submit_candidate_availability(
        db=db,
        token=response_in.token,
        action=response_in.action,
        notes=response_in.notes,
    )
