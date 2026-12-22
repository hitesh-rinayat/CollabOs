from fastapi.testclient import TestClient
from app.models.entities import Campaign, CreatorProfile
from app.main import app
from app.services.matching import compute_match


def test_matching_engine_deterministic():
    campaign = Campaign(
        brand_id=1,
        title="Nagpur Food Reel",
        preferred_niche="Food",
        city="Nagpur",
        state="Maharashtra",
        platform="instagram",
        min_followers=10000,
        max_followers=50000,
        language="Hindi",
        min_engagement_rate=4.0,
        budget_max=6000,
    )
    exact_creator = CreatorProfile(
        user_id=2,
        display_name="Exact Match",
        niche="Food",
        city="Nagpur",
        state="Maharashtra",
        instagram_url="https://instagram.com/exact",
        followers=25000,
        engagement_rate=5.0,
        languages=["Hindi", "English"],
        starting_budget=5000,
    )
    res_exact = compute_match(exact_creator, campaign, past_avg_engagement=None)
    assert res_exact["score"] == 100
    assert "Creator stats are self-reported" in res_exact["concerns"]
    assert "No past collaboration data" in res_exact["concerns"]

    partial_creator = CreatorProfile(
        user_id=3,
        display_name="Partial Match",
        niche="Lifestyle",  # related niche = 60%
        city="Pune",  # same state = 60%
        state="Maharashtra",
        instagram_url="",  # missing instagram = 0%
        youtube_url="https://youtube.com/@partial",
        followers=5000,  # half of min_followers = 50%
        engagement_rate=2.0,  # half of min_eng = 50%
        languages=["Marathi"],  # mismatch = 0%
        starting_budget=None,  # excluded & re-normalised
    )
    res_partial = compute_match(partial_creator, campaign, past_avg_engagement=None)
    assert 30 <= res_partial["score"] <= 60
    assert any("Missing information: budget" in r for r in res_partial["missing_requirements"])


def test_marketplace_apply_duplicate_and_filters(clients):
    brand, creator = clients

    # Brand creates and publishes campaign
    c_resp = brand.post(
        "/api/campaigns",
        json={
            "title": "Nagpur Cold Brew Launch",
            "description": "Showcase our cold brew flights in Nagpur.",
            "industry": "Food & Cafe",
            "objective": "Awareness",
            "preferred_niche": "Food",
            "city": "Nagpur",
            "state": "Maharashtra",
            "platform": "instagram",
            "min_followers": 10000,
            "max_followers": 60000,
            "language": "Hindi",
            "min_engagement_rate": 4.0,
            "deliverables": [{"type": "ig_reel", "quantity": 1, "description": "Cafe Reel"}],
            "compensation_type": "fixed",
            "budget_min": 5000,
            "budget_max": 6000,
            "publish_now": True,
        },
    )
    assert c_resp.status_code == 200, c_resp.text
    camp_id = c_resp.json()["id"]

    # Creator discovers campaign with match score
    market = creator.get("/api/campaigns", params={"city": "Nagpur", "niche": "Food"}).json()
    assert market["total"] == 1
    assert market["items"][0]["match"]["score"] >= 90

    # Creator applies
    apply_payload = {
        "proposed_price": 5500,
        "content_concept": "Morning light cold brew pour-over reel with local cafe story.",
        "proposed_deliverables": "1 IG Reel + 2 Stories",
        "expected_timeline": "4 days",
        "portfolio_links": ["https://instagram.com/reel/qa1"],
    }
    a1 = creator.post(f"/api/campaigns/{camp_id}/apply", json=apply_payload)
    assert a1.status_code == 200, a1.text

    # Duplicate application blocked with 409
    a2 = creator.post(f"/api/campaigns/{camp_id}/apply", json=apply_payload)
    assert a2.status_code == 409

    # Brand cannot apply
    assert brand.post(f"/api/campaigns/{camp_id}/apply", json=apply_payload).status_code == 403

    # Brand views applicants ranked with match score
    apps = brand.get(f"/api/campaigns/{camp_id}/applications").json()
    assert apps["total"] == 1
    assert apps["items"][0]["match"]["score"] >= 90

    # Brand shortlists & saves creator
    creator_id = apps["items"][0]["creator_id"]
    assert brand.post("/api/shortlist", json={"creator_id": creator_id, "note": "Great fit"}).status_code == 200
    assert brand.get("/api/shortlist").json()["total"] == 1


def test_saved_campaigns_and_ai_matches_cannot_access_another_brands_draft(clients):
    brand, creator = clients
    draft = brand.post(
        "/api/campaigns",
        json={
            "title": "Private Draft Campaign",
            "description": "A private campaign brief that must not be visible to creators.",
            "industry": "Food & Cafe",
            "preferred_niche": "Food",
            "city": "Nagpur",
            "deliverables": [{"type": "ig_reel", "quantity": 1}],
        },
    )
    assert draft.status_code == 200, draft.text
    campaign_id = draft.json()["id"]

    save_response = creator.post("/api/saved-campaigns", json={"campaign_id": campaign_id})
    assert save_response.status_code == 404
    assert creator.get("/api/saved-campaigns").json()["items"] == []

    other_brand = TestClient(app)
    registration = other_brand.post(
        "/api/auth/register",
        json={
            "email": "other_brand_qa@example.test",
            "password": "Password123",
            "role": "brand",
            "full_name": "Other QA Brand",
            "city": "Pune",
            "state": "Maharashtra",
        },
    )
    assert registration.status_code == 200, registration.text
    match_response = other_brand.post(
        "/api/ai/match-creators",
        json={"query": "food creators in Nagpur", "campaign_id": campaign_id},
    )
    assert match_response.status_code == 404
