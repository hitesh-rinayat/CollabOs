from fastapi.testclient import TestClient
from app.main import app


def test_auth_and_role_guards(clients):
    brand, creator = clients

    assert brand.get("/api/auth/me").json()["role"] == "brand"
    assert creator.get("/api/auth/me").json()["role"] == "creator"

    # Cross-role API access returns 403
    assert brand.get("/api/dashboard/creator").status_code == 403
    assert creator.get("/api/dashboard/brand").status_code == 403
    assert creator.post(
        "/api/campaigns",
        json={
            "title": "Blocked Campaign",
            "description": "Creators cannot create campaigns",
            "industry": "Food & Cafe",
            "preferred_niche": "Food",
            "city": "Nagpur",
            "deliverables": [{"type": "ig_reel", "quantity": 1, "description": "Reel"}],
        },
    ).status_code == 403

    # Duplicate email returns 409
    dup = TestClient(app).post(
        "/api/auth/register",
        json={
            "email": "BRAND_QA@example.test",
            "password": "Password123",
            "role": "brand",
            "full_name": "Dup",
            "city": "Pune",
            "state": "Maharashtra",
        },
    )
    assert dup.status_code == 409

    # Logout & login
    assert brand.post("/api/auth/logout").status_code == 200
    assert brand.get("/api/auth/me").status_code == 401
    bad_login = brand.post("/api/auth/login", json={"email": "brand_qa@example.test", "password": "WrongPassword1"})
    assert bad_login.status_code == 401
    assert bad_login.json()["error"]["message"] == "Invalid email or password"

    ok_login = brand.post("/api/auth/login", json={"email": "brand_qa@example.test", "password": "Password123"})
    assert ok_login.status_code == 200

    # Password change
    cp = brand.post("/api/auth/change-password", json={"current_password": "Password123", "new_password": "NewPassword456"})
    assert cp.status_code == 200
    assert brand.get("/api/auth/me").status_code == 200
