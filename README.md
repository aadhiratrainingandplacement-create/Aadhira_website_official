# Aadhira Training & Placement

A full-stack web platform and admin management portal **designed and developed by [Srinath M](https://github.com/srinath-m29) for Aadhira Training & Placement**.

It powers Aadhira's public presence for students, colleges, and trainers — along with an end-to-end admin portal for managing applications, trainer recruitment, requirement posts, email availability workflows, and live website photo galleries.

---

## Key Features

### Public Website
- **Hero Slideshow & Brand Experience:** Responsive homepage featuring a customizable floating photo slideshow, partner/recognition marquees, animated counters, and smooth `framer-motion` transitions (`reduced-motion` aware).
- **MoU Sign Ups Gallery:** Dedicated institutional partnership gallery on the homepage with a keyboard-accessible lightbox (`Esc`, `←`, `→`).
- **Collaborations & Training Gallery:** Photo gallery on the **About Us** page showcasing college collaborations and conducted training sessions.
- **Programs & Career Pages:** Structured pages for **About Us**, **Training**, **Placement Assistance**, **Become a Trainer**, and **Contact**.
- **Multi-Step Application Gateway:** Five-step intake form with profile & topic selection, address validation, resume upload, and reference ID confirmation.
- **Candidate Response Links:** Tokenized public RSVP pages for trainer invitations and requirement-post availability responses.

### Admin Portal (`/admin`)
- **Dashboard & Analytics:** Application counts, status breakdowns, recent submissions, and Excel/ZIP backup exports.
- **Application Management:** Search, filter, review details, download resumes, update statuses, and record admin notes.
- **Requirement Posts & Recruitment:** Create trainer requirement posts across locations/colleges, notify matched candidates via SMTP email, and track live availability responses.
- **Display Gallery Manager (`/admin/display-gallery`):** Manage all three live website galleries (**Hero Slideshow**, **MoU Sign Ups**, **Collaborations & Training**) with client-side WebP compression, URL or file uploads, live preview, reordering, show/hide toggles, inline editing, and delete confirmation.

---

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router, Framer Motion, Lucide Icons
- **Backend:** FastAPI, SQLAlchemy 2.0, Pydantic v2, PyJWT, Alembic
- **Database:** Neon PostgreSQL (`psycopg` v3, pooled + direct URLs) — stores uploaded gallery images in DB for serverless compatibility
- **Email:** SMTP (`STARTTLS`) for invitations and requirement-post notifications
- **Deployment:** Vercel Services (`frontend` static Vite build + `backend` FastAPI serverless function under one domain)

---

## Project Structure

```text
.
├── backend/                # FastAPI API, SQLAlchemy models, Alembic migrations, SMTP services
│   ├── app/
│   │   ├── assets/hero/    # Built-in default gallery WebP assets
│   │   ├── models/         # Admin, Application, Project, Invitation, RequirementPost, DisplayGalleryImage
│   │   ├── routers/        # Auth, Applications, Dashboard, Projects, Invitations, RequirementPosts, Gallery
│   │   ├── schemas/        # Pydantic request/response schemas
│   │   └── services/       # Business logic & email delivery
│   ├── create_admin.py     # Creates an admin user in the configured database
│   └── requirements.txt
├── frontend/               # React + TypeScript + Vite SPA
│   └── src/
│       ├── components/     # Shared UI, Navbar, Footer, Admin layout components
│       ├── pages/          # Public pages & /admin portal pages
│       ├── sections/       # Hero, Partners, MoU Sign Ups, About Gallery, Application Gateway, etc.
│       └── services/       # Public & Admin API clients
└── vercel.json             # Vercel Services configuration (frontend + backend)
```

---

## Getting Started (Local Development)

### 1. Backend Setup
```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env       # Fill in DATABASE_URL, DATABASE_URL_UNPOOLED, JWT_SECRET_KEY, SMTP_*

# Optional: run migrations (startup also creates missing tables & seeds default galleries)
alembic upgrade head

# Create an admin login
python create_admin.py

# Start the API server
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

The Vite dev server proxies `/api/*` requests to `http://127.0.0.1:8000`.

---

## Environment Variables (Production / Vercel)

Configure these in your deployment platform (never commit real `.env` files or local `.db` files):

| Variable | Description |
|---|---|
| `DATABASE_URL` | Pooled Neon PostgreSQL connection string |
| `DATABASE_URL_UNPOOLED` | Direct (unpooled) Neon PostgreSQL connection string |
| `JWT_SECRET_KEY` | Secret key used to sign admin JWT tokens |
| `FRONTEND_BASE_URL` | Public site URL used in email links |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `SMTP_USE_TLS` | SMTP credentials for outgoing emails |

Leave `VITE_API_BASE_URL` unset when deploying via `vercel.json` Services so the frontend uses same-origin `/api/*` routes.

---

## Deployment

This repository deploys to Vercel as a multi-service project configured in [vercel.json](vercel.json):
- `backend` (`root: "backend"`, `framework: "fastapi"`) serves `/api/(.*)`
- `frontend` (`root: "frontend"`, `framework: "vite"`) serves `/(.*)` with SPA fallback to `/index.html`

See [DEPLOYMENT.md](DEPLOYMENT.md) for additional production operations and runbooks.

---

## Credits

**Developed by [Srinath M](https://github.com/srinath-m29)** for **Aadhira Training & Placement**.
