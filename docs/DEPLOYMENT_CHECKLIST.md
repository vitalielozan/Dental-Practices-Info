# DentaFinder deployment checklist

**TASK 12 is awaiting owner approval. Production deployment is NO-GO.** This is the manual checklist for a future public portfolio showcase.

The owner confirmed that the existing `dental-practices-info` Render service is on the Free plan in Oregon. It tracks `main`, uses `npm run build` and `npm run start`, and has Auto-Deploy disabled. The live commit is `92505ba62187252f25ead356b46cafc44d40db43`. The owner’s earlier push did not change that deployment.

## Render environment

The application inputs below come from the server, database, session, password reset, public site, upload and legal-operator configuration. Take secret values from the owner’s private credential store.

| Setting | Future public demo value and behavior |
| --- | --- |
| `NODE_ENV` | `production`. The normal server entry point activates read-only demo mode and binds to `0.0.0.0`. There is no separate demo mode switch. |
| `PORT` | Use Render’s supplied port, with a documented default of `10000`. The app fallback is `5000`. |
| `JWT_SECRET` | Fresh random secret of at least 32 bytes. Required by startup even in public demo mode. |
| `SESSION_ORIGIN` | Exact active HTTPS origin, for example `https://dental-practices-info.onrender.com`. `CLIENT_URL` is the fallback when `SESSION_ORIGIN` is absent. Leave `CLIENT_URL` unset on Render when `SESSION_ORIGIN` is supplied. |
| `APP_PUBLIC_URL` | Same exact HTTPS origin. It has precedence for canonical metadata, sitemap, robots and HSTS detection. The code falls back to `SESSION_ORIGIN` then `CLIENT_URL` if this is unset. Align both explicit origins. |
| `SESSION_ACCESS_SECONDS` | Unset for the default `600`. Valid range `60`–`900`. |
| `SESSION_REFRESH_SECONDS` | Unset for the default `604800`. Valid range `900`–`2592000`. |
| `MONGODB_URI_ATLAS` | Secret from a database-scoped read-only user. Format `mongodb+srv://<read-only-user>:<encoded-password>@<atlas-host>/dentafinder_demo`. Preserve Atlas-required connection options. |
| `MONGO_DB_NAME_ATLAS` | Use `dentafinder_demo` if the dedicated URI has no database in its path. If both specify a name they must agree. `appName` labels a client and does not select a database. |
| `PUBLIC_DEMO_DB_NAME` | Exact effective database name, for example `dentafinder_demo`. Missing values and mismatches stop startup before connecting. |
| `MONGO_URI_LOCAL` | Development only. For example `mongodb://127.0.0.1:27017/dental_local`. Leave unset on Render. |
| `MONGO_URI`, `MONGODB_URI`, `MONGO_DB_NAME` | Legacy fallbacks. Keep unused aliases unset on Render. Both URI aliases must agree when populated. The generic database name may be used for a pathless URI and must agree with a name in the selected URI. |
| `PROFILE_IMAGE_UPLOAD_ENABLED` | `false`. The demo API blocks upload, reference update and private image retrieval. |
| `PASSWORD_RESET_ENABLED` | `false`. The demo API blocks both reset routes. |
| `EMAIL_PROVIDER`, `RESEND_API_KEY`, `EMAIL_FROM`, `PASSWORD_RESET_MINUTES` | Leave unset for the public demo. See the separate testing prerequisites below. |
| `VITE_LEGAL_OPERATOR_NAME`, `VITE_LEGAL_OPERATOR_ADDRESS`, `VITE_LEGAL_CONTACT_EMAIL` | Build-time public fields only. Supply verified details in coordination with the owner and resolve the draft notices before release. |
| `VITE_LEGAL_REPRESENTATIVE`, `VITE_LEGAL_REGISTRATION`, `VITE_LEGAL_VAT_ID` | Optional public build inputs when applicable after review. |

