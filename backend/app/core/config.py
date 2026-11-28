import os
import json
import re
import logging
from typing import List, Optional
from dotenv import load_dotenv

# Load environment variables from .env file if available
load_dotenv()

logger = logging.getLogger("stagnisafe.config")

def parse_cors_origins(raw: Optional[str]) -> List[str]:
    """
    Parses CORS_ORIGINS from environment variable in any format:
    - JSON array: '["https://stagnisafe.vercel.app", "http://localhost:5173"]'
    - Python list string: "['https://stagnisafe.vercel.app', 'http://localhost:5173']"
    - Comma-separated: "https://stagnisafe.vercel.app, http://localhost:5173"
    - Semicolon or newline separated
    - Raw strings with/without trailing slashes or quotes
    Always guarantees baseline production (https://stagnisafe.vercel.app) and local development origins.
    """
    baseline = [
        "https://stagnisafe.vercel.app",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    origins_set = {b.rstrip("/") for b in baseline}

    if not raw or not str(raw).strip():
        return sorted(list(origins_set))

    raw_str = str(raw).strip()
    extracted = []

    # 1. Try standard JSON parsing
    try:
        val = json.loads(raw_str)
        if isinstance(val, list):
            extracted = [str(x) for x in val]
        elif isinstance(val, str):
            extracted = [val]
    except Exception:
        pass

    # 2. Fall back to delimiter-based splitting if JSON didn't yield items
    if not extracted:
        clean = raw_str.strip("[](){}'\" ")
        parts = re.split(r"[,;\n\r]+", clean)
        for p in parts:
            p_clean = p.strip().strip("'\" ")
            if p_clean:
                extracted.append(p_clean)

    # 3. Clean each origin, normalize scheme, and strip trailing slashes
    for item in extracted:
        orig = item.strip().strip("'\" ").rstrip("/")
        if not orig:
            continue
        if not (orig.startswith("http://") or orig.startswith("https://")):
            orig = f"https://{orig}"
        origins_set.add(orig)

    return sorted(list(origins_set))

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
    CORS_ORIGINS: List[str] = parse_cors_origins(os.getenv("CORS_ORIGINS"))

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
