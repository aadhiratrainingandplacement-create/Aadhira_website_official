import json
import logging
from datetime import datetime, timezone
from typing import List, Optional, Dict, Any
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc

from app.config import settings
from app.models.application import Application
from app.models.requirement_post import RequirementPost
from app.models.requirement_response import RequirementResponse
from app.services.invitation_service import generate_secure_token
from app.services.email_service import send_requirement_post_email
from app.schemas.requirement_post import (
    LocationCollegesInput,
    RequirementPostCreate,
    RequirementPostResponse,
    RequirementPostCreateResponse,
    PublicRequirementVerifyResponse,
    PublicRequirementSubmitResponse,
    RequirementPostBreakdown,
    LocationBreakdown,
    CollegeBreakdown,
    CandidateSummary,
)

logger = logging.getLogger("aadhira.requirement_posts")


def parse_location_colleges(locations_raw: str, colleges_raw: str) -> List[LocationCollegesInput]:
    locations_list = json.loads(locations_raw)
    colleges_data = json.loads(colleges_raw)

    result: List[LocationCollegesInput] = []
    if isinstance(colleges_data, dict):
        for loc in locations_list:
            result.append(
                LocationCollegesInput(
                    location=loc,
                    colleges=colleges_data.get(loc, []),
                )
            )
    else:
        # Fallback if previously stored as list
        for loc in locations_list:
            result.append(
                LocationCollegesInput(
                    location=loc,
                    colleges=colleges_data,
                )
            )
    return result


def map_post_to_response(post: RequirementPost, db: Session) -> RequirementPostResponse:
    dates_list = json.loads(post.dates)
    location_colleges = parse_location_colleges(post.locations, post.colleges)

    responses = db.query(RequirementResponse).filter(
        RequirementResponse.requirement_post_id == post.id
    ).all()

    total_matched = len(responses)
    available_count = sum(1 for r in responses if r.availability_status == "AVAILABLE")
    not_available_count = sum(1 for r in responses if r.availability_status == "NOT_AVAILABLE")
    pending_count = sum(1 for r in responses if r.availability_status == "PENDING")

    return RequirementPostResponse(
        id=post.id,
        role=post.role,
        no_of_days=post.no_of_days,
        dates=dates_list,
        location_colleges=location_colleges,
        trainers_required=post.trainers_required,
        status=post.status,
        created_by=post.created_by,
        created_at=post.created_at,
        closed_at=post.closed_at,
        total_matched=total_matched,
        available_count=available_count,
        not_available_count=not_available_count,
        pending_count=pending_count,
    )


def create_requirement_post_and_broadcast(
    db: Session,
    payload: RequirementPostCreate,
    admin_email: str,
) -> RequirementPostCreateResponse:
    """
    Creates a RequirementPost, finds all matching candidates using the standard
    role/expertise/interested_area filter, generates response tokens, and dispatches broadcast emails.
    """
    # Build colleges dict and locations list from location_colleges
    colleges_dict: Dict[str, List[str]] = {
        lc.location.strip(): [c.strip() for c in lc.colleges if c.strip()]
        for lc in payload.location_colleges
    }
    locations_list: List[str] = list(colleges_dict.keys())

    post = RequirementPost(
        role=payload.role.strip(),
        no_of_days=payload.no_of_days,
        dates=json.dumps(payload.dates),
        colleges=json.dumps(colleges_dict),
        locations=json.dumps(locations_list),
        trainers_required=payload.trainers_required,
        status="ACTIVE",
        created_by=admin_email,
        created_at=datetime.now(timezone.utc),
    )
    db.add(post)
    db.flush()

    # Candidate matching using the SAME or_() pattern from application_service.py
    # Exclude Application.status == 'REJECTED'
    role_pattern = f"%{payload.role.strip()}%"
    candidates = db.query(Application).filter(
        Application.status != "REJECTED",
        or_(
            Application.current_role.ilike(role_pattern),
            Application.expertise.ilike(role_pattern),
            Application.interested_area.ilike(role_pattern),
        ),
    ).all()

    base_url = settings.frontend_base_url.rstrip("/")
    emailed_count = 0

    for candidate in candidates:
        token = generate_secure_token()
        resp_record = RequirementResponse(
            requirement_post_id=post.id,
            application_id=candidate.id,
            response_token=token,
            availability_status="PENDING",
            email_sent_at=datetime.now(timezone.utc),
            created_at=datetime.now(timezone.utc),
        )
        db.add(resp_record)

        response_url = f"{base_url}/requirement/respond?t={token}"
        try:
            send_requirement_post_email(
                to_email=candidate.email,
                candidate_name=candidate.name,
                role=post.role,
                no_of_days=post.no_of_days,
                dates=payload.dates,
                trainers_required=post.trainers_required,
                response_url=response_url,
            )
            emailed_count += 1
        except Exception as e:
            logger.error(f"Failed to dispatch email to {candidate.email}: {e}")

    db.commit()
    db.refresh(post)

    return RequirementPostCreateResponse(
        id=post.id,
        role=post.role,
        no_of_days=post.no_of_days,
        dates=payload.dates,
        location_colleges=payload.location_colleges,
        trainers_required=post.trainers_required,
        status=post.status,
        created_by=post.created_by,
        created_at=post.created_at,
        closed_at=post.closed_at,
        total_matched=len(candidates),
        available_count=0,
        not_available_count=0,
        pending_count=len(candidates),
        matched_count=len(candidates),
        emailed_count=emailed_count,
        message=f"Requirement broadcast dispatched to {len(candidates)} matching candidate(s).",
    )


