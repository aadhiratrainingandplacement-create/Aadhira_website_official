import pytest
from datetime import datetime, timezone, timedelta
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from app.database import Base, engine, get_db
from app.models.admin import Admin
from app.models.application import Application
from app.models.project import Project
from app.models.invitation import CandidateInvitation
from app.models.interview import Interview, InterviewAnswer, InterviewEvaluation
from app.services.auth_service import hash_password, create_access_token


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture(scope="module")
def db_session():
    Base.metadata.create_all(bind=engine)
    db = next(get_db())
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(scope="module")
def admin_headers(db_session: Session):
    admin = db_session.query(Admin).filter(Admin.email == "admin_p6@aadhira.org").first()
    if not admin:
        admin = Admin(
            email="admin_p6@aadhira.org",
            password_hash=hash_password("AdminPass123!"),
            role="SUPER_ADMIN",
            is_active=True,
        )
        db_session.add(admin)
        db_session.commit()
        db_session.refresh(admin)

    token = create_access_token(admin)
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture(scope="module")
def seeded_data(db_session: Session):
    """Seed structured candidate and interview data for deterministic Phase 6 ranking tests."""
    # Clean up prior test run records with APP-P6- prefix
    old_apps = db_session.query(Application).filter(Application.reference_id.like("APP-P6-%")).all()
    for old_app in old_apps:
        db_session.delete(old_app)
    old_projs = db_session.query(Project).filter(
        Project.name.in_(["AI & Cloud Faculty Enablement", "Python Data Science Bootcamp"])
    ).all()
    for old_proj in old_projs:
        db_session.delete(old_proj)
    db_session.commit()

    # 1. Create a Test Project
    proj1 = Project(
        name="AI & Cloud Faculty Enablement",
        institution="Madras Institute of Tech",
        domain="Artificial Intelligence",
        work_date="2026-10-15",
        work_time="09:00 AM - 05:00 PM",
        location="Chennai",
        status="ACTIVE",
    )
    proj2 = Project(
        name="Python Data Science Bootcamp",
        institution="Coimbatore Tech Campus",
        domain="Python",
        work_date="2026-10-20",
        work_time="10:00 AM - 04:00 PM",
        location="Coimbatore",
        status="ACTIVE",
    )
    db_session.add_all([proj1, proj2])
    db_session.commit()
    db_session.refresh(proj1)
    db_session.refresh(proj2)

    now = datetime.now(timezone.utc)

    # 2. Candidate 1: High Scorer (Score 92) in AI
    app1 = Application(
        reference_id="APP-P6-001",
        profile_type="TRAINER",
        interested_area="Artificial Intelligence",
        name="Dr. Anand Kumar",
        email="anand.kumar@example.com",
        phone="9876543210",
        status="UNDER_REVIEW",
    )
    db_session.add(app1)
    db_session.commit()
    db_session.refresh(app1)

    inv1 = CandidateInvitation(
        application_id=app1.id,
        project_id=proj1.id,
        availability_token="tok_p6_avail_1",
        interview_token="tok_p6_int_1",
        availability_status="AVAILABLE",
        invitation_status="RESPONDED",
        interview_status="EVALUATED",
    )
    db_session.add(inv1)
    db_session.commit()
    db_session.refresh(inv1)

    int1 = Interview(
        application_id=app1.id,
        invitation_id=inv1.id,
        project_id=proj1.id,
        interview_status="COMPLETED",
        stt_status="COMPLETED",
        evaluation_status="COMPLETED",
        current_step=5,
        total_steps=5,
        total_score=92,
        technical_knowledge_score=24,
        accuracy_score=14,
        problem_solving_score=14,
        communication_score=14,
        teaching_ability_score=13,
        topic_explanation_score=13,
        evaluation_summary="Excellent technical depth and articulated lecture clarity.",
        completed_at=now - timedelta(hours=3),
    )
    db_session.add(int1)
    db_session.commit()
    db_session.refresh(int1)

    # 3. Candidate 2: Mid Scorer (Score 84) in AI
    app2 = Application(
        reference_id="APP-P6-002",
        profile_type="TRAINER",
        interested_area="Artificial Intelligence",
        name="Bhavana Ramesh",
        email="bhavana.r@example.com",
        phone="9876543211",
        status="UNDER_REVIEW",
    )
    db_session.add(app2)
    db_session.commit()
    db_session.refresh(app2)

    inv2 = CandidateInvitation(
        application_id=app2.id,
        project_id=proj1.id,
        availability_token="tok_p6_avail_2",
        interview_token="tok_p6_int_2",
        availability_status="AVAILABLE",
        invitation_status="RESPONDED",
        interview_status="EVALUATED",
    )
    db_session.add(inv2)
    db_session.commit()
    db_session.refresh(inv2)

    int2 = Interview(
        application_id=app2.id,
        invitation_id=inv2.id,
        project_id=proj1.id,
        interview_status="COMPLETED",
        stt_status="COMPLETED",
        evaluation_status="COMPLETED",
        current_step=5,
        total_steps=5,
        total_score=84,
        technical_knowledge_score=21,
        accuracy_score=13,
        problem_solving_score=13,
        communication_score=13,
        teaching_ability_score=12,
        topic_explanation_score=12,
        evaluation_summary="Solid domain knowledge and practical pedagogy.",
        completed_at=now - timedelta(hours=2),
    )
    db_session.add(int2)
    db_session.commit()
    db_session.refresh(int2)

    # 4. Candidate 3: Tie with Candidate 2 (Score 84) but completed EARLIER (hours=4 ago) in AI
    app3 = Application(
        reference_id="APP-P6-003",
        profile_type="TRAINER",
        interested_area="Artificial Intelligence",
        name="Chetan Sharma",
        email="chetan.sharma@example.com",
        phone="9876543212",
        status="UNDER_REVIEW",
    )
    db_session.add(app3)
    db_session.commit()
    db_session.refresh(app3)

    inv3 = CandidateInvitation(
        application_id=app3.id,
        project_id=proj1.id,
        availability_token="tok_p6_avail_3",
        interview_token="tok_p6_int_3",
        availability_status="AVAILABLE",
        invitation_status="RESPONDED",
        interview_status="EVALUATED",
    )
    db_session.add(inv3)
    db_session.commit()
    db_session.refresh(inv3)

    int3 = Interview(
        application_id=app3.id,
        invitation_id=inv3.id,
        project_id=proj1.id,
        interview_status="COMPLETED",
        stt_status="COMPLETED",
        evaluation_status="COMPLETED",
        current_step=5,
        total_steps=5,
        total_score=84,
        technical_knowledge_score=22,
        accuracy_score=13,
        problem_solving_score=12,
        communication_score=12,
        teaching_ability_score=12,
        topic_explanation_score=13,
        evaluation_summary="Strong problem solving, clear explanation.",
        completed_at=now - timedelta(hours=4),  # Earlier completion!
    )
    db_session.add(int3)
    db_session.commit()
    db_session.refresh(int3)

    # 5. Candidate 4: Python Scorer (Score 78) in Python Project
    app4 = Application(
        reference_id="APP-P6-004",
        profile_type="TRAINER",
        interested_area="Python",
        name="Divya Lakshmi",
        email="divya.l@example.com",
        phone="9876543213",
        status="NEW",
    )
    db_session.add(app4)
    db_session.commit()
    db_session.refresh(app4)

    inv4 = CandidateInvitation(
        application_id=app4.id,
        project_id=proj2.id,
        availability_token="tok_p6_avail_4",
        interview_token="tok_p6_int_4",
        availability_status="AVAILABLE",
        invitation_status="RESPONDED",
        interview_status="EVALUATED",
    )
    db_session.add(inv4)
    db_session.commit()
    db_session.refresh(inv4)

    int4 = Interview(
        application_id=app4.id,
        invitation_id=inv4.id,
        project_id=proj2.id,
        interview_status="COMPLETED",
        stt_status="COMPLETED",
        evaluation_status="COMPLETED",
        current_step=5,
        total_steps=5,
        total_score=78,
        technical_knowledge_score=19,
        accuracy_score=12,
        problem_solving_score=12,
        communication_score=12,
        teaching_ability_score=11,
        topic_explanation_score=12,
        completed_at=now - timedelta(hours=1),
    )
    db_session.add(int4)
    db_session.commit()
    db_session.refresh(int4)

    # 6. Candidate 5: Incomplete Interview (In Progress - No Score)
    app5 = Application(
        reference_id="APP-P6-005",
        profile_type="TRAINER",
        interested_area="Python",
        name="Eswar Prasad",
        email="eswar.p@example.com",
        phone="9876543214",
        status="NEW",
    )
    db_session.add(app5)
    db_session.commit()
    db_session.refresh(app5)

    inv5 = CandidateInvitation(
        application_id=app5.id,
        project_id=proj2.id,
        availability_token="tok_p6_avail_5",
        interview_token="tok_p6_int_5",
        availability_status="AVAILABLE",
        invitation_status="RESPONDED",
        interview_status="INVITED",
    )
    db_session.add(inv5)
    db_session.commit()
    db_session.refresh(inv5)

    int5 = Interview(
        application_id=app5.id,
        invitation_id=inv5.id,
        project_id=proj2.id,
        interview_status="IN_PROGRESS",
        stt_status="PENDING",
        evaluation_status="PENDING",
        current_step=2,
        total_steps=5,
        total_score=None,  # No artificial score
    )
    db_session.add(int5)
    db_session.commit()
    db_session.refresh(int5)

    # 7. Candidate 6: Evaluation Failed (No Score)
    app6 = Application(
        reference_id="APP-P6-006",
        profile_type="TRAINER",
        interested_area="Artificial Intelligence",
        name="Farhan Khan",
        email="farhan.k@example.com",
        phone="9876543215",
        status="NEW",
    )
    db_session.add(app6)
    db_session.commit()
    db_session.refresh(app6)

    int6 = Interview(
        application_id=app6.id,
        project_id=proj1.id,
        interview_status="STARTED",
        stt_status="FAILED",
        evaluation_status="FAILED",
        current_step=1,
        total_steps=5,
        total_score=None,  # No artificial score
    )
    db_session.add(int6)
    db_session.commit()
    db_session.refresh(int6)

    return {
        "proj1": proj1,
        "proj2": proj2,
        "app1": app1,
        "app2": app2,
        "app3": app3,
        "app4": app4,
        "app5": app5,
        "app6": app6,
    }


