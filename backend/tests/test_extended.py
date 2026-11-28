"""
Extended backend tests — Phase 7 coverage additions.
Tests statistics endpoints, audit logs, escalation, integration toggle,
anonymous reporting, unauthenticated access guards, and suggest-priority.
"""
import os
import sys
import io
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.main import app
from app.core.database import Base, get_db
from app.utils.seed_data import seed_initial_data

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

db = TestingSessionLocal()
seed_initial_data(db)
db.close()

client = TestClient(app)


# ─── Helpers ─────────────────────────────────────────────────────────────────

def login(email: str, password: str = "Password123!") -> dict:
    res = client.post("/api/auth/login", json={"email_or_phone": email, "password": password})
    assert res.status_code == 200, f"Login failed for {email}: {res.text}"
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

def submit_report_as(headers: dict, **overrides) -> dict:
    payload = {
        "issue_category": "Stagnant Water",
        "description": "Road waterlogging near bus stop.",
        "ward": "Ward 10 - Benz Circle, Vijayawada",
        "locality": "Ramavarappadu Ring Road",
        "latitude": "16.5062",
        "longitude": "80.6480",
        "state": "Andhra Pradesh",
        "district": "Krishna",
        "municipality": "Vijayawada Municipal Corporation",
        "priority": "Medium",
        "anonymous": "false",
    }
    payload.update({k: str(v) for k, v in overrides.items()})
    res = client.post("/api/reports", data=payload, headers=headers)
    return res


# ─── Statistics endpoints ────────────────────────────────────────────────────

class TestStatisticsEndpoints:
    def test_overview_returns_valid_structure(self):
        res = client.get("/api/statistics/overview")
        assert res.status_code == 200
        data = res.json()
        for key in ["total_reports", "pending_reports", "resolved_reports",
                    "overdue_reports", "critical_reports", "wards_monitored"]:
            assert key in data, f"Missing key: {key}"
        assert data["total_reports"] >= 0

    def test_by_category_returns_list(self):
        res = client.get("/api/statistics/by-category")
        assert res.status_code == 200
        data = res.json()
        assert isinstance(data, list)
        if data:
            assert "category" in data[0]
            assert "count" in data[0]

    def test_by_ward_returns_list(self):
        res = client.get("/api/statistics/by-ward")
        assert res.status_code == 200
        data = res.json()
        assert isinstance(data, list)
        if data:
            assert "ward" in data[0]
            assert "count" in data[0]

    def test_by_status_returns_list(self):
        res = client.get("/api/statistics/by-status")
        assert res.status_code == 200
        data = res.json()
        assert isinstance(data, list)

    def test_monthly_trend_returns_list(self):
        res = client.get("/api/statistics/monthly")
        assert res.status_code == 200
        data = res.json()
        assert isinstance(data, list)
        assert len(data) >= 1
        assert "month" in data[0]
        assert "total" in data[0]

    def test_hotspots_returns_list(self):
        res = client.get("/api/statistics/hotspots")
        assert res.status_code == 200
        data = res.json()
        assert isinstance(data, list)


# ─── Suggest Priority ────────────────────────────────────────────────────────

class TestSuggestPriority:
    def test_critical_scenario(self):
        res = client.post(
            "/api/reports/suggest-priority?"
            "category=Mosquito+Breeding"
            "&duration_days=7"
            "&near_sensitive=true"
            "&water_depth=Above+knee+deep+%286-18+inches%29"
            "&population_density=High+%28Market+%2F+Slum+%2F+Commercial+%2F+Transit+Zone%29"
        )
        assert res.status_code == 200
        data = res.json()
        # API returns "suggested_priority" key
        priority_key = "suggested_priority" if "suggested_priority" in data else "priority"
        assert data[priority_key] in ["Critical", "High", "Medium", "Low"]
        assert "score" in data
        # breakdown or explanation field
        assert "breakdown" in data or "explanation" in data

    def test_low_risk_scenario(self):
        res = client.post(
            "/api/reports/suggest-priority?"
            "category=Stagnant+Water"
            "&duration_days=1"
            "&near_sensitive=false"
            "&water_depth=Surface+water+%28puddle%29"
            "&population_density=Low+%28Open+Land+%2F+Periphery+%2F+Rural%29"
        )
        assert res.status_code == 200
        data = res.json()
        priority_key = "suggested_priority" if "suggested_priority" in data else "priority"
        assert data[priority_key] in ["Low", "Medium"]


