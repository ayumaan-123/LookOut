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
