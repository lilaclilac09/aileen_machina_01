import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { stripCells } from '../lib/tools/photoautomat';

const output = process.env.VERIFY_OUT_DIR || '/tmp/photoautomat-mobile';
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test.beforeEach(async ({ page }) => {
  mkdirSync(output, { recursive: true });
  await page.goto('/tools/photoautomat', { waitUntil: 'domcontentloaded' });
});

test('landscape keeps the entrance and Cat Auto within reach', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const enter = page.getByTestId('foto-enter');
  await expect(enter).toBeInViewport({ ratio: 1 });
  await enter.tap();
  const cat = page.getByTestId('foto-cat-toggle');
  await expect(cat).toBeInViewport({ ratio: 1 });
  await cat.tap();
  await expect(cat).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('foto-simulate')).toBeInViewport();
});

test('mobile exterior and touch capture work without a 3D scene or camera permission', async ({ page }) => {
  const stage = page.getByTestId('foto-stage');
  const booth = page.getByTestId('foto-booth');
  await expect(booth).toBeInViewport();
  await booth.evaluate((img: HTMLImageElement) => img.decode());
  await expect(stage).toHaveAttribute('data-scene', 'still');
  await expect(stage.locator('canvas')).toHaveCount(0);
  const portrait = stage.getByAltText('Photoautomat · Berlin');
  await portrait.evaluate((img: HTMLImageElement) => img.decode());
  const cat = page.getByTestId('foto-jewel-demo').locator('img');
  const berlinBox = (await portrait.boundingBox())!;
  const catBox = (await cat.boundingBox())!;
  expect(berlinBox.x + berlinBox.width).toBeLessThan(catBox.x);
  await expect(page.getByTestId('foto-enter')).toBeInViewport();
  await page.screenshot({ path: join(output, 'mobile-exterior.png'), scale: 'css' });
  await page.getByTestId('foto-curtain').tap();
  await expect(booth).toHaveAttribute('src', /curtain\.webp$/);
  await page.getByTestId('foto-xray').tap();
  await expect(booth).toHaveAttribute('src', /xray\.webp$/);
  await page.getByTestId('foto-enter').tap();
  await page.getByTestId('foto-filter-y2k').tap();
  await expect(page.getByTestId('foto-cat-toggle')).toHaveAttribute('aria-pressed', 'true');
  await page.screenshot({ path: join(output, 'mobile-cabin.png'), scale: 'css' });
  let requests = 0;
  await page.exposeFunction('onCameraRequest', () => { requests++; });
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        async getUserMedia() {
          await (window as Window & typeof globalThis & { onCameraRequest(): Promise<void> }).onCameraRequest();
          throw new DOMException('Denied', 'NotAllowedError');
        },
      },
    });
  });
  await page.getByTestId('foto-allow').tap();
  await expect(page.getByTestId('foto-root')).toHaveAttribute('data-phase', 'blocked');
  expect(requests).toBe(1);
  await page.getByTestId('foto-simulate').tap();
  await expect(page.getByTestId('foto-print')).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined }));
  await page.getByTestId('foto-share').tap();
  await expect(page.getByTestId('foto-send')).toContainText('Save');
  const saved = page.waitForEvent('download');
  await page.getByTestId('foto-send').tap();
  expect((await saved).suggestedFilename()).toBe('photoautomat-strip.png');
  await page.getByTestId('foto-edit').tap();
  await expect(page.getByTestId('foto-filter-y2k')).toHaveAttribute('aria-pressed', 'true');
  for (const [mode, preview, filename] of [
    ['lenticular', 'foto-lenticular-card', 'photoautomat-lenticular.png'],
    ['double', 'foto-double-sheet', 'photoautomat-double-exposure.png'],
  ]) {
    await page.getByTestId(`foto-mode-${mode}`).tap();
    await expect(page.getByTestId(preview)).toBeVisible();
    const download = page.waitForEvent('download');
    await page.getByTestId('foto-download').tap();
    const file = await download;
    expect(file.suggestedFilename()).toBe(filename);
    expect(await file.failure()).toBeNull();
  }
  await page.getByTestId('foto-again').tap();
  await expect(page.getByTestId('foto-allow')).toBeVisible();
  await page.getByTestId('foto-out').tap();
  await expect(booth).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('Y2K follows a moving sitter and clears the mask when they leave', async ({ page }) => {
  await page.getByTestId('foto-enter').tap();
  await page.getByTestId('foto-cat-toggle').tap();
  await page.getByTestId('foto-filter-y2k').tap();
  // Feed the first booth portrait into the normal mirrored camera path.
  await page.evaluate(async () => {
    const sitter = new Image();
    sitter.src = '/tools/photoautomat/berlin.webp';
    await sitter.decode();
    const camera = document.createElement('canvas');
    camera.width = camera.height = 480;
    const ctx = camera.getContext('2d')!;
    function draw() {
      ctx.fillStyle = '#666';
      ctx.fillRect(0, 0, 480, 480);
      const offset = document.body.dataset.offset;
      if (offset !== 'empty') ctx.drawImage(sitter, 13, 13, 230, 230, Number(offset || 130), 0, 480, 480);
      requestAnimationFrame(draw);
    }
    draw();
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia: async () => camera.captureStream(20) },
    });
  });
  await page.getByTestId('foto-allow').tap();
  const preview = page.getByTestId('foto-preview');
  await expect(preview).toHaveClass(/is-on/);
  // Count saturated pink pixels of the nose heart, away from the fixed frame decorations.
  function findHeart(canvas: HTMLCanvasElement) {
    const pixels = canvas.getContext('2d')!.getImageData(0, 0, 320, 320).data;
    let sum = 0;
    let count = 0;
    for (let y = 170; y < 210; y++) {
      for (let x = 42; x < 265; x++) {
        const i = (y * 320 + x) * 4;
        if (pixels[i] - pixels[i + 1] > 115 && pixels[i + 2] - pixels[i + 1] > 65) {
          sum += x;
          count++;
        }
      }
    }
    return count > 8 ? sum / count : -1;
  }
  const heartX = () => preview.evaluate(findHeart);
  await expect.poll(heartX).toBeGreaterThan(45);
  expect(await heartX()).toBeLessThan(105);
  await page.screenshot({ path: join(output, 'tracking-left.png'), scale: 'css' });
  await page.evaluate(() => { document.body.dataset.offset = '-130'; });
  await expect.poll(heartX).toBeGreaterThan(200);
  await page.screenshot({ path: join(output, 'tracking-right.png'), scale: 'css' });
  await page.evaluate(() => { document.body.dataset.offset = 'empty'; });
  await expect.poll(heartX).toBe(-1);

  // Switch sides after each exposure and check that the print uses four separate detections.
  await page.evaluate(() => {
    document.body.dataset.offset = '130';
    const root = document.querySelector('[data-testid="foto-root"]')!;
    const observer = new MutationObserver(records => {
      if (records.some(record => record.oldValue === 'flash')) {
        document.body.dataset.offset = document.body.dataset.offset === '130' ? '-130' : '130';
      }
    });
    observer.observe(root, { attributes: true, attributeFilter: ['data-phase'], attributeOldValue: true });
  });
  await expect.poll(heartX).toBeGreaterThan(45);
  const card = (await page.getByTestId('foto-card').boundingBox())!;
  await page.mouse.move(card.x + card.width / 2, card.y + card.height / 2);
  await page.mouse.down();
  await page.mouse.move(card.x + 140, card.y + card.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByTestId('foto-print')).toBeVisible({ timeout: 30_000 });
  const saved = page.waitForEvent('download');
  await page.getByTestId('foto-download').tap();
  const file = await saved;
  await file.saveAs(join(output, 'tracking-print.png'));
  const png = readFileSync(await file.path()).toString('base64');
  const frames = await page.evaluateHandle(async ({ png, cells }) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + png;
    await img.decode();
    return cells.map(({ x, y, w, h }) => {
      const frame = document.createElement('canvas');
      frame.width = frame.height = 320;
      frame.getContext('2d')!.drawImage(img, x, y, w, h, 0, 0, 320, 320);
      return frame;
    });
  }, { png, cells: stripCells() });
  for (const index of [0, 1, 2, 3]) {
    const frame = await frames.evaluateHandle((list, i) => list[i], index);
    const x = await frame.evaluate(findHeart);
    expect(x).toBeGreaterThan(index % 2 ? 200 : 45);
    expect(x).toBeLessThan(index % 2 ? 265 : 105);
  }
});