def test_admin_can_retrieve_rankings(client: TestClient, admin_headers: dict, seeded_data: dict):
    """Test 1: Authorized admin can fetch candidate rankings with summary stats."""
    res = client.get("/api/admin/rankings", headers=admin_headers)
    assert res.status_code == 200
    data = res.json()
    assert "items" in data
    assert "total" in data
    assert "total_evaluated" in data
    assert data["total_evaluated"] >= 4
    assert data["highest_score"] >= 92


def test_unauthorized_user_cannot_access_rankings(client: TestClient):
    """Test 2: Non-admin without JWT is denied with 401."""
    res = client.get("/api/admin/rankings")
    assert res.status_code == 401


def test_evaluated_candidates_appear_in_ranking_with_scores(
    client: TestClient, admin_headers: dict, seeded_data: dict
):
    """Test 3: Evaluated candidates show authoritative scores and rankable flags."""
    res = client.get("/api/admin/rankings?only_evaluated=true", headers=admin_headers)
    assert res.status_code == 200
    data = res.json()
    assert len(data["items"]) >= 4
    for item in data["items"]:
        assert item["is_rankable"] is True
        assert item["overall_score"] is not None
        assert 0 <= item["overall_score"] <= 100
        assert item["rank"] is not None


def test_candidate_without_evaluation_receives_no_artificial_score(
    client: TestClient, admin_headers: dict, seeded_data: dict
):
    """Test 4 & 5: Incomplete interview (Candidate 5) receives no fake score."""
    res = client.get("/api/admin/rankings?search=Eswar", headers=admin_headers)
    assert res.status_code == 200
    data = res.json()
    assert len(data["items"]) == 1
    item = data["items"][0]
    assert item["candidate_name"] == "Eswar Prasad"
    assert item["is_rankable"] is False
    assert item["overall_score"] is None
    assert item["rank"] is None
    assert item["interview_status"] == "IN_PROGRESS"


