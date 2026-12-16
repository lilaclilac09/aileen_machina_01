#!/usr/bin/env tsx
/**
 * Verify /sound layout + handoff DJ set in deck carousel.
 * Also: Visual on homepage only (not on /sound).
 *
 * Env:
 *   VERIFY_BASE_URL — default https://www.aileena.xyz
 *   VERIFY_OUT_DIR  — default .verify-screenshots/
 */

import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DECK_LIBRARY_TRACKS, DJ_SET_TRACKS, PINNED_DECK_A_ID, PINNED_DECK_B_ID, allDeckTracks } from '../lib/djSetlist';

/** Original handoff five — carousel must keep this chronological head. */
const CURATED_CHRONO_HEAD = ['DAYDRM', 'RAINFR', 'HIGHTD', 'INTOUCH', 'RNDVZ'] as const;

const BASE_URL = (process.env.VERIFY_BASE_URL ?? 'https://www.aileena.xyz').replace(/\/$/, '');
const OUT_DIR = process.env.VERIFY_OUT_DIR ?? join(process.cwd(), '.verify-screenshots');

type Check = { name: string; ok: boolean; detail?: string };

async function checkGet(path: string): Promise<Check> {
  try {
    const res = await fetch(`${BASE_URL}${path}`);
    return { name: `GET ${path}`, ok: res.ok, detail: String(res.status) };
  } catch (e) {
    return { name: `GET ${path}`, ok: false, detail: String(e) };
  }
}

async function checkRedirect(): Promise<Check> {
  try {
    const res = await fetch(`${BASE_URL}/dj-set`, { redirect: 'manual' });
    const loc = res.headers.get('location') ?? '';
    const ok =
      [301, 302, 307, 308].includes(res.status) &&
      loc.includes('/sound') &&
      loc.includes('dj-set');
    return { name: 'redirect /dj-set → /sound#dj-set', ok, detail: `${res.status} → ${loc}` };
  } catch (e) {
    return { name: 'redirect /dj-set → /sound#dj-set', ok: false, detail: String(e) };
  }
}

async function checkCoverAssets(): Promise<Check[]> {
  return Promise.all(
    DJ_SET_TRACKS.map(async (t) => {
      try {
        const res = await fetch(`${BASE_URL}${t.cover}`);
        const ct = res.headers.get('content-type') ?? '';
        const ok = res.ok && ct.includes('image');
        return { name: `asset ${t.id}`, ok, detail: `${res.status} ${ct}` };
      } catch (e) {
        return { name: `asset ${t.id}`, ok: false, detail: String(e) };
      }
    }),
  );
}

