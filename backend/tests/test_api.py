import os
import sys
import io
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
from app.utils.priority_calculator import calculate_suggested_priority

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
    assert data["database"] == "connected"
    assert "database_latency_ms" in data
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

def test_submit_report_as_citizen_with_valid_coordinates():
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
            "ward": "Ward 10 - Benz Circle, Vijayawada",
            "locality": "Road No. 14",
            "latitude": "16.5062",
            "longitude": "80.6480",
            "priority": "High",
            "standing_duration_days": "3",
            "near_sensitive_location": "true",
            "population_density": "High (Market / Slum / Commercial / Transit Zone)"
        },
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 201
    data = response.json()
    assert data["success"] is True
    assert "STG-" in data["report_id"]

def test_submit_report_invalid_gps_boundary():
    login_res = client.post("/api/auth/login", json={
        "email_or_phone": "citizen@stagnisafe.org",
        "password": "Password123!"
    })
    token = login_res.json()["access_token"]

    response = client.post(
        "/api/reports",
        data={
            "issue_category": "Stagnant Water",
            "description": "Test out of bounds.",
            "ward": "Ward 10 - Benz Circle, Vijayawada",
            "locality": "Nowhere",
            "latitude": "95.0", # Invalid latitude > 90
            "longitude": "80.6480",
            "priority": "Low"
        },
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 400
    assert "Invalid GPS coordinates" in response.json()["detail"]

def test_submit_report_with_photo_and_invalid_extension_rejection():
    login_res = client.post("/api/auth/login", json={
        "email_or_phone": "citizen@stagnisafe.org",
        "password": "Password123!"
    })
    token = login_res.json()["access_token"]

    # Valid PNG image upload
    fake_png = io.BytesIO(b"\x89PNG\r\n\x1a\nfakeimagecontent")
    valid_res = client.post(
        "/api/reports",
        data={
            "issue_category": "Waterlogging",
            "description": "Evidence upload testing with valid PNG.",
            "ward": "Ward 10 - Benz Circle, Vijayawada",
            "locality": "Main Junction",
            "latitude": "16.5062",
            "longitude": "80.6480"
        },
        files={"photos": ("evidence.png", fake_png, "image/png")},
        headers={"Authorization": f"Bearer {token}"}
    )
    assert valid_res.status_code == 201

    # Rejected executable / invalid extension
    fake_exe = io.BytesIO(b"MZfakeexecutable")
    invalid_res = client.post(
        "/api/reports",
        data={
            "issue_category": "Waterlogging",
            "description": "Invalid file rejection test.",
            "ward": "Ward 10 - Benz Circle, Vijayawada",
            "locality": "Main Junction",
            "latitude": "16.5062",
            "longitude": "80.6480"
        },
        files={"photos": ("malware.exe", fake_exe, "application/octet-stream")},
        headers={"Authorization": f"Bearer {token}"}
    )
    assert invalid_res.status_code == 400
    assert "Unsupported file extension" in invalid_res.json()["detail"]

def test_deterministic_priority_engine():
    res_critical = calculate_suggested_priority(
        category="Mosquito Breeding",
        duration_days=14,
        near_sensitive=True,
        water_depth="Over waist deep (> 3 feet pit)",
        population_density="High (Market / Slum)",
        historical_recurrence_count=3
    )
    assert res_critical["suggested_priority"] == "Critical"
    assert res_critical["score"] >= 12
    assert "breakdown" in res_critical
    assert len(res_critical["breakdown"]) >= 5

    res_low = calculate_suggested_priority(
        category="Other Sanitation Issue",
        duration_days=1,
        near_sensitive=False,
        water_depth="Shallow puddle (< 3 inches)",
        population_density="Low (Rural)"
    )
    assert res_low["suggested_priority"] == "Low"
    assert res_low["score"] < 4

def test_full_complaint_lifecycle_and_reopen():
    # 1. Login as Ward Officer
    login_res = client.post("/api/auth/login", json={
        "email_or_phone": "ward.officer@stagnisafe.org",
        "password": "Password123!"
    })
    officer_token = login_res.json()["access_token"]
    officer_headers = {"Authorization": f"Bearer {officer_token}"}

    # 2. Verify Report STG-2026-1007
    v_res = client.post(
        "/api/admin/reports/STG-2026-1007/verify",
        json={"priority": "High", "public_message": "Inspection verified on site."},
        headers=officer_headers
    )
    assert v_res.status_code == 200
    assert v_res.json()["status"] == "Verified"

    # 3. Assign Report
    dept_res = client.get("/api/departments")
    dept_id = dept_res.json()[0]["id"]
    a_res = client.post(
        "/api/admin/reports/STG-2026-1007/assign",
        json={"department_id": dept_id, "officer_name": "Sanitation Rapid Team"},
        headers=officer_headers
    )
    assert a_res.status_code == 200
    assert a_res.json()["status"] == "Assigned"

    # 4. Resolve Report with Proof Photo
    proof_img = io.BytesIO(b"\xff\xd8\xfffakejpegcontent")
    r_res = client.post(
        "/api/admin/reports/STG-2026-1007/resolve",
        data={"resolution_notes": "Water pumped out and bio-larvicide sprayed."},
        files={"proof_photo": ("clean_after.jpg", proof_img, "image/jpeg")},
        headers=officer_headers
    )
    assert r_res.status_code == 200
    assert r_res.json()["status"] == "Resolved"

    # 5. Reopen Report
    reopen_res = client.post(
        "/api/reports/STG-2026-1007/reopen",
        json={"reason": "Water accumulated again following rain today."},
        headers=officer_headers
    )
    assert reopen_res.status_code == 200
    assert reopen_res.json()["new_status"] in ["In Progress", "Under Review"]

def test_department_management_rbac():
    # Citizen trying to create department should be FORBIDDEN (403)
    cit_res = client.post("/api/auth/login", json={
        "email_or_phone": "citizen@stagnisafe.org",
        "password": "Password123!"
    })
    cit_token = cit_res.json()["access_token"]
    forbidden_res = client.post(
        "/api/departments",
        json={"name": "Illegal Dept", "municipality": "Vijayawada Municipal Corporation"},
        headers={"Authorization": f"Bearer {cit_token}"}
    )
    assert forbidden_res.status_code == 403

    # Municipal Admin creating department should SUCCEED (201)
    admin_res = client.post("/api/auth/login", json={
        "email_or_phone": "municipal.admin@stagnisafe.org",
        "password": "Password123!"
    })
    admin_token = admin_res.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    create_res = client.post(
        "/api/departments",
        json={
            "name": "Box-Culvert De-silting Unit",
            "municipality": "Vijayawada Municipal Corporation",
            "description": "Suction trucks and hydro-jetting machines"
        },
        headers=admin_headers
    )
    assert create_res.status_code == 201
    dept_id = create_res.json()["id"]

    # Toggle department active status
    toggle_res = client.post(f"/api/departments/{dept_id}/toggle", headers=admin_headers)
    assert toggle_res.status_code == 200
    assert toggle_res.json()["active"] is False

def test_export_csv_endpoint():
    admin_res = client.post("/api/auth/login", json={
        "email_or_phone": "municipal.admin@stagnisafe.org",
        "password": "Password123!"
    })
    admin_token = admin_res.json()["access_token"]
    csv_res = client.get("/api/admin/reports/export-csv", headers={"Authorization": f"Bearer {admin_token}"})
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers["content-type"]
    assert "Report ID,Category,Status" in csv_res.text

def test_notifications_flow():
    cit_res = client.post("/api/auth/login", json={
        "email_or_phone": "citizen@stagnisafe.org",
        "password": "Password123!"
    })
    cit_token = cit_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {cit_token}"}

    notifs_res = client.get("/api/notifications", headers=headers)
    assert notifs_res.status_code == 200
    notifs = notifs_res.json()
    assert isinstance(notifs, list)

    if len(notifs) > 0:
        first_id = notifs[0]["id"]
        read_res = client.patch(f"/api/notifications/{first_id}/read", headers=headers)
        assert read_res.status_code == 200
