import math
from typing import Optional, List
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, or_, and_, desc, asc

from app.models.application import Application
from app.models.interview import Interview, InterviewAnswer
from app.models.invitation import CandidateInvitation
from app.models.project import Project
from app.schemas.ranking import (
    CandidateRankingItem,
    CandidateRankingListResponse,
    RankingFilterParams,
)


class RankingService:
    @staticmethod
    def get_rankings(
        db: Session,
        filters: RankingFilterParams,
    ) -> CandidateRankingListResponse:
        """
        Retrieves candidate evaluation rankings with deterministic tie-breaking.
        
        Tie-breaking rule:
        1. total_score DESC (highest overall score first)
        2. completed_at ASC (candidate who completed earlier ranks higher)
        3. interview_id ASC (deterministic stable database key)
        
        Eligible evaluated candidates:
        - interview_status == 'COMPLETED'
        - evaluation_status == 'COMPLETED'
        - total_score is not None
        """
        page = max(1, filters.page)
        page_size = max(1, min(100, filters.page_size))

        # Base query for evaluated interviews
        base_query = (
            db.query(Interview)
            .join(Application, Interview.application_id == Application.id)
            .outerjoin(Project, Interview.project_id == Project.id)
            .outerjoin(CandidateInvitation, Interview.invitation_id == CandidateInvitation.id)
            .options(
                joinedload(Interview.application),
                joinedload(Interview.project),
                joinedload(Interview.invitation),
            )
        )

        if filters.only_evaluated:
            base_query = base_query.filter(
                Interview.interview_status == "COMPLETED",
                Interview.evaluation_status == "COMPLETED",
                Interview.total_score.isnot(None),
            )

        # Filters
        if filters.domain:
            dom = filters.domain.strip()
            base_query = base_query.filter(
                or_(
                    Application.interested_area.ilike(f"%{dom}%"),
                    Project.domain.ilike(f"%{dom}%"),
                )
            )

        if filters.application_status:
            base_query = base_query.filter(Application.status == filters.application_status.strip().upper())

        if filters.availability_status:
            base_query = base_query.filter(CandidateInvitation.availability_status == filters.availability_status.strip().upper())

        if filters.interview_status:
            base_query = base_query.filter(Interview.interview_status == filters.interview_status.strip().upper())

        if filters.evaluation_status:
            base_query = base_query.filter(Interview.evaluation_status == filters.evaluation_status.strip().upper())

        if filters.min_score is not None:
            base_query = base_query.filter(Interview.total_score >= filters.min_score)

        if filters.max_score is not None:
            base_query = base_query.filter(Interview.total_score <= filters.max_score)

        if filters.project_id is not None:
            base_query = base_query.filter(
                or_(
                    Interview.project_id == filters.project_id,
                    CandidateInvitation.project_id == filters.project_id,
                )
            )

        if filters.search:
            s = f"%{filters.search.strip()}%"
            base_query = base_query.filter(
                or_(
                    Application.name.ilike(s),
                    Application.email.ilike(s),
                    Application.reference_id.ilike(s),
                    Application.phone.ilike(s),
                )
            )

        # Total count
        total = base_query.count()
        total_pages = math.ceil(total / page_size) if total > 0 else 1

        # Summary statistics query across evaluated candidates matching current filters
        stats_query = (
            db.query(
                func.count(Interview.id).label("total_evaluated"),
                func.avg(Interview.total_score).label("avg_score"),
                func.max(Interview.total_score).label("max_score"),
                func.min(Interview.total_score).label("min_score"),
            )
            .join(Application, Interview.application_id == Application.id)
            .outerjoin(Project, Interview.project_id == Project.id)
            .outerjoin(CandidateInvitation, Interview.invitation_id == CandidateInvitation.id)
            .filter(
                Interview.interview_status == "COMPLETED",
                Interview.evaluation_status == "COMPLETED",
                Interview.total_score.isnot(None),
            )
        )

        # Apply same scope filters to stats
        if filters.domain:
            dom = filters.domain.strip()
            stats_query = stats_query.filter(
                or_(
                    Application.interested_area.ilike(f"%{dom}%"),
                    Project.domain.ilike(f"%{dom}%"),
                )
            )
        if filters.project_id is not None:
            stats_query = stats_query.filter(
                or_(
                    Interview.project_id == filters.project_id,
                    CandidateInvitation.project_id == filters.project_id,
                )
            )
        if filters.search:
            s = f"%{filters.search.strip()}%"
            stats_query = stats_query.filter(
                or_(
                    Application.name.ilike(s),
                    Application.email.ilike(s),
                    Application.reference_id.ilike(s),
                )
            )

        stats_row = stats_query.first()
        total_eval = stats_row.total_evaluated if stats_row and stats_row.total_evaluated else 0
        avg_score = round(float(stats_row.avg_score), 1) if stats_row and stats_row.avg_score is not None else None
        max_score = int(stats_row.max_score) if stats_row and stats_row.max_score is not None else None
        min_score = int(stats_row.min_score) if stats_row and stats_row.min_score is not None else None

        # Deterministic Ranking Ordering:
        # 1. total_score DESC (nulls last)
        # 2. completed_at ASC (nulls last)
        # 3. id ASC
        ordered_query = base_query.order_by(
            Interview.total_score.desc().nullslast(),
            Interview.completed_at.asc().nullslast(),
            Interview.id.asc(),
        )

        interviews: List[Interview] = (
            ordered_query.offset((page - 1) * page_size)
            .limit(page_size)
            .all()
        )

        # Check for audio, transcript, and allocations efficiently
        interview_ids = [it.id for it in interviews]
        app_ids = [it.application_id for it in interviews if it.application_id]
        
        audio_set = set()
        transcript_set = set()
        if interview_ids:
            answers_meta = (
                db.query(
                    InterviewAnswer.interview_id,
                    InterviewAnswer.audio_storage_key,
                    InterviewAnswer.transcript,
                )
                .filter(InterviewAnswer.interview_id.in_(interview_ids))
                .all()
            )
            for ans in answers_meta:
                if ans.audio_storage_key:
                    audio_set.add(ans.interview_id)
                if ans.transcript:
                    transcript_set.add(ans.interview_id)

        allocations_map = {}
        if app_ids:
            from app.models.allocation import ProjectAllocation
            allocs = (
                db.query(ProjectAllocation)
                .filter(ProjectAllocation.application_id.in_(app_ids))
                .all()
            )
            for al in allocs:
                allocations_map[(al.application_id, al.project_id)] = al
                if al.application_id not in allocations_map:
                    allocations_map[al.application_id] = al

        items: List[CandidateRankingItem] = []
        for idx, it in enumerate(interviews):
            app = it.application
            proj = it.project
            inv = it.invitation

            is_eval = (
                it.interview_status == "COMPLETED"
                and it.evaluation_status == "COMPLETED"
                and it.total_score is not None
            )

            # Assign 1-indexed rank only if candidate is rankable/evaluated
            calculated_rank = ((page - 1) * page_size + idx + 1) if is_eval else None

            domain_label = (
                (proj.domain if proj and proj.domain else None)
                or (app.interested_area if app else "General")
            )

            # Resolve allocation status
            alloc = None
            if app:
                if proj and (app.id, proj.id) in allocations_map:
                    alloc = allocations_map[(app.id, proj.id)]
                elif app.id in allocations_map:
                    alloc = allocations_map[app.id]

            is_selected = bool(alloc and alloc.work_status in ["SELECTED", "WORKING", "COMPLETED"])
            work_status = alloc.work_status if alloc else "NOT_ASSIGNED"

            # Selection eligibility pre-check
            ineligibility_reasons: List[str] = []
            if not is_eval:
                ineligibility_reasons.append("Interview evaluation incomplete")
            if not inv or inv.availability_status != "AVAILABLE":
                ineligibility_reasons.append(f"Availability is {inv.availability_status if inv else 'NOT_INVITED'}")
            if is_selected:
                ineligibility_reasons.append("Already selected")
            if proj and proj.status != "ACTIVE":
                ineligibility_reasons.append(f"Project status is {proj.status}")

            is_eligible = (len(ineligibility_reasons) == 0 and not is_selected and proj is not None)

            items.append(
                CandidateRankingItem(
                    rank=calculated_rank,
                    candidate_id=app.id if app else it.application_id,
                    application_id=app.id if app else it.application_id,
                    reference_id=app.reference_id if app else f"APP-{it.application_id}",
                    candidate_name=app.name if app else "Candidate",
                    candidate_email=app.email if app else "",
                    candidate_phone=app.phone if app else "",
                    domain=domain_label,
                    project_id=proj.id if proj else it.project_id,
                    project_name=proj.name if proj else None,
                    institution=proj.institution if proj else (app.college or app.institution_name if app else None),
                    application_status=app.status if app else "NEW",
                    availability_status=inv.availability_status if inv else None,
                    invitation_id=it.invitation_id,
                    interview_id=it.id,
                    interview_status=it.interview_status,
                    stt_status=it.stt_status,
                    evaluation_status=it.evaluation_status,
                    is_rankable=is_eval,
                    overall_score=it.total_score if is_eval else None,
                    technical_knowledge_score=it.technical_knowledge_score if is_eval else None,
                    accuracy_score=it.accuracy_score if is_eval else None,
                    problem_solving_score=it.problem_solving_score if is_eval else None,
                    communication_score=it.communication_score if is_eval else None,
                    teaching_ability_score=it.teaching_ability_score if is_eval else None,
                    topic_explanation_score=it.topic_explanation_score if is_eval else None,
                    evaluation_summary=it.evaluation_summary if is_eval else None,
                    has_audio=it.id in audio_set,
                    has_transcript=it.id in transcript_set,
                    interview_completed_at=it.completed_at,
                    created_at=it.created_at,
                    work_status=work_status,
                    is_selected=is_selected,
                    allocation_id=alloc.id if alloc else None,
                    selected_at=alloc.allocated_at if alloc else None,
                    selected_by=alloc.allocated_by if alloc else None,
                    is_eligible_for_selection=is_eligible,
                    ineligibility_reasons=ineligibility_reasons,
                )
            )


        return CandidateRankingListResponse(
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
            total_evaluated=total_eval,
            average_score=avg_score,
            highest_score=max_score,
            lowest_score=min_score,
        )
