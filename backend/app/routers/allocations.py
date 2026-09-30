from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.admin import Admin
from app.dependencies.auth import get_current_admin
from app.schemas.allocation import (
    CandidateSelectRequest,
    CandidateRejectRequest,
    CandidateRejectResponse,
    CandidateSelectionEligibilityResponse,
    ProjectCapacitySummary,
    ProjectAllocationResponse,
    ProjectAllocationListResponse,
    WorkStartRequest,
    WorkAttendanceRequest,
    WorkCompleteRequest,
    ProjectWorkersResponse,
)
from app.services.allocation_service import AllocationService

router = APIRouter(prefix="/api/admin", tags=["Admin Project Allocations & Selection"])


@router.post(
    "/projects/{project_id}/candidates/{candidate_id}/select",
    response_model=ProjectAllocationResponse,
    status_code=status.HTTP_201_CREATED,
)
def select_candidate_for_project(
    project_id: int,
    candidate_id: int,
    payload: Optional[CandidateSelectRequest] = None,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """
    Selects an eligible candidate for a project and creates a ProjectAllocation record.
    Enforces atomic transaction, capacity limits, and schedule conflict prevention.
    Dispatches selection confirmation email to candidate.
    """
    admin_notes = payload.admin_notes if payload else None
    return AllocationService.select_and_allocate_candidate(
        db=db,
        project_id=project_id,
        application_id=candidate_id,
        admin_email=current_admin.email,
        admin_notes=admin_notes,
    )


@router.post(
    "/allocations/reject",
    response_model=CandidateRejectResponse,
    summary="Reject a candidate for a project opportunity and notify via email",
)
def reject_candidate_allocation(
    payload: CandidateRejectRequest,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """
    Rejects candidate for a project opportunity, sets allocation status to REJECTED,
    updates application status if no other active project exists, and sends polite notification email.
    """
    if not payload.project_id:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="project_id must be provided."
        )
    app_id = payload.application_id or payload.candidate_id
    if not app_id:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Either application_id or candidate_id must be provided."
        )
    return AllocationService.reject_candidate(
        db=db,
        project_id=payload.project_id,
        application_id=app_id,
        admin_email=current_admin.email,
        reason=payload.reason,
    )


@router.post(
    "/projects/{project_id}/candidates/{candidate_id}/reject",
    response_model=CandidateRejectResponse,
    summary="Reject a candidate for a specific project opportunity",
)
def reject_candidate_for_project(
    project_id: int,
    candidate_id: int,
    payload: Optional[CandidateRejectRequest] = None,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """
    Alternative RESTful path for rejecting a candidate for a project.
    """
    reason = payload.reason if payload else None
    return AllocationService.reject_candidate(
        db=db,
        project_id=project_id,
        application_id=candidate_id,
        admin_email=current_admin.email,
        reason=reason,
    )


@router.get(
    "/projects/{project_id}/candidates/{candidate_id}/eligibility",
    response_model=CandidateSelectionEligibilityResponse,
)
def check_candidate_eligibility(
    project_id: int,
    candidate_id: int,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """
    Pre-checks candidate selection eligibility for the confirmation modal.
    Read-only with zero database side-effects.
    """
    return AllocationService.check_eligibility(
        db=db,
        project_id=project_id,
        application_id=candidate_id,
    )


@router.get(
    "/projects/{project_id}/capacity",
    response_model=ProjectCapacitySummary,
)
def get_project_capacity_summary(
    project_id: int,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """
    Returns live project trainer capacity, allocated count, and available slot metrics.
    """
    return AllocationService.get_project_capacity(
        db=db,
        project_id=project_id,
    )


@router.get(
    "/projects/{project_id}/workers",
    response_model=ProjectWorkersResponse,
)
def get_project_workers(
    project_id: int,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """
    Returns live list of workers/allocated trainers for a project along with capacity and attendance metrics.
    """
    return AllocationService.get_project_workers(
        db=db,
        project_id=project_id,
    )


@router.get(
    "/allocations",
    response_model=ProjectAllocationListResponse,
)
def list_allocations(
    project_id: Optional[int] = Query(None),
    work_status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """
    Lists project allocations with status filtering and search.
    """
    return AllocationService.get_allocations(
        db=db,
        project_id=project_id,
        work_status=work_status,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/allocations/{allocation_id}",
    response_model=ProjectAllocationResponse,
)
def get_allocation_detail(
    allocation_id: int,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """
    Retrieves detailed information for a specific project allocation.
    """
    return AllocationService.get_allocation_detail(
        db=db,
        allocation_id=allocation_id,
    )


@router.post(
    "/allocations/{allocation_id}/start",
    response_model=ProjectAllocationResponse,
)
def start_work(
    allocation_id: int,
    payload: Optional[WorkStartRequest] = None,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """
    Secure admin-controlled endpoint to start candidate work execution.
    Transitions SELECTED -> WORKING, records attendance as PRESENT and logs server UTC started_at.
    """
    admin_notes = payload.admin_notes if payload else None
    return AllocationService.start_work(
        db=db,
        allocation_id=allocation_id,
        admin_email=current_admin.email,
        admin_notes=admin_notes,
    )


@router.post(
    "/allocations/{allocation_id}/attendance",
    response_model=ProjectAllocationResponse,
)
def record_attendance(
    allocation_id: int,
    payload: WorkAttendanceRequest,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """
    Secure admin-controlled endpoint to record attendance status (PENDING, PRESENT, ABSENT).
    """
    return AllocationService.record_attendance(
        db=db,
        allocation_id=allocation_id,
        attendance_status=payload.attendance_status,
        admin_email=current_admin.email,
        admin_notes=payload.admin_notes,
    )


@router.post(
    "/allocations/{allocation_id}/complete",
    response_model=ProjectAllocationResponse,
)
def complete_work(
    allocation_id: int,
    payload: Optional[WorkCompleteRequest] = None,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """
    Secure admin-controlled endpoint to mark candidate work as COMPLETED.
    Strictly transitions WORKING -> COMPLETED and logs server UTC completed_at.
    """
    completion_notes = payload.completion_notes if payload else None
    return AllocationService.complete_work(
        db=db,
        allocation_id=allocation_id,
        admin_email=current_admin.email,
        completion_notes=completion_notes,
    )


@router.post(
    "/allocations/{allocation_id}/resend-email",
    response_model=ProjectAllocationResponse,
)
def resend_allocation_email(
    allocation_id: int,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """
    Resends selection confirmation notification email to the candidate.
    """
    return AllocationService.resend_selection_email(
        db=db,
        allocation_id=allocation_id,
    )
