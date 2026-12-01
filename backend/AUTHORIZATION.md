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
| `GET /api/praxen` | Public; raw practice documents | Public | Optional numeric `_limit` (1–100) | Public practice fields only; no owner or nested IDs |
| `GET /api/praxen/:id` | Public; raw document, inconsistent status | Public; validated ID | Valid practice ID | Public practice fields only |
| `GET /api/praxen/user/:id` | Any JWT could list another dentist's practices | Dentist JWT; path ID must match authenticated ID | Valid owner ID | Public practice fields for own practices |
| `POST /api/praxen` | Any JWT; nested fields copied from body | Dentist JWT; owner set from authenticated ID | Title, type, location, services, workingHours, and allowlisted nested practice fields | Public practice fields |
| `PATCH /api/praxen/:id` | Any JWT; owner check followed by unrestricted `Object.assign` | Dentist JWT; practice owner checked in the update filter | Same editable fields as create, partial updates allowed | Public practice fields |
| `DELETE /api/praxen/:id` | Any JWT; owner check after lookup | Dentist JWT; practice owner checked in the delete filter | Valid practice ID | Confirmation only |
| `POST /api/appointments` | Any JWT; dentist incorrectly read from `praxis.user` | Patient JWT; patient from JWT, dentist from `praxis.praxis.user` | Practice ID or legacy exact title, date, optional notes | Appointment ID, patient ID, practice ID, date, status, notes |
| `GET /api/appointments/me` | Any JWT; patient filter | Patient JWT; own patient filter | None | Own appointments with public practice fields |
| `GET /api/appointments/dentist` | Dentist JWT; filtered by possibly incorrect stored dentist ID | Dentist JWT; practices currently owned by dentist determine appointment filter | None | Appointments with public practice and allowlisted patient name |
| `DELETE /api/appointments/:id` | Any JWT; patient or stored dentist ID | Patient owner or current owner of appointment practice | Valid appointment ID | Confirmation only |
| `POST /api/favorites` | Any JWT; no referenced ID validation | Patient JWT; owner from JWT, referenced practice must exist | Practice ID | Favorite ID, own user ID, practice ID |
| `GET /api/favorites/me` | Any JWT; own filter, raw documents | Patient JWT; own filter | None | Favorite ID, own user ID, public practice fields |
| `GET /api/comments/:praxisId` | Public; raw comment documents | Public; validated practice ID | Valid practice ID | Comment ID, text, rating, author ID/name, practice ID, creation time |
| `POST /api/comments` | Any JWT; rating coercion possible | Any authenticated patient or dentist; author from JWT | Text, integer rating 1–5, practice ID | Public comment fields |
| `PATCH /api/comments/:commentId` | Any JWT; author checked after lookup | Patient or dentist JWT; update filter scoped by author | Text and/or integer rating 1–5 | Public comment fields |
| `DELETE /api/comments/:commentId` | Any JWT; author checked after lookup | Patient or dentist JWT; delete filter scoped by author | Valid comment ID | Confirmation only |
| `POST /api/auth/register` | Public; untyped role and email accepted | Public; role limited to patient/dentist | Name, email, password and optional role. Legacy `profileImageUrl` accepts null only | Allowlisted own user and access token |
| `POST /api/auth/login` | Public; untyped email could reach a database query | Public; string email/password required | Email and password | Existing allowlisted own-user shape and token |
| `GET /api/auth/get-user` | JWT; own allowlisted user | JWT; unchanged | None | Own allowlisted user |
| `PUT /api/auth/edit-user` | JWT; own account check | Active session, matching origin and own account | Optional matching user ID, old/new password | Allowlisted own user, with prior sessions invalidated |
| `PUT /api/auth/update-image` | JWT; own account check | Active session, own account and exact current managed reference | Optional matching user ID and current image reference | Allowlisted own user |
| `DELETE /api/auth/:id` | JWT; own account check | JWT; validated ID and own account check | Own user ID | Confirmation only |
| `POST /api/auth/upload-image` | JWT; upload rate limit | Active session, feature flag and codec readiness | One JPEG, PNG or WebP file | Managed reference and allowlisted own user |
| `GET /api/auth/profile-image/:id` | Legacy files were public | Active session and owner with the exact current reference | UUID v4 | Private `image/jpeg` |
| `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` | Public; reset delivery disabled | Public, rate-limited and disabled by default | JSON email and locale, or token and new password | Generic acceptance, confirmation or safe error |

No appointment status-update route exists. New appointments retain the model's
`pending` default, and this task does not add a status transition. Cancellation
uses the existing deletion endpoint with a verified patient or practice owner.

The regression suite uses real Express routers with mocked Mongoose persistence.
The dedicated integration suite verifies the same ownership checks against a
temporary MongoDB database with synthetic records. Dentist appointment reads derive ownership
from the practice, including records whose stored `dentist` field is absent or
incorrect. Existing orphaned records after practice deletion are not removed by
this task.

## Data integrity review

Practice updates and deletes match the dentist in the write filter. Comment
updates and deletes match the author, and favorite removal matches both the
patient and the practice. Patient appointment cancellation matches the patient in
the delete filter. Dentist cancellation first verifies ownership of the practice,
then matches the verified practice in the appointment delete filter.

Dentist access and resource creation still involve separate collections. A
practice can be removed between a reference check and a write, or between the
dentist's ownership lookup and an appointment query. MongoDB references in these
schemas do not enforce foreign keys. A removed practice can leave appointments,
favorites and comments behind. Favorite lists can contain a null practice and
the public comment endpoint can still return comments for a removed practice ID.
Concurrent favorite toggles can also race against the compound unique index.

A future lifecycle change should define when a practice is archived or soft
deleted and how its appointments, comments and favorites remain accessible.
Apply active-state and ownership checks across dependent routes, and coordinate
reference creation and practice removal with transactional writes to the shared
practice record. Define retention and authorized purge for each collection, with
a separate inventory of existing orphaned records before any cleanup.

## Remaining limitations

- Rate limiting is in memory. Dentist accounts lack professional verification.
- Verify browser behavior across multiple tabs before production activation.
- Production activation of password reset requires approved live email delivery.
- Appointment state transitions have no API workflow.
- Vite still warns about a bundle larger than 500 kB.
