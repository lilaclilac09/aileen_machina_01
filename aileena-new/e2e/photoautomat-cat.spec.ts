import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect, type Page } from '@playwright/test';
import { stripCells } from '../lib/tools/photoautomat';

const ARTIFACT_DIR = process.env.VERIFY_OUT_DIR || '/tmp/photoautomat-cat-sim';

test.use({
  viewport: { width: 390, height: 844 },
});

test.beforeEach(async ({ page }) => {
  mkdirSync(ARTIFACT_DIR, { recursive: true });
  await page.goto('/tools/photoautomat?catSim=1', { waitUntil: 'networkidle' });
  await page.addStyleTag({ content: '[aria-label="Aileena Console"], [aria-label="Browser Use"] { display:none !important }' });
  await expect(page.getByTestId('foto-card')).toBeEnabled();
  await expect(page.getByTestId('foto-cat-toggle')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('foto-filter-auto')).toHaveAttribute('aria-pressed', 'true');
});

async function checkStrip(page: Page, filter: 'bw' | 'y2k', png?: string) {
  const cells = await page.locator('img.foto-sheet').evaluate(async (sheet, { rects, png }) => {
    const img = png ? new Image() : sheet as HTMLImageElement;
    if (png) img.src = `data:image/png;base64,${png}`;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    return rects.map(({ x, y, w, h }) => {
      const data = ctx.getImageData(x, y, w, h).data;
      let pink = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] > data[i + 1] + 42 && data[i + 2] > data[i + 1] + 24) pink++;
      }
      return pink;
    });
  }, { rects: stripCells(), png });
  expect(cells).toHaveLength(4);
  for (const pixels of cells) {
    if (filter === 'y2k') expect(pixels).toBeGreaterThan(1000);
    else expect(pixels).toBeLessThan(50);
  }
}

