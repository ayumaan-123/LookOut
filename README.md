# Lookout

The current frontend is the exact visual baseline from [`samrat7207/Lookout`](https://github.com/samrat7207/Lookout), commit `81b648d`, adapted only for this environment and responsive mobile use.

## Current UI

- Full procedural isometric low-poly city from the reference repository.
- Twelve labeled districts and buildings, orthographic orbit controls, compass, and city detail panels.
- Day, Dusk, and Cycle themes.
- Original Lookout brand card, RunBar, Event Log, System view, Profile form, History drawer, plan UI, and safety notice.
- Original offline-shell production build.
- Mobile-only containment and collision handling so all landmark labels remain visible and tappable without changing the desktop composition.

## Backend status

Available now:

- `GET /api/health` — safe compatibility response used by the reference UI.
- `GET /api/test-tinyfish` — secure backend-only TinyFish Search check.

Deferred to the next phase:

- Run creation and SSE events (`/api/runs`, `/api/runs/:id/events`).
- Run controls, history, re-judge, and re-check APIs.
- The reference repository's complete event-driven data pipeline.

The deferred endpoints are not mocked. The unchanged reference UI reports their absence with its native error messages and does not crash.

## Structure

- `frontend/src/city` — exact reference city, landmarks, agents, paths, signs, and batching.
- `frontend/src/ui` — exact reference HUD, plan, profile, system, history, and guide components.
- `frontend/src/state` — exact reference event reducer and stream client.
- `frontend/src/offline` — reference offline-shell registration and service worker template.
- `backend/server.py` — FastAPI compatibility health route and secure TinyFish test route.

## Setup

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

Secrets stay in the backend environment. Never commit `.env` files or place API keys in frontend code.