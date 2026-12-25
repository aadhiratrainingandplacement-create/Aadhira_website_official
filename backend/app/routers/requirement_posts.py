from typing import List
from fastapi import APIRouter, Depends, status, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.admin import Admin
from app.dependencies.auth import get_current_admin
from app.schemas.requirement_post import (
    RequirementPostCreate,
    RequirementPostResponse,
    RequirementPostCreateResponse,
    PublicRequirementVerifyResponse,
    PublicRequirementSubmitRequest,
    PublicRequirementSubmitResponse,
    RequirementPostBreakdown,
)
from app.services.requirement_post_service import (
    create_requirement_post_and_broadcast,
    list_requirement_posts,
    close_requirement_post,
    get_requirement_post_breakdown,
    verify_requirement_token,
    submit_candidate_requirement_response,
)

router = APIRouter(tags=["Requirement Posts (Req Post)"])


# =====================================================================
# ADMIN ENDPOINTS: Manage Requirement Posts (Protected)
# =====================================================================

@router.post("/api/admin/requirement-posts", response_model=RequirementPostCreateResponse, status_code=status.HTTP_201_CREATED)
def create_requirement_post_endpoint(
    payload: RequirementPostCreate,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return create_requirement_post_and_broadcast(
        db=db,
        payload=payload,
        admin_email=current_admin.email,
    )


@router.get("/api/admin/requirement-posts", response_model=List[RequirementPostResponse])
def list_requirement_posts_endpoint(
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return list_requirement_posts(db=db)


@router.patch("/api/admin/requirement-posts/{post_id}/close", response_model=RequirementPostResponse)
def close_requirement_post_endpoint(
    post_id: int,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return close_requirement_post(db=db, post_id=post_id)


@router.get("/api/admin/requirement-posts/{post_id}/breakdown", response_model=RequirementPostBreakdown)
def get_requirement_post_breakdown_endpoint(
    post_id: int,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return get_requirement_post_breakdown(db=db, post_id=post_id)


# =====================================================================
# PUBLIC CANDIDATE ENDPOINTS: Verify Token & Submit 3-Part Response
# =====================================================================

@router.get("/api/public/requirement/verify", response_model=PublicRequirementVerifyResponse)
def verify_requirement_token_endpoint(
    token: str = Query(..., min_length=10),
    db: Session = Depends(get_db),
):
    return verify_requirement_token(db=db, token=token)


@router.post("/api/public/requirement/respond", response_model=PublicRequirementSubmitResponse)
def respond_requirement_endpoint(
    payload: PublicRequirementSubmitRequest,
    db: Session = Depends(get_db),
):
    return submit_candidate_requirement_response(
        db=db,
        token=payload.token,
        availability=payload.availability,
        location=payload.location,
        college=payload.college,
    )
