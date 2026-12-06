# TinyFish Search Test Route

## Original problem statement
Add a lightweight backend-only route at `/api/test-tinyfish` that reads `TINYFISH_API_KEY` from the server environment, makes one minimal TinyFish Search or Fetch request for `NSP scholarship portal India`, and returns `ok`, TinyFish's HTTP `status`, and a first-result `sampleTitle` or sanitized error. The API key must never be exposed in frontend code. Run the route and provide its JSON response.

## Architecture decisions
- Use TinyFish Search, as selected by the user, through one `GET https://api.search.tinyfish.ai` request.
- Keep `TINYFISH_API_KEY` in the backend secret environment and send it only through the upstream `X-API-Key` header.
- Keep the diagnostic route stateless: no frontend changes, browser-agent runs, or database writes.
- Return a stable three-field response model and sanitize all upstream, configuration, parsing, and network errors.

## User personas
- App owner/developer validating that the TinyFish credential and Search API are working.
- Maintainer diagnosing upstream status without viewing or exposing the credential.

## Core requirements (static)
- Route: `GET /api/test-tinyfish`.
- Fixed query: `NSP scholarship portal India`.
- Exactly one TinyFish Search request per route invocation.
- Response fields: `ok`, `status`, `sampleTitle`.
- No API key in frontend source, API responses, logs, URLs, or error messages.

## What's been implemented
### 2026-12-06
- Added the backend-only TinyFish Search test route and typed response model.
- Added short request timeout, sanitized errors, and first title/snippet extraction.
- Configured the TinyFish key in the backend secret environment.
- Verified the live integration: `{"ok":true,"status":200,"sampleTitle":"National Scholarship Portal: NSP"}`.
- Completed 18 backend and secret-safety checks with all checks passing.

## Prioritized backlog
### P0
- None.

### P1
- None for the requested lightweight diagnostic route.

### P2
- Optional: protect or disable this diagnostic route if it should not remain publicly callable long term.

## Next tasks
- Decide whether this diagnostic endpoint should remain available permanently or be removed after integration validation.

---

# Lookout 3D Scholarship & Opportunity Discovery Platform

## Original problem statement
Build “Lookout,” an AI Scholarship & Opportunity Discovery platform with a live 3D low-poly futuristic city visual audit trail. Use the supplied skyline only as architectural inspiration and construct the experience with lightweight procedural geometry in React, Vite, Three.js, React Three Fiber, and Drei—without GLTF models or texture files. Include futuristic scholarship-source landmarks, transit, office-person agents, Day/Night/Dusk/Cycle themes, a complete workflow HUD, ranked source-linked plans, read-only Application Kits, local profile editing, a Lite 2D fallback, strict privacy and secret handling, honest deadline/verification fields, graceful keyless fallback, and setup/architecture documentation.

User decisions:
- Live mode performs the existing secure TinyFish single-source check; the four-source discovery workflow remains a clearly labeled replay snapshot.
- The non-sensitive student profile is stored in the current browser only.

## Architecture decisions
- Migrated the frontend runtime to Vite while preserving the protected `REACT_APP_BACKEND_URL` environment contract through Vite configuration.
- Lazy-load the Three.js scene so the core HUD loads separately from the 3D bundle.
- Use only procedural primitives, low-segment geometry, simple materials, and direct scene lighting; no GLTF files, textures, HDR environments, or remote visual assets.
- Project DOM building badges from Three.js world coordinates for accurate desktop placement; use a dedicated collision-safe mobile layout.
- Keep the 3D scene mounted but paused in Lite mode to avoid React/portal cleanup races; skip 3D initialization entirely when WebGL is unavailable.
- Treat Live as a real TinyFish connector health/search check and keep Replay/Mock as labeled local data modes.
- Persist only course, year, state, category, income bracket, and interests in `localStorage`; store no credentials or identity numbers.
- Keep all opportunity plans read-only and expose only source-linked, sanitized, verifiable fields.

