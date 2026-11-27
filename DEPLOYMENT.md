# StagniSafe — Deployment Guide

> Community Stagnant Water Reporting & Municipal Management System  
> Version 1.0 · FastAPI + React 19 + PostgreSQL · Docker Compose

---

## 1. Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Docker | 24+ | Container runtime |
| Docker Compose | v2 (plugin) | Multi-service orchestration |
| Git | Any | Clone repository |
| Python 3.12 | Local dev only | Backend development |
| Node.js 20+ | Local dev only | Frontend development |

---

## 2. Environment Configuration

### 2a. Root `.env` (for Docker Compose overrides)

Create a `.env` file at the project root (same directory as `docker-compose.yml`):

```env
# PostgreSQL credentials — CHANGE ALL OF THESE IN PRODUCTION
POSTGRES_USER=stagnisafe_user
POSTGRES_PASSWORD=YourStrongPasswordHere2026!
POSTGRES_DB=stagnisafe_db

# Backend JWT secret — generate with: python -c "import secrets; print(secrets.token_hex(64))"
SECRET_KEY=replace-with-a-cryptographically-strong-64-char-secret-token
```

> **⚠️ CAUTION:** Never commit `.env` to version control. It is already listed in `.gitignore`.

### 2b. Backend `backend/.env`

```env
ENVIRONMENT=production
DATABASE_URL=postgresql://stagnisafe_user:YourStrongPasswordHere2026!@db:5432/stagnisafe_db
SECRET_KEY=replace-with-a-cryptographically-strong-64-char-secret-token
ACCESS_TOKEN_EXPIRE_MINUTES=1440
CORS_ORIGINS=["http://localhost", "http://localhost:80", "https://your-domain.com"]
UPLOAD_DIR=/app/uploads
MAX_UPLOAD_SIZE_MB=10
```

### 2c. Frontend `frontend/.env`

For production builds using Docker, the Vite config bakes the API URL at build time:

```env
# Point to the backend service — same host in Docker Compose, public URL in deployed environments
VITE_API_BASE_URL=http://localhost:8000/api
```

For a deployed environment (e.g., `api.yourdomain.com`):

```env
VITE_API_BASE_URL=https://api.yourdomain.com/api
```

---

## 3. Docker Compose Deployment (Production)

### 3a. First-time setup

```bash
# Clone the repository
git clone <repository-url>
cd csi

# Copy and edit your environment file
cp backend/.env.example .env
# Edit .env with your secure credentials

# Build and start all services
docker compose up -d --build

# Check all services are healthy
docker compose ps
```

### 3b. Service startup order

Docker Compose automatically handles the dependency chain:

```
PostgreSQL (health-checked) → Backend (waits for healthy DB) → Frontend (waits for healthy backend)
```

### 3c. Verify deployment

```bash
# Backend health check
curl http://localhost:8000/api/health

# Expected response:
# {"status": "healthy", "database": "connected", "version": "1.0.0", ...}

# Frontend
open http://localhost:80
```

### 3d. View logs

```bash
docker compose logs backend --follow
docker compose logs frontend --follow
docker compose logs db --follow
```

### 3e. Stop services

```bash
docker compose down          # Stop (preserve data volumes)
docker compose down -v       # Stop AND delete all data volumes (destructive)
```

---

## 4. Local Development

### 4a. Backend (FastAPI + SQLite)

```bash
# From project root
python -m venv .venv
.venv\Scripts\activate        # Windows
# source .venv/bin/activate   # macOS/Linux

pip install -r backend/requirements.txt

# Run with SQLite (default development)
cd backend
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

**API docs available at:** `http://localhost:8000/docs`

### 4b. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev -- --host 0.0.0.0 --port 5173
```

**Frontend available at:** `http://localhost:5173`

### 4c. Run tests

```bash
# Backend tests (from project root)
.venv\Scripts\python.exe -m pytest backend/tests -v

# Frontend tests (from project root)
npm --prefix frontend test
```