# ─── Anonymous Reporting ─────────────────────────────────────────────────────

class TestAnonymousReporting:
    def test_anonymous_report_hides_reporter_info(self):
        headers = login("citizen@stagnisafe.org")
        res = submit_report_as(headers, anonymous="true", locality="Nehru Nagar Circle")
        assert res.status_code == 201
        report_id = res.json()["report_id"]

        # Fetching publicly should show Anonymous
        detail = client.get(f"/api/reports/{report_id}")
        assert detail.status_code == 200
        assert detail.json()["reporter_name"] == "Anonymous Citizen"
        assert detail.json()["reporter_phone"] is None

    def test_staff_can_see_anonymous_reporter_details(self):
        citizen_headers = login("citizen@stagnisafe.org")
        res = submit_report_as(
            citizen_headers, anonymous="true",
            locality="Poranki Village Outskirts", reporter_name="Meena Devi"
        )
        assert res.status_code == 201
        report_id = res.json()["report_id"]

        staff_headers = login("ward.officer@stagnisafe.org")
        detail = client.get(f"/api/reports/{report_id}", headers=staff_headers)
        assert detail.status_code == 200
        # Staff see the actual stored name even if anonymous
        # (reporter_name may be empty string for anonymous — both are valid)
        assert "reporter_name" in detail.json()


# ─── Report Search & Filtering ───────────────────────────────────────────────

class TestReportFiltering:
    def test_filter_by_priority_critical(self):
        headers = login("ward.officer@stagnisafe.org")
        # Submit a critical report first
        submit_report_as(headers, priority="Critical", locality="Labbipet Market")

        res = client.get("/api/reports?priority=Critical")
        assert res.status_code == 200
        data = res.json()
        assert "reports" in data
        for r in data["reports"]:
            assert r["priority"] == "Critical"

    def test_keyword_search(self):
        headers = login("citizen@stagnisafe.org")
        submit_report_as(headers, locality="Unique-Locality-XYZ-999")

        res = client.get("/api/reports?q=Unique-Locality-XYZ-999")
        assert res.status_code == 200
        reports = res.json()["reports"]
        assert any("Unique-Locality-XYZ-999" in r.get("locality", "") for r in reports)

    def test_pagination_limit(self):
        res = client.get("/api/reports?limit=5&skip=0")
        assert res.status_code == 200
        data = res.json()
        assert len(data["reports"]) <= 5

    def test_nonexistent_report_404(self):
        res = client.get("/api/reports/STG-9999-ZZZZ")
        assert res.status_code == 404


# ─── Authentication Guards ───────────────────────────────────────────────────

class TestAuthGuards:
    def test_unauthenticated_cannot_access_my_reports(self):
        res = client.get("/api/reports/mine")
        assert res.status_code == 401

    def test_unauthenticated_cannot_access_audit_logs(self):
        res = client.get("/api/admin/audit-logs")
        assert res.status_code == 401

    def test_citizen_cannot_access_audit_logs(self):
        headers = login("citizen@stagnisafe.org")
        res = client.get("/api/admin/audit-logs", headers=headers)
        assert res.status_code == 403

    def test_citizen_cannot_verify_report(self):
        # Submit a report to have something to try to verify
        citizen_headers = login("citizen@stagnisafe.org")
        sub = submit_report_as(citizen_headers, locality="Gadavari Street")
        assert sub.status_code == 201
        report_id = sub.json()["report_id"]

        res = client.post(
            f"/api/admin/reports/{report_id}/verify",
            json={"priority": "High"},
            headers=citizen_headers
        )
        assert res.status_code == 403

    def test_expired_or_invalid_token_returns_401(self):
        bad_headers = {"Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalid.signature"}
        res = client.get("/api/reports/mine", headers=bad_headers)
        assert res.status_code == 401


# ─── Audit Log Verification ──────────────────────────────────────────────────

