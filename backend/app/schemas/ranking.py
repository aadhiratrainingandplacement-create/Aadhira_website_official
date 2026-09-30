from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class CandidateRankingItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    rank: Optional[int] = Field(None, description="Deterministic rank position (1-indexed) based on overall score")
    candidate_id: int = Field(..., description="Application ID / Candidate unique identifier")
    application_id: int
    reference_id: str
    candidate_name: str
    candidate_email: str
    candidate_phone: str
    domain: str

    project_id: Optional[int] = None
    project_name: Optional[str] = None
    institution: Optional[str] = None

    application_status: str
    availability_status: Optional[str] = None
    invitation_id: Optional[int] = None
    interview_id: Optional[int] = None
    interview_status: str
    stt_status: Optional[str] = None
    evaluation_status: Optional[str] = None

    is_rankable: bool = Field(..., description="True if interview and evaluation are completed with a valid score")
    overall_score: Optional[int] = Field(None, description="Authoritative 100-point overall score (0-100)")

    # 100-Point Fixed Rubric Breakdown
    technical_knowledge_score: Optional[int] = None  # /25
    accuracy_score: Optional[int] = None  # /15
    problem_solving_score: Optional[int] = None  # /15
    communication_score: Optional[int] = None  # /15
    teaching_ability_score: Optional[int] = None  # /15
    topic_explanation_score: Optional[int] = None  # /15

    evaluation_summary: Optional[str] = None
    has_audio: bool = False
    has_transcript: bool = False
    interview_completed_at: Optional[datetime] = None
    created_at: datetime

    # Phase 7: Selection & Allocation status (Informational for Admin)
    work_status: Optional[str] = "NOT_ASSIGNED"
    is_selected: bool = False
    allocation_id: Optional[int] = None
    selected_at: Optional[datetime] = None
    selected_by: Optional[str] = None
    is_eligible_for_selection: bool = False
    ineligibility_reasons: List[str] = []



class CandidateRankingListResponse(BaseModel):
    items: List[CandidateRankingItem]
    total: int
    page: int
    page_size: int
    total_pages: int
    total_evaluated: int
    average_score: Optional[float] = None
    highest_score: Optional[int] = None
    lowest_score: Optional[int] = None


class RankingFilterParams(BaseModel):
    page: int = 1
    page_size: int = 20
    domain: Optional[str] = None
    application_status: Optional[str] = None
    availability_status: Optional[str] = None
    interview_status: Optional[str] = None
    evaluation_status: Optional[str] = None
    min_score: Optional[int] = None
    max_score: Optional[int] = None
    search: Optional[str] = None
    project_id: Optional[int] = None
    only_evaluated: Optional[bool] = False
