# DentaFinder

DentaFinder is a bilingual educational portfolio project built around a fictional dental practice directory. It demonstrates full-stack development, application security, database administration and automated delivery checks. Public visitors can browse synthetic practice profiles and reviews. Appointment requests are simulated in an isolated local environment using fictional accounts and data.

The existing Render service is at `https://dental-practices-info.onrender.com`. The candidate documented here awaits deployment approval. The planned canonical domain is `dentafinder.com`. [Final QA report](docs/FINAL_QA_REPORT.md)

## What the application demonstrates

| Public portfolio demo | Local learning environment |
| --- | --- |
| Browse active synthetic practices, filter by name, location or service, and read fictional reviews. | Register fictional patient and dentist accounts, explore role-specific dashboards, and manage favorites and reviews. |
| Open German or English informational pages and keyboard-accessible navigation. | Create and manage simulated appointment requests, review scheduling constraints in Europe/Berlin, and archive practices while preserving references. |
| View practice details through an API restricted to allowlisted `GET` and `HEAD` routes. | Exercise session rotation, account settings, password reset with a test mail adapter, and private image processing in the regression suites. |

## Technology and architecture

React, React Router and Redux Toolkit handle routing and application state. Vite builds the client with Tailwind CSS and daisyUI. i18next supplies German and English copy. Node.js and Express serve the API and, in production, the compiled SPA. MongoDB stores application data through Mongoose. Sharp normalizes private profile images, and the optional Resend adapter implements transactional email. ESLint, Node’s test runner, Playwright and axe-core cover code and browser quality.

```mermaid
flowchart LR
    Browser[React SPA]
    Vite[Vite development server]
    Express[Express API and production SPA]
    Local[(MongoDB on loopback)]
    Atlas[(Dedicated synthetic Atlas database)]
    Browser -->|Local development| Vite
    Vite -->|API proxy| Express
    Browser -->|Public HTTPS on Render| Express
    Express -->|Learning workflows| Local
    Express -->|Public demo reads| Atlas
```

A single production origin serves the SPA and `/api`. Express handles direct SPA routes, page metadata, static assets and the demo API allowlist before requests reach feature routers. Database configuration selects loopback MongoDB during development and an explicitly named database during production startup. The production database name must match `PUBLIC_DEMO_DB_NAME`. Database content review and a database-scoped read-only runtime credential are release prerequisites. Integration tests allocate and clean up their own guarded loopback databases. [Architecture and learning outcomes](docs/PORTFOLIO_ARCHITECTURE.md)

## Authentication and application security

Local sign-in issues a short-lived access JWT held in memory and a rotating HttpOnly, SameSite=Strict refresh cookie. The cookie uses Secure on HTTPS. MongoDB stores hashed refresh tokens and session history for replay detection and revocation. Browser tabs coordinate refresh and sign-out, and cookie-backed routes check the request origin and a CSRF marker. Express applies role and ownership checks, field allowlists and filtered response serializers. Password reset uses single-use expiring tokens. Private profile images require owner access and are decoded and re-encoded with Sharp. [Authorization matrix](docs/AUTHORIZATION.md) · [Session lifecycle](docs/SESSION_SECURITY.md) · [Password reset](docs/PASSWORD_RESET.md) · [Private media](docs/MEDIA_SECURITY.md) · [Appointment lifecycle](docs/APPOINTMENT_LIFECYCLE.md) · [Data integrity](docs/DATA_INTEGRITY.md)

Production startup activates the API allowlist before body parsing and application routes. Registration, login, reset, uploads, private reads and all API mutations return `403`. The README, homepage, About page and footer describe the educational scope. [Deployment settings](docs/DEPLOYMENT_CHECKLIST.md)

## Run locally

Use Node.js **26.13.1** and npm **11.20.0** to reproduce the verified Windows setup. Start MongoDB on `127.0.0.1:27017`. From the repository root, install both locked dependency trees and copy the tracked environment template.

```powershell
npm.cmd ci --prefix backend
npm.cmd ci --prefix frontend
Copy-Item backend/.env.example backend/.env
```

Set a fresh random `JWT_SECRET` of at least 32 bytes in `backend/.env`. Example values for a local setup are below. Keep the environment file out of Git.

```dotenv
NODE_ENV=development
PORT=5000
MONGO_URI_LOCAL=mongodb://127.0.0.1:27017/dental_local
JWT_SECRET=<fresh random secret of at least 32 bytes>
SESSION_ORIGIN=http://localhost:3000
CLIENT_URL=http://localhost:3000
PASSWORD_RESET_ENABLED=false
PROFILE_IMAGE_UPLOAD_ENABLED=false
```

Run the API and Vite in separate terminals. Open `http://localhost:3000`. Vite proxies `/api` to `127.0.0.1:5000`. Create fictional accounts and practice records locally to exercise the application.

```powershell
npm.cmd run dev --prefix backend
npm.cmd run dev --prefix frontend
```

Use `npm` in shells that can run npm directly. The root lockfile supports root `npm ci`. Render and CI install from the individual backend and frontend lockfiles.

## Automated testing and CI

Install Chromium Headless Shell, then run the full validation with local MongoDB available. Set the two test variables if running the integration, E2E or accessibility commands individually.

```powershell
npm.cmd run browser:install --prefix frontend
npm.cmd run validate

$env:NODE_ENV = 'test'
$env:MONGO_INTEGRATION_URI = 'mongodb://127.0.0.1:27017/'
npm.cmd run test --prefix backend
npm.cmd run test:integration --prefix backend
npm.cmd run lint --prefix frontend
npm.cmd run build --prefix frontend
npm.cmd run check:production-bundle --prefix backend
npm.cmd run test:e2e --prefix frontend
npm.cmd run test:a11y --prefix frontend
```

The aggregate command also checks syntax and audits both full and production dependency trees. Browser coverage includes accessibility scans, keyboard flows and production response behavior. The accessibility command reruns a subset of the Chromium suite. [Testing strategy](docs/TESTING_STRATEGY.md) · [Browser tests](docs/BROWSER_TESTING.md) · [Accessibility report](docs/ACCESSIBILITY_REPORT.md)

GitHub Actions defines an Ubuntu job for pushes to `main` and manual dispatch, with pinned actions, a loopback MongoDB service and the same validation command. [Workflow configuration](.github/workflows/ci.yml) · [CI guide](docs/CI_WORKFLOW.md) · [Observed results](docs/FINAL_QA_REPORT.md)

## Deployment and limits

Render runs `npm run build` and `npm run start` from the repository root. The build performs locked backend and frontend installs and compiles the SPA. The server serves it and listens on Render’s `$PORT`. The Free service can cold-start after inactivity and its filesystem is ephemeral. Keep profile uploads and password reset disabled for the public demo. [Deployment checklist](docs/DEPLOYMENT_CHECKLIST.md) · [Render Free limitations](https://render.com/docs/free)

The app supports an explicit HTTPS origin for a future Cloudflare-managed domain. The Resend adapter is implemented and covered by controlled tests. DNS/TLS, live email delivery, an approved synthetic Atlas dataset and the actual production runtime each require separate confirmation. Public legal pages remain drafts pending owner review. The writable learning environment uses process-local rate limits and appointment lifecycle locks. The project is intended for educational use with fictional data. [Public release blockers](docs/PRODUCTION_BLOCKERS.md)
