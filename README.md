# Lookout

Lookout is a privacy-first scholarship and opportunity discovery platform presented as an interactive low-poly city. Each district represents a source, review stage, or student workflow. Moving office-person agents and a timestamped event stream make every discovery run understandable and auditable.

## Product principles

- **Read-only discovery:** Lookout never logs into portals or submits applications.
- **Draft-only assistance:** Application Kits prepare structured fields and document checklists for student review.
- **Human submission:** Students review their draft and submit manually on the official portal.
- **No sensitive credentials:** Lookout never asks for or stores passwords, OTPs, or Aadhaar numbers.
- **Honest data:** Every item includes a source URL, a verification timestamp, and either a verified deadline or “No deadline listed.”
- **Graceful fallback:** Recorded runs keep the experience usable when live search or network access is unavailable.

## Experience

- Procedural 3D city with scholarship districts and workflow buildings.
- Day, Dusk, and Cycle themes.
- Building detail cards, System view, Profile, History, View plan, and Event log.
- Responsive landmark placement for desktop and mobile.
- Offline application shell for the built frontend.

## Current backend routes

- `GET /api/health`
- `GET /api/test-tinyfish`

Stage 2 expands this foundation with run creation, SSE events, history, re-judging, source re-checks, reusable student profiles, and draft-only Application Kits.

## Structure

- `frontend/src/city` — city geometry, landmarks, agents, routes, and signs.
- `frontend/src/ui` — HUD, plan, profile, system, history, and guidance interfaces.
- `frontend/src/state` — run state and stream handling.
- `frontend/src/offline` — offline-shell registration and service-worker template.
- `backend` — server APIs, persistence, security middleware, and tests.

## Local setup

```bash
cd frontend
yarn
yarn start
```

Production build:

```bash
cd frontend
yarn build
```

Copy variable names from `.env.example` into your secure environment. Never commit `.env` files, credentials, or student data.