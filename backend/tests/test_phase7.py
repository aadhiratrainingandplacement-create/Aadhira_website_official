import os
import pytest
from datetime import datetime, timezone, timedelta
from unittest.mock import patch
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


def _cleanup_phase7_db():
    db = SessionLocal()
    try:
        db.execute(text("DELETE FROM project_allocations WHERE admin_notes LIKE '%Phase7%' OR allocated_by LIKE '%phase7%'"))
        db.execute(text("DELETE FROM applications WHERE reference_id LIKE 'APP-P7-%'"))
        db.execute(text("DELETE FROM projects WHERE name LIKE 'P7 %'"))
        db.commit()
    finally:
        db.close()


@pytest.fixture(scope="module")
def admin_token():
    db = SessionLocal()
    try:
        admin = db.query(Admin).filter(Admin.email == "admin_phase7@aadhira.com").first()
        if not admin:
            admin = Admin(
                email="admin_phase7@aadhira.com",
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
def seeded_phase7_data():
    _cleanup_phase7_db()
    db = SessionLocal()
    try:
        # 1. Create Projects
        p1 = Project(
            name="P7 Python Bootcamp",
            institution="PSG College of Technology",
            domain="P7-FullStack",
            work_date="2026-11-15",
            work_time="09:00 AM - 04:00 PM",
            start_time="09:00 AM",
            end_time="04:00 PM",
            mode="OFFLINE",
            location="Lab 3, PSG Tech, Coimbatore",
            trainers_required=2,
            requirements="Python 3.12, OOP, FastAPI basics",
            status="ACTIVE",
        )
        p_open = Project(
            name="P7 Open Capacity Track",
            institution="SRM University",
            domain="P7-FullStack",
            work_date="2026-11-25",
            work_time="10:00 AM - 04:00 PM",
            start_time="10:00 AM",
            end_time="04:00 PM",
            mode="OFFLINE",
            location="SRM Tech Park",
            trainers_required=10,  # Open capacity
            status="ACTIVE",
        )
        p_conflict = Project(
            name="P7 Conflict Program",
            institution="Amrita University",
            domain="P7-FullStack",
            work_date="2026-11-15",  # Same date as P1!
            work_time="10:00 AM - 05:00 PM",
            start_time="10:00 AM",
            end_time="05:00 PM",
            mode="OFFLINE",
            location="Amrita Campus",
            trainers_required=1,
            status="ACTIVE",
        )
        p_inactive = Project(
            name="P7 Inactive Program",
            institution="Anna University",
            domain="P7-FullStack",
            work_date="2026-11-20",
            work_time="09:00 AM - 01:00 PM",
            mode="OFFLINE",
            location="Chennai",
            trainers_required=1,
            status="CANCELLED",
        )
        db.add_all([p1, p_open, p_conflict, p_inactive])
        db.commit()
        db.refresh(p1)
        db.refresh(p_open)
        db.refresh(p_conflict)
        db.refresh(p_inactive)

        p1_id = p1.id
        p_open_id = p_open.id
        p_conflict_id = p_conflict.id
        p_inactive_id = p_inactive.id

        # 2. Create Applications
        app_rank1 = Application(
            reference_id="APP-P7-001",
            profile_type="trainer",
            interested_area="P7-FullStack",
            name="Aarav Sharma",
            email="aarav.p7@example.com",
            phone="9876543201",
            city="Coimbatore",
            status="UNDER_REVIEW",
        )
        app_rank2 = Application(
            reference_id="APP-P7-002",
            profile_type="trainer",
            interested_area="P7-FullStack",
            name="Bhavna Nair",
            email="bhavna.p7@example.com",
            phone="9876543202",
            city="Coimbatore",
            status="UNDER_REVIEW",
        )
        app_rank3 = Application(
            reference_id="APP-P7-003",
            profile_type="trainer",
            interested_area="P7-FullStack",
            name="Chetan Rao",
            email="chetan.p7@example.com",
            phone="9876543203",
            city="Chennai",
            status="UNDER_REVIEW",
        )
        app_unavail = Application(
            reference_id="APP-P7-004",
            profile_type="trainer",
            interested_area="P7-FullStack",
            name="Deepa Iyer",
            email="deepa.p7@example.com",
            phone="9876543204",
            city="Bengaluru",
            status="UNDER_REVIEW",
        )
        app_uneval = Application(
            reference_id="APP-P7-005",
            profile_type="trainer",
            interested_area="P7-FullStack",
            name="Eashan Verma",
            email="eashan.p7@example.com",
            phone="9876543205",
            city="Hyderabad",
            status="UNDER_REVIEW",
        )

        db.add_all([app_rank1, app_rank2, app_rank3, app_unavail, app_uneval])
        db.commit()
        for a in [app_rank1, app_rank2, app_rank3, app_unavail, app_uneval]:
            db.refresh(a)

        app1_id = app_rank1.id
        app2_id = app_rank2.id
        app3_id = app_rank3.id
        app_unavail_id = app_unavail.id
        app_uneval_id = app_uneval.id

        # 3. Create Invitations
        inv1 = CandidateInvitation(
            application_id=app1_id,
            project_id=p1_id,
            availability_token="TOKEN_P7_INV1_AVAIL",
            interview_token="TOKEN_P7_INV1_INT",
            availability_status="AVAILABLE",
            invitation_status="RESPONDED",
            interview_status="COMPLETED",
        )
        inv2 = CandidateInvitation(
            application_id=app2_id,
            project_id=p1_id,
            availability_token="TOKEN_P7_INV2_AVAIL",
            interview_token="TOKEN_P7_INV2_INT",
            availability_status="AVAILABLE",
            invitation_status="RESPONDED",
            interview_status="COMPLETED",
        )
        inv3 = CandidateInvitation(
            application_id=app3_id,
            project_id=p1_id,
            availability_token="TOKEN_P7_INV3_AVAIL",
            interview_token="TOKEN_P7_INV3_INT",
            availability_status="AVAILABLE",
            invitation_status="RESPONDED",
            interview_status="COMPLETED",
        )
        inv_unavail = CandidateInvitation(
            application_id=app_unavail_id,
            project_id=p_open_id,
            availability_token="TOKEN_P7_INV4_AVAIL",
            interview_token="TOKEN_P7_INV4_INT",
            availability_status="NOT_AVAILABLE",  # Unavailable
            invitation_status="RESPONDED",
            interview_status="COMPLETED",
        )
        inv_uneval = CandidateInvitation(
            application_id=app_uneval_id,
            project_id=p_open_id,
            availability_token="TOKEN_P7_INV5_AVAIL",
            interview_token="TOKEN_P7_INV5_INT",
            availability_status="AVAILABLE",
            invitation_status="RESPONDED",
            interview_status="STARTED",
        )
        db.add_all([inv1, inv2, inv3, inv_unavail, inv_uneval])
        db.commit()
        for inv in [inv1, inv2, inv3, inv_unavail, inv_uneval]:
            db.refresh(inv)

        # 4. Create Interviews & Evaluations
        now = datetime.now(timezone.utc)
        int1 = Interview(
            application_id=app1_id,
            invitation_id=inv1.id,
            project_id=p1_id,
            interview_status="COMPLETED",
            stt_status="COMPLETED",
            evaluation_status="COMPLETED",
            total_score=92,
            technical_knowledge_score=24,
            accuracy_score=14,
            problem_solving_score=14,
            communication_score=14,
            teaching_ability_score=13,
            topic_explanation_score=13,
            completed_at=now - timedelta(hours=3),
        )
        int2 = Interview(
            application_id=app2_id,
            invitation_id=inv2.id,
            project_id=p1_id,
            interview_status="COMPLETED",
            stt_status="COMPLETED",
            evaluation_status="COMPLETED",
            total_score=88,
            technical_knowledge_score=23,
            accuracy_score=13,
            problem_solving_score=13,
            communication_score=13,
            teaching_ability_score=13,
            topic_explanation_score=13,
            completed_at=now - timedelta(hours=2),
        )
        int3 = Interview(
            application_id=app3_id,
            invitation_id=inv3.id,
            project_id=p1_id,
            interview_status="COMPLETED",
            stt_status="COMPLETED",
            evaluation_status="COMPLETED",
            total_score=84,
            technical_knowledge_score=21,
            accuracy_score=13,
            problem_solving_score=12,
            communication_score=13,
            teaching_ability_score=12,
            topic_explanation_score=13,
            completed_at=now - timedelta(hours=1),
        )
        int_unavail = Interview(
            application_id=app_unavail_id,
            invitation_id=inv_unavail.id,
            project_id=p_open_id,
            interview_status="COMPLETED",
            stt_status="COMPLETED",
            evaluation_status="COMPLETED",
            total_score=80,
            completed_at=now - timedelta(minutes=45),
        )
        int_uneval = Interview(
            application_id=app_uneval_id,
            invitation_id=inv_uneval.id,
            project_id=p_open_id,
            interview_status="STARTED",
            stt_status="PENDING",
            evaluation_status="PENDING",
            total_score=None,
        )

        db.add_all([int1, int2, int3, int_unavail, int_uneval])
        db.commit()

        yield {
            "p1_id": p1_id,
            "p_open_id": p_open_id,
            "p_conflict_id": p_conflict_id,
            "p_inactive_id": p_inactive_id,
            "app1_id": app1_id,
            "app2_id": app2_id,
            "app3_id": app3_id,
            "app_unavail_id": app_unavail_id,
            "app_uneval_id": app_uneval_id,
        }
    finally:
        db.close()
        _cleanup_phase7_db()


def test_admin_can_select_eligible_candidate(admin_token, seeded_phase7_data):
    """Admin can select an eligible candidate and allocation record is created."""
    p1_id = seeded_phase7_data["p1_id"]
    app2_id = seeded_phase7_data["app2_id"]  # Bhavna (Rank 2)

    with patch("app.services.allocation_service.send_selection_confirmation_email") as mock_email:
        mock_email.return_value = (True, "Live email delivered.")

        res = client.post(
            f"/api/admin/projects/{p1_id}/candidates/{app2_id}/select",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"admin_notes": "Phase7 selected Rank 2 candidate for Python track."},
        )

        assert res.status_code == 201
        data = res.json()
        assert data["project_id"] == p1_id
        assert data["application_id"] == app2_id
        assert data["work_status"] == "SELECTED"
        assert data["allocated_by"] == "admin_phase7@aadhira.com"
        assert data["admin_notes"] == "Phase7 selected Rank 2 candidate for Python track."
        assert data["notification_status"] == "SENT"
        assert data["email_sent_successfully"] is True
        mock_email.assert_called_once()

    # Verify Application status became ACCEPTED
    db = SessionLocal()
    try:
        updated_app = db.query(Application).filter(Application.id == app2_id).first()
        assert updated_app.status == "ACCEPTED"
    finally:
        db.close()


