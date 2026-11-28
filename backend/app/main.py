import os
import time
from contextlib import asynccontextmanager
from fastapi import FastAPI, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from app.core.config import settings
from app.core.database import engine, Base, SessionLocal
from app.utils.seed_data import seed_initial_data

from app.api import auth, reports, admin, stats, departments, notifications, integrations

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create DB tables
    Base.metadata.create_all(bind=engine)
    # Ensure uploads dir exists
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    # Seed initial demo data
    db = SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()
    yield

app = FastAPI(
    title="StagniSafe API",
    description="Community Stagnant Water Reporting and Municipal Management System",
    version="1.0.0",
    lifespan=lifespan
)

# CORS Middleware: registered before any application routers can respond
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_origin_regex=r"^https://.*\.vercel\.app$",
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"],
    allow_headers=["*"],
    expose_headers=["*"],
    max_age=86400,
)

# Mount uploads directory for static file access
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/api/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Include Routers
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(reports.router, prefix=settings.API_V1_STR)
app.include_router(admin.router, prefix=settings.API_V1_STR)
app.include_router(stats.router, prefix=settings.API_V1_STR)
app.include_router(departments.router, prefix=settings.API_V1_STR)
app.include_router(notifications.router, prefix=settings.API_V1_STR)
app.include_router(integrations.router, prefix=settings.API_V1_STR)

# Direct alias for /api/suggest-priority (ensures both /api/reports/suggest-priority and /api/suggest-priority work)
app.add_api_route(
    "/api/suggest-priority",
    reports.suggest_priority_endpoint,
    methods=["POST"],
    tags=["Reports"],
    summary="Suggest Priority Endpoint (Direct Alias)"
)

@app.get("/api/health")
@app.get("/health")
def health_check(response: Response):
    db_status = "connected"
    start_time = time.time()
    try:
        with SessionLocal() as db:
            db.execute(text("SELECT 1"))
    except Exception as e:
        db_status = f"error: {str(e)}"
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE

    latency_ms = round((time.time() - start_time) * 1000, 2)

    return {
        "status": "healthy" if db_status == "connected" else "degraded",
        "service": "StagniSafe Backend API",
        "database": db_status,
        "database_latency_ms": latency_ms,
        "version": "1.0.0",
        "environment": settings.ENVIRONMENT
    }
