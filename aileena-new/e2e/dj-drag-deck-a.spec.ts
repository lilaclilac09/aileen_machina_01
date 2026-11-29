import { test, expect, type Locator } from '@playwright/test';

test.use({ viewport: { width: 1440, height: 1600 } });

async function mouseDrag(page: import('@playwright/test').Page, source: Locator, target: Locator) {
  await source.scrollIntoViewIfNeeded();
  await target.scrollIntoViewIfNeeded();
  const sb = await source.boundingBox();
  const db = await target.boundingBox();
  if (!sb || !db) throw new Error('missing drag boxes');
  await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2);
  await page.mouse.down();
  await page.mouse.move(db.x + db.width / 2, db.y + db.height / 2, { steps: 24 });
  await page.mouse.up();
}

async function firstOtherCard(page: import('@playwright/test').Page, deckTitle: Locator) {
  const beforeId = (await deckTitle.getAttribute('data-track-id')) || '';
  const cards = page.getByTestId('dj-carousel-card');
  await expect(cards.first()).toBeVisible({ timeout: 20_000 });
  const n = await cards.count();
  for (let i = 0; i < n; i++) {
    const c = cards.nth(i);
    if (!(await c.isVisible())) continue;
    const id = (await c.getAttribute('data-track-id')) || '';
    if (id && id !== beforeId) return c;
  }
  throw new Error('no other carousel card');
}

test.describe('DJ drag CD → plate', () => {
  test('dragging a carousel CD onto Deck A loads that track', async ({ page }) => {
    await page.goto('/sound', { waitUntil: 'domcontentloaded' });
    const deckTitle = page.getByTestId('dj-deck-a-title');
    await expect(deckTitle).toBeVisible();
    const source = await firstOtherCard(page, deckTitle);
    const sourceId = (await source.getAttribute('data-track-id')) || '';
    const sourceTitle = (await source.getAttribute('data-track-title')) || '';
    expect(sourceId).toBeTruthy();

    await mouseDrag(page, source, page.getByTestId('dj-deck-a-drop'));

    await expect
      .poll(async () => (await deckTitle.getAttribute('data-track-id')) || '', { timeout: 8_000 })
      .toBe(sourceId);
    if (sourceTitle) {
      expect((await deckTitle.textContent())?.toLowerCase() || '').toContain(
        sourceTitle.slice(0, 8).toLowerCase(),
      );
    }
  });

  test('dragging a carousel CD onto Deck B loads that track', async ({ page }) => {
    await page.goto('/sound', { waitUntil: 'domcontentloaded' });
    const deckTitle = page.getByTestId('dj-deck-b-title');
    await expect(deckTitle).toBeVisible();
    const source = await firstOtherCard(page, deckTitle);
    const sourceId = (await source.getAttribute('data-track-id')) || '';
    expect(sourceId).toBeTruthy();

    await mouseDrag(page, source, page.getByTestId('dj-deck-b-drop'));

    await expect
      .poll(async () => (await deckTitle.getAttribute('data-track-id')) || '', { timeout: 8_000 })
      .toBe(sourceId);
  });
});

test.describe('DJ knob ticks', () => {
  test('clicking a scale tick jumps the HI knob to that value', async ({ page }) => {
    await page.goto('/sound', { waitUntil: 'domcontentloaded' });
    const knob = page.getByTestId('dj-knob-hi');
    await expect(knob).toBeVisible();
    await expect(knob).toHaveAttribute('data-value', '50');

    await page.getByTestId('dj-knob-hi-tick-0').click();
    await expect(knob).toHaveAttribute('data-value', '0');

    await page.getByTestId('dj-knob-hi-tick-100').click();
    await expect(knob).toHaveAttribute('data-value', '100');

    await page.getByTestId('dj-knob-hi-tick-50').click();
    await expect(knob).toHaveAttribute('data-value', '50');
  });
});

function carouselCard(page: import('@playwright/test').Page, trackId: string) {
  return page.locator(`[data-testid="dj-carousel-card"][data-track-id="${trackId}"]`);
}

async function activeCoverId(page: import('@playwright/test').Page) {
  return (await page.getByTestId('dj-carousel-active-id').getAttribute('data-track-id')) || '';
}

