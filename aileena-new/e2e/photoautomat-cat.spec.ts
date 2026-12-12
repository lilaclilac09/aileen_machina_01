import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect } from '@playwright/test';

const ARTIFACT_DIR = process.env.VERIFY_OUT_DIR || '/tmp/photoautomat-cat-sim';

test.use({
  viewport: { width: 390, height: 844 },
  launchOptions: {
    args: ['--autoplay-policy=no-user-gesture-required'],
  },
});

test('cat mode test simulation: empty desk stays idle, cat jump auto-triggers IR capture and prints 4-shot strip', async ({
  page,
}) => {
  test.setTimeout(180_000);
  mkdirSync(ARTIFACT_DIR, { recursive: true });

  async function dismissOverlays() {
    await page.evaluate(() => {
      document
        .querySelectorAll('[aria-label="Aileena Console"], [aria-label="Browser Use"]')
        .forEach((node) => {
          if (node instanceof HTMLElement) node.style.display = 'none';
        });
    });
  }

  await page.goto('/tools/photoautomat?catSim=1', { waitUntil: 'networkidle' });
  await dismissOverlays();

  const root = page.getByTestId('foto-root');
  await expect(root).toHaveAttribute('data-cat-sim', 'on', { timeout: 15_000 });
  await expect(root).toHaveAttribute('data-live', 'yes', { timeout: 15_000 });
  await expect(root).toHaveAttribute('data-phase', 'ready', { timeout: 15_000 });

  await page.waitForFunction(() => {
    const video = document.querySelector('[data-testid="foto-video"]');
    return video instanceof HTMLVideoElement && video.readyState >= 2 && video.videoWidth > 0;
  });

  // 1. Empty desk: wait briefly and verify no false cat trigger
  await page.waitForTimeout(1500);
  await expect(root).toHaveAttribute('data-cat-mode', 'off');
  await expect(root).toHaveAttribute('data-phase', 'ready');
  await expect(page.getByTestId('foto-ir-hud')).toHaveCount(0);

  const jumpBtn = page.getByTestId('foto-cat-sim-jump');
  await expect(jumpBtn).toBeVisible();
  await page.screenshot({ path: join(ARTIFACT_DIR, 'cat-sim-1-empty-desk-390.png') });

  // 2. Trigger: cat jumps onto the PC
  await jumpBtn.click();

  // Real COCO-SSD loads and detects the cat -> switches to infrared + shows IR HUD + CAT % box
  await expect(root).toHaveAttribute('data-cat-mode', 'on', { timeout: 60_000 });
  await expect(root).toHaveAttribute('data-filter', 'infrared');
  const irHud = page.getByTestId('foto-ir-hud');
  await expect(irHud).toBeVisible();
  await page.screenshot({ path: join(ARTIFACT_DIR, 'cat-sim-2-cat-detected-ir-390.png') });

  // 3. Auto-capture starts without any manual swipe
  await expect
    .poll(async () => await root.getAttribute('data-phase'), { timeout: 25_000 })
    .toMatch(/^(armed|count|flash|print)$/);
  await page.screenshot({ path: join(ARTIFACT_DIR, 'cat-sim-3-auto-shooting-390.png') });

  // 4. Four IR shots complete and print as a vertical strip
  const print = page.getByTestId('foto-print');
  await expect(print).toBeVisible({ timeout: 60_000 });
  const sheetImg = print.locator('img.foto-sheet');
  await expect(sheetImg).toBeVisible();
  const sheetBox = await sheetImg.boundingBox();
  expect(sheetBox).toBeTruthy();
  expect(sheetBox!.height).toBeGreaterThan(sheetBox!.width * 1.6);

  // Verify the printed strip actually has IR phosphor green tint (G > R) inside the first photo cell
  const irTint = await page.evaluate(async () => {
    const img = document.querySelector('img.foto-sheet');
    if (!(img instanceof HTMLImageElement)) return null;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    const sample = ctx.getImageData(
      Math.floor(canvas.width * 0.25),
      Math.floor(canvas.height * 0.1),
      Math.floor(canvas.width * 0.5),
      Math.floor(canvas.height * 0.12),
    ).data;
    let r = 0;
    let g = 0;
    const pixels = sample.length / 4;
    for (let i = 0; i < sample.length; i += 4) {
      r += sample[i];
      g += sample[i + 1];
    }
    return { meanR: r / pixels, meanG: g / pixels };
  });
  expect(irTint).toBeTruthy();
  expect(irTint!.meanG).toBeGreaterThan(irTint!.meanR + 15);

  await page.screenshot({ path: join(ARTIFACT_DIR, 'cat-sim-4-ir-strip-390.png') });

  // 5. Local strip download works
  const download = page.waitForEvent('download');
  await page.getByTestId('foto-download').click();
  expect((await download).suggestedFilename()).toBe('photoautomat-strip.png');

  // 6. Zero horizontal overflow at 390px
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 2,
  );
  expect(overflow).toBe(false);
});
