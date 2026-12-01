# Practice lifecycle and data integrity

## Archive and ownership

`DELETE /api/praxen/:id` sets `archivedAt` using a conditional write scoped to
the authenticated owner. Missing `archivedAt` or a null value means active.
Archives are excluded from public listings, search and public detail views.
The owner may view them through `GET /api/praxen/user/:id` and
`GET /api/praxen/owned/:id`. Editing and new dependent writes are closed.
Appointment history, favorites and comments retain their references. Old
favorites can still be removed and authors can remove old reviews. No
cascading removal or automatic restoration takes place.

Dentists with active practices must archive them before deleting their
accounts. Archived records retain owner references, and deleted owners can
no longer read or administer them. Resolve upcoming requests before deleting
the account. Access to patient history remains limited to the authorized
patient or a dentist with ownership of the referenced practice. Legacy
active practices with missing owners reject appointment requests and appear
in the diagnostic tally. Retention and anonymization for archived business
contacts, appointment history and references after account deletion
need a separately approved policy.

Cross-collection writes for archive and dependent requests are ordered per
practice within a single API process. Account deletion and practice creation
are ordered per dentist. MongoDB conditional writes and unique indexes protect
appointment transitions and duplicates independently of that ordering. If the
API runs in multiple processes, use a shared transaction or coordination
strategy for archive and dependent creation before enabling that deployment.

## Favorites and reviews

`PUT /api/favorites/:praxisId` atomically upserts an owned favorite for an
active practice. `DELETE /api/favorites/:praxisId` removes only the caller's
favorite and succeeds if the record is already absent. Both return 204. The
compound unique index remains authoritative. The previous POST toggle endpoint
is retired. `GET /api/favorites/me` always includes `praxisId` and returns
`praxis: null` for an unavailable practice so the owner can still remove it.

Reviews accept ratings 1–5 as integers and text of 3–2000 characters after
minimum-length trimming. Invalid control characters are rejected. Public
responses omit author contact and authentication fields. Public reads, new
reviews and edits require an active practice. Only authors can edit or remove
their reviews. Invalid legacy entries are excluded from the visible list.
The UI derives count and average from that same list after each mutation.

## Public search and indexes

`GET /api/praxen/search` accepts scalar `q` (name), `city`, `zip`, `service`,
`sort`, `page` and `limit`. Name, city and service use literal, case-insensitive
substring matching. City checks stored location and address city. Postal code
accepts one to five digits and matches exactly at five digits. Filters combine,
and the service filter uses existing service strings. `sort` accepts `newest`
or `name`. Both use an ID tie-breaker. Page starts at 1 and caps at 1000.
Page size defaults to 20 and caps at 50. Results carry `items`, `page`, `limit`,
`total` and `totalPages`. Pages past the end are empty. The legacy `/api/praxen`
array stays available with a maximum of 100 results.

MongoDB indexes cover active/newest and active/name orders, postal-code lookup,
owned practices, appointment timeline and duplicate checks, and review order.
Substring filters can still scan candidates. Search queries have a three-second
MongoDB budget. The count and page are ordinary reads taken close together and
can see a concurrent edit. Existing records need no data migration. Ensure the
declared indexes have built in the deployment database before activation.
No migration or index build was run on existing development or production data.

## Read-only diagnostics

The CLI uses the MongoDB driver directly without application startup, index
creation or writes. It reports aggregate counts only. The profile scan reads
directory entries and managed references. It does not open image files, follow
symlink entries, publish file paths or treat legacy URLs as managed references.
It also counts missing practice references, missing user references and active
versus archived practices with missing owners.

Run only against an intended loopback development database after confirming
that choice, or against an isolated test database. Set `MONGO_DIAGNOSTIC_URI`
explicitly to `mongodb://127.0.0.1:27017/dental_local` or to the exact temporary
database reserved for the current test process. Run `npm.cmd run inspect:data
--prefix backend`. Production mode and protected database names are rejected.
TASK 03 tested the diagnostics against isolated synthetic data only.

Compare repeated snapshots before remediation. A recently replaced image can
be temporarily unreferenced. For missing media, verify the reference and the
backup before changing either. For missing practices, use verified ownership
and provenance before repairing links. Preserve records that cannot safely be
reconciled, and approve a retention policy and review process before deleting
any database records or files.
