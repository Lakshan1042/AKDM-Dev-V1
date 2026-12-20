import { expect, test } from '@playwright/test';

test('admin dashboard placeholder renders', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('AKDM Admin Portal')).toBeVisible();
});
