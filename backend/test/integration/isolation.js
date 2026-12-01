import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';

const endpoint = 'mongodb://127.0.0.1:27017';
const marker = '_integration_run';

export function integrationConfig(env = process.env) {
  if (env.NODE_ENV !== 'test' || ![endpoint, `${endpoint}/`].includes(env.MONGO_INTEGRATION_URI)) {
    throw new Error('Integration requires NODE_ENV=test and MONGO_INTEGRATION_URI=mongodb://127.0.0.1:27017/');
  }
  return endpoint;
}

export async function allocateIntegrationDatabase(env = process.env) {
  const uri = integrationConfig(env);
  const run = randomUUID();
  const name = `dental_test_${run.replaceAll('-', '')}`;
  if (mongoose.connections.length !== 1 || mongoose.connection.readyState !== 0 || mongoose.modelNames().length) {
    throw new Error('Integration requires a fresh process without prebound models');
  }

  const connection = mongoose.connection;
  let owned = false;
  function verifyTarget() {
    const options = connection.getClient()?.options;
    if (connection.readyState !== 1 || connection.name !== name || connection.db.databaseName !== name ||
      connection.host !== '127.0.0.1' || connection.port !== 27017 || !options?.directConnection ||
      options.hosts.length !== 1 || options.hosts[0].toString() !== '127.0.0.1:27017') {
      throw new Error('Integration database target changed');
    }
  }
  async function verifyOwnership() {
    verifyTarget();
    if (!owned || !await connection.db.collection(marker).findOne({ _id: run })) {
      throw new Error('Integration database ownership marker is missing');
    }
  }
  async function close() {
    try {
      if (owned) {
        await verifyOwnership();
        await connection.dropDatabase();
        if (await connection.db.listCollections({}, { nameOnly: true }).hasNext()) {
          throw new Error('Integration database cleanup left collections');
        }
      }
    } finally {
      await mongoose.disconnect();
    }
  }

  try {
    await mongoose.connect(`${uri}/${name}`, {
      directConnection: true, serverSelectionTimeoutMS: 3000, autoIndex: false, autoCreate: false,
      bufferCommands: false, monitorCommands: true,
    });
    verifyTarget();
    const client = connection.getClient();
    const writeCommands = new Set(['insert', 'update', 'delete', 'findAndModify', 'create', 'createIndexes', 'drop', 'dropDatabase']);
    const writeTargets = new Set();
    client.on('commandStarted', ({ commandName, databaseName }) => {
      if (writeCommands.has(commandName)) writeTargets.add(databaseName);
    });
    const { version } = await connection.db.command({ buildInfo: 1 });
    const hello = await connection.db.command({ hello: 1 });
    const topology = hello.msg === 'isdbgrid' ? 'mongos' : hello.setName ? 'replica set' : 'standalone';
    if (topology === 'mongos' || !hello.isWritablePrimary) throw new Error('Integration requires a writable local mongod');
    if (await connection.db.listCollections({}, { nameOnly: true }).hasNext()) {
      throw new Error('Integration database already exists');
    }
    const collection = await connection.db.createCollection(marker, {
      validator: { _id: { $eq: run } },
    });
    await collection.insertOne({ _id: run });
    owned = true;
    await verifyOwnership();
    return { connection, name, version, topology, writeTargets, verifyOwnership, close };
  } catch (error) {
    await close();
    throw error;
  }
}
