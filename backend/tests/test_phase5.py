from datetime import datetime, timezone, timedelta
import io
import json
import pytest
from unittest.mock import patch, AsyncMock
import httpx
import anyio
import anyio.to_thread
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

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
from app.storage.audio import LocalAudioStorage, AudioStorageException
from app.stt.base import (
    STTResult,
    STTException,
    STTValidationError,
    STTUnavailableError,
)
from app.stt.providers.mock import MockSTTProvider
from app.stt.providers.whisper import WhisperSTTProvider
from app.stt.service import SpeechToTextService, create_stt_provider
from app.evaluation.providers.base import (
    AnswerEvaluationResponse,
    EvaluationContext,
    EvaluationException,
    EvaluationConfigError,
    EvaluationUnavailableError,
)
from app.evaluation.providers.mock import MockEvaluator
from app.evaluation.providers.gemini import GeminiEvaluatorProvider
from app.evaluation.providers.lmstudio import LMStudioEvaluatorProvider
from app.evaluation.evaluator import AIEvaluatorService, create_evaluator_provider
from app.evaluation.prompts import EVALUATOR_PROMPT_VERSION, build_evaluation_prompt


# =====================================================================
# 1. AUDIO STORAGE TESTS
# =====================================================================

def test_local_audio_storage_save_get_delete(tmp_path):
    """Verifies LocalAudioStorage persists and retrieves audio files correctly."""
    storage = LocalAudioStorage(base_dir=str(tmp_path))
    dummy_audio = b"\x1a\x45\xdf\xa3\x00\x00\x00dummy_audio_bytes"

    # 1. Save
    storage_key = storage.save_audio(
        filename="test_rec.webm",
        audio_bytes=dummy_audio,
        mime_type="audio/webm",
    )
    assert storage_key.endswith(".webm")

    # 2. Get
    retrieved = storage.get_audio(storage_key)
    assert retrieved is not None
    data, mime = retrieved
    assert data == dummy_audio
    assert "audio/webm" in mime

    # 3. Path isolation
    local_path = storage.get_local_path(storage_key)
    assert local_path is not None
    assert str(tmp_path) in local_path

    # 4. Empty audio rejection
    with pytest.raises(AudioStorageException):
        storage.save_audio(filename="empty.webm", audio_bytes=b"", mime_type="audio/webm")

    # 5. Delete
    deleted = storage.delete_audio(storage_key)
    assert deleted is True
    assert storage.get_audio(storage_key) is None


# =====================================================================
# 2. SPEECH-TO-TEXT (STT) TESTS
# =====================================================================

@pytest.mark.anyio
async def test_mock_stt_provider_deterministic_transcript():
    """Verifies MockSTTProvider generates deterministic domain transcripts."""
    provider = MockSTTProvider()
    dummy_audio = b"fake_audio_stream_data_bytes_123"

    # Context for Q1
    res1 = await provider.transcribe(
        audio_data=dummy_audio,
        mime_type="audio/webm",
        context_prompt="Domain: Java. Category: INTRODUCTION. Question: Introduce yourself",
    )
    assert isinstance(res1, STTResult)
    assert res1.provider == "mock"
    assert "experience" in res1.transcript.lower() or "training" in res1.transcript.lower()

    # Context for Q5 Topic Explanation
    res5 = await provider.transcribe(
        audio_data=dummy_audio,
        mime_type="audio/webm",
        context_prompt="Category: TOPIC_EXPLANATION. Question: Deliver masterclass lecture",
    )
    assert "exception handling" in res5.transcript.lower() or "masterclass" in res5.transcript.lower()


@pytest.mark.anyio
async def test_stt_empty_audio_rejection():
    """Verifies empty audio payloads are rejected by STT service."""
    service = SpeechToTextService()
    with pytest.raises(STTValidationError):
        await service.transcribe(audio_bytes=b"", mime_type="audio/webm")


