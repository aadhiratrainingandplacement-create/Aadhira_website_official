from abc import ABC, abstractmethod
from typing import List, Optional, Any
from pydantic import BaseModel, Field, model_validator


class EvaluationException(Exception):
    """Base exception for answer evaluation operations."""
    def __init__(self, message: str, provider: str = "unknown", details: Optional[str] = None):
        super().__init__(message)
        self.message = message
        self.provider = provider
        self.details = details


class EvaluationConfigError(EvaluationException):
    """Raised when evaluation provider configuration is missing or invalid."""
    pass


class EvaluationUnavailableError(EvaluationException):
    """Raised when evaluation service endpoint is unreachable or times out."""
    pass


class EvaluationResponseError(EvaluationException):
    """Raised when evaluation output fails parsing or schema constraints."""
    pass


class AnswerEvaluationResponse(BaseModel):
    """
    Validated structured evaluation result for an individual interview answer.
    Enforces strict 100-point rubric boundary constraints and mathematical total integrity.
    """
    technical_knowledge: int = Field(..., ge=0, le=25, description="Technical Knowledge (Max: 25)")
    accuracy: int = Field(..., ge=0, le=15, description="Accuracy (Max: 15)")
    problem_solving: int = Field(..., ge=0, le=15, description="Problem Solving (Max: 15)")
    communication: int = Field(..., ge=0, le=15, description="Communication (Max: 15)")
    teaching_ability: int = Field(..., ge=0, le=15, description="Teaching Ability (Max: 15)")
    topic_explanation: int = Field(..., ge=0, le=15, description="Topic Explanation (Max: 15)")
    total_score: Optional[int] = Field(default=None, ge=0, le=100, description="Total Rubric Score (Max: 100)")
    feedback: str = Field(..., min_length=5, description="Constructive qualitative assessment feedback")
    strengths: List[str] = Field(default_factory=list, description="Candidate strengths demonstrated in answer")
    improvements: List[str] = Field(default_factory=list, description="Actionable areas for improvement")
    provider_used: Optional[str] = Field(default=None, description="Actual provider that evaluated this answer")
    model_used: Optional[str] = Field(default=None, description="Actual model that evaluated this answer")

    @model_validator(mode="before")
    @classmethod
    def calculate_authoritative_total(cls, data: Any) -> Any:
        if isinstance(data, dict):
            try:
                tk = int(data.get("technical_knowledge", 0))
                acc = int(data.get("accuracy", 0))
                ps = int(data.get("problem_solving", 0))
                comm = int(data.get("communication", 0))
                teach = int(data.get("teaching_ability", 0))
                top = int(data.get("topic_explanation", 0))
                data["total_score"] = tk + acc + ps + comm + teach + top
            except Exception:
                pass
        return data


class EvaluationContext(BaseModel):
    """
    Controlled context payload for evaluating an answer transcript.
    """
    candidate_domain: str
    project_name: Optional[str] = None
    question_index: int = Field(..., ge=1, le=10)
    question_type: str
    question_text: str
    transcript: str = Field(..., min_length=1)
    expected_topics: List[str] = Field(default_factory=list)


class AnswerEvaluatorProvider(ABC):
    """
    Abstract Base Class for interchangeable AI Evaluator providers.
    """
    provider_name: str = "base"
    model_name: str = "base-model"

    @abstractmethod
    async def evaluate_answer(self, context: EvaluationContext) -> AnswerEvaluationResponse:
        """
        Evaluates a single answer transcript against the rubric and returns validated response.
        """
        pass
