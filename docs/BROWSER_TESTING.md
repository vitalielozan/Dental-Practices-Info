# Browser testing

Playwright Test 1.65.1 is an exact frontend development dependency. Install
Chromium Headless Shell with the CLI from that lockfile.

```powershell
npm.cmd ci --prefix backend
npm.cmd ci --prefix frontend
npm.cmd run browser:install --prefix frontend
npm.cmd run build --prefix frontend
npm.cmd run test:e2e --prefix frontend
```

Use a supported Windows or Linux host and current supported Node 22, 24 or 26
as specified by [Playwright](https://playwright.dev/docs/intro#system-requirements).
The local run used Node 26.13.1, npm 11.20.0 and Windows x64. On Ubuntu add
`-- --with-deps` to the browser install command for runtime libraries. The shell
and Playwright's supporting tools live under frontend `node_modules`. A new
`npm ci` removes the prior installation. No system-installed Chrome profile is
used. Add a spec or grep filter after `--` to run a focused check.

## Isolation

Start a local mongod on `127.0.0.1:27017` and keep frontend port 4177 available.
Global setup starts Express in the runner process on `127.0.0.1:4177` with
the compiled bundle and production-style headers. A second loopback listener
uses the public read-only policy. Browser requests are restricted to their
test origin. The normal application entry point and real `.env` are bypassed.
The shared allocator verifies exact database ownership before initializing
models and indexes. Routes use that same connection for the entire run. The
test server uses a fresh JWT secret and generated images, accounts and practices.
Controlled password-reset links are written into the run's temporary directory
for the synthetic recipient only. There is no HTTP capture endpoint.
Dashboard coverage also uses independent, synthetic sessions created through
the app session service for seeded appointment and review scenarios. Fixture
cookies and access tokens are stored in the verified temporary directory and
exercise the ordinary refresh and secured API routes.

Teardown closes the listeners, checks the monitored MongoDB write targets, drops
only the marker-owned database and removes the verified temporary directory.
The test runner executes serially, with zero default retries and fresh browser
contexts. Run simultaneous validation jobs in separate runner environments
because the frontend test port is fixed.

## Coverage and limits

- Registration, login, invalid credentials, protected navigation, reload,
  logout, revoked-session rejection, storage inspection and refresh-cookie
  attributes on HTTP. Production HTTPS cookie policy has separate backend
  regression coverage.
- Two pages in one Chromium context exercise Web Locks, shared cookies,
  BroadcastChannel propagation, a real concurrent refresh conflict and
  automatic retry. An intercepted request is forwarded to the real API with
  the controlled stale cookie to make the conflict deterministic.
- Patient search and pagination, favorites, request and cancellation history.
  Dentist practice navigation, confirmation, decline, cancellation and ownership.
- Synthetic image upload, private retrieval, replacement and rejection of
  unsupported or corrupt inputs. Failed replacement preserves the previous image.
- Generic reset requests, controlled email, URL fragment cleanup, memory-only
  reset form, one-time consumption, session invalidation and password change.
- Navigation and language, accessible authentication fields, and real appointment
  requests at 1440 × 900, 768 × 1024 and 390 × 844. Authentication pages include
  the shared brand and language control.
- Patient overview counts, appointment status filtering and history, favorite
  ratings and unavailable entries, account language, password change, deletion
  and session invalidation.
- Dentist sidebar and practice switching, owned reviews, creation, editing,
  archival with intact history, and rejected access to another dentist's practice.
- Real appointment completion and an HTTP 409 caused by a concurrent write to
  the same appointment. The browser refreshes and shows the winning state.
- Both dashboards across six viewport sizes, with keyboard-operated mobile
  navigation, visible focus, language switching and horizontal overflow checks.
- Axe on representative English and German routes with real isolated fixtures,
  reduced motion and a narrow dark route. Keyboard tests exercise focus after
  route transitions and text reflow at twice the default root font size.
- Raw HTML metadata and cache contracts. The public showcase rejects mutations
  and does not render real-data entry forms.

The suite covers one engine on Windows and is configured for Linux CI.
Firefox, WebKit, assistive-technology audits and production-hosted browser
behavior require separate validation.

## Reports and failures

The console shows test outcomes. Open `frontend/playwright-report/index.html`
for the HTML report. Failed cases retain screenshots, trace ZIPs and error
context under `frontend/test-results/`. These outputs are ignored by Git.
Traces can contain request bodies and test-only session or reset data. Keep
them within the authorized test/reporting environment. CI collects the same
synthetic evidence on failure only and expires it after seven days.
