# Idle RPG Backend — Frontend Integration Guide

This document describes the HTTP endpoints exposed by the backend and sample request/response shapes for frontend integration.

Base URL: /api/v1

Auth
- POST /api/v1/auth/guest -> { token, expiresIn }
- POST /api/v1/auth/login -> { token, userId }
- POST /api/v1/auth/refresh -> { token, expiresIn }

Saves
- GET /api/v1/users/{userId}/saves
  - Response: { saves: [ SaveMetadata ] }
- GET /api/v1/users/{userId}/saves/{saveId}
  - Response: { id, payload, metadata }
  - ETag header returned (checksum)
- POST /api/v1/users/{userId}/saves
  - Body: SavePayload
  - Response: { id }
- PUT /api/v1/users/{userId}/saves/{saveId}
  - Headers: If-Match: <etag> (optional)
  - Body: SavePayload
  - Response: { id }
- PATCH /api/v1/users/{userId}/saves/{saveId}
  - Body: partial object to merge
- DELETE /api/v1/users/{userId}/saves/{saveId}

Settings
- GET /api/v1/users/{userId}/settings -> { settings }
- PUT /api/v1/users/{userId}/settings -> { settings }
- PATCH /api/v1/users/{userId}/settings -> { settings }

Leaderboard
- POST /api/v1/leaderboard/submit -> { id }
  - Body: { playerName, playerId, class, metric, value, metadata, timestamp, clientVersion }
- GET /api/v1/leaderboard?metric=&class=&limit=&offset=&period= -> { entries: [...] }
- GET /api/v1/leaderboard/{entryId} -> entry object
- GET /api/v1/leaderboard/metrics -> { metrics: [...] }

Telemetry
- POST /api/v1/telemetry/events -> accepts array of events, returns accepted count

Admin
- GET /api/v1/admin/saves/health -> { status, saves }
- POST /api/v1/admin/migrate -> { migrated: true }

Notes & best practices
- Always store local saves in localStorage and sync with backend via delta patches when online.
- Use ETag and If-Match for concurrency on PUT updates.
- Keep payloads small; use delta patches for frequent autosaves.
- Leaderboard submissions may be subject to verification and rate limits.

Example: create save
POST /api/v1/users/USER123/saves
Body:
{
  "name": "My Save",
  "slot": 1,
  "player": { "level": 7 },
  "schemaVersion": 1
}
Response: { "id": "...uuid..." }

Example: patch save
PATCH /api/v1/users/USER123/saves/SAVE123
Body:
{ "player": { "level": 8 } }

Client SDK recommendations
- Implement queueing for offline autosaves.
- Expose events: saving, saved, failed, conflict.
- Retry with backoff for network errors.