@pytest.mark.anyio
async def test_stt_oversized_audio_rejection():
    """Verifies audio exceeding configured limits is rejected."""
    service = SpeechToTextService()
    oversized_bytes = b"0" * (26 * 1024 * 1024)  # 26 MB (Limit: 25 MB)
    with pytest.raises(STTValidationError) as exc:
        await service.transcribe(audio_bytes=oversized_bytes, mime_type="audio/webm")
    assert "exceeds limit" in str(exc.value)


@pytest.mark.anyio
async def test_whisper_provider_missing_dependencies():
    """Verifies Whisper provider handles missing faster-whisper/whisper libraries cleanly."""
    provider = WhisperSTTProvider(model_size="tiny")
    with patch.dict("sys.modules", {"faster_whisper": None, "whisper": None}):
        # Mock _get_model to simulate missing dependency
        with patch.object(provider, "_get_model", side_effect=STTUnavailableError("Whisper library not installed")):
            with pytest.raises(STTUnavailableError):
                await provider.transcribe(audio_data=b"audio_bytes", mime_type="audio/webm")


@pytest.mark.anyio
async def test_whisper_provider_thread_offload_transcription():
    """Verifies Whisper provider runs inference via thread offload and returns STTResult."""
    provider = WhisperSTTProvider(model_size="tiny")

    class MockSegment:
        def __init__(self, text):
            self.text = text

    class MockInfo:
        language = "en"
        duration = 12

    class MockFasterWhisperModel:
        def transcribe(self, file_path, language=None, beam_size=5):
            return [MockSegment("Thread offload transcription"), MockSegment("successful.")], MockInfo()

    with patch.object(provider, "_get_model", return_value=MockFasterWhisperModel()):
        result = await provider.transcribe(audio_data=b"fake_audio_bytes", mime_type="audio/webm")
        assert result.transcript == "Thread offload transcription successful."
        assert result.language == "en"
        assert result.provider == "whisper"
        assert result.duration_seconds == 12


@pytest.mark.anyio
async def test_whisper_provider_concurrent_first_loads_only_once():
    """Verifies that concurrent first-requests do not race and model is loaded strictly once."""
    import asyncio
    import time
    provider = WhisperSTTProvider(model_size="tiny")

    load_count = 0

    class DummyModel:
        pass

    def slow_loader(*args, **kwargs):
        nonlocal load_count
        load_count += 1
        time.sleep(0.05)  # Simulate slow weight loading
        return DummyModel()

    dummy_module = type("DummyModule", (), {"WhisperModel": slow_loader})
    with patch.dict("sys.modules", {"faster_whisper": dummy_module}):
        # Fire 5 concurrent requests simultaneously on an uninitialized provider
        tasks = [anyio.to_thread.run_sync(provider._get_model) for _ in range(5)]
        models = await asyncio.gather(*tasks)

        assert load_count == 1
        # All 5 callers received the exact same cached instance
        assert all(m is models[0] for m in models)
        assert provider._model is models[0]


# =====================================================================
# 3. AI EVALUATOR & RUBRIC VALIDATION TESTS
# =====================================================================

def test_rubric_schema_and_range_validation():
    """Verifies that AnswerEvaluationResponse enforces 100-point rubric boundary conditions."""
    # Valid evaluation
    valid_payload = {
        "technical_knowledge": 22,
        "accuracy": 14,
        "problem_solving": 13,
        "communication": 14,
        "teaching_ability": 13,
        "topic_explanation": 14,
        "total_score": 90,
        "feedback": "Outstanding explanation with strong pedagogical clarity.",
        "strengths": ["Clear analogies", "Technical accuracy"],
        "improvements": ["Elaborate on edge cases"],
    }
    eval_obj = AnswerEvaluationResponse(**valid_payload)
    assert eval_obj.total_score == 90
    assert eval_obj.technical_knowledge <= 25
    assert eval_obj.accuracy <= 15

    # Out of range technical score (max 25)
    with pytest.raises(Exception):
        AnswerEvaluationResponse(
            technical_knowledge=28,  # Exceeds 25
            accuracy=10,
            problem_solving=10,
            communication=10,
            teaching_ability=10,
            topic_explanation=10,
            total_score=78,
            feedback="Too high tech score",
        )