`NODE_VERSION` and `SKIP_INSTALL_DEPS` are Render platform settings. Pin `NODE_VERSION` to the exact approved Linux-validated runtime. The workflow currently specifies `26.13.1`. `SKIP_INSTALL_DEPS=true` is optional because the root build already installs both locked trees. Keep platform-specific optional dependencies enabled for Vite and Sharp. Sharp uses prebuilt binaries selected by OS, architecture and libc. The backend lockfile includes Linux x64 and Linux x64 libvips packages. Verify installation on Linux and exercise native decoding and encoding through CI. [Render Node version](https://render.com/docs/node-version) · [Render environment settings](https://render.com/docs/environment-variables) · [Sharp installation](https://sharp.pixelplumbing.com/install/)

In the locked packages, Vite accepts Node `^20.19.0 || >=22.12.0`, Mongoose and the MongoDB driver require `>=20.19.0`, and Sharp requires `>=20.9.0`. Use the tested Node version for parity. `SERVER_URL` appears in the local example but the runtime has no consumer for it.

## Atlas data approval

1. In a separate owner-approved operation, create a dedicated demo database such as `dentafinder_demo`. Prepare a new reviewed fixture set of fictional practices and reviews. Leave `dental_db` and other databases outside the release. Use fresh fixtures, with no production exports or real accounts as inputs.
2. In Atlas Data Explorer or via a separately authenticated read-only inspection, select the exact demo database. Compare its collection names and counts with the approved fixture manifest. Review all records for fixture provenance, particularly practice titles, descriptions, addresses, contact fields and hours, and review text and displayed reviewer names. Any retained reviewer documents must be fictional and limited to the data needed by the fixture. The demo needs no appointment, session, reset, favorite or private-media records.
3. As the administrator, confirm the indexes for the active practice catalog and review lookups before handing it to the application. The runtime skips collection and index creation. In Atlas Database Access, confirm the service credential has read privileges limited to the exact demo database. Review Atlas network access for the approved Render service and confirm TLS. Record approvals and counts privately without copying credential values or document contents into tickets or logs. [Atlas connection setup](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/) · [Data integrity](DATA_INTEGRITY.md)

## Email and media defaults

A future email test in a separately approved account-enabled environment requires `PASSWORD_RESET_ENABLED=true`, `EMAIL_PROVIDER=resend`, a valid sending `RESEND_API_KEY`, an `EMAIL_FROM` address using the verified sending domain, and `APP_PUBLIC_URL` set to the trusted origin. `PASSWORD_RESET_MINUTES` defaults to `15` and accepts `5`–`30`. Add Resend’s domain verification records before testing and use an owner-controlled inbox. The integration suite uses `EMAIL_PROVIDER=test` and a controlled adapter. Keep live reset and Resend keys out of the public showcase. [Password reset procedures](PASSWORD_RESET.md) · [Resend domain verification](https://resend.com/docs/dashboard/domains/introduction)

Render Free uses ephemeral filesystem storage and cannot attach a persistent disk. Files written at runtime can disappear on a restart, redeploy or spin-down. Private uploads therefore stay off. User profile images are outside Express static serving, and the production allowlist denies their read endpoints. [Render Free limitations](https://render.com/docs/free) · [Media security](MEDIA_SECURITY.md)

## TASK 12 manual gates

1. Obtain the owner’s explicit approval to synchronize the local checkpoint. Record its full SHA with `git rev-parse HEAD`, confirm a clean `main` with `git status --short --branch` and verify Auto-Deploy remains off. Run `git push origin main` after permission. Confirm the remote SHA with `git ls-remote origin refs/heads/main`. In GitHub, open **Code** at that SHA and follow the README’s links to the six relocated documents and the three portfolio reports. [GitHub repository](https://github.com/vitalielozan/Dental-Practices-Info)
2. Open **Actions → Quality gates**, filter to `main` and select the `push` run whose full head SHA equals the candidate. Open job `validate` on Ubuntu. Record the run URL, job outcome and the first failing step if applicable. Confirm the MongoDB service starts, both locked installs and Chromium setup complete, and the validation step passes. If a matching run is absent, obtain owner approval before any manual dispatch. [Quality gates](https://github.com/vitalielozan/Dental-Practices-Info/actions/workflows/ci.yml)
3. Complete the synthetic Atlas inspection and approve the dedicated read-only credential. Resolve verified operator identity, contact channels and draft legal notices. Check keyboard navigation, zoom, a screen reader and a physical mobile device, and confirm the accessibility feedback channel. [Public release blockers](PRODUCTION_BLOCKERS.md)
4. Review the Render Dashboard **Settings**, **Environment** and **Events** against the table. Confirm repository root, pinned Linux runtime, package install and start commands, origin, database, disabled media and reset, and an approved rollback target with compatible environment settings. The existing live commit is a historical reference. Review its demo safety before selecting it as a rollback target. Do not copy secret values into the checklist. [Render web services](https://render.com/docs/web-services) · [Render rollback](https://render.com/docs/rollbacks)
5. Obtain separate production deployment approval. In **Environment**, enter the approved values and use **Save only**. In **Deploys → Manual Deploy → Deploy a specific commit**, paste the approved SHA and select **Deploy Commit**. Verify the SHA and Linux runtime in the build and deploy logs. On HTTPS, verify the homepage, About, footer, catalog, search, a known synthetic detail and review, direct SPA paths, robots and sitemap, and hashed assets. Check CSP on HTML, HSTS, canonical URLs, API `no-store`, `403 DEMO_READ_ONLY` for accounts, appointments and private media, and `404` for obsolete `/uploads` paths. Check rejection with an empty synthetic request and stop or follow the approved rollback plan if a release gate fails. [Render environment save options](https://render.com/docs/configure-environment-variables#in-the-render-dashboard) · [Deploy a specific commit](https://render.com/docs/deploys#deploying-a-specific-commit)
6. If the owner separately approves the canonical domain, confirm `dentafinder.com` ownership, add it to Render, configure Cloudflare DNS per Render’s instructions, and wait for domain verification and valid TLS. Use DNS-only records for initial certificate verification. Keep API and private paths out of shared cache and move `SESSION_ORIGIN` and `APP_PUBLIC_URL` together after HTTPS verification. Repeat the smoke checks on the canonical origin. [Render custom domains](https://render.com/docs/custom-domains) · [Cloudflare DNS on Render](https://render.com/docs/configure-cloudflare-dns) · [Cloudflare cache control](https://developers.cloudflare.com/cache/concepts/cache-control/)
