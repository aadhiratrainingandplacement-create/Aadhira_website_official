from datetime import datetime, timezone, timedelta
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.application import Application
from app.models.project import Project
from app.models.invitation import CandidateInvitation
from app.models.interview import Interview, InterviewQuestion, InterviewAnswer


def test_interview_token_verification(client: TestClient, db_session: Session):
    """Verifies that a valid interview token returns safe metadata and invalid/expired tokens are handled."""
    # 1. Setup application and invitation
    app = Application(
        reference_id="APP-TEST-P3-001",
        profile_type="Trainer",
        interested_area="Technical Training",
        name="Ananya Sharma",
        email="ananya.sharma@example.com",
        phone="+919876543210",
        expertise="Java Fullstack",
        status="SHORTLISTED",
    )
    db_session.add(app)
    db_session.flush()

    proj = Project(
        name="Advanced Java Workshop",
        institution="Amrita Vishwa Vidyapeetham",
        domain="Java Fullstack",
        work_date="2026-10-15",
        work_time="10:00 AM",
        mode="OFFLINE",
        location="Coimbatore",
    )
    db_session.add(proj)
    db_session.flush()

    valid_token = "valid_interview_token_p3_1234567890"
    inv = CandidateInvitation(
        application_id=app.id,
        project_id=proj.id,
        availability_token="avail_token_p3_001",
        interview_token=valid_token,
        availability_status="AVAILABLE",
        invitation_status="RESPONDED",
        token_expires_at=datetime.now(timezone.utc) + timedelta(days=7),
    )
    db_session.add(inv)
    db_session.commit()

    # Verify valid token
    res = client.get(f"/api/public/interview/verify?token={valid_token}")
    assert res.status_code == 200
    data = res.json()
    assert data["valid"] is True
    assert data["can_start"] is True
    assert data["candidate_name"] == "Ananya Sharma"
    assert data["domain"] == "Java Fullstack"
    assert data["total_questions"] == 5
    assert "admin_notes" not in data  # No private leak

    # Verify invalid token
    res_invalid = client.get("/api/public/interview/verify?token=non_existent_token_999")
    assert res_invalid.status_code == 404


def test_expired_interview_token(client: TestClient, db_session: Session):
    """Verifies that expired interview token is properly flagged and blocked from starting."""
    app = Application(
        reference_id="APP-TEST-P3-EXP",
        profile_type="Trainer",
        interested_area="Technical Training",
        name="Vikram Raman",
        email="vikram.exp@example.com",
        phone="+919876543299",
        status="SHORTLISTED",
    )
    db_session.add(app)
    db_session.flush()

    proj = Project(
        name="Python Boot Camp",
        institution="PSG Tech",
        domain="Python",
        work_date="2026-10-20",
        work_time="09:30 AM",
        mode="ONLINE",
        location="Online",
    )
    db_session.add(proj)
    db_session.flush()

    expired_token = "expired_interview_token_p3_999"
    inv = CandidateInvitation(
        application_id=app.id,
        project_id=proj.id,
        availability_token="avail_token_p3_exp",
        interview_token=expired_token,
        availability_status="AVAILABLE",
        invitation_status="RESPONDED",
        token_expires_at=datetime.now(timezone.utc) - timedelta(days=3),  # Expired
    )
    db_session.add(inv)
    db_session.commit()

    # Verification response shows expired
    res_v = client.get(f"/api/public/interview/verify?token={expired_token}")
    assert res_v.status_code == 200
    data_v = res_v.json()
    assert data_v["is_expired"] is True
    assert data_v["can_start"] is False

    # Start attempt fails
    res_start = client.post("/api/public/interview/start", json={"token": expired_token})
    assert res_start.status_code == 400
    assert "expired" in res_start.json()["detail"].lower()