async function advanceToNextCover(page: import('@playwright/test').Page) {
  const before = await activeCoverId(page);
  await page.locator('#dj-set').scrollIntoViewIfNeeded();
  await page.getByTestId('dj-carousel-next').evaluate((el) => (el as HTMLButtonElement).click());
  await expect
    .poll(async () => activeCoverId(page), { timeout: 8_000 })
    .not.toBe(before);
  return activeCoverId(page);
}

async function dblclickCover(page: import('@playwright/test').Page, trackId: string) {
  const card = carouselCard(page, trackId);
  await card.scrollIntoViewIfNeeded();
  await card.click({ clickCount: 2, force: true });
}

test.describe('DJ double-click CD → A then B', () => {
  test('first double-click loads Deck A, second loads Deck B', async ({ page }) => {
    await page.goto('/sound', { waitUntil: 'domcontentloaded' });
    const deckA = page.getByTestId('dj-deck-a-title');
    const deckB = page.getByTestId('dj-deck-b-title');
    await expect(deckA).toBeVisible();
    await expect(deckB).toBeVisible();
    const startA = (await deckA.getAttribute('data-track-id')) || '';
    const startB = (await deckB.getAttribute('data-track-id')) || '';

    const firstId = await advanceToNextCover(page);
    expect(firstId).toBeTruthy();
    expect(firstId).not.toBe(startA);
    await dblclickCover(page, firstId);
    await expect
      .poll(async () => (await deckA.getAttribute('data-track-id')) || '', { timeout: 8_000 })
      .toBe(firstId);
    expect((await deckB.getAttribute('data-track-id')) || '').toBe(startB);

    const secondId = await advanceToNextCover(page);
    expect(secondId).toBeTruthy();
    expect(secondId).not.toBe(firstId);
    await dblclickCover(page, secondId);
    await expect
      .poll(async () => (await deckB.getAttribute('data-track-id')) || '', { timeout: 8_000 })
      .toBe(secondId);
    expect((await deckA.getAttribute('data-track-id')) || '').toBe(firstId);
  });
});

const SPOTIFY_ID_RE = /^[a-zA-Z0-9]{22}$/;
const DAYDREAMING_SPOTIFY = '69w5X6uTrOaWM32IetSzvO';
/** Keep in sync with `PINNED_DECK_*` in `lib/djSetlist.ts`. */
const PINNED_DECK_A_ID = '33SNO8AaciGbNaQFkxvPrW';
const PINNED_DECK_B_ID = '5Lbsc65org0b85kNsPkluY';

async function iframeSrc(page: import('@playwright/test').Page, embedTestId: string) {
  const iframe = page.locator(`[data-testid="${embedTestId}"] iframe`).first();
  if ((await iframe.count()) === 0) return '';
  return (await iframe.getAttribute('src')) || '';
}

async function seekCover(page: import('@playwright/test').Page, trackId: string) {
  // Carousel is newest-first; handoff tracks like RAINFR sit near the end as the library grows.
  for (let i = 0; i < 96; i++) {
    if ((await activeCoverId(page)) === trackId) return;
    await advanceToNextCover(page);
  }
  throw new Error(`carousel never reached ${trackId}`);
}

async function advanceToSpotifyCover(page: import('@playwright/test').Page) {
  // Curated handoff ids are short slugs; 22-char Spotify library ids start after that set.
  for (let i = 0; i < 64; i++) {
    const id = await activeCoverId(page);
    if (SPOTIFY_ID_RE.test(id)) return id;
    const next = await advanceToNextCover(page);
    if (SPOTIFY_ID_RE.test(next)) return next;
  }
  throw new Error('no Spotify-backed carousel cover');
}

