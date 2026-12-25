import io
from app.models.application import Application
from app.models.project import Project
from app.models.invitation import CandidateInvitation


def test_health_check(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "Aadhira" in data["service"]


def test_submit_application_student_rejected(client):
    pdf_bytes = b"%PDF-1.4\n%dummy\n%%EOF"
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
    }
    files = {"resume": ("resume.pdf", io.BytesIO(pdf_bytes), "application/pdf")}
    response = client.post("/api/applications", data=payload, files=files)
    assert response.status_code == 400
    assert "no longer accepted" in response.json()["detail"]


def test_submit_application_freelancer(client, db_session):
    pdf_bytes = b"%PDF-1.4\n%dummy\n%%EOF"
    payload = {
        "profile_type": "Freelancer",
        "interest_category": "Technology",
        "interested_area": "Full-Stack Web Development, Cloud Computing",
        "name": "Aadhira Freelancer",
        "email": "freelancer@example.com",
        "phone": "9876543210",
        "address_line1": "123 Anna Salai",
        "city": "Chennai",
        "state": "Tamil Nadu",
        "pincode": "600002",
        "country": "India",
        "current_role": "Freelance Consultant",
        "experience": "3 - 5 Years",
        "expertise": "FastAPI, React",
    }
    files = {"resume": ("freelancer_cv.pdf", io.BytesIO(pdf_bytes), "application/pdf")}
    response = client.post("/api/applications", data=payload, files=files)
    assert response.status_code == 201
    data = response.json()
    assert data["success"] is True
    assert data["reference_id"].startswith("ADH-FLC-2026-")

    # Verify database persistence
    app = db_session.query(Application).filter(Application.email == "freelancer@example.com").first()
    assert app is not None
    assert app.name == "Aadhira Freelancer"
    assert app.profile_type == "freelancer"
    assert app.interest_category == "Technology"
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
    pdf_bytes = b"%PDF-1.4\n%dummy\n%%EOF"
    payload = {
        "profile_type": "Trainer",
        "interested_area": "Technical Training",
        "name": "Invalid Pin User",
        "email": "invalidpin@example.com",
        "phone": "9876543210",
        "address_line1": "Test Road",
        "city": "Madurai",
        "state": "Tamil Nadu",
        "pincode": "000000",  # Invalid Indian PIN code
        "current_role": "Instructor",
        "experience": "1 - 3 Years",
        "expertise": "Python",
    }
    files = {"resume": ("resume.pdf", io.BytesIO(pdf_bytes), "application/pdf")}
    response = client.post("/api/applications", data=payload, files=files)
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

    # Seed Invitation for candidate 2
    invitation = CandidateInvitation(
        application_id=app2.id,
        project_id=project.id,
        availability_token="avail-tok-123",
        availability_status="AVAILABLE",
        invitation_status="SENT",
    )
    db_session.add(invitation)
    db_session.commit()
    db_session.refresh(invitation)

    # Test Dashboard API
    res = client.get("/api/admin/dashboard", headers=admin_auth_headers)
    assert res.status_code == 200
    stats = res.json()

    assert stats["total_applications"] == 2
    assert stats["new_applications"] == 1
    assert stats["shortlisted_applications"] == 1
    assert stats["total_invitations"] == 1
    assert stats["available_count"] == 1
    assert stats["not_available_count"] == 0
    assert stats["profile_counts"]["student"] == 1
    assert stats["profile_counts"]["trainer"] == 1

