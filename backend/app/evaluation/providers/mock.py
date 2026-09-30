from typing import Dict, Any
from app.evaluation.providers.base import (
    AnswerEvaluatorProvider,
    EvaluationContext,
    AnswerEvaluationResponse,
)

MOCK_SCORES_BY_INDEX: Dict[int, Dict[str, Any]] = {
    1: {
        "technical_knowledge": 21,
        "accuracy": 13,
        "problem_solving": 12,
        "communication": 14,
        "teaching_ability": 13,
        "topic_explanation": 12,
        "feedback": "Strong background introduction highlighting hands-on mentoring experience and solid communication pacing.",
        "strengths": ["Clear articulation of technical background", "Demonstrated passion for student training"],
        "improvements": ["Could briefly outline specific curriculum modules handled previously"],
    },
    2: {
        "technical_knowledge": 23,
        "accuracy": 14,
        "problem_solving": 13,
        "communication": 13,
        "teaching_ability": 12,
        "topic_explanation": 13,
        "feedback": "Accurate technical distinction between overloading and overriding with crisp explanation of runtime dynamic polymorphism.",
        "strengths": ["Precise technical vocabulary", "Correct JVM execution sequence"],
        "improvements": ["Could mention bytecode method invocation instructions (invokevirtual vs invokestatic)"],
    },
    3: {
        "technical_knowledge": 22,
        "accuracy": 13,
        "problem_solving": 14,
        "communication": 13,
        "teaching_ability": 13,
        "topic_explanation": 13,
        "feedback": "Excellent practical troubleshooting scenario demonstrating real-world debugging of database connection starvation.",
        "strengths": ["Clear root cause analysis", "Proper application of try-with-resources resource management"],
        "improvements": ["Could mention database pool monitoring tools and alerts"],
    },
    4: {
        "technical_knowledge": 21,
        "accuracy": 13,
        "problem_solving": 12,
        "communication": 14,
        "teaching_ability": 14,
        "topic_explanation": 13,
        "feedback": "Effective instructional methodology using beginner-friendly analogies to explain abstract concepts.",
        "strengths": ["Relatable real-world analogies", "Clear conceptual progression from concept to code"],
        "improvements": ["Could suggest interactive live-coding checkpoint exercises for the classroom"],
    },
    5: {
        "technical_knowledge": 23,
        "accuracy": 14,
        "problem_solving": 13,
        "communication": 14,
        "teaching_ability": 14,
        "topic_explanation": 14,
        "feedback": "Outstanding topic explanation masterclass. Delivered a structured, engaging, and technically rigorous classroom breakdown.",
        "strengths": ["Comprehensive coverage of core exception hierarchies", "Engaging lecture structure and student pacing"],
        "improvements": ["Could incorporate a quick memory model diagram representation"],
    },
}


class MockEvaluator(AnswerEvaluatorProvider):
    """
    Deterministic answer evaluator for offline development and automated testing.
    Produces predictable scores within the fixed 100-point rubric.
    """
    provider_name: str = "mock"
    model_name: str = "mock-evaluator-v1"

    async def evaluate_answer(self, context: EvaluationContext) -> AnswerEvaluationResponse:
        idx = max(1, min(context.question_index, 5))
        data = MOCK_SCORES_BY_INDEX.get(idx, MOCK_SCORES_BY_INDEX[1])

        # Recalculate total accurately
        calculated_total = (
            data["technical_knowledge"] +
            data["accuracy"] +
            data["problem_solving"] +
            data["communication"] +
            data["teaching_ability"] +
            data["topic_explanation"]
        )

        return AnswerEvaluationResponse(
            technical_knowledge=data["technical_knowledge"],
            accuracy=data["accuracy"],
            problem_solving=data["problem_solving"],
            communication=data["communication"],
            teaching_ability=data["teaching_ability"],
            topic_explanation=data["topic_explanation"],
            total_score=calculated_total,
            feedback=data["feedback"],
            strengths=data["strengths"],
            improvements=data["improvements"],
        )
