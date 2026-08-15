# Backend API TODO (todo_api.md)

Purpose
- Provide a clear, implementation-ready spec for a backend service that will replace localStorage for save/game data and other persistent features (settings, leaderboards, telemetry). This document is intended for frontend and backend engineers to implement the API, client integration patterns, and tests.

High-level goals
- Replace localStorage writes/reads with secure, versioned HTTP endpoints.
- Keep offline-first UX: the client should continue to work without connectivity and sync when available.
- Provide a high-score/leaderboard system with basic anti-cheat protections.
- Provide simple migration strategy for save schema changes and backwards compatibility.

Checklist (work plan)
- [ ] Define API surface (endpoints + verbs)
- [ ] Define request/response schemas (JSON DTOs) and examples
- [ ] Define authentication & authorization options (JWT, guest tokens)
- [ ] Define concurrency/merge/conflict rules (ETag/If-Match, last-write-wins, merge strategies)
- [ ] Define rate limits, quotas, size limits, and upload constraints
- [ ] Provide offline sync guidance and client-side fallback to localStorage
- [ ] Add endpoints for leaderboards/high-scores and submission validation
- [ ] Add telemetry and audit logging requirements for saves and leaderboard submissions
- [ ] Document migration/versioning plan (API + save schema)
- [ ] Provide a testing plan (contract tests, integration tests, load tests)
- [ ] Provide sample client integration pseudo-code & recommended client library patterns
- [ ] Add operational/infra notes (backup, retention, metrics)

API design principles
- Version every endpoint: e.g., `/api/v1/saves` (start at v1).
- Keep payloads compact; consider gzip/deflate for large saves.
- Use ETags/If-Match for concurrency.
- Provide both full-save and delta-save endpoints for autosave performance.
- Allow server-side compression or client-provided compression flag.
- Support field-level migration with schemaVersion in payloads.
- Provide a clear rollback & migration path.

Primary endpoints (overview)
- Authentication
  - POST /api/v1/auth/guest → create guest token
  - POST /api/v1/auth/login → issue JWT (OAuth2/third-party integrations optional)
  - POST /api/v1/auth/refresh → refresh token

- Save management
  - GET  /api/v1/users/{userId}/saves                   → list saves (metadata only)
  - GET  /api/v1/users/{userId}/saves/{saveId}          → load save (full payload)
  - POST /api/v1/users/{userId}/saves                   → create new save (returns id)
  - PUT  /api/v1/users/{userId}/saves/{saveId}          → replace save (full payload)
  - PATCH/POST /api/v1/users/{userId}/saves/{saveId}    → partial update / delta apply
  - DELETE /api/v1/users/{userId}/saves/{saveId}        → delete save
  - POST /api/v1/users/{userId}/saves/{saveId}/export   → generate downloadable JSON / export
  - POST /api/v1/users/{userId}/saves/import            → import payload; validate & return new save id
  - POST /api/v1/users/{userId}/saves/{saveId}/lock     → obtain optimistic lock (optional)
  - POST /api/v1/users/{userId}/saves/{saveId}/unlock   → release lock

- Settings & preferences
  - GET  /api/v1/users/{userId}/settings                → get settings object
  - PUT  /api/v1/users/{userId}/settings                → replace settings
  - PATCH /api/v1/users/{userId}/settings               → patch preferences (toggles, weights)

- Leaderboard / High scores
  - POST /api/v1/leaderboard/submit                     → submit score (returns entry id)
  - GET  /api/v1/leaderboard?metric=&class=&limit=&offset=&period= → query leaderboard
  - GET  /api/v1/leaderboard/{entryId}                  → get an entry
  - GET  /api/v1/leaderboard/metrics                    → supported leaderboard metrics & description

- Telemetry / metrics (optional)
  - POST /api/v1/telemetry/events                        → ingest client events (batched)
  - GET  /api/v1/telemetry/query                         → admin-only metric queries