async function runBrowser(checks: Check[]): Promise<void> {
  await mkdir(OUT_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir: OUT_DIR, size: { width: 1440, height: 900 } },
  });
  const page = await context.newPage();

  try {
    // ── /sound#dj-set — deck carousel ─────────────────────────────
    await page.goto(`${BASE_URL}/sound#dj-set`, {
      waitUntil: 'domcontentloaded',
      timeout: 60_000,
    });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: join(OUT_DIR, '01-sound-top.png') });

    const glassOnSound = await page.locator('#glass-bench').count();
    checks.push({
      name: 'no Visual (#glass-bench) on /sound',
      ok: glassOnSound === 0,
      detail: `found ${glassOnSound}`,
    });

    const legacyCarousel = await page.locator('section[aria-label="DJ set carousel"]').count();
    checks.push({
      name: 'no legacy DJSetCarousel section on /sound',
      ok: legacyCarousel === 0,
      detail: `found ${legacyCarousel}`,
    });

    const pinnedA = allDeckTracks().find((t) => t.id === PINNED_DECK_A_ID);
    const pinnedB = allDeckTracks().find((t) => t.id === PINNED_DECK_B_ID);
    const deckA = (await page.getByTestId('dj-deck-a-title').innerText()).trim();
    const deckB = (await page.getByTestId('dj-deck-b-title').innerText()).trim();
    checks.push({
      name: 'deck A stays pinned (Kiwi)',
      ok: deckA.toLowerCase() === (pinnedA?.title ?? '').toLowerCase(),
      detail: `${deckA} (expected ${pinnedA?.title})`,
    });
    checks.push({
      name: 'deck B stays pinned (Only Angel)',
      ok: deckB.toLowerCase() === (pinnedB?.title ?? '').toLowerCase(),
      detail: `${deckB} (expected ${pinnedB?.title})`,
    });

    const carousel = page.locator('#dj-set');
    await carousel.waitFor({ state: 'visible', timeout: 15_000 });
    await carousel.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);

    await page.screenshot({ path: join(OUT_DIR, '02-sound-full-page.png'), fullPage: true });
    await carousel.screenshot({ path: join(OUT_DIR, '03-deck-carousel-closeup.png') });

    // Display order is most-recently-added upfront (newest first), deduplicated.
    const expectedTracks = allDeckTracks();
    const expected = expectedTracks.length;
    const titles: string[] = [];
    const seenIds: string[] = [];

    const firstId = (await page.getByTestId('dj-carousel-active-id').getAttribute('data-track-id')) || '';
    checks.push({
      name: 'most recently added track is upfront',
      ok: firstId === expectedTracks[0]?.id,
      detail: `${firstId} (expected ${expectedTracks[0]?.id})`,
    });

    // Smooth controlled wheel scroll: one trackpad horizontal inertia burst (~800ms decaying stream)
    // must advance by exactly 1 card — never runaway multi-card jumps.
    const box = await carousel.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + 80);
      const inertiaDeltas = [55, 48, 42, 36, 30, 25, 22, 18, 16, 14, 12, 11, 10, 9, 8, 7, 6, 5, 5, 4, 4, 3, 3];
      for (const dx of inertiaDeltas) {
        await page.mouse.wheel(dx, 0);
        await page.waitForTimeout(35);
      }
      await page.waitForTimeout(300);
      const afterWheel = (await page.getByTestId('dj-carousel-active-id').getAttribute('data-track-id')) || '';
      checks.push({
        name: 'trackpad inertia burst advances smoothly by exactly 1 card',
        ok: afterWheel === expectedTracks[1]?.id,
        detail: `${firstId} -> ${afterWheel} (expected ${expectedTracks[1]?.id})`,
      });
      // Step back to index 0 before full walkthrough
      await carousel.locator('button').filter({ hasText: '‹' }).click();
      await page.waitForTimeout(350);
    }

    for (let i = 0; i < expected; i++) {
      const detail = await carousel.locator('span').filter({ hasText: ' BPM · ' }).innerText();
      titles.push(detail.split(' · ')[0]?.trim() ?? '');
      const activeId = (await page.getByTestId('dj-carousel-active-id').getAttribute('data-track-id')) || '';
      seenIds.push(activeId);

      const loaded = await carousel
        .locator('[data-dj-set-card] img')
        .first()
        .evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0);
      const id = expectedTracks[i]?.id ?? `idx-${i}`;
      checks.push({
        name: `img loaded ${id}`,
        ok: loaded,
        detail: loaded ? 'ok' : 'broken',
      });

      if (i < expected - 1) {
        await carousel.locator('button').filter({ hasText: '›' }).click();
        await page.waitForTimeout(120);
      }
    }

    const uniqueSeen = new Set(seenIds);
    checks.push({
      name: 'carousel has no duplicate track IDs',
      ok: uniqueSeen.size === seenIds.length,
      detail: `${uniqueSeen.size} unique / ${seenIds.length} total`,
    });

    checks.push({
      name: 'deck carousel track count',
      ok: titles.length === expected,
      detail: `${titles.length} (expected ${expected})`,
    });

    const expectedTitles = expectedTracks.map((t) => t.title);
    checks.push({
      name: 'track titles order',
      ok: JSON.stringify(titles) === JSON.stringify(expectedTitles),
      detail: titles.join(' · '),
    });

    await page.screenshot({ path: join(OUT_DIR, '04-carousel-all-tracks.png') });

    await page.goto(`${BASE_URL}/dj-set`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await page.waitForTimeout(1500);
    const finalUrl = page.url();
    checks.push({
      name: 'browser lands on #dj-set',
      ok: finalUrl.includes('/sound') && finalUrl.includes('dj-set'),
      detail: finalUrl,
    });
    await page.screenshot({ path: join(OUT_DIR, '05-dj-set-redirect.png') });

    // ── Homepage Visual ───────────────────────────────────────────
    await page.goto(`${BASE_URL}/#glass-bench`, {
      waitUntil: 'domcontentloaded',
      timeout: 60_000,
    });
    await page.waitForTimeout(2000);
    const visual = page.locator('#glass-bench');
    await visual.scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    const visualVisible = await visual.isVisible();
    checks.push({
      name: 'Visual (#glass-bench) on homepage',
      ok: visualVisible,
      detail: visualVisible ? 'visible' : 'missing',
    });
    const visualHeading = await visual.locator('h2').innerText().catch(() => '');
    checks.push({
      name: 'Visual heading',
      ok: /visual/i.test(visualHeading),
      detail: visualHeading || 'empty',
    });
    await page.screenshot({ path: join(OUT_DIR, '06-home-visual.png') });
    await visual.screenshot({ path: join(OUT_DIR, '07-home-visual-closeup.png') });
  } finally {
    const video = page.video();
    await page.close();
    if (video) {
      await video.saveAs(join(OUT_DIR, 'sound-layout-walkthrough.webm'));
    }
    await context.close();
    await browser.close();
  }
}

