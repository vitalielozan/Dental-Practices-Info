# API authorization matrix

This matrix includes the original authorization changes and the current API. "Public" means no JWT.
All protected routes use the authenticated user loaded from the database, not a
role or user ID supplied in the request body. Invalid ObjectIds return 400.
Missing or invalid authentication returns 401; role denial returns 403.
Practice, appointment, and comment ownership checks return 404 for both missing
and unowned resources. The account routes preserve their existing 403 response
for an ID that identifies a different account.

| Endpoint | Before | After: identity and ownership | Accepted fields | Returned fields |
| --- | --- | --- | --- | --- |
| `GET /api/praxen` | Public; raw practice documents | Public active practices | Optional numeric `_limit` (1–100) | Public practice fields only |
| `GET /api/praxen/search` | Client filtering | Public active practices | Name, city, zip, service, sort, page, limit | Public fields and page metadata |
| `GET /api/praxen/:id` | Public; raw document, inconsistent status | Public active practice | Valid practice ID | Public practice fields only |
| `GET /api/praxen/user/:id` and `GET /api/praxen/owned/:id` | Any JWT could list another dentist's practices | Active dentist session with matched owner | Valid owner or practice ID | Allowlisted owned practice fields and archive timestamp |
| `POST /api/praxen` | Any JWT; nested fields copied from body | Dentist JWT; owner set from authenticated ID | Title, type, location, services, workingHours, and allowlisted nested practice fields | Public practice fields |
| `PATCH /api/praxen/:id` | Any JWT; unrestricted update | Practice owner and active state in update filter | Allowlisted editable fields | Public practice fields |
| `DELETE /api/praxen/:id` | Physical removal | Practice owner and active state in archive filter | Valid practice ID | Archive timestamp |
| `POST /api/appointments` | Permissive dates and physical cancellation | Active patient session and active practice with a current dentist | Practice ID or unique legacy exact title, future date and time | Pending appointment, ownership summaries and available transitions |
| `GET /api/appointments/me` | Patient filter | Active patient session, own records | None | Own timeline and limited practice summary |
| `GET /api/appointments/dentist` | Filtered by stored dentist ID | Current practice owner, including archives | None | Timeline and limited patient and practice summaries |
| `PATCH /api/appointments/:id/status` | No endpoint | Own patient or current practice owner, subject to permitted transition | `fromStatus`, `status` | Updated appointment and timestamps |
| `DELETE /api/appointments/:id` | Physical removal | Own patient or current practice owner, eligible cancellation | Valid appointment ID | Cancelled appointment |
| `PUT`, `DELETE /api/favorites/:praxisId` | Toggle via POST | Active patient session, own favorite | Valid practice ID, empty body | 204 |
| `GET /api/favorites/me` | Own filter, raw documents | Active patient session, own favorites | None | Favorite ID, practice ID and safe practice or null |
| `GET /api/comments/:praxisId` | Public raw comments | Public active practice | Valid practice ID | Safe text, rating, author ID/name, practice ID and creation time |
| `POST /api/comments` | Rating coercion possible | Active patient or dentist session, active practice, caller is author | Text, integer rating 1–5, practice ID | Public comment fields |
| `PATCH /api/comments/:commentId` | Author checked after lookup | Author and active practice, owner-scoped update | Text and/or integer rating 1–5 | Public comment fields |
| `DELETE /api/comments/:commentId` | Any JWT; author checked after lookup | Patient or dentist JWT; delete filter scoped by author | Valid comment ID | Confirmation only |
| `POST /api/auth/register` | Public; untyped role and email accepted | Public; role limited to patient/dentist | Name, email, password and optional role. Legacy `profileImageUrl` accepts null only | Allowlisted own user and access token |
| `POST /api/auth/login` | Public; untyped email could reach a database query | Public; string email/password required | Email and password | Existing allowlisted own-user shape and token |
| `GET /api/auth/get-user` | JWT; own allowlisted user | JWT; unchanged | None | Own allowlisted user |
| `PUT /api/auth/edit-user` | JWT; own account check | Active session, matching origin and own account | Optional matching user ID, old/new password | Allowlisted own user, with prior sessions invalidated |
| `PUT /api/auth/update-image` | JWT; own account check | Active session, own account and exact current managed reference | Optional matching user ID and current image reference | Allowlisted own user |
| `DELETE /api/auth/:id` | JWT and own account check | Active session, matching origin and own account. Dentist must archive active practices first | Own user ID | Confirmation or active-practices conflict |
| `POST /api/auth/upload-image` | JWT; upload rate limit | Active session, feature flag and codec readiness | One JPEG, PNG or WebP file | Managed reference and allowlisted own user |
| `GET /api/auth/profile-image/:id` | Legacy files were public | Active session and owner with the exact current reference | UUID v4 | Private `image/jpeg` |
| `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` | Public; reset delivery disabled | Public, rate-limited and disabled by default | JSON email and locale, or token and new password | Generic acceptance, confirmation or safe error |

See [appointment lifecycle](APPOINTMENT_LIFECYCLE.md) for role, status and time
rules and [data integrity](DATA_INTEGRITY.md) for archive, references and
diagnostics. The real MongoDB suite exercises these checks with synthetic data.

## Remaining limitations

- Rate limiting is in memory. Dentist accounts lack professional verification.
- Verify browser behavior across multiple tabs before production activation.
- Production activation of password reset requires approved live email delivery.
- Cross-process archive coordination requires a shared database protocol.
- Vite still warns about a bundle larger than 500 kB.
