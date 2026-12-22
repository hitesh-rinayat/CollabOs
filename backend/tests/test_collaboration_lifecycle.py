import base64
from datetime import timedelta
from fastapi.testclient import TestClient
from app.core.config import get_settings
from app.db.base import utcnow
from app.db.seed import seed_database
from app.db.session import SessionLocal
from app.main import app


def test_full_collaboration_lifecycle_and_security(clients):
    brand, creator = clients

    # 1. Create & publish campaign
    c = brand.post(
        "/api/campaigns",
        json={
            "title": "Lifecycle Verification Campaign",
            "description": "End to end test campaign brief for Nagpur creators.",
            "industry": "Food & Cafe",
            "preferred_niche": "Food",
            "city": "Nagpur",
            "state": "Maharashtra",
            "platform": "instagram",
            "deliverables": [{"type": "ig_reel", "quantity": 1, "description": "Main reel"}],
            "compensation_type": "fixed",
            "budget_min": 5000,
            "budget_max": 5000,
            "publish_now": True,
        },
    ).json()
    camp_id = c["id"]

    # 2. Creator applies & negotiates
    app_row = creator.post(
        f"/api/campaigns/{camp_id}/apply",
        json={
            "proposed_price": 5500,
            "content_concept": "Tasting tour reel with crisp transitions.",
            "proposed_deliverables": "1 IG Reel",
            "expected_timeline": "5 days",
            "portfolio_links": ["https://instagram.com/reel/test"],
        },
    ).json()
    app_id = app_row["id"]

    assert brand.post(f"/api/applications/{app_id}/shortlist").status_code == 200
    prop = brand.post(
        f"/api/applications/{app_id}/proposals",
        json={"amount": 5000, "terms": "1 IG Reel + 2 Stories", "message": "Let us settle at 5000"},
    ).json()
    assert creator.post(f"/api/proposals/{prop['id']}/accept").status_code == 200

    # 3. Brand accepts -> creates collaboration workspace
    acc = brand.post(f"/api/applications/{app_id}/accept", json={"advance_amount": 2000}).json()
    collab_id = acc["collaboration"]["id"]
    assert acc["collaboration"]["status"] == "accepted"

    deliverable = creator.get(f"/api/collaborations/{collab_id}/deliverables").json()["items"][0]
    creator_approval = creator.put(
        f"/api/collaborations/{collab_id}/deliverables/{deliverable['id']}",
        json={
            "type": deliverable["type"],
            "description": deliverable["description"],
            "quantity": deliverable["quantity"],
            "status": "approved",
        },
    )
    assert creator_approval.status_code == 403

    # Third-party brand cannot access this collaboration (403)
    other_brand = TestClient(app)
    other_brand.post(
        "/api/auth/register",
        json={
            "email": "other_brand@example.test",
            "password": "Password123",
            "role": "brand",
            "full_name": "Other",
            "city": "Mumbai",
            "state": "Maharashtra",
        },
    )
    assert other_brand.get(f"/api/collaborations/{collab_id}").status_code == 403

    # Invalid transition: accepted -> completed returns 409
    bad_t = brand.post(f"/api/collaborations/{collab_id}/transition", json={"to_status": "completed"})
    assert bad_t.status_code == 409

    # Move to in_production
    assert brand.post(f"/api/collaborations/{collab_id}/transition", json={"to_status": "in_production"}).status_code == 200

    # Creator submits content v1 with uploaded file
    encoded = base64.b64encode(b"sample-video-bytes").decode()
    sub1 = creator.post(
        f"/api/collaborations/{collab_id}/submissions",
        json={"content_url": "https://drive.google.com/file/v1", "file_name": "draft.mp4", "file_base64": encoded, "notes": "v1 cut"},
    )
    assert sub1.status_code == 200, sub1.text
    assert sub1.json()["version"] == 1
    assert sub1.json()["collaboration_status"] == "submitted"

    # Authorized file download works for participant, 403 for outsider
    sub1_id = sub1.json()["id"]
    assert brand.get(f"/api/submissions/{sub1_id}/file").status_code == 200
    assert other_brand.get(f"/api/submissions/{sub1_id}/file").status_code == 403

    # Creator cannot approve own submission
    assert creator.post(f"/api/submissions/{sub1_id}/approve", json={}).status_code == 403

    # Brand requests revision
    rev = brand.post(f"/api/submissions/{sub1_id}/request-revision", json={"feedback": "Tighten first 3s hook"})
    assert rev.status_code == 200
    assert rev.json()["collaboration_status"] == "revision_requested"

    # Creator resubmits v2
    sub2 = creator.post(
        f"/api/collaborations/{collab_id}/submissions",
        json={"content_url": "https://drive.google.com/file/v2", "notes": "v2 tightened hook"},
    )
    assert sub2.status_code == 200
    assert sub2.json()["version"] == 2
    sub2_id = sub2.json()["id"]

    # Brand approves v2
    app_sub = brand.post(f"/api/submissions/{sub2_id}/approve", json={"feedback": "Looks great!"})
    assert app_sub.status_code == 200
    assert app_sub.json()["collaboration_status"] == "approved"

    # Publish content
    pub = creator.post(
        f"/api/collaborations/{collab_id}/publish-record",
        json={"publication_url": "https://instagram.com/reel/final-live"},
    )
    assert pub.status_code == 200
    assert pub.json()["status"] == "published"

    # Record metrics & verify engagement rate calculation
    m_resp = creator.post(
        f"/api/collaborations/{collab_id}/metrics",
        json={"views": 10000, "reach": 8500, "likes": 400, "comments": 50, "shares": 25, "saves": 25, "note": "7d stats"},
    )
    assert m_resp.status_code == 200
    assert m_resp.json()["engagement_rate"] == 5.0

    # Payment tracking & overdue check
    yesterday = (utcnow() - timedelta(days=2)).isoformat()
    p1 = brand.post(
        f"/api/collaborations/{collab_id}/payments",
        json={"kind": "advance", "amount": 2000, "paid_on": utcnow().isoformat(), "transaction_reference": "UPI1", "invoice_status": "issued"},
    )
    assert p1.status_code == 200
    assert p1.json()["summary"]["status"] == "advance_paid"
    assert p1.json()["summary"]["outstanding_balance"] == 3000

    # Add unpaid overdue installment -> status becomes overdue
    p2 = brand.post(
        f"/api/collaborations/{collab_id}/payments",
        json={"kind": "final", "amount": 3000, "due_date": yesterday, "invoice_status": "issued"},
    )
    assert p2.status_code == 200
    assert p2.json()["summary"]["status"] == "overdue"
    p2_id = p2.json()["id"]

    # Creator cannot record paid_on (403) but can acknowledge invoice
    assert creator.put(f"/api/payments/{p2_id}", json={"paid_on": utcnow().isoformat()}).status_code == 403
    assert creator.put(f"/api/payments/{p2_id}", json={"invoice_status": "acknowledged"}).status_code == 200

    # Cannot complete without full payment or note (409)
    assert brand.post(f"/api/collaborations/{collab_id}/transition", json={"to_status": "completed"}).status_code == 409

    # Mark final installment paid -> fully_paid -> complete collaboration
    p2_paid = brand.put(f"/api/payments/{p2_id}", json={"paid_on": utcnow().isoformat(), "transaction_reference": "UPI2"})
    assert p2_paid.json()["summary"]["status"] == "fully_paid"
    assert p2_paid.json()["summary"]["outstanding_balance"] == 0

    done = brand.post(f"/api/collaborations/{collab_id}/transition", json={"to_status": "completed"})
    assert done.status_code == 200
    assert done.json()["collaboration"]["status"] == "completed"

    # Analytics reflects real spend & CPE (5000 / 500 = 10.0)
    b_analytics = brand.get("/api/analytics/brand").json()
    assert b_analytics["summary"]["total_expenditure"] == 5000
    assert b_analytics["summary"]["cost_per_engagement"] == 10.0

    # Notifications created
    assert creator.get("/api/notifications").json()["unread_count"] > 0


