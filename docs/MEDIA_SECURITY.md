# Media security

## Inventory and access policy

| Class | Location and database reference | Access and ownership |
| --- | --- | --- |
| Application assets | `frontend/src/assets/images/` for bundled imports and `frontend/public/` for files served as written | Public assets curated with the application code |
| Profile images | `backend/media-private/<user ObjectId>/<image UUID>.jpg`. `User.profileImageUrl` holds the corresponding private API path | The signed-in owner only, with an active server-side session |
| Dental practice images | No gallery field or upload route exists in the practice model | A future gallery must verify the practice owner on every write. Only approved renditions explicitly marked public may be served without auth |
| Legacy uploads | `backend/uploads/` and existing absolute or relative `User.profileImageUrl` values | Historical access was public. The old route now returns 404. Historic references stay in the database, but the client gets a fallback avatar until a secure replacement is available |

The old implementation accepted JPEG and PNG MIME declarations, wrote the
multipart bytes to disk, and returned a public URL. A separate account update
accepted a client-supplied URL and left earlier files on disk. Static serving
exposed other files under the same directory. MIME, extension, and URL alone
could not prove the bytes were a valid image or associate them with an owner.
Legacy references are therefore insufficient evidence for private or public
serving. Any later import requires a verified ownership mapping and the same
decode and normalization policy as a new upload.

## Profile upload and retrieval

`POST /api/auth/upload-image` authenticates against the existing JWT and MongoDB
session middleware before multipart intake. The multipart body contains one
`image` file and no additional fields. User identity comes from the authenticated
session. The route returns the new image reference and the allowlisted user.
`PUT /api/auth/update-image` remains available for an old client to confirm its
current managed reference. It cannot change that reference. Registration cannot
assign an image path.

The client loads a managed image through `GET /api/auth/profile-image/:id` with
its in-memory access token. The route checks both the exact image reference
and authenticated owner's directory. The request cannot select a filesystem
path. It returns `image/jpeg`, `X-Content-Type-Options: nosniff` and
`Cache-Control: no-store`. Missing and foreign-owned images return 404 after
authentication. The client presents a bundled or initials avatar when the
image cannot be read and releases its temporary object URLs.

## Validation and processing

| Control | Limit or behavior |
| --- | --- |
| Input formats | Single-image JPEG (`.jpg`, `.jpeg`), PNG (`.png`) and WebP (`.webp`) |
| Body | A single multipart file up to 5 MiB. No ownership fields or other parts |
| Filename | Bounded length. Reject path separators, control characters, special characters unsafe on Windows, and reserved names |
| Preliminary format checks | Require agreement between filename extension, declared MIME and file signature. Check JPEG markers and PNG and WebP chunk boundaries. Reject APNG, animated WebP, MPF JPEG and trailing data after the end of a JPEG or PNG |
| Decode policy | Sharp validates the format, shape and page count. Reject truncated, malformed or warning-producing image data and any input reported as multi-page |
| Input dimensions | At most 4,096 pixels on either edge and 16,000,000 pixels total |
| Output | Apply EXIF orientation, fit within 1,024 × 1,024 without enlargement, flatten transparency on white and encode as JPEG at quality 85. Enforce a 2 MiB output cap and strip source EXIF (including GPS), XMP, IPTC and ICC metadata |
| Resource limits | Two uploads in flight per API process, an in-memory request rate limit, bounded multipart buffering, a five-channel input limit, one libvips worker thread per image, a disabled operation cache and a five-second Sharp decode and encode timeout |

Only the re-encoded JPEG reaches private storage. The authenticated read route
serves it with content type `image/jpeg`. The original stays in memory during
validation and processing.

## Native codec and local activation

The backend locks Sharp **0.35.6**. The prebuilt Windows x64 addon loaded
libvips **8.18.8** under Node.js 26.13.1 (Node-API 10) and npm 11.20.0.
Install the backend dependencies with optional packages enabled so npm can
select the addon for the current OS and architecture. Audit results are scoped
to packages reported by the registry. Track the bundled native libraries via
Sharp and libvips releases.

The Sharp timeout covers native output processing starting when libvips opens
the input. Multipart intake, the separate metadata read, libuv queueing and
database operations are outside that timer. The concurrency setting limits
libvips worker threads per image. Individual codecs can manage their own
threads. Keep upstream intake limits and process-level resource monitoring.

