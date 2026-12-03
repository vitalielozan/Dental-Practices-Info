import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { access, mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { allocateIntegrationDatabase, integrationConfig } from '../../backend/test/integration/isolation.js';
import { initializeTestApplication } from '../../backend/test/integration/application.js';
import { linkFromEmail } from '../../backend/test/helpers/resetEmail.js';
import { accounts, origin, password } from './synthetic.mjs';

const frontend = fileURLToPath(new URL('../', import.meta.url));
const requireBackend = createRequire(new URL('../../backend/package.json', import.meta.url));

async function seed(models) {
  const { User, Praxis, Appointment, Comment, Favorite } = models;
  const users = {};
  for (const [key, account] of Object.entries(accounts)) {
    users[key] = await User.create({ ...account, password });
  }
  const practices = {};
  async function practice(key, title, owner, city, zip) {
    const record = await Praxis.create({
      title, location: city, services: ['Synthetic QA service'],
      praxis: { user: users[owner]._id, description: 'Synthetic browser test practice.',
        address: [{ street: 'QA Street', hausNr: '1', zip, city }] },
    });
    practices[key] = String(record._id);
    return record;
  }
  for (let index = 1; index <= 21; index++) {
    const number = String(index).padStart(2, '0');
    const record = await practice(`search${number}`, `Synthetic Search ${number}`, 'otherDentist', 'QA Berlin', '54321');
    if (index === 21) {
      record.workingHours = [{ day: 'Montag', open: '09:00', close: '17:00' }];
      record.praxis.contactEmail = 'practice@example.test';
      await record.save();
      await Comment.create({ praxis: record._id, user: users.patient._id, text: 'Synthetic QA review.', rating: 4 });
    }
  }
  await practice('wrongCity', 'Synthetic Search Wrong City', 'otherDentist', 'QA Hamburg', '54321');
  await practice('wrongZip', 'Synthetic Search Wrong Zip', 'otherDentist', 'QA Berlin', '12345');
  for (const [index, title] of ['Alpha', 'Beta', 'Gamma'].entries()) {
    const record = await practice(title, `Synthetic ${title}`, 'dentist', 'QA Bonn', '12345');
    await Appointment.create({
      patient: users.patient._id, praxis: record._id, dentist: users.dentist._id,
      date: new Date(Date.now() + (5 + index) * 86_400_000), status: 'pending',
    });
  }
  const cedar = await practice('cedar', 'Synthetic Cedar', 'dashboardDentist', 'QA Leipzig', '12346');
  const harbor = await practice('harbor', 'Synthetic Harbor', 'dashboardDentist', 'QA Dresden', '12347');
  const retired = await practice('retired', 'Synthetic Retired', 'dashboardDentist', 'QA Erfurt', '12348');
  retired.archivedAt = new Date();
  await retired.save();
  await Comment.create({ praxis: cedar._id, user: users.dashboardPatient._id, text: 'Synthetic dashboard review.', rating: 5 });
  for (const practice of [cedar, retired]) await Favorite.create({ praxis: practice._id, user: users.dashboardPatient._id });

  const appointments = {};
  for (const [key, record, offset, status] of [
    ['conflict', cedar, 4, 'pending'],
    ['upcoming', harbor, 6, 'confirmed'],
    ['complete', cedar, -5, 'confirmed'],
    ['history', retired, -6, 'completed'],
  ]) {
    const appointment = await Appointment.create({
      patient: users.dashboardPatient._id, dentist: users.dashboardDentist._id, praxis: record._id,
      date: new Date(Date.now() + offset * 86_400_000), status,
    });
    appointments[key] = String(appointment._id);
  }
  const { createSession } = await import('../../backend/src/services/sessionService.js');
  const { sessionConfig } = await import('../../backend/src/config/sessionConfig.js');
  const config = sessionConfig();
  const sessions = {};
  for (const [key, role] of [
    ['patientOverview', 'dashboardPatient'], ['patientFavorites', 'dashboardPatient'], ['patientScreens', 'dashboardPatient'],
    ['dentistManagement', 'dashboardDentist'], ['dentistReviews', 'dashboardDentist'], ['dentistScreens', 'dashboardDentist'],
    ...['de', 'en'].flatMap((locale) => [
      [`${locale}-patient-home`, 'dashboardPatient'], [`${locale}-patient-appointments`, 'dashboardPatient'],
      [`${locale}-dentist-dashboard`, 'dashboardDentist'], [`${locale}-dentist-appointments`, 'dashboardDentist'],
      [`${locale}-dentist-settings`, 'dashboardDentist'],
    ]),
  ]) {
    const { refresh, token } = await createSession(users[role]);
    sessions[key] = {
      token,
      cookie: {
        name: config.cookieName, value: refresh, domain: new URL(origin).hostname, path: config.cookieOptions.path,
        httpOnly: config.cookieOptions.httpOnly, secure: config.cookieOptions.secure, sameSite: 'Strict',
      },
    };
  }
  return { practices, appointments, sessions };
}

function stopHttp(server) {
  return new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
    server.closeAllConnections();
  });
}

