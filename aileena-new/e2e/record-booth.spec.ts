import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 1180, height: 800 }, video: 'on', hasTouch: true });

test('Photoautomat full flow — enter → allow → promax → swipe → print', async ({ page }) => {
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

  const promax = page.getByTestId('foto-filter-promax');
  await expect(promax).toBeVisible();
  await promax.click();

  await allow.click();
  await expect(page.getByTestId('foto-root')).toHaveAttribute('data-live', 'yes', { timeout: 15_000 });
  await page.waitForFunction(() => {
    const video = document.querySelector('[data-testid="foto-video"]');
    return video instanceof HTMLVideoElement && video.readyState >= 2 && video.videoWidth > 0;
  });

  const slot = page.getByTestId('foto-slot');
  await expect(slot).toBeVisible({ timeout: 20_000 });
  const box = await slot.boundingBox();
  const card = page.getByTestId('foto-card');
  const cardBox = (await card.boundingBox())!;
  const session = await page.context().newCDPSession(page);
  const x = cardBox.x + cardBox.width / 2;
  const y = cardBox.y + cardBox.height / 2;
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let step = 1; step <= 12; step++) {
    const pos = x + (box!.x + box!.width * 0.92 - x) * step / 12;
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: pos, y }] });
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await session.detach();

  const take = page.getByTestId('foto-take');
  await expect(take.or(page.getByTestId('foto-print'))).toBeVisible({ timeout: 90_000 });
  if (await take.isVisible()) await take.click();

  await page.waitForSelector('[data-testid="foto-print"][open]', { timeout: 90_000 });
  await expect(page.getByTestId('foto-print')).toHaveAttribute('data-layout', 'horizontal');
  await page.waitForTimeout(1500);
  await page.getByTestId('foto-copies-2').click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: '/Users/aileen/.hermes/cache/scratch/booth-print-check.png', fullPage: true });
});
