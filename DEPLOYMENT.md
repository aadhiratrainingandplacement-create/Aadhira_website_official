# Aadhira Placements & Training – Production Deployment & Operations Guide

This guide describes the production architecture, environment configuration, database migration sequence, security parameters, and operational runbook for deploying **Aadhira Placements & Training**.

---

## 1. Production Architecture

```
                                  [ INTERNET ]
                                        │
                                        ▼
                            [ HTTPS / REVERSE PROXY ]
                            (Nginx / Caddy / Cloudflare)
                                 │             │
                ┌────────────────┘             └────────────────┐
                ▼                                               ▼
     [ React Frontend (SPA) ]                        [ FastAPI Backend (ASGI) ]
     - Static assets (HTML/CSS/JS)                   - Port: 8000 (or $PORT)
     - Client-side React Router                      - Lifespan & Route Handlers
     - Biome / TypeScript certified                  - JWT Auth & Role Enforcement
                                                                │
                                ┌───────────────────────────────┼──────────────────────────────┐
                                ▼                               ▼                              ▼
                      [ PostgreSQL 15+ ]              [ External AI Provider ]         [ SMTP Email Gateway ]
                      - Alembic Linear Migrations     - Google Gemini API              - TLS Port 587
                      - ACID Transactions             - Local (LM Studio / llama.cpp)  - Non-blocking dispatch
                      - Atomic Allocations            - STT (Whisper / Mock)           - Safe templates
                                │
                                ▼
                      [ Audio Storage Volume ]
                      - uploads/interview_audio/
                      - Path traversal protected
                      - Isolated by candidate token
```

---

## 2. Prerequisites & System Requirements

### Hardware / Server Minimums
- **CPU:** 2 vCPU or higher (4 vCPU recommended if running local Whisper/LLM inference).
- **RAM:** 4 GB minimum (8 GB+ recommended).
- **Storage:** 20 GB+ persistent SSD storage (with expansion for candidate resumes and interview audio recordings).

### Software Stack
- **Operating System:** Linux (Ubuntu 22.04 LTS / Debian 12 / Alpine) or containerized Linux environments.
- **Python:** Version 3.11 or 3.12.
- **Node.js:** Version 18.x or 20.x LTS.
- **Database:** PostgreSQL 14, 15, or 16.
- **Reverse Proxy / SSL:** Nginx, Caddy, Cloudflare, AWS ALB, or platform-native SSL termination.

---

## 3. Environment Configuration Reference

Never commit `.env` or secrets to source control. Use the environment configuration templates:
- Root reference: `.env.example`
- Backend reference: `backend/.env.example`
- Frontend reference: `frontend/.env.example`

### Backend Environment Variables (`backend/.env`)

| Variable | Required | Default / Example | Purpose |
| :--- | :---: | :--- | :--- |
| `DATABASE_URL` | **Yes** | `postgresql+psycopg://user:pass@host:5432/aadhira` | Production PostgreSQL connection string. |
| `JWT_SECRET_KEY` | **Yes** | *Cryptographic 256-bit hex* | Signing key for administrative JWT tokens. |
| `JWT_ALGORITHM` | No | `HS256` | JWT signing algorithm. |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | No | `60` | Token expiration duration in minutes. |
| `CORS_ORIGINS` | **Yes** | `https://aadhira.org,https://www.aadhira.org` | Comma-separated list of allowed frontend origins. |
| `PORT` | No | `8000` | Port for the ASGI server. |
| `HOST` | No | `0.0.0.0` | Host interface binding. |
| `FRONTEND_BASE_URL` | **Yes** | `https://aadhira.org` | Base URL used for generating candidate action links. |
| `TIMEZONE_NAME` | No | `Asia/Kolkata` | Standard operating timezone. |
| `AI_PROVIDER` | No | `gemini` / `mock` | Primary AI provider (`gemini`, `lmstudio`, `llamacpp`, `mock`). |
| `GEMINI_API_KEY` | If Gemini | *API Key* | Backend-only Google Gemini API key. |
| `GEMINI_MODEL` | No | `gemini-1.5-flash` | Gemini model tag. |
| `STT_PROVIDER` | No | `mock` / `whisper` | Speech-to-Text provider. |
| `EVALUATOR_PROVIDER` | No | `mock` / `gemini` | Answer evaluation provider. |
| `MAX_INTERVIEW_AUDIO_MB`| No | `25` | Maximum upload size per answer audio file. |
| `AUDIO_UPLOAD_DIR` | No | `uploads/interview_audio` | Filesystem storage path for candidate audio. |
| `SMTP_HOST` | If live email| `smtp.gmail.com` | Outbound SMTP host. |
| `SMTP_PORT` | If live email| `587` | Outbound SMTP port. |
| `SMTP_USER` | If live email| `notifications@aadhira.org` | SMTP authentication username. |
| `SMTP_PASSWORD` | If live email| *App Password* | SMTP authentication credential. |
| `SMTP_FROM_EMAIL` | If live email| `noreply@aadhira.org` | Verified sender address. |
| `SMTP_USE_TLS` | No | `true` | Enforces TLS encryption for email dispatch. |

### Frontend Environment Variables (`frontend/.env`)

| Variable | Required | Default / Example | Purpose |
| :--- | :---: | :--- | :--- |
| `VITE_API_BASE_URL` | Optional | `https://api.aadhira.org` or *(empty)* | Base URL for API calls. Leave empty if reverse proxy handles `/api`. |

---

## 4. Production Database Deployment & Migration Procedure

### Step 1: Provision Managed PostgreSQL
Create a production database with UTF-8 encoding:
```sql
CREATE DATABASE aadhira WITH ENCODING 'UTF8' LC_COLLATE = 'en_US.UTF-8' LC_CTYPE = 'en_US.UTF-8';
```