def test_failed_evaluation_receives_no_artificial_score(
    client: TestClient, admin_headers: dict, seeded_data: dict
):
    """Test 6: Evaluation failure (Candidate 6) receives no fake score."""
    res = client.get("/api/admin/rankings?search=Farhan", headers=admin_headers)
    assert res.status_code == 200
    data = res.json()
    assert len(data["items"]) == 1
    item = data["items"][0]
    assert item["candidate_name"] == "Farhan Khan"
    assert item["is_rankable"] is False
    assert item["overall_score"] is None
    assert item["evaluation_status"] == "FAILED"


def test_ranking_descending_order_and_tie_breaking(
    client: TestClient, admin_headers: dict, seeded_data: dict
):
    """
    Test 7 & 8: Verify descending order (92 > 84 > 78) and deterministic tie-breaking.
    Between Chetan (84, completed 4h ago) and Bhavana (84, completed 2h ago),
    Chetan completed earlier so Chetan must rank ahead of Bhavana.
    """
    proj1_id = seeded_data["proj1"].id
    res = client.get(f"/api/admin/rankings?project_id={proj1_id}&only_evaluated=true", headers=admin_headers)
    assert res.status_code == 200
    data = res.json()
    items = data["items"]
    assert len(items) >= 3

    # Rank 1 must be Anand (Score 92)
    assert items[0]["candidate_name"] == "Dr. Anand Kumar"
    assert items[0]["overall_score"] == 92
    assert items[0]["rank"] == 1

    # Rank 2 must be Chetan (Score 84, completed earlier)
    assert items[1]["candidate_name"] == "Chetan Sharma"
    assert items[1]["overall_score"] == 84
    assert items[1]["rank"] == 2

    # Rank 3 must be Bhavana (Score 84, completed later)
    assert items[2]["candidate_name"] == "Bhavana Ramesh"
    assert items[2]["overall_score"] == 84
    assert items[2]["rank"] == 3


