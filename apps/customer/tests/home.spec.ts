import { expect, test } from '@playwright/test';

test('customer landing page renders', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('AKDM Supermarket Storefront')).toBeVisible();
});
