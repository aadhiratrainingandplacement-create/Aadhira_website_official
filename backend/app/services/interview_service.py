import json
import logging
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any, Tuple
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc

from app.models.application import Application
from app.models.project import Project
from app.models.invitation import CandidateInvitation
from app.models.interview import (
    Interview,
    InterviewQuestion,
    InterviewAnswer,
    InterviewAnswerEvaluation,
    InterviewEvaluation,
)
from app.schemas.interview import (
    PublicInterviewVerifyResponse,
    PublicInterviewSessionResponse,
    PublicQuestionResponse,
    PublicSubmitAnswerResponse,
    AdminInterviewDetailResponse,
    AdminInterviewQuestionItem,
    AdminInterviewAnswerEvaluationItem,
    AdminInterviewOverallEvaluation,
    AdminInterviewListItem,
    AdminInterviewListResponse,
)
from app.ai import (
    InterviewContext,
    AIQuestionResponse,
    AIProviderException,
    ai_interviewer_service,
    PROMPT_VERSION,
)
from app.stt import (
    SpeechToTextService,
    STTResult,
    STTException,
    STTValidationError,
    stt_service,
)
from app.evaluation import (
    AIEvaluatorService,
    EvaluationContext,
    AnswerEvaluationResponse,
    EvaluationException,
    ai_evaluator_service,
    EVALUATOR_PROMPT_VERSION,
)
from app.storage import audio_storage

logger = logging.getLogger(__name__)


def _is_expired(expires_at: Optional[datetime]) -> bool:
    """Safely checks if a timestamp is in the past, handling timezone awareness."""
    if not expires_at:
        return False
    now = datetime.now(timezone.utc)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    return expires_at < now


def _parse_json_list(raw: Optional[str]) -> List[str]:
    """Helper to deserialize list from database JSON string."""
    if not raw:
        return []
    try:
        data = json.loads(raw)
        if isinstance(data, list):
            return [str(item) for item in data]
    except Exception:
        pass
    return [t.strip() for t in raw.split(",") if t.strip()]


# =====================================================================
# PUBLIC CANDIDATE INTERVIEW SERVICE METHODS (PHASE 5)
# =====================================================================

def verify_interview_token(db: Session, token: str) -> PublicInterviewVerifyResponse:
    """
    Publicly verifies interview authorization token without exposing private candidate data.
    """
    clean_token = token.strip()
    inv = db.query(CandidateInvitation).filter(CandidateInvitation.interview_token == clean_token).first()
    if not inv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid or unrecognized interview verification token."
        )

    is_expired = _is_expired(inv.token_expires_at)
    app = inv.application
    proj = inv.project

    can_start = True
    interview_status = "INVITED"
    current_step = 0
    total_questions = 5

    if is_expired:
        can_start = False
        interview_status = "EXPIRED"
        msg = "This interview link has expired. Please contact Aadhira Placements & Training if you require assistance."
    elif inv.availability_status != "AVAILABLE":
        can_start = False
        interview_status = inv.interview_status or "INVITED"
        msg = "You must confirm your availability for this project before starting the AI interview. Please check your invitation email."
    else:
        # Check existing interview session if any
        existing_interview = (
            db.query(Interview)
            .filter(Interview.invitation_id == inv.id)
            .order_by(desc(Interview.id))
            .first()
        )

        if existing_interview:
            interview_status = existing_interview.interview_status
            current_step = existing_interview.current_step
            total_questions = existing_interview.total_steps

            if existing_interview.interview_status == "COMPLETED":
                can_start = False
                msg = "Your interview session has already been completed and submitted."
            else:
                can_start = True
                msg = f"You have an active interview session in progress (Step {current_step} of {total_questions}). You can resume where you left off."
        else:
            msg = "You are authorized to begin your Aadhira AI Interview. Please ensure you are in a quiet environment."

    return PublicInterviewVerifyResponse(
        valid=True,
        is_expired=is_expired,
        can_start=can_start,
        interview_status=interview_status,
        candidate_name=app.name if app else "Candidate",
        project_name=proj.name if proj else "Trainer Assessment",
        domain=proj.domain if proj else (app.expertise if app else "Technical Training"),
        total_questions=total_questions,
        current_step=current_step,
        message=msg,
        expires_at=inv.token_expires_at,
    )


