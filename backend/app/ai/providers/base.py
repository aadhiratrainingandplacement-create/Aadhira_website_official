from abc import ABC, abstractmethod
from typing import List, Optional, Literal, Dict, Any
from pydantic import BaseModel, Field, field_validator


class AIProviderException(Exception):
    """Base exception for AI provider failures."""
    def __init__(self, message: str, provider: str = "unknown", details: Optional[str] = None):
        super().__init__(message)
        self.message = message
        self.provider = provider
        self.details = details


class AIProviderConfigError(AIProviderException):
    """Raised when provider configuration is missing or invalid."""
    pass


class AIProviderUnavailableError(AIProviderException):
    """Raised when AI service endpoint is unreachable or times out."""
    pass


class AIProviderResponseError(AIProviderException):
    """Raised when AI service returns invalid, unparsable or malformed output."""
    pass


class AIQuestionResponse(BaseModel):
    """
    Validated structured output format for AI-generated interview questions.
    """
    question: str = Field(..., min_length=5, max_length=1000, description="The interview question text")
    question_type: Literal[
        "INTRODUCTION",
        "TECHNICAL",
        "PRACTICAL",
        "COMMUNICATION",
        "TEACHING",
        "TOPIC_EXPLANATION"
    ] = Field(..., description="Category classification of the question")
    difficulty: Literal["EASY", "MEDIUM", "HARD"] = Field(default="MEDIUM", description="Question difficulty")
    expected_topics: List[str] = Field(default_factory=list, description="Key concepts candidate should address")
    reasoning_summary: Optional[str] = Field(default=None, description="Assessment rationale")
    provider_used: Optional[str] = Field(default=None, description="Actual provider that generated this question")
    model_used: Optional[str] = Field(default=None, description="Actual model that generated this question")

    @field_validator("question")
    @classmethod
    def clean_and_validate_question(cls, v: str) -> str:
        clean = v.strip()
        if not clean:
            raise ValueError("Question cannot be empty or whitespace.")
        # Strip surrounding quotes if present
        if (clean.startswith('"') and clean.endswith('"')) or (clean.startswith("'") and clean.endswith("'")):
            clean = clean[1:-1].strip()
        return clean


class InterviewContext(BaseModel):
    """
    Controlled context payload passed to AI providers for generating questions.
    Excludes sensitive applicant data, passwords, and tokens.
    """
    candidate_name: str
    domain: str
    project_name: Optional[str] = None
    question_number: int = Field(..., ge=1, le=10)
    total_questions: int = Field(default=5, ge=1, le=10)
    previous_questions: List[Dict[str, Any]] = Field(default_factory=list)
    previous_answers: List[Dict[str, Any]] = Field(default_factory=list)


class AIInterviewerProvider(ABC):
    """
    Abstract Base Class for interchangeable AI Interviewer providers.
    """
    provider_name: str = "base"
    model_name: str = "base-model"

    @abstractmethod
    async def generate_question(self, context: InterviewContext) -> AIQuestionResponse:
        """
        Generates a single structured interview question based on the provided context.
        Must return a validated AIQuestionResponse or raise an AIProviderException.
        """
        pass
