/**
 * Photoautomat strip math + registry wiring + camera permission path.
 * Run: pnpm exec tsx scripts/verify-photoautomat.ts
 */
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  analogLuma,
  applyDuotone,
  PROMAX_PANELS,
  analyzeFrameForBooth,
  applyFilmStill,
  applyPhotoFilter,
  blendDoubleExposurePixels,
  computeFrameMotion,
  downsampleLuma,
  lenticularFrameIndex,
  paintSimulationPixels,
  PHOTO_FILTERS,
  stripCells,
  stripSize,
  SHOT_COUNT,
  STRIP_WIDTH,
  SWIPE_COMMIT,
  CAMERA_CONSTRAINTS,
  COUNT_BEAT_MS,
  FLASH_MS,
  SHOT_CLOCK_SPEED,
  DEVELOP_WALL_MS,
} from '../lib/tools/photoautomat';
import { BOOTH, bathAt, clockLabel, flashTimesMs } from '../lib/tools/photoautomatData';
import {
  isValidStripDataUrl,
  normalizeMoodboardStrips,
} from '../lib/tools/photoautomatMoodboard';
import { getToolBySlug } from '../lib/tools/registry';
import { t } from '../lib/translations';
import { chromeBackForPath, chromeInkForPath } from '../lib/doorsNav';

function assert(name: string, ok: boolean, detail = '') {
  if (!ok) throw new Error(`FAIL ${name}${detail ? ` ${detail}` : ''}`);
  console.log(`PASS ${name}`);
}

const root = join(__dirname, '..');

assert('four shots', SHOT_COUNT === 4);
assert('swipe commits past 70%', SWIPE_COMMIT > 0.7);
assert('white is bright', analogLuma(255, 255, 255) > 230);
assert('black stays dark', analogLuma(0, 0, 0) < 30);
assert('green weighs more than blue', analogLuma(0, 255, 0) > analogLuma(0, 0, 255));
assert('camera fallbacks', CAMERA_CONSTRAINTS.length >= 3);
assert('last constraint is any video', CAMERA_CONSTRAINTS.at(-1)?.video === true);

const { width, height } = stripSize();
const cells = stripCells();
assert('four cells', cells.length === 4);
assert('strip is vertical', height > width * 2.2);
assert(
  'cells sit on the strip',
  cells.every((c) => c.x >= 0 && c.y >= 0 && c.x + c.w <= width && c.y + c.h <= height),
);

const [a, b, c, d] = cells;
assert('stacked x', a.x === b.x && b.x === c.x && c.x === d.x);
assert('stacked y', a.y < b.y && b.y < c.y && c.y < d.y);
assert('square cells match the glass', Math.abs(a.h - a.w) <= 1);
assert('no overlap', a.y + a.h <= b.y);
assert('strip width constant', width === STRIP_WIDTH);
const hsize = stripSize(undefined, 'horizontal');
const hcells = stripCells(undefined, 'horizontal');
assert(
  'horizontal cells sit on the strip',
  hcells.every((c) => c.x >= 0 && c.y >= 0 && c.x + c.w <= hsize.width && c.y + c.h <= hsize.height),
);
assert('horizontal cells share one y', hcells.every((c) => c.y === hcells[0].y));
assert('horizontal x increases', hcells[0].x < hcells[1].x && hcells[1].x < hcells[2].x && hcells[2].x < hcells[3].x);
assert('horizontal cells stay square', Math.abs(hcells[0].h - hcells[0].w) <= 1);
assert('horizontal sheet size constant', hsize.width === 2398 && hsize.height === 688);

const flashes = flashTimesMs(SHOT_COUNT);
assert('first flash follows the published wait', flashes[0] === BOOTH.firstFlashS * 1000 && BOOTH.firstFlashS >= 5 && BOOTH.firstFlashS <= 10);
assert(
  'flashes keep the published gap',
  flashes.every((at, n) => n === 0 || at - flashes[n - 1] === BOOTH.flashGapS * 1000) && BOOTH.flashGapS === 7,
);
assert('three countdown beats fit before the first flash', COUNT_BEAT_MS * 3 <= flashes[0]);
assert('flash is shorter than a beat', FLASH_MS < COUNT_BEAT_MS);
assert('the page runs the booth clock faster', SHOT_CLOCK_SPEED > 1);
assert(
  'four shots take under ten seconds',
  flashes[SHOT_COUNT - 1] / SHOT_CLOCK_SPEED < 10000,
);
assert('chemistry is four minutes', BOOTH.developS === 240 && clockLabel(BOOTH.developS) === '4:00');
assert('four baths in order', BOOTH.baths.join('>') === 'developer>stop>fixer>wash');
assert('clock starts in the developer', bathAt(0).bath === 0 && bathAt(59).bath === 0);
assert('clock ends in the wash', bathAt(239).bath === 3 && bathAt(999).bath === 3 && bathAt(999).progress === 1);
assert('each bath gets an equal share', [60, 120, 180].every((at, n) => bathAt(at).bath === n + 1));
assert('strip is 4 cm wide', BOOTH.stripWidthM === 0.04);
assert('seat is inside the fixed focus', BOOTH.lensDistanceM[0] === 0.6 && BOOTH.lensDistanceM[1] === 0.8);
assert(
  'a session fits the e2e window',
  flashes[SHOT_COUNT - 1] + DEVELOP_WALL_MS < 45000,
);

