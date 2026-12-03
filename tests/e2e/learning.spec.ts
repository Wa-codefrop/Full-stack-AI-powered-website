import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('optional learning preferences persist, can be removed, and stay isolated across accounts; programme curriculum is source-backed', async ({
  page,
}) => {
  await page.goto('/preferences');
  await expect(page).toHaveURL(/sign-in/);
  await page.goto('/register');
  await page.getByLabel('Your name').fill('Learning Student');
  await page.getByLabel('Email address').fill(`learning-browser-${Date.now()}@example.test`);
  await page.getByLabel('Password', { exact: true }).fill('Synthetic-only!2026');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByRole('link', { name: 'Learning preferences', exact: true }).click();
  await expect(page.getByLabel('Learning objectives')).toBeVisible();
  await page.getByRole('link', { name: 'Skip for now', exact: true }).click();
  await expect(page).toHaveURL('/');
  await page.getByRole('link', { name: 'Learning preferences', exact: true }).click();
  await page.getByLabel('NSCT programme').selectOption('SE');
  await page
    .getByLabel('Learning objectives')
    .fill('Prepare for my software engineering examination');
  await page.getByLabel('Target examination date').fill('2028-02-29');
  await page.getByLabel('Available study minutes per day').fill('90');
  await page.getByLabel('Time zone').fill('Asia/Karachi');
  await page.getByRole('group', { name: 'Preferred study days' }).getByLabel('Monday').check();
  await page.getByRole('group', { name: 'Preferred rest days' }).getByLabel('Sunday').check();
  await page.getByRole('button', { name: 'Save preferences', exact: true }).click();
  await expect(page.getByRole('status')).toContainText(
    'Your learning preferences have been saved.',
  );
  await page.reload();
  await expect(page.getByLabel('Learning objectives')).toHaveValue(
    'Prepare for my software engineering examination',
  );
  await expect(page.getByLabel('Available study minutes per day')).toHaveValue('90');
  await expect(page.getByLabel('NSCT programme')).toHaveValue('SE');
  await expect(
    page.getByRole('group', { name: 'Preferred rest days' }).getByLabel('Sunday'),
  ).toBeChecked();
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.getByLabel('Learning objectives').fill('');
  await page.getByRole('button', { name: 'Save preferences', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('saved');
  await page.reload();
  await expect(page.getByLabel('Learning objectives')).toHaveValue('');
  await page.getByRole('link', { name: 'Curriculum library', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Curriculum library' })).toBeVisible();
  await expect(page.getByRole('status')).toContainText('13 of 13 courses');
  await page.getByRole('combobox', { name: 'Programme', exact: true }).selectOption('SE');
  await page.getByText('Software Quality Engineering', { exact: true }).click();
  await expect(page.getByText('Framework p. 55', { exact: false })).toBeVisible();
  await expect(
    page.getByText('CLO-3: Design and execute test plans and test cases', { exact: false }),
  ).toBeVisible();
  await page.getByLabel('Search course content').fill('nonexistent-topic');
  await expect(page.getByRole('status')).toContainText('0 of 13 courses');
  await page.getByLabel('Search course content').fill('');
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await page.goto('/register');
  await page.getByLabel('Your name').fill('Second Learning Student');
  await page.getByLabel('Email address').fill(`learning-second-${Date.now()}@example.test`);
  await page.getByLabel('Password', { exact: true }).fill('Synthetic-only!2026');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByRole('link', { name: 'Learning preferences', exact: true }).click();
  await expect(page.getByLabel('NSCT programme')).toHaveValue('');
  await expect(page.getByLabel('Available study minutes per day')).toHaveValue('');
});