---

## 5. Database

### SQLite (default dev mode)

The backend defaults to `sqlite:///./stagni_safe.db`. No additional setup required.

Data file: `backend/stagni_safe.db`

### PostgreSQL (production)

Set `DATABASE_URL=postgresql://...` in your environment.

The SQLAlchemy models use `Base.metadata.create_all()` on startup — tables are created automatically on first run.

> **Note:** For production migrations as the schema evolves, integrate [Alembic](https://alembic.sqlalchemy.org/). The current implementation uses auto-create which is suitable for new deployments.

### Reset / Reseed

```bash
# SQLite — delete the database file and restart:
del backend\stagni_safe.db

# PostgreSQL in Docker — wipe and recreate:
docker compose down -v
docker compose up -d
```

The seeding script (`backend/app/utils/seed_data.py`) creates four demo accounts automatically on first start:

| Role | Email | Password |
|------|-------|----------|
| Citizen | `citizen@stagnisafe.org` | `Password123!` |
| Ward Officer | `ward.officer@stagnisafe.org` | `Password123!` |
| Municipal Admin | `municipal.admin@stagnisafe.org` | `Password123!` |
| District Collector | `collector@stagnisafe.org` | `Password123!` |

> **⚠️ IMPORTANT:** Change all demo account passwords immediately after the first production deployment via the admin user management interface or by directly updating the database.

---

## 6. File Storage

Uploaded report images are stored in `backend/uploads/` (local) or in the Docker volume `backend-uploads`.

In production, consider replacing local storage with:
- **AWS S3** — configure `boto3` and update `app/api/reports.py`'s file write logic
- **Google Cloud Storage** — use `google-cloud-storage`
- **Cloudflare R2** — S3-compatible API

The API serves uploaded files at `/api/uploads/<filename>`.

---

## 7. Security Checklist

Before going live, verify these are all addressed:

- [ ] `SECRET_KEY` is a unique 64-character cryptographic secret (not the default)
- [ ] `POSTGRES_PASSWORD` is a unique strong password
- [ ] Demo account passwords have been rotated
- [ ] `CORS_ORIGINS` only contains your actual domain(s)
- [ ] `ENVIRONMENT=production` is set
- [ ] File upload directory permissions are restrictive
- [ ] HTTPS/TLS is configured at the reverse proxy level (Nginx/Caddy/Cloudflare)
- [ ] No `.env` files are committed to git

---

## 8. Health Monitoring

Backend health endpoint (used by Docker Compose and load balancers):

```
GET /api/health
GET /health
```

Returns:
```json
{
  "status": "healthy",
  "service": "StagniSafe Backend API",
  "database": "connected",
  "database_latency_ms": 0.42,
  "version": "1.0.0",
  "environment": "production"
}
```

Returns HTTP `503` if the database is unreachable.

---

## 9. Reverse Proxy (Nginx — optional)

For production with a custom domain, place Nginx in front of both services:

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location /api/ {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        client_max_body_size 15M;
    }

    location / {
        proxy_pass http://localhost:80;
        proxy_set_header Host $host;
        try_files $uri $uri/ /index.html;
    }
}
```

Add an SSL certificate using [Certbot + Let's Encrypt](https://certbot.eff.org/).

---

## 10. Pending Integrations

The following external integrations are **interface-ready** but require official API credentials and DLT/government approvals before they will be live:

| Integration | Type | Status | Requirement |
|-------------|------|--------|-------------|
| Municipal Grievance Redressal Portal (PGRS) | Government API | Pending configuration | AP State government API token |
| Government SMS Gateway (CDAC/NIC) | SMS | Pending configuration | DLT sender ID registration + NIC API key |
| District Collectorate Email Dispatch | Email | Pending configuration | SMTP credentials from collectorate IT cell |

Configure them through the Admin Dashboard → Integrations panel once credentials are available.