test('music loads only on request and closing removes the player', async ({ page }) => {
  const music = page.getByTestId('foto-sound');
  const player = page.locator('#foto-music iframe');
  await expect(player).toHaveCount(0);
  await music.tap();
  await expect(player).toHaveAttribute('src', /^https:\/\/embed\.music\.apple\.com\/.*\?i=1842356703$/);
  if (process.env.VERIFY_APPLE_MUSIC === '1') {
    const frame = player.contentFrame();
    const play = frame.getByRole('button', { name: /^play$/i });
    await play.tap();
    const pause = frame.getByRole('button', { name: /^pause$/i });
    await expect(pause).toBeVisible();
    await expect(frame.getByText(/^0:0[1-9]$/)).toBeVisible();
    await page.screenshot({ path: join(output, 'music-playing.png'), scale: 'css' });
    await pause.tap();
    await expect(play).toBeVisible();
  }
  await music.tap();
  await expect(player).toHaveCount(0);
  await expect(page.getByTestId('foto-enter')).toBeInViewport();
});

test('bedazzle the sample or a fresh strip and display it privately on the booth', async ({ page }) => {
  const posts: string[] = [];
  page.on('request', request => {
    if (request.method() === 'POST' && request.url().includes('/moodboard')) posts.push(request.url());
  });
  const sample = page.getByTestId('foto-jewel-demo');
  const photo = sample.locator('img');
  const strip = page.getByTestId('foto-jewel-strip');
  const png = () => strip.evaluate((node: HTMLCanvasElement) => node.toDataURL());
  const original = await photo.getAttribute('src');
  await sample.tap();
  const before = await png();
  await strip.tap();
  await expect.poll(png).not.toBe(before);
  const placed = await png();
  const bounds = (await strip.boundingBox())!;
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 40, y + 70, { steps: 8 });
  await page.mouse.up();
  await expect.poll(png).not.toBe(placed);
  await page.getByRole('button', { name: 'Undo' }).tap();
  await expect.poll(png).toBe(placed);
  await page.getByRole('button', { name: 'Undo' }).tap();
  await expect.poll(png).toBe(before);
  await page.getByRole('button', { name: 'Cancel' }).tap();
  await page.getByTestId('foto-enter').tap();
  await page.getByTestId('foto-simulate').tap();
  const edit = page.getByTestId('foto-bedazzle');
  await page.getByTestId('foto-edit').tap({ timeout: 30_000 });
  await edit.tap();
  await page.getByTestId('foto-gem-heart').tap();
  await strip.tap();
  await page.getByRole('button', { name: 'Apply' }).tap();
  await page.getByTestId('foto-filter-y2k').tap();
  await edit.tap();
  await expect(page.getByRole('button', { name: 'Clear' })).toBeEnabled();
  await strip.tap({ position: { x: 40, y: 50 } });
  await page.screenshot({ path: join(output, 'gem-editor.png') });
  const expected = await png();
  await page.getByRole('button', { name: 'Apply' }).tap();
  await page.getByTestId('foto-edit').tap();
  await expect(page.getByTestId('foto-download')).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId('foto-share')).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: join(output, 'decorated-print.png'), scale: 'css' });
  await page.getByTestId('foto-share').tap();
  await page.getByTestId('foto-moodboard-pin').tap();
  await expect(page.getByTestId('foto-confirm-pin')).toBeVisible();
  await page.getByTestId('foto-moodboard-private').tap();
  const download = page.waitForEvent('download');
  await page.getByTestId('foto-download').tap();
  const file = await download;
  expect(file.suggestedFilename()).toBe('photoautomat-strip.png');
  const actual = readFileSync(await file.path()).toString('base64');
  const matches = await page.evaluate(async ({ actual, expected }) => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + actual;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    canvas.getContext('2d')!.drawImage(image, 0, 0);
    return canvas.toDataURL() === expected;
  }, { actual, expected });
  expect(matches).toBe(true);
  await page.getByTestId('foto-edit').tap();
  await edit.tap();
  await page.getByTestId('foto-display-local').tap();
  await expect(photo).not.toHaveAttribute('src', original!);
  await sample.tap();
  await expect.poll(png).toBe(expected);
  await page.getByRole('button', { name: 'Restore sample' }).tap();
  await expect(photo).toHaveAttribute('src', original!);
  expect(posts).toEqual([]);
});