- Admin / maintenance
  - GET /api/v1/admin/saves/health                        → debug & health checks
  - POST /api/v1/admin/migrate                             → admin-triggered migrations

Data shapes (DTOs)
- SaveMetadata (list responses)
  {
    "id": "string",                // server save id
    "name": "string",              // friendly name
    "slot": 1,                      // client slot number
    "version": 2,                   // API- or game-save schema version
    "schemaVersion": 2,             // internal save payload schema
    "createdAt": "ISO8601",
    "updatedAt": "ISO8601",
    "checksum": "sha256hex",      // optional integrity check
    "sizeBytes": 12345,
    "isAutosave": false,
    "playerClass": "warrior",
    "level": 42                      // quick filter fields
  }

- SavePayload (returned on GET /saves/{id} and expected on POST/PUT)
  {
    "id": "string",                   // optional client-provided id (server can ignore)
    "name": "string",
    "slot": 1,
    "version": 2,                       // high-level save version
    "schemaVersion": 2,                 // internal game schema version
    "config": { /* game config */ },
    "player": { /* full player state */ },
    "relics": [ /* relic manager state */ ],
    "inventory": { /* full inventory / vault / loadouts */ },
    "prestige": { /* prestige service state */ },
    "bestiary": { /* bestiary */ },
    "settings": { /* toggles, itemfilter, auto, fast mode, etc */ },
    "telemetrySummary": { /* optional; truncated metrics */ },
    "createdAt": "ISO8601",
    "updatedAt": "ISO8601",
    "clientVersion": "1.2.3",
    "clientBuild": "git-sha",
    "checksum": "sha256hex"
  }

- Partial/delta save format
  - Allow a JSON Patch-like object or custom delta structure for very frequent autosaves: e.g.
    {
      "ops": [
        { "op": "replace", "path": "/player/level", "value": 4 },
        { "op": "add",     "path": "/inventory/items/-", "value": { /* item */ } }
      ],
      "baseChecksum": "sha256hex"    // optional; used for conflict detection
    }

- Leaderboard submission
  {
    "playerName": "string",     // optional - otherwise anonymous
    "playerId": "string",       // optional - server may track
    "class": "warrior|rogue|mage",
    "metric": "maxLevel|totalKills|speedrun", 
    "value": 12345,
    "metadata": { /* optional extra fields used for async verification */ },
    "timestamp": "ISO8601",
    "clientVersion": "1.2.3",
    "signature": "HMAC(...)"    // optional, for anti-cheat signing with client secret
  }

Validation & server-side rules
- Validate schemaVersion and reject or migrate incompatible saves.
- Enforce max save size (e.g., 1 MB compressed) and return 413 for too large.
- Reject malformed JSON with 400.
- Use ETag/If-Match: the server returns ETag on GET; clients send If-Match on PUT/PATCH to prevent races.
- For leaderboard submissions: apply rate limits, size checks, and perform asynchronous verification (server-side checks on plausibility). Flag suspicious entries and delay ranking until verified.

Auth & Access control
- Two primary modes: authenticated users (JWT) and guest saves.
- Guests: issue a short-lived guest token bound to device (localStorage) and optionally store server-assigned id. Guest saves can be converted to user saves on login.
- Authenticated: tie saves to userId. Allow user to have N free saves (configurable) and extra saves via subscription.
- API should return 401/403 where appropriate.

Conflict resolution and concurrency
- Use ETag with lastModified timestamp. Client obtains ETag on GET, uses If-Match on subsequent PUT/PATCH. If mismatch, server returns 412 Precondition Failed with current save metadata and optional merge hints.
- For autosaves where immediate failures are unacceptable, the client should queue locally and retry.
- Offer a server-side merge endpoint that accepts a base checksum + patch and attempts smart merging (field-level merges in player state, inventory union with highest-level preference for items, relics additive, etc.).
- Provide explicit lock API for clients that want to acquire a short lived lock before mutating (lock TTL small, e.g. 5s) — optional.

