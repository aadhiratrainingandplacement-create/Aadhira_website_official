from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field, ConfigDict


class ApplicationListItem(BaseModel):
    id: int
    reference_id: str
    profile_type: str
    interested_area: str
    name: str
    email: EmailStr
    phone: str
    city: Optional[str] = None
    state: Optional[str] = None
    status: str
    has_resume: bool = False
    resume_filename: Optional[str] = None
    resume_size: Optional[int] = None

    # Lifecycle status summary (Separate concepts)
    interview_status: Optional[str] = "NOT_INVITED"
    availability_status: Optional[str] = "PENDING"
    work_status: Optional[str] = "NOT_ASSIGNED"
    latest_score: Optional[int] = None

    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ApplicationDetail(BaseModel):
    id: int
    reference_id: str
    profile_type: str
    interested_area: str
    name: str
    email: EmailStr
    phone: str

    # Location & Address
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    country: Optional[str] = None

    # Persona specific
    college: Optional[str] = None
    department: Optional[str] = None
    year_of_study: Optional[str] = None

    current_role: Optional[str] = None
    experience: Optional[str] = None
    expertise: Optional[str] = None

    institution_name: Optional[str] = None
    contact_person: Optional[str] = None
    training_requirement: Optional[str] = None
    number_of_students: Optional[str] = None

    additional_information: Optional[str] = None

    # Resume metadata (NO binary content in JSON!)
    has_resume: bool = False
    resume_filename: Optional[str] = None
    resume_content_type: Optional[str] = None
    resume_size: Optional[int] = None

    # Application Status
    status: str
    admin_notes: Optional[str] = None

    # Lifecycle status summaries
    interview_status: Optional[str] = "NOT_INVITED"
    availability_status: Optional[str] = "PENDING"
    work_status: Optional[str] = "NOT_ASSIGNED"
    latest_score: Optional[int] = None

    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ApplicationUpdate(BaseModel):
    status: Optional[str] = Field(None, pattern="^(NEW|UNDER_REVIEW|SHORTLISTED|REJECTED|ACCEPTED)$")
    admin_notes: Optional[str] = None


class ApplicationListResponse(BaseModel):
    items: List[ApplicationListItem]
    total: int
    page: int
    page_size: int
    total_pages: int


class PublicApplicationResponse(BaseModel):
    success: bool
    reference_id: str
    message: str
