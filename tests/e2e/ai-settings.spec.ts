import { authEmulatorUrl } from '../fixtures/emulators.js';
import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir } from 'node:fs/promises';

test('AI settings persist, test a compatible model, clear keys and isolate accounts', async ({
  page,
  request,
}) => {
  const email = `ai-settings-${Date.now()}@example.test`;
  await page.goto('/register');
  await page.getByLabel('Your name').fill('AI Settings Student');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('Synthetic-only!2026');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Welcome, AI Settings Student.' })).toBeVisible();
  await page.getByRole('link', { name: 'AI connections', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Save connection' })).toBeDisabled();
  const codes = (
    await (
      await request.get(`${authEmulatorUrl}/emulator/v1/projects/demo-competencyprep/oobCodes`)
    ).json()
  ).oobCodes as { email: string; oobCode: string }[];
  const code = codes.find((item) => item.email === email)!;
  await page.goto(`/auth/action?mode=verifyEmail&oobCode=${encodeURIComponent(code.oobCode)}`);
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole('link', { name: 'AI connections', exact: true }).click();
  await page
    .getByRole('combobox', { name: 'AI provider', exact: true })
    .selectOption('qa-provider');
  await page.getByLabel('API key', { exact: true }).fill('synthetic-unsaved-provider-credential');
  await page.getByRole('checkbox').check();
  await page.getByRole('combobox', { name: 'AI provider', exact: true }).selectOption('openai');
  await expect(page.getByLabel('API key', { exact: true })).toHaveValue('');
  await expect(page.getByRole('checkbox')).not.toBeChecked();
  await page
    .getByRole('combobox', { name: 'AI provider', exact: true })
    .selectOption('qa-provider');
  await page.getByLabel('Model name', { exact: true }).fill('any-vendor/text-model-v1');
  await page.getByLabel('API key', { exact: true }).fill('synthetic-browser-provider-credential');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Save connection' }).click();
  await expect(page.getByRole('status')).toContainText('Your AI connection has been saved.');
  await expect(page.getByLabel('API key', { exact: true })).toHaveValue('');
  await page.reload();
  await expect(page.getByLabel('Model name', { exact: true })).toHaveValue(
    'any-vendor/text-model-v1',
  );
  await expect(page.getByRole('combobox', { name: 'AI provider', exact: true })).toHaveValue(
    'qa-provider',
  );
  await page.getByRole('button', { name: 'Test connection' }).click();
  await expect(page.getByRole('status')).toContainText('Connection successful.');
  await expect(page.getByText('Tested successfully', { exact: true })).toBeVisible();
  expect(
    await page.evaluate(() =>
      JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }),
    ),
  ).not.toContain('synthetic-browser-provider-credential');
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
  await mkdir('.local/qa', { recursive: true });
  await page.screenshot({ path: '.local/qa/ai-connections-desktop.png', fullPage: true });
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
  await page.screenshot({ path: '.local/qa/ai-connections-mobile.png', fullPage: true });
  await page.getByRole('button', { name: 'Disconnect and delete key' }).click();
  await expect(page.getByText('No AI provider connected.', { exact: false })).toBeVisible();
  await page.reload();
  await expect(page.getByText('No AI provider connected.', { exact: false })).toBeVisible();
  await page
    .getByRole('combobox', { name: 'AI provider', exact: true })
    .selectOption('qa-provider');
  await page.getByLabel('Model name', { exact: true }).fill('different-model');
  await page.getByLabel('API key', { exact: true }).fill('synthetic-browser-provider-credential');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Save connection' }).click();
  await expect(page.getByRole('status')).toContainText('Your AI connection has been saved.');
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await page.goto('/register');
  await page.getByLabel('Your name').fill('Other AI Student');
  await page.getByLabel('Email address').fill(`other-ai-${Date.now()}@example.test`);
  await page.getByLabel('Password', { exact: true }).fill('Synthetic-only!2026');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Welcome, Other AI Student.' })).toBeVisible();
  await page.getByRole('link', { name: 'AI connections', exact: true }).click();
  await expect(page.getByText('No AI provider connected.', { exact: false })).toBeVisible();
  await expect(page.getByLabel('Model name', { exact: true })).toHaveValue('');
});