Offline & sync recommendations (client)
- Always persist a local copy in localStorage as before.
- On connectivity, attempt to push a delta to the server; if conflict, surface a merge UI or use server merge heuristics.
- Autosave flow: write to localStorage first, enqueue network save; network save returns promise/observable. Update UI when server confirms.
- When switching saves (slots), ensure client waits for in-flight saves to complete or saves to a temporary queue to avoid overwriting other slots.
- Avoid synchronous blocking of UI during network saves; use optimistic updates with retry/error UI.

Size & performance
- Limit per-save size (e.g., 1MB compressed). If larger, require full export/import flow.
- Provide delta API to reduce payloads for frequent autosaves.
- Support server-side gzip. Use Content-Encoding: gzip.

Leaderboards & anti-cheat
- Keep leaderboards simple: store submissions and periodically validate.
- Basic anti-cheat layers:
  - Rate limiting per IP and per account (e.g., 5 submissions / minute), stricter for guest accounts.
  - Plausibility checks: reject values that exceed theoretical maxima (e.g., level > 100000) or values that jump impossibly fast compared to previous submissions.
  - Optional signature mechanism: clients with a secret sign submissions. For public builds this is easily spoofed, so do server-side heuristics.
  - Anomaly detection: record clientVersion, IP, submission frequency, RNG seeds to find suspicious patterns.
  - Keep submissions in 'pending' state until asynchronous verification if suspicious; don't surface to leaderboard until verified.

Operations & infra
- Backup save data daily and keep 30-day retention snapshots.
- Monitor save throughput, latency, error rates, and leaderboard abuse metrics.
- Provide an admin interface for viewing and restoring saves.

Testing & QA
- Contract tests: implement OpenAPI schema for endpoints and generate server/client stubs. Test that both client and server adhere to contract.
- Integration tests: create tests that exercise create → update → load → delete flow and conflict behavior.
- Load tests: simulate many autosave requests to size throughput.
- E2E: simulate user with offline queue, network flaps, and ensure eventual consistency.
- Leaderboard tests: submit normal and suspicious values and verify quarantine/verification behavior.

Client integration recommendations
- Provide a client SDK (thin) that wraps endpoints and handles ETag, retries, queueing and local fallback. Methods:
  - init(userToken?)
  - listSaves()
  - createSave(payload)
  - getSave(id)
  - patchSave(id, delta)
  - replaceSave(id, payload)
  - deleteSave(id)
  - submitScore(scoreDTO)
  - syncQueue() // flush queued autosaves
- SDK should expose Observables/Promises for operations and emit events for saveStatus (saving, saved, failed, conflict).
- Provide a sample integration guide: replace localStorage.setItem/getItem for saves with sdk.createSave/patchSave.
- Autosave policy: prefer delta saves every N seconds or N state changes; fallback to full save periodically (e.g., every 5 minutes).

Backward compatibility & migrations
- Keep `schemaVersion` in the save payload. When loading older schema, server may migrate or supply a migration hint in response.
- Version endpoints (/v1/) so incompatible changes do not break older clients.
- Provide migration scripts to transform older saves to newer schema.

API paginated & filtering behavior
- List saves should be paginated and filterable by slot, name, playerClass, or updatedAfter timestamp.
- Leaderboard queries should support pagination, filtering by class/metric/period and optionally include clientMetadata.

Logging & telemetry
- Log saves (create/update/delete) with userId, saveId, timestamp, size, success/failure, HTTP latency.
- Log leaderboard submissions with validation result and queue state.
- Expose metrics for saves/sec, average payload size and conflicts/412 rate.

