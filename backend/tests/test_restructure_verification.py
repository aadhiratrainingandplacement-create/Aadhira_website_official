import io
from unittest.mock import patch
import pytest

from app.models.application import Application
from app.models.project import Project
from app.models.invitation import CandidateInvitation
from app.services.email_service import format_invitation_email, format_application_received_email


def test_health_and_deleted_routes_404(client):
    """Verify health endpoint works and deleted interview/ranking/allocation routes return 404."""
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "healthy"

    # Part A verification: deleted endpoints must not exist
    for deleted_url in [
        "/api/interviews",
        "/api/interviews/sessions",
        "/api/rankings",
        "/api/allocations",
        "/api/allocations/1",
    ]:
        del_resp = client.get(deleted_url)
        assert del_resp.status_code == 404, f"Expected 404 for deleted route {deleted_url}, got {del_resp.status_code}"


def test_part_f_application_submission_auto_acknowledgment(client, db_session):
    """Part F: Submit application and verify auto-acknowledgment email is triggered."""
    pdf_bytes = b"%PDF-1.4\n%dummy\n%%EOF"
    payload = {
        "profile_type": "Trainer",
        "interest_category": "Technology",
        "interested_area": "Full-Stack Web Development",
        "name": "Arun Kumar",
        "email": "arun.trainer@example.com",
        "phone": "9876543210",
        "address_line1": "45 Anna Nagar",
        "city": "Chennai",
        "state": "Tamil Nadu",
        "pincode": "600040",
        "country": "India",
        "current_role": "Senior Technical Trainer",
        "experience": "5 - 8 Years",
        "expertise": "React, Python, Django",
    }
    files = {"resume": ("resume.pdf", io.BytesIO(pdf_bytes), "application/pdf")}

    with patch("app.routers.applications.send_application_received_email") as mock_send_email:
        mock_send_email.return_value = True

        response = client.post("/api/applications", data=payload, files=files)
        assert response.status_code == 201
        data = response.json()
        assert data["success"] is True
        assert data["reference_id"].startswith("ADH-TRN-")

        # Verify auto-acknowledgment email function was called
        mock_send_email.assert_called_once()
        call_kwargs = mock_send_email.call_args.kwargs
        assert call_kwargs["to_email"] == "arun.trainer@example.com"
        assert call_kwargs["candidate_name"] == "Arun Kumar"
        assert call_kwargs["reference_id"] == data["reference_id"]


def test_part_b_project_five_new_fields(client, admin_auth_headers):
    """Part B: Verify projects support role, category, to_date, duration_days, and venue."""
    project_payload = {
        "name": "Full-Stack Web Bootcamp 2026",
        "institution": "Madras Institute of Technology",
        "domain": "Technology",
        "mode": "OFFLINE",
        "location": "Chennai, Tamil Nadu",
        "work_date": "2026-11-10",
        "start_time": "09:00 AM",
        "end_time": "05:00 PM",
        "description": "5-day intensive boot camp on modern full stack engineering.",
        # 5 new fields:
        "role": "Lead Full-Stack Trainer",
        "category": "Technology",
        "to_date": "2026-11-15",
        "duration_days": 5,
        "venue": "Campus Block B, Lab 4, Anna University MIT Campus, Chromepet",
    }

    create_resp = client.post(
        "/api/admin/projects",
        json=project_payload,
        headers=admin_auth_headers,
    )
    assert create_resp.status_code == 201
    proj_data = create_resp.json()
    assert proj_data["role"] == "Lead Full-Stack Trainer"
    assert proj_data["category"] == "Technology"
    assert proj_data["to_date"] == "2026-11-15"
    assert proj_data["duration_days"] == 5
    assert proj_data["venue"] == "Campus Block B, Lab 4, Anna University MIT Campus, Chromepet"

    project_id = proj_data["id"]

    # Verify GET returns the new fields
    get_resp = client.get(f"/api/admin/projects/{project_id}", headers=admin_auth_headers)
    assert get_resp.status_code == 200
    assert get_resp.json()["duration_days"] == 5
    assert get_resp.json()["role"] == "Lead Full-Stack Trainer"

    # Verify PUT updates new fields
    update_payload = {
        "role": "Principal Instructor",
        "duration_days": 6,
        "to_date": "2026-11-16",
    }
    put_resp = client.put(
        f"/api/admin/projects/{project_id}",
        json=update_payload,
        headers=admin_auth_headers,
    )
    assert put_resp.status_code == 200
    assert put_resp.json()["role"] == "Principal Instructor"
    assert put_resp.json()["duration_days"] == 6
    assert put_resp.json()["to_date"] == "2026-11-16"


