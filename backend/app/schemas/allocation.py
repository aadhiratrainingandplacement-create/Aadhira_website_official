from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, ConfigDict, Field, EmailStr


class CandidateSelectRequest(BaseModel):
    project_id: Optional[int] = Field(None, description="Target Project ID to allocate candidate to")
    candidate_id: Optional[int] = Field(None, description="Application ID / Candidate identifier")
    admin_notes: Optional[str] = Field(None, max_length=1000, description="Optional administrative notes for this allocation")


class CandidateRejectRequest(BaseModel):
    project_id: Optional[int] = Field(None, description="Target Project ID from which candidate is rejected")
    application_id: Optional[int] = Field(None, description="Application ID / Candidate identifier")
    candidate_id: Optional[int] = Field(None, description="Alias for application_id")
    reason: Optional[str] = Field(None, max_length=1000, description="Optional rejection reason / administrative notes")


class CandidateRejectResponse(BaseModel):
    success: bool
    application_id: int
    project_id: int
    candidate_name: str
    candidate_email: str
    work_status: str = "REJECTED"
    application_status: str
    reason: Optional[str] = None
    email_sent_successfully: bool = True
    email_delivery_message: Optional[str] = None
    message: str

    model_config = ConfigDict(from_attributes=True)


class CandidateSelectionEligibilityResponse(BaseModel):
    eligible: bool
    candidate_id: int
    project_id: int
    candidate_name: str
    candidate_email: str
    project_name: str
    institution: str
    domain: str
    work_date: str
    work_time: str
    mode: str
    location: str

    availability_status: Optional[str] = None
    interview_status: str
    evaluation_status: Optional[str] = None
    overall_score: Optional[int] = None
    rank: Optional[int] = None

    is_already_selected: bool = False
    is_capacity_reached: bool = False
    has_schedule_conflict: bool = False
    conflict_project_name: Optional[str] = None
    reasons: List[str] = []


class WorkStartRequest(BaseModel):
    admin_notes: Optional[str] = Field(None, max_length=1000, description="Optional administrative notes when starting work")


class WorkAttendanceRequest(BaseModel):
    attendance_status: str = Field(..., description="Attendance status: PENDING, PRESENT, or ABSENT", pattern="^(PENDING|PRESENT|ABSENT)$")
    admin_notes: Optional[str] = Field(None, max_length=1000, description="Optional administrative notes for attendance update")


class WorkCompleteRequest(BaseModel):
    completion_notes: Optional[str] = Field(None, max_length=1000, description="Optional work completion or summary notes")


class ProjectCapacitySummary(BaseModel):
    project_id: int
    project_name: str
    institution: str
    domain: str
    work_date: str
    work_time: str
    mode: str
    location: str
    trainers_required: int
    allocated_count: int
    available_slots: int
    is_full: bool


class ProjectWorkerMetrics(BaseModel):
    trainers_required: int
    selected_count: int
    working_count: int
    present_count: int
    absent_count: int
    completed_count: int
    remaining_slots: int


class ProjectAllocationResponse(BaseModel):
    id: int
    project_id: int
    application_id: int
    interview_id: Optional[int] = None
    work_status: str
    allocated_at: datetime
    allocated_by: Optional[str] = None
    admin_notes: Optional[str] = None

    # Attendance & Work Execution
    attendance_status: str = "PENDING"
    started_at: Optional[datetime] = None
    started_by: Optional[str] = None
    completed_at: Optional[datetime] = None
    completed_by: Optional[str] = None
    completion_notes: Optional[str] = None

    notification_status: Optional[str] = "PENDING"
    notification_sent_at: Optional[datetime] = None

    candidate_name: Optional[str] = None
    candidate_email: Optional[EmailStr] = None
    candidate_phone: Optional[str] = None
    project_name: Optional[str] = None
    institution: Optional[str] = None
    domain: Optional[str] = None
    work_date: Optional[str] = None
    work_time: Optional[str] = None
    mode: Optional[str] = None
    location: Optional[str] = None

    email_sent_successfully: bool = True
    email_delivery_message: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class ProjectAllocationListResponse(BaseModel):
    items: List[ProjectAllocationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ProjectWorkersResponse(BaseModel):
    project: ProjectCapacitySummary
    metrics: ProjectWorkerMetrics
    workers: List[ProjectAllocationResponse]

