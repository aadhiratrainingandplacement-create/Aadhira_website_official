from datetime import datetime, timezone, timedelta
from app.models.application import Application
from app.models.project import Project
from app.models.invitation import CandidateInvitation
from app.services.email_service import format_invitation_email


def test_admin_create_project(client, admin_auth_headers, db_session):
    payload = {
        "name": "Full Stack Web Development Bootcamp",
        "institution": "Anna University Chennai",
        "domain": "React, FastAPI, PostgreSQL",
        "work_date": "2026-10-20",
        "start_time": "09:30 AM",
        "end_time": "04:30 PM",
        "mode": "OFFLINE",
        "location": "Guindy Campus, Chennai",
        "trainers_required": 2,
        "requirements": "Hands-on project mentoring for 120 final year students",
        "admin_notes": "Tier 1 institution engagement",
    }
    res = client.post("/api/admin/projects", json=payload, headers=admin_auth_headers)
    assert res.status_code == 201
    data = res.json()
    assert data["id"] is not None
    assert data["name"] == "Full Stack Web Development Bootcamp"
    assert data["work_time"] == "09:30 AM - 04:30 PM"
    assert data["trainers_required"] == 2
    assert data["status"] == "ACTIVE"


def test_unauthorized_user_cannot_create_project(client):
    payload = {
        "name": "Unauthorized Project",
        "institution": "Some College",
        "domain": "Python",
        "work_date": "2026-10-20",
        "start_time": "10:00 AM",
        "mode": "ONLINE",
        "location": "Zoom",
    }
    res = client.post("/api/admin/projects", json=payload)
    assert res.status_code in [401, 403]


def test_missing_required_project_fields_rejected(client, admin_auth_headers):
    # Missing required name and institution
    payload = {
        "domain": "Python",
        "work_date": "2026-10-20",
        "start_time": "10:00 AM",
        "mode": "ONLINE",
        "location": "Zoom",
    }
    res = client.post("/api/admin/projects", json=payload, headers=admin_auth_headers)
    assert res.status_code == 422


def test_admin_create_invitation_flow(client, admin_auth_headers, db_session):
    # Seed applicant
    app = Application(
        reference_id="ADH-TRN-2026-INV01",
        profile_type="trainer",
        interested_area="Become a Trainer",
        name="Siddharth Rao",
        email="siddharth.trainer@test.com",
        phone="9876543210",
        city="Coimbatore",
        state="Tamil Nadu",
        pincode="641001",
        status="SHORTLISTED",
    )
    db_session.add(app)
    db_session.commit()
    db_session.refresh(app)

    # Preview invitation
    preview_res = client.post(
        "/api/admin/invitations/preview",
        json={
            "application_id": app.id,
            "project_data": {
                "name": "AI & ML Hands-on Workshop",
                "institution": "PSG College of Technology",
                "domain": "Machine Learning",
                "work_date": "2026-11-05",
                "start_time": "10:00 AM",
                "end_time": "05:00 PM",
                "mode": "OFFLINE",
                "location": "Peelamedu, Coimbatore",
                "requirements": "Cover Scikit-Learn and Neural Networks",
            },
        },
        headers=admin_auth_headers,
    )
    assert preview_res.status_code == 200
    p_data = preview_res.json()
    assert p_data["candidate_name"] == "Siddharth Rao"
    assert "AI & ML Hands-on Workshop" in p_data["email_body"]
    assert "PSG College of Technology" in p_data["email_body"]

    # Dispatch Invitation
    create_res = client.post(
        "/api/admin/invitations",
        json={
            "application_id": app.id,
            "project_data": {
                "name": "AI & ML Hands-on Workshop",
                "institution": "PSG College of Technology",
                "domain": "Machine Learning",
                "work_date": "2026-11-05",
                "start_time": "10:00 AM",
                "end_time": "05:00 PM",
                "mode": "OFFLINE",
                "location": "Peelamedu, Coimbatore",
                "requirements": "Cover Scikit-Learn and Neural Networks",
            },
        },
        headers=admin_auth_headers,
    )
    assert create_res.status_code == 201
    inv_data = create_res.json()
    assert inv_data["availability_status"] == "PENDING"
    assert inv_data["invitation_status"] == "SENT"
    assert inv_data["candidate_email"] == "siddharth.trainer@test.com"
    assert inv_data["availability_yes_url"] is not None
    assert inv_data["availability_no_url"] is not None

    # Verify duplicate active invitation is rejected with 409
    dup_res = client.post(
        "/api/admin/invitations",
        json={
            "application_id": app.id,
            "project_id": inv_data["project_id"],
        },
        headers=admin_auth_headers,
    )
    assert dup_res.status_code == 409
    assert "already pending" in dup_res.json()["detail"].lower()


