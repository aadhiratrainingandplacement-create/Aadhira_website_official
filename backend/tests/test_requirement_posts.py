from datetime import datetime, timezone
from unittest.mock import patch
import pytest

from app.models.application import Application
from app.models.requirement_post import RequirementPost
from app.models.requirement_response import RequirementResponse


def create_test_candidate(
    db_session,
    name: str,
    email: str,
    current_role: str,
    expertise: str,
    interested_area: str,
    status: str = "SUBMITTED",
):
    app = Application(
        reference_id=f"ADH-TRN-{name.replace(' ', '').upper()}",
        profile_type="Trainer",
        name=name,
        email=email,
        phone="9876543210",
        address_line1="123 Main St",
        city="Salem",
        state="Tamil Nadu",
        pincode="636001",
        country="India",
        current_role=current_role,
        experience="5 Years",
        expertise=expertise,
        interest_category="Technology",
        interested_area=interested_area,
        status=status,
    )
    db_session.add(app)
    db_session.commit()
    db_session.refresh(app)
    return app


def test_requirement_post_broadcast_matching(client, db_session, admin_auth_headers):
    """Test Req Post creates post with location_colleges, matches only relevant unrejected candidates, generates tokens & emails."""
    cand_a = create_test_candidate(
        db_session, "Alice Java", "alice@example.com", "Java Trainer", "Spring, Hibernate", "Backend"
    )
    cand_b = create_test_candidate(
        db_session, "Bob Fullstack", "bob@example.com", "Full Stack Developer", "Java, React, SQL", "Software"
    )
    cand_c = create_test_candidate(
        db_session, "Charlie Python", "charlie@example.com", "Python Trainer", "Django, FastAPI", "Backend"
    )
    cand_d = create_test_candidate(
        db_session, "Dave Rejected", "dave@example.com", "Java Developer", "Java SE, Spring", "Backend", status="REJECTED"
    )

    # 1. Validation test: duplicate location rejected with 422
    dup_loc_payload = {
        "role": "Java",
        "no_of_days": 2,
        "dates": ["06-10-2026"],
        "location_colleges": [
            {"location": "Salem", "colleges": ["Sona"]},
            {"location": "Salem", "colleges": ["AVS"]},
        ],
        "trainers_required": 2,
    }
    dup_resp = client.post("/api/admin/requirement-posts", json=dup_loc_payload, headers=admin_auth_headers)
    assert dup_resp.status_code == 422

    # 2. Validation test: duplicate college in same location rejected with 422
    dup_col_payload = {
        "role": "Java",
        "no_of_days": 2,
        "dates": ["06-10-2026"],
        "location_colleges": [
            {"location": "Salem", "colleges": ["Sona", "Sona"]},
        ],
        "trainers_required": 2,
    }
    dup_col_resp = client.post("/api/admin/requirement-posts", json=dup_col_payload, headers=admin_auth_headers)
    assert dup_col_resp.status_code == 422

    payload = {
        "role": "Java",
        "no_of_days": 3,
        "dates": ["06-10-2026", "08-10-2026", "09-10-2026"],
        "location_colleges": [
            {"location": "Salem", "colleges": ["Sona"]},
            {"location": "Mettur", "colleges": ["AVS"]},
        ],
        "trainers_required": 4,
    }

    with patch("app.services.requirement_post_service.send_requirement_post_email") as mock_email:
        mock_email.return_value = (True, "Delivered")

        resp = client.post("/api/admin/requirement-posts", json=payload, headers=admin_auth_headers)
        assert resp.status_code == 201, resp.text
        data = resp.json()

        assert data["role"] == "Java"
        assert data["matched_count"] == 2
        assert data["emailed_count"] == 2
        assert data["total_matched"] == 2
        assert data["status"] == "ACTIVE"
        assert len(data["location_colleges"]) == 2
        assert mock_email.call_count == 2

    # Verify requirement responses in DB
    responses = db_session.query(RequirementResponse).filter_by(requirement_post_id=data["id"]).all()
    assert len(responses) == 2
    matched_app_ids = {r.application_id for r in responses}
    assert matched_app_ids == {cand_a.id, cand_b.id}
    assert cand_c.id not in matched_app_ids
    assert cand_d.id not in matched_app_ids

    for r in responses:
        assert r.response_token
        assert r.availability_status == "PENDING"
        assert r.chosen_location is None
        assert r.chosen_college is None


