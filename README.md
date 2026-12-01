# ZahnarztPraxen

ZahnarztPraxen is a React and Express application for browsing dental practices,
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

Use the backend and frontend lockfiles for reproducible installs. The root
package delegates to both subprojects and has no dependencies of its own.
Its lockfile is needed only if a workflow invokes `npm ci` at the root.

## Validation and security configuration

- Regression tests and frontend checks use `npm.cmd run test --prefix backend`,
  `npm.cmd run lint --prefix frontend`, and `npm.cmd run build --prefix frontend`.
- The [isolated MongoDB integration procedure](backend/INTEGRATION_TESTING.md)
  documents database selection, the explicit test configuration and cleanup.
- The [authorization matrix](backend/AUTHORIZATION.md) and [session policy](backend/SESSION_SECURITY.md)
  describe the protected API and browser session behavior.
- See [profile media](backend/MEDIA_SECURITY.md) and [password reset](backend/PASSWORD_RESET.md)
  for local testing, activation and production prerequisites.
- The [security completion report](docs/SECURITY_COMPLETION_REPORT.md) records
  validation results and pending production work.

## Practice and appointment workflows

- Patients send requests for a desired time in Europe/Berlin. Dentists manage
  confirmation, decline, cancellation and completion in their dashboard.
  See the [appointment lifecycle](backend/APPOINTMENT_LIFECYCLE.md).
- Public practice search supports name, city, postal code, services and
  paginated results. Dentists can archive their practices while retaining
  existing references. See [data integrity](backend/DATA_INTEGRITY.md) for
  API contracts and the read-only diagnostics command.
- The planned product name is DentaFinder and the planned public domain is
  `dentafinder.com`. The [password reset setup](backend/PASSWORD_RESET.md)
  includes the owner-controlled Resend checklist. Live delivery stays disabled.
- See the [functional improvements report](docs/FUNCTIONAL_IMPROVEMENTS_REPORT.md)
  for compatibility decisions and local verification results.
