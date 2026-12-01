import assert from 'node:assert/strict';
import test from 'node:test';
import { passwordResetConfig } from '../src/config/passwordResetConfig.js';
import { diagnosticConfig } from '../src/services/reconciliation.js';
import { parsePracticeSearch } from '../src/services/practiceSearch.js';
import { allowedAppointmentTransitions, parseAppointmentDate } from '../src/services/scheduling.js';

test('Berlin wall times map to UTC across winter, summer and explicit offsets', () => {
  assert.equal(parseAppointmentDate('2026-01-15T09:30')?.toISOString(), '2026-01-15T08:30:00.000Z');
  assert.equal(parseAppointmentDate('2026-07-15T09:30:12.123')?.toISOString(), '2026-07-15T07:30:12.123Z');
  assert.equal(parseAppointmentDate('2026-10-25T02:30+02:00')?.toISOString(), '2026-10-25T00:30:00.000Z');
  assert.equal(parseAppointmentDate('2026-10-25T02:30+01:00')?.toISOString(), '2026-10-25T01:30:00.000Z');
});

test('Berlin times reject the DST gap, repeated hour, rollover and incomplete dates', () => {
  for (const date of ['2026-03-29T02:30', '2026-10-25T02:30', '2026-02-29T10:00Z', '2026-06-31T10:00Z',
    '2026-01-12', '2026-01-12T24:00', '2026-01-12T12:00+24:00', { year: 2026 }]) {
    assert.equal(parseAppointmentDate(date), null);
  }
});

test('transition eligibility varies by role, time and archival state and preserves terminal statuses', () => {
  const now = new Date('2027-01-01T10:00Z');
  const future = new Date('2027-01-01T10:01Z');
  assert.deepEqual(allowedAppointmentTransitions('pending', future, 'dentist', false, now), ['confirmed', 'declined', 'cancelled']);
  assert.deepEqual(allowedAppointmentTransitions('pending', future, 'dentist', true, now), ['declined', 'cancelled']);
  assert.deepEqual(allowedAppointmentTransitions('pending', now, 'dentist', false, now), ['declined']);
  assert.deepEqual(allowedAppointmentTransitions('confirmed', now, 'dentist', true, now), ['completed']);
  assert.deepEqual(allowedAppointmentTransitions('confirmed', future, 'patient', false, now), ['cancelled']);
  for (const status of ['declined', 'cancelled', 'completed']) {
    assert.deepEqual(allowedAppointmentTransitions(status, future, 'dentist', false, now), []);
  }
});

test('public search treats expressions literally and rejects non-scalar and excess parameters', () => {
  const query = parsePracticeSearch({ q: '(A)+', city: 'Berlin', zip: '123', service: 'Checkup', limit: '50', page: '1000' });
  assert.ok(query.filter.title.test('Synthetic (a)+'));
  assert.equal(query.filter.title.test('Synthetic A'), false);
  assert.ok(query.filter['praxis.address.zip'].test('12345'));
  assert.equal(query.filter.archivedAt, null);
  for (const bad of [{ q: ['one', 'two'] }, { q: { $ne: 'x' } }, { $where: 'x' }, { limit: '51' }, { page: '1001' },
    { sort: 'rating' }, { zip: '999999' }, { city: '\u0000' }, { service: 'a'.repeat(101) }]) {
    assert.equal(parsePracticeSearch(bad), null);
  }
});

test('diagnostic access is explicit and confined to allowed local databases', () => {
  const local = 'mongodb://127.0.0.1:27017/';
  assert.equal(diagnosticConfig({ MONGO_DIAGNOSTIC_URI: `${local}dental_local` }).dbName, 'dental_local');
  for (const uri of [undefined, `${local}dental_db`, `${local}admin`, `${local}local`, `${local}dental_local?directConnection=false`,
    'mongodb://localhost:27017/dental_local']) {
    assert.throws(() => diagnosticConfig({ MONGO_DIAGNOSTIC_URI: uri }));
  }
  assert.throws(() => diagnosticConfig({ NODE_ENV: 'production', MONGO_DIAGNOSTIC_URI: `${local}dental_local` }));
});

test('Resend readiness accepts a named sender and keeps delivery off by default', () => {
  const config = { EMAIL_PROVIDER: 'resend', RESEND_API_KEY: 're_synthetic',
    EMAIL_FROM: 'DentaFinder <noreply@example.test>', APP_PUBLIC_URL: 'http://localhost:5173' };
  assert.equal(passwordResetConfig(config), null);
  const enabled = { ...config, PASSWORD_RESET_ENABLED: 'true' };
  assert.equal(passwordResetConfig(enabled).from, config.EMAIL_FROM);
  assert.equal(passwordResetConfig({ ...enabled, EMAIL_FROM: 'Name\r\n <noreply@example.test>' }), null);
});