Uploads are disabled by default. With the feature enabled, the first
authenticated upload checks the codec before reading the multipart body. The
check loads Sharp, decodes small synthetic JPEG, PNG and WebP files and
encodes each as JPEG. The result is cached for the lifetime of the API
process. A missing, incompatible or failed codec returns HTTP 503. Restart
the API after repairing the installation to retry initialization.

Keep `PROFILE_IMAGE_UPLOAD_ENABLED=false` in `backend/.env.example`. For a
local UI check on an approved isolated development MongoDB instance, verify
the backend's effective `MONGO_URI`, set `PROFILE_IMAGE_UPLOAD_ENABLED=true`
in the local `backend/.env` and restart the API from the repository root with
`npm.cmd run dev --prefix backend`. The backend uses the database named in
`MONGO_URI` or `MONGO_DB_NAME`. See [integration testing](INTEGRATION_TESTING.md)
for the selection policy. Set the flag back to `false`
and restart to disable uploads. The isolated test command below verifies
activation without starting the development API or opening MongoDB.

See [Sharp installation](https://sharp.pixelplumbing.com/install/),
[input limits](https://sharp.pixelplumbing.com/api-constructor/) and
[output metadata](https://sharp.pixelplumbing.com/api-output/).

## Replacement, failures, and operations

Multipart originals stay in bounded memory, so a failed parse or decode
creates no temporary disk file. A successful decode writes a new UUID-based
JPEG to a private per-owner directory using an exclusive create. A
compare-and-swap database update changes the profile reference only if its
previous value still matches. A definite write or reference conflict cleans
up only the candidate the request created. The previous file is retained.

After an ambiguous database error, the file is retained because the database
update might already have committed. Crashes, failed cleanup, successful
replacement and account deletion can leave files with no live reference.
Account deletion prevents subsequent reads through session validation. The
[read-only diagnostic](DATA_INTEGRITY.md#read-only-diagnostics) reports
aggregate counts of referenced and unreferenced files. Approve a retention
policy before implementing cleanup. Cleanup
must identify entries by owner and reference, with a grace period for in-flight
replacement. Existing legacy files are outside automated cleanup.

Keep the private directory outside static serving and version control, with
access for the service account only. On Windows, configure the filesystem ACL
for the service account. Persist this directory across instance restarts and
provide a shared or otherwise consistent filesystem before running multiple
instances. Back up the media and MongoDB references consistently, restrict and
encrypt backup access, and test the restore. Use upstream body size and
request-time limits to protect intake from slow or oversized connections.

## Policy for future design assets

- Put curated illustrative platform assets under
  `frontend/src/assets/images/illustrations/`. Record their provenance and
  clearly distinguish AI-generated illustrations from photographs of registered
  practices, dentists or patients. Never represent an AI image as such a photo.
- Keep original practice photography in a separate private, practice-owned
  directory outside public assets. Confirm publication rights and consent,
  remove location metadata and publish only approved, optimized renditions.
  Put visibility, ownership, approval and lifecycle status on explicit media
  records if a gallery is implemented.
- Keep profile images private and separate from practice media. Prepare
  responsive sizes for public assets using an explicit size and quality budget.
  Retain originals only when the approved operational policy calls for them.

## Native tests and MongoDB integration

Run `node --test backend/test/nativeMedia.test.js` from the repository root.
The fixtures are generated programmatically and cover native JPEG, PNG and
WebP conversion, damaged pixel data, truncated containers, format mismatch,
byte and pixel limits, EXIF orientation, metadata removal, transparency,
animation and multiple images. The Express tests use the same native codec,
real multipart parsing and a private temporary directory. They verify the
configuration switch, JPEG retrieval, preservation of the previous image and
candidate cleanup after a simulated reference conflict.

`backend/test/media.test.js` exercises route and storage behavior with a
simulated codec. Both route suites mock MongoDB session reads, account reads
and reference updates. They use synthetic images and temporary directories.
The dedicated MongoDB suite verifies persisted reference updates, owner-only
retrieval, concurrent replacement and cleanup with the native codec. Its
fault-injection test performs a real update and then simulates loss of the
application acknowledgement. The referenced JPEG remains readable. A
production reconciliation process still needs its own lifecycle policy.
