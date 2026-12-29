import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect } from '@playwright/test';

const ARTIFACT_DIR = process.env.VERIFY_OUT_DIR || '/tmp/photoautomat-cat-sim';

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  permissions: ['camera'],
  launchOptions: {
    args: [
      '--autoplay-policy=no-user-gesture-required',
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
    ],
  },
});

test('tools hub lists Photoautomat; allow camera then swipe to a local strip', async ({ page }) => {
  test.setTimeout(180_000);
  mkdirSync(ARTIFACT_DIR, { recursive: true });
  async function dismissOverlays() {
    await page.evaluate(() => {
      document.querySelectorAll('[aria-label="Aileena Console"], [aria-label="Browser Use"]').forEach((node) => {
        if (node instanceof HTMLElement) node.style.display = 'none';
      });
    });
  }

  await page.goto('/tools', { waitUntil: 'domcontentloaded' });
  await dismissOverlays();
  const card = page.getByTestId('tools-card-photoautomat');
  await expect(card).toBeVisible();

  await page.goto('/tools/photoautomat', { waitUntil: 'networkidle' });
  await dismissOverlays();
  // With WebGL the booth opens on the street; without it, straight onto the cabin.
  const stage = page.getByTestId('foto-stage');
  const enter = page.getByTestId('foto-enter');
  await expect(enter.or(page.getByTestId('foto-allow'))).toBeVisible({ timeout: 20_000 });
  if (await enter.isVisible()) {
    await page.getByTestId('foto-curtain').click();
    await expect(stage).toHaveAttribute('data-curtain', 'open', { timeout: 15_000 });
    await enter.click();
  }
  await expect(page.getByTestId('foto-cabin')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('foto-sit')).toBeVisible();
  await expect(page.getByTestId('foto-vibrate')).toBeVisible();
  const allow = page.getByTestId('foto-allow');
  await expect(allow).toBeVisible();
  await expect(allow).toContainText(/gentle tap/i);
  await expect(allow).toContainText(/allow camera/i);
  await expect(allow).toHaveCSS('color', 'rgb(79, 66, 55)');
  await expect(page.locator('.foto-sit-copy')).toHaveCSS('font-style', 'italic');
  const y2k = page.getByTestId('foto-filter-y2k');
  await page.getByTestId('foto-cat-toggle').click();
  await y2k.click();
  await expect(y2k).toHaveAttribute('aria-pressed', 'true');
  await page.screenshot({ path: join(ARTIFACT_DIR, 'y2k-before-start.png'), animations: 'disabled' });
  await allow.click();
  await expect(page.getByTestId('foto-root')).toHaveAttribute('data-live', 'yes', { timeout: 15_000 });
  await page.waitForFunction(() => {
    const video = document.querySelector('[data-testid="foto-video"]');
    return video instanceof HTMLVideoElement && video.readyState >= 2 && video.videoWidth > 0;
  });
  await expect(page.getByTestId('foto-slot')).toBeVisible();
  await expect(page.getByTestId('foto-cat-toggle')).toHaveAttribute('aria-pressed', 'false');
  await expect(y2k).toHaveAttribute('aria-pressed', 'true');
  await page.screenshot({ path: join(ARTIFACT_DIR, 'y2k-camera-swipe.png') });

  const slot = page.getByTestId('foto-slot');
  const swipe = page.getByTestId('foto-card');
  const box = await slot.boundingBox();
  expect(box).toBeTruthy();
  const cardBox = (await swipe.boundingBox())!;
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

  // On the street the strip waits in the slot until it is taken; without WebGL it prints flat.
  const take = page.getByTestId('foto-take');
  await expect(take.or(page.getByTestId('foto-print'))).toBeVisible({ timeout: 90_000 });
  if (await take.isVisible()) {
    await take.click();
    await expect(stage).toHaveAttribute('data-strip', 'held');
  } else {
    const sheetBox = await page.getByTestId('foto-print').locator('img.foto-sheet').boundingBox();
    expect(sheetBox).toBeTruthy();
    expect(sheetBox!.width).toBeGreaterThan(sheetBox!.height * 2.5); // horizontal strip print
  }
  await expect(page.getByTestId('foto-download')).toBeVisible();
  await page.getByTestId('foto-edit').click();
  await expect(y2k).toHaveAttribute('aria-pressed', 'true');
  // Let the strip finish its lift and the on-demand WebGL renderer go idle.
  await page.waitForTimeout(1600);
  await page.screenshot({ path: join(ARTIFACT_DIR, 'camera-print-choice.png') });
  await page.getByTestId('foto-filter-bw').click();
  await expect(page.getByTestId('foto-root')).toHaveAttribute('data-filter', 'bw');
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(ARTIFACT_DIR, 'camera-print-bw.png'), animations: 'disabled' });
  await y2k.click();
  await expect(page.getByTestId('foto-root')).toHaveAttribute('data-filter', 'y2k');
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(ARTIFACT_DIR, 'camera-print-y2k.png'), animations: 'disabled' });
  const download = page.waitForEvent('download');
  await page.getByTestId('foto-download').click();
  expect((await download).suggestedFilename()).toBe('photoautomat-strip.png');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  expect(overflow).toBe(false);
});
