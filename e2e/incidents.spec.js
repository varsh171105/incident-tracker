import { expect, test } from '@playwright/test';

// Unique titles keep tests independent of the sample data and of each other.
const unique = (label) => `${label} ${Date.now().toString(36)}`;

/** Creates an incident through the API (faster than the UI when it is not what we test). */
async function createIncidentViaApi(request, overrides = {}) {
  const response = await request.post('/api/incidents', {
    data: {
      title: unique('API created incident'),
      description: 'Created by the end-to-end test suite.',
      severity: 'medium',
      service: 'e2e-service',
      reportedBy: 'E2E',
      ...overrides,
    },
  });
  expect(response.status()).toBe(201);
  return (await response.json()).data;
}

test('report an incident and take it from open to resolved', async ({ page }) => {
  const title = unique('Image uploads failing');

  await page.goto('/');
  await page.getByPlaceholder('Your name').fill('E2E Tester');
  await page.getByRole('link', { name: 'Report incident' }).click();

  // Report it
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Affected service').fill('media-service');
  await page.getByText('SEV2').click();
  await page
    .getByLabel('What is happening?')
    .fill('Uploads over 1 MB fail with HTTP 413 since the ingress change.');
  await expect(page.getByLabel('Reported by')).toHaveValue('E2E Tester'); // prefilled
  await page.getByRole('button', { name: 'Report incident' }).click();

  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  await expect(page.getByText('Incident reported.')).toBeVisible();

  // Open -> Investigating, with a note
  await page.getByRole('button', { name: /Investigating/ }).click();
  await page.getByLabel(/^Note/).fill('Checking ingress logs');
  await page.getByRole('button', { name: 'Move to Investigating' }).click();
  const timeline = page.locator('section', {
    has: page.getByRole('heading', { name: 'Timeline' }),
  });
  await expect(timeline.getByText('Checking ingress logs')).toBeVisible();
  await expect(timeline.getByText('E2E Tester').last()).toBeVisible();

  // Post an update
  await page.getByLabel('Post an update').fill('Body size limit was lowered to 1m.');
  await page.getByRole('button', { name: 'Post update' }).click();
  await expect(timeline.getByText('Body size limit was lowered to 1m.')).toBeVisible();

  // Resolving needs a note
  await page.getByRole('button', { name: /Resolved/ }).click();
  await page.getByRole('button', { name: 'Resolve incident' }).click();
  await expect(page.getByText('Add a resolution note')).toBeVisible();

  await page.getByLabel(/Resolution note/).fill('Raised the limit back to 10m.');
  await page.getByRole('button', { name: 'Resolve incident' }).click();
  await expect(page.getByRole('heading', { name: 'Resolution' })).toBeVisible();
  await expect(page.locator('[aria-current="step"]')).toContainText('Resolved');

  // It now shows in the resolved list
  await page.goto(`/incidents?status=resolved&search=${encodeURIComponent(title)}`);
  await expect(page.getByRole('link', { name: title })).toBeVisible();
});

test('the report form explains what is missing', async ({ page }) => {
  await page.goto('/incidents/new');
  await page.getByRole('button', { name: 'Report incident' }).click();

  await expect(page.getByText('Fix the highlighted fields and try again.')).toBeVisible();
  await expect(page.getByText('Name the affected service')).toBeVisible();
  await expect(page.getByText('Choose a severity')).toBeVisible();
  await expect(page).toHaveURL(/\/incidents\/new$/); // nothing was created
});

test('filters are applied from the URL and can be cleared', async ({ page }) => {
  await page.goto('/incidents?severity=critical');

  const rows = page.locator('main li');
  await expect(rows.first()).toBeVisible();
  for (const row of await rows.all()) {
    await expect(row.getByText('SEV1')).toBeVisible();
  }

  await page.getByRole('button', { name: 'Clear filters' }).first().click();
  await expect(page).toHaveURL(/\/incidents$/);
});

test('search narrows the list as you type', async ({ page, request }) => {
  const incident = await createIncidentViaApi(request, { title: unique('Searchable incident') });

  await page.goto('/incidents');
  await page.getByLabel('Search').fill(incident.title);

  await expect(page).toHaveURL(/search=/);
  await expect(page.getByRole('link', { name: incident.title })).toBeVisible();
  await expect(page.getByText(/Page 1 of 1 · 1 incident$/)).toBeVisible();
});

test('the API refuses a status change the workflow does not allow', async ({ request }) => {
  const incident = await createIncidentViaApi(request);
  const response = await request.patch(`/api/incidents/${incident.id}/status`, {
    data: { status: 'monitoring' },
  });
  expect(response.status()).toBe(409);
  expect((await response.json()).error.message).toContain('Allowed next statuses');
});

test('delete an incident after confirming', async ({ page, request }) => {
  const incident = await createIncidentViaApi(request, { title: unique('Incident to delete') });

  await page.goto(`/incidents/${incident.id}`);
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('button', { name: 'Delete incident' }).click();

  await expect(page).toHaveURL(/\/incidents$/);
  await expect(page.getByText(`Deleted “${incident.title}”.`)).toBeVisible();

  await page.goto(`/incidents/${incident.id}`);
  await expect(page.getByText('This incident doesn’t exist.')).toBeVisible();
});

test('the dashboard summarises active incidents', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/need attention|All clear/);
  await expect(page.getByRole('heading', { name: 'Active incidents by stage' })).toBeVisible();
});
