import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import { databaseConfig } from '../src/config/db.js';
import { allocateIntegrationDatabase, integrationConfig } from './integration/isolation.js';

const local = 'mongodb://127.0.0.1:27017';

test('Atlas SRV configuration honors the legacy URI variable and rejects conflicts without connecting', (t) => {
  const connect = t.mock.method(mongoose, 'connect', () => assert.fail('configuration must not connect'));
  const uri = 'mongodb+srv://cluster.example.test/dental_app?retryWrites=true&w=majority';
  assert.deepEqual(databaseConfig({ NODE_ENV: 'production', MONGODB_URI: uri }), { uri, dbName: 'dental_app' });
  assert.equal(databaseConfig({ NODE_ENV: 'production', MONGO_URI: uri, MONGODB_URI: uri }).dbName, 'dental_app');
  assert.equal(databaseConfig({ NODE_ENV: 'production', MONGODB_URI: 'mongodb+srv://cluster.example.test/', MONGO_DB_NAME: 'dental_app' }).dbName, 'dental_app');
  assert.throws(() => databaseConfig({ MONGO_URI: `${local}/dental_local`, MONGODB_URI: uri }), /URI.*conflict/);
  assert.throws(() => databaseConfig({ NODE_ENV: 'production', MONGODB_URI: 'mongodb+srv://cluster.example.test/' }), /explicit/);
  for (const unsafe of [uri, `${local}/dental_local`, `${local}/dental_db`]) {
    assert.throws(() => integrationConfig({ NODE_ENV: 'test', MONGO_INTEGRATION_URI: unsafe, MONGODB_URI: uri }));
  }
  assert.equal(connect.mock.callCount(), 0);
});

test('application uses the URI database or a matching explicit name', () => {
  const uri = `${local}/dental_local`;
  assert.deepEqual(databaseConfig({ MONGO_URI: uri }), { uri, dbName: 'dental_local' });
  assert.equal(databaseConfig({ MONGO_URI: uri, MONGO_DB_NAME: 'dental_local' }).dbName, 'dental_local');
  assert.equal(databaseConfig({ NODE_ENV: 'production', MONGO_URI: `${local}/`, MONGO_DB_NAME: 'app' }).dbName, 'app');
});

test('environment-specific URIs select local or Atlas using the same configuration', (t) => {
  const connect = t.mock.method(mongoose, 'connect', () => assert.fail('configuration must not connect'));
  const localUri = `${local}/dental_local`;
  const atlasUri = 'mongodb+srv://cluster.example.test/?appName=SyntheticDental';
  const env = {
    MONGO_URI_LOCAL: localUri, MONGODB_URI_ATLAS: atlasUri, MONGO_DB_NAME_ATLAS: 'dental_atlas',
    MONGO_URI: `${local}/legacy_app`,
  };
  assert.deepEqual(databaseConfig({ ...env, NODE_ENV: 'development' }), { uri: localUri, dbName: 'dental_local' });
  assert.deepEqual(databaseConfig(env), { uri: localUri, dbName: 'dental_local' });
  assert.deepEqual(databaseConfig({ ...env, NODE_ENV: 'production' }), { uri: atlasUri, dbName: 'dental_atlas' });
  assert.equal(connect.mock.callCount(), 0);
});

test('an environment-specific URI is never selected for the opposite environment', () => {
  const atlasUri = 'mongodb+srv://cluster.example.test/dental_atlas';
  const localUri = `${local}/dental_local`;
  assert.throws(() => databaseConfig({ NODE_ENV: 'development', MONGODB_URI_ATLAS: atlasUri }), /Invalid or missing/);
  assert.throws(() => databaseConfig({ NODE_ENV: 'production', MONGO_URI_LOCAL: localUri }), /Invalid or missing/);
  assert.throws(() => databaseConfig({ NODE_ENV: 'test', MONGO_URI_LOCAL: localUri }), /independently allocated/);
  assert.equal(databaseConfig({ NODE_ENV: 'production', MONGO_URI_LOCAL: localUri, MONGODB_URI: atlasUri }).uri, atlasUri);
});

test('an Atlas URI requires an explicit database and respects a matching name', () => {
  const env = { NODE_ENV: 'production', MONGODB_URI_ATLAS: 'mongodb+srv://cluster.example.test/?appName=SyntheticDental' };
  assert.throws(() => databaseConfig(env), /explicit/);
  assert.equal(databaseConfig({ ...env, MONGO_DB_NAME: 'legacy_app' }).dbName, 'legacy_app');
  const named = { ...env, MONGODB_URI_ATLAS: 'mongodb+srv://cluster.example.test/dental_atlas' };
  assert.equal(databaseConfig(named).dbName, 'dental_atlas');
  assert.equal(databaseConfig({ ...named, MONGO_DB_NAME_ATLAS: 'dental_atlas' }).dbName, 'dental_atlas');
  assert.throws(() => databaseConfig({ ...named, MONGO_DB_NAME_ATLAS: 'other_app' }), /same database/);
  assert.throws(() => databaseConfig({ ...env, MONGO_DB_NAME_ATLAS: 'admin' }), /explicit/);
});

test('local development rejects remote URIs even through generic fallbacks', (t) => {
  const connect = t.mock.method(mongoose, 'connect', () => assert.fail('configuration must not connect'));
  const atlas = 'mongodb+srv://cluster.example.test/dental_atlas';
  const remote = 'mongodb://127.0.0.1:27017,192.0.2.1:27017/dental_local';
  for (const env of [{ MONGO_URI: atlas }, { MONGODB_URI: atlas }, { MONGO_URI_LOCAL: atlas }, { MONGO_URI_LOCAL: remote }]) {
    assert.throws(() => databaseConfig({ NODE_ENV: 'development', ...env }), /loopback/);
  }
  for (const uri of ['mongodb://localhost:27017/dental_local', 'mongodb://[::1]:27017/dental_local']) {
    assert.equal(databaseConfig({ MONGO_URI_LOCAL: uri }).uri, uri);
  }
  assert.equal(connect.mock.callCount(), 0);
});

test('an environment-specific URI does not conceal conflicting legacy aliases', () => {
  const env = {
    MONGO_URI_LOCAL: `${local}/dental_local`,
    MONGODB_URI_ATLAS: 'mongodb+srv://cluster.example.test/dental_atlas',
    MONGO_URI: `${local}/legacy_app`,
    MONGODB_URI: `${local}/another_app`,
  };
  for (const NODE_ENV of ['development', 'production']) {
    assert.throws(() => databaseConfig({ ...env, NODE_ENV }), /URI.*conflict/);
  }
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
