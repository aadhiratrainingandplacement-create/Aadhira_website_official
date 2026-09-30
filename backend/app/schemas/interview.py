from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, ConfigDict, Field


# ==========================================
# PUBLIC CANDIDATE INTERVIEW SCHEMAS
# ==========================================

class PublicQuestionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    question_id: int
    question_index: int
    category: str
    question_text: str
    is_final_topic: bool = False


class PublicInterviewVerifyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    valid: bool
    is_expired: bool
    can_start: bool
    interview_status: str
    candidate_name: str
    project_name: Optional[str] = None
    domain: str
    total_questions: int
    current_step: int
    message: str
    expires_at: Optional[datetime] = None


class PublicInterviewStartRequest(BaseModel):
    token: str = Field(..., description="Secure interview token")


class PublicInterviewSessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    interview_id: int
    interview_status: str
    current_step: int
    total_steps: int
    is_completed: bool
    candidate_name: str
    domain: str
    current_question: Optional[PublicQuestionResponse] = None
    answers_submitted: int
    message: Optional[str] = None


class PublicSubmitAnswerRequest(BaseModel):
    token: str = Field(..., description="Secure interview token")
    question_id: int = Field(..., description="ID of the question being answered")
    answer_text: Optional[str] = Field(default=None, description="Candidate response text (fallback if direct text submission)")
    duration_seconds: Optional[int] = Field(default=None, description="Time spent answering in seconds")


class PublicSubmitAnswerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    success: bool
    question_index: int
    next_question_index: Optional[int] = None
    is_completed: bool
    interview_status: str
    message: str
    next_question: Optional[PublicQuestionResponse] = None


# ==========================================
# ADMIN INTERVIEW MANAGEMENT SCHEMAS (PHASE 5)
# ==========================================

class AdminInterviewAnswerEvaluationItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    technical_knowledge: int = Field(..., description="Technical Knowledge (Max 25)")
    accuracy: int = Field(..., description="Accuracy (Max 15)")
    problem_solving: int = Field(..., description="Problem Solving (Max 15)")
    communication: int = Field(..., description="Communication (Max 15)")
    teaching_ability: int = Field(..., description="Teaching Ability (Max 15)")
    topic_explanation: int = Field(..., description="Topic Explanation (Max 15)")
    total_score: int = Field(..., description="Total Score for this answer (Max 100)")
    feedback: Optional[str] = None
    strengths: Optional[List[str]] = None
    improvements: Optional[List[str]] = None
    evaluation_status: str = "COMPLETED"
    evaluation_provider: Optional[str] = "mock"
    evaluation_model: Optional[str] = None
    prompt_version: Optional[str] = "v1"


class AdminInterviewQuestionItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    question_id: int
    question_index: int
    category: str
    question_text: str
    difficulty: Optional[str] = "MEDIUM"
    expected_topics: Optional[List[str]] = None
    reasoning_summary: Optional[str] = None

    # STT & Audio attributes
    has_audio: bool = False
    audio_storage_key: Optional[str] = None
    audio_mime_type: Optional[str] = None
    transcript: Optional[str] = None
    transcript_status: Optional[str] = "PENDING"

    answer_text: Optional[str] = None
    answered_at: Optional[datetime] = None
    duration_seconds: Optional[int] = None

    # Per-question evaluation
    evaluation: Optional[AdminInterviewAnswerEvaluationItem] = None


class AdminInterviewOverallEvaluation(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    technical_knowledge: int = 0
    accuracy: int = 0
    problem_solving: int = 0
    communication: int = 0
    teaching_ability: int = 0
    topic_explanation: int = 0
    total_score: int = 0
    evaluation_status: str = "COMPLETED"
    evaluation_summary: Optional[str] = None
    strengths: Optional[List[str]] = None
    improvements: Optional[List[str]] = None
    evaluation_provider: Optional[str] = "mock"
    evaluation_model: Optional[str] = None
    prompt_version: Optional[str] = "v1"
    evaluated_at: Optional[datetime] = None


class AdminInterviewDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    invitation_id: Optional[int] = None
    application_id: int
    project_id: Optional[int] = None

    candidate_name: str
    candidate_email: str
    candidate_phone: str
    project_name: Optional[str] = None
    domain: str

    interview_status: str
    current_step: int
    total_steps: int

    # Subsystem statuses
    stt_status: str = "PENDING"
    evaluation_status: str = "PENDING"

    # AI Interviewer Audit
    ai_provider: Optional[str] = "mock"
    ai_model: Optional[str] = None
    prompt_version: Optional[str] = "v1"

    # Denormalized aggregate score
    total_score: Optional[int] = None
    technical_knowledge_score: Optional[int] = None
    accuracy_score: Optional[int] = None
    problem_solving_score: Optional[int] = None
    communication_score: Optional[int] = None
    teaching_ability_score: Optional[int] = None
    topic_explanation_score: Optional[int] = None

    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    questions: List[AdminInterviewQuestionItem] = []
    overall_evaluation: Optional[AdminInterviewOverallEvaluation] = None
    evaluation_notice: Optional[str] = "Phase 5 AI Rubric Evaluation Active"
    audio_notice: Optional[str] = "Phase 5 Speech-to-Text Audio Recording Active"


class AdminInterviewListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    invitation_id: Optional[int] = None
    application_id: int
    candidate_name: str
    candidate_email: str
    project_name: Optional[str] = None
    domain: str
    interview_status: str
    stt_status: str = "PENDING"
    evaluation_status: str = "PENDING"
    total_score: Optional[int] = None
    current_step: int
    total_steps: int
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime


class AdminInterviewListResponse(BaseModel):
    items: List[AdminInterviewListItem]
    total: int
    page: int
    page_size: int
    total_pages: int