async def start_or_resume_interview(db: Session, token: str) -> PublicInterviewSessionResponse:
    """
    Starts a new interview session or safely resumes an existing one for the authorized candidate.
    Uses AI interviewer to generate Question 1 dynamically if starting fresh.
    Enforces the One-Interview-Attempt rule.
    """
    clean_token = token.strip()
    inv = db.query(CandidateInvitation).filter(CandidateInvitation.interview_token == clean_token).first()
    if not inv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid or unrecognized interview token."
        )

    if _is_expired(inv.token_expires_at):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This interview invitation link has expired."
        )

    if inv.availability_status != "AVAILABLE":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You must confirm your availability before starting the interview."
        )

    app = inv.application
    proj = inv.project
    domain_name = proj.domain if proj else (app.expertise if app else "Technical Training")

    # Check for existing interview for this invitation
    existing_interview = (
        db.query(Interview)
        .filter(Interview.invitation_id == inv.id)
        .order_by(desc(Interview.id))
        .first()
    )

    now = datetime.now(timezone.utc)

    if existing_interview:
        interview = existing_interview

        if interview.interview_status == "COMPLETED":
            return PublicInterviewSessionResponse(
                interview_id=interview.id,
                interview_status="COMPLETED",
                current_step=interview.total_steps,
                total_steps=interview.total_steps,
                is_completed=True,
                candidate_name=app.name if app else "Candidate",
                domain=domain_name,
                current_question=None,
                answers_submitted=interview.total_steps,
                message="This interview session has already been completed.",
            )

        # Active interview in progress -> fetch current question
        current_q = (
            db.query(InterviewQuestion)
            .filter(
                InterviewQuestion.interview_id == interview.id,
                InterviewQuestion.question_index == interview.current_step
            )
            .first()
        )

        # If question missing, generate now
        if not current_q:
            past_qs = (
                db.query(InterviewQuestion)
                .filter(InterviewQuestion.interview_id == interview.id)
                .order_by(InterviewQuestion.question_index)
                .all()
            )
            prev_questions = []
            prev_answers = []
            for pq in past_qs:
                prev_questions.append({"category": pq.category, "text": pq.question_text})
                ans_text = pq.answer.transcript if pq.answer else ""
                prev_answers.append({"text": ans_text})

            context = InterviewContext(
                candidate_name=app.name if app else "Candidate",
                domain=domain_name,
                project_name=proj.name if proj else "Trainer Assessment",
                question_number=interview.current_step,
                total_questions=interview.total_steps,
                previous_questions=prev_questions,
                previous_answers=prev_answers,
            )
            try:
                ai_res = await ai_interviewer_service.generate_question(context)
            except AIProviderException as exc:
                logger.error(f"Failed to resume/generate question #{interview.current_step}: {exc}")
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="Unable to generate the next interview question. Please try again."
                ) from exc

            q_type = "TOPIC_EXPLANATION" if interview.current_step == interview.total_steps else ai_res.question_type
            topics_json = json.dumps(ai_res.expected_topics) if ai_res.expected_topics else None
            current_q = InterviewQuestion(
                interview_id=interview.id,
                question_index=interview.current_step,
                category=q_type,
                question_text=ai_res.question,
                difficulty=ai_res.difficulty,
                expected_topics=topics_json,
                reasoning_summary=ai_res.reasoning_summary,
            )
            db.add(current_q)
            db.commit()
            db.refresh(current_q)

        submitted_count = (
            db.query(InterviewAnswer)
            .filter(InterviewAnswer.interview_id == interview.id)
            .count()
        )

        q_resp = PublicQuestionResponse(
            question_id=current_q.id,
            question_index=current_q.question_index,
            category=current_q.category,
            question_text=current_q.question_text,
            is_final_topic=(current_q.category == "TOPIC_EXPLANATION" or current_q.question_index == interview.total_steps),
        )

        return PublicInterviewSessionResponse(
            interview_id=interview.id,
            interview_status=interview.interview_status,
            current_step=interview.current_step,
            total_steps=interview.total_steps,
            is_completed=False,
            candidate_name=app.name if app else "Candidate",
            domain=domain_name,
            current_question=q_resp,
            answers_submitted=submitted_count,
            message="Resumed active interview session.",
        )

    # No existing interview -> Create new attempt and generate Question 1 with AI
    interview = Interview(
        invitation_id=inv.id,
        application_id=inv.application_id,
        project_id=inv.project_id,
        interview_status="STARTED",
        current_step=1,
        total_steps=5,
        stt_status="PENDING",
        evaluation_status="PENDING",
        ai_provider=ai_interviewer_service.provider_name,
        ai_model=ai_interviewer_service.model_name,
        prompt_version=PROMPT_VERSION,
        started_at=now,
    )
    db.add(interview)
    db.flush()

    context = InterviewContext(
        candidate_name=app.name if app else "Candidate",
        domain=domain_name,
        project_name=proj.name if proj else "Trainer Assessment",
        question_number=1,
        total_questions=5,
        previous_questions=[],
        previous_answers=[],
    )

    try:
        ai_res = await ai_interviewer_service.generate_question(context)
    except AIProviderException as exc:
        db.rollback()
        logger.error(f"Failed to generate Question 1 with AI provider: {exc}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to generate the next interview question. Please try again."
        ) from exc

    topics_json = json.dumps(ai_res.expected_topics) if ai_res.expected_topics else None
    first_q = InterviewQuestion(
        interview_id=interview.id,
        question_index=1,
        category=ai_res.question_type,
        question_text=ai_res.question,
        difficulty=ai_res.difficulty,
        expected_topics=topics_json,
        reasoning_summary=ai_res.reasoning_summary,
    )
    db.add(first_q)

    # Sync invitation status
    inv.interview_status = "ATTENDED"
    interview.ai_provider = ai_res.provider_used or ai_interviewer_service.provider_name
    interview.ai_model = ai_res.model_used or ai_interviewer_service.model_name
    db.commit()
    db.refresh(interview)
    db.refresh(first_q)

    q_resp = PublicQuestionResponse(
        question_id=first_q.id,
        question_index=first_q.question_index,
        category=first_q.category,
        question_text=first_q.question_text,
        is_final_topic=False,
    )

    return PublicInterviewSessionResponse(
        interview_id=interview.id,
        interview_status=interview.interview_status,
        current_step=1,
        total_steps=5,
        is_completed=False,
        candidate_name=app.name if app else "Candidate",
        domain=domain_name,
        current_question=q_resp,
        answers_submitted=0,
        message="Interview session started. Please answer Question 1.",
    )


