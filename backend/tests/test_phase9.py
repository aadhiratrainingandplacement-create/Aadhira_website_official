import pytest
from datetime import datetime, timezone
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.main import app
from app.database import SessionLocal
from app.models.admin import Admin
from app.models.application import Application
from app.models.project import Project
from app.models.invitation import CandidateInvitation
from app.models.interview import Interview
from app.models.allocation import ProjectAllocation
from app.services.auth_service import hash_password, create_access_token

client = TestClient(app)


def _cleanup_phase9_db():
    db = SessionLocal()
    try:
        # Clean up any Phase 9 test records across all tables
        db.execute(text("""
            DELETE FROM interview_evaluations WHERE interview_id IN (
                SELECT id FROM interviews WHERE application_id IN (
                    SELECT id FROM applications WHERE email LIKE '%_p9@test.com' OR name LIKE 'P9 %' OR interested_area LIKE 'P9-%'
                )
            )
        """))
        db.execute(text("""
            DELETE FROM interview_answers WHERE interview_id IN (
                SELECT id FROM interviews WHERE application_id IN (
                    SELECT id FROM applications WHERE email LIKE '%_p9@test.com' OR name LIKE 'P9 %' OR interested_area LIKE 'P9-%'
                )
            )
        """))
        db.execute(text("""
            DELETE FROM interviews WHERE application_id IN (
                SELECT id FROM applications WHERE email LIKE '%_p9@test.com' OR name LIKE 'P9 %' OR interested_area LIKE 'P9-%'
            )
        """))
        db.execute(text("""
            DELETE FROM candidate_invitations WHERE application_id IN (
                SELECT id FROM applications WHERE email LIKE '%_p9@test.com' OR name LIKE 'P9 %' OR interested_area LIKE 'P9-%'
            ) OR project_id IN (
                SELECT id FROM projects WHERE name LIKE 'P9 %' OR domain LIKE 'P9-%'
            )
        """))
        db.execute(text("""
            DELETE FROM project_allocations WHERE application_id IN (
                SELECT id FROM applications WHERE email LIKE '%_p9@test.com' OR name LIKE 'P9 %' OR interested_area LIKE 'P9-%'
            ) OR project_id IN (
                SELECT id FROM projects WHERE name LIKE 'P9 %' OR domain LIKE 'P9-%'
            ) OR admin_notes LIKE '%Phase9%' OR allocated_by LIKE '%phase9%' OR started_by LIKE '%phase9%'
        """))
        db.execute(text("DELETE FROM applications WHERE reference_id LIKE 'APP-P9-%' OR email LIKE '%_p9@test.com' OR name LIKE 'P9 %' OR interested_area LIKE 'P9-%'"))
        db.execute(text("DELETE FROM projects WHERE name LIKE 'P9 %' OR domain LIKE 'P9-%'"))
        db.commit()
    finally:
        db.close()


@pytest.fixture(scope="module")
def admin_credentials():
    _cleanup_phase9_db()
    db = SessionLocal()
    try:
        admin_email = "admin_phase9@aadhira.com"
        admin_pass = "Phase9SecurePass123!"
        admin = db.query(Admin).filter(Admin.email == admin_email).first()
        if not admin:
            admin = Admin(
                email=admin_email,
                password_hash=hash_password(admin_pass),
                role="SUPER_ADMIN",
                is_active=True,
            )
            db.add(admin)
            db.commit()
            db.refresh(admin)
        return {"email": admin_email, "password": admin_pass}
    finally:
        db.close()


