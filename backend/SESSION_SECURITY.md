# Authentication sessions

The React app and Express API use a single browser origin. The production
server can serve the compiled React app and `/api` together. In development,
the app uses relative `/api` URLs through the Vite proxy to Express on port 5000.
Deployments must preserve that same-origin layout. The live hosting setup has
not been checked.

## Credentials and MongoDB

- Login and registration return the allowed user profile and a short-lived access
  JWT. Registering signs the user in. Sign-in replaces any session represented by
  the refresh cookie in the same browser. Other devices keep their sessions.
- Axios holds the access JWT in module memory. Redux holds session status and an
  allowlisted user only. Redux Persist continues to save only language settings.
- The server generates an opaque refresh token from 32 random bytes. The browser
  receives it only as a cookie. MongoDB stores its SHA-256 digest and digests of
  previously used tokens in that session. Passwords, IP history, and device
  metadata are absent from session records.
- A session contains the MongoDB ID, user ID, account session version, current
  digest, used digests with rotation times, rotation count, creation time,
  absolute expiration, and optional revocation time. Indexes cover the unique
  current digest, historical digests, and TTL cleanup at `expiresAt`.
- Access JWTs use HS256 and carry the user ID, session ID, issue and expiry
  times, issuer and audience. Verification pins the algorithm, issuer and
  audience and checks claims. Every protected request also looks up an active
  session and an existing user with the matching account session version.
  Session and account checks read from the MongoDB primary. Session writes,
  password changes and account deletions request majority acknowledgement.
  Expiration is enforced in code even if TTL cleanup has not run.

## Rotation, cookies, and logout

- `POST /api/auth/refresh` restores authentication and rotates the refresh token.
  One MongoDB update matches the current digest, active session and rotation
  limit, installs a new digest, and records the old one. The absolute expiration
  stays fixed. After 4,096 rotations, the browser must sign in again to refresh.
- Within 30 seconds, a request using an already rotated token gets `409` and
  receives neither credentials nor a cookie update. Only a session whose
  account version still matches can receive `409`. Later reuse of a recognized
  old token revokes the whole session. An unknown token yields `401`. Refresh
  failures leave the cookie untouched to avoid discarding a concurrent winner.
- Production uses the host-only `__Secure-dental_refresh` cookie with
  `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api/auth` and an expiration
  tied to the session. Outside production, only loopback origins are allowed.
  Local HTTP uses `dental_refresh`. Local HTTPS uses the secure cookie.
- Registration, login, refresh, logout, password changes and account deletion
  require the exact configured `Origin` and `X-Session-Request: 1`. Password
  changes and account deletion also require bearer authentication. Session
  responses and bearer-protected API responses use `Cache-Control: no-store`.
  No credentialed cross-origin CORS policy is enabled.
- Logout revokes sessions identified by the cookie or a valid bearer. If the
  credentials point to two sessions, both are revoked and unrelated sessions
  remain active. The response clears the cookie with the original scope. If
  persistence fails, the endpoint returns `503` so the UI can permit retry.
- A password change writes the new password hash and a new session version in
  the same conditional user update. This invalidates all existing sessions,
  including the caller. The user signs in again. Account deletion invalidates
  all sessions via the required user lookup. Version mismatches and deleted
  users cannot authorize either access JWTs or refresh. Their old session
  documents are cleaned up by TTL. These account operations clear the cookie
  only if it identifies the bearer session, to preserve a different tab's
  session cookie. Requests whose authorization checks
  started before invalidation may finish. Password reset remains disabled.

## Browser behavior

At startup the app attempts refresh before mounting its routes. A missing or
invalid session opens the app as a guest. A temporary verification failure
shows a retry action. Protected pages check the restored user and role.

Concurrent requests in one tab share a refresh, and each eligible bearer request
can retry once. Tabs use Web Locks where available to serialize operations
that change the browser cookie. BroadcastChannel signals account changes
without sending IDs or credentials. Other tabs clear their authentication
state and can restore the current browser session on reload. Without those
browser APIs, the server compare-and-swap and bounded `409` retries still
  apply. If competing tab operations cannot be serialized, the order in which
  the browser receives cookie updates determines the cookie it keeps. Server
  revocation still applies. An interrupted rotation that loses its successful
  cookie response can require sign-in again.

## Configuration and deployment

| Variable | Local/default behavior | Production requirements |
| --- | --- | --- |
| `JWT_SECRET` | Required, at least 32 bytes | Use a randomly generated secret from secure configuration, shared across API instances |
| `SESSION_ORIGIN` | Falls back to `CLIENT_URL`, then localhost and 127.0.0.1 on port 3000 | Configure the exact canonical HTTPS origin via one of the two variables |
| `SESSION_ACCESS_SECONDS` | 600, accepted range 60–900 | Also capped by absolute session expiry |
| `SESSION_REFRESH_SECONDS` | 604800, accepted range 900–2592000 | Set before issuing sessions. Rotation does not extend existing sessions |
| `NODE_ENV` | `development` for local loopback use | `production` for secure cookies and static frontend serving |
| `MONGO_URI`, `SERVER_URL`, `PORT` | See `.env.example` | Use the deployment's own database and public URL configuration |

Use HTTPS, keep frontend and API on the same origin, and confirm the session
indexes exist if Mongoose automatic index creation is disabled. Existing user
documents need no backfill. Missing session versions are interpreted as `0`.
JWTs issued before this change lack a session ID and require a new sign-in.
If account creation succeeds but session creation fails, the account can be
used by signing in again after service recovery.

## MongoDB performance review

The bearer check reads the session by its indexed `_id` and the user by its
indexed `_id`. It projects the session version, so it avoids transferring the
historical hashes on each authenticated request. Refresh uses the unique
`refreshHash` index and replay and logout can use the multikey index on
`used.hash`. The latter grows with rotation history. The 4,096-rotation limit
keeps every used digest for replay detection and bounds per-session growth.
A synthetic document at that limit serialized to 429,225 bytes, about 419 KiB
of BSON, excluding index storage. Revoked and invalidated documents remain until
the absolute expiration and TTL cleanup.

For TASK 02-F, measure median, p95 and p99 latency under synthetic authenticated
traffic, including the two primary lookups and refresh or logout write
acknowledgement. Inspect query plans and keys or documents examined for
bearer, refresh, replay and logout. Track session and index sizes, rotation
counts, database connection pool wait times, TTL deletion lag, and the number
of expired or revoked documents during sustained traffic. Include parallel
refresh and a replica failover in a disposable MongoDB environment.

## Verification limits and follow-up

Tests use actual Express routes and Mongoose query or model test doubles. One
test checks the conditional password write generated by Mongoose before the
driver call. Browser cookie handling and cross-tab coordination, MongoDB
indexes, and database concurrency still need end-to-end verification against
an isolated nonproduction database. Server-side session checks depend on
database availability and add reads to protected requests. Session protections
do not replace XSS prevention.

The project still has in-memory rate limiting, no professional dentist
verification, basic image-content checks, publicly served uploads, no verified
email delivery, disabled password reset, and orphan risks when removing a
practice. The frontend build still reports a bundle-size warning.
