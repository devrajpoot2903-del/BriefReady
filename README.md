# BriefReady

**We Never Guess. We Quote.**

BriefReady helps freelancers and small development teams review unclear client requests. It separates confirmed requirements, unclear statements, and missing information, and it links every confirmed or unclear item to the original text.

## Current status: Milestone 3 (interface connected)

- Request input with length limit and privacy notice
- Verified Confirmed, Unclear, and Missing results
- Editable draft brief, checklist, and clarification questions with copy actions
- Backend health check and safe error messages

## Prerequisites

- Python 3.11 or newer
- Node.js 20 LTS or newer

## Run the backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp ../.env.example .env            # Windows: copy ..\.env.example .env
uvicorn app.main:app --reload --port 8000
```

Check: http://localhost:8000/health

## Run the frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env.local         # Windows: copy .env.example .env.local
npm run dev
```

Open http://localhost:5173

## Tests and build

```bash
# Backend
cd backend
python -m pytest

# Frontend
cd frontend
npm test
npm run build
```

## Configuration files (JSON)

JSON files cannot contain comments, so their responsibilities are documented here:

- `frontend/package.json` — Defines frontend dependencies, devDependencies, and npm scripts (`dev`, `build`, `preview`, `test`).
- `frontend/tsconfig.json` — Configures strict TypeScript compiler options for the Vite React application.

## Project rules

- Keep the Gemini API key on the backend only.
- `GEMINI_MODEL` is configurable via `backend/.env`; override the default if your account requires a different model.
- Do not commit `.env` files or real credentials.
- Do not log pasted client requests.
- Do not display fake analysis results.
- Follow the rules in `AGENTS.md`.
