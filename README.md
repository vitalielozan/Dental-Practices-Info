# DentaFinder

DentaFinder is a React and Express application for browsing dental practices,
managing appointments and favorites, and writing reviews. The backend uses
MongoDB through Mongoose. Express can serve the compiled frontend in production.

## Local development

1. Use a Node.js release supported by both package manifests. The security
   integration suite was verified on Node.js 26.13.1 and npm 11.20.0.
2. From the repository root, install the locked package trees.

   ```powershell
   npm.cmd ci --prefix backend
   npm.cmd ci --prefix frontend
   ```

3. Copy `backend/.env.example` to `backend/.env` and set a random JWT secret of
   at least 32 bytes. For local MongoDB, the example URI selects `dental_local`
   on `127.0.0.1:27017`. Password reset and profile uploads default to disabled.
4. Start the API and frontend in separate terminals.

   ```powershell
   npm.cmd run dev --prefix backend
   npm.cmd run dev --prefix frontend
   ```

   Vite serves `http://localhost:3000` and proxies `/api` to port 5000.

The backend selects `MONGO_URI_LOCAL` for development and `MONGODB_URI_ATLAS`
when `NODE_ENV=production`. Put the database name in the URI path or set
`MONGO_DB_NAME_ATLAS` for a pathless Atlas URI. The Atlas `appName` option labels
the application and does not select a database. Existing installations can
continue using `MONGO_URI` or `MONGODB_URI` as fallbacks. Integration and browser
tests still use their own loopback allocator and `MONGO_INTEGRATION_URI`.
Development accepts only loopback MongoDB endpoints, including with a fallback.
If both generic aliases are set, they must agree in every environment.

Use the backend and frontend lockfiles for reproducible installs. The root
package delegates to both subprojects and has no dependencies of its own.
`npm run build` uses both subproject lockfiles. The root lockfile is needed only
if a workflow invokes `npm ci` at the root.

## Validation and security configuration

Start local MongoDB on `127.0.0.1:27017`, then install the test browser and run
all quality gates from the repository root.

```powershell
npm.cmd run browser:install --prefix frontend
npm.cmd run validate
```

- The [testing strategy](docs/TESTING_STRATEGY.md), [browser guide](docs/BROWSER_TESTING.md),
  and [CI workflow](docs/CI_WORKFLOW.md) document focused checks and prerequisites.
- The [engineering quality report](docs/ENGINEERING_QUALITY_REPORT.md) records
  actual test results and architecture risks.
- The [isolated MongoDB integration procedure](docs/INTEGRATION_TESTING.md)
  documents database selection, the explicit test configuration and cleanup.
- The [authorization matrix](backend/AUTHORIZATION.md) and [session policy](backend/SESSION_SECURITY.md)
  describe the protected API and browser session behavior.
- See [profile media](backend/MEDIA_SECURITY.md) and [password reset](backend/PASSWORD_RESET.md)
  for local testing, activation and production prerequisites.
- The [security completion report](docs/SECURITY_COMPLETION_REPORT.md) records
  validation results and pending production work.
- The [Render readiness guide](docs/RENDER_DEPLOYMENT_READINESS.md) documents
  future production configuration separately from local development and tests.

## Practice and appointment workflows

- Patients send requests for a desired time in Europe/Berlin. Dentists manage
  confirmation, decline, cancellation and completion in their dashboard.
  See the [appointment lifecycle](backend/APPOINTMENT_LIFECYCLE.md).
- Public practice search supports name, city, postal code, services and
  paginated results. Dentists can archive their practices while retaining
  existing references. See [data integrity](backend/DATA_INTEGRITY.md) for
  API contracts and the read-only diagnostics command.
- The designated public domain is `dentafinder.com`. The
  [password reset setup](backend/PASSWORD_RESET.md)
  includes the owner-controlled Resend checklist. Live delivery stays disabled.
- See the [functional improvements report](docs/FUNCTIONAL_IMPROVEMENTS_REPORT.md)
  for compatibility decisions and local verification results.

## Brand and interface

- [Brand guidelines](docs/BRAND_GUIDELINES.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Image asset manifest](docs/IMAGE_ASSET_MANIFEST.md)
- [Visual transformation report](docs/VISUAL_TRANSFORMATION_REPORT.md)
- [Dashboard architecture](docs/DASHBOARD_ARCHITECTURE.md)
- [Dashboard transformation report](docs/DASHBOARD_TRANSFORMATION_REPORT.md)