def test_rubric_total_score_mathematical_consistency():
    """Verifies that the server mathematically calculates and overrides total_score to equal category sums."""
    payload = {
        "technical_knowledge": 20,
        "accuracy": 12,
        "problem_solving": 12,
        "communication": 12,
        "teaching_ability": 12,
        "topic_explanation": 12,
        "total_score": 999,  # Bad LLM claimed total
        "feedback": "Good response",
        "strengths": ["Solid foundation"],
        "improvements": [],
    }
    eval_obj = AnswerEvaluationResponse(**payload)
    # Total must equal 20 + 12 + 12 + 12 + 12 + 12 = 80
    assert eval_obj.total_score == 80


@pytest.mark.anyio
async def test_mock_evaluator_deterministic_output():
    """Verifies MockEvaluator produces predictable rubric scores."""
    evaluator = MockEvaluator()
    ctx = EvaluationContext(
        candidate_domain="Java",
        project_name="Assessment",
        question_index=2,
        question_type="TECHNICAL",
        question_text="Overloading vs overriding?",
        transcript="Method overloading is compile time while overriding is runtime polymorphism.",
        expected_topics=["Polymorphism", "JVM dispatch"],
    )

    res = await evaluator.evaluate_answer(ctx)
    assert res.technical_knowledge == 23
    assert res.accuracy == 14
    assert res.total_score == (23 + 14 + 13 + 13 + 12 + 13)
    assert len(res.strengths) >= 1
    assert len(res.improvements) >= 1


@pytest.mark.anyio
async def test_gemini_evaluator_mocked_http():
    """Verifies GeminiEvaluatorProvider parses rubric JSON response."""
    provider = GeminiEvaluatorProvider(api_key="mock-key", model="gemini-1.5-flash")
    ctx = EvaluationContext(
        candidate_domain="Python",
        question_index=1,
        question_type="INTRODUCTION",
        question_text="Introduce yourself",
        transcript="I have 5 years experience mentoring students in Python.",
    )

    mock_gemini_payload = {
        "candidates": [
            {
                "content": {
                    "parts": [
                        {
                            "text": json.dumps({
                                "technical_knowledge": 21,
                                "accuracy": 13,
                                "problem_solving": 12,
                                "communication": 14,
                                "teaching_ability": 13,
                                "topic_explanation": 12,
                                "total_score": 85,
                                "feedback": "Solid introduction with clear mentoring track record.",
                                "strengths": ["Good clarity", "Relevant mentoring background"],
                                "improvements": ["Outline project frameworks"]
                            })
                        }
                    ]
                }
            }
        ]
    }

    mock_resp = httpx.Response(status_code=200, json=mock_gemini_payload, request=httpx.Request("POST", "https://mock"))
    with patch("httpx.AsyncClient.post", new_callable=AsyncMock, return_value=mock_resp):
        res = await provider.evaluate_answer(ctx)
        assert res.total_score == 85
        assert res.technical_knowledge == 21


# =====================================================================
# 4. SECURITY & PERMISSION TESTS
# =====================================================================

