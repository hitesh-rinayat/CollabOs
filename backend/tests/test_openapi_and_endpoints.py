from app.main import app


def test_openapi_docs_and_security_complete():
    schema = app.openapi()
    assert schema["info"]["title"] == "CollabOS AI API"
    sec = schema.get("components", {}).get("securitySchemes", {})
    assert "BearerAuth" in sec
    assert "SessionCookie" in sec

    paths = schema["paths"]
    expected_paths = [
        "/api/auth/register",
        "/api/auth/login",
        "/api/auth/logout",
        "/api/auth/me",
        "/api/auth/change-password",
        "/api/auth/notification-prefs",
        "/api/brands/me",
        "/api/creators/me",
        "/api/creators",
        "/api/campaigns",
        "/api/campaigns/mine",
        "/api/campaigns/{campaign_id}/apply",
        "/api/applications/mine",
        "/api/applications/brand",
        "/api/applications/{application_id}/proposals",
        "/api/invitations",
        "/api/invitations/mine",
        "/api/shortlist",
        "/api/saved-campaigns",
        "/api/collaborations",
        "/api/submissions/mine",
        "/api/payments/overview",
        "/api/analytics/brand",
        "/api/analytics/creator",
        "/api/dashboard/brand",
        "/api/dashboard/creator",
        "/api/notifications",
        "/api/ai/status",
        "/api/ai/campaign-brief",
        "/api/ai/match-creators",
        "/api/ai/creator-studio",
        "/api/ai/creator-notes",
        "/api/ai/insights",
        "/api/ai/assistant",
        "/api/ai/video-analyze",
        "/api/health",
        "/api/meta/categories",
    ]
    for p in expected_paths:
        assert p in paths, f"Missing OpenAPI path: {p}"

    # Verify response schemas are defined on routes (not empty 200 descriptions only)
    me_resp = paths["/api/auth/me"]["get"]["responses"]["200"]
    assert "application/json" in me_resp["content"]


def test_invitations_saved_notes_and_submissions_mine(clients):
    brand, creator = clients

    # Meta categories & health
    meta = brand.get("/api/meta/categories").json()
    assert "Nagpur" in [c["city"] for c in meta["cities"]]
    assert "Food" in meta["niches"]
    health = brand.get("/api/health").json()
    assert health["status"] == "ok"

    # Brand creates campaign
    camp = brand.post(
        "/api/campaigns",
        json={
            "title": "Invitation & Submissions QA",
            "description": "Testing invitations, saved campaigns, creator notes, and submissions/mine.",
            "industry": "Food & Cafe",
            "preferred_niche": "Food",
            "city": "Nagpur",
            "deliverables": [{"type": "ig_reel", "quantity": 1, "description": "Reel"}],
            "compensation_type": "fixed",
            "budget_min": 4000,
            "budget_max": 4000,
            "publish_now": True,
        },
    ).json()
    camp_id = camp["id"]
    creator_id = creator.get("/api/auth/me").json()["id"]

    # Brand invites creator -> creator accepts -> shortlisted application created
    inv = brand.post(
        "/api/invitations",
        json={"campaign_id": camp_id, "creator_id": creator_id, "message": "Love your cafe reels!", "offered_amount": 4500},
    )
    assert inv.status_code == 200
    inv_id = inv.json()["id"]
    assert creator.get("/api/invitations/mine").json()["total"] == 1
    assert creator.post(f"/api/invitations/{inv_id}/accept").status_code == 200

    # Saved campaigns
    assert creator.post("/api/saved-campaigns", json={"campaign_id": camp_id}).status_code == 200
    assert creator.get("/api/saved-campaigns").json()["total"] == 1
    assert creator.delete(f"/api/saved-campaigns?campaign_id={camp_id}").status_code == 200
    assert creator.get("/api/saved-campaigns").json()["total"] == 0

    # Creator Studio & notes
    studio = creator.post(
        "/api/ai/creator-studio",
        json={"tool": "hook", "language": "Hinglish", "topic": "Cold brew flight"},
    )
    assert studio.status_code == 200
    note = creator.post("/api/ai/creator-notes", json={"tool": "hook", "title": "Cold brew", "content": studio.json()["items"][0]})
    assert note.status_code == 200
    assert creator.get("/api/ai/creator-notes").json()["items"][0]["title"] == "Cold brew"
    assert creator.delete(f"/api/ai/creator-notes/{note.json()['id']}").status_code == 200

    # Accept shortlisted app -> submit content -> check /api/submissions/mine
    app_id = creator.get("/api/applications/mine").json()["items"][0]["id"]
    collab_id = brand.post(f"/api/applications/{app_id}/accept", json={}).json()["collaboration"]["id"]
    sub = creator.post(
        f"/api/collaborations/{collab_id}/submissions",
        json={"content_url": "https://drive.google.com/file/qa-sub", "notes": "QA cut"},
    )
    assert sub.status_code == 200
    mine = creator.get("/api/submissions/mine").json()
    assert mine["total"] == 1
    assert mine["items"][0]["campaign_title"] == "Invitation & Submissions QA"

    # Brand cannot access creator-only /api/submissions/mine
    assert brand.get("/api/submissions/mine").status_code == 403
