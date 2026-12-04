import { authEmulatorUrl } from '../fixtures/emulators.js';
import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir } from 'node:fs/promises';

test('registration, verification, persistence, logout and recovery', async ({ page, request }) => {
  const email = `browser-${Date.now()}@example.test`;
  await page.goto('/');
  await expect(page).toHaveURL(/sign-in/);
  await page.getByRole('link', { name: 'Create an account', exact: true }).click();
  await page.getByLabel('Your name').fill('Mariam Learner');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('Synthetic-only!2026');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Welcome, Mariam Learner.' })).toBeVisible();
  await page.getByRole('link', { name: 'Account & security', exact: true }).first().click();
  await page.getByLabel('Display name').fill('Mariam Updated');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('status')).toContainText('Your profile has been updated.');
  await page.reload();
  await expect(page.getByLabel('Display name')).toHaveValue('Mariam Updated');
  const codesResponse = await request.get(
    `${authEmulatorUrl}/emulator/v1/projects/demo-competencyprep/oobCodes`,
  );
  const codes = (await codesResponse.json()).oobCodes as {
    email: string;
    oobCode: string;
    requestType: string;
  }[];
  const verification = codes.find(
    (item) => item.email === email && item.requestType === 'VERIFY_EMAIL',
  );
  expect(verification).toBeTruthy();
  await page.goto(
    `/auth/action?mode=verifyEmail&oobCode=${encodeURIComponent(verification!.oobCode)}`,
  );
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Welcome, Mariam Updated.' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/sign-in/);
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('WrongPassword!');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByRole('link', { name: 'Forgot password?' }).click();
  await page.getByLabel('Email address').fill(email);
  await page.getByRole('button', { name: 'Send recovery link' }).click();
  await expect(page.getByRole('status')).toContainText('If this email has an account');
  const resetCodes = (
    await (
      await request.get(`${authEmulatorUrl}/emulator/v1/projects/demo-competencyprep/oobCodes`)
    ).json()
  ).oobCodes as typeof codes;
  const reset = resetCodes.find(
    (item) => item.email === email && item.requestType === 'PASSWORD_RESET',
  );
  expect(reset).toBeTruthy();
  await page.goto(`/auth/action?mode=resetPassword&oobCode=${encodeURIComponent(reset!.oobCode)}`);
  await page.getByLabel('New password').fill('Changed-synthetic!2026');
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('Changed-synthetic!2026');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Welcome, Mariam Updated.' })).toBeVisible();
  const violations = (
    await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  ).violations;
  expect(violations).toEqual([]);
  await mkdir('.local/qa', { recursive: true });
  await page.screenshot({ path: '.local/qa/m01-dashboard.png', fullPage: true });
  await page.getByRole('button', { name: 'Use dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.getByRole('link', { name: 'Account & security', exact: true }).first().click();
  await page.getByRole('button', { name: 'Sign out of all sessions' }).click();
  await expect(page).toHaveURL(/sign-in/);
  await page.getByRole('link', { name: 'Create an account', exact: true }).click();
  await page.getByLabel('Your name').fill('Second Student');
  await page.getByLabel('Email address').fill(`second-${Date.now()}@example.test`);
  await page.getByLabel('Password', { exact: true }).fill('Synthetic-only!2026');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Welcome, Second Student.' })).toBeVisible();
  await expect(page.getByText('Mariam Updated', { exact: true })).toHaveCount(0);
});

test('mobile sign-in is keyboard accessible and responsive', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sign-in');
  await page.getByLabel('Email address').focus();
  await page.keyboard.type('mobile@example.test');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Password', { exact: true })).toBeFocused();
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
  await mkdir('.local/qa', { recursive: true });
  await page.screenshot({ path: '.local/qa/m01-mobile-sign-in.png', fullPage: true });
});

test('Google provider uses the local authentication popup', async ({ page }) => {
  await page.goto('/sign-in');
  const popupPromise = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Google', exact: true }).click();
  const popup = await popupPromise;
  await popup.waitForLoadState();
  await expect(popup).toHaveURL(new RegExp('^' + authEmulatorUrl.replaceAll('.', '\\.')));
  await popup.getByRole('button', { name: /add new account/i }).click();
  await popup.getByLabel(/email/i).fill(`google-${Date.now()}@example.test`);
  await popup.getByRole('button', { name: /sign in/i }).click();
  await expect(page.getByRole('heading', { name: /Welcome,/ })).toBeVisible();
});