def test_interview_session_progression_and_completion(client: TestClient, db_session: Session):
    """
    Tests complete Phase 3 interview flow:
    - Start session
    - Verify Question 1 is returned
    - Submit answers sequentially for Q1 through Q4
    - Verify Question 5 is TOPIC_EXPLANATION
    - Submit final answer
    - Verify interview is COMPLETED with completed_at timestamp
    - Verify duplicate attempt cannot restart
    """
    app = Application(
        reference_id="APP-TEST-P3-FLOW",
        profile_type="Trainer",
        interested_area="Technical Training",
        name="Karthik Subramanian",
        email="karthik.subramanian@example.com",
        phone="+919876543211",
        expertise="Java",
        status="SHORTLISTED",
    )
    db_session.add(app)
    db_session.flush()

    proj = Project(
        name="Enterprise Java Training",
        institution="Kumaraguru College of Technology",
        domain="Java",
        work_date="2026-10-25",
        work_time="09:00 AM",
        mode="OFFLINE",
        location="Coimbatore",
    )
    db_session.add(proj)
    db_session.flush()

    token = "flow_interview_token_p3_java_001"
    inv = CandidateInvitation(
        application_id=app.id,
        project_id=proj.id,
        availability_token="avail_token_p3_flow",
        interview_token=token,
        availability_status="AVAILABLE",
        invitation_status="RESPONDED",
        token_expires_at=datetime.now(timezone.utc) + timedelta(days=7),
    )
    db_session.add(inv)
    db_session.commit()

    # 1. Start interview
    res_start = client.post("/api/public/interview/start", json={"token": token})
    assert res_start.status_code == 200
    start_data = res_start.json()
    assert start_data["interview_status"] == "STARTED"
    assert start_data["current_step"] == 1
    assert start_data["total_steps"] == 5
    assert start_data["current_question"] is not None
    q1 = start_data["current_question"]
    assert q1["question_index"] == 1
    assert q1["category"] == "INTRODUCTION"
    assert "Java" in q1["question_text"] or "experience" in q1["question_text"]

    interview_id = start_data["interview_id"]

    # 2. Starting again resumes the same interview (One-Attempt rule)
    res_resume = client.post("/api/public/interview/start", json={"token": token})
    assert res_resume.status_code == 200
    assert res_resume.json()["interview_id"] == interview_id
    assert res_resume.json()["current_step"] == 1

    # 3. Submit answer for Question 1
    res_ans1 = client.post(
        "/api/public/interview/answer",
        json={
            "token": token,
            "question_id": q1["question_id"],
            "answer_text": "I have 5 years of industry experience teaching Core Java, Spring Boot, and Microservices.",
            "duration_seconds": 45,
        },
    )
    assert res_ans1.status_code == 200
    ans1_data = res_ans1.json()
    assert ans1_data["success"] is True
    assert ans1_data["question_index"] == 1
    assert ans1_data["next_question_index"] == 2
    assert ans1_data["is_completed"] is False
    assert ans1_data["interview_status"] == "IN_PROGRESS"

    q2 = ans1_data["next_question"]
    assert q2["question_index"] == 2
    assert q2["category"] == "TECHNICAL"

    # 4. Out-of-order check: Candidate cannot submit for Question 1 again or skip to Question 4
    res_skip = client.post(
        "/api/public/interview/answer",
        json={
            "token": token,
            "question_id": q1["question_id"],  # Q1 already answered, current is Q2
            "answer_text": "Attempting wrong sequence",
        },
    )
    assert res_skip.status_code == 400
    assert "out-of-order" in res_skip.json()["detail"].lower()

    # 5. Submit Question 2
    res_ans2 = client.post(
        "/api/public/interview/answer",
        json={
            "token": token,
            "question_id": q2["question_id"],
            "answer_text": "Method overloading occurs at compile-time within the same class with different parameters. Method overriding occurs at runtime when a subclass redefines a parent class method.",
            "duration_seconds": 60,
        },
    )
    assert res_ans2.status_code == 200
    q3 = res_ans2.json()["next_question"]
    assert q3["question_index"] == 3
    assert q3["category"] == "PRACTICAL"

    # 6. Submit Question 3
    res_ans3 = client.post(
        "/api/public/interview/answer",
        json={
            "token": token,
            "question_id": q3["question_id"],
            "answer_text": "Handling database connection pool exhaustion with try-with-resources guarantees connection closing even during unhandled exceptions.",
            "duration_seconds": 55,
        },
    )
    assert res_ans3.status_code == 200
    q4 = res_ans3.json()["next_question"]
    assert q4["question_index"] == 4
    assert q4["category"] == "TEACHING"

    # 7. Submit Question 4 -> next question must be Question 5 (TOPIC_EXPLANATION)
    res_ans4 = client.post(
        "/api/public/interview/answer",
        json={
            "token": token,
            "question_id": q4["question_id"],
            "answer_text": "I introduce inheritance through relatable real-world analogies like vehicles and cars before showing code syntax.",
            "duration_seconds": 70,
        },
    )
    assert res_ans4.status_code == 200
    ans4_data = res_ans4.json()
    assert ans4_data["interview_status"] == "TOPIC_EXPLANATION"
    q5 = ans4_data["next_question"]
    assert q5["question_index"] == 5
    assert q5["category"] == "TOPIC_EXPLANATION"
    assert q5["is_final_topic"] is True

    # 8. Submit final Question 5 (Topic Explanation)
    res_ans5 = client.post(
        "/api/public/interview/answer",
        json={
            "token": token,
            "question_id": q5["question_id"],
            "answer_text": "Good morning class. Today we will explore Java Exception Handling from first principles...",
            "duration_seconds": 180,
        },
    )
    assert res_ans5.status_code == 200
    ans5_data = res_ans5.json()
    assert ans5_data["is_completed"] is True
    assert ans5_data["interview_status"] == "COMPLETED"
    assert ans5_data["next_question"] is None

    # 9. Verify in database that completed_at is set and no fake scores exist
    it_record = db_session.query(Interview).filter(Interview.id == interview_id).first()
    assert it_record.interview_status == "COMPLETED"
    assert it_record.completed_at is not None
    assert it_record.total_score is not None  # Phase 5 real score evaluated

    # 10. Attempting to answer after completion must be rejected
    res_after = client.post(
        "/api/public/interview/answer",
        json={
            "token": token,
            "question_id": q5["question_id"],
            "answer_text": "Post completion attempt",
        },
    )
    assert res_after.status_code == 400
    assert "already completed" in res_after.json()["detail"].lower()


