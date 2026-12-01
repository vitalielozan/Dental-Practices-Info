# Render deployment readiness

**Compatibility: PARTIAL. Deployment: NO-GO.** Repository entry points fit
a single Render Web Service serving the React bundle and Express APIs, with
MongoDB Atlas as the external database. The owner identified the existing
origin as `https://dental-practices-info.onrender.com` and the Atlas cluster
as `zahnarztpraxen.mnujucx.mongodb.net`. The service settings, runtime,
database name, plan, index state and disk configuration were not inspected
in production. All validation used the local workspace.

## Runtime and commands

Use the repository root as the Render root directory so Express can resolve
`frontend/dist` relative to `backend/src/app.js`. For an approved deployment,
set the build command to `npm run build` and the start command to
`npm start`. The former installs backend production dependencies and all
frontend build dependencies with the subproject lockfiles, then builds
`frontend/dist`. The latter runs `node src/server.js` through the backend
package script. Set Render's `SKIP_INSTALL_DEPS=true` when using this explicit
build command to avoid a separate automatic dependency install at the root.
The root lockfile has no dependency entries. A service build invoking
`npm ci` at the root still needs that lockfile. The delegated build was verified
locally with `NODE_ENV=production` in a temporary directory without the root
lockfile. [Render default environment variables](https://render.com/docs/environment-variables)

Pin a tested Active or Maintenance LTS Node line using `NODE_VERSION`.
Node 26.13.1 is the test pin for this checkpoint. The locked Vite (8.3.5),
Mongoose (9.11.4) and Sharp (0.35.6) engine requirements permit it and the
current Node 24 LTS line. Confirm the exact patched Linux version in a
staging build before a runtime change, since existing services can have
older Render defaults. Sharp uses Linux-specific optional binaries and libvips
entries from the backend lockfile. Install them on Linux with optional
dependencies enabled. Check a real decode/encode during staging before enabling
uploads. [Render Node version settings](https://render.com/docs/node-version) ·
[Node release lifecycle](https://nodejs.org/en/about/previous-releases) ·
[Sharp installation](https://sharp.pixelplumbing.com/install/)

With `NODE_ENV=production`, the server binds `0.0.0.0` on Render's `PORT`.
Express serves `frontend/dist` and handles client-side routes, including direct
navigation to a practice, dashboard or password reset. The browser calls
relative `/api` paths. Render handles public TLS and forwards internal HTTP.
The configured HTTPS session origin determines Secure-cookie behavior, so the
backend does not need forwarded protocol headers to secure its cookies.
Do not blindly enable Express `trust proxy`. Review the actual proxy chain
before configuring IP-based controls. The current rate limiter groups requests
by the address Express sees and may group visitors by proxy address on Render.
[Render Web Services](https://render.com/docs/web-services)

## Environment variables

| Variable | Production use |
| --- | --- |
| `NODE_ENV` | `production`, for the production bundle and origin policy |
| `NODE_VERSION` | Reviewed, patched LTS runtime for build and start |
| `PORT` | Render supplies the port |
| `MONGO_URI` or `MONGODB_URI` | Atlas `mongodb+srv://` URI in Render's secret settings, with the exact existing application database in its path or in `MONGO_DB_NAME` |
| `MONGO_DB_NAME` | Explicit application database when URI path is empty. If both specify a name, they must agree |
| `JWT_SECRET` | Secret of at least 32 bytes. Keep unchanged across a compatible rollout unless deliberately invalidating sessions |
| `SESSION_ORIGIN` | One canonical HTTPS browser origin. Set to `https://dental-practices-info.onrender.com` while that is canonical |
| `CLIENT_URL` | Fallback when `SESSION_ORIGIN` is absent, also used for development CORS |
| `SESSION_ACCESS_SECONDS`, `SESSION_REFRESH_SECONDS` | Optional lifetimes with validated bounds |
| `PROFILE_IMAGE_UPLOAD_ENABLED` | Keep `false` until Linux Sharp and persistent private storage are verified |
| `PASSWORD_RESET_ENABLED` | Keep `false` until separately approved live delivery is verified |
| `EMAIL_PROVIDER`, `RESEND_API_KEY`, `EMAIL_FROM`, `APP_PUBLIC_URL`, `PASSWORD_RESET_MINUTES` | Needed for the future Resend activation as described in the password-reset guide. Use the canonical HTTPS origin for `APP_PUBLIC_URL` and keep the API key server-side |

Either MongoDB URI variable works. When both are populated, their trimmed
strings must match. Avoid forwarding development values into Render. The
backend previously overrode some URIs with `dental_db`. Confirm the actual
database containing the existing records before changing any setting.
The default production refresh cookie is host-scoped, `HttpOnly`, `Secure`,
`SameSite=Strict`, and scoped to `/api/auth`. Startup requires a valid HTTPS
origin. Pages served from a second hostname cannot use the canonical host's
refresh cookie. `SERVER_URL` in the old example is not part of this deployment
contract.

## Atlas and data precautions

Keep local development on `mongodb://127.0.0.1:27017/dental_local`. The CI
and Playwright guards accept only the literal dedicated loopback URI. Before a
separately approved production change, establish the exact current database,
confirm Atlas TLS/SRV access from Render's agreed network, and use an Atlas
database user scoped to that database. Check supported server features and
verify that the deployment has a recoverable snapshot. [Atlas cluster connectivity](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/)

On an approved staging copy, inspect indexes and resolve pre-existing
duplicates or invalid legacy data with a separate migration plan. Mongoose
can create declared indexes on connection. Verify unique user email,
hashed current refresh token and hashed reset token indexes, lookup by
previous refresh hash, session TTL, favorite user/practice uniqueness,
appointment request-key uniqueness and date indexes, and practice search and
ownership indexes. Treat unexpected index creation errors as a release
blocker. Review older appointment statuses and practice references, and
verify that legacy public upload URLs are replaced or mapped through a
separately approved media plan. Updating code alone does not migrate stored
data. Legacy sessions can require signing in again.

## Private media

The runtime storage path is `backend/media-private`, relative to the project,
with no production storage path environment override. With Render's standard
native runtime checkout path, the corresponding mount is
`/opt/render/project/src/backend/media-private`. Derive the exact absolute
path from the service root before an approved disk change. Mount a writable
persistent disk over only that directory. Back up files and the MongoDB
references together, and test that private retrieval still works after a
restart. Old ephemeral files require recovery or a reviewed reference fix.
Disk access is single-instance and runtime-only, with an interruption at
deploy. Keep uploads disabled on services without durable storage. The
`/uploads` route remains closed. [Render persistent disks](https://render.com/docs/disks)

## Owner-controlled release and rollback

1. Review the intended commit, current live deploy, build/start commands,
   Node version and Render automatic-deploy setting. Confirm CI on Linux
   and validate Sharp, same-origin cookies and SPA deep links in approved
   staging using synthetic data.
2. Record the canonical origin and names of required settings in the release
   notes. Verify Atlas database identity, access policy, indexes and recovery
   snapshot, and plan media retention and disk backup. Leave uploads and
   password reset disabled until their prerequisites are verified.
3. After separate approval, select the reviewed commit in Render. Monitor build,
   startup and health checks through the live state. Confirm direct SPA
   navigation, expected redirects and basic authenticated flows in the
   approved smoke plan. The SPA root only establishes that the HTTP server and
   bundle respond. It is not a continuous Atlas readiness check.
   [Render deployments](https://render.com/docs/deploys) · [Health checks](https://render.com/docs/health-checks)
4. If rollback is needed, select the recorded prior successful deploy in
   Render's deploy history and verify its compatibility with current Atlas
   documents and media. Review environment configuration and auto-deploy
   after rollback. Disk contents, DNS and Atlas mutations do not roll back
   with the service. Restore data only under a separately approved data
   recovery plan. [Render rollback behavior](https://render.com/docs/rollbacks)

## Future canonical domain

After owner approval and domain ownership verification, add `dentafinder.com`
in Render. Apply the DNS records Render provides for the apex and any `www`
alias. Confirm DNS and Render TLS issuance before moving the canonical origin.
Arrange verified routing from any former public hostname, and switch
`SESSION_ORIGIN`, `CLIENT_URL` if used, and `APP_PUBLIC_URL` together during the
approved cutover. Expect a new sign-in on the new host. Verify the Resend
sending subdomain independently, including its DNS ownership and authentication.
[Render custom domains](https://render.com/docs/custom-domains)