def test_non_admin_cannot_select_candidate(seeded_phase7_data):
    """Unauthenticated or candidate requests cannot access selection endpoint."""
    p1_id = seeded_phase7_data["p1_id"]
    app1_id = seeded_phase7_data["app1_id"]

    res = client.post(f"/api/admin/projects/{p1_id}/candidates/{app1_id}/select")
    assert res.status_code in [401, 403]


def test_any_rank_can_be_selected_not_just_rank_1(admin_token, seeded_phase7_data):
    """Admin can manually select Rank 1 or Rank 3 (manual selection choice)."""
    p1_id = seeded_phase7_data["p1_id"]
    app1_id = seeded_phase7_data["app1_id"]  # Aarav (Rank 1)

    with patch("app.services.allocation_service.send_selection_confirmation_email") as mock_email:
        mock_email.return_value = (True, "Email delivered.")

        res = client.post(
            f"/api/admin/projects/{p1_id}/candidates/{app1_id}/select",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"admin_notes": "Phase7 selecting Rank 1 candidate."},
        )
        assert res.status_code == 201
        assert res.json()["work_status"] == "SELECTED"


def test_duplicate_selection_is_rejected(admin_token, seeded_phase7_data):
    """Attempting to re-select an already selected candidate returns 409 Conflict."""
    p1_id = seeded_phase7_data["p1_id"]
    app1_id = seeded_phase7_data["app1_id"]  # Already selected above

    res = client.post(
        f"/api/admin/projects/{p1_id}/candidates/{app1_id}/select",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"admin_notes": "Duplicate selection attempt."},
    )
    assert res.status_code == 409
    assert "already selected" in res.json()["detail"].lower()