def test_admin_interview_management(client: TestClient, db_session: Session, admin_auth_headers: dict):
    """Verifies that admins can list interviews, inspect text answers, and unauthorized users are blocked."""
    # 1. Unauthorized attempt
    res_unauth = client.get("/api/admin/interviews")
    assert res_unauth.status_code == 401

    # Setup candidate, project, and start an interview
    app = Application(
        reference_id="APP-TEST-P3-ADM",
        profile_type="Trainer",
        interested_area="Technical Training",
        name="Deepa Mohan",
        email="deepa.m@example.com",
        phone="+919876543212",
        status="ACCEPTED",
    )
    db_session.add(app)
    db_session.flush()

    proj = Project(
        name="Spring Cloud Microservices",
        institution="Coimbatore Institute of Technology",
        domain="Java",
        work_date="2026-11-05",
        work_time="10:00 AM",
        mode="OFFLINE",
        location="Coimbatore",
    )
    db_session.add(proj)
    db_session.flush()

    token = "admin_test_interview_token_123"
    inv = CandidateInvitation(
        application_id=app.id,
        project_id=proj.id,
        availability_token="avail_token_adm_test",
        interview_token=token,
        availability_status="AVAILABLE",
        invitation_status="RESPONDED",
        token_expires_at=datetime.now(timezone.utc) + timedelta(days=7),
    )
    db_session.add(inv)
    db_session.commit()

    # Start the interview to generate questions
    res_start = client.post("/api/public/interview/start", json={"token": token})
    assert res_start.status_code == 200
    interview_id = res_start.json()["interview_id"]

    # 2. Authorized list
    res_list = client.get("/api/admin/interviews", headers=admin_auth_headers)
    assert res_list.status_code == 200
    data_list = res_list.json()
    assert "items" in data_list
    assert "total" in data_list
    assert data_list["total"] >= 1

    # 3. Authorized detail
    res_detail = client.get(f"/api/admin/interviews/{interview_id}", headers=admin_auth_headers)
    assert res_detail.status_code == 200
    detail = res_detail.json()
    assert detail["id"] == interview_id
    assert detail["candidate_name"] == "Deepa Mohan"
    assert "questions" in detail
    assert len(detail["questions"]) >= 1
    assert "evaluation_notice" in detail or "overall_evaluation" in detail


