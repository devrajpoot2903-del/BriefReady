# BriefReady Deployment Guide

This document describes the Render (backend) and Vercel (frontend) configuration for BriefReady. No deployment is run automatically; configure secrets and domains directly in each provider's dashboard.

## Backend (Render)

- **Service type:** Web Service (Python)
- **Root directory:** `backend`
- **Build command:** `pip install -r requirements.txt`
- **Start command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health check path:** `/health`

### Environment variables (Render dashboard)

| Variable | Value | Notes |
|---|---|---|
| `FRONTEND_ORIGIN` | `https://your-vercel-app.vercel.app` | Must be an explicit `http://` or `https://` origin (no `*` wildcard, no trailing slash). |
| `GEMINI_API_KEY` | *(secret)* | Store as a secret in the Render dashboard. Never commit to Git or place in frontend config. |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Optional override if your Google AI account requires another model (e.g., `gemini-3.5-flash-lite`). |
| `TRUST_PROXY_HEADERS` | `true` | Enables reading the client IP from `X-Forwarded-For` behind Render's reverse proxy for rate limiting. |
| `MAX_REQUEST_BYTES` | `65536` | Optional. Request body size limit in bytes (64 KiB). |
| `RATE_LIMIT_REQUESTS` | `10` | Optional. Max analysis requests per client per window (in-memory, single-instance). |
| `RATE_LIMIT_WINDOW_SECONDS` | `600` | Optional. Sliding window duration in seconds. |

## Frontend (Vercel)

- **Framework preset:** Vite
- **Root directory:** `frontend`
- **Build command:** `npm run build`
- **Output directory:** `dist`

### Environment variables (Vercel dashboard)

| Variable | Value | Notes |
|---|---|---|
| `VITE_API_BASE_URL` | `https://your-render-service.onrender.com` | Public backend URL (no trailing slash). Never put secrets in `VITE_*` variables. |

## Pre-launch notes

- Use HTTPS for both Vercel and Render in production.
- In-memory rate limiting resets on backend restart and is not shared across multiple instances.
- Review `AGENTS.md` Sections 6, 7, 9, and 12 (privacy disclosure, CORS, and legal review) before making the service public.
