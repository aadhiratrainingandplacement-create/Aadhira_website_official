from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_admin
from app.models.admin import Admin
from app.schemas.ranking import CandidateRankingListResponse, RankingFilterParams
from app.services.ranking_service import RankingService

router = APIRouter(prefix="/api/admin/rankings", tags=["Admin Rankings"])


@router.get("", response_model=CandidateRankingListResponse)
def get_candidate_rankings(
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
    domain: Optional[str] = Query(None, description="Filter by domain or skill area"),
    application_status: Optional[str] = Query(None, description="Filter by application status"),
    availability_status: Optional[str] = Query(None, description="Filter by candidate availability"),
    interview_status: Optional[str] = Query(None, description="Filter by interview progression status"),
    evaluation_status: Optional[str] = Query(None, description="Filter by evaluation status"),
    min_score: Optional[int] = Query(None, ge=0, le=100, description="Minimum score threshold"),
    max_score: Optional[int] = Query(None, ge=0, le=100, description="Maximum score threshold"),
    search: Optional[str] = Query(None, description="Search by candidate name, email, or reference ID"),
    project_id: Optional[int] = Query(None, description="Filter by project/opportunity ID"),
    only_evaluated: Optional[bool] = Query(False, description="Restrict exclusively to fully evaluated candidates"),
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """
    Returns deterministic candidate rankings based on authoritative Phase 5 evaluation scores.
    
    Security: Admin only.
    Ordering: overall_score DESC, completed_at ASC, id ASC.
    """
    filters = RankingFilterParams(
        page=page,
        page_size=page_size,
        domain=domain,
        application_status=application_status,
        availability_status=availability_status,
        interview_status=interview_status,
        evaluation_status=evaluation_status,
        min_score=min_score,
        max_score=max_score,
        search=search,
        project_id=project_id,
        only_evaluated=only_evaluated,
    )
    return RankingService.get_rankings(db=db, filters=filters)
