# DentaFinder portfolio architecture

DentaFinder uses a fictional dental directory to demonstrate how to build, test and operate a bilingual full-stack application. The public showcase serves synthetic catalog data. Local development retains the interactive workflows for learning and exercises them with fictional records.

## Request flow

```mermaid
flowchart TD
    Public[Public browser]
    Local[Local browser]
    Vite[Vite development server]
    Render[Render HTTPS edge]
    Express[Express]
    Demo[Production API allowlist]
    Learning[Local API routes and session checks]
    Atlas[(Dedicated synthetic Atlas database)]
    Mongo[(Local MongoDB)]
    Media[Private profile storage]
    Email[Password reset adapter]

    Public --> Render --> Express
    Local --> Vite -->|API proxy| Express
    Express -->|Public API| Demo -->|Scoped reads| Atlas
    Express -->|Local API| Learning --> Mongo
    Learning -->|Optional local media| Media
    Learning -->|Controlled email in tests| Email
```

Express serves the compiled React SPA and injects metadata for direct page visits. Hashed asset names support immutable caching, and Vite precompresses the supported files. API and private paths use `no-store`. The HTML response adds a same-origin content security policy. The server marks the demo HTML so React can remove account and appointment controls from the interface. The API independently enforces the same boundary. [SEO and response behavior](SEO_ARCHITECTURE.md) · [Performance findings](PERFORMANCE_REPORT.md)

## Public API and data boundary

The production server selects demo mode from `NODE_ENV=production`. Express checks the method and path before body parsing and the feature routers. The allowlist covers `GET` and `HEAD` for `/api/praxen`, `/api/praxen/search`, `/api/praxen/:id` and `/api/comments/:praxisId`, with ObjectId-shaped identifiers for the two detail routes. The API answers other requests with `403 DEMO_READ_ONLY`, including appointment access, authentication, private media reads and all writes. Legacy `/uploads` is denied independently. Practice and review serializers expose a defined set of public fields. Practice contact fields, review text and the displayed reviewer name still come from stored records. The database name check verifies the target name, so synthetic origins for these values must be confirmed before release. [Deployment checklist](DEPLOYMENT_CHECKLIST.md)

In development, the API accepts only loopback MongoDB endpoints and requires an explicit database name. A production connection uses the configured URI and requires `PUBLIC_DEMO_DB_NAME` to match the effective database. Production disables Mongoose automatic collection creation and indexing. A read-only Atlas credential scoped to the confirmed demo database adds a database-level write boundary. Integration and browser suites allocate independent `dental_test_*` databases on loopback and verify their ownership marker before dropping them. [Data integrity](DATA_INTEGRITY.md) · [MongoDB integration tests](INTEGRATION_TESTING.md)

## Local learning workflows

A patient account can save practices, leave reviews and request a fictional appointment. A dentist account can manage an owned practice and progress permitted appointments through the lifecycle. The server validates fields, relations, roles, resource ownership and allowed status transitions. Scheduling uses Europe/Berlin rules. Archiving hides practices from public reads while retaining existing references. [Authorization](AUTHORIZATION.md) · [Appointment states](APPOINTMENT_LIFECYCLE.md) · [Dashboard architecture](DASHBOARD_ARCHITECTURE.md)

Sign-in uses bcrypt password hashes, short-lived JWT access tokens in memory, and opaque refresh tokens in HttpOnly cookies. Origin and CSRF-marker checks protect cookie-backed session requests. MongoDB stores hashes for rotation, replay detection, revocation and expiry. Browser tabs coordinate session updates. Password reset uses short-lived, single-use digests. The email adapter is injected during tests so messages stay in a controlled fixture. The Resend HTTPS adapter remains available for a separately approved account-enabled environment. [Session security](SESSION_SECURITY.md) · [Password reset](PASSWORD_RESET.md)

The private-media path uses bounded multipart input, codec validation and Sharp decoding and re-encoding. The owner check associates the requested media ID with the authenticated account, and the filesystem path stays outside publicly served directories. Local test suites cover the native codec and temporary file storage. Public uploads remain disabled. [Media security](MEDIA_SECURITY.md)

## What the project demonstrates

- React routing, localized UI and role-specific workflows backed by one API.
- Server-side authorization, safe response serialization, session rotation and lifecycle enforcement.
- Environment-specific MongoDB connections, scoped credentials, indexes and reproducible test cleanup.
- Focused API tests, isolated database integration, Chromium automation, accessibility scans and a pinned Linux CI workflow.
- A single-origin deployment that keeps the public footprint small. Cloudflare DNS and Resend delivery remain owner-controlled integration steps. [QA evidence](FINAL_QA_REPORT.md) · [Deployment checklist](DEPLOYMENT_CHECKLIST.md)

The writable application is designed for local education. Its rate limiter and lifecycle locks are process-local. Render Free has cold starts and ephemeral storage. Public legal copy remains a draft pending owner review. [Public release blockers](PRODUCTION_BLOCKERS.md)
