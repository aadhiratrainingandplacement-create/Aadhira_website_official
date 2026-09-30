from typing import Dict, List, Any
from app.ai.providers.base import AIInterviewerProvider, InterviewContext, AIQuestionResponse

MOCK_DOMAIN_QUESTIONS: Dict[str, List[Dict[str, Any]]] = {
    "java": [
        {
            "question": "Tell us briefly about your technical experience with Java and enterprise frameworks, and what motivates you to train engineering students.",
            "question_type": "INTRODUCTION",
            "difficulty": "EASY",
            "expected_topics": ["Java Experience", "Projects", "Teaching Motivation"],
            "reasoning_summary": "Initial background and trainer communication check",
        },
        {
            "question": "What is the key difference between method overloading and method overriding in Java, and how does the JVM handle runtime polymorphism?",
            "question_type": "TECHNICAL",
            "difficulty": "MEDIUM",
            "expected_topics": ["Overloading vs Overriding", "Compile-time vs Runtime Polymorphism", "JVM Method Resolution"],
            "reasoning_summary": "Core OOP and Java runtime architecture evaluation",
        },
        {
            "question": "Describe a practical production scenario where improper exception handling or unclosed database connections caused issues, and how you resolved it.",
            "question_type": "PRACTICAL",
            "difficulty": "MEDIUM",
            "expected_topics": ["Resource Leaks", "Try-with-resources", "Connection Pooling", "Error Handling"],
            "reasoning_summary": "Practical troubleshooting and enterprise production experience",
        },
        {
            "question": "How would you explain the difference between an Interface and an Abstract Class to a beginner student who is writing object-oriented code for the first time?",
            "question_type": "TEACHING",
            "difficulty": "MEDIUM",
            "expected_topics": ["Pedagogy", "Clear Analogies", "Multiple Inheritance", "Default Methods"],
            "reasoning_summary": "Pedagogical clarity and conceptual breakdown for beginner learners",
        },
        {
            "question": "Explain Java Exception Handling, including checked vs unchecked exceptions and best practices, as if you were delivering a 10-minute masterclass to a classroom of undergraduate engineering students.",
            "question_type": "TOPIC_EXPLANATION",
            "difficulty": "HARD",
            "expected_topics": ["Checked vs Unchecked", "Try-Catch-Finally", "Custom Exceptions", "Classroom Delivery"],
            "reasoning_summary": "Comprehensive teaching simulation and technical mastery demonstration",
        },
    ],
    "python": [
        {
            "question": "Tell us about your background with Python development, key libraries you frequently use, and your experience mentoring junior developers.",
            "question_type": "INTRODUCTION",
            "difficulty": "EASY",
            "expected_topics": ["Python Background", "Ecosystem", "Mentorship"],
            "reasoning_summary": "Candidate profile and experience overview",
        },
        {
            "question": "How does Python handle memory management and garbage collection, and what are the implications of mutable versus immutable default arguments in functions?",
            "question_type": "TECHNICAL",
            "difficulty": "MEDIUM",
            "expected_topics": ["Reference Counting", "Cyclic GC", "Mutable Default Pitfall"],
            "reasoning_summary": "Deep Python internals and common pitfalls",
        },
        {
            "question": "Explain how Python generators and the 'yield' keyword help optimize memory usage when processing large-scale datasets.",
            "question_type": "PRACTICAL",
            "difficulty": "MEDIUM",
            "expected_topics": ["Generators", "Iterators", "Memory Efficiency", "Streaming"],
            "reasoning_summary": "Practical memory optimization and streaming architectures",
        },
        {
            "question": "How do you explain list comprehensions and lambda functions to students transitioning from procedural languages like C or C++?",
            "question_type": "TEACHING",
            "difficulty": "MEDIUM",
            "expected_topics": ["Syntax Comparison", "Readability", "Functional Patterns", "Student Engagement"],
            "reasoning_summary": "Pedagogy and transition strategies for students",
        },
        {
            "question": "Deliver a structured topic explanation on Object-Oriented Programming in Python (Classes, Inheritance, and Dunder methods) tailored for a classroom of engineering students.",
            "question_type": "TOPIC_EXPLANATION",
            "difficulty": "HARD",
            "expected_topics": ["OOP in Python", "dunder methods", "inheritance", "clear lecture flow"],
            "reasoning_summary": "Instructional delivery and structured technical presentation",
        },
    ],
    "default": [
        {
            "question": "Tell us briefly about your technical expertise, training background, and your experience in conducting technical workshops.",
            "question_type": "INTRODUCTION",
            "difficulty": "EASY",
            "expected_topics": ["Technical Experience", "Training Track Record", "Domain Focus"],
            "reasoning_summary": "General background and domain orientation",
        },
        {
            "question": "What foundational technical concepts do you consider non-negotiable for students in your domain to master before attending placement interviews?",
            "question_type": "TECHNICAL",
            "difficulty": "MEDIUM",
            "expected_topics": ["Core Concepts", "Placement Readiness", "Technical Standards"],
            "reasoning_summary": "Domain depth and industry benchmark understanding",
        },
        {
            "question": "Walk through a practical troubleshooting scenario where you diagnosed and resolved a difficult technical bug under tight project deadlines.",
            "question_type": "PRACTICAL",
            "difficulty": "MEDIUM",
            "expected_topics": ["Debugging Methodology", "Root Cause Analysis", "Problem Solving"],
            "reasoning_summary": "Practical engineering and problem-solving capability",
        },
        {
            "question": "How do you ensure that students with different learning speeds remain engaged and retain concepts during a full-day training session?",
            "question_type": "TEACHING",
            "difficulty": "MEDIUM",
            "expected_topics": ["Differentiated Instruction", "Hands-on Exercises", "Classroom Management"],
            "reasoning_summary": "Pedagogy, empathy, and classroom engagement techniques",
        },
        {
            "question": "Explain a foundational technical concept in your domain clearly from first principles, demonstrating effective pedagogy, structured examples, and instructional clarity.",
            "question_type": "TOPIC_EXPLANATION",
            "difficulty": "HARD",
            "expected_topics": ["First Principles", "Clear Examples", "Classroom Delivery", "Subject Mastery"],
            "reasoning_summary": "Final mandatory topic explanation and pedagogical assessment",
        },
    ],
}


