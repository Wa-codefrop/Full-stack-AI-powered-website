import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir } from 'node:fs/promises';

test('new NSCT pattern shows two parts and programme-specific courses accessibly', async ({
  page,
}) => {
  await page.goto('/exam-pattern');
  await expect(page).toHaveURL(/sign-in/);
  await page.goto('/register');
  await page.getByLabel('Your name').fill('Pattern Student');
  await page.getByLabel('Email address').fill(`pattern-${Date.now()}@example.test`);
  await page.getByLabel('Password', { exact: true }).fill('Synthetic-only!2026');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Welcome, Pattern Student.' })).toBeVisible();
  await page.getByRole('link', { name: 'Test pattern', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'NSCT 2027 test pattern' })).toBeVisible();
  await expect(page.getByText(/Approximately 50–70 MCQs/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Part A · 120 minutes' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Part B · 30 minutes' })).toBeVisible();
  await expect(
    page.getByRole('list', { name: 'Computing Core courses' }).getByRole('listitem'),
  ).toHaveCount(10);
  await page.getByRole('combobox', { name: 'Explore programme courses' }).selectOption('CS');
  await expect(
    page.getByRole('list', { name: 'CS domain courses' }).getByRole('listitem'),
  ).toHaveCount(3);
  await expect(page.getByRole('list', { name: 'CS domain courses' })).toContainText(
    'Theory of Automata & Formal Languages',
  );
  await page.getByRole('combobox', { name: 'Explore programme courses' }).selectOption('SE');
  await expect(page.getByRole('list', { name: 'SE domain courses' })).toContainText(
    'Software Requirement Engineering',
  );
  await expect(page.getByRole('table')).toContainText('Prompt craft and verifiability');
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
  await mkdir('.local/qa', { recursive: true });
  await page.screenshot({ path: '.local/qa/nsct-pattern-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.screenshot({ path: '.local/qa/nsct-pattern-mobile.png', fullPage: true });
});
