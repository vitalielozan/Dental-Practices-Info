import { MongoClient } from 'mongodb';
import { diagnosticConfig, inspectDataIntegrity } from '../src/services/reconciliation.js';
import { PRIVATE_IMAGE_DIRECTORY } from '../src/services/privateImageStorage.js';

let client;
try {
  const { uri, dbName } = diagnosticConfig();
  client = new MongoClient(uri, { directConnection: true, serverSelectionTimeoutMS: 3000 });
  await client.connect();
  console.log(JSON.stringify(await inspectDataIntegrity(client.db(dbName), PRIVATE_IMAGE_DIRECTORY), null, 2));
} catch {
  console.error('Diagnostic unavailable. Check the explicit local MongoDB URI and media directory permissions.');
  process.exitCode = 1;
} finally {
  await client?.close();
}
