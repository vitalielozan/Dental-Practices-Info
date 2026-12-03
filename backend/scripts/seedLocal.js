import { createHash, randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import Appointment from '../src/models/Appointment.js';
import Comment from '../src/models/Comment.js';
import Favorite from '../src/models/Favorite.js';
import Praxis from '../src/models/Praxis.js';
import User from '../src/models/User.js';
import { appointmentStatuses, parseAppointmentDate, PRACTICE_TIME_ZONE } from '../src/services/scheduling.js';

const host = '127.0.0.1:27017';
const database = 'dental_local';
// Deliberately independent of dotenv, application URI fallbacks and Atlas configuration.
const uri = `mongodb://${host}/${database}`;
const credentialsFile = new URL('../demo-seed-credentials.local', import.meta.url);
const domain = 'dentafinder-demo.invalid';
const dayMs = 86_400_000;
const dentists = ['Mara Lindenfeld', 'Jonas Weißacker', 'Kathrin Birkenau', 'David Morgenfels', 'Leonie Sandner'];
const patients = [
  'Hannah Elsen', 'Moritz Auenwald', 'Clara Sommerhain', 'Felix Riedbach', 'Nora Rosenfeld',
  'Tim Falkenhain', 'Lena Dornfeld', 'Paul Wiesenau', 'Marie Hohenried', 'Emil Birkwald',
];
const practiceDetails = [
  ['Zahnpraxis am Musterbogen', 'Nürnberg', '90402'],
  ['Zahnteam am Lindenquell', 'Nürnberg', '90403'],
  ['Praxis am Sonnensteg', 'Nürnberg', '90409'],
  ['Zahnpraxis am Kieselgarten', 'Nürnberg', '90425'],
  ['Zahnteam am Fichtenhain', 'Fürth', '90762'],
  ['Praxis an der Mosaikwiese', 'Fürth', '90763'],
  ['Zahnpraxis am Quellenbogen', 'Fürth', '90765'],
  ['Zahnteam am Auenweg', 'Fürth', '90768'],
  ['Zahnpraxis am Birkensteg', 'Erlangen', '91052'],
  ['Zahnteam am Rosenanger', 'Erlangen', '91054'],
  ['Praxis am Morgenhain', 'Erlangen', '91056'],
  ['Zahnpraxis am Wiesenbogen', 'Erlangen', '91058'],
  ['Zahnteam am Goldquell', 'Schwabach', '91126'],
  ['Praxis am Sandsteingarten', 'Schwabach', '91126'],
  ['Zahnpraxis am Falkensteg', 'Schwabach', '91126'],
];
const specialties = [
  ['Parodontologie', 'Zahnerhalt'], ['Kinderzahnheilkunde', 'Fissurenversiegelung'],
  ['Endodontie', 'Kompositfüllungen'], ['Prothetik', 'Zahnersatzberatung'],
  ['Kiefergelenkdiagnostik', 'Aufbissschienen'],
];
const reviewText = [
  'Lange Wartezeit, und beim Ablauf hätte ich mir klarere Informationen gewünscht.',
  'Die Untersuchung war sorgfältig. Bei der Terminvergabe war mehr Rückmeldung nötig.',
  'Freundliches Team und verständliche Beratung. Die Wartezeit war etwas länger.',
  'Die Behandlungsschritte wurden gut erklärt, und der Empfang war freundlich.',
  'Pünktlicher Beginn, ruhige Atmosphäre und genügend Zeit für meine Fragen.',
];
const openingDays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'];
const berlinDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: PRACTICE_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
});

const suffix = (index) => String(index + 1).padStart(2, '0');
const accountEmail = (role, index) => `${role}${suffix(index)}@${domain}`;
const seedId = (kind, index) => new mongoose.Types.ObjectId(
  createHash('sha256').update(`dentafinder:local-demo:v1:${kind}:${index}`).digest('hex').slice(0, 24),
);

