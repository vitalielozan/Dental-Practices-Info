# Appointment requests

Patients request an appointment. The request starts as `pending`. The API
has no availability calendar, reservation of a time slot across patients,
automatic confirmation or clinical record fields.

## API

- `POST /api/appointments` accepts a JSON `praxisId` and `date`. The legacy
  alternative `praxisTitle` matches one active practice by escaped exact title.
  An ambiguous title returns 409. Client-supplied patient, dentist, status
  and notes are rejected. The practice must be active and have a dentist owner.
- `GET /api/appointments/me` lists a patient's records. `GET
  /api/appointments/dentist` lists records tied to practices owned by the
  signed-in dentist, including archives. The legacy `Appointment.dentist`
  field does not confer authority. Practice summaries contain ID, title and
  archive state. Patient summaries contain ID and name where available.
- `PATCH /api/appointments/:id/status` accepts `{ "fromStatus": "pending",
  "status": "confirmed" }`. The payload describes one transition. GET and
  successful updates provide `allowedTransitions` for that caller. The API
  still validates every action, including requests from a stale UI.
- Legacy `DELETE /api/appointments/:id` cancels eligible records and returns
  the updated record. It no longer deletes history.

Missing or unowned records return 404. Forbidden role actions return 403.
Malformed IDs, invalid payloads or invalid times return 400. An ineligible
or stale transition or a duplicate active request returns 409.

## Status transitions

| From | To | Who and when |
| --- | --- | --- |
| `pending` | `confirmed` | Current practice owner, future appointment and active practice |
| `pending` | `declined` | Current practice owner, including past requests and archives |
| `pending`, `confirmed` | `cancelled` | Own patient or current practice owner, before the appointment time |
| `confirmed` | `completed` | Current practice owner, at or after the appointment time |

`declined`, `cancelled` and `completed` are terminal. Status updates include
the observed status in the MongoDB filter and set `statusChangedAt` and the
matching transition timestamp in the same write. Legacy records without
status are treated as pending. `pending`, `confirmed` and `cancelled` records
already stored remain valid. Historical timestamps are not inferred.

## Dates and duplicate requests

The form submits local date and time in Europe/Berlin. The server converts it
to UTC for storage and rejects calendar rollover, date without time, dates in
the past, the daylight-saving gap and ambiguous repeated local times. API
clients may send an explicit UTC or numeric offset. The dashboards format
timestamps in Europe/Berlin with German or English locale formatting.

One active request per patient, practice and UTC instant is allowed. Existing
pending or confirmed records are checked. New requests store a key protected
by a partial unique index. Terminal transitions release that key. The index
can be built with pre-existing records because legacy documents lack the key.
Already duplicated legacy records remain visible until resolved through an
approved operational process. Different patients can request the same time.
