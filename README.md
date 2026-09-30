# Aadhira Placements & Training

Enterprise recruitment, AI-powered interview assessment, candidate ranking, and trainer management platform for **Aadhira Placements & Training**.

---

## Architecture Overview

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, React Router.
- **Backend:** FastAPI, SQLAlchemy 2.0, PostgreSQL, Alembic, Pydantic v2, PyJWT.
- **AI Assessment:** Modular provider abstraction supporting Google Gemini, LM Studio, llama.cpp, and Mock testing providers.
- **STT & Scoring:** Speech-to-text audio processing and 100-point rubric evaluation with human-in-the-loop manual selection.
- **Work Lifecycle:** Project capacity management, scheduling conflict detection, attendance tracking, and work completion verification.

---

## Getting Started

### Backend Setup
```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Or on Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env

# Run database migrations
alembic upgrade head

# Start development server
uvicorn app.main:app --reload --port 8000
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

---

## Deployment & Production Operations

For complete production deployment instructions, environment variable references, database backup procedures, and smoke test runbooks, refer to [DEPLOYMENT.md](file:///c:/Projects/Aadhira/Aadhira/DEPLOYMENT.md).

---

## Verification & Testing

- **Backend Test Suite:** `cd backend && pytest tests/ -v` (87 tests passing)
- **Frontend Quality:** `cd frontend && npm run lint` (0 errors)
- **Production Build:** `cd frontend && npm run build` (Clean build)