Open questions / decisions
1. Do we require authentication for saves or allow persistent guest saves? (Recommend: both; guests limited)
2. Do we allow public export links for saves? (Recommend: opt-in export token)
3. How many saves per account? default 3, configurable by subscription.
4. Do we store full history for each save (versions) or only latest? (Recommend: keep revisions + rollback limit, e.g., last 10 saves per slot)
5. Should we verify leaderboard submissions with server-side simulation? (Optional but higher confidence)

Implementation notes (server side)
- Suggested stack: Node.js + Express or Fastify, PostgreSQL (JSONB) for saves, Redis for locks/queues, S3 for larger exports if needed.
- Save row model (Postgres JSONB)
  TABLE saves (
    id UUID PRIMARY KEY,
    user_id UUID,
    slot INT,
    name TEXT,
    payload JSONB,
    schema_version INT,
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    checksum TEXT,
    size_bytes INT
  );
- Index fields for fast queries: (user_id, slot), (user_id, updated_at), JSONB indexes for player.level if needed.
- For leaderboards: dedicated table with denormalized columns for metric and value, and an incremental ranking table for fast reads.

Developer & QA tasks (detailed)
- [ ] Write OpenAPI v3 spec for all endpoints (include request/response schemas and error codes).
- [ ] Implement server stubs and run integration tests.
- [ ] Create client SDK with queueing, ETag, and offline support.
- [ ] Add unit tests verifying save format migration behavior.
- [ ] Add E2E tests that switch between localStorage and backend save to guarantee parity.
- [ ] Add admin restore endpoint and write restore playbooks.
- [ ] Add load tests (k6 or locust) for autosave workload.

Sample error codes & responses
- 200 OK — success
- 201 Created — resource created (returns id & location)
- 400 Bad Request — invalid input
- 401 Unauthorized — missing/invalid token
- 403 Forbidden — no access to resource
- 404 Not Found — save or resource not found
- 412 Precondition Failed — ETag mismatch (concurrent edits)
- 413 Payload Too Large — save exceeds limit
- 429 Too Many Requests — rate limiting
- 500 Internal Server Error — unexpected server error

Example flow notes (client pseudocode)
1) User starts game (client has local saves). SDK.init(token)
2) Client lists saves: sdk.listSaves(). If network unavailable, use localStorage listing.
3) When user chooses a save slot, load local copy immediately and then fetch server copy; if server newer, merge or prompt user.
4) Autosave on kill/equip/toggle: write localStorage then sdk.patchSave(saveId, delta). If offline, queue the delta.
5) On save conflict (412), fetch latest server copy and attempt to merge; if merge fails, prompt user.

Security & privacy
- Minimize personally identifying information in save payloads (client can choose display name).
- Use HTTPS only.
- Store sensitive data encrypted at-rest if required.

Roadmap & rollout plan
- Phase 0: Design & OpenAPI spec; create server stubs + client SDK skeleton; keep localStorage as fallback.
- Phase 1: Implement save endpoints + SDK; opt-in switch in client to use remote saves; run dogfood with dev users.
- Phase 2: Add delta saves, autosave integration, conflict handling UI.
- Phase 3: Add leaderboard + verification pipeline.
- Phase 4: Monitor and iterate.

Appendix: Example minimal OpenAPI snippet (illustrative)
- `GET /api/v1/users/{userId}/saves`
  responses:
    200:
      content:
        application/json:
          schema:
            type: object
            properties:
              saves:
                type: array
                items:
                  $ref: '#/components/schemas/SaveMetadata'


---
End of spec. Mark tasks as you complete them in the checklist at the top. If you want, I can next:
- generate an OpenAPI v3 spec file from this document,
- scaffold a minimal Express + Postgres server + sample client SDK,
- or implement the client-side SDK wiring in the repo (replace localStorage usage with the SDK wrappers and fallbacks).

Placeholders & assumptions
- Assumed existing client-side save schema will be transported as-is under `payload` in the server.
- Save size recommended limit: 1MB compressed (adjust as necessary).
- Leaderboard metrics described are initial — team can add more later.



