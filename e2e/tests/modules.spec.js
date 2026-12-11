// @ts-check
const { test, expect } = require('@playwright/test');

// One end-to-end test per module (M1–M8), through the real UI and API.
// Each test leaves the shared seeded database in the state it found it in
// (the teacher unlinked), so the tests can run in any order after the seed.

async function login(page, email, password = 'Demo1234!') {
  await page.goto('/');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

async function signIn(page, email) {
  await login(page, email);
  await expect(page.getByTestId('current-user')).toBeVisible();
}

async function logout(page) {
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
}

async function authHeaders(page) {
  const token = await page.evaluate(() => localStorage.getItem('synora.token'));
  return { Authorization: `Bearer ${token}` };
}

async function localToday(page) {
  return page.evaluate(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
}

test('M1 Login and roles: wrong password, role-specific screens, logout, protected API', async ({ page }) => {
  await login(page, 'parent@synora.test', 'wrong-password');
  await expect(page.getByRole('alert')).toHaveText('Invalid email or password');

  await signIn(page, 'parent@synora.test');
  await expect(page.getByTestId('current-user')).toContainText('parent');
  await expect(page.getByRole('tab', { name: 'Specialists' })).toBeVisible();
  await logout(page);

  await signIn(page, 'therapist@synora.test');
  await expect(page.getByTestId('current-user')).toContainText('specialist');
  await expect(page.getByRole('tab', { name: 'Tasks' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Specialists' })).toHaveCount(0);
  await logout(page);

  await signIn(page, 'child@synora.test');
  await expect(page.getByTestId('current-user')).toContainText('child');
  await expect(page.getByRole('heading', { name: 'My tasks' })).toBeVisible();
  await expect(page.getByRole('tab')).toHaveCount(0);
  await logout(page);

  expect((await page.request.get('/api/auth/me')).status()).toBe(401);
  expect((await page.request.get('/api/children')).status()).toBe(401);
});

test('M2 Linking specialists: unknown email rejected, link, access, unlink with confirmation', async ({ page }) => {
  await signIn(page, 'parent@synora.test');
  await page.getByRole('tab', { name: 'Specialists' }).click();
  await page.getByLabel('Specialist email').fill('nobody@synora.test');
  await page.getByLabel('Specialist type').fill('Teacher');
  await page.getByRole('button', { name: 'Link specialist' }).click();
  await expect(page.getByRole('alert')).toBeVisible();

  await page.getByLabel('Specialist email').fill('teacher@synora.test');
  await page.getByRole('button', { name: 'Link specialist' }).click();
  await expect(page.getByRole('list', { name: 'Linked specialists' })).toContainText('Demo Teacher');
  await logout(page);

  await signIn(page, 'teacher@synora.test');
  await expect(page.getByRole('combobox', { name: 'Child' })).toContainText('Demo Child');
  await logout(page);

  await signIn(page, 'parent@synora.test');
  await page.getByRole('tab', { name: 'Specialists' }).click();
  const row = page.getByRole('listitem').filter({ hasText: 'Demo Teacher' });
  await row.getByRole('button', { name: 'Unlink', exact: true }).click();
  await row.getByRole('button', { name: 'Yes, unlink' }).click();
  await expect(page.getByRole('list', { name: 'Linked specialists' })).not.toContainText('Demo Teacher');
  await logout(page);

  await signIn(page, 'teacher@synora.test');
  await expect(page.getByTestId('no-children')).toBeVisible();
});

test('M3 Weekly schedule: specialist adds an event, parent sees it, child cannot add', async ({ page }) => {
  const title = `M3 event ${Date.now()}`;
  await signIn(page, 'therapist@synora.test');
  await page.getByLabel('Title', { exact: true }).fill(title);
  await page.getByLabel('Date').fill(await localToday(page));
  await page.getByLabel('Time').fill('23:00');
  await page.getByRole('button', { name: 'Add event' }).click();
  await expect(page.getByRole('list', { name: 'Events' })).toContainText(title);
  await logout(page);

  await signIn(page, 'parent@synora.test');
  await expect(page.getByRole('list', { name: 'Events' })).toContainText(title);
  await logout(page);

  await signIn(page, 'child@synora.test');
  await expect(page.getByRole('heading', { name: 'Upcoming events' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add event' })).toHaveCount(0);
});

test('M4 Tasks: parent assigns, child completes, parent sees Completed', async ({ page }) => {
  const title = `M4 task ${Date.now()}`;
  await signIn(page, 'parent@synora.test');
  await page.getByRole('tab', { name: 'Tasks' }).click();
  await page.getByLabel('Task title').fill(title);
  await page.getByLabel('Development area').selectOption('self-care');
  await page.getByLabel('Due date').fill(await localToday(page));
  await page.getByRole('button', { name: 'Assign task' }).click();
  await expect(page.getByTestId('task').filter({ hasText: title }).getByTestId('task-status')).toHaveText('Pending');
  await logout(page);

  await signIn(page, 'child@synora.test');
  await expect(page.getByText('Assign a task')).toHaveCount(0);
  await page.getByRole('button', { name: `Mark "${title}" as done` }).click();
  await expect(page.getByTestId('task').filter({ hasText: title }).getByTestId('task-status')).toHaveText('Completed');
  await logout(page);

  await signIn(page, 'parent@synora.test');
  await page.getByRole('tab', { name: 'Tasks' }).click();
  await expect(page.getByTestId('task').filter({ hasText: title }).getByTestId('task-status')).toHaveText('Completed');
});

test('M5 Specialist entries: author adds and edits, Edited mark, parent reads only, child denied', async ({ page }) => {
  const text = `M5 observation ${Date.now()}`;
  await signIn(page, 'therapist@synora.test');
  await page.getByRole('tab', { name: 'Observations' }).click();
  await page.getByLabel('Observation text').fill(text);
  await page.getByRole('button', { name: 'Add observation', exact: true }).click();
  const row = page.getByTestId('observation').filter({ hasText: text });
  await expect(row).toBeVisible();
  await expect(row).not.toContainText('Edited');
  await row.getByRole('button', { name: 'Edit observation' }).click();
  await page.getByLabel('Observation text').fill(`${text} (revised)`);
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(row).toContainText('Edited');
  await logout(page);

  await signIn(page, 'parent@synora.test');
  await page.getByRole('tab', { name: 'Observations' }).click();
  await expect(page.getByRole('list', { name: 'Observations' })).toContainText(`${text} (revised)`);
  await expect(page.getByRole('button', { name: 'Edit observation' })).toHaveCount(0);
  await logout(page);

  await signIn(page, 'child@synora.test');
  expect((await page.request.get('/api/children/1/observations', { headers: await authHeaders(page) })).status()).toBe(403);
});

test('M6 Documents: upload an image, view and download it; unsupported file rejected; child denied', async ({ page }) => {
  const name = `m6-${Date.now()}.png`;
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==',
    'base64'
  );
  await signIn(page, 'parent@synora.test');
  await page.getByRole('tab', { name: 'Documents', exact: true }).click();

  await page.getByLabel('Document file').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('plain text') });
  await page.getByRole('button', { name: 'Upload document' }).click();
  await expect(page.getByRole('alert')).toContainText('Only PDF, PNG, JPEG, GIF or WebP');

  await page.getByLabel('Document file').setInputFiles({ name, mimeType: 'image/png', buffer: png });
  await page.getByRole('button', { name: 'Upload document' }).click();
  await page.getByRole('button', { name: `View ${name}` }).click();
  await expect(page.getByRole('region', { name: 'Document preview' }).getByRole('img')).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: `Download ${name}` }).click();
  expect((await download).suggestedFilename()).toBe(name);
  await logout(page);

  await signIn(page, 'child@synora.test');
  expect((await page.request.get('/api/children/1/documents', { headers: await authHeaders(page) })).status()).toBe(403);
});

test('M7 Statistics: current week shows completion by area; next week is empty', async ({ page }) => {
  await signIn(page, 'parent@synora.test');
  await page.getByRole('tab', { name: 'Statistics' }).click();
  await expect(page.getByRole('status')).toContainText(/\d+ of \d+ tasks completed \(\d+%\)/);
  await expect(page.getByRole('table')).toContainText('language');
  await page.getByRole('button', { name: 'Next week' }).click();
  await expect(page.getByText('No tasks in this week.')).toBeVisible();
});

test('M8 AI summary: labelled AI-generated, source opens, parent feedback saved, child denied', async ({ page }) => {
  await signIn(page, 'parent@synora.test');
  await page.getByRole('tab', { name: 'AI summary' }).click();
  await page.getByRole('button', { name: 'Generate summary' }).click();
  await expect(page.getByText('AI-generated', { exact: true })).toBeVisible();
  await expect(page.getByTestId('summary-text')).toContainText('Your weekly overview');
  await page.getByRole('link', { name: /^task #/ }).first().click();
  await expect(page.getByRole('region', { name: 'Source record' })).toBeVisible();
  await page.getByRole('button', { name: 'Incorrect', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Feedback saved: incorrect');
  await logout(page);

  await signIn(page, 'child@synora.test');
  const headers = await authHeaders(page);
  const week = await page.evaluate(() => {
    const d = new Date();
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  expect((await page.request.post('/api/children/1/summaries', { headers, data: { weekStart: week } })).status()).toBe(403);
});