def test_public_requirement_verify_and_response_lifecycle(client, db_session, admin_auth_headers):
    """Test candidate response via public token, valid choice enforcement, and token single-use."""
    cand = create_test_candidate(
        db_session, "Geetha Java", "geetha@example.com", "Java Trainer", "Core Java", "Technology"
    )

    payload = {
        "role": "Java",
        "no_of_days": 3,
        "dates": ["06-10-2026", "08-10-2026", "09-10-2026"],
        "location_colleges": [
            {"location": "Salem", "colleges": ["Sona"]},
            {"location": "Mettur", "colleges": ["AVS"]},
        ],
        "trainers_required": 4,
    }

    with patch("app.services.requirement_post_service.send_requirement_post_email") as mock_email:
        mock_email.return_value = (True, "Delivered")
        resp = client.post("/api/admin/requirement-posts", json=payload, headers=admin_auth_headers)
        post_id = resp.json()["id"]

    req_response = db_session.query(RequirementResponse).filter_by(requirement_post_id=post_id, application_id=cand.id).first()
    token = req_response.response_token

    # 1. Verify token
    verify_resp = client.get(f"/api/public/requirement/verify?token={token}")
    assert verify_resp.status_code == 200
    vdata = verify_resp.json()
    assert vdata["candidate_name"] == "Geetha Java"
    assert vdata["role"] == "Java"
    assert vdata["dates"] == ["06-10-2026", "08-10-2026", "09-10-2026"]
    assert len(vdata["location_colleges"]) == 2
    assert vdata["location_colleges"][0]["location"] == "Salem"
    assert vdata["location_colleges"][0]["colleges"] == ["Sona"]
    assert vdata["location_colleges"][1]["location"] == "Mettur"
    assert vdata["location_colleges"][1]["colleges"] == ["AVS"]
    assert vdata["already_responded"] is False
    assert vdata["is_closed"] is False

    # 2. Responding AVAILABLE without choosing location/college must fail
    invalid_resp = client.post(
        "/api/public/requirement/respond",
        json={"token": token, "availability": "AVAILABLE", "location": "", "college": ""},
    )
    assert invalid_resp.status_code == 400

    # 3a. Responding with location not in post must fail
    invalid_loc_resp = client.post(
        "/api/public/requirement/respond",
        json={"token": token, "availability": "AVAILABLE", "location": "Coimbatore", "college": "PSG"},
    )
    assert invalid_loc_resp.status_code == 400

    # 3b. KEY REGRESSION TEST: Location and College exist in post, but College does NOT belong to that Location
    # E.g. submitting location="Mettur", college="Sona" (Sona is in Salem, NOT in Mettur)
    mismatched_choice_resp = client.post(
        "/api/public/requirement/respond",
        json={"token": token, "availability": "AVAILABLE", "location": "Mettur", "college": "Sona"},
    )
    assert mismatched_choice_resp.status_code == 400
    assert "valid college for location 'mettur'" in mismatched_choice_resp.json()["detail"].lower()

    # 4. Valid AVAILABLE response with properly scoped location & college
    valid_resp = client.post(
        "/api/public/requirement/respond",
        json={"token": token, "availability": "AVAILABLE", "location": "Salem", "college": "Sona"},
    )
    assert valid_resp.status_code == 200
    rdata = valid_resp.json()
    assert rdata["success"] is True
    assert rdata["availability_status"] == "AVAILABLE"
    assert rdata["chosen_location"] == "Salem"
    assert rdata["chosen_college"] == "Sona"

    # Verify DB update
    db_session.refresh(req_response)
    assert req_response.availability_status == "AVAILABLE"
    assert req_response.chosen_location == "Salem"
    assert req_response.chosen_college == "Sona"
    assert req_response.responded_at is not None

    # 5. Token single-use enforcement: Attempting to respond again with same token must fail
    dup_resp = client.post(
        "/api/public/requirement/respond",
        json={"token": token, "availability": "NOT_AVAILABLE"},
    )
    assert dup_resp.status_code == 400
    assert "already submitted" in dup_resp.json()["detail"].lower()

    # 6. Verify token now reflects already responded state
    verify_resp2 = client.get(f"/api/public/requirement/verify?token={token}")
    assert verify_resp2.status_code == 200
    assert verify_resp2.json()["already_responded"] is True
    assert verify_resp2.json()["current_status"] == "AVAILABLE"