### Step 2: Execute Linear Alembic Migrations
Run migrations from the `backend/` directory:
```bash
cd backend
# Check current migration status
alembic current

# Apply all migrations up to HEAD
alembic upgrade head
```

> [!IMPORTANT]
> Never run `Base.metadata.drop_all()` in production. Always rely on linear Alembic migrations.

---

## 5. Backend Production Service Setup

### Production Start Command
Start FastAPI using Uvicorn with multiple workers or behind Gunicorn:

```bash
cd backend
# Standard Uvicorn execution
uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --workers 4 --proxy-headers --forwarded-allow-ips='*'
```

Or using Gunicorn with Uvicorn worker class:
```bash
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker -b 0.0.0.0:8000 --access-logfile - --error-logfile -
```

### Initial Administrator Provisioning
To create or seed the initial Super Admin account safely in production:
```bash
cd backend
python create_admin.py
```

---

## 6. Frontend Production Build & Hosting

### Build Static Assets
```bash
cd frontend
npm ci
npm run build
```
This produces optimized production assets in `frontend/dist/`.

### SPA Routing & Nginx Configuration
When serving the frontend SPA with Nginx, ensure all non-file requests fall back to `/index.html`:

```nginx
server {
    listen 80;
    server_name aadhira.org;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name aadhira.org;

    ssl_certificate /etc/letsencrypt/live/aadhira.org/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/aadhira.org/privkey.pem;

    root /var/www/aadhira/frontend/dist;
    index index.html;

    # Frontend Single-Page Application Fallback
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Reverse Proxy to FastAPI Backend
    location /api/ {
        proxy_pass http://127.0.0.1:8000/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        client_max_body_size 30M; # Accommodates candidate resume & audio uploads
    }

    # Direct Health Check Route
    location /health {
        proxy_pass http://127.0.0.1:8000/health;
    }
}
```

---

## 7. Audio Storage & File Persistence

Candidate answer recordings are saved under `backend/uploads/interview_audio/`.
- **Ephemeral Storage Warning:** If deploying on container services (e.g. Render, Railway, AWS ECS, Fly.io, Kubernetes), mount a **Persistent Volume** to `backend/uploads` so uploaded audio and resumes survive redeployments and restarts.
- **Security:** Audio files are stored outside static web roots and served only through authenticated/token-verified streaming endpoints (`/api/admin/interviews/{id}/answers/{qid}/audio` and `/api/public/interview/audio`).

---

## 8. Health Monitoring & Smoke Testing

### Health Endpoints
- Root probe: `GET https://your-domain.org/health`
- API probe: `GET https://your-domain.org/api/health`

Expected response:
```json
{
  "status": "healthy",
  "service": "Aadhira Foundations API",
  "version": "1.0.0"
}
```

### Production Smoke Test Checklist

1. [ ] **Health Check:** `curl -f https://your-domain.org/health` returns HTTP 200 `{"status": "healthy"}`.
2. [ ] **Public Application Submission:** Submit a test trainer application via `/apply` and verify reference ID (`ADH-TRN-...`).
3. [ ] **Admin Authentication:** Log into the Admin Portal (`/admin/login`) with valid credentials.
4. [ ] **Application Review:** Verify the new application appears under `/admin/applications` and change status to `SHORTLISTED`.
5. [ ] **Project Creation:** Create a new training project under `/admin/projects`.
6. [ ] **Candidate Invitation:** Dispatch an invitation from the applicant review drawer.
7. [ ] **Availability RSVP:** Follow the public availability link and confirm schedule availability (`AVAILABLE`).
8. [ ] **Interview Session:** Access the interview portal with the secure token, verify camera/microphone access, and complete the 5-stage assessment.
9. [ ] **Evaluation & Scoring:** Confirm audio transcription and 100-point rubric breakdown on the admin interview detail page.
10. [ ] **Advisory Ranking:** View the candidate in the project-scoped rankings (`/admin/rankings`).
11. [ ] **Candidate Selection:** Manually select the candidate for the project slot (`SELECTED`).
12. [ ] **Work Execution & Attendance:** Start work (`WORKING`), record attendance (`PRESENT`), and complete engagement (`COMPLETED`) under `/admin/work-management`.

---

## 9. Backup & Disaster Recovery

### Automated PostgreSQL Backup Script
Configure a daily cron job to dump database state:

```bash
#!/bin/bash
BACKUP_DIR="/var/backups/aadhira_db"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
mkdir -p "$BACKUP_DIR"

# Perform compressed PostgreSQL dump
pg_dump -U postgres -h 127.0.0.1 -d aadhira -Fc -f "$BACKUP_DIR/aadhira_$TIMESTAMP.dump"

# Retain last 14 days of backups
find "$BACKUP_DIR" -type f -name "aadhira_*.dump" -mtime +14 -delete
```

### Restoring from Backup
```bash
pg_restore -U postgres -h 127.0.0.1 -d aadhira -c -v "/var/backups/aadhira_db/aadhira_backup.dump"
```

---

## 10. Security & Operational Checklist

- [x] CORS origins explicitly whitelist deployed frontend domains (wildcard `*` disallowed with credentials).
- [x] JWT secret key configured with high entropy (`openssl rand -hex 32`).
- [x] Gemini / AI provider keys stored strictly on backend server.
- [x] Audio storage path verified with boundary checks against path traversal.
- [x] Candidate data isolated by cryptographically secure tokens (`secrets.token_urlsafe(32)`).
- [x] Email dispatch wrapped in non-blocking handlers (SMTP errors do not rollback database transactions).
- [x] All 87 backend pytest verification suites passing.
- [x] Frontend TypeScript and Biome linters clean (0 errors).
