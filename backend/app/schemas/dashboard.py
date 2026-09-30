from typing import List, Dict
from pydantic import BaseModel
from app.schemas.application import ApplicationListItem


class DashboardStatsResponse(BaseModel):
    # Application pipeline metrics
    total_applications: int
    new_applications: int
    under_review_applications: int
    shortlisted_applications: int
    rejected_applications: int
    accepted_applications: int

    # Interview metrics
    interview_invited: int
    interview_attended: int
    interview_evaluated: int

    # Availability confirmation metrics
    available_count: int
    not_available_count: int
    no_response_count: int

    # Candidate ranking & selection
    ranked_count: int
    selected_count: int

    # Work / Trainer tracking
    working_count: int
    completed_count: int
    rejected_work_count: int

    # Demographic profile counts & recent activity feed
    profile_counts: Dict[str, int]
    recent_applications: List[ApplicationListItem]
