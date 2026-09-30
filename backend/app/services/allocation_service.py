import logging
from datetime import datetime, timezone
from typing import Optional, List, Tuple
from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_, and_, desc

from app.models.application import Application
from app.models.project import Project
from app.models.invitation import CandidateInvitation
from app.models.interview import Interview
from app.models.allocation import ProjectAllocation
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
    ProjectWorkerMetrics,
    ProjectWorkersResponse,
)
from app.services.email_service import send_selection_confirmation_email, send_rejection_email

logger = logging.getLogger("aadhira.allocation")


class AllocationService:
    @staticmethod
    def map_allocation_to_response(
        allocation: ProjectAllocation,
        email_sent: bool = True,
        email_msg: Optional[str] = None,
    ) -> ProjectAllocationResponse:
        app = allocation.application
        proj = allocation.project

        return ProjectAllocationResponse(
            id=allocation.id,
            project_id=allocation.project_id,
            application_id=allocation.application_id,
            interview_id=allocation.interview_id,
            work_status=allocation.work_status,
            allocated_at=allocation.allocated_at,
            allocated_by=allocation.allocated_by,
            admin_notes=allocation.admin_notes,
            attendance_status=allocation.attendance_status or "PENDING",
            started_at=allocation.started_at,
            started_by=allocation.started_by,
            completed_at=allocation.completed_at,
            completed_by=allocation.completed_by,
            completion_notes=allocation.completion_notes,
            notification_status=allocation.notification_status or "PENDING",
            notification_sent_at=allocation.notification_sent_at,
            candidate_name=app.name if app else "Candidate",
            candidate_email=app.email if app else None,
            candidate_phone=app.phone if app else None,
            project_name=proj.name if proj else "Project",
            institution=proj.institution if proj else None,
            domain=proj.domain if proj else None,
            work_date=proj.work_date if proj else None,
            work_time=proj.work_time if proj else None,
            mode=proj.mode if proj else None,
            location=proj.location if proj else None,
            email_sent_successfully=email_sent,
            email_delivery_message=email_msg,
        )

    @staticmethod
    def check_eligibility(
        db: Session,
        project_id: int,
        application_id: int,
    ) -> CandidateSelectionEligibilityResponse:
        """
        Evaluates candidate eligibility for selection without modifying database state.
        Authoritative validation for:
        1. Application existence
        2. Project existence and ACTIVE state
        3. Confirmed AVAILABLE status for the project
        4. Completed interview session
        5. Completed interview evaluation with authoritative overall score
        6. Not already selected for this project
        7. Project capacity limits
        8. Schedule conflict prevention
        """
        app = db.query(Application).filter(Application.id == application_id).first()
        if not app:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Candidate Application #{application_id} not found."
            )

        proj = db.query(Project).filter(Project.id == project_id).first()
        if not proj:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Project #{project_id} not found."
            )

        reasons: List[str] = []

        # 1. Project Status Check
        if proj.status != "ACTIVE":
            reasons.append(f"Project status is {proj.status} (only ACTIVE projects accept allocations).")

        # 2. Invitation & Availability Check
        inv = (
            db.query(CandidateInvitation)
            .filter(
                CandidateInvitation.application_id == application_id,
                CandidateInvitation.project_id == project_id,
            )
            .first()
        )
        avail_status = inv.availability_status if inv else None
        if not inv or avail_status != "AVAILABLE":
            reasons.append(
                f"Candidate availability is '{avail_status or 'NOT_INVITED'}' for this project (must be AVAILABLE)."
            )

        # 3. Interview & Evaluation Check
        # Find interview linked to this invitation or project, or general completed interview
        interview = None
        if inv:
            interview = (
                db.query(Interview)
                .filter(Interview.invitation_id == inv.id)
                .order_by(Interview.id.desc())
                .first()
            )
        if not interview:
            interview = (
                db.query(Interview)
                .filter(
                    Interview.application_id == application_id,
                    or_(Interview.project_id == project_id, Interview.project_id.is_(None)),
                )
                .order_by(Interview.id.desc())
                .first()
            )

        interview_status = interview.interview_status if interview else "NOT_INVITED"
        evaluation_status = interview.evaluation_status if interview else "PENDING"
        overall_score = interview.total_score if interview else None

        if not interview or interview.interview_status != "COMPLETED":
            reasons.append(f"Interview is '{interview_status}' (must be COMPLETED).")

        if not interview or interview.evaluation_status != "COMPLETED" or overall_score is None:
            reasons.append("AI interview evaluation is pending or incomplete (must be EVALUATED with score).")

        # 4. Duplicate Allocation Check for this Project
        existing_alloc = (
            db.query(ProjectAllocation)
            .filter(
                ProjectAllocation.project_id == project_id,
                ProjectAllocation.application_id == application_id,
            )
            .first()
        )
        is_already_selected = bool(
            existing_alloc and existing_alloc.work_status in ["SELECTED", "WORKING", "COMPLETED"]
        )
        if is_already_selected:
            reasons.append("Candidate is already selected for this project.")

        # 5. Project Capacity Check
        active_allocations_count = (
            db.query(ProjectAllocation)
            .filter(
                ProjectAllocation.project_id == project_id,
                ProjectAllocation.work_status.in_(["SELECTED", "WORKING"]),
            )
            .count()
        )
        trainers_req = proj.trainers_required or 1
        is_capacity_reached = (active_allocations_count >= trainers_req) and not is_already_selected
        if is_capacity_reached:
            reasons.append(
                f"Project capacity has been reached ({active_allocations_count}/{trainers_req} allocated)."
            )

        # 6. Schedule Conflict Check (Same work_date on another active project)
        conflict_alloc = (
            db.query(ProjectAllocation)
            .join(Project, ProjectAllocation.project_id == Project.id)
            .filter(
                ProjectAllocation.application_id == application_id,
                ProjectAllocation.project_id != project_id,
                ProjectAllocation.work_status.in_(["SELECTED", "WORKING"]),
                Project.work_date == proj.work_date,
            )
            .first()
        )
        has_schedule_conflict = conflict_alloc is not None
        conflict_project_name = conflict_alloc.project.name if conflict_alloc else None
        if has_schedule_conflict:
            reasons.append(
                f"Schedule conflict: Candidate is already allocated to '{conflict_project_name}' on {proj.work_date}."
            )

        is_eligible = len(reasons) == 0

        return CandidateSelectionEligibilityResponse(
            eligible=is_eligible,
            candidate_id=app.id,
            project_id=proj.id,
            candidate_name=app.name,
            candidate_email=app.email,
            project_name=proj.name,
            institution=proj.institution,
            domain=proj.domain,
            work_date=proj.work_date,
            work_time=proj.work_time,
            mode=proj.mode,
            location=proj.location,
            availability_status=avail_status,
            interview_status=interview_status,
            evaluation_status=evaluation_status,
            overall_score=overall_score,
            is_already_selected=is_already_selected,
            is_capacity_reached=is_capacity_reached,
            has_schedule_conflict=has_schedule_conflict,
            conflict_project_name=conflict_project_name,
            reasons=reasons,
        )

    @staticmethod
    def select_and_allocate_candidate(
        db: Session,
        project_id: int,
        application_id: int,
        admin_email: str,
        admin_notes: Optional[str] = None,
    ) -> ProjectAllocationResponse:
        """
        Executes atomic candidate selection and project allocation:
        1. Validates authoritative server-side eligibility.
        2. Enforces capacity & duplicate allocation locks.
        3. Creates ProjectAllocation record with work_status='SELECTED'.
        4. Updates Application status to 'ACCEPTED'.
        5. Commits atomically.
        6. Dispatches selection confirmation email (failure does NOT rollback valid selection).
        """
        # Step 1: Re-fetch within transaction
        app = db.query(Application).filter(Application.id == application_id).first()
        if not app:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Candidate Application #{application_id} not found."
            )

        proj = db.query(Project).filter(Project.id == project_id).first()
        if not proj:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Project #{project_id} not found."
            )

        if proj.status != "ACTIVE":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot allocate to project with status '{proj.status}'. Project must be ACTIVE."
            )

        # Step 2: Check Duplicate Allocation
        existing_alloc = (
            db.query(ProjectAllocation)
            .filter(
                ProjectAllocation.project_id == project_id,
                ProjectAllocation.application_id == application_id,
            )
            .first()
        )
        if existing_alloc:
            if existing_alloc.work_status in ["SELECTED", "WORKING", "COMPLETED"]:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Candidate '{app.name}' is already selected for '{proj.name}' (Status: {existing_alloc.work_status})."
                )

        # Step 3: Check Project Capacity
        active_count = (
            db.query(ProjectAllocation)
            .filter(
                ProjectAllocation.project_id == project_id,
                ProjectAllocation.work_status.in_(["SELECTED", "WORKING"]),
            )
            .count()
        )
        trainers_req = proj.trainers_required or 1
        if active_count >= trainers_req:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Project trainer capacity has been reached ({active_count}/{trainers_req} allocated)."
            )

        # Step 4: Check Schedule Conflicts on same work_date
        conflict_alloc = (
            db.query(ProjectAllocation)
            .join(Project, ProjectAllocation.project_id == Project.id)
            .filter(
                ProjectAllocation.application_id == application_id,
                ProjectAllocation.project_id != project_id,
                ProjectAllocation.work_status.in_(["SELECTED", "WORKING"]),
                Project.work_date == proj.work_date,
            )
            .first()
        )
        if conflict_alloc:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Schedule conflict: Candidate is already allocated to '{conflict_alloc.project.name}' on {proj.work_date}."
            )

        # Step 5: Check Availability Confirmation
        inv = (
            db.query(CandidateInvitation)
            .filter(
                CandidateInvitation.application_id == application_id,
                CandidateInvitation.project_id == project_id,
            )
            .first()
        )
        if not inv or inv.availability_status != "AVAILABLE":
            avail_txt = inv.availability_status if inv else "NOT_INVITED"
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Candidate availability is '{avail_txt}' for '{proj.name}'. Must be AVAILABLE to be selected."
            )

        # Step 6: Check Completed Interview & Evaluation
        interview = None
        if inv:
            interview = (
                db.query(Interview)
                .filter(Interview.invitation_id == inv.id)
                .order_by(Interview.id.desc())
                .first()
            )
        if not interview:
            interview = (
                db.query(Interview)
                .filter(
                    Interview.application_id == application_id,
                    or_(Interview.project_id == project_id, Interview.project_id.is_(None)),
                )
                .order_by(Interview.id.desc())
                .first()
            )

        if not interview or interview.interview_status != "COMPLETED":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Candidate has not completed the required interview screening."
            )

        if interview.evaluation_status != "COMPLETED" or interview.total_score is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Candidate interview evaluation is pending or incomplete. Valid evaluation score required."
            )

        # Step 7: Perform Atomic Transaction
        now = datetime.now(timezone.utc)
        if existing_alloc:
            allocation = existing_alloc
            allocation.work_status = "SELECTED"
            allocation.allocated_at = now
            allocation.allocated_by = admin_email
            if admin_notes:
                allocation.admin_notes = admin_notes.strip()
            allocation.interview_id = interview.id
        else:
            allocation = ProjectAllocation(
                project_id=proj.id,
                application_id=app.id,
                interview_id=interview.id,
                work_status="SELECTED",
                allocated_at=now,
                allocated_by=admin_email,
                admin_notes=admin_notes.strip() if admin_notes else None,
                notification_status="PENDING",
            )
            db.add(allocation)

        # Update candidate application status to ACCEPTED (Phase 1 lifecycle status)
        app.status = "ACCEPTED"

        try:
            db.commit()
            db.refresh(allocation)
            db.refresh(app)
        except Exception as e:
            db.rollback()
            logger.error(f"Transaction rollback on candidate selection: {e}", exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Database transaction failed during candidate selection. Changes were rolled back."
            )

        # Step 8: Post-Commit Email Notification (Safe delivery attempt)
        email_success, email_msg = send_selection_confirmation_email(
            to_email=app.email,
            candidate_name=app.name,
            project_name=proj.name,
            institution=proj.institution,
            domain=proj.domain,
            work_date=proj.work_date,
            work_time=proj.work_time,
            mode=proj.mode,
            location=proj.location,
            requirements=proj.requirements,
            allocated_by=admin_email,
        )

        try:
            allocation.notification_status = "SENT" if email_success else "FAILED"
            if email_success:
                allocation.notification_sent_at = datetime.now(timezone.utc)
            db.commit()
            db.refresh(allocation)
        except Exception as notify_err:
            logger.warning(f"Failed to record notification status for allocation #{allocation.id}: {notify_err}")

        logger.info(
            f"Admin '{admin_email}' successfully selected Candidate '{app.name}' (App #{app.id}) for Project '{proj.name}' (Allocation #{allocation.id}). Email status: {email_success}"
        )

        return AllocationService.map_allocation_to_response(
            allocation=allocation,
            email_sent=email_success,
            email_msg=email_msg,
        )

    @staticmethod
    def reject_candidate(
        db: Session,
        project_id: int,
        application_id: int,
        admin_email: str,
        reason: Optional[str] = None,
    ) -> CandidateRejectResponse:
        """
        Rejects a candidate for a specific project opportunity:
        1. Loads Application, Project, and existing ProjectAllocation.
        2. Validates candidate is not already SELECTED/WORKING/COMPLETED for this project (raise 409 Conflict if so).
        3. Creates or updates ProjectAllocation with work_status="REJECTED", admin_notes=reason, allocated_by=admin_email.
        4. Sets Application.status = "REJECTED" only if the candidate has no other active/selected allocation elsewhere.
        5. Commits atomically.
        6. Sends polite rejection notification email (failure does not rollback the rejection).
        """
        app = db.query(Application).filter(Application.id == application_id).first()
        if not app:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Candidate Application #{application_id} not found."
            )

        proj = db.query(Project).filter(Project.id == project_id).first()
        if not proj:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Project #{project_id} not found."
            )

        existing_alloc = (
            db.query(ProjectAllocation)
            .filter(
                ProjectAllocation.project_id == project_id,
                ProjectAllocation.application_id == application_id,
            )
            .first()
        )
        if existing_alloc and existing_alloc.work_status in ["SELECTED", "WORKING", "COMPLETED"]:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Cannot reject candidate '{app.name}' who is already {existing_alloc.work_status} for project '{proj.name}'."
            )

        # Find interview for linking if available
        interview = (
            db.query(Interview)
            .filter(
                Interview.application_id == application_id,
                or_(Interview.project_id == project_id, Interview.project_id.is_(None)),
            )
            .order_by(Interview.id.desc())
            .first()
        )

        now = datetime.now(timezone.utc)
        clean_reason = reason.strip() if reason and reason.strip() else None

        if existing_alloc:
            allocation = existing_alloc
            allocation.work_status = "REJECTED"
            allocation.admin_notes = clean_reason
            allocation.allocated_by = admin_email
            allocation.allocated_at = now
            if interview:
                allocation.interview_id = interview.id
        else:
            allocation = ProjectAllocation(
                project_id=proj.id,
                application_id=app.id,
                interview_id=interview.id if interview else None,
                work_status="REJECTED",
                allocated_at=now,
                allocated_by=admin_email,
                admin_notes=clean_reason,
                notification_status="PENDING",
            )
            db.add(allocation)

        # Check if candidate has active allocations on other projects
        other_active_allocations = (
            db.query(ProjectAllocation)
            .filter(
                ProjectAllocation.application_id == application_id,
                ProjectAllocation.project_id != project_id,
                ProjectAllocation.work_status.in_(["SELECTED", "WORKING", "COMPLETED"]),
            )
            .count()
        )
        if other_active_allocations == 0:
            app.status = "REJECTED"

        try:
            db.commit()
            db.refresh(allocation)
            db.refresh(app)
        except Exception as e:
            db.rollback()
            logger.error(f"Transaction rollback on candidate rejection: {e}", exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Database transaction failed during candidate rejection. Changes were rolled back."
            )

        # Send rejection email
        email_success, email_msg = send_rejection_email(
            to_email=app.email,
            candidate_name=app.name,
            project_name=proj.name,
            institution=proj.institution,
            domain=proj.domain,
            reason=clean_reason,
        )

        try:
            allocation.notification_status = "SENT" if email_success else "FAILED"
            allocation.notification_sent_at = datetime.now(timezone.utc) if email_success else None
            db.commit()
        except Exception as notify_err:
            logger.warning(f"Could not update rejection notification status: {notify_err}")

        return CandidateRejectResponse(
            success=True,
            application_id=app.id,
            project_id=proj.id,
            candidate_name=app.name,
            candidate_email=app.email,
            work_status=allocation.work_status,
            application_status=app.status,
            reason=clean_reason,
            email_sent_successfully=email_success,
            email_delivery_message=email_msg,
            message=f"Candidate '{app.name}' has been rejected for '{proj.name}'.",
        )

    @staticmethod
    def get_project_capacity(db: Session, project_id: int) -> ProjectCapacitySummary:
        proj = db.query(Project).filter(Project.id == project_id).first()
        if not proj:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Project #{project_id} not found."
            )

        allocated_count = (
            db.query(ProjectAllocation)
            .filter(
                ProjectAllocation.project_id == project_id,
                ProjectAllocation.work_status.in_(["SELECTED", "WORKING"]),
            )
            .count()
        )

        trainers_req = proj.trainers_required or 1
        available_slots = max(0, trainers_req - allocated_count)
        is_full = allocated_count >= trainers_req

        return ProjectCapacitySummary(
            project_id=proj.id,
            project_name=proj.name,
            institution=proj.institution,
            domain=proj.domain,
            work_date=proj.work_date,
            work_time=proj.work_time,
            mode=proj.mode,
            location=proj.location,
            trainers_required=trainers_req,
            allocated_count=allocated_count,
            available_slots=available_slots,
            is_full=is_full,
        )

    @staticmethod
    def get_allocations(
        db: Session,
        project_id: Optional[int] = None,
        work_status: Optional[str] = None,
        search: Optional[str] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> ProjectAllocationListResponse:
        page = max(1, page)
        page_size = max(1, min(100, page_size))

        query = (
            db.query(ProjectAllocation)
            .join(Application, ProjectAllocation.application_id == Application.id)
            .join(Project, ProjectAllocation.project_id == Project.id)
            .options(
                joinedload(ProjectAllocation.application),
                joinedload(ProjectAllocation.project),
            )
        )

        if project_id is not None:
            query = query.filter(ProjectAllocation.project_id == project_id)

        if work_status and work_status.upper() != "ALL":
            query = query.filter(ProjectAllocation.work_status == work_status.strip().upper())

        if search and search.strip():
            s = f"%{search.strip()}%"
            query = query.filter(
                or_(
                    Application.name.ilike(s),
                    Application.email.ilike(s),
                    Application.reference_id.ilike(s),
                    Project.name.ilike(s),
                    Project.institution.ilike(s),
                )
            )

        total = query.count()
        total_pages = (total + page_size - 1) // page_size if total > 0 else 1

        allocations = (
            query.order_by(desc(ProjectAllocation.allocated_at))
            .offset((page - 1) * page_size)
            .limit(page_size)
            .all()
        )

        items = [AllocationService.map_allocation_to_response(alloc) for alloc in allocations]

        return ProjectAllocationListResponse(
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )

    @staticmethod
    def get_allocation_detail(db: Session, allocation_id: int) -> ProjectAllocationResponse:
        alloc = (
            db.query(ProjectAllocation)
            .options(
                joinedload(ProjectAllocation.application),
                joinedload(ProjectAllocation.project),
            )
            .filter(ProjectAllocation.id == allocation_id)
            .first()
        )
        if not alloc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Project Allocation #{allocation_id} not found."
            )
        return AllocationService.map_allocation_to_response(alloc)

    @staticmethod
    def resend_selection_email(db: Session, allocation_id: int) -> ProjectAllocationResponse:
        alloc = (
            db.query(ProjectAllocation)
            .options(
                joinedload(ProjectAllocation.application),
                joinedload(ProjectAllocation.project),
            )
            .filter(ProjectAllocation.id == allocation_id)
            .first()
        )
        if not alloc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Project Allocation #{allocation_id} not found."
            )

        app = alloc.application
        proj = alloc.project

        email_success, email_msg = send_selection_confirmation_email(
            to_email=app.email,
            candidate_name=app.name,
            project_name=proj.name,
            institution=proj.institution,
            domain=proj.domain,
            work_date=proj.work_date,
            work_time=proj.work_time,
            mode=proj.mode,
            location=proj.location,
            requirements=proj.requirements,
            allocated_by=alloc.allocated_by,
        )

        alloc.notification_status = "SENT" if email_success else "FAILED"
        if email_success:
            alloc.notification_sent_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(alloc)

        return AllocationService.map_allocation_to_response(
            allocation=alloc,
            email_sent=email_success,
            email_msg=email_msg,
        )

    @staticmethod
    def start_work(
        db: Session,
        allocation_id: int,
        admin_email: str,
        admin_notes: Optional[str] = None,
    ) -> ProjectAllocationResponse:
        """
        Transitions candidate from SELECTED -> WORKING.
        Sets attendance_status='PRESENT', records UTC started_at timestamp and started_by admin.
        Enforces strict state validation.
        """
        alloc = (
            db.query(ProjectAllocation)
            .options(
                joinedload(ProjectAllocation.application),
                joinedload(ProjectAllocation.project),
            )
            .filter(ProjectAllocation.id == allocation_id)
            .first()
        )
        if not alloc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Project Allocation #{allocation_id} not found."
            )

        if alloc.work_status == "WORKING":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Candidate is already marked as WORKING (started at {alloc.started_at})."
            )

        if alloc.work_status == "COMPLETED":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Cannot start work for an already COMPLETED allocation."
            )

        if alloc.work_status != "SELECTED":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot start work from '{alloc.work_status}' status. Candidate must be in SELECTED status."
            )

        now = datetime.now(timezone.utc)
        alloc.work_status = "WORKING"
        alloc.attendance_status = "PRESENT"
        alloc.started_at = now
        alloc.started_by = admin_email

        if admin_notes and admin_notes.strip():
            note_entry = f"[Work Started by {admin_email}]: {admin_notes.strip()}"
            if alloc.admin_notes:
                alloc.admin_notes = f"{alloc.admin_notes}\n{note_entry}"
            else:
                alloc.admin_notes = note_entry

        try:
            db.commit()
            db.refresh(alloc)
        except Exception as e:
            db.rollback()
            logger.error(f"Failed to start work for allocation #{allocation_id}: {e}", exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Database error while recording work start."
            )

        logger.info(f"Admin '{admin_email}' marked candidate for Allocation #{allocation_id} as WORKING.")
        return AllocationService.map_allocation_to_response(alloc)

    @staticmethod
    def record_attendance(
        db: Session,
        allocation_id: int,
        attendance_status: str,
        admin_email: str,
        admin_notes: Optional[str] = None,
    ) -> ProjectAllocationResponse:
        """
        Records attendance status (PENDING, PRESENT, ABSENT) for an allocation.
        Authoritative server-side update with admin audit note logging.
        Important: Marking ABSENT does NOT change work_status to COMPLETED.
        """
        normalized = attendance_status.strip().upper()
        if normalized not in ["PENDING", "PRESENT", "ABSENT"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid attendance status '{attendance_status}'. Must be PENDING, PRESENT, or ABSENT."
            )

        alloc = (
            db.query(ProjectAllocation)
            .options(
                joinedload(ProjectAllocation.application),
                joinedload(ProjectAllocation.project),
            )
            .filter(ProjectAllocation.id == allocation_id)
            .first()
        )
        if not alloc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Project Allocation #{allocation_id} not found."
            )

        alloc.attendance_status = normalized
        if admin_notes and admin_notes.strip():
            note_entry = f"[Attendance ({normalized}) by {admin_email}]: {admin_notes.strip()}"
            if alloc.admin_notes:
                alloc.admin_notes = f"{alloc.admin_notes}\n{note_entry}"
            else:
                alloc.admin_notes = note_entry

        try:
            db.commit()
            db.refresh(alloc)
        except Exception as e:
            db.rollback()
            logger.error(f"Failed to record attendance for allocation #{allocation_id}: {e}", exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Database error while updating attendance."
            )

        logger.info(f"Admin '{admin_email}' updated attendance to '{normalized}' for Allocation #{allocation_id}.")
        return AllocationService.map_allocation_to_response(alloc)

    @staticmethod
    def complete_work(
        db: Session,
        allocation_id: int,
        admin_email: str,
        completion_notes: Optional[str] = None,
    ) -> ProjectAllocationResponse:
        """
        Transitions candidate from WORKING -> COMPLETED.
        Records UTC completed_at timestamp, completed_by admin, and optional completion notes.
        Strict transition rule: only allowed from WORKING status.
        """
        alloc = (
            db.query(ProjectAllocation)
            .options(
                joinedload(ProjectAllocation.application),
                joinedload(ProjectAllocation.project),
            )
            .filter(ProjectAllocation.id == allocation_id)
            .first()
        )
        if not alloc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Project Allocation #{allocation_id} not found."
            )

        if alloc.work_status == "COMPLETED":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Candidate work has already been marked COMPLETED (completed at {alloc.completed_at})."
            )

        if alloc.work_status == "SELECTED":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot mark COMPLETED directly from SELECTED status. Candidate must be in WORKING status first."
            )

        if alloc.work_status != "WORKING":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot complete work from '{alloc.work_status}' status. Candidate must be in WORKING status."
            )

        now = datetime.now(timezone.utc)
        alloc.work_status = "COMPLETED"
        alloc.completed_at = now
        alloc.completed_by = admin_email
        if completion_notes and completion_notes.strip():
            alloc.completion_notes = completion_notes.strip()

        try:
            db.commit()
            db.refresh(alloc)
        except Exception as e:
            db.rollback()
            logger.error(f"Failed to complete work for allocation #{allocation_id}: {e}", exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Database error while completing work."
            )

        logger.info(f"Admin '{admin_email}' marked candidate for Allocation #{allocation_id} as COMPLETED.")
        return AllocationService.map_allocation_to_response(alloc)

    @staticmethod
    def get_project_workers(db: Session, project_id: int) -> ProjectWorkersResponse:
        """
        Retrieves all allocated workers for a project along with live capacity and attendance metrics.
        """
        proj = db.query(Project).filter(Project.id == project_id).first()
        if not proj:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Project #{project_id} not found."
            )

        allocations = (
            db.query(ProjectAllocation)
            .options(
                joinedload(ProjectAllocation.application),
                joinedload(ProjectAllocation.project),
            )
            .filter(ProjectAllocation.project_id == project_id)
            .order_by(ProjectAllocation.allocated_at.asc(), ProjectAllocation.id.asc())
            .all()
        )

        trainers_req = proj.trainers_required or 1
        selected_count = sum(1 for a in allocations if a.work_status == "SELECTED")
        working_count = sum(1 for a in allocations if a.work_status == "WORKING")
        completed_count = sum(1 for a in allocations if a.work_status == "COMPLETED")
        present_count = sum(1 for a in allocations if a.attendance_status == "PRESENT")
        absent_count = sum(1 for a in allocations if a.attendance_status == "ABSENT")

        allocated_active = selected_count + working_count
        remaining_slots = max(0, trainers_req - allocated_active)

        capacity_summary = ProjectCapacitySummary(
            project_id=proj.id,
            project_name=proj.name,
            institution=proj.institution,
            domain=proj.domain,
            work_date=proj.work_date,
            work_time=proj.work_time,
            mode=proj.mode,
            location=proj.location,
            trainers_required=trainers_req,
            allocated_count=allocated_active,
            available_slots=remaining_slots,
            is_full=allocated_active >= trainers_req,
        )

        metrics = ProjectWorkerMetrics(
            trainers_required=trainers_req,
            selected_count=selected_count,
            working_count=working_count,
            present_count=present_count,
            absent_count=absent_count,
            completed_count=completed_count,
            remaining_slots=remaining_slots,
        )

        workers = [AllocationService.map_allocation_to_response(a) for a in allocations]

        return ProjectWorkersResponse(
            project=capacity_summary,
            metrics=metrics,
            workers=workers,
        )