const tones = new Uint8ClampedArray(3 * 3 * 4);
const swatches = [
  [8, 12, 22],
  [240, 200, 140],
  [200, 30, 40],
];
for (let i = 0; i < 9; i += 1) {
  const [r, g, b] = swatches[Math.floor(i / 3)];
  tones.set([r, g, b, 255], i * 4);
}
applyFilmStill(tones, 3, 3);
const grey = (i: number) => tones[i * 4] === tones[i * 4 + 1] && tones[i * 4 + 1] === tones[i * 4 + 2];
assert('print is black and white', Array.from({ length: 9 }, (_, i) => i).every(grey));
assert('shadows print dark, highlights light', tones[1 * 4] < 40 && tones[4 * 4] > 180, `${tones[4]} ${tones[16]}`);
assert('alpha is left alone', tones[3] === 255);

const left = new Uint8ClampedArray(48 * 48 * 4);
const right = new Uint8ClampedArray(48 * 48 * 4);
paintSimulationPixels(left, 48, 48, 0, 0);
paintSimulationPixels(right, 48, 48, 3, 0);
let moved = 0;
for (let i = 0; i < left.length; i += 4) {
  if (left[i] !== right[i]) moved += 1;
}
assert('later shot steps the figure', moved > 20, `moved=${moved}`);
assert('simulation frame is square', left.length === 48 * 48 * 4);

const tool = getToolBySlug('photoautomat');
assert('registry slug', tool?.slug === 'photoautomat');
assert('registry route', tool?.href === '/tools/photoautomat');
assert('no server live url', tool?.liveUrl === '/tools/photoautomat');
assert('EN item', t.EN.tools.items.photoautomat.title === 'Photoautomat');
assert('DE item', t.DE.tools.items.photoautomat.title === 'Photoautomat');
assert('EN allow copy', t.EN.tools.photoAutomat.allow === 'allow camera');
assert('DE allow copy', t.DE.tools.photoAutomat.allow === 'kamera an');
assert(
  'EN press-here highlights allow camera',
  t.EN.tools.photoAutomat.pressHere.includes('{allow}'),
);
assert(
  'DE press-here keeps the allow token',
  t.DE.tools.photoAutomat.pressHere.includes('{allow}') && t.DE.tools.photoAutomat.pressHere.includes('Gerät'),
);
assert('EN simulate', t.EN.tools.photoAutomat.simulate === 'simulate');
assert('DE simulate', t.DE.tools.photoAutomat.simulate === 'simulation');
assert('EN page copy', t.EN.tools.photoAutomat.download === 'take strip');
assert('DE page copy', t.DE.tools.photoAutomat.blocked.includes('kamera'));
assert('no 2x2 in EN body', !t.EN.tools.items.photoautomat.body.includes('2×2'));
assert('doors back', chromeBackForPath('/tools/photoautomat')?.href === '/tools');
assert('dark chrome', chromeInkForPath('/tools/photoautomat') === false);

assert('interior asset', existsSync(join(root, 'public/tools/photoautomat/interior.jpg')));
assert('street asset', existsSync(join(root, 'public/tools/photoautomat/kotti-street.jpg')));
assert('page exists', existsSync(join(root, 'app/tools/photoautomat/page.tsx')));

const page = readFileSync(join(root, 'components/tools/PhotoautomatTool.tsx'), 'utf8');
assert('uses live camera', page.includes('requestUserCamera'));
assert('allow tap exists', page.includes('foto-allow'));
assert('sit-down prompt exists', page.includes('foto-sit') && page.includes('foto-vibrate'));
assert('simulate tap exists', page.includes('foto-simulate'));
assert('film still grade', page.includes('applyFilmStill'));
assert('visitor can pick another camera', page.includes('listCameras') && page.includes('foto-lens'));
assert('shot clock comes from the booth data', page.includes('flashTimesMs'));
assert('street stage is mounted', page.includes('PhotoautomatStage'));
assert('cabin opens without WebGL', page.includes('onUnsupported'));
assert('no upload fetch of frames', !/fetch\([^\)]*sheet|FormData|multipart/.test(page));
assert('download stays local', page.includes('downloadCanvas'));