function businessDate(now, offset, time) {
  const date = new Date(`${berlinDate.format(now)}T12:00:00Z`);
  const direction = Math.sign(offset);
  let remaining = Math.abs(offset);
  while (remaining > 0) {
    date.setUTCDate(date.getUTCDate() + direction);
    if (date.getUTCDay() % 6 !== 0) remaining--;
  }
  return parseAppointmentDate(`${date.toISOString().slice(0, 10)}T${time}`);
}

function fixturePlan(now) {
  const accounts = (names, role) => names.map((fullName, index) => ({
    _id: seedId(role, index), fullName, role, email: accountEmail(role, index),
  }));
  const owners = accounts(dentists, 'dentist');
  const visitors = accounts(patients, 'patient');
  const practices = practiceDetails.map(([title, city, zip], index) => ({
    _id: seedId('practice', index), title: `${title} (Fiktiv)`, location: city, type: 'Zahnarztpraxis',
    services: ['Zahnvorsorge', 'Professionelle Zahnreinigung', ...specialties[index % specialties.length]],
    workingHours: openingDays.map((day, weekday) => ({
      day, open: weekday === 1 ? '09:00' : '08:00', close: ['17:00', '18:00', '15:00', '18:00', '13:00'][weekday],
    })),
    praxis: {
      user: owners[index % owners.length]._id,
      description: 'Fiktives Praxisprofil für die lokale DentaFinder-Demonstration. Es werden keine echten Behandlungen angeboten.',
      address: [{ street: 'Fiktiver Demobogen', hausNr: String(10 + index), zip, city }],
      contactEmail: `praxis${suffix(index)}@${domain}`,
      // Bundesnetzagentur mobile drama-number range, reserved for fictional use.
      contactPhone: `0171 39200 ${suffix(index)}`,
    },
  }));
  const comments = Array.from({ length: 40 }, (_, index) => {
    const rating = [5, 4, 5, 3, 4, 5, 2, 4, 5, 1][index % 10];
    return {
      _id: seedId('comment', index), rating, text: `Fiktive Demorezension. ${reviewText[rating - 1]}`,
      user: visitors[(index + 2 * Math.floor(index / practices.length)) % visitors.length]._id,
      praxis: practices[index % practices.length]._id,
      createdAt: new Date(+now - (2 + index) * dayMs),
    };
  });
  const appointments = Array.from({ length: 30 }, (_, index) => {
    const status = appointmentStatuses[Math.floor(index / 6)];
    const active = ['pending', 'confirmed'].includes(status);
    const practice = practices[index % practices.length];
    const patient = visitors[index % visitors.length]._id;
    const date = businessDate(now, (active ? 1 : -1) * (2 + index % 12), ['09:30', '10:15', '11:30'][index % 3]);
    const createdAt = new Date((active ? +now : +date) - 7 * dayMs);
    const decisionAt = new Date(+createdAt + dayMs);
    const statusChangedAt = status === 'completed' ? new Date(+date + 30 * 60_000)
      : status === 'pending' ? createdAt : decisionAt;
    const appointment = {
      _id: seedId('appointment', index), patient, praxis: practice._id, dentist: practice.praxis.user,
      date, status, statusChangedAt, createdAt, updatedAt: statusChangedAt, notes: 'Fiktiver Demotermin.',
    };
    if (status !== 'pending') appointment[`${status}At`] = statusChangedAt;
    if (status === 'completed') appointment.confirmedAt = decisionAt;
    if (active) appointment.requestKey = `${patient}:${practice._id}:${date.toISOString()}`;
    return appointment;
  });
  const favorites = visitors.flatMap(({ _id: user }, index) => [0, 6].map((offset, slot) => ({
    _id: seedId('favorite', 2 * index + slot), user, praxis: practices[(index + offset) % practices.length]._id,
  })));
  return [
    { model: User, records: [...owners, ...visitors], key: ['email'], references: ['email', 'role'] },
    { model: Praxis, records: practices, key: ['praxis.contactEmail'], references: ['praxis.user'] },
    { model: Comment, records: comments, key: ['user', 'praxis', 'text'], references: ['user', 'praxis'] },
    { model: Appointment, records: appointments, key: ['patient', 'praxis', 'date'], references: ['patient', 'praxis', 'dentist'] },
    { model: Favorite, records: favorites, key: ['user', 'praxis'], references: ['user', 'praxis'] },
  ];
}