def test_part_c_and_d_invitation_preview_and_dispatch(client, db_session, admin_auth_headers):
    """Part C & D: Create invitation with opportunity fields; ensure email has NO interview link and only RSVP buttons."""
    # Create test application
    app_record = Application(
        reference_id="ADH-TRN-2026-0001",
        profile_type="Trainer",
        interest_category="Technology",
        interested_area="Full-Stack Web Development",
        name="Deepa Raman",
        email="deepa.raman@example.com",
        phone="9876543211",
        current_role="Senior Architect",
        experience="8 - 12 Years",
        expertise="Python, FastApi, React",
        status="UNDER_REVIEW",
    )
    db_session.add(app_record)
    db_session.commit()
    db_session.refresh(app_record)

    # Opportunity payload with the 5 new project fields
    project_data = {
        "name": "Corporate AI & Python Upskilling",
        "institution": "PSG College of Technology",
        "domain": "Artificial Intelligence",
        "mode": "OFFLINE",
        "location": "Coimbatore, Tamil Nadu",
        "work_date": "2026-12-01",
        "start_time": "10:00 AM",
        "end_time": "04:00 PM",
        "role": "Corporate AI Master Trainer",
        "category": "Technology",
        "to_date": "2026-12-05",
        "duration_days": 5,
        "venue": "Department of Computer Science Auditorium, Main Campus",
    }

    # 1. Preview invitation
    preview_resp = client.post(
        "/api/admin/invitations/preview",
        json={"application_id": app_record.id, "project_data": project_data},
        headers=admin_auth_headers,
    )
    assert preview_resp.status_code == 200
    p_data = preview_resp.json()
    assert "Corporate AI Master Trainer" in p_data["email_body"]
    assert "PSG College of Technology" in p_data["email_body"]
    assert "YES, I AM AVAILABLE" in p_data["email_body"]
    assert "NO, I AM NOT AVAILABLE" in p_data["email_body"]
    # Part C verification: interview URLs must NOT exist in the email
    assert "interview_url" not in p_data["email_body"]
    assert "interview" not in p_data["email_body"].lower()

    # 2. Dispatch invitation
    dispatch_resp = client.post(
        "/api/admin/invitations",
        json={
            "application_id": app_record.id,
            "project_data": project_data,
        },
        headers=admin_auth_headers,
    )
    assert dispatch_resp.status_code == 201
    inv_data = dispatch_resp.json()
    assert inv_data["availability_status"] == "PENDING"
    assert inv_data["role"] == "Corporate AI Master Trainer"
    assert inv_data["category"] == "Technology"
    assert inv_data["to_date"] == "2026-12-05"
    assert inv_data["duration_days"] == 5
    assert inv_data["venue"] == "Department of Computer Science Auditorium, Main Campus"

    # Part A verification: interview_token and interview_status removed
    assert "interview_token" not in inv_data
    assert "interview_status" not in inv_data

    # Check invitation in database
    inv_id = inv_data["id"]
    inv_obj = db_session.query(CandidateInvitation).filter(CandidateInvitation.id == inv_id).first()
    assert not hasattr(inv_obj, "interview_token")
    assert not hasattr(inv_obj, "interview_status")
    assert inv_obj.availability_token is not None


def test_part_e_candidate_rsvp_and_recruited_listing(client, db_session, admin_auth_headers):
    """Part E: Candidate responds YES to availability; candidate appears on Recruited Candidates tab."""
    # Create application & invitation
    app_record = Application(
        reference_id="ADH-FAC-2026-0002",
        profile_type="Faculty",
        interest_category="Technology",
        interested_area="Data Science",
        name="Dr. S. Karthik",
        email="karthik.faculty@example.com",
        phone="9876543212",
        current_role="Associate Professor",
        experience="10+ Years",
        expertise="Data Science, Machine Learning",
        status="UNDER_REVIEW",
    )
    db_session.add(app_record)
    db_session.commit()
    db_session.refresh(app_record)

    proj = Project(
        name="Faculty Development Program",
        institution="SRM Institute of Science and Technology",
        domain="Data Science",
        mode="OFFLINE",
        location="Chennai",
        work_date="2026-11-20",
        work_time="09:30 AM - 04:30 PM",
        role="Resource Person - Data Science",
        category="Technology",
        to_date="2026-11-22",
        duration_days=3,
        venue="Tech Park, Seminar Hall 3",
    )
    db_session.add(proj)
    db_session.commit()
    db_session.refresh(proj)

    inv = CandidateInvitation(
        application_id=app_record.id,
        project_id=proj.id,
        availability_token="test-token-recruited-verify-12345",
        availability_status="PENDING",
        invitation_status="SENT",
    )
    db_session.add(inv)
    db_session.commit()
    db_session.refresh(inv)

    # 1. Public candidate verifies availability token
    verify_resp = client.get(f"/api/public/availability/verify?token={inv.availability_token}")
    assert verify_resp.status_code == 200
    v_data = verify_resp.json()
    assert v_data["project_name"] == "Faculty Development Program"
    assert v_data["institution"] == "SRM Institute of Science and Technology"
    assert v_data["role"] == "Resource Person - Data Science"
    assert v_data["duration_days"] == 3
    assert v_data["current_status"] == "PENDING"
    assert v_data["valid"] is True

    # 2. Public candidate clicks YES: responds with YES
    respond_resp = client.post(
        "/api/public/availability/respond",
        json={
            "token": inv.availability_token,
            "action": "YES",
            "notes": "Available and looking forward to conducting the program.",
        },
    )
    assert respond_resp.status_code == 200
    r_data = respond_resp.json()
    assert r_data["success"] is True
    assert r_data["availability_status"] == "AVAILABLE"
    assert "Thank you" in r_data["message"]

    # 3. Admin lists recruited candidates with availability_status=AVAILABLE
    list_resp = client.get(
        "/api/admin/invitations?availability_status=AVAILABLE",
        headers=admin_auth_headers,
    )
    assert list_resp.status_code == 200
    inv_list = list_resp.json()
    assert inv_list["total"] >= 1
    found = any(i["id"] == inv.id and i["availability_status"] == "AVAILABLE" for i in inv_list["items"])
    assert found is True

    # 4. Check Admin Dashboard statistics
    dash_resp = client.get("/api/admin/dashboard", headers=admin_auth_headers)
    assert dash_resp.status_code == 200
    dash_data = dash_resp.json()
    assert "total_invitations" in dash_data
    assert "available_count" in dash_data
    assert dash_data["available_count"] >= 1
    # Check that deleted metrics are NOT present
    assert "total_interviews" not in dash_data
    assert "completed_interviews" not in dash_data
    assert "active_allocations" not in dash_data


