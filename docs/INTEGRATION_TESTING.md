# MongoDB configuration and integration tests

## Application database selection

`backend/src/server.js` loads `backend/.env` relative to the backend entry point.
Process-level environment variables take precedence. Use `MONGO_URI` or the
legacy alias `MONGODB_URI`. When both are populated, their trimmed values must
match exactly. The URI may use `mongodb://` or `mongodb+srv://` with an explicit
database in its path. `MONGO_DB_NAME` can provide the name when the path is
empty. If supplied together, both database names must agree. Startup requires an explicit
application database in every environment. It rejects system database names and
reserved `dental_test_` names. The database-selection policy no longer embeds
`dental_db` as an override.

For local development, `MONGO_URI=mongodb://127.0.0.1:27017/dental_local`
selects `dental_local`. Owners migrating older URI settings should explicitly
name their intended development or production database and check authentication
options such as `authSource` before starting the API. Production also requires
the intended canonical HTTPS origin, secrets, database provisioning and index
availability. Application models use the default Mongoose connection in the
API process. For future Atlas production settings and precautions, see
[Render deployment readiness](RENDER_DEPLOYMENT_READINESS.md). Automated tests
only accept the exact local endpoint below.

## Dedicated real-MongoDB command

Use a separate PowerShell terminal. The suite connects to the local MongoDB
Windows service. It accepts the literal endpoint below without credentials,
database paths, additional hosts or URI options.

```powershell
$env:NODE_ENV = 'test'
$env:MONGO_INTEGRATION_URI = 'mongodb://127.0.0.1:27017/'
npm.cmd run test:integration --prefix backend
```

The test process ignores the application's `.env`, `MONGO_URI` and
`MONGODB_URI`. The harness
requires a fresh Mongoose process, generates a unique `dental_test_` name and
connects directly to `127.0.0.1:27017` with automatic collection and index
creation disabled. It checks the connected host, port, topology and exact
database name. It refuses to overwrite a name with existing collections.
It creates an ownership collection with a run-specific validator and a matching
random marker. Only then does it import the application models and initialize
collections and indexes explicitly on the verified connection.

Cleanup rechecks the full connection identity and ownership marker. It drops
only the allocated database, verifies that its collections are gone and removes
the validated temporary media directory. The harness records the database name
of each monitored write, index or drop command without printing command bodies.
The suite asserts that all such commands target its allocated database.
`dental_db`, `dental_local`, `admin`, `config` and `local` are outside the
integration URI policy. If a process terminates before cleanup, do not delete
databases using only a name prefix. Use the run's recorded name and verify its
ownership before any manual cleanup.

## Coverage and topology

The suite uses real HTTP routes, Mongoose, MongoDB, Sharp and isolated files.
It covers registration, sessions and concurrent refresh, authorization across
resources, media write conflicts, password reset and index metadata. A separate
fault-injection test performs a real media database update and then simulates
loss of the application acknowledgement. The mail adapter captures synthetic
messages in memory and performs no external delivery.

TASK 03 adds concurrent appointment transitions and duplicate prevention,
archive and request ordering, archived history and owner visibility, idempotent
concurrent favorites, validated reviews and paginated practice search. It also
runs reconciliation on deliberately inconsistent synthetic data and monitors
the driver's commands to verify that the diagnostic issues reads only.

MongoDB 9.0.8 was verified as a standalone `mongod`. It accepted the exercised
single-document atomic writes and `w: 'majority'` operations. On a standalone
this supplies no replication evidence. These workflows use no multi-document
transactions. Replica-set transactions, replication and failover are outside
this local run. The TTL test checks API rejection first, then observes physical
deletion for up to 65 seconds. Timing depends on the background monitor.

The suite reports local samples, index plans, BSON size and index allocation.
See the [completion report](SECURITY_COMPLETION_REPORT.md) for the exact
observations. The measurements describe a small loopback run on one workstation.

Playwright reuses the same allocator and model initialization under a separate
run name. Its servers bind loopback only. See [browser setup](BROWSER_TESTING.md)
for how the compiled UI, Express, temporary media and test email are connected.

## Other checks

```powershell
npm.cmd run test --prefix backend
node --test backend/test/nativeMedia.test.js
node --test backend/test/passwordReset.test.js
npm.cmd run lint --prefix frontend
npm.cmd run build --prefix frontend
npm.cmd audit --prefix backend
npm.cmd audit --omit=dev --prefix backend
npm.cmd audit --prefix frontend
npm.cmd audit --omit=dev --prefix frontend
```
