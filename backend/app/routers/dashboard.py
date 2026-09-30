from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, or_

from app.database import get_db
from app.models.admin import Admin
from app.models.application import Application
from app.models.invitation import CandidateInvitation
from app.models.interview import Interview
from app.models.allocation import ProjectAllocation
from app.schemas.dashboard import DashboardStatsResponse
from app.services.application_service import map_application_to_list_item
from app.dependencies.auth import get_current_admin

router = APIRouter(prefix="/api/admin/dashboard", tags=["Dashboard"])


@router.get("", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    # 1. Application status counts
    total = db.query(func.count(Application.id)).scalar() or 0
    new_count = db.query(func.count(Application.id)).filter(Application.status == "NEW").scalar() or 0
    under_review = db.query(func.count(Application.id)).filter(Application.status == "UNDER_REVIEW").scalar() or 0
    shortlisted = db.query(func.count(Application.id)).filter(Application.status == "SHORTLISTED").scalar() or 0
    rejected = db.query(func.count(Application.id)).filter(Application.status == "REJECTED").scalar() or 0
    accepted = db.query(func.count(Application.id)).filter(Application.status == "ACCEPTED").scalar() or 0

    # 2. Interview status counts
    interview_invited = (
        db.query(func.count(CandidateInvitation.id))
        .filter(CandidateInvitation.interview_status.in_(["INVITED", "ATTENDED", "EVALUATED"]))
        .scalar()
        or 0
    )
    interview_attended = (
        db.query(func.count(Interview.id))
        .outerjoin(CandidateInvitation, Interview.invitation_id == CandidateInvitation.id)
        .filter(
            or_(
                Interview.interview_status.in_(
                    ["STARTED", "IN_PROGRESS", "TOPIC_EXPLANATION", "COMPLETED", "ATTENDED", "EVALUATED"]
                ),
                CandidateInvitation.interview_status.in_(["ATTENDED", "EVALUATED"]),
            )
        )
        .scalar()
        or 0
    )
    inv_attended_count = (
        db.query(func.count(CandidateInvitation.id))
        .filter(CandidateInvitation.interview_status.in_(["ATTENDED", "EVALUATED"]))
        .scalar()
        or 0
    )
    interview_attended = max(interview_attended, inv_attended_count)

    interview_evaluated = (
        db.query(func.count(Interview.id))
        .filter(
            Interview.interview_status.in_(["EVALUATED", "COMPLETED"]),
            Interview.total_score.isnot(None),
        )
        .scalar()
        or 0
    )

    # 3. Availability counts
    available_cnt = (
        db.query(func.count(CandidateInvitation.id))
        .filter(CandidateInvitation.availability_status == "AVAILABLE")
        .scalar()
        or 0
    )
    not_available_cnt = (
        db.query(func.count(CandidateInvitation.id))
        .filter(CandidateInvitation.availability_status == "NOT_AVAILABLE")
        .scalar()
        or 0
    )
    no_response_cnt = (
        db.query(func.count(CandidateInvitation.id))
        .filter(CandidateInvitation.availability_status.in_(["NO_RESPONSE", "PENDING"]))
        .scalar()
        or 0
    )

    # 4. Ranked count (candidates with evaluated interview score)
    ranked_cnt = (
        db.query(func.count(Interview.id))
        .filter(
            Interview.interview_status.in_(["EVALUATED", "COMPLETED"]),
            Interview.total_score.isnot(None),
        )
        .scalar()
        or 0
    )

    # 5. Work / Project allocation counts
    selected_cnt = (
        db.query(func.count(ProjectAllocation.id))
        .filter(ProjectAllocation.work_status == "SELECTED")
        .scalar()
        or 0
    )
    working_cnt = (
        db.query(func.count(ProjectAllocation.id))
        .filter(ProjectAllocation.work_status == "WORKING")
        .scalar()
        or 0
    )
    completed_cnt = (
        db.query(func.count(ProjectAllocation.id))
        .filter(ProjectAllocation.work_status == "COMPLETED")
        .scalar()
        or 0
    )
    rejected_work_cnt = (
        db.query(func.count(ProjectAllocation.id))
        .filter(ProjectAllocation.work_status == "REJECTED")
        .scalar()
        or 0
    )

    # 6. Profile type distributions
    profile_group = (
        db.query(Application.profile_type, func.count(Application.id))
        .group_by(Application.profile_type)
        .all()
    )
    profile_counts = {p_type: count for p_type, count in profile_group}

    # 7. Recent submissions feed
    recent_db = db.query(Application).order_by(desc(Application.created_at)).limit(6).all()
    recent_items = [map_application_to_list_item(app) for app in recent_db]

    return DashboardStatsResponse(
        total_applications=total,
        new_applications=new_count,
        under_review_applications=under_review,
        shortlisted_applications=shortlisted,
        rejected_applications=rejected,
        accepted_applications=accepted,
        interview_invited=interview_invited,
        interview_attended=interview_attended,
        interview_evaluated=interview_evaluated,
        available_count=available_cnt,
        not_available_count=not_available_cnt,
        no_response_count=no_response_cnt,
        ranked_count=ranked_cnt,
        selected_count=selected_cnt,
        working_count=working_cnt,
        completed_count=completed_cnt,
        rejected_work_count=rejected_work_cnt,
        profile_counts=profile_counts,
        recent_applications=recent_items,
    )
