from typing import Optional
from app.stt.base import (
    SpeechToTextProvider,
    STTResult,
    STTValidationError,
)

DETERMINISTIC_TRANSCRIPTS = {
    "introduction": "I have over four years of extensive experience delivering fullstack training programs to undergraduate engineering students, focusing on core software engineering principles, enterprise frameworks, and placement interview readiness.",
    "technical": "In object-oriented programming, method overloading provides compile-time static polymorphism with different method signatures in the same class, whereas method overriding provides runtime dynamic polymorphism where a subclass overrides an inherited method.",
    "practical": "In production environments, unhandled exceptions and unclosed database connections lead to connection starvation. I resolved this issue by implementing robust try-with-resources blocks and configuring HikariCP connection pool timeout thresholds.",
    "teaching": "When introducing complex concepts like abstract classes versus interfaces to beginners, I start with real-world analogies such as a vehicle blueprint versus a driver license contract before writing any syntax.",
    "topic_explanation": "Good morning students. Today we will deliver a comprehensive masterclass on Exception Handling. An exception is an abnormal condition disrupting normal program flow. We categorize them into checked exceptions, which must be declared or handled, and unchecked runtime exceptions...",
    "default": "I have significant experience in conducting technical workshops and training students in core engineering concepts with practical examples.",
}


class MockSTTProvider(SpeechToTextProvider):
    """
    Deterministic Speech-to-Text provider for offline testing and local development.
    Produces clean transcripts based on audio payload inspection or question context.
    """
    provider_name: str = "mock"
    model_name: str = "mock-stt-v1"

    async def transcribe(
        self,
        audio_data: bytes,
        mime_type: str,
        language: Optional[str] = None,
        context_prompt: Optional[str] = None,
    ) -> STTResult:
        if not audio_data or len(audio_data) == 0:
            raise STTValidationError("Cannot transcribe empty audio data.", provider=self.provider_name)

        # Check if the audio payload is an encoded mock text string (used in testing)
        try:
            decoded_text = audio_data.decode("utf-8")
            if decoded_text.startswith("MOCK_TRANSCRIPT:"):
                custom_transcript = decoded_text.replace("MOCK_TRANSCRIPT:", "").strip()
                if custom_transcript:
                    return STTResult(
                        transcript=custom_transcript,
                        language=language or "en",
                        provider=self.provider_name,
                        model=self.model_name,
                        confidence=0.98,
                        duration_seconds=30,
                    )
        except Exception:
            pass

        # Match context prompt to pick a deterministic domain transcript
        target_key = "default"
        if context_prompt:
            p_lower = context_prompt.lower()
            if "introduction" in p_lower or "background" in p_lower or "q1" in p_lower:
                target_key = "introduction"
            elif "overloading" in p_lower or "technical" in p_lower or "q2" in p_lower:
                target_key = "technical"
            elif "practical" in p_lower or "exception" in p_lower or "q3" in p_lower:
                target_key = "practical"
            elif "teaching" in p_lower or "interface" in p_lower or "q4" in p_lower:
                target_key = "teaching"
            elif "topic" in p_lower or "lecture" in p_lower or "q5" in p_lower:
                target_key = "topic_explanation"

        transcript = DETERMINISTIC_TRANSCRIPTS.get(target_key, DETERMINISTIC_TRANSCRIPTS["default"])

        return STTResult(
            transcript=transcript,
            language=language or "en",
            provider=self.provider_name,
            model=self.model_name,
            confidence=0.95,
            duration_seconds=45,
        )