class MockProvider(AIInterviewerProvider):
    """
    Deterministic AI Interviewer provider for offline testing and safe default local development.
    Produces predictable questions by domain and question number.
    """
    provider_name: str = "mock"
    model_name: str = "mock-deterministic-v1"

    async def generate_question(self, context: InterviewContext) -> AIQuestionResponse:
        domain_key = "default"
        clean_domain = context.domain.lower() if context.domain else ""
        if "java" in clean_domain:
            domain_key = "java"
        elif "python" in clean_domain:
            domain_key = "python"

        questions_list = MOCK_DOMAIN_QUESTIONS.get(domain_key, MOCK_DOMAIN_QUESTIONS["default"])

        # Map 1-based question number to array index (clamped to 0..4)
        q_idx = max(0, min(context.question_number - 1, len(questions_list) - 1))
        q_data = questions_list[q_idx]

        # Enforce Question 5 is always TOPIC_EXPLANATION
        if context.question_number == context.total_questions:
            q_data = questions_list[-1]
            q_type = "TOPIC_EXPLANATION"
        else:
            q_type = q_data["question_type"]

        return AIQuestionResponse(
            question=q_data["question"],
            question_type=q_type,
            difficulty=q_data.get("difficulty", "MEDIUM"),
            expected_topics=q_data.get("expected_topics", []),
            reasoning_summary=q_data.get("reasoning_summary", "Deterministic mock evaluation"),
        )
