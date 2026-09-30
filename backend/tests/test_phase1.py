import io
from app.models.application import Application
from app.models.project import Project
from app.models.invitation import CandidateInvitation
from app.models.interview import Interview
from app.models.allocation import ProjectAllocation


def test_health_check(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "Aadhira" in data["service"]


def test_submit_application_student(client, db_session):
    payload = {
        "profile_type": "Student",
        "interested_area": "Technical Training",
        "name": "Aadhira Student",
        "email": "student@example.com",
        "phone": "9876543210",
        "address_line1": "123 Anna Salai",
        "city": "Chennai",
        "state": "Tamil Nadu",
        "pincode": "600002",
        "country": "India",
        "college": "Anna University",
        "department": "Computer Science",
        "year_of_study": "Final Year",
        "additional_information": "Excited for placements",
    }
    response = client.post("/api/applications", data=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["success"] is True
    assert data["reference_id"].startswith("ADH-STU-2026-")

    # Verify database persistence
    app = db_session.query(Application).filter(Application.email == "student@example.com").first()
    assert app is not None
    assert app.name == "Aadhira Student"
    assert app.status == "NEW"
    assert app.city == "Chennai"


def test_submit_application_trainer_with_pdf(client, db_session):
    pdf_bytes = b"%PDF-1.4\n%test pdf content for resume\n%%EOF"
    payload = {
        "profile_type": "Trainer",
        "interested_area": "Become a Trainer",
        "name": "Expert Trainer",
        "email": "trainer@example.com",
        "phone": "+91 9123456780",
        "address_line1": "45 Gandhipuram",
        "city": "Coimbatore",
        "state": "Tamil Nadu",
        "pincode": "641012",
        "country": "India",
        "current_role": "Senior Full Stack Instructor",
        "experience": "5 Years",
        "expertise": "Python, React, FastApi",
    }
    files = {
        "resume": ("trainer_cv.pdf", io.BytesIO(pdf_bytes), "application/pdf"),
    }
    response = client.post("/api/applications", data=payload, files=files)
    assert response.status_code == 201
    data = response.json()
    assert data["success"] is True
    assert data["reference_id"].startswith("ADH-TRN-2026-")

    app = db_session.query(Application).filter(Application.email == "trainer@example.com").first()
    assert app is not None
    assert app.resume_filename == "trainer_cv.pdf"
    assert app.resume_content == pdf_bytes
    assert app.resume_size == len(pdf_bytes)


def test_submit_application_invalid_pin(client):
    payload = {
        "profile_type": "Student",
        "interested_area": "Technical Training",
        "name": "Invalid Pin User",
        "email": "invalidpin@example.com",
        "phone": "9876543210",
        "address_line1": "Test Road",
        "city": "Madurai",
        "state": "Tamil Nadu",
        "pincode": "000000",  # Invalid Indian PIN code
    }
    response = client.post("/api/applications", data=payload)
    assert response.status_code == 400
    assert "PIN code" in response.json()["detail"]


def test_admin_auth_flow(client, admin_user):
    # Valid login
    login_res = client.post(
        "/api/auth/login",
        json={"email": "testadmin@aadhira.org", "password": "SecurePassword123!"}
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    assert token is not None

    # Invalid login
    bad_res = client.post(
        "/api/auth/login",
        json={"email": "testadmin@aadhira.org", "password": "WrongPassword"}
    )
    assert bad_res.status_code == 401

    # Protected me endpoint
    me_res = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "testadmin@aadhira.org"


def test_admin_applications_list_and_filter(client, admin_auth_headers, db_session):
    # Seed applications
    app1 = Application(
        reference_id="ADH-STU-2026-AAA111",
        profile_type="student",
        interested_area="Technical Training",
        name="Alice Johnson",
        email="alice@test.com",
        phone="9988776655",
        city="Salem",
        state="Tamil Nadu",
        pincode="636001",
        status="NEW",
    )
    app2 = Application(
        reference_id="ADH-TRN-2026-BBB222",
        profile_type="trainer",
        interested_area="Soft Skills",
        name="Bob Smith",
        email="bob@test.com",
        phone="9988776644",
        city="Tiruchirappalli",
        state="Tamil Nadu",
        pincode="620001",
        status="SHORTLISTED",
    )
    db_session.add_all([app1, app2])
    db_session.commit()

    # Query all
    res = client.get("/api/admin/applications", headers=admin_auth_headers)
    assert res.status_code == 200
    data = res.json()
    assert data["total"] == 2
    assert len(data["items"]) == 2

    # Filter by profile_type
    res_stu = client.get("/api/admin/applications?profile_type=student", headers=admin_auth_headers)
    assert res_stu.status_code == 200
    assert res_stu.json()["total"] == 1
    assert res_stu.json()["items"][0]["name"] == "Alice Johnson"

    # Filter by status
    res_short = client.get("/api/admin/applications?status=SHORTLISTED", headers=admin_auth_headers)
    assert res_short.status_code == 200
    assert res_short.json()["total"] == 1
    assert res_short.json()["items"][0]["name"] == "Bob Smith"

    # Search query
    res_search = client.get("/api/admin/applications?search=Alice", headers=admin_auth_headers)
    assert res_search.status_code == 200
    assert res_search.json()["total"] == 1


def test_admin_application_detail_and_update(client, admin_auth_headers, db_session):
    app = Application(
        reference_id="ADH-STU-2026-CCC333",
        profile_type="student",
        interested_area="Placement Assistance",
        name="Charlie Brown",
        email="charlie@test.com",
        phone="9876543211",
        city="Coimbatore",
        state="Tamil Nadu",
        pincode="641001",
        status="NEW",
    )
    db_session.add(app)
    db_session.commit()
    db_session.refresh(app)

    # Get detail
    res = client.get(f"/api/admin/applications/{app.id}", headers=admin_auth_headers)
    assert res.status_code == 200
    detail = res.json()
    assert detail["name"] == "Charlie Brown"
    assert detail["status"] == "NEW"

    # Patch status and admin notes
    patch_res = client.patch(
        f"/api/admin/applications/{app.id}",
        json={"status": "SHORTLISTED", "admin_notes": "Passed initial screening."},
        headers=admin_auth_headers,
    )
    assert patch_res.status_code == 200
    updated = patch_res.json()
    assert updated["status"] == "SHORTLISTED"
    assert updated["admin_notes"] == "Passed initial screening."

    # Verify invalid status is rejected
    invalid_patch = client.patch(
        f"/api/admin/applications/{app.id}",
        json={"status": "INVALID_STATUS"},
        headers=admin_auth_headers,
    )
    assert invalid_patch.status_code == 422


def test_admin_dashboard_metrics(client, admin_auth_headers, db_session):
    # Seed applications
    app1 = Application(
        reference_id="ADH-STU-2026-001",
        profile_type="student",
        interested_area="Technical Training",
        name="Candidate One",
        email="c1@test.com",
        phone="9999999901",
        status="NEW",
    )
    app2 = Application(
        reference_id="ADH-TRN-2026-002",
        profile_type="trainer",
        interested_area="Technical Training",
        name="Candidate Two",
        email="c2@test.com",
        phone="9999999902",
        status="SHORTLISTED",
    )
    db_session.add_all([app1, app2])
    db_session.commit()
    db_session.refresh(app1)
    db_session.refresh(app2)

    # Seed Project
    project = Project(
        name="Full Stack Bootcamp",
        institution="PSG College of Tech",
        domain="React & Python",
        work_date="2026-10-15",
        work_time="09:00 AM - 05:00 PM",
        mode="OFFLINE",
        location="Coimbatore",
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    # Seed Invitation & Interview for candidate 2
    invitation = CandidateInvitation(
        application_id=app2.id,
        project_id=project.id,
        availability_token="avail-tok-123",
        interview_token="inter-tok-123",
        availability_status="AVAILABLE",
        interview_status="EVALUATED",
    )
    db_session.add(invitation)
    db_session.commit()
    db_session.refresh(invitation)

    interview = Interview(
        invitation_id=invitation.id,
        application_id=app2.id,
        project_id=project.id,
        interview_status="EVALUATED",
        total_score=88,
    )
    db_session.add(interview)
    db_session.commit()

    # Seed Allocation for candidate 2
    allocation = ProjectAllocation(
        project_id=project.id,
        application_id=app2.id,
        interview_id=interview.id,
        work_status="WORKING",
    )
    db_session.add(allocation)
    db_session.commit()

    # Test Dashboard API
    res = client.get("/api/admin/dashboard", headers=admin_auth_headers)
    assert res.status_code == 200
    stats = res.json()

    assert stats["total_applications"] == 2
    assert stats["new_applications"] == 1
    assert stats["shortlisted_applications"] == 1
    assert stats["interview_evaluated"] >= 1
    assert stats["available_count"] == 1
    assert stats["ranked_count"] == 1
    assert stats["working_count"] == 1
    assert stats["profile_counts"]["student"] == 1
    assert stats["profile_counts"]["trainer"] == 1


def test_dashboard_interview_attended_vs_evaluated_distinction(client, admin_auth_headers, db_session):
    """
    Verifies that dashboard correctly distinguishes:
    - interview_attended: candidate who has started (IN_PROGRESS or COMPLETED)
    - interview_evaluated: candidate who has COMPLETED with non-null total_score
    """
    # 1. Candidate in-progress (started, not yet completed)
    app_prog = Application(
        reference_id="ADH-DIST-001",
        profile_type="trainer",
        interested_area="Technical Training",
        name="Candidate InProgress",
        email="prog@test.com",
        phone="9999999911",
        status="SHORTLISTED",
    )
    # 2. Candidate completed (evaluated)
    app_comp = Application(
        reference_id="ADH-DIST-002",
        profile_type="trainer",
        interested_area="Technical Training",
        name="Candidate Evaluated",
        email="comp@test.com",
        phone="9999999912",
        status="SHORTLISTED",
    )
    db_session.add_all([app_prog, app_comp])
    db_session.flush()

    proj = Project(
        name="Dashboard Distinction Project",
        institution="Amrita Vishwa Vidyapeetham",
        domain="Python",
        work_date="2026-10-25",
        work_time="10:00 AM",
        mode="ONLINE",
        location="Remote",
    )
    db_session.add(proj)
    db_session.flush()

    # Invitation 1: started, ATTENDED
    inv_prog = CandidateInvitation(
        application_id=app_prog.id,
        project_id=proj.id,
        availability_token="tok_avail_p1",
        interview_token="tok_int_p1",
        availability_status="AVAILABLE",
        interview_status="ATTENDED",
    )
    # Invitation 2: completed, EVALUATED
    inv_comp = CandidateInvitation(
        application_id=app_comp.id,
        project_id=proj.id,
        availability_token="tok_avail_p2",
        interview_token="tok_int_p2",
        availability_status="AVAILABLE",
        interview_status="EVALUATED",
    )
    db_session.add_all([inv_prog, inv_comp])
    db_session.flush()

    # Interview 1: IN_PROGRESS, no score
    int_prog = Interview(
        invitation_id=inv_prog.id,
        application_id=app_prog.id,
        project_id=proj.id,
        interview_status="IN_PROGRESS",
        total_score=None,
    )
    # Interview 2: COMPLETED, score = 92
    int_comp = Interview(
        invitation_id=inv_comp.id,
        application_id=app_comp.id,
        project_id=proj.id,
        interview_status="COMPLETED",
        total_score=92,
    )
    db_session.add_all([int_prog, int_comp])
    db_session.commit()

    res = client.get("/api/admin/dashboard", headers=admin_auth_headers)
    assert res.status_code == 200
    stats = res.json()

    assert stats["interview_attended"] >= 2
    assert stats["interview_evaluated"] >= 1
    # Both candidates attended, but only Candidate 2 is evaluated
    assert stats["interview_attended"] > stats["interview_evaluated"]
