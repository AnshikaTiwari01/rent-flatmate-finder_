# System Design Write-up

## Overview

Rent & Flatmate Finder is a three-tier application: a React frontend, a FastAPI backend, and a SQLite database (PostgreSQL-compatible via connection string). Role-based JWT authentication separates tenant, owner, and admin experiences while sharing a unified API.

## Compatibility Scoring Design

When a tenant browses listings, the system computes a compatibility score for each tenant-listing pair once and stores it in `compatibility_scores`. This avoids repeated LLM calls and ensures consistent ranking.

The scoring pipeline:
1. Check if a score already exists for the tenant-listing pair — return cached result if found.
2. Attempt LLM scoring via Google Gemini using the assignment prompt template with listing and profile JSON.
3. Parse the JSON response `{ score, explanation }`.
4. On any LLM failure (missing API key, timeout, malformed response), fall back to rule-based scoring.

Rule-based fallback weights location token overlap (55%) and budget fit (45%). Budget fit returns 100 when rent is within range, decays when over budget, and gives partial credit when under budget.

Listings are ranked descending by score during browse.

## LLM Integration and Fallback

The LLM prompt is fixed per assignment specification and exposed via `/api/compatibility/prompt-template` for documentation. Gemini 1.5 Flash is used for cost efficiency.

Fallback is automatic and transparent — `scoring_method` is stored as `llm` or `rule_based` so evaluators can verify behavior. The frontend displays the explanation regardless of method.

Scores are persisted immediately after first computation. Subsequent API calls read from the database only.

## Chat Implementation

Chat is gated behind accepted interest requests. Only the tenant, listing owner, or admin can access a thread.

Two channels exist:
- **REST** — `GET/POST /api/chat/{interest_id}/messages` for history and fallback sending
- **WebSocket** — `/api/chat/ws/{interest_id}?token=` for real-time delivery

On WebSocket connect, the server validates the JWT, checks interest status is `accepted`, and verifies participant authorization. Incoming messages are saved to the `messages` table before broadcast to all connected clients in that room via a connection manager.

Message persistence ensures chat history survives page reloads and disconnected sessions.

## Notification Flow

Email notifications use async SMTP via aiosmtplib:

1. **High-match interest** — When a tenant expresses interest and their stored compatibility score ≥ threshold (default 80), the owner receives an email.
2. **Decision notification** — When an owner accepts or declines, the tenant receives an email with outcome and chat link if accepted.

If SMTP credentials are not configured, emails are logged to the backend console so the flow remains testable locally without external services.

## Security

- Passwords hashed with bcrypt
- JWT bearer tokens with role claims
- Route-level role enforcement on all protected endpoints
- WebSocket auth via query token
- File upload type and size validation
- CORS restricted to configured frontend origin

## Admin & Data Model

Admins can view platform stats, activate/deactivate users, and override listing status. The schema uses clear foreign keys and unique constraints to prevent duplicate interests and duplicate scores.

This design prioritizes assignment evaluation criteria: scoring quality with fallback, persistent real-time chat, reliable notifications, clean API structure, and complete documentation.
