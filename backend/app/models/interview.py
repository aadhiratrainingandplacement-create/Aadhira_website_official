from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class Interview(Base):
    __tablename__ = "interviews"

    id = Column(Integer, primary_key=True, index=True)
    invitation_id = Column(Integer, ForeignKey("candidate_invitations.id", ondelete="CASCADE"), nullable=True, index=True)
    application_id = Column(Integer, ForeignKey("applications.id", ondelete="CASCADE"), nullable=False, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="SET NULL"), nullable=True, index=True)

    # State flow: CREATED -> STARTED -> QUESTIONING -> TOPIC_EXPLANATION -> EVALUATING -> COMPLETED / ATTENDED / EVALUATED / NO_SHOW
    interview_status = Column(String(50), default="CREATED", index=True, nullable=False)
    current_step = Column(Integer, default=0, nullable=False)
    total_steps = Column(Integer, default=5, nullable=False)

    # Subsystem Status Separation (Phase 5)
    stt_status = Column(String(50), default="PENDING", index=True, nullable=False)  # PENDING, PROCESSING, COMPLETED, FAILED
    evaluation_status = Column(String(50), default="PENDING", index=True, nullable=False)  # PENDING, PROCESSING, COMPLETED, FAILED
    evaluation_summary = Column(Text, nullable=True)

    # AI Audit Metadata (Phase 4)
    ai_provider = Column(String(50), nullable=True, default="mock")
    ai_model = Column(String(100), nullable=True)
    prompt_version = Column(String(20), nullable=True, default="v1")

    # Denormalized Rubric Scores for fast query & tiebreaker ranking
    # Technical Knowledge: 25, Accuracy: 15, Problem Solving: 15, Communication: 15, Teaching Ability: 15, Topic Explanation: 15 (Total: 100)
    total_score = Column(Integer, nullable=True, index=True)
    technical_knowledge_score = Column(Integer, nullable=True)
    accuracy_score = Column(Integer, nullable=True)
    problem_solving_score = Column(Integer, nullable=True)
    communication_score = Column(Integer, nullable=True)
    teaching_ability_score = Column(Integer, nullable=True)
    topic_explanation_score = Column(Integer, nullable=True)

    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships
    invitation = relationship("CandidateInvitation", back_populates="interviews")
    application = relationship("Application", back_populates="interviews")
    project = relationship("Project")
    questions = relationship("InterviewQuestion", back_populates="interview", cascade="all, delete-orphan", order_by="InterviewQuestion.question_index")
    evaluation = relationship("InterviewEvaluation", back_populates="interview", uselist=False, cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Interview #{self.id} for App #{self.application_id} - Status: {self.interview_status}>"


class InterviewQuestion(Base):
    __tablename__ = "interview_questions"

    id = Column(Integer, primary_key=True, index=True)
    interview_id = Column(Integer, ForeignKey("interviews.id", ondelete="CASCADE"), nullable=False, index=True)
    question_index = Column(Integer, nullable=False)
    category = Column(String(50), nullable=False, default="TECHNICAL")  # INTRODUCTION, TECHNICAL, PRACTICAL, COMMUNICATION, TEACHING, TOPIC_EXPLANATION
    question_text = Column(Text, nullable=False)
    difficulty = Column(String(20), nullable=True, default="MEDIUM")
    expected_topics = Column(Text, nullable=True)  # JSON or comma separated string
    reasoning_summary = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    interview = relationship("Interview", back_populates="questions")
    answer = relationship("InterviewAnswer", back_populates="question", uselist=False, cascade="all, delete-orphan")


class InterviewAnswer(Base):
    __tablename__ = "interview_answers"

    id = Column(Integer, primary_key=True, index=True)
    interview_id = Column(Integer, ForeignKey("interviews.id", ondelete="CASCADE"), nullable=False, index=True)
    question_id = Column(Integer, ForeignKey("interview_questions.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    
    # Audio metadata
    audio_filename = Column(String(255), nullable=True)
    audio_storage_key = Column(String(255), nullable=True)
    audio_mime_type = Column(String(100), nullable=True)
    audio_size_bytes = Column(Integer, nullable=True)
    duration_seconds = Column(Integer, nullable=True)

    # Transcript metadata
    transcript = Column(Text, nullable=True)
    transcript_status = Column(String(50), default="PENDING", index=True, nullable=False)  # PENDING, PROCESSING, COMPLETED, FAILED
    transcript_provider = Column(String(50), nullable=True)
    transcript_model = Column(String(100), nullable=True)
    transcribed_at = Column(DateTime(timezone=True), nullable=True)

    answered_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    question = relationship("InterviewQuestion", back_populates="answer")
    evaluation = relationship("InterviewAnswerEvaluation", back_populates="answer", uselist=False, cascade="all, delete-orphan")


class InterviewAnswerEvaluation(Base):
    __tablename__ = "interview_answer_evaluations"

    id = Column(Integer, primary_key=True, index=True)
    interview_answer_id = Column(Integer, ForeignKey("interview_answers.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)

    technical_knowledge = Column(Integer, nullable=False, default=0)
    accuracy = Column(Integer, nullable=False, default=0)
    problem_solving = Column(Integer, nullable=False, default=0)
    communication = Column(Integer, nullable=False, default=0)
    teaching_ability = Column(Integer, nullable=False, default=0)
    topic_explanation = Column(Integer, nullable=False, default=0)
    total_score = Column(Integer, nullable=False, default=0, index=True)

    feedback = Column(Text, nullable=True)
    strengths = Column(Text, nullable=True)  # JSON array string
    improvements = Column(Text, nullable=True)  # JSON array string

    evaluation_status = Column(String(50), default="COMPLETED", nullable=False)  # PENDING, PROCESSING, COMPLETED, FAILED
    evaluation_provider = Column(String(50), nullable=True, default="mock")
    evaluation_model = Column(String(100), nullable=True)
    prompt_version = Column(String(20), nullable=True, default="v1")

    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    answer = relationship("InterviewAnswer", back_populates="evaluation")


class InterviewEvaluation(Base):
    __tablename__ = "interview_evaluations"

    id = Column(Integer, primary_key=True, index=True)
    interview_id = Column(Integer, ForeignKey("interviews.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)

    technical_knowledge = Column(Integer, nullable=False, default=0)
    accuracy = Column(Integer, nullable=False, default=0)
    problem_solving = Column(Integer, nullable=False, default=0)
    communication = Column(Integer, nullable=False, default=0)
    teaching_ability = Column(Integer, nullable=False, default=0)
    topic_explanation = Column(Integer, nullable=False, default=0)
    total_score = Column(Integer, nullable=False, default=0, index=True)

    evaluation_status = Column(String(50), default="COMPLETED", nullable=False)  # PENDING, PROCESSING, COMPLETED, FAILED
    evaluation_summary = Column(Text, nullable=True)
    strengths = Column(Text, nullable=True)  # JSON array string
    improvements = Column(Text, nullable=True)  # JSON array string
    raw_feedback = Column(Text, nullable=True)

    evaluation_provider = Column(String(50), nullable=True, default="mock")
    evaluation_model = Column(String(100), nullable=True)
    prompt_version = Column(String(20), nullable=True, default="v1")

    evaluated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    interview = relationship("Interview", back_populates="evaluation")
