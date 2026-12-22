import os
import tempfile
from pathlib import Path

_tmp = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
os.environ["DATABASE_URL"] = "sqlite:///" + (Path(_tmp.name) / "qa.db").as_posix()
os.environ["UPLOAD_DIR"] = (Path(_tmp.name) / "uploads").as_posix()
os.environ["AI_PROVIDER"] = "none"
os.environ["APP_ENV"] = "development"
os.environ["ENABLE_DEMO_ACCOUNTS"] = "true"
os.environ["SECRET_KEY"] = "unit-test-secret-never-for-production"

import pytest
from fastapi.testclient import TestClient
from app.db.base import Base
from app.db.session import engine
from app.main import app


@pytest.fixture
def db_reset():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)


@pytest.fixture
def clients(db_reset):
    brand_client = TestClient(app)
    creator_client = TestClient(app)

    r1 = brand_client.post(
        "/api/auth/register",
        json={
            "email": "brand_qa@example.test",
            "password": "Password123",
            "role": "brand",
            "full_name": "QA Brand Owner",
            "city": "Nagpur",
            "state": "Maharashtra",
            "profile": {
                "business_name": "QA Roastery",
                "category": "Food & Cafe",
                "description": "Specialty coffee test brand",
            },
        },
    )
    assert r1.status_code == 200, r1.text

    r2 = creator_client.post(
        "/api/auth/register",
        json={
            "email": "creator_qa@example.test",
            "password": "Password123",
            "role": "creator",
            "full_name": "QA Creator User",
            "city": "Nagpur",
            "state": "Maharashtra",
            "profile": {
                "display_name": "QA Eats Nagpur",
                "niche": "Food",
                "followers": 22000,
                "avg_views": 16000,
                "engagement_rate": 5.2,
                "languages": ["Hindi", "English"],
                "starting_budget": 5000,
                "instagram_url": "https://instagram.com/qa_eats",
                "bio": "Food reels creator",
            },
        },
    )
    assert r2.status_code == 200, r2.text

    return brand_client, creator_client
