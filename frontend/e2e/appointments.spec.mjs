import { accountMenu, berlinAppointmentTime, expect, login, responseFor, test } from './fixtures.mjs';
import { accounts } from './synthetic.mjs';

function practiceCard(page, title) {
  return page.getByRole('article').filter({ has: page.getByRole('heading', { name: title, exact: true }) });
}

function appointmentRow(page, title) {
  return page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: title, exact: true }) });
}

test('patient filters and pages practices, manages favorites, requests and cancels an appointment', async ({ page, practices }) => {
  await login(page, accounts.patient);
  await page.goto('/praxen');
  await page.getByLabel('Practice name', { exact: true }).fill('Synthetic Search');
  await page.getByLabel('City', { exact: true }).fill('QA Berlin');
  await page.getByLabel('Postal code').fill('54321');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  const pagination = page.getByRole('navigation', { name: 'Search result pages' });
  await expect(pagination.getByText('Page 1 of 2')).toBeVisible();
  await expect(page.getByRole('heading', { name: /^Synthetic Search \d\d$/ })).toHaveCount(20);
  await expect(page.getByRole('heading', { name: /Wrong City|Wrong Zip/ })).toHaveCount(0);
  await pagination.getByRole('button', { name: 'Next' }).click();
  await expect(pagination.getByText('Page 2 of 2')).toBeVisible();
  await expect(page.getByRole('heading', { name: /^Synthetic Search \d\d$/ })).toHaveCount(1);
  const title = 'Synthetic Search 01';
  await page.getByRole('article').filter({ has: page.getByRole('heading', { name: title, exact: true }) })
    .getByRole('link', { name: 'More', exact: true }).click();
  await expect(page).toHaveURL(`/praxis/${practices.search01}`);
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await page.getByTitle('Add to Favorites').click();
  await expect(page.getByTitle('Remove from Favorites')).toBeVisible();

  await page.getByLabel('Date & Time').fill(berlinAppointmentTime());
  await expect(page.getByText(/requires confirmation from the practice/)).toBeVisible();
  await page.getByRole('button', { name: 'Request Appointment' }).click();
  await expect(page.getByText('Appointment requested successfully!')).toBeVisible();
  await accountMenu(page);
  await page.getByRole('link', { name: 'My Appointments' }).click();
  const row = appointmentRow(page, title);
  await expect(row.getByText('Pending', { exact: true })).toBeVisible();
  await row.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('dialog', { name: 'Change appointment status' }).getByRole('button', { name: 'Cancel' }).click();
  await expect(row).toHaveCount(0);
  await page.getByRole('button', { name: 'History' }).click();
  await expect(row.getByText('Cancelled', { exact: true })).toBeVisible();
  await expect(row.getByRole('button', { name: 'Cancel' })).toHaveCount(0);

  await accountMenu(page);
  await page.getByRole('banner').getByRole('link', { name: 'Favorites', exact: true }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  await page.getByRole('dialog', { name: 'Remove favorite' }).getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByText(/No favorites yet/)).toBeVisible();
});

test('dentist navigates owned practices and confirms, declines and cancels incoming requests', async ({ page, practices }) => {
  await login(page, accounts.dentist);
  await expect(page.getByRole('heading', { name: 'My Practices' })).toBeVisible();
  for (const practice of ['Alpha', 'Beta']) {
    const title = `Synthetic ${practice}`;
    await practiceCard(page, title).getByRole('link', { name: 'View practice' }).click();
    await expect(page).toHaveURL(`/dentist-praxen/${practices[practice]}`);
    await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
    await page.getByRole('link', { name: 'Back to overview' }).click();
  }
  await page.getByRole('navigation', { name: 'Dashboard navigation' }).getByRole('link', { name: 'Appointment requests' }).click();
  await expect(page.getByRole('heading', { name: 'Appointment requests' })).toBeVisible();
  const filters = page.getByRole('group', { name: 'Filter appointments' });
  for (const [title, action, status] of [
    ['Synthetic Alpha', 'Confirm', 'Confirmed'],
    ['Synthetic Beta', 'Decline', 'Declined'],
    ['Synthetic Gamma', 'Cancel', 'Cancelled'],
  ]) {
    const row = appointmentRow(page, title);
    await expect(row.getByText('Pending', { exact: true })).toBeVisible();
    await row.getByRole('button', { name: action, exact: true }).click();
    await page.getByRole('dialog', { name: 'Change appointment status' }).getByRole('button', { name: action, exact: true }).click();
    await expect(row).toHaveCount(0);
    await filters.getByRole('button', { name: status, exact: true }).click();
    await expect(row.getByText(status, { exact: true })).toBeVisible();
    await filters.getByRole('button', { name: 'Pending', exact: true }).click();
  }
  const path = `/api/praxen/owned/${practices.search01}`;
  const restricted = responseFor(page, path, 'GET');
  await page.goto(`/dentist-praxen/${practices.search01}`);
  expect((await restricted).status()).toBe(404);
  await expect(page.getByText('No practices found')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Synthetic Search 01' })).toHaveCount(0);
});
