import { test, expect } from '@playwright/test';

test('Cat auto: local detector locks onto the camera cat', async ({ page }) => {
  await page.goto('/tools/photoautomat');
  const curtain = page.getByTestId('foto-curtain');
  await expect(curtain).toBeVisible({ timeout: 90_000 });
  await curtain.click();
  await expect(page.locator('[data-testid="foto-stage"]')).toHaveAttribute('data-curtain', 'open', { timeout: 15_000 });

  const enter = page.getByTestId('foto-enter');
  await expect(enter).toBeVisible({ timeout: 20_000 });
  await enter.click();

  const allow = page.getByTestId('foto-allow');
  await expect(allow).toBeVisible({ timeout: 20_000 });
  await allow.click();
  await expect(page.getByTestId('foto-root')).toHaveAttribute('data-live', 'yes', { timeout: 15_000 });

  // If the model fails to load (e.g. server not serving the model assets),
  // we should see the new unavailable chip instead of silence.
  const unavailable = page.getByTestId('foto-cat-unavailable');
  const watch = page.getByTestId('foto-cat-watch');

  const deadline = Date.now() + 120_000;
  let locked = false;
  while (Date.now() < deadline) {
    if (await unavailable.isVisible().catch(() => false)) break;
    if (await watch.isVisible().catch(() => false)) {
      const txt = (await watch.textContent()) || '';
      if (/locked/i.test(txt)) { locked = true; break; }
    }
    await page.waitForTimeout(500);
  }
  expect(locked).toBe(true);
});