const stage = readFileSync(join(root, 'lib/tools/photoautomatStage.ts'), 'utf8');
const [, cabinetW, cabinetD] = stage.match(/const W = ([\d.]+);\nconst D = ([\d.]+);/) ?? [];
assert(
  'cabinet stands on the published footprint',
  Math.abs(Number(cabinetW) * Number(cabinetD) - BOOTH.footprintM2) < 0.05,
  `${cabinetW} x ${cabinetD}`,
);
assert('strip mesh uses the published width', stage.includes('BOOTH.stripWidthM'));
assert('tanks come from the bath list', stage.includes('BOOTH.baths.forEach'));
const paint = readFileSync(join(root, 'lib/tools/photoautomatPaint.ts'), 'utf8');
assert('header is not the red wordmark', /fillStyle = '#0e4f4f';[\s\S]{0,400}PHOTOAUTOMAT/.test(paint));
assert('red cabin bakes in graffiti', /paintRedWall[\s\S]*paintGraffiti/.test(paint));
for (const view of ['street', 'curtain', 'xray', 'cabin']) {
  assert(`pre-rendered ${view}`, existsSync(join(root, `public/tools/photoautomat/${view}.webp`)));
}
assert('interior walls carry many tags', /paintGraffiti\([^)]*, 4[0-9]\)/.test(stage) || /CABIN_INKS, 40/.test(stage));
assert('stage loads no photographs', !/\.(jpg|jpeg|png|webp)/.test(stage + paint));
assert('EN and DE stage copy match', Object.keys(t.EN.tools.photoAutomat).join() === Object.keys(t.DE.tools.photoAutomat).join());
assert('EN stage copy is English', t.EN.tools.photoAutomat.sit === 'sit down' && t.EN.tools.photoAutomat.bathNames.length === BOOTH.baths.length);

const lib = readFileSync(join(root, 'lib/tools/photoautomat.ts'), 'utf8');
assert('lib requests camera', lib.includes('getUserMedia'));
assert('playsinline arm', lib.includes('webkit-playsinline'));
assert('lib grades a film still', lib.includes('applyFilmStill'));
assert('lib opens a chosen device', lib.includes('deviceId: { exact: deviceId }'));
assert('strip is taken by hand', stage.includes('takeStrip') && !lib.includes('STRIP_HOLD_MS'));
assert('square glass ratio', lib.includes('FRAME_RATIO = 1;'));

// New feature checks: curated filters, IR camera, MacBook/Phone angle analyzer
assert('seven filters including infrared, Y2K and the single promax', PHOTO_FILTERS.length === 7 && PHOTO_FILTERS.includes('infrared') && PHOTO_FILTERS.includes('y2k') && PHOTO_FILTERS.includes('promax'));
const flash = new Uint8ClampedArray([110, 110, 110, 255]);
applyPhotoFilter(flash, 1, 1, 'y2k');
assert('Y2K lifts midtones with lavender flash', flash[2] > flash[0] && flash[0] > flash[1] && flash[1] > 110 && flash[3] === 255);
const irPixels = new Uint8ClampedArray(16 * 16 * 4);
for (let i = 0; i < 16 * 16; i += 1) irPixels.set([120, 120, 120, 255], i * 4);
applyPhotoFilter(irPixels, 16, 16, 'infrared');
assert('infrared filter has night-vision green channel > red channel', irPixels[1] > irPixels[0]);

assert('promax panels locked to the reference palette',
  PROMAX_PANELS.length === 4 && PROMAX_PANELS.every((pair) => pair.length === 2 && pair[0].length === 3 && pair[1].length === 3));
const pro1 = new Uint8ClampedArray(16 * 16 * 4);
for (let i = 0; i < 16 * 16; i += 1) {
  const v = i % 16 < 8 ? 20 : 230;
  pro1.set([v, v, v, 255], i * 4);
}
applyDuotone(pro1, 16, 16, PROMAX_PANELS[0][0], PROMAX_PANELS[0][1]);
const idxShadow = 0 * 4;
const idxHighlight = (8 * 16 + 8) * 4;
const spread = (arr: Uint8ClampedArray, at: number) => { const r = arr[at]; const g = arr[at + 1]; const b = arr[at + 2]; return Math.max(r, g, b) - Math.min(r, g, b); };
assert('panel 1 keeps chromatic separation (subject vs bg)', spread(pro1, idxShadow) >= 20 || spread(pro1, idxHighlight) >= 20);
assert('panel 1 highlights skew toward pink family', pro1[idxHighlight] >= pro1[idxHighlight + 1]);
assert('panel 1 preserves alpha channel', pro1[3] === 255);
const dimFrame = new Uint8ClampedArray(32 * 32 * 4);
for (let i = 0; i < 32 * 32; i += 1) dimFrame.set([40, 42, 46, 255], i * 4);
const dimAnalysis = analyzeFrameForBooth(dimFrame, 32, 32, 'macbook', null, false);
assert('dim room recommends highkey filter', dimAnalysis.recommendedFilter === 'highkey');
assert('cat mode recommends B&W filter', analyzeFrameForBooth(dimFrame, 32, 32, 'macbook', null, true).recommendedFilter === 'bw');