test.describe('DJ embed follows load', () => {
  test('Deck B opener is pinned Only Angel, not a leftover Daydreaming iframe', async ({ page }) => {
    await page.goto('/sound', { waitUntil: 'domcontentloaded' });
    const embedB = page.getByTestId('dj-deck-b-embed');
    await expect(embedB).toBeVisible();
    await expect(embedB).toHaveAttribute('data-track-id', PINNED_DECK_B_ID);
    await expect(embedB).toHaveAttribute('data-spotify-id', PINNED_DECK_B_ID);
    expect(await iframeSrc(page, 'dj-deck-b-embed')).not.toContain(DAYDREAMING_SPOTIFY);
  });

  test('loading Rainforest onto Deck A drops the pinned opener iframe', async ({ page }) => {
    await page.goto('/sound', { waitUntil: 'domcontentloaded' });
    const embedA = page.getByTestId('dj-deck-a-embed');
    await expect(embedA).toHaveAttribute('data-track-id', PINNED_DECK_A_ID);

    await seekCover(page, 'RAINFR');
    const rainId = await activeCoverId(page);
    expect(rainId).toBe('RAINFR');
    await dblclickCover(page, rainId);

    await expect(page.getByTestId('dj-deck-a-title')).toHaveAttribute('data-track-id', 'RAINFR');
    await expect(embedA).toHaveAttribute('data-spotify-id', '');
    await expect(page.getByTestId('dj-deck-a-nospotify')).toBeVisible();
    await expect(page.getByTestId('dj-deck-a-nospotify')).toContainText(/rainforest/i);
    await expect
      .poll(async () => iframeSrc(page, 'dj-deck-a-embed'), { timeout: 8_000 })
      .not.toContain(DAYDREAMING_SPOTIFY);
  });

  test('loading a Spotify library track onto Deck A switches the iframe', async ({ page }) => {
    await page.goto('/sound', { waitUntil: 'domcontentloaded' });
    const embedA = page.getByTestId('dj-deck-a-embed');
    const spotifyId = await advanceToSpotifyCover(page);
    await dblclickCover(page, spotifyId);

    await expect(page.getByTestId('dj-deck-a-title')).toHaveAttribute('data-track-id', spotifyId, { timeout: 8_000 });
    await expect(embedA).toHaveAttribute('data-spotify-id', spotifyId);
    await expect
      .poll(async () => iframeSrc(page, 'dj-deck-a-embed'), { timeout: 15_000 })
      .toContain(spotifyId);
  });
});