test('Y2K stays selected through cat auto capture, strip changes and local download', async ({ page }) => {
  test.setTimeout(150_000);
  let posts = 0;
  page.on('request', (req) => {
    if (req.method() === 'POST' && req.url().includes('/photoautomat/moodboard')) posts++;
  });
  const cat = page.getByTestId('foto-cat-toggle');
  const y2k = page.getByTestId('foto-filter-y2k');
  const root = page.getByTestId('foto-root');
  await cat.click();
  await expect(cat).toHaveAttribute('aria-pressed', 'false');
  await y2k.click();
  await expect(y2k).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('foto-cat-sim-jump').click();
  await page.waitForTimeout(1800);
  await expect(root).toHaveAttribute('data-phase', 'ready');
  await expect(root).toHaveAttribute('data-cat-mode', 'off');
  await expect(root).toHaveAttribute('data-filter', 'y2k');
  await page.screenshot({ path: join(ARTIFACT_DIR, 'y2k-before-swipe.png') });
  await cat.click();
  await expect(page.getByTestId('foto-cat-hud')).toContainText('Y2K', { timeout: 60_000 });
  await page.screenshot({ path: join(ARTIFACT_DIR, 'y2k-cat-auto.png') });
  await expect(page.getByTestId('foto-print')).toHaveAttribute('data-print-format', 'strip', { timeout: 60_000 });
  await expect(page.getByTestId('foto-print-modes')).toBeHidden();
  await checkStrip(page, 'y2k');
  await page.screenshot({ path: join(ARTIFACT_DIR, 'y2k-cat-strip.png') });
  for (const [width, height] of [[320, 568], [844, 390], [390, 664], [390, 844]]) {
    await page.setViewportSize({ width, height });
    for (const id of ['foto-download', 'foto-share']) {
      await expect(page.getByTestId(id)).toBeInViewport({ ratio: 0.99 });
    }
    expect(await page.getByTestId('foto-print').evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  }
  await page.evaluate(() => {
    Object.defineProperties(navigator, {
      canShare: { value: ({ files }: ShareData) => files?.[0]?.type === 'image/png' },
      share: { value: async ({ files }: ShareData) => {
        const png = files![0];
        if (document.body.dataset.shared) {
          document.body.dataset.sent = png.name;
          return;
        }
        const data = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.readAsDataURL(png);
        });
        document.body.dataset.shared = data.split(',')[1];
        throw new DOMException('Cancelled', 'AbortError');
      } },
    });
  });
  await page.getByTestId('foto-share').click();
  await expect(page.getByTestId('foto-send')).toBeEnabled();
  await page.screenshot({ path: join(ARTIFACT_DIR, 'share-options.png') });
  await page.getByTestId('foto-send').click();
  await page.waitForFunction(() => !!document.body.dataset.shared);
  await checkStrip(page, 'y2k', await page.evaluate(() => document.body.dataset.shared));
  await expect(page.getByTestId('foto-moodboard-choice')).toBeVisible();
  await page.getByTestId('foto-send').click();
  await expect(page.getByTestId('foto-moodboard-choice')).toBeHidden();
  await expect(page.locator('body')).toHaveAttribute('data-sent', 'photoautomat-strip.png');
  await page.getByTestId('foto-share').click();
  await page.getByTestId('foto-moodboard-pin').click();
  await expect(page.getByTestId('foto-confirm-pin')).toBeVisible();
  await page.getByTestId('foto-moodboard-private').click();
  await page.getByTestId('foto-edit').click();
  await expect(y2k).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('foto-filter-bw').click();
  await checkStrip(page, 'bw');
  await page.screenshot({ path: join(ARTIFACT_DIR, 'y2k-back-to-bw.png'), animations: 'disabled' });
  await y2k.click();
  await page.getByTestId('foto-edit').click();
  const save = page.waitForEvent('download');
  await page.getByTestId('foto-download').click();
  const file = await save;
  expect(file.suggestedFilename()).toBe('photoautomat-strip.png');
  await file.saveAs(join(ARTIFACT_DIR, 'cat-y2k.png'));
  await checkStrip(page, 'y2k', readFileSync(await file.path(), 'base64'));
  expect(posts).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('cat mode B/W auto-capture + opt-in booth moodboard pin end-to-end', async ({ page }) => {
  test.setTimeout(180_000);

  const root = page.getByTestId('foto-root');
  await expect(root).toHaveAttribute('data-cat-sim', 'on', { timeout: 15_000 });
  await expect(root).toHaveAttribute('data-live', 'yes', { timeout: 15_000 });
  await expect(root).toHaveAttribute('data-phase', 'ready', { timeout: 15_000 });

  await expect(page.locator('.foto-preview.is-on')).toBeVisible();

  // 1. Empty desk: wait briefly and verify no false cat trigger
  await page.waitForTimeout(1500);
  await expect(root).toHaveAttribute('data-cat-mode', 'off');
  await expect(root).toHaveAttribute('data-phase', 'ready');
  await expect(page.getByTestId('foto-cat-hud')).toHaveCount(0);

  const jumpBtn = page.getByTestId('foto-cat-sim-jump');
  await expect(jumpBtn).toBeVisible();
  await page.screenshot({ path: join(ARTIFACT_DIR, 'cat-sim-1-empty-desk-390.png') });

  // 2. Trigger: curious cat jumps onto the PC
  await jumpBtn.click();

  // Real COCO-SSD loads and detects the cat -> locks onto B&W + shows monochrome CAT-CAM HUD
  await expect(root).toHaveAttribute('data-cat-mode', 'on', { timeout: 60_000 });
  await expect(root).toHaveAttribute('data-filter', 'bw');
  const catHud = page.getByTestId('foto-cat-hud');
  await expect(catHud).toBeVisible();
  await page.screenshot({ path: join(ARTIFACT_DIR, 'cat-sim-2-cat-detected-bw-390.png') });

  // 3. Auto-capture starts without any manual swipe
  await expect
    .poll(async () => await root.getAttribute('data-phase'), { timeout: 25_000 })
    .toMatch(/^(armed|count|flash|print)$/);
  await page.screenshot({ path: join(ARTIFACT_DIR, 'cat-sim-3-auto-shooting-390.png') });

  // 4. Four B&W shots complete and print as a vertical strip
  const print = page.getByTestId('foto-print');
  await expect(print).toBeVisible({ timeout: 60_000 });
  const sheetImg = print.locator('img.foto-sheet');
  await expect(sheetImg).toBeVisible();
  const sheetBox = await sheetImg.boundingBox();
  expect(sheetBox).toBeTruthy();
  expect(sheetBox!.height).toBeGreaterThan(sheetBox!.width * 1.6);

  // Verify the printed strip is crisp B&W (R ~= G ~= B, no green tint) inside the first photo cell
  const bwStats = await page.evaluate(async () => {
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
    let b = 0;
    const pixels = sample.length / 4;
    for (let i = 0; i < sample.length; i += 4) {
      r += sample[i];
      g += sample[i + 1];
      b += sample[i + 2];
    }
    return { meanR: r / pixels, meanG: g / pixels, meanB: b / pixels };
  });
  expect(bwStats).toBeTruthy();
  expect(Math.abs(bwStats!.meanG - bwStats!.meanR)).toBeLessThan(5);
  expect(Math.abs(bwStats!.meanB - bwStats!.meanR)).toBeLessThan(5);

  // Verify opt-in moodboard choice is shown and private by default (nothing uploaded yet)
  const choice = page.getByTestId('foto-moodboard-choice');
  await expect(choice).toBeHidden();
  await expect(page.getByTestId('foto-share')).toBeInViewport();
  await page.screenshot({ path: join(ARTIFACT_DIR, 'cat-sim-4-bw-strip-optin-390.png') });

  // 5. Local strip download works
  const download = page.waitForEvent('download');
  await page.getByTestId('foto-download').click();
  expect((await download).suggestedFilename()).toBe('photoautomat-strip.png');

  // 5b. Switch to interactive Lenticular Flip Card and drag/tilt across frames
  await page.getByTestId('foto-edit').click();
  await page.getByTestId('foto-mode-lenticular').click();
  const lenticularCard = page.getByTestId('foto-lenticular-card');
  await expect(lenticularCard).toBeVisible();
  await expect(lenticularCard).toHaveAttribute('data-frame', '0');
  await expect(page.getByTestId('foto-mode-lenticular')).toHaveAttribute('aria-selected', 'true');
  await page.screenshot({ path: join(ARTIFACT_DIR, 'cat-sim-4b-lenticular-left-390.png'), animations: 'disabled' });

  const cardBox = await lenticularCard.boundingBox();
  expect(cardBox).toBeTruthy();
  await page.mouse.move(cardBox!.x + cardBox!.width * 0.9, cardBox!.y + cardBox!.height * 0.5);
  await page.mouse.down();
  await page.mouse.up();
  await expect(lenticularCard).toHaveAttribute('data-frame', '3');
  await page.screenshot({ path: join(ARTIFACT_DIR, 'cat-sim-4c-lenticular-right-390.png'), animations: 'disabled' });

  // 5c. Switch to analog Double Exposure print card
  await page.getByTestId('foto-mode-double').click();
  const doubleSheet = page.getByTestId('foto-double-sheet');
  await expect(doubleSheet).toBeVisible();
  await expect(page.getByTestId('foto-mode-double')).toHaveAttribute('aria-selected', 'true');
  await page.screenshot({ path: join(ARTIFACT_DIR, 'cat-sim-4d-double-exposure-390.png'), animations: 'disabled' });

  // Switch back to Strip before pinning to booth
  await page.getByTestId('foto-mode-strip').click();
  await page.getByTestId('foto-edit').click();
  await expect(sheetImg).toBeVisible();

  // 6. Opt in to pin the strip onto the booth moodboard
  const pinResponse = page.waitForResponse(
    (res) => res.url().includes('/api/tools/photoautomat/moodboard') && res.request().method() === 'POST',
  );
  await page.getByTestId('foto-share').click();
  await page.getByTestId('foto-moodboard-pin').click();
  await page.screenshot({ path: join(ARTIFACT_DIR, 'public-confirmation.png'), animations: 'disabled' });
  await page.getByTestId('foto-confirm-pin').click();
  const response = await pinResponse;
  expect(response.status()).toBe(201);
  expect((await response.json()).strip.mode).toBe('cat');
  await expect(choice).toHaveAttribute('data-choice', 'posted');
  await page.screenshot({ path: join(ARTIFACT_DIR, 'cat-sim-5-pinned-moodboard-390.png') });

  // 7. Pins must appear on the mobile exterior without loading WebGL.
  await page.getByTestId('foto-moodboard-view').click();
  const stage = page.getByTestId('foto-stage');
  await expect(stage).toHaveAttribute('data-moodboard-count', /^[1-9]\d*$/);
  await expect(stage.locator('.foto-pins img').first()).toBeVisible();
  await page.getByTestId('foto-booth').evaluate((img: HTMLImageElement) => img.decode());
  await page.screenshot({ path: join(ARTIFACT_DIR, 'cat-sim-6-booth-surface-390.png') });

  // 8. Zero horizontal overflow at 390px
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 2,
  );
  expect(overflow).toBe(false);
});