def test_project_capacity_is_enforced(admin_token, seeded_phase7_data):
    """When trainers_required is reached (2/2 for P1), further allocations are rejected."""
    p1_id = seeded_phase7_data["p1_id"]
    app3_id = seeded_phase7_data["app3_id"]  # Chetan (Rank 3)

    # p1 requires 2 trainers. app1 and app2 are already selected. Capacity is 2/2.
    res = client.post(
        f"/api/admin/projects/{p1_id}/candidates/{app3_id}/select",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert res.status_code == 409
    assert "capacity" in res.json()["detail"].lower()


def test_candidate_must_be_available(admin_token, seeded_phase7_data):
    """Candidate with NOT_AVAILABLE status cannot be selected."""
    p_open_id = seeded_phase7_data["p_open_id"]
    app_unavail_id = seeded_phase7_data["app_unavail_id"]

    res = client.post(
        f"/api/admin/projects/{p_open_id}/candidates/{app_unavail_id}/select",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert res.status_code == 400
    assert "available" in res.json()["detail"].lower()


def test_candidate_without_completed_evaluation_cannot_be_selected(admin_token, seeded_phase7_data):
    """Candidate whose interview/evaluation is incomplete cannot be selected."""
    p_open_id = seeded_phase7_data["p_open_id"]
    app_uneval_id = seeded_phase7_data["app_uneval_id"]

    res = client.post(
        f"/api/admin/projects/{p_open_id}/candidates/{app_uneval_id}/select",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert res.status_code == 400
    assert "interview" in res.json()["detail"].lower() or "evaluation" in res.json()["detail"].lower()


def test_schedule_conflict_prevention(admin_token, seeded_phase7_data):
    """Candidate already allocated on 2026-11-15 cannot be allocated to another project on same date."""
    p_conflict_id = seeded_phase7_data["p_conflict_id"]  # Same date 2026-11-15
    app1_id = seeded_phase7_data["app1_id"]  # Already allocated to P1 on 2026-11-15

    # Create invitation for p_conflict
    db = SessionLocal()
    try:
        inv_conf = CandidateInvitation(
            application_id=app1_id,
            project_id=p_conflict_id,
            availability_token="TOKEN_P7_CONF_AVAIL",
            interview_token="TOKEN_P7_CONF_INT",
            availability_status="AVAILABLE",
            invitation_status="RESPONDED",
            interview_status="COMPLETED",
        )
        db.add(inv_conf)
        db.commit()
    finally:
        db.close()

    res = client.post(
        f"/api/admin/projects/{p_conflict_id}/candidates/{app1_id}/select",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert res.status_code == 409
    assert "schedule conflict" in res.json()["detail"].lower()


def test_other_candidates_are_not_automatically_rejected(seeded_phase7_data):
    """Selecting one candidate does NOT change unselected candidates to REJECTED."""
    db = SessionLocal()
    try:
        app3 = db.query(Application).filter(Application.reference_id == "APP-P7-003").first()
        # Chetan was not selected due to capacity, but must remain in UNDER_REVIEW
        assert app3.status == "UNDER_REVIEW"
        assert app3.status != "REJECTED"
    finally:
        db.close()


def test_working_and_completed_are_not_assigned(seeded_phase7_data):
    """Phase 7 allocations only set SELECTED, never WORKING or COMPLETED."""
    db = SessionLocal()
    try:
        allocations = db.query(ProjectAllocation).filter(ProjectAllocation.admin_notes.like("%Phase7%")).all()
        for a in allocations:
            assert a.work_status == "SELECTED"
            assert a.work_status != "WORKING"
            assert a.work_status != "COMPLETED"
    finally:
        db.close()


def test_email_failure_does_not_rollback_selection(admin_token, seeded_phase7_data):
    """When SMTP delivery fails, the allocation and ACCEPTED application status remain valid."""
    # Create new project and eligible candidate for this test
    db = SessionLocal()
    try:
        p_email_test = Project(
            name="P7 Email Resilience Test",
            institution="VIT University",
            domain="P7-FullStack",
            work_date="2026-12-01",
            work_time="10:00 AM - 01:00 PM",
            mode="ONLINE",
            location="MS Teams",
            trainers_required=1,
            status="ACTIVE",
        )
        app_email_test = Application(
            reference_id="APP-P7-EMAIL-01",
            profile_type="trainer",
            interested_area="P7-FullStack",
            name="Gita Roy",
            email="gita.p7@example.com",
            phone="9876543209",
            status="UNDER_REVIEW",
        )
        db.add_all([p_email_test, app_email_test])
        db.commit()
        db.refresh(p_email_test)
        db.refresh(app_email_test)

        p_test_id = p_email_test.id
        app_test_id = app_email_test.id

        inv = CandidateInvitation(
            application_id=app_test_id,
            project_id=p_test_id,
            availability_token="TOKEN_P7_EMAIL_AVAIL",
            interview_token="TOKEN_P7_EMAIL_INT",
            availability_status="AVAILABLE",
            invitation_status="RESPONDED",
            interview_status="COMPLETED",
        )
        db.add(inv)
        db.commit()
        db.refresh(inv)

        inter = Interview(
            application_id=app_test_id,
            invitation_id=inv.id,
            project_id=p_test_id,
            interview_status="COMPLETED",
            stt_status="COMPLETED",
            evaluation_status="COMPLETED",
            total_score=89,
            completed_at=datetime.now(timezone.utc),
        )
        db.add(inter)
        db.commit()
    finally:
        db.close()

    with patch("app.services.allocation_service.send_selection_confirmation_email") as mock_email:
        # Simulate SMTP network timeout
        mock_email.return_value = (False, "SMTP Connection Timeout (Simulated)")

        res = client.post(
            f"/api/admin/projects/{p_test_id}/candidates/{app_test_id}/select",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"admin_notes": "Testing email resilience."},
        )

        assert res.status_code == 201
        data = res.json()
        assert data["work_status"] == "SELECTED"
        assert data["notification_status"] == "FAILED"
        assert data["email_sent_successfully"] is False

    # Check DB allocation persists
    db = SessionLocal()
    try:
        alloc = db.query(ProjectAllocation).filter(ProjectAllocation.application_id == app_test_id).first()
        assert alloc is not None
        assert alloc.work_status == "SELECTED"
        assert alloc.notification_status == "FAILED"

        # Now test resend endpoint
        with patch("app.services.allocation_service.send_selection_confirmation_email") as mock_resend:
            mock_resend.return_value = (True, "Resend succeeded.")
            resend_res = client.post(
                f"/api/admin/allocations/{alloc.id}/resend-email",
                headers={"Authorization": f"Bearer {admin_token}"},
            )
            assert resend_res.status_code == 200
            assert resend_res.json()["notification_status"] == "SENT"
    finally:
        db.close()


def test_admin_can_view_allocations_and_capacity(admin_token, seeded_phase7_data):
    """Admin can query allocations list and project capacity summary."""
    p1_id = seeded_phase7_data["p1_id"]

    # 1. Capacity summary
    cap_res = client.get(
        f"/api/admin/projects/{p1_id}/capacity",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert cap_res.status_code == 200
    cap = cap_res.json()
    assert cap["trainers_required"] == 2
    assert cap["allocated_count"] == 2
    assert cap["available_slots"] == 0
    assert cap["is_full"] is True

    # 2. Allocations list
    alloc_res = client.get(
        f"/api/admin/allocations?project_id={p1_id}",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert alloc_res.status_code == 200
    alloc_list = alloc_res.json()
    assert alloc_list["total"] >= 2
    for item in alloc_list["items"]:
        assert item["project_id"] == p1_id
        assert item["work_status"] == "SELECTED"


def test_eligibility_precheck_endpoint(admin_token, seeded_phase7_data):
    """Read-only eligibility check returns rich status without side-effects."""
    p1_id = seeded_phase7_data["p1_id"]
    p_open_id = seeded_phase7_data["p_open_id"]
    app1_id = seeded_phase7_data["app1_id"]  # Already selected
    app_unavail_id = seeded_phase7_data["app_unavail_id"]  # Unavailable

    # Check already selected
    res1 = client.get(
        f"/api/admin/projects/{p1_id}/candidates/{app1_id}/eligibility",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert res1.status_code == 200
    data1 = res1.json()
    assert data1["is_already_selected"] is True
    assert data1["eligible"] is False

    # Check unavailable on p_open
    res2 = client.get(
        f"/api/admin/projects/{p_open_id}/candidates/{app_unavail_id}/eligibility",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert res2.status_code == 200
    data2 = res2.json()
    assert data2["eligible"] is False
    assert any("available" in r.lower() for r in data2["reasons"])


def test_reject_already_selected_candidate_raises_409(admin_token, seeded_phase7_data):
    """Attempting to reject a candidate who is already SELECTED for that project raises 409 Conflict."""
    p1_id = seeded_phase7_data["p1_id"]
    app1_id = seeded_phase7_data["app1_id"]  # Already SELECTED for p1

    res = client.post(
        "/api/admin/allocations/reject",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "project_id": p1_id,
            "application_id": app1_id,
            "reason": "Should fail because candidate is already selected.",
        },
    )
    assert res.status_code == 409
    assert "already selected" in res.json()["detail"].lower()


def test_reject_candidate_success_and_updates_status(admin_token, seeded_phase7_data):
    """Admin can reject candidate; allocation work_status is REJECTED and Application becomes REJECTED if no other active projects."""
    p1_id = seeded_phase7_data["p1_id"]
    app3_id = seeded_phase7_data["app3_id"]  # Chetan (Rank 3, not selected)

    with patch("app.services.allocation_service.send_rejection_email") as mock_reject_email:
        mock_reject_email.return_value = (True, "Mock rejection email delivered.")

        res = client.post(
            "/api/admin/allocations/reject",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "project_id": p1_id,
                "application_id": app3_id,
                "reason": "Scored below required curriculum delivery threshold.",
            },
        )
        assert res.status_code == 200
        data = res.json()
        assert data["success"] is True
        assert data["work_status"] == "REJECTED"
        assert data["application_status"] == "REJECTED"
        assert data["email_sent_successfully"] is True
        mock_reject_email.assert_called_once()

    # Verify DB state
    db = SessionLocal()
    try:
        alloc = (
            db.query(ProjectAllocation)
            .filter(
                ProjectAllocation.project_id == p1_id,
                ProjectAllocation.application_id == app3_id,
            )
            .first()
        )
        assert alloc is not None
        assert alloc.work_status == "REJECTED"
        assert alloc.admin_notes == "Scored below required curriculum delivery threshold."
        assert alloc.allocated_by == "admin_phase7@aadhira.com"

        app_record = db.query(Application).filter(Application.id == app3_id).first()
        assert app_record.status == "REJECTED"
    finally:
        db.close()


def test_reject_candidate_multi_project_isolation(admin_token, seeded_phase7_data):
    """Rejecting candidate from Project A does NOT mark Application as REJECTED if they have an active allocation on Project B."""
    p1_id = seeded_phase7_data["p1_id"]
    p_open_id = seeded_phase7_data["p_open_id"]
    app1_id = seeded_phase7_data["app1_id"]  # Already SELECTED for p1_id!

    db = SessionLocal()
    try:
        app1 = db.query(Application).filter(Application.id == app1_id).first()
        initial_status = app1.status
        assert initial_status in ["ACCEPTED", "UNDER_REVIEW"]
    finally:
        db.close()

    # Reject app1 from p_open_id (where they are NOT selected) using the alternative REST path
    with patch("app.services.allocation_service.send_rejection_email") as mock_reject_email:
        mock_reject_email.return_value = (True, "Mock email delivered.")

        res = client.post(
            f"/api/admin/projects/{p_open_id}/candidates/{app1_id}/reject",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"reason": "Not suitable for SRM track."},
        )
        assert res.status_code == 200
        data = res.json()
        assert data["work_status"] == "REJECTED"
        # Application status must NOT be REJECTED because app1 is still SELECTED on p1_id!
        assert data["application_status"] == initial_status
        assert data["application_status"] != "REJECTED"

    # Confirm in DB
    db = SessionLocal()
    try:
        app1_updated = db.query(Application).filter(Application.id == app1_id).first()
        assert app1_updated.status == initial_status
        assert app1_updated.status != "REJECTED"
    finally:
        db.close()


def test_reject_candidate_unauthenticated_fails(seeded_phase7_data):
    """Unauthenticated requests cannot reject candidates."""
    p1_id = seeded_phase7_data["p1_id"]
    app3_id = seeded_phase7_data["app3_id"]

    res = client.post(
        "/api/admin/allocations/reject",
        json={"project_id": p1_id, "application_id": app3_id},
    )
    assert res.status_code in [401, 403]

