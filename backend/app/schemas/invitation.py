from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr, model_validator
from app.schemas.project import ProjectCreate, ProjectResponse


class InvitationCreate(BaseModel):
    application_id: Optional[int] = Field(None, description="ID of the candidate application")
    candidate_id: Optional[int] = Field(None, description="Alternative alias for candidate application ID")
    project_id: Optional[int] = Field(None, description="Existing project ID to allocate")
    project_data: Optional[ProjectCreate] = Field(None, description="New project data to create inline")
    expires_in_days: Optional[int] = Field(7, ge=1, le=60, description="Invitation expiration duration in days")

    @model_validator(mode="after")
    def resolve_application_id(self):
        if not self.application_id and not self.candidate_id:
            raise ValueError("application_id is required.")
        if not self.application_id and self.candidate_id:
            self.application_id = self.candidate_id
        return self


class InvitationPreviewRequest(BaseModel):
    application_id: Optional[int] = Field(None, description="ID of the candidate application")
    candidate_id: Optional[int] = Field(None, description="Alternative alias for candidate application ID")
    project_id: Optional[int] = Field(None, description="Existing project ID")
    project_data: Optional[ProjectCreate] = Field(None, description="New project data if not saved yet")

    @model_validator(mode="after")
    def resolve_application_id(self):
        if not self.application_id and not self.candidate_id:
            raise ValueError("application_id is required.")
        if not self.application_id and self.candidate_id:
            self.application_id = self.candidate_id
        return self


class InvitationPreviewResponse(BaseModel):
    candidate_id: int
    candidate_name: str
    candidate_email: EmailStr
    subject: str
    email_body: str
    project_summary: Dict[str, Any]


class CandidateInvitationResponse(BaseModel):
    id: int
    application_id: int
    project_id: int
    candidate_name: str
    candidate_email: EmailStr
    candidate_phone: str
    candidate_city: Optional[str] = None
    project_name: str
    institution: str
    role: Optional[str] = None
    category: Optional[str] = None
    domain: str
    work_date: str
    to_date: Optional[str] = None
    duration_days: Optional[int] = None
    work_time: str
    mode: str
    location: str
    venue: Optional[str] = None
    availability_status: str
    invitation_status: str
    invitation_sent_at: datetime
    availability_responded_at: Optional[datetime] = None
    availability_notes: Optional[str] = None
    token_expires_at: Optional[datetime] = None
    availability_yes_url: Optional[str] = None
    availability_no_url: Optional[str] = None
    email_sent_successfully: bool = True
    email_delivery_message: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class InvitationListResponse(BaseModel):
    items: List[CandidateInvitationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PublicAvailabilityVerifyResponse(BaseModel):
    valid: bool
    is_expired: bool = False
    already_responded: bool = False
    current_status: str
    candidate_name: str
    project_name: str
    institution: str
    role: Optional[str] = None
    category: Optional[str] = None
    domain: str
    work_date: str
    to_date: Optional[str] = None
    duration_days: Optional[int] = None
    work_time: str
    mode: str
    location: str
    venue: Optional[str] = None
    requirements: Optional[str] = None
    message: str


class PublicAvailabilitySubmitRequest(BaseModel):
    token: str = Field(..., min_length=10, description="Secure availability token")
    action: str = Field(..., pattern="^(YES|NO)$", description="YES to confirm, NO to decline")
    notes: Optional[str] = Field(None, max_length=1000, description="Optional note or constraint from candidate")


class PublicAvailabilitySubmitResponse(BaseModel):
    success: bool
    availability_status: str
    message: str
    candidate_name: str
    project_name: str
    work_date: str
    work_time: str
