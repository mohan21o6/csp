import os
import sys
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Ensure backend directory is in sys.path
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.main import app
from app.core.database import Base, get_db
from app.utils.seed_data import seed_initial_data

from sqlalchemy.pool import StaticPool

# Use in-memory SQLite with StaticPool so all connections share the same memory DB
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
test_engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

Base.metadata.create_all(bind=test_engine)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

# Seed test db
db = TestingSessionLocal()
seed_initial_data(db)
db.close()

client = TestClient(app)

def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "StagniSafe" in data["service"]

def test_login_demo_user():
    response = client.post("/api/auth/login", json={
        "email_or_phone": "ward.officer@stagnisafe.org",
        "password": "Password123!"
    })
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["role"] == "ward_officer"

def test_login_invalid_password():
    response = client.post("/api/auth/login", json={
        "email_or_phone": "ward.officer@stagnisafe.org",
        "password": "WrongPassword!"
    })
    assert response.status_code == 401

def test_register_citizen():
    response = client.post("/api/auth/register", json={
        "full_name": "Deepa Nair",
        "email": "deepa.nair@example.com",
        "phone": "9998887771",
        "password": "Password123!",
        "role": "citizen"
    })
    assert response.status_code == 201
    data = response.json()
    assert data["user"]["email"] == "deepa.nair@example.com"
    assert "access_token" in data

def test_list_reports():
    response = client.get("/api/reports")
    assert response.status_code == 200
    data = response.json()
    assert "reports" in data
    assert data["total"] > 0
    first_report = data["reports"][0]
    assert "report_id" in first_report
    assert "latitude" in first_report
    assert "longitude" in first_report

def test_filter_reports_by_category():
    response = client.get("/api/reports?category=Mosquito Breeding")
    assert response.status_code == 200
    data = response.json()
    for r in data["reports"]:
        assert r["issue_category"] == "Mosquito Breeding"

def test_get_report_detail():
    list_res = client.get("/api/reports")
    first_id = list_res.json()["reports"][0]["report_id"]

    res = client.get(f"/api/reports/{first_id}")
    assert res.status_code == 200
    data = res.json()
    assert data["report_id"] == first_id
    assert "timeline_events" in data
    assert len(data["timeline_events"]) > 0

def test_submit_report_as_citizen():
    # Login as citizen
    login_res = client.post("/api/auth/login", json={
        "email_or_phone": "citizen@stagnisafe.org",
        "password": "Password123!"
    })
    token = login_res.json()["access_token"]

    response = client.post(
        "/api/reports",
        data={
            "issue_category": "Blocked Drain",
            "description": "Culvert blocked with leaves and construction rubble.",
            "ward": "Ward 12 - Banjara Hills",
            "locality": "Road No. 14",
            "latitude": "17.4180",
            "longitude": "78.4320",
            "priority": "High",
            "standing_duration_days": "3",
            "near_sensitive_location": "true"
        },
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 201
    data = response.json()
    assert data["success"] is True
    assert "STG-" in data["report_id"]

def test_statistics_endpoints():
    overview_res = client.get("/api/statistics/overview")
    assert overview_res.status_code == 200
    overview = overview_res.json()
    assert overview["total_reports"] >= 8
    assert "resolved_reports" in overview

    cat_res = client.get("/api/statistics/by-category")
    assert cat_res.status_code == 200
    assert len(cat_res.json()) > 0

    ward_res = client.get("/api/statistics/by-ward")
    assert ward_res.status_code == 200
    assert len(ward_res.json()) > 0

    hotspots_res = client.get("/api/statistics/hotspots")
    assert hotspots_res.status_code == 200

def test_admin_status_workflow():
    # Ward officer login
    login_res = client.post("/api/auth/login", json={
        "email_or_phone": "ward.officer@stagnisafe.org",
        "password": "Password123!"
    })
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Verify report
    verify_res = client.post(
        "/api/admin/reports/STG-2026-1004/verify",
        json={"priority": "Critical", "internal_note": "Verified dangerous open pit on site."},
        headers=headers
    )
    assert verify_res.status_code == 200
    assert verify_res.json()["status"] == "Verified"

    # Status change
    status_res = client.post(
        "/api/admin/reports/STG-2026-1004/status",
        json={"status": "In Progress", "public_message": "Dewatering pumps deployed."},
        headers=headers
    )
    assert status_res.status_code == 200
    assert status_res.json()["new_status"] == "In Progress"
