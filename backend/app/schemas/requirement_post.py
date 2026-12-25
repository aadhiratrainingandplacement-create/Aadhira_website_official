from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, EmailStr, field_validator


class LocationCollegesInput(BaseModel):
    location: str = Field(..., min_length=1, max_length=255, description="Location name")
    colleges: List[str] = Field(..., min_length=1, description="At least one college must be listed under this location")

    @field_validator("location")
    @classmethod
    def clean_location(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Location name cannot be empty.")
        return cleaned

    @field_validator("colleges")
    @classmethod
    def clean_and_check_duplicate_colleges(cls, v: List[str]) -> List[str]:
        cleaned = [item.strip() for item in v if item and item.strip()]
        if not cleaned:
            raise ValueError("At least one non-empty college must be listed under this location.")
        seen = set()
        for item in cleaned:
            item_lower = item.lower()
            if item_lower in seen:
                raise ValueError(f"Duplicate college '{item}' within the same location.")
            seen.add(item_lower)
        return cleaned


class RequirementPostCreate(BaseModel):
    role: str = Field(..., min_length=2, max_length=255, description="Role title or domain skill, e.g. Java")
    no_of_days: int = Field(..., ge=1, le=365, description="Number of engagement days")
    dates: List[str] = Field(..., min_length=1, description="List of specific individual date strings, e.g. ['06-10-2026', '08-10-2026']")
    location_colleges: List[LocationCollegesInput] = Field(..., min_length=1, description="Locations and their respective colleges")
    trainers_required: int = Field(1, ge=1, le=100, description="Number of trainers required")

    @field_validator("dates")
    @classmethod
    def clean_dates(cls, v: List[str]) -> List[str]:
        cleaned = [item.strip() for item in v if item and item.strip()]
        if not cleaned:
            raise ValueError("List must contain at least one non-empty value.")
        return cleaned

    @field_validator("location_colleges")
    @classmethod
    def validate_unique_locations(cls, v: List[LocationCollegesInput]) -> List[LocationCollegesInput]:
        seen = set()
        for item in v:
            loc_lower = item.location.strip().lower()
            if loc_lower in seen:
                raise ValueError(f"Duplicate location '{item.location.strip()}' in requirement post.")
            seen.add(loc_lower)
        return v


class RequirementPostResponse(BaseModel):
    id: int
    role: str
    no_of_days: int
    dates: List[str]
    location_colleges: List[LocationCollegesInput]
    trainers_required: int
    status: str
    created_by: str
    created_at: datetime
    closed_at: Optional[datetime] = None

    # Summary response metrics
    total_matched: int = 0
    available_count: int = 0
    not_available_count: int = 0
    pending_count: int = 0


class RequirementPostCreateResponse(RequirementPostResponse):
    matched_count: int
    emailed_count: int
    message: str


# ==========================================
# PUBLIC CANDIDATE VERIFY & RESPOND SCHEMAS
# ==========================================

class PublicRequirementVerifyResponse(BaseModel):
    valid: bool
    is_closed: bool = False
    already_responded: bool = False
    current_status: str = "PENDING"
    candidate_name: str
    role: str
    no_of_days: int
    dates: List[str]
    location_colleges: List[LocationCollegesInput]
    trainers_required: int
    chosen_location: Optional[str] = None
    chosen_college: Optional[str] = None
    message: str


class PublicRequirementSubmitRequest(BaseModel):
    token: str = Field(..., min_length=10, description="Secure response token")
    availability: str = Field(..., pattern="^(AVAILABLE|NOT_AVAILABLE)$", description="AVAILABLE or NOT_AVAILABLE")
    location: Optional[str] = Field(None, max_length=255, description="Chosen location from defined list (mandatory if AVAILABLE)")
    college: Optional[str] = Field(None, max_length=255, description="Chosen college from defined list (mandatory if AVAILABLE)")


class PublicRequirementSubmitResponse(BaseModel):
    success: bool
    availability_status: str
    chosen_location: Optional[str] = None
    chosen_college: Optional[str] = None
    candidate_name: str
    role: str
    message: str


# ==========================================
# 3-LEVEL DRILL-DOWN BREAKDOWN SCHEMAS
# ==========================================

class CandidateSummary(BaseModel):
    id: int
    name: str
    email: EmailStr
    phone: Optional[str] = None
    current_role: Optional[str] = None
    expertise: Optional[str] = None
    responded_at: Optional[datetime] = None


class CollegeBreakdown(BaseModel):
    name: str
    available_count: int
    candidates: List[CandidateSummary]


class LocationBreakdown(BaseModel):
    name: str
    available_count: int
    colleges: List[CollegeBreakdown]


class RequirementPostBreakdown(BaseModel):
    id: int
    role: str
    status: str
    trainers_required: int
    no_of_days: int
    dates: List[str]
    location_colleges: List[LocationCollegesInput]
    created_by: str
    created_at: datetime
    closed_at: Optional[datetime] = None

    total_matched: int
    available_count: int
    not_available_count: int
    pending_count: int

    # Level 1 -> Level 2 -> Level 3 precomputed tree
    locations_breakdown: List[LocationBreakdown]
