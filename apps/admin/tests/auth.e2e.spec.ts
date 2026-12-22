import { expect, test } from '@playwright/test';

const SUPER_ADMIN_EMAIL = 'superadmin@akdm.com';
const SUPER_ADMIN_PASSWORD = 'SuperAdminVerify123!';

test.describe('Admin Portal Authentication E2E', () => {
  test('full Super Admin + Admin lifecycle, RBAC, cookies, and responsive checks', async ({
    page,
    context,
  }) => {
    const testEmail = `e2e.admin.${Date.now()}@akdm.com`;
    const newPassword = 'NewE2EAdminPassword123!';

    // 1. Unauthenticated redirect to /login
    await page.goto('/');
    await expect(page).toHaveURL(/\/login/);

    // 2. Responsive check on /login at 320px & 1440px
    await page.setViewportSize({ width: 320, height: 640 });
    const loginOverflow320 = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(loginOverflow320).toBe(false);
    await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();

    await page.setViewportSize({ width: 1440, height: 900 });

    // 3. Super Admin login
    await page.getByLabel('Email address').fill(SUPER_ADMIN_EMAIL);
    await page.locator('#password').fill(SUPER_ADMIN_PASSWORD);
    await page.getByRole('button', { name: 'Sign In' }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText('Welcome back, Super Admin')).toBeVisible();

    // 4. Verify HttpOnly cookies
    const cookies = await context.cookies();
    const accessCookie = cookies.find((c) => c.name === 'akdm_admin_access');
    expect(accessCookie).toBeDefined();
    expect(accessCookie?.httpOnly).toBe(true);
    expect(accessCookie?.sameSite).toBe('Lax');

    // 5. Session restoration on reload
    await page.reload();
    await expect(page.getByText('Welcome back, Super Admin')).toBeVisible();

    // 6. Open Admin Management & create dedicated test Admin
    await page.getByRole('link', { name: 'Admin Management', exact: true }).click();
    await expect(page).toHaveURL(/\/users/);

    await page.getByRole('button', { name: 'Create Admin' }).click();
    await page.getByPlaceholder('Jane Doe').fill('E2E Test Admin');
    await page.getByPlaceholder('jane@akdm.com').fill(testEmail);
    await page
      .getByRole('button', { name: 'Create & Generate Password' })
      .click();

    await expect(
      page.getByText('Temporary Password (Shown Once)'),
    ).toBeVisible();
    const tempPassword = (
      await page.locator('code').first().textContent()
    )?.trim();
    expect(tempPassword).toBeTruthy();

    await page.getByRole('button', { name: 'Done' }).click();
    await expect(page.getByText(testEmail)).toBeVisible();

    // 7. Super Admin logout
    await page.getByRole('button', { name: /Super Admin/i }).click();
    await page.getByRole('button', { name: 'Logout' }).click();
    await expect(page).toHaveURL(/\/login/);

    // 8. Regular Admin logs in with temporary password -> mandatory /change-password
    await page.getByLabel('Email address').fill(testEmail);
    await page.locator('#password').fill(tempPassword!);
    await page.getByRole('button', { name: 'Sign In' }).click();

    await expect(page).toHaveURL(/\/change-password/);
    await expect(page.getByText('Password Change Required')).toBeVisible();

    // Attempt to navigate to / before changing password -> redirected back
    await page.goto('/');
    await expect(page).toHaveURL(/\/change-password/);

    // Change password
    await page.locator('#currentPassword').fill(tempPassword!);
    await page.locator('#newPassword').fill(newPassword);
    await page.locator('#confirmPassword').fill(newPassword);
    await page.getByRole('button', { name: 'Update Password' }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText('Welcome back, E2E Test Admin')).toBeVisible();

    // 9. Regular Admin cannot see Admin Management or access /users
    await expect(
      page.getByRole('link', { name: 'Admin Management' }),
    ).toHaveCount(0);
    await page.goto('/users');
    await expect(page).toHaveURL(/\/$/);

    // 10. Backend authorization check: Regular Admin receives 403 on GET /api/admin/users
    const adminUsersStatus = await page.evaluate(async () => {
      const res = await fetch('http://localhost:4000/api/admin/users', {
        credentials: 'include',
      });
      return res.status;
    });
    expect(adminUsersStatus).toBe(403);

    // 11. Logout & login with new password
    await page.getByRole('button', { name: /E2E Test Admin/i }).click();
    await page.getByRole('button', { name: 'Logout' }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.getByLabel('Email address').fill(testEmail);
    await page.locator('#password').fill(newPassword);
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page).toHaveURL(/\/$/);

    // 12. Responsive viewport checks (375, 768, 1024)
    for (const width of [375, 768, 1024]) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow).toBe(false);
    }
  });
});