def test_search_by_candidate_name_and_email(
    client: TestClient, admin_headers: dict, seeded_data: dict
):
    """Test 9 & 10: Server-side search filtering."""
    # By name
    res_name = client.get("/api/admin/rankings?search=Anand", headers=admin_headers)
    assert res_name.status_code == 200
    assert len(res_name.json()["items"]) == 1
    assert res_name.json()["items"][0]["candidate_name"] == "Dr. Anand Kumar"

    # By email
    res_email = client.get("/api/admin/rankings?search=bhavana.r@example.com", headers=admin_headers)
    assert res_email.status_code == 200
    assert len(res_email.json()["items"]) == 1
    assert res_email.json()["items"][0]["candidate_name"] == "Bhavana Ramesh"


def test_domain_and_score_range_filtering(
    client: TestClient, admin_headers: dict, seeded_data: dict
):
    """Test 11, 14, 15: Filter by domain and score ranges."""
    # Domain filter
    res_dom = client.get("/api/admin/rankings?domain=Python&only_evaluated=true", headers=admin_headers)
    assert res_dom.status_code == 200
    python_items = res_dom.json()["items"]
    assert len(python_items) == 1
    assert python_items[0]["candidate_name"] == "Divya Lakshmi"

    # Score range filter (80 to 90) -> should match 84s, exclude 92 and 78
    res_range = client.get("/api/admin/rankings?min_score=80&max_score=90&only_evaluated=true", headers=admin_headers)
    assert res_range.status_code == 200
    range_items = res_range.json()["items"]
    for item in range_items:
        assert 80 <= item["overall_score"] <= 90


def test_pagination(client: TestClient, admin_headers: dict, seeded_data: dict):
    """Test 16: Pagination yields accurate page chunks and total counts."""
    res_p1 = client.get("/api/admin/rankings?page=1&page_size=2&only_evaluated=true", headers=admin_headers)
    assert res_p1.status_code == 200
    d1 = res_p1.json()
    assert len(d1["items"]) == 2
    assert d1["items"][0]["rank"] == 1
    assert d1["items"][1]["rank"] == 2

    res_p2 = client.get("/api/admin/rankings?page=2&page_size=2&only_evaluated=true", headers=admin_headers)
    assert res_p2.status_code == 200
    d2 = res_p2.json()
    assert len(d2["items"]) >= 1
    assert d2["items"][0]["rank"] == 3


def test_project_scoped_ranking(client: TestClient, admin_headers: dict, seeded_data: dict):
    """Test 18: Restricting rankings by project ID isolates candidate cohorts."""
    proj2_id = seeded_data["proj2"].id
    res = client.get(f"/api/admin/rankings?project_id={proj2_id}&only_evaluated=true", headers=admin_headers)
    assert res.status_code == 200
    data = res.json()
    assert len(data["items"]) == 1
    assert data["items"][0]["candidate_name"] == "Divya Lakshmi"
    assert data["items"][0]["overall_score"] == 78


def test_candidate_public_route_cannot_access_rankings(client: TestClient):
    """Test 19: Public candidates cannot access admin ranking endpoints."""
    # Attempting to access ranking with no auth or public token
    res = client.get("/api/admin/rankings")
    assert res.status_code == 401
    res_fake = client.get("/api/admin/rankings", headers={"Authorization": "Bearer candidate_interview_token"})
    assert res_fake.status_code == 401


def test_ranking_is_read_only_and_does_not_modify_status(
    client: TestClient, admin_headers: dict, db_session: Session, seeded_data: dict
):
    """Test 20 & 23: Calling ranking query does not modify application or work statuses."""
    app1_id = seeded_data["app1"].id
    app_before = db_session.query(Application).filter(Application.id == app1_id).first()
    status_before = app_before.status

    res = client.get("/api/admin/rankings", headers=admin_headers)
    assert res.status_code == 200

    db_session.expire_all()
    app_after = db_session.query(Application).filter(Application.id == app1_id).first()
    assert app_after.status == status_before
    assert app_after.status != "ACCEPTED"  # Strictly no automatic selection