def test_ai_demo_mode_and_seed_idempotency(db_reset):
    with SessionLocal() as s:
        res1 = seed_database(s, reset=False)
        res2 = seed_database(s, reset=False)
        assert res1 == res2
        assert res1["brands"] == 5
        assert res1["creators"] == 12
        assert res1["campaigns"] == 6

    c = TestClient(app)
    assert c.get("/api/ai/status").json()["mode"] == "demo"
    c.post("/api/auth/login", json={"email": "brand@demo.collabos.ai", "password": "Demo@12345"})
    match_res = c.post("/api/ai/match-creators", json={"query": "food creators in Nagpur"}).json()
    assert match_res["mode"] == "demo"
    assert len(match_res["matches"]) >= 1
    assist = c.post("/api/ai/assistant", json={"message": "What are my pending approvals?"}).json()
    assert assist["mode"] == "demo"
    assert "Pending approvals" in assist["reply"]


def test_upload_limit_is_checked_before_base64_decode(clients, monkeypatch):
    brand, creator = clients
    campaign = brand.post(
        "/api/campaigns",
        json={
            "title": "Upload Limit Test",
            "description": "Campaign used to verify bounded upload input handling.",
            "industry": "Food & Cafe",
            "preferred_niche": "Food",
            "city": "Nagpur",
            "deliverables": [{"type": "ig_reel", "quantity": 1, "description": "Reel"}],
            "publish_now": True,
        },
    ).json()
    application = creator.post(
        f"/api/campaigns/{campaign['id']}/apply",
        json={
            "proposed_price": 1000,
            "content_concept": "A short creator concept for the upload test.",
            "proposed_deliverables": "One reel",
            "expected_timeline": "3 days",
        },
    ).json()
    collaboration = brand.post(
        f"/api/applications/{application['id']}/accept",
        json={},
    ).json()["collaboration"]

    monkeypatch.setattr(get_settings(), "MAX_UPLOAD_MB", 1)
    encoded_limit = ((1024 * 1024 + 2) // 3) * 4
    response = creator.post(
        f"/api/collaborations/{collaboration['id']}/submissions",
        json={"file_name": "oversized.mp4", "file_base64": "!" * (encoded_limit + 1)},
    )
    assert response.status_code == 413
    assert "exceeds maximum size" in response.json()["error"]["message"]


def test_request_body_limit_rejects_oversized_body(monkeypatch):
    monkeypatch.setattr(get_settings(), "MAX_UPLOAD_MB", 1)
    client = TestClient(app)
    response = client.post(
        "/api/health",
        content=b"x" * (3 * 1024 * 1024),
        headers={"Content-Type": "application/json"},
    )
    assert response.status_code == 413
