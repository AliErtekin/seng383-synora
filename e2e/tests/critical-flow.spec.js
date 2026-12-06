const { test, expect } = require('@playwright/test');
async function login(page, email) {
  await page.goto('/');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('Demo1234!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByTestId('current-user')).toBeVisible();
}
async function logout(page) {
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
}
async function auth(page) {
  const value = await page.evaluate(() => localStorage.getItem('synora.token'));
  return { Authorization: `Bearer ${value}` };
}
async function currentWeek(page) {
  return page.evaluate(() => {
    const d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
}

// SRS Flow 1: valid token plus a deleted relationship must not retain child access.
test('Flow 1: link, access, unlink and reject the same JWT on all child modules', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Email').fill('parent@synora.test');
  await page.getByLabel('Password').fill('wrong');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toHaveText('Invalid email or password');
  await login(page, 'parent@synora.test');
  await page.getByRole('tab', { name: 'Specialists' }).click();
  await page.getByLabel('Specialist email').fill('teacher@synora.test');
  await page.getByLabel('Specialist type').fill('Teacher');
  await page.getByRole('button', { name: 'Link specialist' }).click();
  await expect(page.getByRole('list', { name: 'Linked specialists' })).toContainText('Demo Teacher');
  await logout(page);
  await login(page, 'teacher@synora.test');
  await expect(page.getByRole('list', { name: 'Events' })).toContainText('Speech therapy session');
  const headers = await auth(page);
  const weekStart = await currentWeek(page);
  expect((await page.request.get('/api/children/1/tasks', { headers })).status()).toBe(200);
  await logout(page);
  await login(page, 'parent@synora.test');
  await page.getByRole('tab', { name: 'Specialists' }).click();
  const row = page.getByRole('listitem').filter({ hasText: 'Demo Teacher' });
  await row.getByRole('button', { name: 'Unlink', exact: true }).click();
  await row.getByRole('button', { name: 'Yes, unlink' }).click();
  await expect(page.getByRole('list', { name: 'Linked specialists' })).not.toContainText('Demo Teacher');
  for (const route of ['tasks', 'observations', 'documents', `stats?weekStart=${weekStart}`, 'summaries/1']) {
    expect((await page.request.get(`/api/children/1/${route}`, { headers })).status()).toBe(403);
  }
  expect((await page.request.post('/api/children/1/summaries', { headers, data: { weekStart } })).status()).toBe(403);
  await logout(page);
  await login(page, 'teacher@synora.test');
  await expect(page.getByTestId('no-children')).toBeVisible();
});

// SRS Flow 2: three users interact with the same persisted task.
test('Flow 2: linked specialist assigns; child completes; specialist sees completed', async ({ page }) => {
  const title = `Draw a circle ${Date.now()}`;
  await login(page, 'therapist@synora.test');
  await page.getByLabel('Title', { exact: true }).fill(`Practice session ${Date.now()}`);
  await page.getByRole('button', { name: 'Add event' }).click();
  await expect(page.getByRole('list', { name: 'Events' })).toContainText('Practice session');
  await page.getByRole('tab', { name: 'Tasks' }).click();
  await page.getByLabel('Task title').fill(title);
  await page.getByLabel('Development area').selectOption('motor');
  const today = await page.evaluate(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  await page.getByLabel('Due date').fill(today);
  await page.getByRole('button', { name: 'Assign task' }).click();
  await expect(page.getByTestId('task').filter({ hasText: title }).getByTestId('task-status')).toHaveText('Pending');
  await logout(page);
  await login(page, 'child@synora.test');
  await expect(page.getByRole('tab')).toHaveCount(0);
  await page.getByRole('button', { name: `Mark "${title}" as done` }).click();
  await expect(page.getByTestId('task').filter({ hasText: title }).getByTestId('task-status')).toHaveText('Completed');
  const headers = await auth(page);
  for (const route of ['observations', 'documents', 'summaries/1']) {
    expect((await page.request.get(`/api/children/1/${route}`, { headers })).status()).toBe(403);
  }
  await logout(page);
  await login(page, 'therapist@synora.test');
  await page.getByRole('tab', { name: 'Tasks' }).click();
  await page.getByLabel('Only tasks I assigned').check();
  await expect(page.getByTestId('task').filter({ hasText: title }).getByTestId('task-status')).toHaveText('Completed');
});

// SRS Flow 3: two roles, two children/weeks in the seed, authenticated sources, durable feedback.
test('Flow 3: role-specific summary is isolated, sources open and parent feedback persists', async ({ page }) => {
  await login(page, 'parent@synora.test');
  await page.getByRole('tab', { name: 'AI summary' }).click();
  await page.getByRole('button', { name: 'Generate summary' }).click();
  await expect(page.getByText('AI-generated', { exact: true })).toBeVisible();
  await expect(page.getByTestId('summary-text')).toContainText('Your weekly overview');
  await expect(page.getByTestId('summary-text')).not.toContainText('PRIVATE_OTHER_FAMILY_TASK');
  await expect(page.getByTestId('summary-text')).not.toContainText('PREVIOUS_WEEK_TASK');
  await page.getByRole('link', { name: /^task #/ }).first().click();
  await expect(page.getByRole('region', { name: 'Source record' })).toBeVisible();
  await page.getByRole('button', { name: 'Helpful', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Feedback saved: helpful');
  const response = await page.request.get('/api/children/1/summaries/1', { headers: await auth(page) });
  expect(response.status()).toBe(200);
  expect((await response.json()).summary.feedback).toBe('helpful');
  await page.getByRole('button', { name: 'Next week' }).click();
  await page.getByRole('button', { name: 'Generate summary' }).click();
  await expect(page.getByTestId('summary-text')).toContainText('No records');
  await logout(page);
  await login(page, 'therapist@synora.test');
  await page.getByRole('tab', { name: 'AI summary' }).click();
  await page.getByRole('button', { name: 'Generate summary' }).click();
  await expect(page.getByTestId('summary-text')).toContainText('Specialist record review');
  await expect(page.getByRole('button', { name: 'Helpful', exact: true })).toHaveCount(0);
  await expect(page.getByTestId('summary-text')).not.toContainText('PRIVATE_OTHER_FAMILY_TASK');
});

test('M5–M7: observation edit mark, image upload/view/download and selected-week statistics', async ({ page }) => {
  const original = `Synthetic observation ${Date.now()}`;
  await login(page, 'therapist@synora.test');
  await page.getByRole('tab', { name: 'Observations' }).click();
  await page.getByLabel('Observation text').fill(original);
  await page.getByRole('button', { name: 'Add observation', exact: true }).click();
  const row = page.getByTestId('observation').filter({ hasText: original });
  await row.getByRole('button', { name: 'Edit observation' }).click();
  await page.getByLabel('Observation text').fill(`${original} updated`);
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(row).toContainText('Edited');
  await logout(page);
  await login(page, 'parent@synora.test');
  await page.getByRole('tab', { name: 'Observations' }).click();
  await expect(page.getByRole('list', { name: 'Observations' })).toContainText(`${original} updated`);
  await expect(page.getByRole('button', { name: 'Edit observation' })).toHaveCount(0);
  await page.getByRole('tab', { name: 'Documents', exact: true }).click();
  const name = `synthetic-${Date.now()}.png`;
  const bytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==', 'base64');
  await page.getByLabel('Document file').setInputFiles({ name, mimeType: 'image/png', buffer: bytes });
  await page.getByRole('button', { name: 'Upload document' }).click();
  await page.getByRole('button', { name: `View ${name}` }).click();
  await expect(page.getByRole('region', { name: 'Document preview' }).getByRole('img')).toBeVisible();
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: `Download ${name}` }).click();
  expect((await pending).suggestedFilename()).toBe(name);
  await page.getByRole('tab', { name: 'Statistics' }).click();
  await expect(page.getByRole('status')).toContainText('tasks completed');
  await expect(page.getByRole('table')).toContainText('language');
  await page.getByRole('button', { name: 'Next week' }).click();
  await expect(page.getByText('No tasks in this week.')).toBeVisible();
});
