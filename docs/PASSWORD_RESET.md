# Password reset

Reset is disabled by default. Incomplete configuration closes both endpoints
with HTTP 503. With valid configuration, `POST /api/auth/forgot-password`
returns the same HTTP 202 JSON for any valid address before awaiting account
lookup or delivery. The optional `locale` is `en` or `de`. The handler allows
five requests per IP per 15 minutes and at most eight outstanding delivery
jobs per process. Submission allows ten attempts per IP per 15 minutes.
Overloaded or interrupted processes may lose a delivery job. Users can request
another link. Production needs distributed abuse controls and a decision about
durable delivery.

The token is 32 cryptographically random bytes encoded as lowercase hex. The
database stores a versioned SHA-256 digest and an expiration time. Legacy
unversioned digests and query-string links do not work under this contract.
The link uses the explicitly configured `APP_PUBLIC_URL` plus `/reset-password`
and a URL fragment. The fragment stays out of the initial HTTP request. The
page removes it from the current history entry and holds it only in component
memory until submission. The pages use same-origin assets and a no-referrer
policy. Reload a fresh emailed link if a page refresh clears its in-memory state.

The latest persisted token replaces the previous token. An older message can
arrive later and will return the same invalid-link response as an expired or
consumed link. A failed provider call conditionally removes only its own
version of the token. If delivery timed out after acceptance, the link may
arrive invalid. A database outage during that cleanup can leave the token
usable until expiry or replacement. The API omits provider errors and secrets
from responses and logs.

`POST /api/auth/reset-password` accepts JSON with `resetToken` and `newPassword`.
Registration, password change and reset require at least eight characters and
at most 72 UTF-8 bytes for bcrypt. A single conditional MongoDB write checks
digest and expiry, installs the bcrypt hash, removes the reset fields and
rotates the account's opaque session version. Old access and refresh tokens
fail the account-version check. Concurrent submissions have one winner. The
response carries no credentials and the user signs in again.

## Activation

Set `EMAIL_PROVIDER=resend`, `EMAIL_FROM` to a verified sender email address
or `Display Name <address>`,
`RESEND_API_KEY` in server secrets, and `APP_PUBLIC_URL` to the canonical app
origin. Production requires HTTPS. Local HTTP is allowed for loopback only.
`PASSWORD_RESET_MINUTES` defaults to 15 and accepts 5 through 30. The adapter
posts HTML and plain text to Resend using native fetch, a five-second timeout
and no redirect or retry. Disable Resend click/open tracking for the sender
domain and verify delivery with the owner before setting
`PASSWORD_RESET_ENABLED=true`. No live delivery was verified in this task.

`node --test backend/test/passwordReset.test.js` runs the controlled adapter
and a stubbed provider transport. The MongoDB integration command uses the
same controlled adapter with real writes. `EMAIL_PROVIDER=test` is recognized
only under `NODE_ENV=test` and requires an adapter injected by the test. The
production entry point supplies no test adapter.

## Owner checklist for the planned DentaFinder sender

1. Keep `PASSWORD_RESET_ENABLED=false`. The planned sender is
   `DentaFinder <noreply@mail.dentafinder.com>`. No sender domain or live
   message has been verified in this repository task.
2. Verify the sending domain in the owner's Resend workspace. Review required
   DNS records and configure them separately with owner approval. Disable open
   and click tracking for reset messages.
3. Configure `RESEND_API_KEY` as a server secret, `EMAIL_PROVIDER=resend` and
   the verified `EMAIL_FROM`. Set `APP_PUBLIC_URL` to the canonical app origin.
   For local Vite, `http://localhost:3000` matches the repository default.
   To use `http://localhost:5173`, start Vite with
   `npm.cmd run dev --prefix frontend -- --port 5173` and align the backend
   `SESSION_ORIGIN` and `CLIENT_URL` to that origin. Production requires HTTPS.
4. Approve one controlled delivery to an intended test recipient and verify
   the link, expiration and invalidation on the intended environment. Enable
   production password reset only after that approval and verification.

See [Resend sending documentation](https://resend.com/docs/api-reference/emails/send-email).
