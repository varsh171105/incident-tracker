import { expect, test } from '@playwright/test';

/**
 * Captures the README screenshots into docs/screenshots/.
 * Run with `npm run screenshots` against a fresh demo server so the sample
 * data is untouched.
 */
const shot = (name) => `docs/screenshots/${name}.png`;

async function openIncident(page, title) {
  await page.goto(`/incidents?search=${encodeURIComponent(title)}`);
  await page.getByRole('link', { name: title }).click();
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  // Park the mouse so no hover styles end up in the images.
  await page.mouse.move(0, 0);
}

test.beforeEach(async ({ page }) => {
  // Stop the "current status" pulse so images are stable.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByPlaceholder('Your name').fill('Varshitha');
});

test('dashboard', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Active incidents by stage' })).toBeVisible();
  await page.screenshot({ path: shot('dashboard'), fullPage: true });
});

test('incident list', async ({ page }) => {
  await page.goto('/incidents?sort=severity');
  await expect(page.getByRole('link', { name: 'Checkout API returning 502 errors' })).toBeVisible();
  await page.screenshot({ path: shot('incident-list') });
});

test('incident detail', async ({ page }) => {
  await openIncident(page, 'Checkout API returning 502 errors');
  await page.screenshot({ path: shot('incident-detail'), fullPage: true });
});

test('changing status', async ({ page }) => {
  await openIncident(page, 'Order confirmation emails delayed by 30+ minutes');
  await page.getByRole('button', { name: /Resolved/ }).click();
  await page.getByRole('button', { name: 'Resolve incident' }).click();
  await expect(page.getByText('Add a resolution note')).toBeVisible();
  await page
    .locator('section', { has: page.getByRole('heading', { name: 'Status' }) })
    .screenshot({ path: shot('status-change') });
});

test('resolved incident', async ({ page }) => {
  await openIncident(page, 'Elevated 5xx rate on mobile API after release 3.2');
  await page.screenshot({ path: shot('resolved-incident'), fullPage: true });
});

test('report form', async ({ page }) => {
  await page.goto('/incidents/new');
  await page.getByLabel('Title').fill('Uploads');
  await page.getByRole('button', { name: 'Report incident' }).click();
  await expect(page.getByText('Fix the highlighted fields and try again.')).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: shot('report-form'), fullPage: true });
});

test('mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.screenshot({ path: shot('mobile-dashboard') });

  await openIncident(page, 'Checkout API returning 502 errors');
  await page.getByRole('heading', { name: 'Status' }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: shot('mobile-detail') });
});
