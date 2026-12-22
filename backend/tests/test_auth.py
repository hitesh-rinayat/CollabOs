import pytest
from fastapi.testclient import TestClient
from app.core.config import get_settings
from app.core.security import hash_password
from app.db.seed import seed_database
from app.db.session import SessionLocal
from app.main import app
from app.models.entities import User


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


def test_sample_accounts_are_not_authenticatable_when_disabled(clients, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "ENABLE_DEMO_ACCOUNTS", False)
    sample_password = "SampleOnly123"
    with SessionLocal() as db:
        db.add(
            User(
                email="sample_brand@example.test",
                password_hash=hash_password(sample_password),
                full_name="Sample Brand",
                role="brand",
                city="Nagpur",
                state="Maharashtra",
                is_sample=True,
            )
        )
        db.commit()

    client = TestClient(app)
    assert client.get("/api/health").json()["demo_credentials"] is None
    response = client.post(
        "/api/auth/login",
        json={"email": "sample_brand@example.test", "password": sample_password},
    )
    assert response.status_code == 401


def test_sample_seeder_refuses_production(db_reset, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "APP_ENV", "production")
    with SessionLocal() as db:
        with pytest.raises(RuntimeError, match="available only in development"):
            seed_database(db, reset=True)


def test_access_token_key_is_stable_without_configured_secret(monkeypatch):
    from app.core.security import create_access_token, decode_access_token

    monkeypatch.setenv("APP_ENV", "development")
    monkeypatch.delenv("SECRET_KEY", raising=False)
    get_settings.cache_clear()
    try:
        token = create_access_token(123, 0)
        assert decode_access_token(token)["sub"] == "123"
    finally:
        get_settings.cache_clear()


def test_production_requires_configured_secret(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.delenv("SECRET_KEY", raising=False)
    get_settings.cache_clear()
    try:
        with pytest.raises(RuntimeError, match="production SECRET_KEY"):
            get_settings()
    finally:
        get_settings.cache_clear()
