import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { IMAGE_ID, managedProfileImage } from './profileImageRef.js';

const objectId = /^[a-f0-9]{24}$/;
const relationships = [
  ['favoritesMissingPractice', 'favorites', 'praxis', 'praxes'],
  ['commentsMissingPractice', 'comments', 'praxis', 'praxes'],
  ['appointmentsMissingPractice', 'appointments', 'praxis', 'praxes'],
  ['favoritesMissingUser', 'favorites', 'user', 'users'],
  ['commentsMissingAuthor', 'comments', 'user', 'users'],
  ['appointmentsMissingPatient', 'appointments', 'patient', 'users'],
  ['appointmentsMissingRecordedDentist', 'appointments', 'dentist', 'users', { dentist: { $ne: null } }],
  ['activePracticesMissingOwner', 'praxes', 'praxis.user', 'users', { archivedAt: null }],
  ['archivedPracticesMissingOwner', 'praxes', 'praxis.user', 'users', { archivedAt: { $ne: null } }],
];

async function entryList(directory) {
  try {
    return await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

async function profileMediaCounts(db, directory) {
  const files = new Set();
  let unexpectedMediaEntries = 0;
  for (const owner of await entryList(directory)) {
    if (!objectId.test(owner.name) || !owner.isDirectory()) {
      unexpectedMediaEntries += 1;
      continue;
    }
    for (const entry of await entryList(path.join(directory, owner.name))) {
      if (entry.isFile() && entry.name.endsWith('.jpg') && IMAGE_ID.test(entry.name.slice(0, -4))) {
        files.add(`${owner.name}/${entry.name}`);
      } else unexpectedMediaEntries += 1;
    }
  }

  let referencesMissingProfileFiles = 0;
  let unmanagedProfileReferences = 0;
  const users = db.collection('users').find({ profileImageUrl: { $type: 'string' } }, {
    projection: { profileImageUrl: 1 }, maxTimeMS: 5000,
  });
  for await (const user of users) {
    const managed = managedProfileImage(user.profileImageUrl);
    if (!managed) unmanagedProfileReferences += 1;
    else if (!files.delete(`${user._id}/${managed.split('/').at(-1)}.jpg`)) referencesMissingProfileFiles += 1;
  }
  return { unreferencedProfileFiles: files.size, referencesMissingProfileFiles, unmanagedProfileReferences, unexpectedMediaEntries };
}

export async function inspectDataIntegrity(db, directory) {
  const report = await profileMediaCounts(db, directory);
  for (const [label, collection, localField, from, filter] of relationships) {
    const pipeline = [
      ...(filter ? [{ $match: filter }] : []),
      { $lookup: { from, localField, foreignField: '_id', as: 'reference' } },
      { $match: { 'reference.0': { $exists: false } } },
      { $count: 'total' },
    ];
    const result = await db.collection(collection).aggregate(pipeline, { maxTimeMS: 5000, allowDiskUse: false }).next();
    report[label] = result?.total ?? 0;
  }
  return report;
}

export function diagnosticConfig(env = process.env) {
  const uri = env.MONGO_DIAGNOSTIC_URI;
  const match = /^mongodb:\/\/127\.0\.0\.1:27017\/(dental_local|dental_test_[a-f0-9]{32})$/.exec(uri ?? '');
  if (env.NODE_ENV === 'production' || !match) throw new Error('Provide an explicit local diagnostic URI');
  return { uri, dbName: match[1] };
}