def list_requirement_posts(db: Session) -> List[RequirementPostResponse]:
    posts = db.query(RequirementPost).order_by(desc(RequirementPost.created_at)).all()
    return [map_post_to_response(p, db) for p in posts]


def close_requirement_post(db: Session, post_id: int) -> RequirementPostResponse:
    post = db.query(RequirementPost).filter(RequirementPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Requirement post #{post_id} not found.")

    post.status = "CLOSED"
    post.closed_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(post)
    return map_post_to_response(post, db)


def get_requirement_post_breakdown(db: Session, post_id: int) -> RequirementPostBreakdown:
    post = db.query(RequirementPost).filter(RequirementPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Requirement post #{post_id} not found.")

    locations_list: List[str] = json.loads(post.locations)
    colleges_data = json.loads(post.colleges)
    dates_list: List[str] = json.loads(post.dates)

    responses = db.query(RequirementResponse).filter(
        RequirementResponse.requirement_post_id == post_id
    ).all()

    total_matched = len(responses)
    available_count = sum(1 for r in responses if r.availability_status == "AVAILABLE")
    not_available_count = sum(1 for r in responses if r.availability_status == "NOT_AVAILABLE")
    pending_count = sum(1 for r in responses if r.availability_status == "PENDING")

    available_responses = [r for r in responses if r.availability_status == "AVAILABLE"]

    # Precompute 3-level tree: Locations -> Colleges -> Candidates
    # Level 2 (colleges under a location) ONLY shows that location's own defined colleges
    location_colleges: List[LocationCollegesInput] = []
    locations_breakdown: List[LocationBreakdown] = []

    for loc in locations_list:
        defined_colleges = colleges_data.get(loc, []) if isinstance(colleges_data, dict) else colleges_data
        location_colleges.append(LocationCollegesInput(location=loc, colleges=defined_colleges))

        loc_available_count = 0
        colleges_breakdown: List[CollegeBreakdown] = []

        for col in defined_colleges:
            matching_resps = [
                r for r in available_responses
                if r.chosen_location == loc and r.chosen_college == col
            ]
            candidates = [
                CandidateSummary(
                    id=r.application.id,
                    name=r.application.name,
                    email=r.application.email,
                    phone=r.application.phone,
                    current_role=r.application.current_role,
                    expertise=r.application.expertise,
                    responded_at=r.responded_at,
                )
                for r in matching_resps
            ]
            col_count = len(candidates)
            loc_available_count += col_count
            colleges_breakdown.append(
                CollegeBreakdown(
                    name=col,
                    available_count=col_count,
                    candidates=candidates,
                )
            )

        locations_breakdown.append(
            LocationBreakdown(
                name=loc,
                available_count=loc_available_count,
                colleges=colleges_breakdown,
            )
        )

    return RequirementPostBreakdown(
        id=post.id,
        role=post.role,
        status=post.status,
        trainers_required=post.trainers_required,
        no_of_days=post.no_of_days,
        dates=dates_list,
        location_colleges=location_colleges,
        created_by=post.created_by,
        created_at=post.created_at,
        closed_at=post.closed_at,
        total_matched=total_matched,
        available_count=available_count,
        not_available_count=not_available_count,
        pending_count=pending_count,
        locations_breakdown=locations_breakdown,
    )


# ==========================================
# PUBLIC CANDIDATE VERIFY & RESPOND
# ==========================================

def verify_requirement_token(db: Session, token: str) -> PublicRequirementVerifyResponse:
    resp = db.query(RequirementResponse).filter(RequirementResponse.response_token == token).first()
    if not resp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid or unrecognized requirement response link.",
        )

    post = resp.requirement_post
    app = resp.application
    dates_list = json.loads(post.dates)
    location_colleges = parse_location_colleges(post.locations, post.colleges)

    if post.status == "CLOSED":
        return PublicRequirementVerifyResponse(
            valid=False,
            is_closed=True,
            already_responded=(resp.availability_status != "PENDING"),
            current_status=resp.availability_status,
            candidate_name=app.name,
            role=post.role,
            no_of_days=post.no_of_days,
            dates=dates_list,
            location_colleges=location_colleges,
            trainers_required=post.trainers_required,
            chosen_location=resp.chosen_location,
            chosen_college=resp.chosen_college,
            message="This requirement posting has been closed and is no longer accepting responses.",
        )

    if resp.availability_status != "PENDING":
        return PublicRequirementVerifyResponse(
            valid=True,
            is_closed=False,
            already_responded=True,
            current_status=resp.availability_status,
            candidate_name=app.name,
            role=post.role,
            no_of_days=post.no_of_days,
            dates=dates_list,
            location_colleges=location_colleges,
            trainers_required=post.trainers_required,
            chosen_location=resp.chosen_location,
            chosen_college=resp.chosen_college,
            message="You have already submitted your response for this requirement.",
        )

    return PublicRequirementVerifyResponse(
        valid=True,
        is_closed=False,
        already_responded=False,
        current_status="PENDING",
        candidate_name=app.name,
        role=post.role,
        no_of_days=post.no_of_days,
        dates=dates_list,
        location_colleges=location_colleges,
        trainers_required=post.trainers_required,
        message="Requirement is active and ready for your response.",
    )


def submit_candidate_requirement_response(
    db: Session,
    token: str,
    availability: str,
    location: Optional[str] = None,
    college: Optional[str] = None,
) -> PublicRequirementSubmitResponse:
    resp = db.query(RequirementResponse).filter(RequirementResponse.response_token == token).first()
    if not resp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid or unrecognized requirement response link.",
        )

    post = resp.requirement_post
    if post.status == "CLOSED":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This requirement posting has been closed. New responses cannot be accepted.",
        )

    if resp.availability_status != "PENDING":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You have already submitted your response for this requirement. Responses cannot be modified.",
        )

    locations_list: List[str] = json.loads(post.locations)
    colleges_data = json.loads(post.colleges)

    if availability == "AVAILABLE":
        chosen_loc = location.strip() if location else ""
        if not chosen_loc or chosen_loc not in locations_list:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Please select a valid location from the available options: {', '.join(locations_list)}.",
            )

        allowed_colleges_for_loc = (
            colleges_data.get(chosen_loc, []) if isinstance(colleges_data, dict) else colleges_data
        )
        chosen_col = college.strip() if college else ""
        if not chosen_col or chosen_col not in allowed_colleges_for_loc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Please select a valid college for location '{chosen_loc}'. Allowed: {', '.join(allowed_colleges_for_loc)}.",
            )

        resp.chosen_location = chosen_loc
        resp.chosen_college = chosen_col
    else:
        resp.chosen_location = None
        resp.chosen_college = None

    resp.availability_status = availability
    resp.responded_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(resp)

    msg = (
        "Thank you! Your availability and preferred location & college have been recorded."
        if availability == "AVAILABLE"
        else "Thank you for letting us know. We will reach out for future opportunities."
    )

    return PublicRequirementSubmitResponse(
        success=True,
        availability_status=resp.availability_status,
        chosen_location=resp.chosen_location,
        chosen_college=resp.chosen_college,
        candidate_name=resp.application.name,
        role=post.role,
        message=msg,
    )
