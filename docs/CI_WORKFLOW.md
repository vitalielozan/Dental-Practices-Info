# Continuous integration

The [quality workflow](../.github/workflows/ci.yml) runs for pushes to `main`
or a manual dispatch. Concurrent runs for the same ref cancel the superseded
run. The job has a 20-minute limit, read-only repository contents permission
and checkout credential persistence disabled.

It uses Ubuntu 24.04 and Node 26.13.1. npm download caches are keyed from
`backend/package-lock.json` and `frontend/package-lock.json`. Both installs
use `npm ci --prefix`. The root lockfile supports an independent root `npm ci`
for the dependency-free launcher.

The official MongoDB `mongo:9.0.8-resolute` image matches the locally
tested server version and pins the verified Linux amd64 manifest digest. The service uses
a local health ping and publishes its port on runner loopback. The job runs
on the host, so the existing literal URI guard remains active. All API and
browser writes are limited to per-run databases verified by ownership markers.
[Official MongoDB image tags](https://github.com/docker-library/docs/blob/master/mongo/README.md)

The workflow installs Chromium Headless Shell and its OS libraries, then runs
`npm run validate`. The full regression command includes the native Sharp
tests on the runner. The same gates check syntax, lint, MongoDB integration,
frontend build, Express production bundle serving, browser E2E and full and
production-only npm audits.

Official actions are pinned to full release commit SHAs. [Checkout v7.0.1](https://github.com/actions/checkout/releases/tag/v7.0.1),
[Setup Node v7.1.0](https://github.com/actions/setup-node/releases/tag/v7.1.0),
and [Upload Artifact v7.0.2](https://github.com/actions/upload-artifact/releases/tag/v7.0.2).

The job uses synthetic test accounts, a generated JWT secret for browser
setup, and the controlled email adapter. It requires no deployment secrets,
external MongoDB credentials or Resend credentials. Failure diagnostics contain
synthetic data and are retained for seven days. The job performs validation only.

The workflow passed local static validation with actionlint 1.7.12 at the previous
checkpoint. The [final QA report](FINAL_QA_REPORT.md) records the observed hosted
status and the [deployment checklist](DEPLOYMENT_CHECKLIST.md) provides the manual
verification steps for the exact release commit.