async def get_interview_session(db: Session, token: str) -> PublicInterviewSessionResponse:
    """
    Returns current active session state and question for the candidate without mutating state.
    """
    return await start_or_resume_interview(db, token)


async def submit_interview_answer(
    db: Session,
    token: str,
    question_id: int,
    answer_text: Optional[str] = None,
    audio_bytes: Optional[bytes] = None,
    audio_filename: Optional[str] = None,
    audio_mime_type: Optional[str] = None,
    duration_seconds: Optional[int] = None,
) -> PublicSubmitAnswerResponse:
    """
    Submits candidate audio/text answer for the current question:
    1. Validates token, ownership, sequence, constraints.
    2. Persists audio safely via storage abstraction.
    3. Runs Speech-to-Text to obtain transcript.
    4. Evaluates answer quality against the 100-point rubric with AIEvaluatorService.
    5. Generates next AI question (or calculates overall interview score if Question 5).
    """
    clean_token = token.strip()
    inv = db.query(CandidateInvitation).filter(CandidateInvitation.interview_token == clean_token).first()
    if not inv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid or unrecognized interview token."
        )

    if _is_expired(inv.token_expires_at):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This interview link has expired."
        )

    interview = (
        db.query(Interview)
        .filter(Interview.invitation_id == inv.id)
        .order_by(desc(Interview.id))
        .first()
    )

    if not interview:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active interview session found. Please start the interview first."
        )

    if interview.interview_status == "COMPLETED":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This interview session is already completed and cannot accept further answers."
        )

    # Verify target question exists and belongs to this interview
    question = db.query(InterviewQuestion).filter(InterviewQuestion.id == question_id).first()
    if not question or question.interview_id != interview.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Question does not belong to your authorized interview session."
        )

    # Enforce strict sequential question progression
    if question.question_index != interview.current_step:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Out-of-order submission. You are currently on Question #{interview.current_step}."
        )

    now = datetime.now(timezone.utc)
    app = inv.application
    proj = inv.project
    domain_name = proj.domain if proj else (app.expertise if app else "Technical Training")

    # Audio & STT Processing
    storage_key = None
    stored_mime = audio_mime_type or "audio/webm"
    stored_size = len(audio_bytes) if audio_bytes else None
    transcript_text = None
    stt_provider_name = "mock"
    stt_model_name = "mock-stt-v1"

    if audio_bytes and len(audio_bytes) > 0:
        # Validate and Save audio file
        try:
            stt_service.validate_audio_payload(audio_bytes, stored_mime)
            storage_key = audio_storage.save_audio(
                filename=audio_filename or f"answer_{question.question_index}.webm",
                audio_bytes=audio_bytes,
                mime_type=stored_mime,
            )
        except STTValidationError as exc:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
        except Exception as exc:
            logger.error(f"Audio storage failed: {exc}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to securely store audio recording."
            )

        # Transcribe audio via STT Service
        try:
            stt_res: STTResult = await stt_service.transcribe(
                audio_bytes=audio_bytes,
                mime_type=stored_mime,
                context_prompt=f"Domain: {domain_name}. Category: {question.category}. Question: {question.question_text}",
            )
            transcript_text = stt_res.transcript
            stt_provider_name = stt_res.provider
            stt_model_name = stt_res.model
        except STTException as exc:
            # Mark STT failed on interview
            interview.stt_status = "FAILED"
            db.commit()
            logger.error(f"Speech-to-text processing failed: {exc}")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Speech-to-text transcription service unavailable. Please try submitting again."
            ) from exc

    elif answer_text and answer_text.strip():
        # Text answer submission (fallback / programmatic testing)
        transcript_text = answer_text.strip()
    else:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Answer audio or transcript text cannot be empty."
        )

    # Save or update candidate answer
    existing_answer = db.query(InterviewAnswer).filter(InterviewAnswer.question_id == question.id).first()
    if existing_answer:
        answer_record = existing_answer
        answer_record.audio_storage_key = storage_key or existing_answer.audio_storage_key
        answer_record.audio_mime_type = stored_mime
        answer_record.audio_size_bytes = stored_size or existing_answer.audio_size_bytes
        answer_record.transcript = transcript_text
        answer_record.transcript_status = "COMPLETED"
        answer_record.transcript_provider = stt_provider_name
        answer_record.transcript_model = stt_model_name
        answer_record.transcribed_at = now
        answer_record.duration_seconds = duration_seconds
        answer_record.answered_at = now
    else:
        answer_record = InterviewAnswer(
            interview_id=interview.id,
            question_id=question.id,
            audio_filename=audio_filename,
            audio_storage_key=storage_key,
            audio_mime_type=stored_mime,
            audio_size_bytes=stored_size,
            transcript=transcript_text,
            transcript_status="COMPLETED",
            transcript_provider=stt_provider_name,
            transcript_model=stt_model_name,
            transcribed_at=now,
            duration_seconds=duration_seconds,
            answered_at=now,
        )
        db.add(answer_record)

    db.flush()

    # Perform Answer Evaluation via AIEvaluatorService
    expected_topics_list = _parse_json_list(question.expected_topics)
    eval_context = EvaluationContext(
        candidate_domain=domain_name,
        project_name=proj.name if proj else "Trainer Assessment",
        question_index=question.question_index,
        question_type=question.category,
        question_text=question.question_text,
        transcript=transcript_text,
        expected_topics=expected_topics_list,
    )

    try:
        eval_res: AnswerEvaluationResponse = await ai_evaluator_service.evaluate_answer(eval_context)
    except EvaluationException as exc:
        db.commit()
        logger.error(f"Answer evaluation failed for question #{question.question_index}: {exc}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Answer evaluation service temporarily unavailable. Please try again."
        ) from exc

    # Persist structured Answer Evaluation
    existing_eval = (
        db.query(InterviewAnswerEvaluation)
        .filter(InterviewAnswerEvaluation.interview_answer_id == answer_record.id)
        .first()
    )

    strengths_json = json.dumps(eval_res.strengths)
    improvements_json = json.dumps(eval_res.improvements)

    if existing_eval:
        existing_eval.technical_knowledge = eval_res.technical_knowledge
        existing_eval.accuracy = eval_res.accuracy
        existing_eval.problem_solving = eval_res.problem_solving
        existing_eval.communication = eval_res.communication
        existing_eval.teaching_ability = eval_res.teaching_ability
        existing_eval.topic_explanation = eval_res.topic_explanation
        existing_eval.total_score = eval_res.total_score
        existing_eval.feedback = eval_res.feedback
        existing_eval.strengths = strengths_json
        existing_eval.improvements = improvements_json
        existing_eval.evaluation_status = "COMPLETED"
        existing_eval.evaluation_provider = eval_res.provider_used or ai_evaluator_service.provider_name
        existing_eval.evaluation_model = eval_res.model_used or ai_evaluator_service.model_name
        existing_eval.prompt_version = EVALUATOR_PROMPT_VERSION
    else:
        answer_eval = InterviewAnswerEvaluation(
            interview_answer_id=answer_record.id,
            technical_knowledge=eval_res.technical_knowledge,
            accuracy=eval_res.accuracy,
            problem_solving=eval_res.problem_solving,
            communication=eval_res.communication,
            teaching_ability=eval_res.teaching_ability,
            topic_explanation=eval_res.topic_explanation,
            total_score=eval_res.total_score,
            feedback=eval_res.feedback,
            strengths=strengths_json,
            improvements=improvements_json,
            evaluation_status="COMPLETED",
            evaluation_provider=eval_res.provider_used or ai_evaluator_service.provider_name,
            evaluation_model=eval_res.model_used or ai_evaluator_service.model_name,
            prompt_version=EVALUATOR_PROMPT_VERSION,
            created_at=now,
        )
        db.add(answer_eval)

    db.flush()

    # State Machine Progression
    if interview.current_step < interview.total_steps:
        next_step = interview.current_step + 1

        # Check if next question was already generated
        next_q = (
            db.query(InterviewQuestion)
            .filter(
                InterviewQuestion.interview_id == interview.id,
                InterviewQuestion.question_index == next_step
            )
            .first()
        )

        if not next_q:
            past_qs = (
                db.query(InterviewQuestion)
                .filter(InterviewQuestion.interview_id == interview.id)
                .order_by(InterviewQuestion.question_index)
                .all()
            )
            prev_questions = []
            prev_answers = []
            for pq in past_qs:
                prev_questions.append({"category": pq.category, "text": pq.question_text})
                ans_val = transcript_text if pq.id == question.id else (pq.answer.transcript if pq.answer else "")
                prev_answers.append({"text": ans_val})

            context = InterviewContext(
                candidate_name=app.name if app else "Candidate",
                domain=domain_name,
                project_name=proj.name if proj else "Trainer Assessment",
                question_number=next_step,
                total_questions=interview.total_steps,
                previous_questions=prev_questions,
                previous_answers=prev_answers,
            )

            try:
                ai_res = await ai_interviewer_service.generate_question(context)
            except AIProviderException as exc:
                db.commit()
                logger.error(f"Failed to generate next question #{next_step} with AI: {exc}")
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="Unable to generate the next interview question. Please try again."
                ) from exc

            q_type = "TOPIC_EXPLANATION" if next_step == interview.total_steps else ai_res.question_type
            topics_json = json.dumps(ai_res.expected_topics) if ai_res.expected_topics else None
            next_q = InterviewQuestion(
                interview_id=interview.id,
                question_index=next_step,
                category=q_type,
                question_text=ai_res.question,
                difficulty=ai_res.difficulty,
                expected_topics=topics_json,
                reasoning_summary=ai_res.reasoning_summary,
            )
            db.add(next_q)
            interview.ai_provider = ai_res.provider_used or interview.ai_provider or ai_interviewer_service.provider_name
            interview.ai_model = ai_res.model_used or interview.ai_model or ai_interviewer_service.model_name

        # Advance interview state
        interview.current_step = next_step
        if next_step == interview.total_steps:
            interview.interview_status = "TOPIC_EXPLANATION"
        else:
            interview.interview_status = "IN_PROGRESS"

        db.commit()
        db.refresh(interview)
        db.refresh(next_q)

        next_q_resp = PublicQuestionResponse(
            question_id=next_q.id,
            question_index=next_q.question_index,
            category=next_q.category,
            question_text=next_q.question_text,
            is_final_topic=(next_q.category == "TOPIC_EXPLANATION" or next_q.question_index == interview.total_steps),
        )

        return PublicSubmitAnswerResponse(
            success=True,
            question_index=question.question_index,
            next_question_index=next_step,
            is_completed=False,
            interview_status=interview.interview_status,
            message="Answer recorded and evaluated successfully.",
            next_question=next_q_resp,
        )

    else:
        # Final Question (Question 5) Answered -> Calculate Aggregate Interview Score & Complete
        all_evals = (
            db.query(InterviewAnswerEvaluation)
            .join(InterviewAnswer, InterviewAnswerEvaluation.interview_answer_id == InterviewAnswer.id)
            .filter(InterviewAnswer.interview_id == interview.id)
            .all()
        )

        eval_count = len(all_evals)
        if eval_count == 0:
            avg_score = 0
            avg_tech = avg_acc = avg_prob = avg_comm = avg_teach = avg_topic = 0
        else:
            avg_score = round(sum(e.total_score for e in all_evals) / float(eval_count))
            avg_tech = round(sum(e.technical_knowledge for e in all_evals) / float(eval_count))
            avg_acc = round(sum(e.accuracy for e in all_evals) / float(eval_count))
            avg_prob = round(sum(e.problem_solving for e in all_evals) / float(eval_count))
            avg_comm = round(sum(e.communication for e in all_evals) / float(eval_count))
            avg_teach = round(sum(e.teaching_ability for e in all_evals) / float(eval_count))
            avg_topic = round(sum(e.topic_explanation for e in all_evals) / float(eval_count))

        # Aggregate strengths & improvements
        all_strengths = []
        all_improvements = []
        for e in all_evals:
            all_strengths.extend(_parse_json_list(e.strengths))
            all_improvements.extend(_parse_json_list(e.improvements))

        summary_text = (
            f"Comprehensive 5-question technical trainer evaluation for {domain_name}. "
            f"Overall demonstrated mastery score: {avg_score}/100."
        )

        # Save or update interview-level InterviewEvaluation
        existing_overall = db.query(InterviewEvaluation).filter(InterviewEvaluation.interview_id == interview.id).first()
        if existing_overall:
            existing_overall.technical_knowledge = avg_tech
            existing_overall.accuracy = avg_acc
            existing_overall.problem_solving = avg_prob
            existing_overall.communication = avg_comm
            existing_overall.teaching_ability = avg_teach
            existing_overall.topic_explanation = avg_topic
            existing_overall.total_score = avg_score
            existing_overall.evaluation_status = "COMPLETED"
            existing_overall.evaluation_summary = summary_text
            existing_overall.strengths = json.dumps(list(dict.fromkeys(all_strengths))[:6])
            existing_overall.improvements = json.dumps(list(dict.fromkeys(all_improvements))[:4])
            existing_overall.evaluation_provider = eval_res.provider_used or ai_evaluator_service.provider_name
            existing_overall.evaluation_model = eval_res.model_used or ai_evaluator_service.model_name
            existing_overall.prompt_version = EVALUATOR_PROMPT_VERSION
            existing_overall.evaluated_at = now
        else:
            new_overall = InterviewEvaluation(
                interview_id=interview.id,
                technical_knowledge=avg_tech,
                accuracy=avg_acc,
                problem_solving=avg_prob,
                communication=avg_comm,
                teaching_ability=avg_teach,
                topic_explanation=avg_topic,
                total_score=avg_score,
                evaluation_status="COMPLETED",
                evaluation_summary=summary_text,
                strengths=json.dumps(list(dict.fromkeys(all_strengths))[:6]),
                improvements=json.dumps(list(dict.fromkeys(all_improvements))[:4]),
                raw_feedback=summary_text,
                evaluation_provider=eval_res.provider_used or ai_evaluator_service.provider_name,
                evaluation_model=eval_res.model_used or ai_evaluator_service.model_name,
                prompt_version=EVALUATOR_PROMPT_VERSION,
                evaluated_at=now,
            )
            db.add(new_overall)

        # Denormalize score onto interview model
        interview.total_score = avg_score
        interview.technical_knowledge_score = avg_tech
        interview.accuracy_score = avg_acc
        interview.problem_solving_score = avg_prob
        interview.communication_score = avg_comm
        interview.teaching_ability_score = avg_teach
        interview.topic_explanation_score = avg_topic

        interview.stt_status = "COMPLETED"
        interview.evaluation_status = "COMPLETED"
        interview.evaluation_summary = summary_text
        interview.interview_status = "COMPLETED"
        interview.completed_at = now
        inv.interview_status = "EVALUATED"

        db.commit()
        db.refresh(interview)

        return PublicSubmitAnswerResponse(
            success=True,
            question_index=question.question_index,
            next_question_index=None,
            is_completed=True,
            interview_status="COMPLETED",
            message="All questions completed. Interview has been successfully evaluated and submitted.",
            next_question=None,
        )


