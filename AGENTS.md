# Repository Guidelines

## Project Structure & Module Organization

`frontend/` contains the React/Vite app: pages and routes in `src/pages/` and `src/routes/`, UI in `src/components/`, API calls in `src/services/`, and Redux state in `src/state/`. Images live in `src/assets/images/`; English/German translations live in `public/i18n/`. `backend/src/` contains Express routes, controllers, Mongoose models, middleware, and database configuration. `backend/test/` holds isolated Node tests; `backend/uploads/` holds uploads.

## Build, Test, and Development Commands

Run these from the repository root:

- `npm run dev --prefix backend` starts the API with Node watch mode (default port 5000).
- `npm run dev --prefix frontend` starts Vite (port 3000) and proxies `/api` to the backend.
- `npm run lint --prefix frontend` runs ESLint.
- `npm run test --prefix backend` runs isolated API security tests without MongoDB.
- `npm run build --prefix frontend` creates `frontend/dist/`.
- `npm run build` installs both locked package trees and builds the frontend.
- `npm run browser:install --prefix frontend` installs Chromium Headless Shell for browser tests.
- `npm run validate` runs the local quality gates against loopback MongoDB.
- `npm start` starts the backend, which serves `frontend/dist/` when `NODE_ENV=production`.

In PowerShell environments that block `npm.ps1`, use `npm.cmd` in place of `npm`.

## Coding Style & Naming Conventions

Use ES modules, two-space indentation, single quotes, and semicolons. Name React components in PascalCase (`PraxisCard.jsx`) and helpers in camelCase (`apiAppointments.js`). Keep API paths in `frontend/src/services/apiPaths.js` and authorization checks on the server. Reuse Tailwind/daisyUI patterns; add new UI copy to both translation directories. ESLint is configured in `frontend/eslint.config.js`; no formatter is configured.

## Testing Guidelines

Backend regressions use Node's built-in runner and `*.test.js` files in `backend/test/`. Real database tests and Playwright share the guarded loopback MongoDB allocator. Browser tests use the compiled frontend, real Express routes, synthetic fixtures and a controlled mail adapter. See [testing strategy](docs/TESTING_STRATEGY.md).

## Commit & Pull Request Guidelines

Recent commits use short descriptive messages, with no consistent prefix convention. Use an imperative subject that names the change, such as `Fix appointment owner lookup`. In pull requests, describe the behavior changed, link the relevant issue when one exists, list validation commands and results, and attach before/after screenshots for UI changes.

## Security & Configuration

Keep `backend/.env` and credentials out of Git. Use `MONGO_URI` or its legacy alias `MONGODB_URI` with an explicit database name, and set `JWT_SECRET` and `SESSION_ORIGIN`. The latter accepts `CLIENT_URL` as a fallback. `PORT` is optional. Do not include passwords, reset tokens, or private patient data in logs, screenshots, API response examples, or pull requests. Check resource ownership and allowed fields in backend controllers, not only in React route guards.

## Git Workflow Policy

- The only development branch is `main`.
- All future tasks must operate directly on `main`.
- Do not create feature branches.
- Do not create development branches.
- Do not create task-specific branches.
- Create local Git checkpoints after approved and validated tasks.
- Commit only explicitly reviewed files.
- Push only after owner approval.
- Never commit secrets, environment files, credentials, or patient data.
- Never rewrite Git history or use force push.
- Never deploy automatically.
- Report Git status at the beginning and end of every task.
