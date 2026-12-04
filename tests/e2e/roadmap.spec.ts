import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile, mkdir } from 'node:fs/promises';
import { authEmulatorUrl } from '../fixtures/emulators.js';

async function register(page: Page, label: string) {
  const email =
    `roadmap-browser-${label.replace(/\s/g, '')}-${Date.now()}@example.test`.toLowerCase();
  await page.goto('/register');
  await page.getByLabel('Your name').fill(label);
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('Synthetic-only!2026');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('heading', { name: `Welcome, ${label}.` })).toBeVisible();
  return email;
}
async function addTask(page: Page, index: number, title: string, kind = 'study') {
  await page.getByRole('button', { name: 'Add custom task', exact: true }).click();
  await page.getByLabel(`Task ${index} title`, { exact: true }).fill(title);
  await page.getByLabel(`Task ${index} subject`, { exact: true }).fill('Computer basics');
  await page.getByRole('combobox', { name: `Task ${index} kind`, exact: true }).selectOption(kind);
  await page.getByLabel(`Task ${index} minutes`, { exact: true }).fill(index === 3 ? '10' : '60');
}
test('manual plan persists; approved rescheduling preserves completion; all views, exports and account isolation work', async ({
  page,
}) => {
  await register(page, 'Roadmap Student');
  await page.getByRole('link', { name: 'Study roadmaps', exact: true }).click();
  await page.getByRole('link', { name: 'Create roadmap', exact: true }).click();
  await page.getByRole('combobox', { name: 'Curriculum', exact: true }).selectOption('');
  await page.getByLabel('Roadmap title', { exact: true }).fill('Sustainable computing plan');
  await page
    .getByRole('textbox', { name: 'Learning objective', exact: true })
    .fill('Prepare safely <img src=x onerror="window.bad=1">');
  await page.getByLabel('Starting date', { exact: true }).fill('2028-02-28');
  await page.getByLabel('Target date', { exact: true }).fill('2028-03-05');
  await page.getByLabel('Default study minutes per day', { exact: true }).fill('60');
  await page.getByLabel('Revision minutes', { exact: true }).fill('0');
  await page.getByLabel('Mock practice minutes', { exact: true }).fill('0');
  await addTask(page, 1, 'Read foundations');
  await addTask(page, 2, 'Apply foundations');
  await page
    .getByRole('listbox', { name: 'Task 2 prerequisites', exact: true })
    .selectOption({ label: 'Read foundations' });
  await addTask(page, 3, 'Ready to revise', 'milestone');
  await page
    .getByRole('listbox', { name: 'Task 3 prerequisites', exact: true })
    .selectOption({ label: 'Apply foundations' });
  await page.getByRole('button', { name: 'Preview schedule', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Included work fits your availability' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Save roadmap', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Sustainable computing plan', exact: true }),
  ).toBeVisible();
  const original = page.url();
  await page.getByLabel('Study date', { exact: true }).fill('2028-02-28');
  await page.getByRole('checkbox', { name: 'Complete Read foundations', exact: true }).check();
  await expect(page.getByText('Saving study completion…', { exact: true })).toHaveCount(0);
  await page.reload();
  await page.getByLabel('Study date', { exact: true }).fill('2028-02-28');
  await expect(
    page.getByRole('checkbox', { name: 'Complete Read foundations', exact: true }),
  ).toBeChecked();
  for (const view of ['Calendar', 'Timeline', 'Kanban', 'Subjects', 'Milestones', 'Graph']) {
    await page.getByRole('combobox', { name: 'Roadmap view', exact: true }).selectOption(view);
    if (view === 'Graph') {
      await page.getByRole('button', { name: 'Zoom roadmap in', exact: true }).click();
      await expect(
        page.getByRole('img', { name: 'Subject prerequisite relationships' }),
      ).toBeVisible();
    }
  }
  await page.getByRole('combobox', { name: 'Roadmap view', exact: true }).selectOption('Kanban');
  await mkdir('.local/qa', { recursive: true });
  await page.locator('.roadmap-view').screenshot({ path: '.local/qa/m02-roadmap-desktop.png' });
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export SVG image', exact: true }).click();
  const download = await downloadPromise;
  const svg = await readFile((await download.path())!, 'utf8');
  expect(svg).toContain('Ready to revise');
  expect(svg).toContain('&lt;img');
  expect(svg).not.toContain('<img');
  expect(svg).toContain('2028-02-28');
  await mkdir('.local/qa', { recursive: true });
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.print-roadmap')).toBeVisible();
  expect(
    (await page.pdf({ path: '.local/qa/roadmap-print.pdf', format: 'A4' })).byteLength,
  ).toBeGreaterThan(1000);
  await page.emulateMedia({ media: 'screen' });
  await page.getByRole('link', { name: 'Edit and reschedule', exact: true }).click();
  await page.getByLabel('Target date', { exact: true }).fill('2028-03-15');
  await page.getByLabel('Default study minutes per day', { exact: true }).fill('30');
  await page.getByLabel('Schedule remaining work from', { exact: true }).fill('2028-03-04');
  await page.getByRole('button', { name: 'Generate proposal', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Approve and apply proposal', exact: true }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Cancel', exact: true }).click();
  await page.getByRole('combobox', { name: 'Roadmap view', exact: true }).selectOption('Timeline');
  await expect(page.getByRole('cell', { name: '2028-02-29', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Approve and apply proposal', exact: true }).click();
  await expect(page.getByRole('cell', { name: '2028-03-04', exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: '2028-02-29', exact: true })).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Roadmap view', exact: true }).selectOption('Kanban');
  await expect(
    page.getByRole('checkbox', { name: 'Complete Read foundations', exact: true }),
  ).toBeChecked();
  await page.getByText('Study and scheduling history', { exact: true }).click();
  await expect(page.getByText('rescheduled.availability', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Pause preparation', exact: true }).click();
  await expect(
    page.getByRole('checkbox', { name: 'Complete Apply foundations', exact: true }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Resume preparation', exact: true }).click();
  await page.getByRole('button', { name: 'Duplicate roadmap', exact: true }).click();
  await expect(page).not.toHaveURL(original);
  await expect(
    page.getByRole('heading', { name: 'Copy: Sustainable computing plan', exact: true }),
  ).toBeVisible();
  await page.getByRole('combobox', { name: 'Roadmap view', exact: true }).selectOption('Kanban');
  await expect(
    page.getByRole('checkbox', { name: 'Complete Read foundations', exact: true }),
  ).not.toBeChecked();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByRole('button', { name: 'Archive roadmap', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Edit and reschedule', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await register(page, 'Other Roadmap Student');
  await page.getByRole('link', { name: 'Study roadmaps', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Start with a plan that fits' })).toBeVisible();
  await page.goto(original);
  await expect(page.getByRole('alert')).toContainText('Could not load this roadmap');
});
test('current NSCT planner warns on exclusions and infeasibility; a reordered schedule still needs approval', async ({
  page,
}) => {
  await register(page, 'Source Planner');
  await page.getByRole('link', { name: 'Study roadmaps', exact: true }).click();
  await page.getByRole('link', { name: 'Create roadmap', exact: true }).click();
  await page.getByLabel('Default study minutes per day', { exact: true }).fill('0');
  await page.getByText(/Programming Fundamentals · \d+ source segments/).click();
  await page
    .getByRole('checkbox', { name: 'Exclude: Introduction to problem solving', exact: true })
    .check();
  await page.getByRole('button', { name: 'Preview schedule', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Acknowledge the warning');
  await page
    .getByRole('checkbox', {
      name: 'I understand the source coverage and prerequisite warning.',
      exact: true,
    })
    .check();
  await page.getByRole('button', { name: 'Preview schedule', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Some work could not fit', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Save roadmap', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'My study roadmap', exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Roadmap view', exact: true }).selectOption('Kanban');
  await expect(
    page.getByRole('checkbox', { name: 'Complete Introduction to problem solving', exact: true }),
  ).toBeDisabled();
  const initiallyVisible = await page.locator('.roadmap-kanban article.study-task').count();
  await page.getByRole('button', { name: 'Show 50 more todo tasks', exact: true }).click();
  expect(await page.locator('.roadmap-kanban article.study-task').count()).toBe(
    initiallyVisible + 50,
  );
  await page.getByRole('button', { name: 'Show 50 fewer todo tasks', exact: true }).click();
  await expect(page.locator('.roadmap-kanban article.study-task')).toHaveCount(initiallyVisible);
  await expect(
    page
      .getByRole('region', { name: 'Schedule feasibility' })
      .getByText('1 source topics are explicitly excluded.', { exact: false }),
  ).toBeVisible();
  await page
    .getByRole('button', {
      name: 'Move a brief review of Von-Neumann architecture later',
      exact: true,
    })
    .click();
  await expect(page.getByRole('heading', { name: 'Task order changed locally' })).toBeVisible();
  await page.getByRole('button', { name: 'Propose reordered schedule', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Approve and apply proposal', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Discard reordering', exact: true }).click();
  const from = page.locator('article.study-task').filter({
    has: page.getByRole('heading', { name: 'Introduction to programming', exact: true }),
  });
  const to = page.locator('article.study-task').filter({
    has: page.getByRole('heading', {
      name: 'a brief review of Von-Neumann architecture',
      exact: true,
    }),
  });
  await from.dragTo(to);
  await expect(
    page.getByRole('heading', { name: 'Task order changed locally', exact: true }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByRole('combobox', { name: 'Roadmap view', exact: true }).selectOption('Graph');
  await expect(page.locator('.roadmap-graph path[marker-end]')).toHaveCount(7);
  await page.getByRole('button', { name: 'Computer Architecture', exact: true }).click();
  await page
    .locator('.roadmap-graph')
    .screenshot({ path: '.local/qa/m02-roadmap-mobile-graph.png' });
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});
test('verified students can generate hybrid roadmaps with their saved provider and consent; manual edits keep saved advice', async ({
  page,
  request,
}) => {
  const email = await register(page, 'AI Roadmap Planner');
  const codes = (
    await (
      await request.get(`${authEmulatorUrl}/emulator/v1/projects/demo-competencyprep/oobCodes`)
    ).json()
  ).oobCodes as { email: string; oobCode: string }[];
  const code = codes.find((c) => c.email === email)!;
  expect(code).toBeTruthy();
  await page.goto(`/auth/action?mode=verifyEmail&oobCode=${encodeURIComponent(code.oobCode)}`);
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole('link', { name: 'AI connections', exact: true }).click();
  await page
    .getByRole('combobox', { name: 'AI provider', exact: true })
    .selectOption('qa-provider');
  await page.getByLabel('Model name', { exact: true }).fill('roadmap-fixture-text-v1');
  await page.getByLabel('API key', { exact: true }).fill('synthetic-browser-provider-credential');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Save connection', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Your AI connection has been saved.');
  await page.getByRole('link', { name: 'Study roadmaps', exact: true }).click();
  await page.getByRole('link', { name: 'Create roadmap', exact: true }).click();
  await page.getByLabel('Roadmap title', { exact: true }).fill('Hybrid preparation goal');
  await page.getByRole('combobox', { name: 'Creation mode', exact: true }).selectOption('hybrid');
  await page.getByLabel('Default study minutes per day', { exact: true }).fill('720');
  await page.getByRole('button', { name: 'Preview schedule', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('explicit consent');
  await page.getByRole('checkbox', { name: /I allow my selected AI provider/ }).check();
  await page.getByRole('button', { name: 'Preview schedule', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Schedule preview', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Save roadmap', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Hybrid preparation goal', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Saved AI priority advice', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('qa-provider · roadmap-fixture-text-v1', { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Saved AI priority advice', exact: true }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Edit and reschedule', exact: true }).click();
  await expect(
    page.getByText(
      'Rescheduling reuses the saved AI priorities and makes no new provider request. Create a new roadmap for fresh model advice.',
      { exact: true },
    ),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Generate proposal', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Approve and apply proposal', exact: true }),
  ).toBeVisible();
});
