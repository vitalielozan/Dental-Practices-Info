import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { berlinAppointmentTime, expect, fixturePath, registerThroughApi, responseFor, sessionHeaders, test } from './fixtures.mjs';
import { accounts, origin, password, syntheticAccount } from './synthetic.mjs';

async function dashboardSession(context, key) {
  const fixtures = JSON.parse(await readFile(fixturePath('dashboard-fixtures.json'), 'utf8'));
  const session = fixtures.sessions[key];
  await context.addCookies([session.cookie]);
  return { headers: { ...sessionHeaders, Authorization: `Bearer ${session.token}` }, appointments: fixtures.appointments };
}

function sidebar(page, name = 'Dashboard navigation') {
  return page.getByRole('navigation', { name, exact: true });
}

function card(page, title) {
  return page.getByRole('article').filter({ has: page.getByRole('heading', { name: title, exact: true }) });
}

function row(page, title) {
  return page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: title, exact: true }) });
}

async function confirm(page, action, dialogName = 'Change appointment status') {
  await page.getByRole('dialog', { name: dialogName }).getByRole('button', { name: action, exact: true }).click();
}

async function noOverflow(page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

test('patient metrics, dashboard navigation, appointment filters and archived history come from owned data', async ({ page, context }) => {
  await dashboardSession(context, 'patientOverview');
  await page.goto('/patient-home');
  await expect(page.getByRole('heading', { name: 'Welcome, QA Dashboard Patient', level: 1 })).toBeVisible();
  for (const [label, value] of [
    ['Upcoming requests and appointments', '2'], ['Pending requests', '1'], ['Confirmed appointments', '1'], ['Saved practices', '2'],
  ]) {
    await expect(page.locator('.dash-metric').filter({ hasText: label }).locator('dd')).toHaveText(value);
  }
  await expect(sidebar(page).getByRole('link', { name: 'Overview', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(sidebar(page).getByRole('link', { name: 'Reviews' })).toHaveCount(0);
  await sidebar(page).getByRole('link', { name: 'Appointments', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'My Appointments', level: 1 })).toBeVisible();
  await expect(row(page, 'Synthetic Cedar').getByText('Pending', { exact: true })).toBeVisible();
  await expect(row(page, 'Synthetic Harbor').getByText('Confirmed', { exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('confirmed');
  await expect(row(page, 'Synthetic Cedar')).toHaveCount(0);
  await expect(row(page, 'Synthetic Harbor').getByRole('button', { name: 'Cancel' })).toBeEnabled();
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('');
  await expect(row(page, 'Synthetic Retired').getByText('Archived practice')).toBeVisible();
  await expect(row(page, 'Synthetic Retired').getByText('Completed', { exact: true })).toBeVisible();
  await expect(row(page, 'Synthetic Retired').getByRole('link', { name: 'To Practice' })).toHaveCount(0);
  await expect(row(page, 'Synthetic Cedar').getByRole('button', { name: 'Cancel' })).toHaveCount(0);
  await expect(row(page, 'Synthetic Cedar').getByText('Berlin time')).toBeVisible();
  await page.goto('/dentist-appointments');
  await expect(page).toHaveURL('/');
});

test('patient favorites show real rating, link to practice and allow removal of an archived entry', async ({ page, context, practices }) => {
  await dashboardSession(context, 'patientFavorites');
  await page.goto('/patient-favorites');
  const current = card(page, 'Synthetic Cedar');
  const old = card(page, 'Practice unavailable');
  await expect(current.getByText('5.0 out of 5 · 1 review')).toBeVisible();
  await expect(current.getByRole('link', { name: 'View' })).toHaveAttribute('href', `/praxis/${practices.cedar}`);
  await expect(old.getByText('This practice is no longer available.')).toBeVisible();
  await expect(old.getByRole('link')).toHaveCount(0);
  const remove = old.getByRole('button', { name: 'Remove', exact: true });
  await remove.click();
  const dialog = page.getByRole('dialog', { name: 'Remove favorite' });
  await expect(dialog.getByRole('button', { name: 'Go back' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(remove).toBeFocused();
  await remove.click();
  await confirm(page, 'Remove', 'Remove favorite');
  await expect(page.getByRole('status')).toHaveText('Favorite removed.');
  await expect(old).toHaveCount(0);
  await page.reload();
  await expect(current.getByRole('heading')).toBeVisible();
  await expect(old).toHaveCount(0);
});

test('patient account preferences, password update and session invalidation use real account routes', async ({ page, context }) => {
  const account = syntheticAccount('qa-dashboard-settings', 'QA Settings Patient');
  const original = await registerThroughApi(context.request, account);
  await page.goto('/patient-settings');
  await expect(page.getByRole('heading', { name: 'Account settings', level: 1 })).toBeVisible();
  await expect(page.getByRole('main').getByText(account.email, { exact: true })).toBeVisible();
  await page.getByLabel('Display language').selectOption('de');
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await expect(page.getByRole('heading', { name: 'Kontoeinstellungen', level: 1 })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Anzeigesprache')).toHaveValue('de');
  await page.getByRole('main').getByRole('button', { name: 'Passwort ändern' }).click();
  const dialog = page.getByRole('dialog', { name: 'Passwort ändern' });
  await dialog.getByLabel('Aktuelles Passwort').fill(password);
  await dialog.getByLabel('Neues Passwort', { exact: true }).fill('Synthetic-New!26');
  await dialog.getByLabel('Neues Passwort bestätigen').fill('Synthetic-New!27');
  await dialog.getByRole('button', { name: 'Bestätigen', exact: true }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Passwörter stimmen nicht überein.');
  await dialog.getByLabel('Neues Passwort bestätigen').fill('Synthetic-New!26');
  const updated = responseFor(page, '/api/auth/edit-user', 'PUT');
  await dialog.getByRole('button', { name: 'Bestätigen', exact: true }).click();
  expect((await updated).status()).toBe(200);
  await expect(page).toHaveURL('/login');
  expect((await context.request.get('/api/auth/get-user', { headers: { Authorization: `Bearer ${original.token}` } })).status()).toBe(401);
});

test('account deletion requires confirmation and revokes a synthetic patient session', async ({ page, context }) => {
  const account = await registerThroughApi(context.request, syntheticAccount('qa-dashboard-delete', 'QA Deletion Patient'));
  await page.goto('/patient-settings');
  await page.getByRole('main').getByRole('button', { name: 'Delete Account' }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete Account' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Go back' })).toBeFocused();
  await dialog.getByRole('button', { name: 'Go back' }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole('main').getByRole('button', { name: 'Delete Account' }).click();
  const deleted = responseFor(page, `/api/auth/${account.id}`, 'DELETE');
  await dialog.getByRole('button', { name: 'Delete Account', exact: true }).click();
  expect((await deleted).status()).toBe(200);
  await expect(page).toHaveURL('/');
  await page.goto('/patient-settings');
  await expect(page).toHaveURL('/login');
});

test('dentist views real owned metrics, switches practices and reviews public ratings without moderation actions', async ({ page, context, practices }) => {
  const session = await dashboardSession(context, 'dentistReviews');
  await page.goto('/dentist-dashboard');
  await expect(page.getByRole('heading', { name: 'Welcome, QA Dashboard Dentist', level: 1 })).toBeVisible();
  await expect(page.locator('.dash-metric').filter({ hasText: 'Active practices' }).locator('dd')).toHaveText('2');
  await expect(page.locator('.dash-metric').filter({ hasText: 'Archived practices' }).locator('dd')).toHaveText('1');
  await sidebar(page).getByRole('link', { name: 'Practices', exact: true }).click();
  await card(page, 'Synthetic Cedar').getByRole('link', { name: 'View practice' }).click();
  await expect(page.getByRole('heading', { name: 'Synthetic Cedar', level: 1 })).toBeVisible();
  await expect(sidebar(page).getByRole('link', { name: 'Practices', exact: true })).toHaveAttribute('aria-current', 'location');
  await page.getByRole('combobox', { name: 'Switch practice' }).selectOption(practices.harbor);
  await expect(page.getByRole('heading', { name: 'Synthetic Harbor', level: 1 })).toBeVisible();
  await sidebar(page).getByRole('link', { name: 'Reviews', exact: true }).click();
  await page.getByRole('combobox', { name: 'Practice', exact: true }).selectOption(practices.cedar);
  await expect(page.getByText('Synthetic dashboard review.')).toBeVisible();
  await expect(page.getByText('5 out of 5 · 1 review')).toBeVisible();
  await expect(page.getByRole('main').getByRole('button', { name: /edit|delete/i })).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Practice', exact: true }).selectOption(practices.harbor);
  await expect(page.getByText('This practice has no published reviews.')).toBeVisible();

  const denied = responseFor(page, `/api/praxen/owned/${practices.search21}`, 'GET');
  await page.goto(`/edit-praxis/${practices.search21}`);
  expect((await denied).status()).toBe(404);
  await expect(page.getByRole('alert')).toContainText('The practice could not be loaded.');
  await expect(page.getByRole('button', { name: 'Update Practice' })).toHaveCount(0);
  const list = await context.request.get('/api/appointments/dentist', { headers: session.headers });
  expect(list.status()).toBe(200);
  expect((await list.json()).map(({ _id }) => _id).sort()).toEqual(Object.values(session.appointments).sort());
});

test('dentist filters and sorts requests, completes an eligible visit and recovers from a real concurrent transition', async ({ page, context }) => {
  const { headers, appointments } = await dashboardSession(context, 'dentistManagement');
  await page.goto('/dentist-appointments');
  const filters = page.getByRole('group', { name: 'Filter appointments' });
  await expect(row(page, 'Synthetic Cedar').getByText('Pending', { exact: true })).toBeVisible();
  await filters.getByRole('button', { name: 'Confirmed', exact: true }).click();
  const rows = page.getByRole('list', { name: 'Appointments', exact: true }).getByRole('listitem');
  await expect(rows.first().getByRole('heading')).toHaveText('Synthetic Cedar');
  await page.getByLabel('Sort by date').selectOption('latest');
  await expect(rows.first().getByRole('heading')).toHaveText('Synthetic Harbor');
  await page.getByRole('combobox', { name: 'Practice', exact: true }).selectOption({ label: 'Synthetic Cedar' });
  await expect(rows).toHaveCount(1);
  await row(page, 'Synthetic Cedar').getByRole('button', { name: 'Mark completed' }).click();
  const complete = responseFor(page, `/api/appointments/${appointments.complete}/status`, 'PATCH');
  await confirm(page, 'Mark completed');
  expect((await complete).status()).toBe(200);
  await expect(page.getByRole('status')).toHaveText('Appointment updated to Completed.');
  await filters.getByRole('button', { name: 'Pending', exact: true }).click();
  await row(page, 'Synthetic Cedar').getByRole('button', { name: 'Confirm', exact: true }).click();
  const statusPath = `/api/appointments/${appointments.conflict}/status`;
  const changed = await context.request.patch(statusPath, { headers, data: { fromStatus: 'pending', status: 'declined' } });
  expect(changed.status()).toBe(200);
  const conflict = responseFor(page, statusPath, 'PATCH');
  const refreshed = responseFor(page, '/api/appointments/dentist', 'GET');
  await confirm(page, 'Confirm');
  expect((await conflict).status()).toBe(409);
  expect((await refreshed).status()).toBe(200);
  await expect(page.getByRole('alert')).toHaveText('This appointment has changed. Check its current status.');
  await filters.getByRole('button', { name: 'Declined', exact: true }).click();
  await expect(row(page, 'Synthetic Cedar').getByText('Declined', { exact: true })).toBeVisible();
  await expect(row(page, 'Synthetic Cedar').getByRole('button')).toHaveCount(0);
});

test('dentist creates, edits and archives an owned practice while appointment history remains visible', async ({ page, context, playwright }) => {
  const dentist = await registerThroughApi(context.request, syntheticAccount('qa-dashboard-practice', 'QA Practice Owner', 'dentist'));
  await page.goto('/add-praxis');
  await page.getByLabel('Practice Name').fill('Synthetic Lifecycle');
  await page.getByLabel('Type', { exact: true }).fill('Clinic');
  await page.getByLabel('Location', { exact: true }).fill('QA Düsseldorf');
  await page.getByLabel('Service 1', { exact: true }).fill('Synthetic examination');
  await page.getByLabel('Opens on Monday').fill('08:00');
  await page.getByLabel('Closes on Monday').fill('16:00');
  await page.getByLabel('Street', { exact: true }).fill('QA Street');
  await page.getByLabel('House Number').fill('10');
  await page.getByLabel('ZIP Code').fill('40211');
  await page.getByLabel('City', { exact: true }).fill('QA Düsseldorf');
  await page.getByLabel('Contact Email').fill('qa-practice@example.test');
  await page.getByLabel('Contact Phone').fill('000000000');
  const creating = responseFor(page, '/api/praxen');
  await page.getByRole('button', { name: 'Add Practice', exact: true }).click();
  const created = await creating;
  expect(created.status()).toBe(201);
  const id = (await created.json())._id;
  await expect(page).toHaveURL(`/dentist-praxen/${id}`);
  await page.getByRole('link', { name: 'Edit Practice' }).click();
  await page.getByLabel('Practice Name').fill('Synthetic Lifecycle Edited');
  const updating = responseFor(page, `/api/praxen/${id}`, 'PATCH');
  await page.getByRole('button', { name: 'Update Practice' }).click();
  expect((await updating).status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Synthetic Lifecycle Edited', level: 1 })).toBeVisible();

  await sidebar(page).getByRole('link', { name: 'Account settings', exact: true }).click();
  await expect(page.getByRole('main').getByText('Dentist dashboard', { exact: true })).toBeVisible();
  await page.getByRole('main').getByRole('button', { name: 'Delete Account' }).click();
  const deletion = responseFor(page, `/api/auth/${dentist.id}`, 'DELETE');
  await confirm(page, 'Delete Account', 'Delete Account');
  expect((await deletion).status()).toBe(409);
  const deleteDialog = page.getByRole('dialog', { name: 'Delete Account' });
  await expect(deleteDialog.getByRole('alert')).toHaveText('Archive your active practices before deleting your account.');
  await deleteDialog.getByRole('button', { name: 'Go back' }).click();
  await page.goto(`/dentist-praxen/${id}`);

  const other = await playwright.request.newContext({ baseURL: origin });
  try {
    const patient = await registerThroughApi(other, syntheticAccount('qa-dashboard-archive-patient', 'QA Archive Patient'));
    const headers = { ...sessionHeaders, Authorization: `Bearer ${patient.token}` };
    const booking = await other.post('/api/appointments', { headers, data: { praxisId: id, date: berlinAppointmentTime(10) } });
    expect(booking.status()).toBe(201);
    await page.getByRole('button', { name: 'Archive practice', exact: true }).click();
    const archived = responseFor(page, `/api/praxen/${id}`, 'DELETE');
    await confirm(page, 'Archive practice', 'Archive practice');
    expect((await archived).status()).toBe(200);
    await expect(page).toHaveURL('/dentist-practices');
    await page.getByRole('button', { name: 'Archived', exact: true }).click();
    await card(page, 'Synthetic Lifecycle Edited').getByRole('link', { name: 'View practice' }).click();
    await expect(page.getByRole('heading', { name: 'Synthetic Lifecycle Edited', level: 1 })).toBeVisible();
    await expect(page.getByRole('main').getByRole('link', { name: 'Edit Practice' })).toHaveCount(0);
    expect((await other.get(`/api/praxen/${id}`)).status()).toBe(404);
    const history = await other.get('/api/appointments/me', { headers });
    expect(history.status()).toBe(200);
    expect((await history.json())[0].praxis).toMatchObject({ _id: id, archived: true });
    const ownerHistory = await context.request.get('/api/appointments/dentist', {
      headers: { Authorization: `Bearer ${dentist.token}` },
    });
    expect(ownerHistory.status()).toBe(200);
    expect((await ownerHistory.json())[0].patient).toMatchObject({ fullName: 'QA Archive Patient' });
  } finally {
    await other.dispose();
  }
});

const viewports = [
  ['1920x1080', 1920, 1080], ['desktop', 1440, 900], ['1024x768', 1024, 768],
  ['tablet', 768, 1024], ['mobile', 390, 844], ['360x800', 360, 800],
];

for (const role of ['patient', 'dentist']) {
  test(`${role} dashboard responds at all six sizes and preserves keyboard navigation`, async ({ page, context, practices }) => {
    test.setTimeout(60_000);
    await dashboardSession(context, `${role}Screens`);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const home = role === 'patient' ? '/patient-home' : '/dentist-dashboard';
    const routes = role === 'patient' ? [
      ['appointments', '/patient-appointments', 'My Appointments'], ['favorites', '/patient-favorites', 'Favorites'],
      ['settings', '/patient-settings', 'Account settings'],
    ] : [
      ['appointments', '/dentist-appointments', 'Appointment requests'], ['practice', `/dentist-praxen/${practices.cedar}`, 'Synthetic Cedar'],
      ['create', '/add-praxis', 'Add Practice'], ['reviews', '/dentist-reviews', 'Reviews'],
    ];
    await page.goto(home);
    const heading = page.getByRole('heading', { name: `Welcome, ${accounts[role === 'patient' ? 'dashboardPatient' : 'dashboardDentist'].fullName}`, level: 1 });
    await expect(heading).toBeVisible();
    for (const [device, width, height] of viewports) {
      await page.setViewportSize({ width, height });
      const output = join('dashboard-evidence.local', 'after', device);
      await mkdir(output, { recursive: true });
      await expect(page.getByRole('main')).toHaveCount(1);
      await expect(page.locator('.dash-metric dd').first()).not.toHaveText('—');
      await noOverflow(page);
      if (width < 768) {
        const menu = page.getByRole('button', { name: 'Dashboard menu' });
        await menu.focus();
        await expect(menu).toHaveCSS('outline-style', 'solid');
        await page.keyboard.press('Enter');
        await expect(menu).toHaveAttribute('aria-expanded', 'true');
        await expect(sidebar(page).getByRole('link', { name: 'Overview' })).toBeVisible();
        await noOverflow(page);
        await page.keyboard.press('Escape');
        await expect(menu).toBeFocused();
        await expect(menu).toHaveAttribute('aria-expanded', 'false');
      } else {
        await expect(sidebar(page).getByRole('link', { name: 'Overview' })).toBeVisible();
      }
      await page.screenshot({ path: join(output, `${role}-home.png`), animations: 'disabled' });
      if (['desktop', 'tablet', 'mobile'].includes(device)) {
        for (const [name, path, title] of routes) {
          await page.goto(path);
          await expect(page.getByRole('heading', { name: title, level: 1, exact: true })).toBeVisible();
          if (name === 'appointments') {
            if (role === 'dentist') await page.getByRole('button', { name: 'All statuses', exact: true }).click();
            await expect(page.getByRole('list', { name: 'Appointments', exact: true })).toBeVisible();
          }
          if (name === 'favorites') await expect(card(page, 'Synthetic Cedar').getByRole('heading')).toBeVisible();
          if (name === 'reviews') await expect(page.getByText('Synthetic dashboard review.')).toBeVisible();
          await noOverflow(page);
          await page.screenshot({ path: join(output, `${role}-${name}.png`), animations: 'disabled' });
        }
        await page.goto(home);
        await expect(heading).toBeVisible();
      }
    }
    await page.getByRole('button', { name: 'Language' }).click();
    await page.getByRole('button', { name: 'Deutsch' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await page.getByRole('button', { name: 'Dashboard-Menü' }).click();
    await sidebar(page, 'Dashboard-Navigation').getByRole('link', { name: 'Kontoeinstellungen' }).click();
    await expect(page.getByRole('heading', { name: 'Kontoeinstellungen', level: 1 })).toBeVisible();
    await expect(page.getByLabel('Anzeigesprache')).toHaveValue('de');
    await noOverflow(page);
  });
}
