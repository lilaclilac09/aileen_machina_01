import { test, expect } from '@playwright/test';

test('Booth exterior: enlarged display case', async ({ page }) => {
  await page.goto('/tools/photoautomat');
  await expect(page.getByTestId('foto-curtain')).toBeVisible({ timeout: 90_000 });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: '/Users/aileen/.hermes/cache/scratch/booth-exterior-case.png', fullPage: false });
});