def test_public_availability_yes_flow(client, admin_auth_headers, db_session):
    app = Application(
        reference_id="ADH-TRN-2026-YES01",
        profile_type="trainer",
        interested_area="Technical Training",
        name="Kavitha Raman",
        email="kavitha@test.com",
        phone="9876543212",
        status="SHORTLISTED",
    )
    proj = Project(
        name="Python Data Analytics",
        institution="KCT Coimbatore",
        domain="Data Analytics",
        work_date="2026-10-25",
        work_time="09:00 AM - 04:00 PM",
        mode="OFFLINE",
        location="Coimbatore",
    )
    db_session.add_all([app, proj])
    db_session.commit()
    db_session.refresh(app)
    db_session.refresh(proj)

    # Create invitation directly
    inv = CandidateInvitation(
        application_id=app.id,
        project_id=proj.id,
        availability_token="valid_yes_secure_token_12345",
        interview_token="valid_interview_token_12345",
        availability_status="PENDING",
        invitation_status="SENT",
        token_expires_at=datetime.now(timezone.utc) + timedelta(days=7),
    )
    db_session.add(inv)
    db_session.commit()

    # 1. Candidate verifies token publicly
    verify_res = client.get("/api/public/availability/verify?token=valid_yes_secure_token_12345")
    assert verify_res.status_code == 200
    v_data = verify_res.json()
    assert v_data["valid"] is True
    assert v_data["candidate_name"] == "Kavitha Raman"
    assert v_data["project_name"] == "Python Data Analytics"
    assert v_data["is_expired"] is False

    # 2. Candidate confirms YES
    submit_res = client.post(
        "/api/public/availability/respond",
        json={"token": "valid_yes_secure_token_12345", "action": "YES", "notes": "Excited to join!"},
    )
    assert submit_res.status_code == 200
    s_data = submit_res.json()
    assert s_data["success"] is True
    assert s_data["availability_status"] == "AVAILABLE"

    # 3. Check database record
    db_session.refresh(inv)
    assert inv.availability_status == "AVAILABLE"
    assert inv.invitation_status == "RESPONDED"
    assert inv.availability_responded_at is not None
    assert inv.availability_notes == "Excited to join!"

    # 4. Check admin sees AVAILABLE in list
    admin_list = client.get("/api/admin/invitations", headers=admin_auth_headers)
    assert admin_list.status_code == 200
    inv_item = [i for i in admin_list.json()["items"] if i["id"] == inv.id][0]
    assert inv_item["availability_status"] == "AVAILABLE"


def test_public_availability_no_flow(client, db_session):
    app = Application(
        reference_id="ADH-TRN-2026-NO01",
        profile_type="trainer",
        interested_area="Technical Training",
        name="Rahul Verma",
        email="rahul@test.com",
        phone="9876543213",
        status="SHORTLISTED",
    )
    proj = Project(
        name="Cloud Computing Workshop",
        institution="NIT Trichy",
        domain="AWS & DevOps",
        work_date="2026-10-30",
        work_time="10:00 AM - 04:00 PM",
        mode="OFFLINE",
        location="Tiruchirappalli",
    )
    db_session.add_all([app, proj])
    db_session.commit()
    db_session.refresh(app)
    db_session.refresh(proj)

    inv = CandidateInvitation(
        application_id=app.id,
        project_id=proj.id,
        availability_token="valid_no_secure_token_67890",
        interview_token="valid_no_interview_token_67890",
        availability_status="PENDING",
        invitation_status="SENT",
        token_expires_at=datetime.now(timezone.utc) + timedelta(days=7),
    )
    db_session.add(inv)
    db_session.commit()

    # Candidate responds NO
    submit_res = client.post(
        "/api/public/availability/respond",
        json={"token": "valid_no_secure_token_67890", "action": "NO"},
    )
    assert submit_res.status_code == 200
    s_data = submit_res.json()
    assert s_data["success"] is True
    assert s_data["availability_status"] == "NOT_AVAILABLE"

    db_session.refresh(inv)
    assert inv.availability_status == "NOT_AVAILABLE"
    assert inv.invitation_status == "RESPONDED"


