import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import { databaseConfig } from '../src/config/db.js';
import { allocateIntegrationDatabase, integrationConfig } from './integration/isolation.js';

const local = 'mongodb://127.0.0.1:27017';

test('application uses the URI database or a matching explicit name', () => {
  const uri = `${local}/dental_local`;
  assert.deepEqual(databaseConfig({ MONGO_URI: uri }), { uri, dbName: 'dental_local' });
  assert.equal(databaseConfig({ MONGO_URI: uri, MONGO_DB_NAME: 'dental_local' }).dbName, 'dental_local');
  assert.equal(databaseConfig({ NODE_ENV: 'production', MONGO_URI: `${local}/`, MONGO_DB_NAME: 'app' }).dbName, 'app');
});

test('application rejects implicit, conflicting, system and test databases before connection', () => {
  for (const env of [
    { NODE_ENV: 'production', MONGO_URI: `${local}/` },
    { MONGO_URI: `${local}/dental_local`, MONGO_DB_NAME: 'dental_db' },
    { MONGO_URI: `${local}/admin` },
    { MONGO_URI: `${local}/dental_test_unallocated` },
    { NODE_ENV: 'test', MONGO_URI: `${local}/dental_db` },
  ]) assert.throws(() => databaseConfig(env));
  assert.equal(mongoose.connection.readyState, 0);
});

test('integration preflight accepts only an explicit test process and the database-free loopback URI', async (t) => {
  assert.equal(integrationConfig({ NODE_ENV: 'test', MONGO_INTEGRATION_URI: `${local}/` }), local);
  const connect = t.mock.method(mongoose, 'connect', async () => { throw new Error('Unexpected connection'); });
  for (const uri of [
    undefined, `${local}/dental_db`, `${local}/dental_local`, `${local}/admin`, `${local}/config`,
    `${local}/local`, `${local}/dental_test_previous`, `${local}/?dbName=dental_db`,
    'mongodb://localhost:27017', 'mongodb://192.0.2.1:27017', 'mongodb://127.0.0.1:27018',
    'mongodb://127.0.0.1:27017,192.0.2.1:27017', 'mongodb+srv://example.test',
  ]) await assert.rejects(allocateIntegrationDatabase({ NODE_ENV: 'test', MONGO_INTEGRATION_URI: uri }), /Integration requires/);
  await assert.rejects(allocateIntegrationDatabase({ NODE_ENV: 'production', MONGO_INTEGRATION_URI: local }), /Integration requires/);
  assert.equal(connect.mock.callCount(), 0);
  assert.equal(mongoose.connection.readyState, 0);
});
