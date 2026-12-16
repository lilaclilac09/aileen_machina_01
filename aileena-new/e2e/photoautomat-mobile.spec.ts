import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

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
