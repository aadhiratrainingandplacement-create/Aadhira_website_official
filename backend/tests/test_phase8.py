import os
import pytest
from datetime import datetime, timezone, timedelta
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.main import app
from app.database import get_db, SessionLocal
from app.models.admin import Admin
from app.models.application import Application
from app.models.project import Project
from app.models.invitation import CandidateInvitation
from app.models.interview import Interview, InterviewQuestion, InterviewAnswer, InterviewEvaluation
from app.models.allocation import ProjectAllocation
from app.services.auth_service import hash_password, create_access_token

client = TestClient(app)


def _cleanup_phase8_db():
    db = SessionLocal()
    try:
        db.execute(text("DELETE FROM project_allocations WHERE admin_notes LIKE '%Phase8%' OR allocated_by LIKE '%phase8%' OR started_by LIKE '%phase8%'"))
        db.execute(text("DELETE FROM applications WHERE reference_id LIKE 'APP-P8-%'"))
        db.execute(text("DELETE FROM projects WHERE name LIKE 'P8 %'"))
        db.commit()
    finally:
        db.close()


@pytest.fixture(scope="module")
def admin_token():
    db = SessionLocal()
    try:
        admin = db.query(Admin).filter(Admin.email == "admin_phase8@aadhira.com").first()
        if not admin:
            admin = Admin(
                email="admin_phase8@aadhira.com",
                password_hash=hash_password("AdminPass123!"),
                role="SUPER_ADMIN",
                is_active=True,
            )
            db.add(admin)
            db.commit()
            db.refresh(admin)
        token = create_access_token(admin)
        return token
    finally:
        db.close()


@pytest.fixture(scope="module")
def seeded_phase8_data():
    _cleanup_phase8_db()
    db = SessionLocal()
    try:
        # 1. Create Projects
        p1 = Project(
            name="P8 Java Masterclass",
            institution="Coimbatore Institute of Technology",
            domain="P8-Java",
            work_date="2026-12-01",
            work_time="09:00 AM - 05:00 PM",
            start_time="09:00 AM",
            end_time="05:00 PM",
            mode="OFFLINE",
            location="Lab 102, CIT, Coimbatore",
            trainers_required=2,
            requirements="Java 21, Spring Boot, Microservices",
            status="ACTIVE",
        )
        p2 = Project(
            name="P8 Cloud Architecture",
            institution="Kumaraguru College of Technology",
            domain="P8-Cloud",
            work_date="2026-12-05",
            work_time="10:00 AM - 04:00 PM",
            start_time="10:00 AM",
            end_time="04:00 PM",
            mode="OFFLINE",
            location="Auditorium B, KCT",
            trainers_required=1,
            requirements="AWS, Kubernetes, Terraform",
            status="ACTIVE",
        )
        db.add_all([p1, p2])
        db.commit()
        db.refresh(p1)
        db.refresh(p2)

        # 2. Create Candidates
        c1 = Application(
            name="P8 Ananya Sharma",
            email="ananya_p8@test.com",
            phone="9876543201",
            interested_area="P8-Java",
            profile_type="TRAINER",
            status="ACCEPTED",
            reference_id="APP-P8-001",
        )
        c2 = Application(
            name="P8 Bala Murugan",
            email="bala_p8@test.com",
            phone="9876543202",
            interested_area="P8-Java",
            profile_type="TRAINER",
            status="ACCEPTED",
            reference_id="APP-P8-002",
        )
        c3 = Application(
            name="P8 Chetan Kumar",
            email="chetan_p8@test.com",
            phone="9876543203",
            interested_area="P8-Java",
            profile_type="TRAINER",
            status="ACCEPTED",
            reference_id="APP-P8-003",
        )
        c4_other_proj = Application(
            name="P8 Divya Ramesh",
            email="divya_p8@test.com",
            phone="9876543204",
            interested_area="P8-Cloud",
            profile_type="TRAINER",
            status="ACCEPTED",
            reference_id="APP-P8-004",
        )
        db.add_all([c1, c2, c3, c4_other_proj])
        db.commit()
        db.refresh(c1)
        db.refresh(c2)
        db.refresh(c3)
        db.refresh(c4_other_proj)

        # 3. Create Allocations with SELECTED status
        now = datetime.now(timezone.utc)
        alloc1 = ProjectAllocation(
            project_id=p1.id,
            application_id=c1.id,
            work_status="SELECTED",
            attendance_status="PENDING",
            allocated_at=now,
            allocated_by="admin_phase8@aadhira.com",
            admin_notes="Phase8 initial selection Candidate 1",
        )
        alloc2 = ProjectAllocation(
            project_id=p1.id,
            application_id=c2.id,
            work_status="SELECTED",
            attendance_status="PENDING",
            allocated_at=now,
            allocated_by="admin_phase8@aadhira.com",
            admin_notes="Phase8 initial selection Candidate 2",
        )
        alloc3_other = ProjectAllocation(
            project_id=p2.id,
            application_id=c4_other_proj.id,
            work_status="SELECTED",
            attendance_status="PENDING",
            allocated_at=now,
            allocated_by="admin_phase8@aadhira.com",
            admin_notes="Phase8 selection for P2",
        )
        db.add_all([alloc1, alloc2, alloc3_other])
        db.commit()
        db.refresh(alloc1)
        db.refresh(alloc2)
        db.refresh(alloc3_other)

        return {
            "p1_id": p1.id,
            "p2_id": p2.id,
            "c1_id": c1.id,
            "c2_id": c2.id,
            "c3_id": c3.id,
            "c4_id": c4_other_proj.id,
            "alloc1_id": alloc1.id,
            "alloc2_id": alloc2.id,
            "alloc3_id": alloc3_other.id,
        }
    finally:
        db.close()