## User personas
- Student exploring scholarships and opportunities without sharing portal credentials.
- Parent or advisor comparing official sources and document requirements.
- Organizer/evaluator auditing privacy, source provenance, graceful fallback, and system behavior.
- Product maintainer preparing later backend/SSE and multi-source TinyFish stages.

## Core requirements (static)
- Full-viewport procedural low-poly city with eight named workflow landmarks, pathways, water, monorail, and moving professional agents.
- Day, Night, Dusk, and automatic Cycle themes with smooth atmosphere and emissive transitions.
- Live, Replay, and Mock modes; Restart, Pause/Resume, 1x/2x/4x speed, View plan, System, History, and Profile controls.
- Every opportunity shows `sourceUrl`, `lastVerified`, and a deadline or `No deadline listed`.
- Local fit scores are explicitly labeled as locally calculated and not source-provided.
- Application Kits remain read-only and include documents, eligibility checks, and official-portal steps.
- No password, OTP, Aadhaar, form submission, or login automation fields or actions.
- Browser-local profile persistence only.
- Complete Lite 2D view and automatic no-WebGL fallback.
- No frontend secrets, tracked environment files, external scene assets, or unhandled normal-flow runtime errors.
- Responsive desktop and mobile layouts with accessible, uniquely testable controls.

## What's been implemented
### 2026-12-06
- Built the complete Vite/React Lookout application and procedural Three.js city.
- Added Town Hall, NSP Hall, State Scholarships, Watchtower, Private & Foundation, Library, Opportunities, and Cafeteria landmarks.
- Added animated office agents, elevated transit, moving pod, paths, lawns, water channel, shadows, and illuminated night accents.
- Added synchronized run progress, building statuses, event stream, pause/resume, restart/reset, and speed controls.
- Added all requested HUD panels, theme controls, real TinyFish Live check, Replay/Mock modes, System view, History, and safety notice.
- Added ranked official/source-linked opportunities, conflict flags, explicit missing-deadline handling, verification timestamps, and read-only Application Kits.
- Added a browser-local profile editor with immediate local ranking updates.
- Added Lite 2D mode, collision-safe mobile building access, visible mobile run controls, and automatic no-WebGL fallback.
- Added `.gitignore` environment protection, placeholder-only `.env.example`, warning-free production build, and full `README.md` documentation.
- Verified live TinyFish integration, desktop/mobile layouts, source/deadline fields, privacy boundaries, profile persistence, building access, and keyless/fallback behavior.

## Prioritized backlog
### P0
- None.

### P1
- Stage 2: backend run orchestration and server-sent event streaming using the existing frontend run-state boundaries.
- Stage 3: real multi-source TinyFish discovery with source-specific verification and deduplication.

### P2
- Optional saved opportunity shortlists without storing sensitive application data.
- Optional accessibility preference to start in Lite mode even when WebGL is available.

## Next tasks
- Define the Stage 2 event schema for agents, sources, conflicts, and completion states.
- Define verified source adapters and freshness policy before enabling multi-source live discovery.

## UI replacement baseline
### 2026-12-06
- User requested the exact frontend UI from `https://github.com/samrat7207/Lookout` and chose to replace the current frontend rather than wrap existing features.
- Replaced the frontend source with the repository's `web` UI at commit `81b648d`: city, state reducer, run stream client, plan tools, HUD, panels, and offline shell.
- Matched the reference React, React Three Fiber, Drei, and Vite runtime versions while retaining the platform's port and host requirements.
- Added a safe `/api/health` compatibility response without exposing the TinyFish secret.
- Preserved the desktop composition exactly and added mobile-only containment, top-card spacing, horizontal label clamping, and collision-aware label placement.
- Verified all 12 mobile landmark centers open their intended targets with real pointer hit testing.
- Added invisible, unique runtime test hooks without changing the visual UI.

### Deferred after UI replacement
- The reference `/api/runs`, SSE, history, re-judge, re-check, and full multi-source pipeline are not connected yet and are not mocked.
- The current reference-native UI reports those missing APIs gracefully until the backend phase begins.
