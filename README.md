# BriefReady

**We Never Guess. We Quote.**

BriefReady helps freelancers and small development teams review unclear client requests. It separates confirmed requirements, unclear statements, and missing information, and it links every confirmed or unclear item to the original text.

## Current status: Round 2 submission — full MVP live

- Live app: https://brief-ready-silk.vercel.app
- Backend API: https://briefready-v31t.onrender.com/health
- Analysis with Confirmed / Unclear / Missing classification and verbatim evidence highlighting
- Editable draft brief, deliverables checklist, and client questions with copy actions
- Readiness Score, project-type templates, and PDF/DOCX export
- Backend health check and safe error messages
- Deployed: frontend on Vercel, backend on Render (Gemini-powered)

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
- `frontend/vercel.json` — Configures Vercel's Vite framework preset, build command (`npm run build`), and `dist` output directory.

## Project rules

- Keep the Gemini API key on the backend only.
- Do not commit `.env` files or real credentials.
- Do not log pasted client requests.
- Do not display fake analysis results.
- Follow the rules in `AGENTS.md`.

### Model configuration

`GEMINI_MODEL` selects the Gemini model. The code default is `gemini-2.5-flash`.
You can set any model your Google account can access, such as `gemini-3.5-flash-lite`.
A model is verified only after `POST /api/v1/analyze` returns a correct result with it.

## Live deployment

- **Live Web App (Vercel):** https://brief-ready-silk.vercel.app
- **Backend API Health (Render):** https://briefready-v31t.onrender.com/health
