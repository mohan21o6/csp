import os
import json
import logging
from typing import List
from dotenv import load_dotenv

# Load environment variables from .env file if available
load_dotenv()

logger = logging.getLogger("stagnisafe.config")

class Settings:
    PROJECT_NAME: str = "StagniSafe"
    API_V1_STR: str = "/api"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development").lower()

    # JWT Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "stagni-safe-production-secure-jwt-key-replace-in-real-prod")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", str(60 * 24)))  # 24 hours

    # Database: Supports SQLite and PostgreSQL (resolves absolute path for SQLite to prevent CWD mismatch)
    BASE_BACKEND_DIR: str = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
    default_sqlite_path: str = os.path.join(BASE_BACKEND_DIR, "stagni_safe.db").replace("\\", "/")
    raw_db_url = os.getenv("DATABASE_URL", f"sqlite:///{default_sqlite_path}")
    if raw_db_url.startswith("postgres://"):
        raw_db_url = raw_db_url.replace("postgres://", "postgresql://", 1)
    DATABASE_URL: str = raw_db_url

    # CORS: Explicitly allow production Vercel frontend, preview domains, and local development
    DEFAULT_CORS_ORIGINS: List[str] = [
        "https://stagnisafe.vercel.app",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ]
    raw_cors = os.getenv("CORS_ORIGINS")
    if raw_cors:
        try:
            parsed = json.loads(raw_cors)
        except Exception:
            parsed = [orig.strip() for orig in raw_cors.split(",") if orig.strip()]
        # Strip trailing slashes to ensure strict matching with HTTP Origin headers
        cleaned = [o.rstrip("/") for o in parsed if o.rstrip("/")]
        # Ensure production Vercel URL is always allowed even if custom CORS_ORIGINS is provided
        if "https://stagnisafe.vercel.app" not in cleaned:
            cleaned.append("https://stagnisafe.vercel.app")
        CORS_ORIGINS: List[str] = cleaned
    else:
        CORS_ORIGINS: List[str] = DEFAULT_CORS_ORIGINS

    # Uploads
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "uploads")))
    MAX_UPLOAD_SIZE_MB: int = int(os.getenv("MAX_UPLOAD_SIZE_MB", "10"))
    MAX_UPLOAD_SIZE_BYTES: int = MAX_UPLOAD_SIZE_MB * 1024 * 1024
    ALLOWED_EXTENSIONS: set = {"jpg", "jpeg", "png", "webp"}
    ALLOWED_MIME_TYPES: set = {"image/jpeg", "image/png", "image/webp"}

    def validate_production_security(self):
        if self.ENVIRONMENT == "production":
            if self.SECRET_KEY == "stagni-safe-production-secure-jwt-key-replace-in-real-prod":
                logger.warning(
                    "[SECURITY WARNING] Default insecure SECRET_KEY detected in production environment! "
                    "Set a cryptographically strong SECRET_KEY in production."
                )

settings = Settings()
settings.validate_production_security()