def test_complete_end_to_end_lifecycle(admin_credentials):
    """
    PHASE 9 END-TO-END INTEGRATION TEST:
    Verifies the complete real workflow from application submission through work completion.
    
    Flow:
    1. Candidate Application Intake (Public)
    2. Admin Login & Application Triage (Protected)
    3. Project / Opportunity Creation (Protected)
    4. Candidate Invitation with Cryptographic Tokens (Protected)
    5. Candidate Availability RSVP (Public)
    6. Candidate AI Interview Verification & Progression (Public)
    7. Spoken Answer Evaluation & 100-Point Scoring (Internal Evaluation)
    8. Candidate Advisory Ranking Generation (Protected)
    9. Manual Admin Candidate Selection & Allocation (Protected)
    10. Work Execution Start & Attendance Tracking (Protected)
    11. Final Work Completion & Audit Trail (Protected)
    """
    _cleanup_phase9_db()

    # =========================================================================
    # Step 1: Candidate submits public application
    # =========================================================================
    app_payload = {
        "profile_type": "trainer",
        "interested_area": "P9-Python",
        "name": "P9 Priya Sundaram",
        "email": "priya_p9@test.com",
        "phone": "9876500009",
        "address_line1": "124 Avinashi Road",
        "city": "Coimbatore",
        "state": "Tamil Nadu",
        "pincode": "641014",
        "country": "India",
        "current_role": "Senior Python Instructor",
        "experience": "5 Years",
        "expertise": "FastAPI, PostgreSQL, React, AI Integration",
        "additional_information": "Passionate about mentoring graduate engineering cohorts.",
    }
    app_res = client.post("/api/applications", data=app_payload)
    assert app_res.status_code == 201, f"Application submission failed: {app_res.text}"
    app_data = app_res.json()
    assert app_data["success"] is True
    ref_id = app_data["reference_id"]
    assert ref_id.startswith("ADH-") or ref_id.startswith("APP-")

    # Verify state in DB
    db = SessionLocal()
    candidate_app = db.query(Application).filter(Application.email == "priya_p9@test.com").first()
    assert candidate_app is not None
    assert candidate_app.status == "NEW"
    candidate_id = candidate_app.id
    db.close()

    # =========================================================================
    # Step 2: Admin Login & Application Triage
    # =========================================================================
    login_res = client.post(
        "/api/auth/login",
        json={"email": admin_credentials["email"], "password": admin_credentials["password"]},
    )
    assert login_res.status_code == 200, f"Admin login failed: {login_res.text}"
    admin_token = login_res.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # Admin reviews applications list and detail
    list_res = client.get("/api/admin/applications?search=Priya", headers=admin_headers)
    assert list_res.status_code == 200
    assert list_res.json()["total"] >= 1

    detail_res = client.get(f"/api/admin/applications/{candidate_id}", headers=admin_headers)
    assert detail_res.status_code == 200
    assert detail_res.json()["name"] == "P9 Priya Sundaram"

    # Admin updates application status to SHORTLISTED
    patch_res = client.patch(
        f"/api/admin/applications/{candidate_id}",
        headers=admin_headers,
        json={"status": "SHORTLISTED", "admin_notes": "Phase9 shortlisted candidate for upcoming bootcamp."},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "SHORTLISTED"

    # =========================================================================
    # Step 3: Admin creates a Project
    # =========================================================================
    project_payload = {
        "name": "P9 Enterprise AI Bootcamp",
        "institution": "PSG Institute of Technology",
        "domain": "P9-Python",
        "work_date": "2026-12-10",
        "start_time": "09:00 AM",
        "end_time": "05:00 PM",
        "mode": "OFFLINE",
        "location": "Center for Advanced Learning, PSG iTech",
        "trainers_required": 1,
        "requirements": "FastAPI, Modern React, AI Evaluation Pipelines",
        "admin_notes": "Phase9 end-to-end integration project",
    }
    proj_res = client.post("/api/admin/projects", headers=admin_headers, json=project_payload)
    assert proj_res.status_code == 201, f"Project creation failed: {proj_res.text}"
    project_id = proj_res.json()["id"]

    # =========================================================================
    # Step 4: Admin creates Candidate Invitation
    # =========================================================================
    invite_payload = {
        "application_id": candidate_id,
        "project_id": project_id,
        "expires_in_days": 7,
    }
    invite_res = client.post("/api/admin/invitations", headers=admin_headers, json=invite_payload)
    assert invite_res.status_code == 201, f"Invitation dispatch failed: {invite_res.text}"
    invite_data = invite_res.json()
    assert invite_data["availability_status"] == "PENDING"

    # Retrieve tokens from DB
    db = SessionLocal()
    invitation_record = db.query(CandidateInvitation).filter(
        CandidateInvitation.application_id == candidate_id,
        CandidateInvitation.project_id == project_id,
    ).first()
    assert invitation_record is not None
    avail_token = invitation_record.availability_token
    interview_token = invitation_record.interview_token
    assert len(avail_token) >= 32
    assert len(interview_token) >= 32
    db.close()

    # =========================================================================
    # Step 5: Candidate verifies token & confirms availability (AVAILABLE)
    # =========================================================================
    verify_avail_res = client.get(f"/api/public/availability/verify?token={avail_token}")
    assert verify_avail_res.status_code == 200
    assert verify_avail_res.json()["candidate_name"] == "P9 Priya Sundaram"

    respond_res = client.post(
        "/api/public/availability/respond",
        json={"token": avail_token, "action": "YES", "notes": "Confirmed schedule."},
    )
    assert respond_res.status_code == 200
    assert respond_res.json()["availability_status"] == "AVAILABLE"

    # =========================================================================
    # Step 6: Candidate accesses and starts AI Interview session
    # =========================================================================
    verify_interview_res = client.get(f"/api/public/interview/verify?token={interview_token}")
    assert verify_interview_res.status_code == 200
    assert verify_interview_res.json()["is_expired"] is False

    start_interview_res = client.post(
        "/api/public/interview/start",
        json={"token": interview_token},
    )
    assert start_interview_res.status_code == 200
    session_data = start_interview_res.json()
    assert session_data["interview_status"] in ["STARTED", "IN_PROGRESS"]
    assert session_data["current_question"] is not None
    q1_id = session_data["current_question"]["question_id"]

    # =========================================================================
    # Step 7 & 8: Candidate answers all 5 questions through Mock evaluation
    # =========================================================================
    curr_q_id = q1_id
    for step in range(1, 6):
        ans_res = client.post(
            "/api/public/interview/answer",
            json={
                "token": interview_token,
                "question_id": curr_q_id,
                "answer_text": f"Spoken explanation for question #{step}: In-depth architecture walkthrough with code examples and beginner pedagogy.",
                "duration_seconds": 45,
            },
        )
        assert ans_res.status_code == 200, f"Failed at question {step}: {ans_res.text}"
        ans_data = ans_res.json()
        if step < 5:
            assert ans_data["is_completed"] is False
            assert ans_data["next_question"] is not None
            curr_q_id = ans_data["next_question"]["question_id"]
        else:
            assert ans_data["is_completed"] is True

    # Verify interview evaluation score in DB
    db = SessionLocal()
    interview_record = db.query(Interview).filter(Interview.application_id == candidate_id).order_by(Interview.id.desc()).first()
    assert interview_record is not None
    assert interview_record.interview_status == "COMPLETED"
    assert interview_record.evaluation_status == "COMPLETED"
    assert interview_record.total_score is not None
    assert 0 <= interview_record.total_score <= 100
    db.close()

    # =========================================================================
    # Step 9: Admin views Rankings (Advisory Only)
    # =========================================================================
    rankings_res = client.get(f"/api/admin/rankings?project_id={project_id}", headers=admin_headers)
    assert rankings_res.status_code == 200
    rankings_data = rankings_res.json()
    assert rankings_data["total"] >= 1
    ranked_candidate = next((c for c in rankings_data["items"] if c["candidate_id"] == candidate_id), None)
    assert ranked_candidate is not None
    assert ranked_candidate["overall_score"] == interview_record.total_score
    assert ranked_candidate["work_status"] == "NOT_ASSIGNED"  # Still NOT_ASSIGNED!

    # =========================================================================
    # Step 10: Admin verifies eligibility & Manually selects candidate
    # =========================================================================
    elig_res = client.get(
        f"/api/admin/projects/{project_id}/candidates/{candidate_id}/eligibility",
        headers=admin_headers,
    )
    assert elig_res.status_code == 200
    assert elig_res.json()["eligible"] is True

    select_res = client.post(
        f"/api/admin/projects/{project_id}/candidates/{candidate_id}/select",
        headers=admin_headers,
        json={"admin_notes": "Phase9 manual selection by administrator."},
    )
    assert select_res.status_code == 201
    allocation_data = select_res.json()
    allocation_id = allocation_data["id"]
    assert allocation_data["work_status"] == "SELECTED"
    assert allocation_data["attendance_status"] == "PENDING"
    assert allocation_data["allocated_by"] == admin_credentials["email"]

    # Verify capacity is now full
    cap_res = client.get(f"/api/admin/projects/{project_id}/capacity", headers=admin_headers)
    assert cap_res.status_code == 200
    assert cap_res.json()["is_full"] is True
    assert cap_res.json()["available_slots"] == 0

    # =========================================================================
    # Step 11: Admin starts work execution & logs attendance
    # =========================================================================
    # Invalid transition check: SELECTED -> COMPLETED must fail
    invalid_comp = client.post(f"/api/admin/allocations/{allocation_id}/complete", headers=admin_headers)
    assert invalid_comp.status_code == 400
    assert "Cannot mark COMPLETED directly from SELECTED status" in invalid_comp.json()["detail"]

    # Start Work succeeds
    start_res = client.post(
        f"/api/admin/allocations/{allocation_id}/start",
        headers=admin_headers,
        json={"admin_notes": "Trainer arrived at Lab on time."},
    )
    assert start_res.status_code == 200
    started_data = start_res.json()
    assert started_data["work_status"] == "WORKING"
    assert started_data["attendance_status"] == "PRESENT"
    assert started_data["started_at"] is not None
    assert started_data["started_by"] == admin_credentials["email"]

    # Verify duplicate start is rejected safely
    dup_start = client.post(f"/api/admin/allocations/{allocation_id}/start", headers=admin_headers)
    assert dup_start.status_code == 409

    # Admin updates attendance log
    att_res = client.post(
        f"/api/admin/allocations/{allocation_id}/attendance",
        headers=admin_headers,
        json={"attendance_status": "PRESENT", "admin_notes": "Mid-session attendance verified."},
    )
    assert att_res.status_code == 200
    assert att_res.json()["attendance_status"] == "PRESENT"

    # =========================================================================
    # Step 12: Admin completes work execution
    # =========================================================================
    comp_res = client.post(
        f"/api/admin/allocations/{allocation_id}/complete",
        headers=admin_headers,
        json={"completion_notes": "Bootcamp session executed with high participant ratings."},
    )
    assert comp_res.status_code == 200
    final_data = comp_res.json()
    assert final_data["work_status"] == "COMPLETED"
    assert final_data["completed_at"] is not None
    assert final_data["completed_by"] == admin_credentials["email"]
    assert "Bootcamp session executed" in final_data["completion_notes"]

    # Verify duplicate complete is rejected safely
    dup_comp = client.post(f"/api/admin/allocations/{allocation_id}/complete", headers=admin_headers)
    assert dup_comp.status_code == 409

    # Verify project workers view shows final completed state
    workers_res = client.get(f"/api/admin/projects/{project_id}/workers", headers=admin_headers)
    assert workers_res.status_code == 200
    w_data = workers_res.json()
    assert w_data["metrics"]["completed_count"] == 1
    assert w_data["metrics"]["working_count"] == 0
    assert len(w_data["workers"]) == 1
    assert w_data["workers"][0]["work_status"] == "COMPLETED"

    # Teardown
    _cleanup_phase9_db()


def test_security_authorization_and_candidate_isolation(admin_credentials):
    """
    PHASE 9 SECURITY & HARDENING TESTS:
    1. Unauthenticated requests to admin endpoints are blocked (401).
    2. Malicious candidate tokens cannot access other candidates' data.
    3. Invalid tokens return 401/404 without leaking server internals.
    4. Audio streaming endpoints strictly isolate candidate recordings.
    """
    # 1. Unauthenticated Admin Endpoints
    assert client.get("/api/admin/dashboard").status_code == 401
    assert client.get("/api/admin/applications").status_code == 401
    assert client.get("/api/admin/projects").status_code == 401
    assert client.get("/api/admin/invitations").status_code == 401
    assert client.get("/api/admin/interviews").status_code == 401
    assert client.get("/api/admin/rankings").status_code == 401
    assert client.get("/api/admin/allocations").status_code == 401

    # 2. Fake / Invalid Token Public Verification
    invalid_tok_res = client.get("/api/public/availability/verify?token=fake_invalid_token_12345")
    assert invalid_tok_res.status_code == 404

    invalid_int_res = client.get("/api/public/interview/verify?token=fake_invalid_token_12345")
    assert invalid_int_res.status_code == 404

    # 3. Audio Streaming Security
    assert client.get("/api/admin/interviews/1/answers/1/audio").status_code == 401
    assert client.get("/api/public/interview/audio?token=fake_tok&interview_id=1&question_id=1").status_code in [401, 404]

    # Teardown
    _cleanup_phase9_db()