const ARTIFACTS = [
  '01-sound-top.png',
  '02-sound-full-page.png',
  '03-deck-carousel-closeup.png',
  '04-carousel-all-tracks.png',
  '05-dj-set-redirect.png',
  '06-home-visual.png',
  '07-home-visual-closeup.png',
  'sound-layout-walkthrough.webm',
  'verify-report.json',
];

function checkChronologicalSource(): Check[] {
  const head = DJ_SET_TRACKS.slice(0, CURATED_CHRONO_HEAD.length).map((t) => t.id);
  const stationSrc = readFileSync(join(process.cwd(), 'components/DJStation.tsx'), 'utf8');
  const setlist = JSON.parse(
    readFileSync(join(process.cwd(), 'public', 'dj-set', 'setlist.json'), 'utf8'),
  ) as { tracks: Array<{ id: string }> };
  const setlistIds = setlist.tracks.map((t) => t.id);
  const curatedIds = DJ_SET_TRACKS.map((t) => t.id);
  const deckTracks = allDeckTracks();
  const deckIds = deckTracks.map((t) => t.id);
  const rawLibraryIds = DECK_LIBRARY_TRACKS.map((t) => t.id);
  const newestSourceId = DECK_LIBRARY_TRACKS[DECK_LIBRARY_TRACKS.length - 1]?.id;
  return [
    {
      name: 'curated set source head stays append-only',
      ok: head.join() === CURATED_CHRONO_HEAD.join(),
      detail: head.join(' · '),
    },
    {
      name: 'setlist.json matches DJ_SET_TRACKS order',
      ok: setlistIds.join() === curatedIds.join(),
      detail: setlistIds.join(' · '),
    },
    {
      name: 'most recently added track is upfront in allDeckTracks()',
      ok: deckIds[0] === newestSourceId,
      detail: `first=${deckIds[0]} (expected ${newestSourceId})`,
    },
    {
      name: 'no duplicate track IDs in DECK_LIBRARY_TRACKS or allDeckTracks()',
      ok: new Set(rawLibraryIds).size === rawLibraryIds.length && new Set(deckIds).size === deckIds.length,
      detail: `library=${new Set(rawLibraryIds).size}/${rawLibraryIds.length} carousel=${new Set(deckIds).size}/${deckIds.length}`,
    },
    {
      name: 'DJStation does not pass reverseCarousel',
      ok: !/reverseCarousel/.test(stationSrc),
    },
    ...checkFourLovers04Source(),
    ...checkCowboyBebopSpotifySource(),
  ];
}