test.describe('DJ double-click vocals + covers → decks', () => {
  test('double-click a vocal still loads Deck A, next vocal loads Deck B', async ({ page }) => {
    await page.goto('/sound', { waitUntil: 'domcontentloaded' });
    const deckA = page.getByTestId('dj-deck-a-title');
    const deckB = page.getByTestId('dj-deck-b-title');
    await expect(deckA).toBeVisible();
    await expect(page.getByTestId('dj-vocals')).toBeVisible();

    const first = page.getByTestId('dj-vocals-clip-fr-20min-montangon-attal');
    const second = page.getByTestId('dj-vocals-clip-fr-lci-elwan-pujadas');
    await expect(page.getByTestId('dj-vocals-cover-fr-20min-montangon-attal')).toBeVisible();
    await first.scrollIntoViewIfNeeded();
    await first.dblclick();

    await expect
      .poll(async () => (await deckA.getAttribute('data-track-id')) || '', { timeout: 8_000 })
      .toBe('fr-20min-montangon-attal');
    await expect(page.getByTestId('dj-deck-a-nospotify')).toBeVisible();
    await expect(page.getByTestId('dj-deck-a-source')).toHaveAttribute(
      'href',
      /20min\.ch/,
    );
    expect(page.url()).toContain('/sound');

    await second.dblclick();
    await expect
      .poll(async () => (await deckB.getAttribute('data-track-id')) || '', { timeout: 8_000 })
      .toBe('fr-lci-elwan-pujadas');
    await expect(deckA).toHaveAttribute('data-track-id', 'fr-20min-montangon-attal');
  });

  test('double-click a list row loads Deck A', async ({ page }) => {
    await page.goto('/sound', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('dj-deck-a-title')).toBeVisible();
    const switcher = page.getByTestId('dj-view-list');
    await switcher.scrollIntoViewIfNeeded();
    await switcher.evaluate((el) => (el as HTMLButtonElement).click());
    await expect(page.getByTestId('dj-list-row').first()).toBeVisible({ timeout: 15_000 });
    const row = page.locator('[data-testid="dj-list-row"][data-track-id="23OBmlZUnRpatDl4q2RoIQ"]');
    await row.scrollIntoViewIfNeeded();
    await expect(row).toBeVisible();
    await row.dblclick();
    await expect
      .poll(async () => (await page.getByTestId('dj-deck-a-title').getAttribute('data-track-id')) || '', {
        timeout: 8_000,
      })
      .toBe('23OBmlZUnRpatDl4q2RoIQ');
  });

  test('Cowboy Bebop list rows load Spotify embeds', async ({ page }) => {
    const tracks = [
      { id: '2Wi5ubKr8zSk8L3CLemyS4', q: 'Tank!' },
      { id: '5Cmf3LmbLd9g79rS55X7qK', q: 'The Real Folk Blues' },
      { id: '6X1yT94KVkmAgIGJoCRLFw', q: 'Pearls' },
    ] as const;
    await page.goto('/sound', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('dj-deck-a-title')).toBeVisible();
    const switcher = page.getByTestId('dj-view-list');
    await switcher.scrollIntoViewIfNeeded();
    await switcher.evaluate((el) => (el as HTMLButtonElement).click());
    await expect(page.getByTestId('dj-list-row').first()).toBeVisible({ timeout: 15_000 });

    for (const t of tracks) {
      await page.getByPlaceholder('SEARCH TITLE · BPM · KEY').fill(t.q);
      await expect(page.locator(`[data-testid="dj-list-row"][data-track-id="${t.id}"]`)).toBeVisible();
    }

    const last = tracks[2];
    await page.getByPlaceholder('SEARCH TITLE · BPM · KEY').fill(last.q);
    const row = page.locator(`[data-testid="dj-list-row"][data-track-id="${last.id}"]`);
    await row.dblclick();
    await expect
      .poll(async () => (await page.getByTestId('dj-deck-a-title').getAttribute('data-track-id')) || '', {
        timeout: 8_000,
      })
      .toBe(last.id);
    await expect(page.getByTestId('dj-deck-a-title')).toContainText(/pearls/i);
    await expect(page.getByTestId('dj-deck-a-embed')).toHaveAttribute('data-spotify-id', last.id);
    await expect
      .poll(async () => iframeSrc(page, 'dj-deck-a-embed'), { timeout: 15_000 })
      .toContain(last.id);
  });

  test('Four Lovers 04 list row loads Hardwax, not Spotify', async ({ page }) => {
    await page.goto('/sound', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('dj-deck-a-title')).toBeVisible();
    const switcher = page.getByTestId('dj-view-list');
    await switcher.scrollIntoViewIfNeeded();
    await switcher.evaluate((el) => (el as HTMLButtonElement).click());
    await expect(page.getByTestId('dj-list-row').first()).toBeVisible({ timeout: 15_000 });
    await page.getByPlaceholder('SEARCH TITLE · BPM · KEY').fill('Four Lovers 04');
    const row = page.locator('[data-testid="dj-list-row"][data-track-id="FL04"]');
    await expect(row).toBeVisible();
    await row.dblclick();
    await expect
      .poll(async () => (await page.getByTestId('dj-deck-a-title').getAttribute('data-track-id')) || '', {
        timeout: 8_000,
      })
      .toBe('FL04');
    await expect(page.getByTestId('dj-deck-a-title')).toContainText(/four lovers 04/i);
    await expect(page.getByTestId('dj-deck-a-embed')).toHaveAttribute('data-spotify-id', '');
    await expect(page.getByTestId('dj-deck-a-nospotify')).toBeVisible();
    await expect(page.getByTestId('dj-deck-a-source')).toHaveAttribute(
      'href',
      'https://hardwax.com/44444/four-lovers/4/',
    );
  });

  test('double-click a carousel cover still loads the next open deck', async ({ page }) => {
    await page.goto('/sound', { waitUntil: 'domcontentloaded' });
    const deckA = page.getByTestId('dj-deck-a-title');
    await expect(deckA).toBeVisible();
    const startA = (await deckA.getAttribute('data-track-id')) || '';

    const firstId = await advanceToNextCover(page);
    expect(firstId).not.toBe(startA);
    await dblclickCover(page, firstId);
    await expect
      .poll(async () => (await deckA.getAttribute('data-track-id')) || '', { timeout: 8_000 })
      .toBe(firstId);
  });
});
