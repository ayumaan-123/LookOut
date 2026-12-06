# Lookout

Lookout is a scholarship and opportunity discovery experience presented as a live, inspectable futuristic city. Every building represents a source or workflow stage; office-person agents and the event log show a read-only audit trail.

## What is live, replayed, and planned

- **Live:** selecting Live mode calls the backend-only `/api/test-tinyfish` route once to verify the TinyFish NSP search connector. The API key remains server-side.
- **Replay:** the complete four-source city workflow, opportunity rankings, event log, and Application Kits use a clearly labeled local replay snapshot.
- **Mock:** the same workflow runs without any external request and is safe when no API key is configured.
- **Planned:** multi-source backend orchestration and server-sent live run events can plug into the existing frontend state boundaries later.

If WebGL is unavailable, Lookout skips 3D initialization and automatically opens the complete Lite 2D city while preserving the HUD, building access, plans, and safety controls.

No opportunity deadline is inferred. When the replay snapshot has no verified deadline, the interface says **No deadline listed**. Local fit scores are calculated only from the active browser profile and are explicitly marked as not source-provided.

## Privacy and safety

- Application Kits are read-only and never submit forms.
- Lookout never asks for, enters, or stores passwords, OTPs, or Aadhaar numbers.
- The student profile contains only course, year, state, category, income bracket, and interests; it is stored in the current browser only.
- Secrets are read only from server environment variables and are never logged or included in frontend code.

## Architecture

- `frontend/src/components/city` — procedural low-poly Three.js city, transit, agents, and Lite 2D map.
- `frontend/src/components/hud` — theme, run, system, history, and safety overlays.
- `frontend/src/components/plan` — ranked source cards, read-only Application Kits, and local profile editor.
- `frontend/src/data/mockRun.ts` — labeled replay data with source URLs and verification timestamps.
- `backend/server.py` — FastAPI backend and secure TinyFish test route.

The 3D scene uses only procedural primitives from Three.js through React Three Fiber and Drei. It has no GLTF models, textures, or external scene files.

## Setup

1. Install frontend packages with `cd frontend && yarn`.
2. Install backend packages with `cd backend && pip install -r requirements.txt`.
3. Configure the variables listed in `.env.example` through your environment or secret manager. Do not commit `.env` files.
4. Run the frontend with `yarn start`; the configured process manager runs the backend on port `8001`.

## Build

```bash
cd frontend
yarn build
```

The production build must also work without `TINYFISH_API_KEY`; Replay and Mock modes remain fully functional and Live mode shows a sanitized fallback.