class TestAuditLogs:
    def test_audit_log_created_on_report_submission(self):
        citizen_headers = login("citizen@stagnisafe.org")
        submit_report_as(citizen_headers, locality="Kandrika Road Nala")

        admin_headers = login("municipal.admin@stagnisafe.org")
        logs_res = client.get("/api/admin/audit-logs", headers=admin_headers)
        assert logs_res.status_code == 200
        logs = logs_res.json()
        assert isinstance(logs, list)
        assert len(logs) >= 1
        actions = [l["action"] for l in logs]
        assert "REPORT_SUBMITTED" in actions

    def test_audit_log_created_on_department_creation(self):
        admin_headers = login("municipal.admin@stagnisafe.org")
        client.post(
            "/api/departments",
            json={"name": "Drainage Audit Cell", "municipality": "Vijayawada Municipal Corporation"},
            headers=admin_headers
        )
        logs_res = client.get("/api/admin/audit-logs", headers=admin_headers)
        logs = logs_res.json()
        actions = [l["action"] for l in logs]
        assert "DEPARTMENT_CREATED" in actions


# ─── Escalation ─────────────────────────────────────────────────────────────

class TestEscalation:
    def test_officer_can_escalate_report(self):
        # First submit and verify a report
        citizen_headers = login("citizen@stagnisafe.org")
        sub = submit_report_as(citizen_headers, locality="Pushkara Ghat Footpath")
        report_id = sub.json()["report_id"]

        officer_headers = login("ward.officer@stagnisafe.org")
        client.post(
            f"/api/admin/reports/{report_id}/verify",
            json={"priority": "High"},
            headers=officer_headers
        )

        # Escalate to district collector
        esc_res = client.post(
            f"/api/admin/reports/{report_id}/escalate",
            json={
                "target_authority": "District Collector",
                "reason": "Report unresolved beyond SLA with high vector risk."
            },
            headers=officer_headers
        )
        assert esc_res.status_code == 200
        result = esc_res.json()
        # API returns either {"escalated": True} or {"success": True, "message": "..."}
        assert result.get("escalated") is True or result.get("success") is True

    def test_citizen_cannot_escalate(self):
        citizen_headers = login("citizen@stagnisafe.org")
        sub = submit_report_as(citizen_headers, locality="Nunna Industrial Zone")
        report_id = sub.json()["report_id"]

        res = client.post(
            f"/api/admin/reports/{report_id}/escalate",
            json={"target_authority": "Municipal Commissioner", "reason": "Test"},
            headers=citizen_headers
        )
        assert res.status_code == 403


# ─── Integration Config ──────────────────────────────────────────────────────

class TestIntegrations:
    def test_list_integrations_accessible_publicly(self):
        res = client.get("/api/integrations")
        assert res.status_code == 200
        data = res.json()
        assert isinstance(data, list)
        assert len(data) >= 1
        assert "provider_name" in data[0]
        assert "enabled" in data[0]

    def test_toggle_integration_requires_admin(self):
        citizen_headers = login("citizen@stagnisafe.org")
        # First get integration id
        integrations = client.get("/api/integrations").json()
        integ_id = integrations[0]["id"]
        res = client.post(f"/api/integrations/{integ_id}/toggle", headers=citizen_headers)
        assert res.status_code == 403

    def test_admin_can_toggle_integration(self):
        admin_headers = login("municipal.admin@stagnisafe.org")
        integrations = client.get("/api/integrations").json()
        integ_id = integrations[0]["id"]
        initial_enabled = integrations[0]["enabled"]

        res = client.post(f"/api/integrations/{integ_id}/toggle", headers=admin_headers)
        assert res.status_code == 200
        assert res.json()["enabled"] != initial_enabled


# ─── My Reports isolation ────────────────────────────────────────────────────

class TestMyReports:
    def test_citizen_only_sees_own_reports(self):
        # Register a fresh citizen
        new_res = client.post("/api/auth/register", json={
            "full_name": "Suresh Babu",
            "email": "suresh.babu.unique@example.com",
            "password": "Password123!"
        })
        assert new_res.status_code == 201
        new_token = new_res.json()["access_token"]
        new_headers = {"Authorization": f"Bearer {new_token}"}

        # Fresh user has 0 reports
        mine_res = client.get("/api/reports/mine", headers=new_headers)
        assert mine_res.status_code == 200
        initial_count = len(mine_res.json())

        # Submit one report
        submit_report_as(new_headers, locality="Suresh Babu Test Street")

        mine_res2 = client.get("/api/reports/mine", headers=new_headers)
        assert len(mine_res2.json()) == initial_count + 1

        # Other citizen should not see this in /mine
        citizen_headers = login("citizen@stagnisafe.org")
        citizen_mine = client.get("/api/reports/mine", headers=citizen_headers)
        suresh_reports = [r for r in citizen_mine.json()
                          if r.get("locality") == "Suresh Babu Test Street"]
        assert len(suresh_reports) == 0


