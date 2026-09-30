from typing import Optional
from fastapi import APIRouter, Depends, Query, Path, UploadFile, File, Form, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.admin import Admin
from app.dependencies.auth import get_current_admin
from app.schemas.interview import (
    PublicInterviewVerifyResponse,
    PublicInterviewStartRequest,
    PublicInterviewSessionResponse,
    PublicSubmitAnswerRequest,
    PublicSubmitAnswerResponse,
    AdminInterviewListResponse,
    AdminInterviewDetailResponse,
)
from app.services.interview_service import (
    verify_interview_token,
    start_or_resume_interview,
    get_interview_session,
    submit_interview_answer,
    get_answer_audio_file,
    get_admin_interviews,
    get_admin_interview_detail,
)

router = APIRouter(tags=["Interviews"])


# =====================================================================
# PUBLIC CANDIDATE INTERVIEW ENDPOINTS
# =====================================================================

@router.get(
    "/api/public/interview/verify",
    response_model=PublicInterviewVerifyResponse,
    summary="Public verification of candidate interview authorization token",
)
def public_verify_interview_token(
    token: str = Query(..., description="Candidate interview authorization token"),
    db: Session = Depends(get_db),
):
    """
    Publicly verifies that an interview authorization token is valid and returns non-sensitive interview metadata.
    """
    return verify_interview_token(db=db, token=token)


@router.post(
    "/api/public/interview/start",
    response_model=PublicInterviewSessionResponse,
    summary="Start or resume an authorized interview session",
)
async def public_start_interview_session(
    payload: PublicInterviewStartRequest,
    db: Session = Depends(get_db),
):
    """
    Starts an interview session or resumes an in-progress session.
    Enforces the One-Interview-Attempt rule.
    """
    return await start_or_resume_interview(db=db, token=payload.token)


@router.get(
    "/api/public/interview/session",
    response_model=PublicInterviewSessionResponse,
    summary="Get current active interview session status and question",
)
async def public_get_interview_session(
    token: str = Query(..., description="Candidate interview authorization token"),
    db: Session = Depends(get_db),
):
    """
    Retrieves the current state and active question for an interview session.
    """
    return await get_interview_session(db=db, token=token)


@router.post(
    "/api/public/interview/answer",
    response_model=PublicSubmitAnswerResponse,
    summary="Submit text/transcript answer for the current interview question",
)
async def public_submit_interview_answer(
    payload: PublicSubmitAnswerRequest,
    db: Session = Depends(get_db),
):
    """
    Submits candidate's answer text for the current active question, evaluates response, and advances the state machine.
    """
    return await submit_interview_answer(
        db=db,
        token=payload.token,
        question_id=payload.question_id,
        answer_text=payload.answer_text,
        duration_seconds=payload.duration_seconds,
    )


@router.post(
    "/api/public/interview/answer/audio",
    response_model=PublicSubmitAnswerResponse,
    summary="Submit recorded audio answer for the current interview question",
)
async def public_submit_interview_audio_answer(
    token: str = Form(..., description="Secure candidate interview authorization token"),
    question_id: int = Form(..., description="ID of the interview question being answered"),
    audio_file: UploadFile = File(..., description="Recorded audio binary file (webm/wav/mp4/ogg)"),
    duration_seconds: Optional[int] = Form(None, description="Recorded audio duration in seconds"),
    db: Session = Depends(get_db),
):
    """
    Submits recorded audio: persists audio, performs STT transcription, executes rubric evaluation, and advances interview state.
    """
    audio_bytes = await audio_file.read()
    return await submit_interview_answer(
        db=db,
        token=token,
        question_id=question_id,
        audio_bytes=audio_bytes,
        audio_filename=audio_file.filename,
        audio_mime_type=audio_file.content_type or "audio/webm",
        duration_seconds=duration_seconds,
    )


@router.get(
    "/api/public/interview/audio",
    summary="Retrieve candidate's own recorded interview audio",
)
def public_get_interview_audio(
    token: str = Query(..., description="Candidate interview authorization token"),
    interview_id: int = Query(..., description="Interview session ID"),
    question_id: int = Query(..., description="Question ID"),
    db: Session = Depends(get_db),
):
    """
    Streams candidate's own audio recording after validating secure interview token ownership.
    """
    audio_bytes, mime_type, filename = get_answer_audio_file(
        db=db,
        interview_id=interview_id,
        question_id=question_id,
        token=token,
        is_admin=False,
    )
    return Response(
        content=audio_bytes,
        media_type=mime_type,
        headers={"Content-Disposition": f"inline; filename={filename}"},
    )


# =====================================================================
# ADMIN INTERVIEW MANAGEMENT ENDPOINTS (PHASE 5)
# =====================================================================

@router.get(
    "/api/admin/interviews",
    response_model=AdminInterviewListResponse,
    summary="List candidate interviews for admin dashboard",
)
def list_admin_interviews(
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=100),
    status: Optional[str] = Query(None, description="Filter by status (CREATED, STARTED, IN_PROGRESS, TOPIC_EXPLANATION, COMPLETED)"),
    search: Optional[str] = Query(None, description="Search by candidate name, email, or project"),
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    """
    Lists interview records and their progress state for administrators.
    """
    return get_admin_interviews(
        db=db,
        page=page,
        page_size=page_size,
        status_filter=status,
        search=search,
    )


@router.get(
    "/api/admin/interviews/{interview_id}",
    response_model=AdminInterviewDetailResponse,
    summary="Get detailed interview questions, transcripts, and evaluation rubric scores",
)
def get_admin_interview_details(
    interview_id: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    """
    Inspects full questions, candidate audio availability, transcript, per-question evaluations, and overall score.
    """
    return get_admin_interview_detail(db=db, interview_id=interview_id)


@router.get(
    "/api/admin/interviews/{interview_id}/answers/{question_id}/audio",
    summary="Stream or download recorded candidate audio for a question",
)
def get_admin_answer_audio(
    interview_id: int = Path(..., ge=1),
    question_id: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    """
    Secure admin-only endpoint to stream candidate answer audio file.
    """
    audio_bytes, mime_type, filename = get_answer_audio_file(
        db=db,
        interview_id=interview_id,
        question_id=question_id,
        is_admin=True,
    )
    return Response(
        content=audio_bytes,
        media_type=mime_type,
        headers={"Content-Disposition": f"inline; filename={filename}"},
    )
