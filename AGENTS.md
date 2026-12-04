# Repository Guidelines

## Project Structure & Module Organization

DentaFinder is a bilingual dental-practice directory built with React, Vite, Express, and MongoDB. Frontend pages, routes, components, Redux state, and API services live in `frontend/src/`. Bundled images live in `frontend/src/assets/`, while static assets and German and English translations live in `frontend/public/`. The backend entry point is `backend/src/server.js`. Express routes, controllers, middleware, services, and Mongoose models are grouped by layer under `backend/src/`.

## Build, Test, and Development Commands

Run these commands from the repository root with Node.js 26.13.1, the version pinned in CI. In PowerShell, use `npm.cmd` if script execution blocks `npm`.

- `npm ci --prefix backend` and `npm ci --prefix frontend` install locked dependencies.
- `npm run dev --prefix backend` and `npm run dev --prefix frontend` start the API and Vite in separate terminals. Open `http://localhost:3000`. Vite proxies `/api` to port 5000.
- `npm run lint --prefix frontend` runs ESLint. `npm run build --prefix frontend` compiles the SPA into `frontend/dist/`.
- `npm run browser:install --prefix frontend` installs Chromium Headless Shell. With local MongoDB running, `npm run validate` runs the CI checks, including tests, build verification, and dependency audits.

## Coding Style & Naming Conventions

Use JavaScript ES modules, two-space indentation, and the surrounding file’s punctuation style. Use PascalCase for React components and Mongoose models, camelCase for helpers, and `use` prefixes for hooks. Use the frontend `@/` alias for imports from `frontend/src/` and update both language catalogs when changing translated copy.

## Testing Guidelines

Node’s test runner covers `backend/test/*.test.js` via `npm test --prefix backend` and `backend/test/integration/*.integration.js` via `npm run test:integration --prefix backend`. Playwright runs `frontend/e2e/*.spec.mjs` via `npm run test:e2e --prefix frontend`, including axe-core accessibility checks. For standalone integration and browser runs, set `NODE_ENV=test` and `MONGO_INTEGRATION_URI=mongodb://127.0.0.1:27017/`. CI has no numeric coverage threshold.

## Commit & Pull Request Guidelines

Favor concise, imperative subjects with prefixes used in recent history, such as `feat:`, `fix:`, `test:`, `security:`, and `chore:`. Summarize the change and verification in the PR, link related issues when available, and include screenshots for visible UI changes.

## Local Configuration

Set `MONGO_URI_LOCAL=mongodb://127.0.0.1:27017/dental_local` and a fresh `JWT_SECRET` of at least 32 bytes in the ignored `backend/.env`. Use fictional accounts and records for development and tests.