def test_candidate_cannot_access_another_candidates_audio(client: TestClient, db_session: Session):
    """Verifies that candidate token cannot access another candidate's audio recording."""
    app1 = Application(
        reference_id="APP-P5-SEC-1",
        profile_type="Trainer",
        interested_area="Technical Training",
        name="Cand 1",
        email="c1@test.com",
        phone="111"
    )
    app2 = Application(
        reference_id="APP-P5-SEC-2",
        profile_type="Trainer",
        interested_area="Technical Training",
        name="Cand 2",
        email="c2@test.com",
        phone="222"
    )
    db_session.add_all([app1, app2])
    db_session.flush()

    proj = Project(
        name="Sec Test",
        institution="Inst",
        domain="Java",
        work_date="2026-10-10",
        work_time="10:00 AM",
        mode="ONLINE",
        location="Online",
    )
    db_session.add(proj)
    db_session.flush()

    token1 = "cand_token_1_valid"
    token2 = "cand_token_2_valid"
    inv1 = CandidateInvitation(application_id=app1.id, project_id=proj.id, availability_token="a1", interview_token=token1)
    inv2 = CandidateInvitation(application_id=app2.id, project_id=proj.id, availability_token="a2", interview_token=token2)
    db_session.add_all([inv1, inv2])
    db_session.flush()

    it1 = Interview(invitation_id=inv1.id, application_id=app1.id, project_id=proj.id, interview_status="STARTED", current_step=1)
    db_session.add(it1)
    db_session.flush()

    q1 = InterviewQuestion(interview_id=it1.id, question_index=1, category="INTRODUCTION", question_text="Intro")
    db_session.add(q1)
    db_session.flush()

    ans1 = InterviewAnswer(interview_id=it1.id, question_id=q1.id, audio_storage_key="non_existent.webm", transcript="hello")
    db_session.add(ans1)
    db_session.commit()

    # Candidate 2 attempts to fetch Candidate 1's audio using Candidate 2's token
    res = client.get(f"/api/public/interview/audio?token={token2}&interview_id={it1.id}&question_id={q1.id}")
    assert res.status_code == 403
    assert "unauthorized" in res.json()["detail"].lower()


# =====================================================================
# 5. COMPLETE FIVE-QUESTION AUDIO INTERVIEW FLOW & EVALUATION AGGREGATION
# =====================================================================