async function localCredentials() {
  const password = () => `Demo!A7-${randomBytes(18).toString('base64url')}`;
  const example = {
    dentist: { email: accountEmail('dentist', 0), password: password() },
    patient: { email: accountEmail('patient', 0), password: password() },
  };
  try {
    await writeFile(credentialsFile, `${JSON.stringify(example, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
    return example;
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const existing = JSON.parse(await readFile(credentialsFile, 'utf8'));
    if (!Object.keys(example).every((role) => existing[role]?.email === example[role].email &&
        /^Demo!A7-[\w-]{24}$/.test(existing[role]?.password ?? ''))) {
      throw new Error('Invalid local demo credential file.');
    }
    return existing;
  }
}

async function planMissing({ model, records, key, references }) {
  const drafts = records.map((entry) => new model(entry));
  const id = (entry) => String(entry._id);
  const naturalKey = (entry) => JSON.stringify(key.map((field) => entry.get(field)));
  const matches = await model.find({ $or: [
    { _id: { $in: drafts.map(({ _id }) => _id) } },
    ...drafts.map((entry) => Object.fromEntries(key.map((field) => [field, entry.get(field)]))),
  ] });
  const byId = new Map(matches.map((entry) => [id(entry), entry]));
  const draftByKey = new Map(drafts.map((entry) => [naturalKey(entry), id(entry)]));
  const missing = drafts.filter((entry) => {
    const previous = byId.get(id(entry));
    if (previous && references.some((field) => String(previous.get(field)) !== String(entry.get(field)))) {
      throw new Error(`Conflicting demo identity in ${model.collection.name}. Existing records were kept.`);
    }
    return !previous;
  });
  if (matches.some((entry) => draftByKey.has(naturalKey(entry)) && draftByKey.get(naturalKey(entry)) !== id(entry))) {
    throw new Error(`Conflicting natural key in ${model.collection.name}. Existing records were kept.`);
  }
  return missing;
}

async function seed() {
  if (process.env.NODE_ENV && process.env.NODE_ENV !== 'development') {
    throw new Error('The local seed requires NODE_ENV=development or an unset NODE_ENV.');
  }
  const { connection } = await mongoose.connect(uri, {
    directConnection: true, serverSelectionTimeoutMS: 3000, autoIndex: false, autoCreate: false,
  });
  const options = connection.getClient().options;
  if (connection.db.databaseName !== database || !options.directConnection || options.srvHost ||
      options.hosts.length !== 1 || options.hosts[0].toString() !== host) {
    throw new Error('The connected seed target does not match the fixed loopback database.');
  }

  const plan = fixturePlan(new Date());
  const missing = await Promise.all(plan.map(planMissing));
  const credentials = await localCredentials();
  for (const account of missing[0]) account.password = credentials[account.role].password;
  // Validate all new documents before writing, then reuse the model save hook for bcrypt hashing.
  await Promise.all(missing.flat().map((entry) => entry.validate()));
  for (const [index, records] of missing.entries()) {
    for (const entry of records) await entry.save();
    console.log(`${plan[index].model.collection.name}: inserted ${records.length}, kept ${plan[index].records.length - records.length}`);
  }
  for (const { email, password } of Object.values(credentials)) {
    const account = await User.findOne({ email }).select('+password');
    if (!account || !await account.comparePassword(password)) {
      throw new Error('A representative demo account has a different password. Existing credentials were kept.');
    }
  }
  console.log(`Local demonstration credentials: ${fileURLToPath(credentialsFile)}`);
}

try {
  await seed();
} catch (error) {
  // Driver and validation errors can contain document values. Keep those out of logs.
  console.error(error.constructor === Error ? error.message : `Local demo seed stopped (${error.name}).`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