const FOUR_LOVERS_04_HREF = 'https://hardwax.com/44444/four-lovers/4/';

function checkFourLovers04Source(): Check[] {
  const fl04 = allDeckTracks().find((t) => t.id === 'FL04');
  const inLibrary = DECK_LIBRARY_TRACKS.some((t) => t.id === 'FL04');
  return [
    {
      name: 'Four Lovers 04 is in the deck library',
      ok: inLibrary && fl04?.title === 'Four Lovers 04',
      detail: fl04 ? `${fl04.id} · ${fl04.title}` : 'missing',
    },
    {
      name: 'FL04 is Hardwax 44444, not a Spotify id',
      ok:
        !!fl04 &&
        fl04.href === FOUR_LOVERS_04_HREF &&
        !fl04.spotifyId &&
        !/^[a-zA-Z0-9]{22}$/.test(fl04.id),
      detail: `id=${fl04?.id ?? 'missing'} href=${fl04?.href ?? ''} spotifyId=${fl04?.spotifyId ?? ''}`,
    },
  ];
}

const COWBOY_BEBOP_SPOTIFY = [
  { id: '2Wi5ubKr8zSk8L3CLemyS4', title: 'Tank!', artist: 'SEATBELTS' },
  { id: '5Cmf3LmbLd9g79rS55X7qK', title: 'The Real Folk Blues', artist: 'Mai Yamane' },
  { id: '6X1yT94KVkmAgIGJoCRLFw', title: 'Pearls', artist: 'SEATBELTS' },
] as const;

function checkCowboyBebopSpotifySource(): Check[] {
  const libraryIds = DECK_LIBRARY_TRACKS.map((t) => t.id);
  const fl04 = libraryIds.indexOf('FL04');
  const indexes = COWBOY_BEBOP_SPOTIFY.map((t) => libraryIds.indexOf(t.id));
  const appendedAfterFl04 =
    fl04 >= 0 &&
    indexes.every((i, n) => i > fl04 && (n === 0 || i > indexes[n - 1]));
  return [
    {
      name: 'Cowboy Bebop Spotify tracks append after FL04 in user order',
      ok: appendedAfterFl04,
      detail: `FL04@${fl04} · ${indexes.join(' · ')}`,
    },
    ...COWBOY_BEBOP_SPOTIFY.map((spec) => {
      const t = allDeckTracks().find((x) => x.id === spec.id);
      return {
        name: `${spec.title} is Spotify ${spec.id}`,
        ok:
          !!t &&
          t.title === spec.title &&
          t.artist === spec.artist &&
          !t.href &&
          /^[a-zA-Z0-9]{22}$/.test(t.id),
        detail: `id=${t?.id ?? 'missing'} title=${t?.title ?? ''} artist=${t?.artist ?? ''} href=${t?.href ?? ''}`,
      };
    }),
  ];
}

async function main() {
  const checks: Check[] = [
    ...checkChronologicalSource(),
    await checkGet('/sound'),
    await checkGet('/'),
    await checkRedirect(),
    ...(await checkCoverAssets()),
  ];

  await runBrowser(checks);

  const report = {
    timestamp: new Date().toISOString(),
    baseUrl: BASE_URL,
    outDir: OUT_DIR,
    passed: checks.every((c) => c.ok),
    checks,
    artifacts: ARTIFACTS,
  };

  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(join(OUT_DIR, 'verify-report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));

  const failed = checks.filter((c) => !c.ok);
  if (failed.length) {
    console.error(`\n${failed.length} check(s) failed:`);
    for (const f of failed) console.error(`  - ${f.name}: ${f.detail}`);
    process.exit(1);
  }
  console.log('\nSound layout verification passed');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