def test_admin_can_view_selected_workers(admin_token, seeded_phase8_data):
    """1. Admin can view selected workers and metrics for a project."""
    p1_id = seeded_phase8_data["p1_id"]
    headers = {"Authorization": f"Bearer {admin_token}"}
    res = client.get(f"/api/admin/projects/{p1_id}/workers", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["project"]["project_id"] == p1_id
    assert data["metrics"]["trainers_required"] == 2
    assert data["metrics"]["selected_count"] == 2
    assert data["metrics"]["working_count"] == 0
    assert data["metrics"]["completed_count"] == 0
    assert len(data["workers"]) == 2
    for w in data["workers"]:
        assert w["work_status"] == "SELECTED"
        assert w["attendance_status"] == "PENDING"


def test_non_admin_cannot_access_work_endpoints(seeded_phase8_data):
    """2. Non-admin / unauthenticated requests cannot access work execution endpoints."""
    alloc1_id = seeded_phase8_data["alloc1_id"]
    p1_id = seeded_phase8_data["p1_id"]

    # Start work without token
    res = client.post(f"/api/admin/allocations/{alloc1_id}/start")
    assert res.status_code == 401

    # Record attendance without token
    res = client.post(f"/api/admin/allocations/{alloc1_id}/attendance", json={"attendance_status": "PRESENT"})
    assert res.status_code == 401

    # Complete work without token
    res = client.post(f"/api/admin/allocations/{alloc1_id}/complete")
    assert res.status_code == 401

    # Get project workers without token
    res = client.get(f"/api/admin/projects/{p1_id}/workers")
    assert res.status_code == 401


def test_candidate_cannot_mutate_work_status(seeded_phase8_data):
    """3. Candidate cannot mutate work status directly or spoof admin identity."""
    alloc1_id = seeded_phase8_data["alloc1_id"]
    bogus_headers = {"Authorization": "Bearer candidate-fake-token-12345"}
    res = client.post(f"/api/admin/allocations/{alloc1_id}/start", headers=bogus_headers)
    assert res.status_code == 401


def test_selected_to_working_succeeds_and_generates_server_metadata(admin_token, seeded_phase8_data):
    """4, 10, 12, 13, 16. SELECTED -> WORKING succeeds, sets PRESENT, server-generated started_at, started_by, admin note."""
    alloc1_id = seeded_phase8_data["alloc1_id"]
    headers = {"Authorization": f"Bearer {admin_token}"}
    payload = {"admin_notes": "Trainer arrived on time and started session."}

    res = client.post(f"/api/admin/allocations/{alloc1_id}/start", headers=headers, json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["work_status"] == "WORKING"
    assert data["attendance_status"] == "PRESENT"
    assert data["started_at"] is not None
    assert data["started_by"] == "admin_phase8@aadhira.com"
    assert "Trainer arrived on time and started session." in data["admin_notes"]


def test_duplicate_start_is_rejected_safely(admin_token, seeded_phase8_data):
    """18, 20. Attempting to start work on an already WORKING candidate is rejected with 409 Conflict."""
    alloc1_id = seeded_phase8_data["alloc1_id"]
    headers = {"Authorization": f"Bearer {admin_token}"}
    res = client.post(f"/api/admin/allocations/{alloc1_id}/start", headers=headers)
    assert res.status_code == 409
    assert "already marked as WORKING" in res.json()["detail"]


def test_selected_to_completed_is_rejected(admin_token, seeded_phase8_data):
    """6. Direct transition SELECTED -> COMPLETED is strictly rejected (must be WORKING first)."""
    alloc2_id = seeded_phase8_data["alloc2_id"]  # still SELECTED
    headers = {"Authorization": f"Bearer {admin_token}"}
    res = client.post(f"/api/admin/allocations/{alloc2_id}/complete", headers=headers)
    assert res.status_code == 400
    assert "Cannot mark COMPLETED directly from SELECTED status" in res.json()["detail"]


def test_working_to_completed_succeeds_and_generates_server_metadata(admin_token, seeded_phase8_data):
    """5, 11, 12. WORKING -> COMPLETED succeeds, records server completed_at and completed_by."""
    alloc1_id = seeded_phase8_data["alloc1_id"]  # is in WORKING status
    headers = {"Authorization": f"Bearer {admin_token}"}
    payload = {"completion_notes": "Training successfully concluded. Feedback was excellent."}

    res = client.post(f"/api/admin/allocations/{alloc1_id}/complete", headers=headers, json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["work_status"] == "COMPLETED"
    assert data["completed_at"] is not None
    assert data["completed_by"] == "admin_phase8@aadhira.com"
    assert data["completion_notes"] == "Training successfully concluded. Feedback was excellent."


def test_completed_to_working_is_rejected(admin_token, seeded_phase8_data):
    """8. Transition COMPLETED -> WORKING is rejected."""
    alloc1_id = seeded_phase8_data["alloc1_id"]  # now COMPLETED
    headers = {"Authorization": f"Bearer {admin_token}"}
    res = client.post(f"/api/admin/allocations/{alloc1_id}/start", headers=headers)
    assert res.status_code == 409
    assert "Cannot start work for an already COMPLETED allocation" in res.json()["detail"]


def test_completed_to_completed_duplicate_is_rejected(admin_token, seeded_phase8_data):
    """9, 19. Duplicate completion request is rejected safely with 409 Conflict."""
    alloc1_id = seeded_phase8_data["alloc1_id"]  # already COMPLETED
    headers = {"Authorization": f"Bearer {admin_token}"}
    res = client.post(f"/api/admin/allocations/{alloc1_id}/complete", headers=headers)
    assert res.status_code == 409
    assert "already been marked COMPLETED" in res.json()["detail"]


def test_not_assigned_to_working_is_rejected(admin_token):
    """7. Attempting to start work on a non-existent allocation returns 404."""
    headers = {"Authorization": f"Bearer {admin_token}"}
    res = client.post("/api/admin/allocations/999999/start", headers=headers)
    assert res.status_code == 404


def test_attendance_can_be_marked_absent_without_marking_completed(admin_token, seeded_phase8_data):
    """14, 15. Attendance can be marked ABSENT, and ABSENT does NOT make candidate COMPLETED."""
    alloc2_id = seeded_phase8_data["alloc2_id"]  # SELECTED
    headers = {"Authorization": f"Bearer {admin_token}"}
    payload = {
        "attendance_status": "ABSENT",
        "admin_notes": "Trainer informed illness and could not attend.",
    }
    res = client.post(f"/api/admin/allocations/{alloc2_id}/attendance", headers=headers, json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["attendance_status"] == "ABSENT"
    assert data["work_status"] == "SELECTED"  # Remains SELECTED, NOT COMPLETED!
    assert data["completed_at"] is None
    assert "Trainer informed illness and could not attend." in data["admin_notes"]


def test_project_worker_list_scoping_and_metrics(admin_token, seeded_phase8_data):
    """21, 22. Project worker list is correctly scoped to the project and metrics reflect live status."""
    p1_id = seeded_phase8_data["p1_id"]
    p2_id = seeded_phase8_data["p2_id"]
    headers = {"Authorization": f"Bearer {admin_token}"}

    # Verify P1 workers: 1 COMPLETED (alloc1), 1 SELECTED/ABSENT (alloc2)
    res_p1 = client.get(f"/api/admin/projects/{p1_id}/workers", headers=headers)
    assert res_p1.status_code == 200
    data_p1 = res_p1.json()
    assert len(data_p1["workers"]) == 2
    assert data_p1["metrics"]["trainers_required"] == 2
    assert data_p1["metrics"]["selected_count"] == 1
    assert data_p1["metrics"]["working_count"] == 0
    assert data_p1["metrics"]["completed_count"] == 1
    assert data_p1["metrics"]["absent_count"] == 1
    assert data_p1["metrics"]["present_count"] == 1

    # Verify P2 workers: 1 SELECTED (alloc3_other)
    res_p2 = client.get(f"/api/admin/projects/{p2_id}/workers", headers=headers)
    assert res_p2.status_code == 200
    data_p2 = res_p2.json()
    assert len(data_p2["workers"]) == 1
    assert data_p2["workers"][0]["id"] == seeded_phase8_data["alloc3_id"]
    assert data_p2["metrics"]["selected_count"] == 1
    assert data_p2["metrics"]["completed_count"] == 0


def test_candidate_cannot_modify_admin_notes(admin_token, seeded_phase8_data):
    """17. Candidate/public endpoints do not expose or permit modification of admin notes."""
    alloc1_id = seeded_phase8_data["alloc1_id"]
    # Verify unauthorized request cannot access or edit notes
    res = client.post(
        f"/api/admin/allocations/{alloc1_id}/attendance",
        json={"attendance_status": "PRESENT", "admin_notes": "Hacked note"}
    )
    assert res.status_code == 401


def test_phase7_allocation_and_phase6_ranking_remain_intact(admin_token, seeded_phase8_data):
    """23, 24, 25. Phase 7 allocations and Phase 6 rankings remain intact and read-only."""
    headers = {"Authorization": f"Bearer {admin_token}"}
    p1_id = seeded_phase8_data["p1_id"]

    # Allocations list endpoint still returns correct allocations
    res = client.get(f"/api/admin/allocations?project_id={p1_id}", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["total"] == 2

    # Project capacity summary endpoint still functions
    res_cap = client.get(f"/api/admin/projects/{p1_id}/capacity", headers=headers)
    assert res_cap.status_code == 200
    cap = res_cap.json()
    assert cap["project_id"] == p1_id
    assert cap["trainers_required"] == 2