def get_answer_audio_file(
    db: Session,
    interview_id: int,
    question_id: int,
    token: Optional[str] = None,
    is_admin: bool = False,
) -> Tuple[bytes, str, str]:
    """
    Authorized audio file retrieval for candidates (via secure interview token) or admins.
    Returns (audio_bytes, mime_type, filename).
    """
    interview = db.query(Interview).filter(Interview.id == interview_id).first()
    if not interview:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Interview not found.")

    if not is_admin:
        # Candidate security check
        if not token:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication token required.")
        inv = db.query(CandidateInvitation).filter(CandidateInvitation.interview_token == token.strip()).first()
        if not inv or inv.id != interview.invitation_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Unauthorized access to interview audio.")

    answer = (
        db.query(InterviewAnswer)
        .filter(
            InterviewAnswer.interview_id == interview_id,
            InterviewAnswer.question_id == question_id
        )
        .first()
    )
    if not answer or not answer.audio_storage_key:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Audio recording not available for this question.")

    audio_res = audio_storage.get_audio(answer.audio_storage_key)
    if not audio_res:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Audio file not found in storage.")

    audio_bytes, mime_type = audio_res
    filename = answer.audio_filename or f"interview_{interview_id}_q{question_id}.webm"
    return audio_bytes, mime_type, filename


