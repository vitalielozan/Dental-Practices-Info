import mongoose from 'mongoose';
import { MongoClient } from 'mongodb';

export function databaseConfig(env = process.env) {
  if (env.NODE_ENV === 'test') throw new Error('Tests require an independently allocated database');
  const production = env.NODE_ENV === 'production';
  const dedicated = (production ? env.MONGODB_URI_ATLAS : env.MONGO_URI_LOCAL)?.trim();
  const primary = env.MONGO_URI?.trim();
  const legacy = env.MONGODB_URI?.trim();
  if (!dedicated && primary && legacy && primary !== legacy) throw new Error('MONGO_URI and MONGODB_URI conflict');
  const uri = dedicated || primary || legacy;
  const match = /^mongodb(?:\+srv)?:\/\/[^/?#]+(?:\/([^?#]*))?(?:\?[^#]*)?$/.exec(uri ?? '');
  if (!match) throw new Error('Invalid or missing MongoDB URI');

  let uriName;
  let driverName;
  try {
    uriName = match[1] && decodeURIComponent(match[1]);
    driverName = new MongoClient(uri).options.dbName;
  } catch {
    throw new Error('Invalid MongoDB URI');
  }
  const atlasName = production && dedicated ? env.MONGO_DB_NAME_ATLAS?.trim() : undefined;
  const configured = atlasName || env.MONGO_DB_NAME || undefined;
  const dbName = uriName || configured;
  if (!dbName || !/^[a-zA-Z0-9_-]{1,63}$/.test(dbName) || /^(?:admin|config|local|dental_test_.*)$/i.test(dbName)) {
    throw new Error('Configure an explicit application database in the MongoDB URI or database name variable');
  }
  if ((uriName && configured && uriName !== configured) || (uriName && uriName !== driverName)) {
    throw new Error('The MongoDB URI and database name variable must select the same database');
  }
  return { uri, dbName };
}

export async function connectDB() {
  const { uri, dbName } = databaseConfig();
  return mongoose.connect(uri, { dbName });
}