const brightFrame = new Uint8ClampedArray(32 * 32 * 4);
for (let i = 0; i < 32 * 32; i += 1) brightFrame.set([150, 145, 140, 255], i * 4);
const phoneTiltedUp = analyzeFrameForBooth(brightFrame, 32, 32, 'phone', 60, false);
assert('phone beta < 72 guides tilt_down', phoneTiltedUp.angleStatus === 'tilt_down');
const phoneGood = analyzeFrameForBooth(brightFrame, 32, 32, 'phone', 84, false);
assert('phone beta 84 is good angle', phoneGood.angleStatus === 'good');

const stillA = downsampleLuma(dimFrame, 32, 32, 16);
const stillB = downsampleLuma(brightFrame, 32, 32, 16);
assert('motion detector detects zero change on identical frame', computeFrameMotion(stillA, stillA) === 0);
assert('motion detector detects shift on changed frame', computeFrameMotion(stillA, stillB) > 0.9);

assert('booth has no music player', !page.includes('music.apple.com') && !page.includes('foto-sound'));
assert('cat auto and strip filters are selectable', page.includes('foto-cat-toggle') && page.includes('foto-filters'));
assert('no settings bar dock in cabin UI', !page.includes('foto-dock'));
assert('cat-sim asset exists', existsSync(join(root, 'public/tools/photoautomat/cat-sim.jpg')));
assert('cat-sim camera helper exists', lib.includes('createCatJumpCamera'));
assert('cat-sim query trigger is gated behind catSim', page.includes("get('catSim') === '1'") && page.includes('foto-cat-sim-jump'));
assert('moodboard api route exists', existsSync(join(root, 'app/api/tools/photoautomat/moodboard/route.ts')));
assert('stage renders moodboard strips on booth surface', stage.includes('setMoodboardStrips') && stage.includes('focusMoodboard'));
const share = readFileSync(join(root, 'components/tools/PhotoautomatShare.tsx'), 'utf8');
assert('public pin needs confirmation', share.includes('foto-confirm-pin') && share.includes('foto-moodboard-private'));
assert('share exports a PNG to the native share sheet', share.includes('navigator.share({ files: [file] })'));
assert('moodboard rejects non-image data urls', !isValidStripDataUrl('https://example.com/x.png') && !isValidStripDataUrl('data:text/plain;base64,abc'));
const sampleDataUrl = `data:image/jpeg;base64,${'A'.repeat(120)}`;
assert('moodboard accepts valid jpeg data url', isValidStripDataUrl(sampleDataUrl));
const normalized = normalizeMoodboardStrips([
  { id: 's1', imageDataUrl: sampleDataUrl, mode: 'cat', createdAt: '2026-12-12T00:00:00.000Z' },
  { id: 's1', imageDataUrl: sampleDataUrl, mode: 'cat' },
  { id: 'bad', imageDataUrl: 'not-valid', mode: 'booth' },
]);
assert('moodboard deduplicates and filters invalid strips', normalized.length === 1 && normalized[0].mode === 'cat');
assert('lenticular tilt maps left/mid/right to distinct frames',
  lenticularFrameIndex(-0.9, 4) === 0 &&
  lenticularFrameIndex(0.0, 4) === 2 &&
  lenticularFrameIndex(0.95, 4) === 3);
const deA = new Uint8ClampedArray(16 * 16 * 4);
const deB = new Uint8ClampedArray(16 * 16 * 4);
const deOut = new Uint8ClampedArray(16 * 16 * 4);
for (let i = 0; i < deA.length; i += 4) {
  deA.set([40, 40, 40, 255], i);
  deB.set([200, 200, 200, 255], i);
}
blendDoubleExposurePixels(deA, deB, deOut, 16, 16, 0, 0);
assert('double exposure stays neutral B/W and lifts dark base with bright ghost',
  deOut[0] === deOut[1] && deOut[1] === deOut[2] && deOut[0] > 120 && deOut[0] < 245);
assert('single print mode — strip only (no lenticular/double/layout toggle UI exposed)',
  !page.includes('foto-mode-lenticular') && !page.includes('foto-mode-double') && !page.includes('foto-print-modes') && !page.includes('foto-layout-horizontal'));

console.log('photoautomat ok');