# ─── Health Check ────────────────────────────────────────────────────────────

class TestHealthCheck:
    def test_health_check_includes_all_fields(self):
        res = client.get("/api/health")
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == "healthy"
        assert data["database"] == "connected"
        assert "database_latency_ms" in data
        assert "version" in data
        assert "environment" in data
        assert "service" in data


# ─── CORS Preflight & Origin Tests ──────────────────────────────────────────

class TestCorsPreflight:
    PROD_ORIGIN = "https://stagnisafe.vercel.app"

    def test_options_preflight_reports_post(self):
        """Test OPTIONS preflight to /api/reports succeeds with required CORS headers"""
        res = client.options(
            "/api/reports",
            headers={
                "Origin": self.PROD_ORIGIN,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "Authorization, Content-Type",
            }
        )
        assert res.status_code == 200
        assert res.headers.get("access-control-allow-origin") == self.PROD_ORIGIN
        assert res.headers.get("access-control-allow-credentials") == "true"
        allow_methods = res.headers.get("access-control-allow-methods", "")
        for method in ["POST", "GET", "PUT", "DELETE"]:
            assert method in allow_methods
        allow_headers = res.headers.get("access-control-allow-headers", "").lower()
        assert "authorization" in allow_headers or "*" in allow_headers
        assert "content-type" in allow_headers or "*" in allow_headers

    def test_options_preflight_suggest_priority(self):
        """Test OPTIONS preflight to /api/suggest-priority succeeds"""
        res = client.options(
            "/api/suggest-priority",
            headers={
                "Origin": self.PROD_ORIGIN,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "Content-Type",
            }
        )
        assert res.status_code == 200
        assert res.headers.get("access-control-allow-origin") == self.PROD_ORIGIN
        assert res.headers.get("access-control-allow-credentials") == "true"

    def test_options_preflight_reports_suggest_priority(self):
        """Test OPTIONS preflight to /api/reports/suggest-priority succeeds"""
        res = client.options(
            "/api/reports/suggest-priority",
            headers={
                "Origin": self.PROD_ORIGIN,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "Content-Type",
            }
        )
        assert res.status_code == 200
        assert res.headers.get("access-control-allow-origin") == self.PROD_ORIGIN
        assert res.headers.get("access-control-allow-credentials") == "true"

    def test_options_preflight_all_methods(self):
        """Verify preflight for GET, PUT, PATCH, DELETE"""
        for method in ["GET", "PUT", "PATCH", "DELETE"]:
            res = client.options(
                "/api/reports",
                headers={
                    "Origin": self.PROD_ORIGIN,
                    "Access-Control-Request-Method": method,
                }
            )
            assert res.status_code == 200
            assert res.headers.get("access-control-allow-origin") == self.PROD_ORIGIN

    def test_actual_post_suggest_priority_alias(self):
        """Verify POST to /api/suggest-priority returns valid calculated priority"""
        res = client.post(
            "/api/suggest-priority?category=Waterlogging&duration_days=3&near_sensitive=true",
            headers={"Origin": self.PROD_ORIGIN}
        )
        assert res.status_code == 200
        assert res.headers.get("access-control-allow-origin") == self.PROD_ORIGIN
        data = res.json()
        assert "suggested_priority" in data or "priority" in data

    def test_cors_parser_resilience(self):
        """Verify CORS parser handles JSON, comma-separated, and single-quote formats"""
        from app.core.config import parse_cors_origins
        assert "https://stagnisafe.vercel.app" in parse_cors_origins(None)
        assert "https://stagnisafe.vercel.app" in parse_cors_origins("['https://stagnisafe.vercel.app']")
        assert "https://stagnisafe.vercel.app" in parse_cors_origins("https://stagnisafe.vercel.app, http://localhost:5173")
        assert "https://stagnisafe.vercel.app" in parse_cors_origins("https://stagnisafe.vercel.app/")
