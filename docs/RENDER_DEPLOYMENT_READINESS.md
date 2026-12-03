# Render deployment readiness

**Compatibility PARTIAL. Deployment NO-GO.** The owner reports an existing service at `https://dental-practices-info.onrender.com`. This checkpoint changes only local code and documentation. The planned `dentafinder.com` origin and current production settings remain unverified.

## Build and runtime

Use the repository root, `npm run build` and `npm start`. The build installs the two locked dependency trees with `npm ci --prefix` and compiles Vite. Express serves `frontend/dist` and binds `0.0.0.0:$PORT` in production. `SKIP_INSTALL_DEPS=true` avoids a separate automatic install when the build command handles installation. The deployment build does not depend on the root lockfile. A different workflow running root `npm ci` would need it. [Render environments](https://render.com/docs/environment-variables) · [Render Web Services](https://render.com/docs/web-services)

The checkpoint was verified locally using Windows x64, Node 26.13.1 and npm 11.20.0. Review a supported patched LTS runtime and verify the exact Linux version on CI before rollout. Backend Sharp is locked with platform-specific optional dependencies. Any future upload-enabled environment needs an actual Linux decode and encode check on the selected runtime. [Render Node version](https://render.com/docs/node-version) · [Node release lifecycle](https://nodejs.org/en/about/previous-releases) · [Sharp installation](https://sharp.pixelplumbing.com/install/)

## Configuration for a future approved showcase

| Setting | Purpose |
| --- | --- |
| `NODE_ENV=production`, `PORT` | Read-only public demo and Render-provided listener port |
| `NODE_VERSION` | Owner-reviewed Linux runtime pin |
| `MONGODB_URI_ATLAS`, `MONGO_DB_NAME_ATLAS` | Dedicated synthetic dataset selected by URI path or explicit database. Generic aliases `MONGO_URI` and `MONGODB_URI` remain supported. Set matching values when multiple settings name the same database. |
| `PUBLIC_DEMO_DB_NAME` | Startup requires an exact match to the selected showcase database. Inspect its contents before approving a release. |
| `JWT_SECRET`, `SESSION_ORIGIN` | Existing security configuration, minimum 32 bytes and exact HTTPS origin. `CLIENT_URL` is the documented origin fallback. |
| `APP_PUBLIC_URL` | Trusted HTTPS origin for canonical, social, robots and sitemap metadata. Keep it aligned with the session origin. |
| `PROFILE_IMAGE_UPLOAD_ENABLED`, `PASSWORD_RESET_ENABLED` | Keep disabled on the public service. The production API also blocks these operations. |
| `VITE_LEGAL_OPERATOR_NAME`, `VITE_LEGAL_OPERATOR_ADDRESS`, `VITE_LEGAL_CONTACT_EMAIL` | Public build inputs for verified operator details. Optional public build inputs include `VITE_LEGAL_REPRESENTATIVE`, `VITE_LEGAL_REGISTRATION` and `VITE_LEGAL_VAT_ID` if applicable. These fields do not approve draft legal pages. |
| `EMAIL_PROVIDER`, `RESEND_API_KEY`, `EMAIL_FROM`, `PASSWORD_RESET_MINUTES` | Reserved for a separately approved account-enabled environment. The portfolio showcase leaves live delivery inactive. |

Render terminates TLS. Express emits HSTS for an HTTPS-configured production origin, restrictive CSP on the SPA and no-store for API and private paths. Check the actual HTTPS response and edge headers before release. Express retains the default proxy trust setting. Any future writable service must review the real proxy chain before changing how it derives client IPs. The account-enabled session policy uses a host-scoped Secure, HttpOnly, SameSite=Strict cookie under `/api/auth` when configured with HTTPS.

## Synthetic database and storage

Use a distinct Atlas database and a read-only runtime credential scoped to that database. Production startup disables automatic Mongoose collection and index creation. Provision only approved synthetic practices and reviews through a separately authorized administrative process. Review the active/created-at, title-collation, postal code and ownership indexes for practices and the practice lookup index for reviews. If a separate writable environment is ever approved, verify unique email, session hash, used hash, expiry TTL, reset digest, favorite pair and appointment request-key indexes and the existing status/ownership queries. Review replica failover, backups, restore procedures and existing legacy data separately. Tests use isolated loopback MongoDB. [Atlas connectivity](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/)

The public demo needs no private disk. Future private profile media would require durable storage mounted only at the resolved `backend/media-private` runtime directory and coordinated backups of files and database references. Verify restart recovery, retention and orphan cleanup. Render disks have deployment and instance constraints. In-memory rate limiting and appointment lifecycle coordination are process-local in writable environments. Neither is an enterprise infrastructure requirement for this read-only portfolio. [Render disks](https://render.com/docs/disks)

## Release and rollback prerequisites

Confirm the exact commit, Linux CI, account-scoped settings, synthetic database, operator information and published notices. Review automatic deploy settings before any push. Prepare a rollback to the last approved commit and compatible environment settings. An application rollback is separate from DNS, database or media recovery. Verify health, canonical metadata, headers, decoded assets, static cache behavior and the rejection of public writes when release is authorized. [Render deployments](https://render.com/docs/deploys) · [Render rollbacks](https://render.com/docs/rollbacks)

Verify ownership, DNS and TLS before switching to `dentafinder.com`. Move the public and session origins together. A future Cloudflare proxy should respect origin cache directives and bypass HTML containing private state, APIs, auth, media and filtered search URLs. Keep shared caching limited to deliberately public assets and the static sitemap/robots policies. Resend sending domain authentication and live delivery remain future work for a separately approved use. [Render custom domains](https://render.com/docs/custom-domains) · [Cloudflare origin cache control](https://developers.cloudflare.com/cache/concepts/cache-control/) · [Resend domain verification](https://resend.com/docs/dashboard/domains/introduction)