def test_invalid_and_expired_token_handling(client, db_session):
    # 1. Invalid token
    res_bad = client.get("/api/public/availability/verify?token=completely_invalid_token_xyz")
    assert res_bad.status_code == 404

    # 2. Expired token
    app = Application(
        reference_id="ADH-TRN-2026-EXP01",
        profile_type="trainer",
        interested_area="Technical Training",
        name="Expired User",
        email="exp@test.com",
        phone="9876543214",
    )
    proj = Project(
        name="Past Workshop",
        institution="Past University",
        domain="Legacy Code",
        work_date="2026-09-01",
        work_time="10:00 AM",
        mode="ONLINE",
        location="Online",
    )
    db_session.add_all([app, proj])
    db_session.commit()
    db_session.refresh(app)
    db_session.refresh(proj)

    expired_inv = CandidateInvitation(
        application_id=app.id,
        project_id=proj.id,
        availability_token="expired_token_test_12345",
        interview_token="expired_inter_token_12345",
        availability_status="PENDING",
        invitation_status="SENT",
        token_expires_at=datetime.now(timezone.utc) - timedelta(days=2),  # Expired 2 days ago
    )
    db_session.add(expired_inv)
    db_session.commit()

    # Verify endpoint indicates expired
    res_verify = client.get("/api/public/availability/verify?token=expired_token_test_12345")
    assert res_verify.status_code == 200
    assert res_verify.json()["is_expired"] is True

    # Respond to expired token should be rejected with 400
    res_respond = client.post(
        "/api/public/availability/respond",
        json={"token": "expired_token_test_12345", "action": "YES"},
    )
    assert res_respond.status_code == 400
    assert "expired" in res_respond.json()["detail"].lower()


def test_email_template_formatting():
    subject, text_body, html_body = format_invitation_email(
        candidate_name="Priya Natarajan",
        project_name="Full Stack Web Bootcamp",
        institution="Thiagarajar College of Engineering",
        domain="React & Node.js",
        work_date="2026-11-10",
        work_time="09:30 AM - 04:30 PM",
        mode="OFFLINE",
        location="Madurai, Tamil Nadu",
        requirements="Practical laboratory supervision for 60 students",
        yes_url="http://localhost:5173/availability/respond?t=test_token&a=YES",
        no_url="http://localhost:5173/availability/respond?t=test_token&a=NO",
        interview_url="http://localhost:5173/interview/test_interview_token",
    )
    assert "Priya Natarajan" in text_body
    assert "Thiagarajar College of Engineering" in text_body
    assert "2026-11-10" in text_body
    assert "http://localhost:5173/availability/respond?t=test_token&a=YES" in text_body
    assert "AI Interview:" in text_body


def test_invitation_preview_authentication_and_aliases(client, admin_auth_headers, db_session):
    """
    REGRESSION TEST:
    1. Unauthenticated request to /api/admin/invitations/preview MUST return 401.
    2. Invalid bearer token to /api/admin/invitations/preview MUST return 401.
    3. Authenticated admin request with candidate_id and existing project MUST return 200.
    4. Authenticated admin request with application_id and inline project MUST return 200.
    """
    # Seed applicant and project
    app = Application(
        reference_id="ADH-TRN-2026-P2REG",
        profile_type="trainer",
        interested_area="Cloud Architecture",
        name="Ananya Venkat",
        email="ananya.p2reg@test.com",
        phone="9876543299",
        status="SHORTLISTED",
    )
    proj = Project(
        name="P2 Cloud DevOps Bootcamp",
        institution="SSN College of Engineering",
        domain="Cloud Architecture",
        work_date="2026-12-15",
        work_time="09:00 AM - 05:00 PM",
        mode="OFFLINE",
        location="Kalavakkam, Chennai",
        trainers_required=2,
    )
    db_session.add(app)
    db_session.add(proj)
    db_session.commit()
    db_session.refresh(app)
    db_session.refresh(proj)

    # 1. Unauthenticated request -> 401
    res_unauth = client.post(
        "/api/admin/invitations/preview",
        json={"candidate_id": app.id, "project_id": proj.id},
    )
    assert res_unauth.status_code == 401
    assert res_unauth.json()["detail"] == "Authentication required."

    # 2. Invalid Bearer token -> 401
    res_invalid = client.post(
        "/api/admin/invitations/preview",
        json={"candidate_id": app.id, "project_id": proj.id},
        headers={"Authorization": "Bearer invalid_token_xyz123"},
    )
    assert res_invalid.status_code == 401
    assert res_invalid.json()["detail"] == "Invalid or expired token."

    # 3. Authenticated admin request using candidate_id alias -> 200
    res_auth_candidate_id = client.post(
        "/api/admin/invitations/preview",
        json={"candidate_id": app.id, "project_id": proj.id},
        headers=admin_auth_headers,
    )
    assert res_auth_candidate_id.status_code == 200
    data = res_auth_candidate_id.json()
    assert data["candidate_name"] == "Ananya Venkat"
    assert data["candidate_email"] == "ananya.p2reg@test.com"
    assert "P2 Cloud DevOps Bootcamp" in data["email_body"]
    assert "SSN College of Engineering" in data["email_body"]

    # 4. Authenticated admin request using application_id -> 200
    res_auth_app_id = client.post(
        "/api/admin/invitations/preview",
        json={"application_id": app.id, "project_id": proj.id},
        headers=admin_auth_headers,
    )
    assert res_auth_app_id.status_code == 200
    assert res_auth_app_id.json()["candidate_name"] == "Ananya Venkat"

