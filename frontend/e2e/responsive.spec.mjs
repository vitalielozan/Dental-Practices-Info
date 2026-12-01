import { berlinAppointmentTime, expect, registerThroughApi, test } from './fixtures.mjs';
import { syntheticAccount } from './synthetic.mjs';

async function assertNoHorizontalOverflow(page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
}

for (const [device, width, height] of [['desktop', 1440, 900], ['tablet', 768, 1024], ['mobile', 390, 844]]) {
  test(`${device} navigation, German and English, authentication and accessible appointment form`, async ({ page, context, practices }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/praxen');
    const header = page.getByRole('navigation').filter({ has: page.getByRole('button', { name: /^(Language|Sprache)$/ }) });
    await header.getByRole('button', { name: 'Language' }).click();
    await header.getByRole('button', { name: /Deutsch/ }).click();
    await expect(header.getByRole('button', { name: 'Sprache' })).toBeVisible();
    if (device === 'mobile') await header.getByRole('button', { name: 'Navigationsmenü' }).click();
    await expect(header.getByRole('link', { name: 'Praxen', exact: true })).toBeVisible();
    await header.getByRole('link', { name: 'Anmelden', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Willkommen zurück' })).toBeVisible();
    await expect(page.locator('form input[type=password]')).toHaveAccessibleName('Passwort');
    await assertNoHorizontalOverflow(page);
    await page.goto('/patient-appointments');
    await expect(page).toHaveURL('/login');

    await page.goto('/praxen');
    await page.getByRole('button', { name: 'Sprache' }).click();
    await page.getByRole('button', { name: /English/ }).click();
    await expect(page.getByRole('button', { name: 'Language' })).toBeVisible();
    await page.goto('/login');
    await expect(page.getByLabel('Email Address')).toBeVisible();
    await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
    await registerThroughApi(context.request, syntheticAccount(`qa-${device}`, `QA ${device}`));
    await page.goto(`/praxis/${practices.search21}`);
    const appointment = page.getByLabel('Date & Time');
    await appointment.fill(berlinAppointmentTime());
    await page.getByRole('button', { name: 'Request Appointment' }).click();
    await expect(page.getByText('Appointment requested successfully!')).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.getByRole('button', { name: 'Language' }).click();
    await page.getByRole('button', { name: /Deutsch/ }).click();
    await expect(page.getByRole('button', { name: 'Sprache' })).toBeVisible();
    await page.goto('/patient-appointments');
    await expect(page.getByRole('heading', { name: 'Meine Termine' })).toBeVisible();
    const list = page.getByRole('listitem').filter({ hasText: 'Synthetic Search 21' });
    await expect(list.getByText('Offen', { exact: true })).toBeVisible();
    await assertNoHorizontalOverflow(page);
  });
}