export default async function setup() {
  integrationConfig();
  try {
    await access(join(frontend, 'dist', 'index.html'));
  } catch {
    throw new Error('Browser tests need the production bundle. Run npm run build --prefix frontend first.');
  }
  Object.assign(process.env, {
    JWT_SECRET: randomBytes(32).toString('hex'), SESSION_ORIGIN: origin, CLIENT_URL: origin,
    PASSWORD_RESET_ENABLED: 'true', PASSWORD_RESET_MINUTES: '15', EMAIL_PROVIDER: 'test',
    APP_PUBLIC_URL: origin, PROFILE_IMAGE_UPLOAD_ENABLED: 'true',
  });
  const parent = await realpath(tmpdir());
  const directory = await mkdtemp(join(parent, 'dental-e2e-'));
  let database;
  let api;
  let demo;

  async function teardown() {
    const failures = [];
    for (const close of [
      () => api?.listening ? stopHttp(api) : undefined,
      () => demo?.listening ? stopHttp(demo) : undefined,
      async () => {
        if (!database) return;
        await database.close();
        assert.deepEqual([...database.writeTargets], [database.name]);
        console.log(`Browser database cleanup verified: ${database.name} (sole write/index/drop target)`);
      },
      async () => {
        const target = await realpath(directory);
        assert.equal(dirname(target), parent);
        assert.match(basename(target), /^dental-e2e-[\w-]+$/);
        await rm(target, { recursive: true, maxRetries: 3, retryDelay: 100 });
      },
    ]) {
      try {
        await close();
      } catch (error) {
        failures.push(error);
      }
    }
    if (failures.length) throw new AggregateError(failures, 'Browser test cleanup failed');
  }

  try {
    database = await allocateIntegrationDatabase();
    console.log(`Browser database: ${database.name} (MongoDB ${database.version}, ${database.topology}, loopback)`);
    const { createApp, createAuthRouter, models } = await initializeTestApplication(database);
    await database.verifyOwnership();
    const { practices, appointments, sessions } = await seed(models);
    const media = join(directory, 'media');
    await mkdir(media);
    const sharp = requireBackend('sharp');
    for (const color of ['red', 'blue']) {
      await sharp({ create: { width: 32, height: 32, channels: 3, background: color } })
        .png().toFile(join(directory, `${color}.png`));
    }
    await writeFile(join(directory, 'fixtures.json'), JSON.stringify(practices));
    await writeFile(join(directory, 'dashboard-fixtures.json'), JSON.stringify({ appointments, sessions }), { mode: 0o600 });
    const auth = createAuthRouter({
      media: { directory: media },
      passwordReset: { testSend: async (message) => {
        assert.equal(message.to, accounts.reset.email);
        const link = linkFromEmail(message);
        assert.equal(link.origin, origin);
        await writeFile(join(directory, 'reset-link.txt'), link.href, { mode: 0o600 });
      } },
    });
    api = createApp({ auth, serveFrontend: true }).listen(Number(new URL(origin).port), '127.0.0.1');
    await once(api, 'listening');
    demo = createApp({ auth, serveFrontend: true, publicDemo: true }).listen(0, '127.0.0.1');
    await once(demo, 'listening');
    await writeFile(join(directory, 'demo-origin.txt'), `http://127.0.0.1:${demo.address().port}`);
    process.env.DENTAL_E2E_FIXTURES = directory;
    return teardown;
  } catch (error) {
    try {
      await teardown();
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], 'Browser test setup and cleanup failed', { cause: cleanupError });
    }
    throw error;
  }
}