# =====================================================================
# ADMIN INTERVIEW SERVICE METHODS (PHASE 5)
# =====================================================================

def get_admin_interviews(
    db: Session,
    page: int = 1,
    page_size: int = 15,
    status_filter: Optional[str] = None,
    search: Optional[str] = None,
) -> AdminInterviewListResponse:
    """Lists interviews for admin management with STT and evaluation status."""
    query = (
        db.query(Interview)
        .join(Application, Interview.application_id == Application.id)
        .outerjoin(Project, Interview.project_id == Project.id)
    )

    if status_filter and status_filter.upper() != "ALL":
        query = query.filter(Interview.interview_status == status_filter.upper().strip())

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Application.name.ilike(term),
                Application.email.ilike(term),
                Project.name.ilike(term),
                Project.domain.ilike(term),
            )
        )

    total = query.count()
    total_pages = max(1, (total + page_size - 1) // page_size)
    offset = (page - 1) * page_size

    interviews = (
        query.order_by(desc(Interview.created_at))
        .offset(offset)
        .limit(page_size)
        .all()
    )

    items = []
    for it in interviews:
        app = it.application
        proj = it.project
        items.append(
            AdminInterviewListItem(
                id=it.id,
                invitation_id=it.invitation_id,
                application_id=it.application_id,
                candidate_name=app.name if app else "Candidate",
                candidate_email=app.email if app else "—",
                project_name=proj.name if proj else "Trainer Engagement",
                domain=proj.domain if proj else (app.expertise if app else "Technical"),
                interview_status=it.interview_status,
                stt_status=it.stt_status or "PENDING",
                evaluation_status=it.evaluation_status or "PENDING",
                total_score=it.total_score,
                current_step=it.current_step,
                total_steps=it.total_steps,
                started_at=it.started_at,
                completed_at=it.completed_at,
                created_at=it.created_at,
            )
        )

    return AdminInterviewListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


def get_admin_interview_detail(db: Session, interview_id: int) -> AdminInterviewDetailResponse:
    """
    Returns full interview questions, candidate audio availability, transcript, per-question evaluation scores,
    and overall rubric aggregation for administrator review.
    """
    it = db.query(Interview).filter(Interview.id == interview_id).first()
    if not it:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Interview #{interview_id} not found."
        )

    app = it.application
    proj = it.project

    q_items: List[AdminInterviewQuestionItem] = []
    questions = (
        db.query(InterviewQuestion)
        .filter(InterviewQuestion.interview_id == it.id)
        .order_by(InterviewQuestion.question_index)
        .all()
    )

    for q in questions:
        ans = q.answer
        eval_item = None
        has_audio = False
        storage_key = None
        audio_mime = None
        transcript_val = None
        transcript_stat = "PENDING"

        if ans:
            has_audio = bool(ans.audio_storage_key)
            storage_key = ans.audio_storage_key
            audio_mime = ans.audio_mime_type
            transcript_val = ans.transcript
            transcript_stat = ans.transcript_status or "COMPLETED"

            if ans.evaluation:
                ae = ans.evaluation
                eval_item = AdminInterviewAnswerEvaluationItem(
                    technical_knowledge=ae.technical_knowledge,
                    accuracy=ae.accuracy,
                    problem_solving=ae.problem_solving,
                    communication=ae.communication,
                    teaching_ability=ae.teaching_ability,
                    topic_explanation=ae.topic_explanation,
                    total_score=ae.total_score,
                    feedback=ae.feedback,
                    strengths=_parse_json_list(ae.strengths),
                    improvements=_parse_json_list(ae.improvements),
                    evaluation_status=ae.evaluation_status,
                    evaluation_provider=ae.evaluation_provider,
                    evaluation_model=ae.evaluation_model,
                    prompt_version=ae.prompt_version,
                )

        q_items.append(
            AdminInterviewQuestionItem(
                question_id=q.id,
                question_index=q.question_index,
                category=q.category,
                question_text=q.question_text,
                difficulty=q.difficulty or "MEDIUM",
                expected_topics=_parse_json_list(q.expected_topics),
                reasoning_summary=q.reasoning_summary,
                has_audio=has_audio,
                audio_storage_key=storage_key,
                audio_mime_type=audio_mime,
                transcript=transcript_val,
                transcript_status=transcript_stat,
                answer_text=transcript_val,
                answered_at=ans.answered_at if ans else None,
                duration_seconds=ans.duration_seconds if ans else None,
                evaluation=eval_item,
            )
        )

    # Overall evaluation
    overall_eval = None
    if it.evaluation:
        oe = it.evaluation
        overall_eval = AdminInterviewOverallEvaluation(
            technical_knowledge=oe.technical_knowledge,
            accuracy=oe.accuracy,
            problem_solving=oe.problem_solving,
            communication=oe.communication,
            teaching_ability=oe.teaching_ability,
            topic_explanation=oe.topic_explanation,
            total_score=oe.total_score,
            evaluation_status=oe.evaluation_status,
            evaluation_summary=oe.evaluation_summary,
            strengths=_parse_json_list(oe.strengths),
            improvements=_parse_json_list(oe.improvements),
            evaluation_provider=oe.evaluation_provider,
            evaluation_model=oe.evaluation_model,
            prompt_version=oe.prompt_version,
            evaluated_at=oe.evaluated_at,
        )

    return AdminInterviewDetailResponse(
        id=it.id,
        invitation_id=it.invitation_id,
        application_id=it.application_id,
        project_id=it.project_id,
        candidate_name=app.name if app else "Candidate",
        candidate_email=app.email if app else "—",
        candidate_phone=app.phone if app else "—",
        project_name=proj.name if proj else "Trainer Engagement",
        domain=proj.domain if proj else (app.expertise if app else "Technical"),
        interview_status=it.interview_status,
        current_step=it.current_step,
        total_steps=it.total_steps,
        stt_status=it.stt_status or "PENDING",
        evaluation_status=it.evaluation_status or "PENDING",
        ai_provider=it.ai_provider or "mock",
        ai_model=it.ai_model,
        prompt_version=it.prompt_version or "v1",
        total_score=it.total_score,
        technical_knowledge_score=it.technical_knowledge_score,
        accuracy_score=it.accuracy_score,
        problem_solving_score=it.problem_solving_score,
        communication_score=it.communication_score,
        teaching_ability_score=it.teaching_ability_score,
        topic_explanation_score=it.topic_explanation_score,
        started_at=it.started_at,
        completed_at=it.completed_at,
        created_at=it.created_at,
        updated_at=it.updated_at,
        questions=q_items,
        overall_evaluation=overall_eval,
    )