def test_interview_requires_confirmed_availability(client: TestClient, db_session: Session):
    """
    Verifies that candidates who have NOT confirmed availability ('PENDING' or 'NOT_AVAILABLE')
    cannot start or resume an AI interview, while candidates with 'AVAILABLE' can proceed.
    """
    app = Application(
        reference_id="APP-TEST-P3-AVAIL",
        profile_type="Trainer",
        interested_area="Web Development",
        name="Kavitha Raman",
        email="kavitha.avail.test@aadhira.org",
        phone="+919876543210",
        expertise="Web Development",
        status="SHORTLISTED",
    )
    db_session.add(app)
    db_session.flush()

    proj = Project(
        name="Fullstack React Placement",
        institution="Madras Tech",
        domain="Web Development",
        work_date="2026-10-20",
        work_time="10:00 AM",
        mode="ONLINE",
        location="Remote",
    )
    db_session.add(proj)
    db_session.flush()

    # 1. Unconfirmed invitation: availability_status = "PENDING"
    pending_token = "tok_interview_pending_avail_123"
    inv_pending = CandidateInvitation(
        application_id=app.id,
        project_id=proj.id,
        availability_token="tok_avail_pending_123",
        interview_token=pending_token,
        availability_status="PENDING",
        invitation_status="SENT",
        token_expires_at=datetime.now(timezone.utc) + timedelta(days=7),
    )
    db_session.add(inv_pending)
    db_session.commit()

    # Verify endpoint returns can_start = False
    res_verify_pending = client.get(f"/api/public/interview/verify?token={pending_token}")
    assert res_verify_pending.status_code == 200
    pending_data = res_verify_pending.json()
    assert pending_data["valid"] is True
    assert pending_data["can_start"] is False
    assert "confirm your availability" in pending_data["message"].lower()

    # Start endpoint returns 403 Forbidden
    res_start_pending = client.post("/api/public/interview/start", json={"token": pending_token})
    assert res_start_pending.status_code == 403
    assert "confirm your availability" in res_start_pending.json()["detail"].lower()

    # 2. Declined invitation: availability_status = "NOT_AVAILABLE"
    declined_token = "tok_interview_declined_avail_456"
    inv_declined = CandidateInvitation(
        application_id=app.id,
        project_id=proj.id,
        availability_token="tok_avail_declined_456",
        interview_token=declined_token,
        availability_status="NOT_AVAILABLE",
        invitation_status="RESPONDED",
        token_expires_at=datetime.now(timezone.utc) + timedelta(days=7),
    )
    db_session.add(inv_declined)
    db_session.commit()

    # Verify endpoint returns can_start = False
    res_verify_declined = client.get(f"/api/public/interview/verify?token={declined_token}")
    assert res_verify_declined.status_code == 200
    assert res_verify_declined.json()["can_start"] is False

    # Start endpoint returns 403 Forbidden
    res_start_declined = client.post("/api/public/interview/start", json={"token": declined_token})
    assert res_start_declined.status_code == 403

    # 3. Confirmed invitation: availability_status = "AVAILABLE"
    confirmed_token = "tok_interview_confirmed_avail_789"
    inv_confirmed = CandidateInvitation(
        application_id=app.id,
        project_id=proj.id,
        availability_token="tok_avail_confirmed_789",
        interview_token=confirmed_token,
        availability_status="AVAILABLE",
        invitation_status="RESPONDED",
        token_expires_at=datetime.now(timezone.utc) + timedelta(days=7),
    )
    db_session.add(inv_confirmed)
    db_session.commit()

    # Verify endpoint returns can_start = True
    res_verify_confirmed = client.get(f"/api/public/interview/verify?token={confirmed_token}")
    assert res_verify_confirmed.status_code == 200
    assert res_verify_confirmed.json()["can_start"] is True

    # Start endpoint succeeds
    res_start_confirmed = client.post("/api/public/interview/start", json={"token": confirmed_token})
    assert res_start_confirmed.status_code == 200
    assert res_start_confirmed.json()["current_step"] == 1