def test_application_search_filter_by_role_and_category(client, db_session, admin_auth_headers):
    """
    Verify project-less candidate search filtering by role and category.
    - 'role' keyword matches candidate's current_role OR expertise (case-insensitive substring).
    - 'category' keyword matches candidate's interest_category OR interested_area (case-insensitive substring).
    - Both filters return the matching candidate and exclude non-matching candidates.
    """
    cand_tech = Application(
        reference_id="ADH-TRN-2026-SEARCH1",
        profile_type="Trainer",
        interest_category="Technology",
        interested_area="Full-Stack Web Development, Cloud Computing",
        name="Vignesh Swaminathan",
        email="vignesh.dev@example.com",
        phone="9123456780",
        current_role="Staff Cloud Engineer",
        experience="8 - 12 Years",
        expertise="Kubernetes, Go, Docker, AWS",
        status="UNDER_REVIEW",
    )
    cand_mgmt = Application(
        reference_id="ADH-FAC-2026-SEARCH2",
        profile_type="Faculty",
        interest_category="Management",
        interested_area="Agile Methodologies, Product Management",
        name="Ananya Sharma",
        email="ananya.sharma@example.com",
        phone="9123456781",
        current_role="Assistant Professor",
        experience="5 - 8 Years",
        expertise="Scrum, Kanban, JIRA",
        status="UNDER_REVIEW",
    )
    db_session.add_all([cand_tech, cand_mgmt])
    db_session.commit()
    db_session.refresh(cand_tech)
    db_session.refresh(cand_mgmt)

    # 1. Project-less search by role matching current_role ("Cloud")
    resp_role_curr = client.get("/api/admin/applications?role=Cloud", headers=admin_auth_headers)
    assert resp_role_curr.status_code == 200
    items = resp_role_curr.json()["items"]
    ids = [item["id"] for item in items]
    assert cand_tech.id in ids
    assert cand_mgmt.id not in ids

    # 2. Project-less search by role matching expertise ("Kubernetes")
    resp_role_exp = client.get("/api/admin/applications?role=Kubernetes", headers=admin_auth_headers)
    assert resp_role_exp.status_code == 200
    items = resp_role_exp.json()["items"]
    ids = [item["id"] for item in items]
    assert cand_tech.id in ids
    assert cand_mgmt.id not in ids

    # 3. Project-less search by category matching interest_category ("Technology")
    resp_cat_top = client.get("/api/admin/applications?category=Technology", headers=admin_auth_headers)
    assert resp_cat_top.status_code == 200
    items = resp_cat_top.json()["items"]
    ids = [item["id"] for item in items]
    assert cand_tech.id in ids
    assert cand_mgmt.id not in ids

    # 4. Project-less search by category matching interested_area ("Web Development")
    resp_cat_sub = client.get("/api/admin/applications?category=Web%20Development", headers=admin_auth_headers)
    assert resp_cat_sub.status_code == 200
    items = resp_cat_sub.json()["items"]
    ids = [item["id"] for item in items]
    assert cand_tech.id in ids
    assert cand_mgmt.id not in ids

    # 5. Combined search by role AND category
    resp_both = client.get("/api/admin/applications?role=Cloud&category=Technology", headers=admin_auth_headers)
    assert resp_both.status_code == 200
    items = resp_both.json()["items"]
    ids = [item["id"] for item in items]
    assert cand_tech.id in ids
    assert cand_mgmt.id not in ids

    # 6. Negative match
    resp_none = client.get("/api/admin/applications?role=NonexistentRoleXYZ", headers=admin_auth_headers)
    assert resp_none.status_code == 200
    assert resp_none.json()["total"] == 0