def test_complete_phase5_audio_interview_flow_and_scoring(client: TestClient, db_session: Session, admin_auth_headers: dict):
    """
    Complete Phase 5 audio interview flow:
    - Candidate starts interview -> Q1 generated
    - Answers Q1 via audio file -> Audio stored, STT transcribed, Answer 1 evaluated
    - Answers Q2 via audio file -> Answer 2 evaluated
    - Answers Q3 via audio file -> Answer 3 evaluated
    - Answers Q4 via audio file -> Answer 4 evaluated
    - Answers Q5 (TOPIC_EXPLANATION) via audio file -> Answer 5 evaluated
    - Verifies interview transitions to COMPLETED only after Q5 evaluation
    - Verifies overall score is calculated (arithmetic mean of 5 answers)
    - Verifies admin detail view exposes all audio metadata, transcripts, rubric category scores, and feedback
    """
    app = Application(
        reference_id="APP-P5-FLOW-001",
        profile_type="Trainer",
        interested_area="Technical Training",
        name="Praveen Sundaram",
        email="praveen.sundaram@example.com",
        phone="+919876543277",
        expertise="Java Fullstack",
        status="SHORTLISTED",
    )
    db_session.add(app)
    db_session.flush()

    proj = Project(
        name="Fullstack Java Masterclass",
        institution="Amrita University",
        domain="Java",
        work_date="2026-11-15",
        work_time="09:30 AM",
        mode="OFFLINE",
        location="Coimbatore",
    )
    db_session.add(proj)
    db_session.flush()

    token = "p5_interview_token_flow_9876"
    inv = CandidateInvitation(
        application_id=app.id,
        project_id=proj.id,
        availability_token="avail_p5_001",
        interview_token=token,
        availability_status="AVAILABLE",
        invitation_status="RESPONDED",
        token_expires_at=datetime.now(timezone.utc) + timedelta(days=7),
    )
    db_session.add(inv)
    db_session.commit()

    # 1. Start Interview -> Q1 generated
    res_start = client.post("/api/public/interview/start", json={"token": token})
    assert res_start.status_code == 200
    start_data = res_start.json()
    assert start_data["current_step"] == 1
    assert start_data["total_steps"] == 5
    assert start_data["interview_status"] == "STARTED"
    interview_id = start_data["interview_id"]
    current_q = start_data["current_question"]

    # 2. Loop through 5 questions submitting audio answers
    for step in range(1, 6):
        audio_content = f"MOCK_TRANSCRIPT: Candidate audio response for Question {step} on Java.".encode("utf-8")

        res_ans = client.post(
            "/api/public/interview/answer/audio",
            data={
                "token": token,
                "question_id": current_q["question_id"],
                "duration_seconds": 45 + (step * 10),
            },
            files={
                "audio_file": ("answer.webm", audio_content, "audio/webm")
            },
        )
        assert res_ans.status_code == 200
        ans_data = res_ans.json()

        if step < 5:
            assert ans_data["is_completed"] is False
            assert ans_data["next_question_index"] == step + 1
            current_q = ans_data["next_question"]
            if step == 4:
                # Question 5 must be TOPIC_EXPLANATION
                assert current_q["question_index"] == 5
                assert current_q["category"] == "TOPIC_EXPLANATION"
                assert current_q["is_final_topic"] is True
        else:
            # Step 5 completed
            assert ans_data["is_completed"] is True
            assert ans_data["interview_status"] == "COMPLETED"
            assert ans_data["next_question"] is None

    # 3. Verify Database Persistence & Rubric Scores
    it_record = db_session.query(Interview).filter(Interview.id == interview_id).first()
    assert it_record.interview_status == "COMPLETED"
    assert it_record.completed_at is not None
    assert it_record.stt_status == "COMPLETED"
    assert it_record.evaluation_status == "COMPLETED"
    assert it_record.total_score is not None
    assert 0 <= it_record.total_score <= 100

    # Verify all 5 Answer Evaluations exist
    answer_evals = (
        db_session.query(InterviewAnswerEvaluation)
        .join(InterviewAnswer, InterviewAnswerEvaluation.interview_answer_id == InterviewAnswer.id)
        .filter(InterviewAnswer.interview_id == interview_id)
        .all()
    )
    assert len(answer_evals) == 5
    for ae in answer_evals:
        assert ae.evaluation_status == "COMPLETED"
        assert ae.total_score == (
            ae.technical_knowledge + ae.accuracy + ae.problem_solving +
            ae.communication + ae.teaching_ability + ae.topic_explanation
        )

    # Verify overall evaluation entity exists
    assert it_record.evaluation is not None
    assert it_record.evaluation.total_score == it_record.total_score
    assert it_record.evaluation.evaluation_status == "COMPLETED"

    # 4. Admin Detail Inspection
    res_admin = client.get(f"/api/admin/interviews/{interview_id}", headers=admin_auth_headers)
    assert res_admin.status_code == 200
    admin_data = res_admin.json()
    assert admin_data["id"] == interview_id
    assert admin_data["stt_status"] == "COMPLETED"
    assert admin_data["evaluation_status"] == "COMPLETED"
    assert admin_data["total_score"] == it_record.total_score
    assert len(admin_data["questions"]) == 5

    # Check question 1 details in admin response
    q1_detail = admin_data["questions"][0]
    assert q1_detail["has_audio"] is True
    assert q1_detail["audio_storage_key"] is not None
    assert q1_detail["transcript"] is not None
    assert q1_detail["evaluation"] is not None
    assert q1_detail["evaluation"]["total_score"] >= 0
    assert len(q1_detail["evaluation"]["strengths"]) >= 1

    # Check overall evaluation in admin response
    assert admin_data["overall_evaluation"] is not None
    assert admin_data["overall_evaluation"]["total_score"] == it_record.total_score
    assert len(admin_data["overall_evaluation"]["strengths"]) >= 1
