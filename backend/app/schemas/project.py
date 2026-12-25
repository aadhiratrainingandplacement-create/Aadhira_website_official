from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict


class ProjectCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=255, description="Project or program title")
    institution: str = Field(..., min_length=2, max_length=255, description="College or institutional partner")
    role: Optional[str] = Field(None, max_length=150, description="Role required (e.g. Trainer, Faculty)")
    category: Optional[str] = Field(None, max_length=100, description="Interest category matching public taxonomy")
    domain: str = Field(..., min_length=2, max_length=128, description="Subject domain / technology stack")
    work_date: str = Field(..., min_length=2, max_length=100, description="Scheduled work date (From date)")
    to_date: Optional[str] = Field(None, max_length=100, description="End date for multi-day engagements")
    duration_days: Optional[int] = Field(None, ge=1, le=365, description="Duration in days")
    start_time: str = Field(..., min_length=2, max_length=50, description="Start time (e.g. 09:30 AM)")
    end_time: Optional[str] = Field(None, max_length=50, description="End time (e.g. 04:30 PM)")
    mode: str = Field("OFFLINE", pattern="^(ONLINE|OFFLINE)$", description="Delivery mode")
    location: str = Field(..., min_length=2, max_length=255, description="City/Area location")
    venue: Optional[str] = Field(None, max_length=255, description="Specific hall, lab, or building")
    trainers_required: Optional[int] = Field(1, ge=1, le=100, description="Number of trainers required")
    requirements: Optional[str] = Field(None, description="Detailed requirements or syllabus breakdown")
    admin_notes: Optional[str] = Field(None, description="Internal admin notes")


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    institution: Optional[str] = None
    role: Optional[str] = None
    category: Optional[str] = None
    domain: Optional[str] = None
    work_date: Optional[str] = None
    to_date: Optional[str] = None
    duration_days: Optional[int] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    mode: Optional[str] = Field(None, pattern="^(ONLINE|OFFLINE)$")
    location: Optional[str] = None
    venue: Optional[str] = None
    trainers_required: Optional[int] = Field(None, ge=1)
    requirements: Optional[str] = None
    admin_notes: Optional[str] = None
    status: Optional[str] = Field(None, pattern="^(ACTIVE|COMPLETED|CANCELLED)$")


class ProjectResponse(BaseModel):
    id: int
    name: str
    institution: str
    role: Optional[str] = None
    category: Optional[str] = None
    domain: str
    work_date: str
    to_date: Optional[str] = None
    duration_days: Optional[int] = None
    work_time: str
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    mode: str
    location: str
    venue: Optional[str] = None
    trainers_required: Optional[int] = 1
    requirements: Optional[str] = None
    admin_notes: Optional[str] = None
    status: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ProjectListResponse(BaseModel):
    items: List[ProjectResponse]
    total: int