def test_admin_breakdown_preserves_zero_counts_and_hierarchy(client, db_session, admin_auth_headers):
    """Test 3-level drill-down breakdown preserves zero-response colleges only under their parent location."""
    cand1 = create_test_candidate(db_session, "Trainer One", "one@example.com", "Java Trainer", "Java", "Backend")
    cand2 = create_test_candidate(db_session, "Trainer Two", "two@example.com", "Java Trainer", "Java", "Backend")

    payload = {
        "role": "Java",
        "no_of_days": 2,
        "dates": ["10-10-2026", "11-10-2026"],
        "location_colleges": [
            {"location": "Salem", "colleges": ["Sona"]},
            {"location": "Mettur", "colleges": ["AVS"]},
        ],
        "trainers_required": 4,
    }

    with patch("app.services.requirement_post_service.send_requirement_post_email") as mock_email:
        mock_email.return_value = (True, "Delivered")
        resp = client.post("/api/admin/requirement-posts", json=payload, headers=admin_auth_headers)
        post_id = resp.json()["id"]

    req_r1 = db_session.query(RequirementResponse).filter_by(requirement_post_id=post_id, application_id=cand1.id).first()
    req_r2 = db_session.query(RequirementResponse).filter_by(requirement_post_id=post_id, application_id=cand2.id).first()

    # Candidate 1 responds AVAILABLE for Salem -> Sona
    resp1 = client.post(
        "/api/public/requirement/respond",
        json={"token": req_r1.response_token, "availability": "AVAILABLE", "location": "Salem", "college": "Sona"},
    )
    assert resp1.status_code == 200

    # Candidate 2 responds NOT_AVAILABLE
    resp2 = client.post(
        "/api/public/requirement/respond",
        json={"token": req_r2.response_token, "availability": "NOT_AVAILABLE"},
    )
    assert resp2.status_code == 200

    # Fetch breakdown
    bd_resp = client.get(f"/api/admin/requirement-posts/{post_id}/breakdown", headers=admin_auth_headers)
    assert bd_resp.status_code == 200
    bd = bd_resp.json()

    assert bd["total_matched"] == 2
    assert bd["available_count"] == 1
    assert bd["not_available_count"] == 1
    assert bd["pending_count"] == 0

    loc_breakdown = bd["locations_breakdown"]
    assert len(loc_breakdown) == 2  # Both Salem and Mettur present
    loc_map = {loc["name"]: loc for loc in loc_breakdown}

    # Salem check: Level 2 ONLY shows Salem's colleges (Sona), not AVS
    salem = loc_map["Salem"]
    assert salem["available_count"] == 1
    college_map_salem = {col["name"]: col for col in salem["colleges"]}
    assert len(college_map_salem) == 1
    assert college_map_salem["Sona"]["available_count"] == 1
    assert len(college_map_salem["Sona"]["candidates"]) == 1
    assert college_map_salem["Sona"]["candidates"][0]["name"] == "Trainer One"

    # Mettur check: Preserved with 0 count, containing ONLY AVS
    mettur = loc_map["Mettur"]
    assert mettur["available_count"] == 0
    college_map_mettur = {col["name"]: col for col in mettur["colleges"]}
    assert len(college_map_mettur) == 1
    assert college_map_mettur["AVS"]["available_count"] == 0


def test_close_requirement_post_and_rejection_of_further_responses(client, db_session, admin_auth_headers):
    """Test closing requirement post disables new responses while retaining breakdown viewability."""
    cand = create_test_candidate(db_session, "Kiran Java", "kiran@example.com", "Java Trainer", "Java", "Backend")

    payload = {
        "role": "Java",
        "no_of_days": 1,
        "dates": ["15-10-2026"],
        "location_colleges": [
            {"location": "Salem", "colleges": ["Sona"]},
        ],
        "trainers_required": 2,
    }

    with patch("app.services.requirement_post_service.send_requirement_post_email") as mock_email:
        mock_email.return_value = (True, "Delivered")
        create_resp = client.post("/api/admin/requirement-posts", json=payload, headers=admin_auth_headers)
        post_id = create_resp.json()["id"]

    req_r = db_session.query(RequirementResponse).filter_by(requirement_post_id=post_id, application_id=cand.id).first()
    token = req_r.response_token

    # Close the post
    close_resp = client.patch(f"/api/admin/requirement-posts/{post_id}/close", headers=admin_auth_headers)
    assert close_resp.status_code == 200
    assert close_resp.json()["status"] == "CLOSED"
    assert close_resp.json()["closed_at"] is not None

    # Verify verify endpoint marks post as closed
    v_resp = client.get(f"/api/public/requirement/verify?token={token}")
    assert v_resp.status_code == 200
    assert v_resp.json()["is_closed"] is True

    # Responding to closed post must fail with 400
    resp_attempt = client.post(
        "/api/public/requirement/respond",
        json={"token": token, "availability": "AVAILABLE", "location": "Salem", "college": "Sona"},
    )
    assert resp_attempt.status_code == 400
    assert "closed" in resp_attempt.json()["detail"].lower()

    # Breakdown endpoint remains accessible
    bd_resp = client.get(f"/api/admin/requirement-posts/{post_id}/breakdown", headers=admin_auth_headers)
    assert bd_resp.status_code == 200
    assert bd_resp.json()["status"] == "CLOSED"
