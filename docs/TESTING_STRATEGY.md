# Testing strategy

The default test runner is Node's built-in runner. Playwright drives Chromium
against the compiled React app, Express and a real isolated MongoDB. Install
backend and frontend from their respective lockfiles and use Node 26.13.1 and
npm 11.20.0 for parity with this local run.

| Test group | From the repository root | Dependencies exercised |
| --- | --- | --- |
| Unit | `npm run test:unit --prefix backend` | Configuration, scheduling and query rules |
| HTTP and session regression | `npm run test:http --prefix backend` | Express and controller contracts, mocked persistence, session unit checks |
| Media and filesystem regression | `npm run test:media --prefix backend` | Real isolated files, mocked persistence and codec cases |
| Native Sharp | `npm run test:native --prefix backend` | Real native image processing, synthetic buffers, isolated files and mocked persistence on route tests |
| Password reset | `npm run test:reset --prefix backend` | Unit and HTTP checks with controlled email and mocked persistence |
| All backend regressions | `npm run test --prefix backend` | All five groups above, counted once |
| MongoDB integration | `npm run test:integration --prefix backend` | Real Express, Mongoose, loopback MongoDB, storage and controlled email |
| Browser | `npm run test:e2e --prefix frontend` | Chromium, production UI bundle, real Express/MongoDB/Sharp, temporary storage and controlled email |
| Accessibility | `npm run test:a11y --prefix frontend` | Browser suite subset. Axe WCAG A/AA tags, route focus, keyboard and text reflow |
| Performance | `npm run measure:performance --prefix frontend` | Chromium laboratory harness, isolated MongoDB and public and authenticated synthetic scenarios |

Use `npm.cmd` in Windows PowerShell when required. For the integration
command, set `NODE_ENV=test` and `MONGO_INTEGRATION_URI=mongodb://127.0.0.1:27017/`
in a dedicated shell. The browser command and unified gate set test mode and
provide that loopback URI when none was supplied. An explicitly supplied unsafe
URI fails before connection. See [integration isolation](INTEGRATION_TESTING.md).

## Unified command

```powershell
npm.cmd ci --prefix backend
npm.cmd ci --prefix frontend
npm.cmd run browser:install --prefix frontend
npm.cmd run validate
```

MongoDB must be running on the literal loopback endpoint. Install the browser
system libraries on supported Linux distributions with
`npm run browser:install --prefix frontend -- --with-deps`. The validation script
uses the Node process and npm CLI already running, checks installed dependency
trees, then runs backend syntax, frontend lint, backend regression, MongoDB
integration, build, production static serving, browser tests, and full and production-only audits for both
packages. All gates report their exit status through the final validation result.
The script does not install dependencies. Failed MongoDB or Chromium startup
makes the corresponding gate fail and gives the complete command a non-zero
exit code.

Focused, native, accessibility and email runs repeat subsets already counted in the regression
total. The browser and integration suites count separately because they execute
different tests. This project has no live email test or production database test.

Browser tests serve the compiled SPA from Express under production-style headers.
An additional loopback listener uses the production read-only policy and shares
the same isolated fixture database. Tests cover raw HTML head metadata, origin
trust, XML and JSON serialization, indexation directives, compression variants,
the public write guard and absence of tracking storage on first visit. The
performance sample command requires the compiled build and uses the same primary
loopback port, so run it separately from the browser suite.
