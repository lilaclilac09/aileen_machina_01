/** Berlin Photoautomat print: vertical four-strip, local canvas only. */
import { shapeFaces, type Face } from './photoautomatFaces';

export const SHOT_COUNT = 4;
export const STRIP_WIDTH = 640;
export const STRIP_MARGIN = 32;
export const STRIP_GAP = 26;
export const STRIP_FOOTER = 48;
/** Square, matching the booth glass. h / w. */
export const FRAME_RATIO = 1;
export const SWIPE_COMMIT = 0.72;
/** Countdown beats into each flash, in booth time. The flash times themselves come from the booth data. */
export const COUNT_BEAT_MS = 1000;
export const FLASH_MS = 90;
/** The page runs the booth's shot clock this many times faster, for the camera and the simulation alike. */
export const SHOT_CLOCK_SPEED = 4;
/** Wall time for the four-minute chemistry. */
export const DEVELOP_WALL_MS = 9000;
const MAX_FRAME = 960;

export const CAMERA_CONSTRAINTS: MediaStreamConstraints[] = [
  { audio: false, video: { facingMode: 'user' } },
  { audio: false, video: { facingMode: { ideal: 'user' } } },
  { audio: false, video: true },
];

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const id = globalThis.setTimeout(() => reject(new Error(label)), ms);
    promise.then(
      (value) => {
        globalThis.clearTimeout(id);
        resolve(value);
      },
      (err) => {
        globalThis.clearTimeout(id);
        reject(err);
      },
    );
  });
}

/** Opens the front camera, or the exact device the visitor picked. */
export async function requestUserCamera(deviceId?: string): Promise<MediaStream> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new Error('no camera');
  }
  const tries: MediaStreamConstraints[] = deviceId
    ? [{ audio: false, video: { deviceId: { exact: deviceId } } }]
    : CAMERA_CONSTRAINTS;
  let last: unknown;
  for (const constraints of tries) {
    try {
      return await navigator.mediaDevices.getUserMedia(constraints);
    } catch (err) {
      if (!(err instanceof DOMException) || err.name !== 'OverconstrainedError') throw err;
      last = err;
    }
  }
  throw last instanceof Error ? last : new Error('camera blocked');
}

export type CameraChoice = { deviceId: string; label: string };

/** Every camera the browser can see: built-in, USB, capture cards. Labels appear once permission is granted. */
export async function listCameras(): Promise<CameraChoice[]> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) return [];
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices
    .filter((device) => device.kind === 'videoinput' && device.deviceId)
    .map((device, index) => ({ deviceId: device.deviceId, label: device.label || `camera ${index + 1}` }));
}

export async function attachCameraStream(
  video: HTMLVideoElement,
  stream: MediaStream,
): Promise<void> {
  video.setAttribute('playsinline', 'true');
  video.setAttribute('webkit-playsinline', 'true');
  video.muted = true;
  video.autoplay = true;
  video.playsInline = true;
  video.srcObject = stream;
  await withTimeout(video.play(), 8000, 'camera playback timeout');
}

export function analogLuma(r: number, g: number, b: number): number {
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  return Math.max(0, Math.min(255, (y - 128) * 1.18 + 128));
}

export type StripLayout = 'vertical' | 'horizontal';
export type StripCell = { x: number; y: number; w: number; h: number };

export function stripCells(width = STRIP_WIDTH, layout: StripLayout = 'vertical'): StripCell[] {
  if (layout === 'horizontal') {
    const cell = STRIP_WIDTH - STRIP_MARGIN * 2; // stay square, side-by-side
    return [0, 1, 2, 3].map((i) => ({
      x: STRIP_MARGIN + i * (cell + STRIP_GAP),
      y: STRIP_MARGIN,
      w: cell,
      h: cell,
    }));
  }
  const w = width - STRIP_MARGIN * 2;
  const h = Math.round(w * FRAME_RATIO);
  return [0, 1, 2, 3].map((i) => ({
    x: STRIP_MARGIN,
    y: STRIP_MARGIN + i * (h + STRIP_GAP),
    w,
    h,
  }));
}

export function stripSize(width = STRIP_WIDTH, layout: StripLayout = 'vertical'): { width: number; height: number } {
  const cells = stripCells(width, layout);
  const last = cells[SHOT_COUNT - 1];
  if (layout === 'horizontal') {
    return {
      width: last.x + last.w + STRIP_MARGIN,
      height: last.h + STRIP_MARGIN * 2 + STRIP_FOOTER,
    };
  }
  return {
    width,
    height: last.y + last.h + STRIP_MARGIN + STRIP_FOOTER,
  };
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

export const PHOTO_FILTERS = ['bw', 'warm', 'soft', 'highkey', 'infrared', 'y2k', 'promax'] as const;
export type PhotoFilterId = (typeof PHOTO_FILTERS)[number];

export type DeviceKind = 'macbook' | 'phone';

export function detectDeviceKind(): DeviceKind {
  if (typeof navigator === 'undefined') return 'macbook';
  const ua = navigator.userAgent || '';
  if (/iPhone|Android.*Mobile|Windows Phone/i.test(ua)) return 'phone';
  if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches && window.innerWidth <= 640) {
    return 'phone';
  }
  return 'macbook';
}

export type AngleStatus = 'good' | 'tilt_down' | 'tilt_up' | 'too_dark' | 'backlit';

export type FrameAnalysis = {
  meanLuma: number;
  contrast: number;
  warmth: number;
  subjectY: number;
  angleStatus: AngleStatus;
  angleScore: number;
  recommendedFilter: PhotoFilterId;
  filterReason: 'ir' | 'dim' | 'cool' | 'warm' | 'crisp';
};

/**
 * Analyzes raw pre-filter camera pixels + optional phone pitch (beta degrees)
 * to guide best angle (MacBook ~100-115 deg lid vs Phone ~78-92 deg) and recommend the best filter.
 */
export function analyzeFrameForBooth(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  device: DeviceKind,
  deviceBetaDeg: number | null,
  catMode: boolean,
): FrameAnalysis {
  const step = Math.max(2, Math.floor(Math.min(width, height) / 48));
  let sumY = 0;
  let sumSqY = 0;
  let sumR = 0;
  let sumB = 0;
  let count = 0;
  let brightCount = 0;
  let centerYWeight = 0;
  let centerWeight = 0;

  const xMin = Math.floor(width * 0.22);
  const xMax = Math.floor(width * 0.78);

  for (let y = step; y < height - step; y += step) {
    const ny = y / height;
    for (let x = step; x < width - step; x += step) {
      const i = (y * width + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      sumY += luma;
      sumSqY += luma * luma;
      sumR += r;
      sumB += b;
      count += 1;
      if (luma > 230) brightCount += 1;

      if (x >= xMin && x <= xMax) {
        const rightI = (y * width + (x + step)) * 4;
        const downI = ((y + step) * width + x) * 4;
        const lumaR = 0.299 * data[rightI] + 0.587 * data[rightI + 1] + 0.114 * data[rightI + 2];
        const lumaD = 0.299 * data[downI] + 0.587 * data[downI + 1] + 0.114 * data[downI + 2];
        const edge = Math.abs(luma - lumaR) + Math.abs(luma - lumaD);
        // Weight midtone facial contrast + edges inside the central column
        const midtone = luma > 45 && luma < 225 ? 1.25 : 0.4;
        const w = (edge + 2) * midtone;
        centerYWeight += ny * w;
        centerWeight += w;
      }
    }
  }

  const n = Math.max(1, count);
  const meanLuma = sumY / n;
  const variance = Math.max(0, sumSqY / n - meanLuma * meanLuma);
  const contrast = Math.min(100, Math.sqrt(variance) * 1.4);
  const warmth = (sumR - sumB) / (n * 255);
  const subjectY = centerWeight > 0 ? centerYWeight / centerWeight : 0.44;
  const blownRatio = brightCount / n;

  let angleStatus: AngleStatus = 'good';
  if (meanLuma < 52) {
    angleStatus = 'too_dark';
  } else if (blownRatio > 0.32 && meanLuma > 165) {
    angleStatus = 'backlit';
  } else if (device === 'phone' && deviceBetaDeg !== null) {
    // Phone upright is ~90 deg; ideal slightly-above-eye portrait tilt is 74-96 deg
    if (deviceBetaDeg < 72) angleStatus = 'tilt_down';
    else if (deviceBetaDeg > 102) angleStatus = 'tilt_up';
    else if (subjectY > 0.56) angleStatus = 'tilt_down';
    else if (subjectY < 0.28) angleStatus = 'tilt_up';
  } else if (device === 'macbook') {
    // MacBook lid open >115 deg points up, dropping face lower in the square glass
    if (subjectY > 0.54) angleStatus = 'tilt_down';
    else if (subjectY < 0.29) angleStatus = 'tilt_up';
  } else {
    if (subjectY > 0.56) angleStatus = 'tilt_down';
    else if (subjectY < 0.28) angleStatus = 'tilt_up';
  }

  const idealY = 0.4;
  const yPenalty = Math.min(45, Math.abs(subjectY - idealY) * 140);
  const lightPenalty = meanLuma < 65 ? (65 - meanLuma) * 0.7 : blownRatio > 0.32 ? 22 : 0;
  const angleScore = Math.max(15, Math.min(100, Math.round(100 - yPenalty - lightPenalty)));

  let recommendedFilter: PhotoFilterId = 'bw';
  let filterReason: FrameAnalysis['filterReason'] = 'crisp';
  if (catMode) {
    recommendedFilter = 'bw';
    filterReason = 'crisp';
  } else if (meanLuma < 88) {
    recommendedFilter = 'highkey';
    filterReason = 'dim';
  } else if (warmth < -0.035) {
    recommendedFilter = 'soft';
    filterReason = 'cool';
  } else if (warmth > 0.06 && contrast < 52) {
    recommendedFilter = 'warm';
    filterReason = 'warm';
  } else {
    recommendedFilter = 'bw';
    filterReason = 'crisp';
  }

  return {
    meanLuma,
    contrast,
    warmth,
    subjectY,
    angleStatus,
    angleScore,
    recommendedFilter,
    filterReason,
  };
}

/** Downsamples RGBA to 32x32 luma buffer for real IR motion-fallback detection. */
export function downsampleLuma(data: Uint8ClampedArray, width: number, height: number, grid = 32): Uint8Array {
  const out = new Uint8Array(grid * grid);
  for (let gy = 0; gy < grid; gy += 1) {
    const sy = Math.min(height - 1, Math.floor(((gy + 0.5) * height) / grid));
    for (let gx = 0; gx < grid; gx += 1) {
      const sx = Math.min(width - 1, Math.floor(((gx + 0.5) * width) / grid));
      const i = (sy * width + sx) * 4;
      out[gy * grid + gx] = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    }
  }
  return out;
}

/** Fraction (0..1) of cells whose brightness shifted significantly between two frames. */
export function computeFrameMotion(prev: Uint8Array, next: Uint8Array, threshold = 22): number {
  const len = Math.min(prev.length, next.length);
  if (len === 0) return 0;
  let moved = 0;
  for (let i = 0; i < len; i += 1) {
    if (Math.abs(next[i] - prev[i]) >= threshold) moved += 1;
  }
  return moved / len;
}

/**
 * Booth print grade: black and white, hard contrast, grain, corner falloff.
 * The paper has no colour, so r, g and b always leave equal.
 */
export function applyFilmStill(data: Uint8ClampedArray, width: number, height: number): void {
  const cx = width / 2;
  const cy = height / 2;
  const maxd = Math.hypot(cx, cy) || 1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
      h = (h ^ (h >>> 13)) >>> 0;
      h = Math.imul(h, 1274126177);
      const grain = ((h >>> 0) % 31) - 15;
      const fall = 1 - Math.max(0, Math.hypot(x - cx, y - cy) / maxd - 0.5) * 0.55;
      const v = clampByte(Math.round((analogLuma(data[i], data[i + 1], data[i + 2]) + grain) * fall));
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
    }
  }
}

/**
 * Applies one of the curated booth filters onto RGBA pixel data in-place.
 * - bw: classic Berlin Kotti B&W
 * - warm: warm silver-gelatin archival tone
 * - soft: muted warm color film (tames blue laptop glare)
 * - highkey: lifted bright monochrome for dim rooms
 * - infrared: 红外摄像头 night-vision phosphor/IR camera look with subtle scanlines
 */
export const PROMAX_PANELS = [
  [[22, 108, 116], [255, 91, 168]],   // teal → pink
  [[90, 22, 128], [255, 212, 0]],     // purple → yellow
  [[168, 236, 240], [56, 20, 8]],     // INVERTED: pale cat on umber paper (the fixture's subject is darker than bg)
  [[12, 42, 72], [156, 244, 206]],    // deep navy subject → mint paper (clear value gap)
] as const;

export function applyDuotone(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  shadow: readonly [number, number, number],
  highlight: readonly [number, number, number],
): void {
  const [sr, sg, sb] = shadow;
  const [hr, hg, hb] = highlight;
  const cxp = width / 2;
  const cyp = height / 2;
  const maxdp = Math.hypot(cxp, cyp) || 1;
  // Otsu's global threshold — optimal split between two luma classes.
  const hist = new Uint32Array(256);
  let total = 0;
  let sumAll = 0;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const y0 = (0.299 * r + 0.587 * g + 0.114 * b) | 0;
    hist[y0] += 1;
    total += 1;
    sumAll += y0;
  }
  let sumBg = 0;
  let wBg = 0;
  let bestVariance = 0;
  let pivot = 128;
  for (let t = 0; t < 256; t += 1) {
    wBg += hist[t];
    if (wBg === 0) continue;
    const wFg = total - wBg;
    if (wFg === 0) break;
    sumBg += t * hist[t];
    const mBg = sumBg / wBg;
    const mFg = (sumAll - sumBg) / wFg;
    const between = wBg * wFg * (mBg - mFg) * (mBg - mFg);
    if (between > bestVariance) { bestVariance = between; pivot = t; }
  }
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
      h = (h ^ (h >>> 13)) >>> 0;
      h = Math.imul(h, 1274126177);
      const grain = ((h >>> 0) % 19) - 9;
      const dist = Math.hypot(x - cxp, y - cyp) / maxdp;
      const fall = 1 - Math.max(0, dist - 0.6) * 0.35;
      const i = (y * width + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const y0 = 0.299 * r + 0.587 * g + 0.114 * b;
      if (y0 > pivot) {
        // Background = flat paper wash, tiny paper grain so it never bands
        const paperVar = grain * 1.5;
        data[i] = clampByte(hr + paperVar);
        data[i + 1] = clampByte(hg + paperVar);
        data[i + 2] = clampByte(hb + paperVar);
      } else {
        // Subject = detail ramp pulled toward the shadow hue, edge-weighted by falloff
        const u = 1 - y0 / pivot;
        const a = Math.pow(Math.min(1, Math.max(0, u)), 0.75);
        const mixToHighlight = 1 - a * 0.92;
        const midNoise = grain * 0.7;
        data[i] = clampByte(Math.round((sr + (hr - sr) * mixToHighlight + midNoise) * fall));
        data[i + 1] = clampByte(Math.round((sg + (hg - sg) * mixToHighlight + midNoise) * fall));
        data[i + 2] = clampByte(Math.round((sb + (hb - sb) * mixToHighlight + midNoise) * fall));
      }
    }
  }
}

export function applyPhotoFilter(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  filter: PhotoFilterId = 'bw',
): void {
  if (filter === 'bw') {
    applyFilmStill(data, width, height);
    return;
  }
  if (filter === 'y2k') {
    const source = data.slice();
    const fringe = Math.max(1, Math.round(width / 320));
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const r = source[i - 4 * Math.min(x, fringe)];
        const g = source[i + 1];
        const b = source[i + 2 + 4 * Math.min(width - 1 - x, fringe)];
        const flash = (1 - Math.hypot(x / width - 0.5, y / height - 0.45)) * 36;
        data[i] = r * 1.1 + flash + 20;
        data[i + 1] = g * 1.03 + flash - 6;
        data[i + 2] = b * 1.05 + flash + 36;
      }
    }
    return;
  }
  const cx = width / 2;
  const cy = height / 2;
  const maxd = Math.hypot(cx, cy) || 1;

  for (let y = 0; y < height; y += 1) {
    const scanline = filter === 'infrared' && (y & 3) === 0 ? 0.86 : 1;
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
      h = (h ^ (h >>> 13)) >>> 0;
      h = Math.imul(h, 1274126177);
      const grain = ((h >>> 0) % 25) - 12;
      const dist = Math.hypot(x - cx, y - cy) / maxd;
      const fall = 1 - Math.max(0, dist - 0.52) * 0.48;

      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      if (filter === 'warm') {
        const y0 = 0.299 * r + 0.587 * g + 0.114 * b;
        const lifted = clampByte(((y0 - 120) * 1.12 + 128 + grain * 0.7) * fall);
        data[i] = clampByte(Math.round(lifted * 1.07 + 8));
        data[i + 1] = clampByte(Math.round(lifted * 0.99 + 3));
        data[i + 2] = clampByte(Math.round(lifted * 0.86));
      } else if (filter === 'soft') {
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        const sat = 0.74;
        const lift = 14;
        const nr = (luma + (r - luma) * sat) * 0.96 + lift + 5 + grain * 0.5;
        const ng = (luma + (g - luma) * sat) * 0.95 + lift + 2 + grain * 0.5;
        const nb = (luma + (b - luma) * sat) * 0.9 + lift - 4 + grain * 0.5;
        data[i] = clampByte(Math.round(nr * (0.12 + 0.88 * fall)));
        data[i + 1] = clampByte(Math.round(ng * (0.12 + 0.88 * fall)));
        data[i + 2] = clampByte(Math.round(nb * (0.12 + 0.88 * fall)));
      } else if (filter === 'highkey') {
        const y0 = 0.299 * r + 0.587 * g + 0.114 * b;
        // Gamma-lifted midtones for dim rooms / backlit MacBooks
        const gamma = Math.pow(y0 / 255, 0.74) * 255;
        const v = clampByte(Math.round(((gamma - 128) * 1.14 + 138 + grain * 0.65) * (0.2 + 0.8 * fall)));
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
      } else {
        // infrared (红外摄像头): near-IR night-vision sensor curve + phosphor green glow
        const irSignal = 0.42 * r + 0.5 * g + 0.08 * b;
        const boosted = Math.pow(clampByte(irSignal * 1.18 + 10) / 255, 0.78) * 255;
        const v = clampByte(Math.round((boosted + grain * 0.9) * (0.16 + 0.84 * fall) * scanline));
        // Classic night-vision IR phosphor: deep dark-green shadows, bright mint-white hotspots
        const hot = Math.max(0, v - 190) * 1.45;
        data[i] = clampByte(Math.round(v * 0.22 + hot));
        data[i + 1] = clampByte(Math.round(v * 1.04 + 6));
        data[i + 2] = clampByte(Math.round(v * 0.34 + hot * 0.85));
      }
    }
  }
}

/** Center crop that matches the square glass, in source pixels. */
export function squareCrop(vw: number, vh: number): { sx: number; sy: number; sw: number; sh: number } {
  let cw = vw;
  let ch = Math.round(vw * FRAME_RATIO);
  if (ch > vh) {
    ch = vh;
    cw = Math.max(1, Math.round(vh / FRAME_RATIO));
  }
  return {
    sx: Math.max(0, (vw - cw) / 2),
    sy: Math.max(0, (vh - ch) / 2),
    sw: Math.max(1, cw),
    sh: Math.max(1, ch),
  };
}

/**
 * Stand-in night alley for the simulate path. The figure steps across the four shots
 * so the interval and the upright square frame are visible without a camera.
 */
export function paintSimulationPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  shot: number,
  sway = 0,
): void {
  const figureX = width * (0.28 + shot * 0.1 + sway * 0.035);
  const headR = width * 0.045;
  const lampX = width * 0.78;
  const lampY = height * 0.34;
  for (let y = 0; y < height; y += 1) {
    const ny = y / height;
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      const nx = x / width;
      let hsh = Math.imul(x, 196613) + Math.imul(y, 5039);
      hsh = (hsh ^ (hsh >>> 11)) >>> 0;
      const grit = (hsh % 23) - 11;
      let r = 10 + ny * 22 + grit * 0.15;
      let g = 16 + ny * 20 + grit * 0.12;
      let b = 34 + (1 - ny) * 18 + grit * 0.08;
      if (ny > 0.72) {
        r = 22 + grit * 0.2;
        g = 24 + grit * 0.15;
        b = 28;
      }
      if (nx < 0.34 && ny > 0.08 && ny < 0.84) {
        r = 176 + grit * 1.4;
        g = 170 + grit;
        b = 156 + grit * 0.6;
      }
      const lampD = Math.hypot(x - lampX, y - lampY) / width;
      if (nx > 0.7 && nx < 0.9 && ny > 0.22 && ny < 0.46) {
        r = 228 + grit;
        g = 186;
        b = 120;
      } else if (lampD < 0.28) {
        const glow = (1 - lampD / 0.28) * 0.55;
        r += 90 * glow;
        g += 50 * glow;
        b += 8 * glow;
      }
      const dx = x - figureX;
      const headDy = y - height * 0.48;
      const inHead = dx * dx + headDy * headDy < headR * headR;
      const inBody = Math.abs(dx) < width * 0.055 && y > height * 0.52 && y < height * 0.8;
      if (inHead) {
        r = 198 + grit * 0.4;
        g = 160;
        b = 130;
      } else if (inBody) {
        r = 48 + grit * 0.3;
        g = 52;
        b = 62;
      }
      data[i] = r < 0 ? 0 : r > 255 ? 255 : r;
      data[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      data[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
      data[i + 3] = 255;
    }
  }
}

export type CameraSource = HTMLVideoElement | HTMLCanvasElement;

export function cameraCrop(source: CameraSource) {
  return source instanceof HTMLCanvasElement
    ? squareCrop(source.width, source.height)
    : squareCrop(source.videoWidth, source.videoHeight);
}

/** Keep a local ungraded still so a new strip filter never stacks on the old one. */
export function captureFrame(video: CameraSource): HTMLCanvasElement {
  const crop = cameraCrop(video);
  const scale = Math.min(1, MAX_FRAME / crop.sw);
  const cw = Math.max(1, Math.round(crop.sw * scale));
  const ch = Math.max(1, Math.round(crop.sh * scale));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;
  ctx.save();
  ctx.translate(cw, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, cw, ch);
  ctx.restore();
  return canvas;
}

/** Graded square still for one simulate shot. `sway` is the countdown lean, -1..1. */
export function simulationFrame(
  shot: number,
  sway = 0,
  size = 720,
  filter: PhotoFilterId | null = 'bw',
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const width = size;
  const height = Math.max(1, Math.round(size * FRAME_RATIO));
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;
  const image = ctx.createImageData(width, height);
  paintSimulationPixels(image.data, width, height, shot, sway);
  if (filter) applyPhotoFilter(image.data, width, height, filter);
  ctx.putImageData(image, 0, 0);
  if (filter === 'y2k') paintPurikura(ctx, [], false);
  return canvas;
}

/** Keep the border on the paper and fit each mask to its sitter. */
export function paintPurikura(ctx: CanvasRenderingContext2D, faces: Face[] = [], catAccent = false) {
  const { width, height } = ctx.canvas;
  ctx.save();
  ctx.scale(width / 500, height / 500);
  ctx.globalAlpha = 0.18;
  ctx.globalCompositeOperation = 'screen';
  ctx.filter = 'blur(5px)';
  ctx.drawImage(ctx.canvas, 0, 0, 500, 500);
  ctx.restore();

  ctx.save();
  ctx.scale(width / 500, height / 500);
  ctx.lineJoin = ctx.lineCap = 'round';
  function jewel(x: number, y: number, radius: number, heart = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(radius, radius);
    const shape = new Path2D(heart
      ? 'M0 1 C-2.1 -.4 -.6 -1.6 0 -.6 C.6 -1.6 2.1 -.4 0 1'
      : 'M0 -1 Q.1 -.1 .8 0 Q.1 .1 0 1 Q-.1 .1 -.8 0 Q-.1 -.1 0 -1');
    const shine = ctx.createLinearGradient(0, -1, 0, 1);
    shine.addColorStop(0, '#fff');
    shine.addColorStop(0.45, '#ff4fac');
    shine.addColorStop(1, '#ab1581');
    ctx.strokeStyle = heart ? '#fff' : '#e455ae';
    ctx.lineWidth = 0.16;
    ctx.stroke(shape);
    ctx.fillStyle = heart ? shine : '#fff';
    ctx.fill(shape);
    ctx.restore();
  }
  jewel(54, 156, 34);
  jewel(78, 119, 14);
  jewel(450, 311, 36);
  jewel(414, 337, 15);
  jewel(61, 423, 39, true);
  jewel(109, 456, 20, true);
  jewel(443, 76, 24, true);

  // CAT AUTO: the human in front of the camera is a person, not a cat.
  // Never repaint them as a cat — cat mode is expressed as a small corner
  // corner emblem only. Humans keep their normal per-face purikura accents.
  if (catAccent) {
    ctx.save();
    ctx.translate(446, 62);
    ctx.scale(0.22, 0.22);
    paintMask(ctx, jewel, true);
    ctx.restore();
    jewel(446, 116, 9, true);
  }
  const unit = 500 / width;
  for (const face of faces) {
    const scale = face.eyeSpan * unit / 120;
    ctx.save();
    ctx.translate(face.x * unit, face.y * unit);
    ctx.rotate(face.angle);
    ctx.scale(scale, scale);
    ctx.translate(0, 56);
    paintMask(ctx, jewel, false);
    ctx.restore();
    jewel(face.noseX * unit, face.noseY * unit, 15 * scale, true);
  }
  ctx.restore();
}

function paintMask(
  ctx: CanvasRenderingContext2D,
  jewel: (x: number, y: number, radius: number) => void,
  cat: boolean,
) {
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.save();
    ctx.translate(135, cat ? -175 : -203);
    ctx.rotate(0.48);
    const rim = ctx.createLinearGradient(-70, -20, 65, 45);
    rim.addColorStop(0, '#fff9fc');
    rim.addColorStop(0.42, '#ba82b6');
    rim.addColorStop(0.7, '#f8cde2');
    rim.addColorStop(1, '#fff');
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.ellipse(0, 0, 65, 73, 0, 0, Math.PI * 2);
    ctx.fill();
    const ear = ctx.createRadialGradient(5, 39, 0, 6, 12, 65);
    ear.addColorStop(0, '#fff3fa');
    ear.addColorStop(0.7, '#ffb4d6');
    ear.addColorStop(1, '#d66c9e');
    ctx.fillStyle = ear;
    ctx.beginPath();
    ctx.ellipse(5, 12, 46, 57, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff6fe';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
    jewel(168, cat ? -217 : -245, 12);
    const blush = ctx.createRadialGradient(89, 0, 0, 89, 0, 58);
    blush.addColorStop(0, '#ff5a9a99');
    blush.addColorStop(1, '#ff73bc00');
    ctx.fillStyle = blush;
    ctx.fillRect(30, -58, 118, 116);
    ctx.strokeStyle = '#fffc';
    ctx.lineWidth = 3;
    for (const dy of [-1, 0, 1]) {
      ctx.beginPath();
      ctx.moveTo(66, dy * 9);
      ctx.quadraticCurveTo(106, dy * 22 - 7, 142, dy * 34);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function printFrame(raw: HTMLCanvasElement, filter: PhotoFilterId, cat: boolean, faces: Face[] = [], panelIndex?: number) {
  const frame = document.createElement('canvas');
  frame.width = raw.width;
  frame.height = raw.height;
  const ctx = frame.getContext('2d')!;
  ctx.drawImage(raw, 0, 0);
  const image = ctx.getImageData(0, 0, frame.width, frame.height);
  if (filter === 'promax') {
    // One mode: panel i takes the i-th contrast pair from the reference palette
    const [shadow, highlight] = PROMAX_PANELS[((panelIndex ?? 0) % 4 + 4) % 4];
    applyDuotone(image.data, frame.width, frame.height, shadow, highlight);
    ctx.putImageData(image, 0, 0);
    return frame;
  }
  if (filter === 'y2k') shapeFaces(image, faces);
  applyPhotoFilter(image.data, frame.width, frame.height, filter);
  ctx.putImageData(image, 0, 0);
  if (filter === 'y2k') paintPurikura(ctx, faces, cat);
  return frame;
}

function coverDraw(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  sw: number,
  sh: number,
): void {
  const scale = Math.max(dw / Math.max(sw, 1), dh / Math.max(sh, 1));
  const tw = sw * scale;
  const th = sh * scale;
  ctx.drawImage(source, 0, 0, sw, sh, dx + (dw - tw) / 2, dy + (dh - th) / 2, tw, th);
}

export function composeSheet(frames: HTMLCanvasElement[], filter: PhotoFilterId = 'bw', layout: StripLayout = 'vertical'): HTMLCanvasElement {
  const { width, height } = stripSize(undefined, layout);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  if (filter === 'y2k') {
    const foil = ctx.createLinearGradient(0, 0, width, height);
    ['#f0d8e8', '#f6ecf5', '#ded3ef', '#ecdcef', '#f6f1f8'].forEach((color, index) =>
      foil.addColorStop(index / 4, color));
    ctx.fillStyle = foil;
  } else {
    ctx.fillStyle = '#f8f7f2'; // warm ivory — clean K-booth paper
  }
  ctx.fillRect(0, 0, width, height);
  const cells = stripCells(undefined, layout);
  frames.slice(0, SHOT_COUNT).forEach((frame, i) => {
    const cell = cells[i];
    if (!cell) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(cell.x, cell.y, cell.w, cell.h);
    ctx.clip();
    coverDraw(ctx, frame, cell.x, cell.y, cell.w, cell.h, frame.width, frame.height);
    ctx.restore();
    ctx.strokeStyle = 'rgba(55, 48, 40, 0.18)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cell.x + 0.5, cell.y + 0.5, cell.w - 1, cell.h - 1);
  });
  ctx.textAlign = 'center';
  if (filter === 'y2k') {
    ctx.fillStyle = '#7a4c7c';
    ctx.font = 'italic 21px Georgia, "Times New Roman", serif';
    ctx.fillText('Photoautomat', width / 2, height - 42);
    ctx.fillStyle = '#a596b2';
    ctx.font = '14px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText('BERLIN  2000', width / 2, height - 16);
  } else {
    ctx.fillStyle = '#6e6257';
    ctx.font = 'italic 21px Georgia, "Times New Roman", serif';
    ctx.fillText('Photoautomat', width / 2, height - 48);
    ctx.fillStyle = '#a99f92';
    ctx.font = '14px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText('B E R L I N', width / 2, height - 20);
  }
  ctx.textAlign = 'left';
  return canvas;
}

export type PrintFormat = 'strip' | 'lenticular' | 'double';

/** Maps normalized tilt (-1..1) to an active frame index (0..frameCount-1) for lenticular flip cards. */
export function lenticularFrameIndex(tilt: number, frameCount: number): number {
  if (frameCount <= 1) return 0;
  const clamped = Math.max(-1, Math.min(1, tilt));
  const norm = (clamped + 1) / 2;
  return Math.min(frameCount - 1, Math.floor(norm * frameCount));
}

/**
 * Analog double-exposure blend in pixel space: combines two captured frames using
 * a film-emulsion screen blend with a subtle offset ghost layer so both poses
 * read clearly in high-contrast B/W without blowing out highlights.
 */
export function blendDoubleExposurePixels(
  base: Uint8ClampedArray,
  ghost: Uint8ClampedArray,
  out: Uint8ClampedArray,
  width: number,
  height: number,
  shiftX = 18,
  shiftY = -10,
): void {
  for (let y = 0; y < height; y += 1) {
    const gy = Math.max(0, Math.min(height - 1, y - shiftY));
    for (let x = 0; x < width; x += 1) {
      const gx = Math.max(0, Math.min(width - 1, x - shiftX));
      const i = (y * width + x) * 4;
      const gi = (gy * width + gx) * 4;
      for (let c = 0; c < 3; c += 1) {
        const a = base[i + c] / 255;
        const b = ghost[gi + c] / 255;
        // Film screen blend (additive light) mixed with balanced 52/48 average so shadows stay deep
        const screened = 1 - (1 - a * 0.88) * (1 - b * 0.82);
        const averaged = a * 0.54 + b * 0.46;
        const mixed = screened * 0.55 + averaged * 0.45;
        // Mild S-curve for crisp analog print contrast
        const contrasted = mixed < 0.5
          ? 2 * mixed * mixed
          : 1 - Math.pow(-2 * mixed + 2, 2) / 2;
        out[i + c] = clampByte(Math.round((mixed * 0.65 + contrasted * 0.35) * 255));
      }
      out[i + 3] = 255;
    }
  }
}

/** Composes a single square analog double-exposure print card from the first and last captured frames. */
export function composeDoubleExposure(frames: HTMLCanvasElement[]): HTMLCanvasElement {
  const cardW = 760;
  const cardH = 920;
  const pad = 42;
  const photoSize = cardW - pad * 2;
  const canvas = document.createElement('canvas');
  canvas.width = cardW;
  canvas.height = cardH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  ctx.fillStyle = '#f5f4f0';
  ctx.fillRect(0, 0, cardW, cardH);

  const first = frames[0];
  const second = frames[frames.length - 1] ?? first;
  if (first && second) {
    const aCanvas = document.createElement('canvas');
    aCanvas.width = photoSize;
    aCanvas.height = photoSize;
    const aCtx = aCanvas.getContext('2d', { willReadFrequently: true });

    const bCanvas = document.createElement('canvas');
    bCanvas.width = photoSize;
    bCanvas.height = photoSize;
    const bCtx = bCanvas.getContext('2d', { willReadFrequently: true });

    if (aCtx && bCtx) {
      coverDraw(aCtx, first, 0, 0, photoSize, photoSize, first.width, first.height);
      // Slight scale + offset on second exposure so two similar frames still create a visible dreamy echo
      bCtx.save();
      bCtx.translate(photoSize / 2, photoSize / 2);
      bCtx.scale(1.045, 1.045);
      bCtx.translate(-photoSize / 2, -photoSize / 2);
      coverDraw(bCtx, second, 0, 0, photoSize, photoSize, second.width, second.height);
      bCtx.restore();

      const aData = aCtx.getImageData(0, 0, photoSize, photoSize).data;
      const bData = bCtx.getImageData(0, 0, photoSize, photoSize).data;
      const outImg = aCtx.createImageData(photoSize, photoSize);
      blendDoubleExposurePixels(aData, bData, outImg.data, photoSize, photoSize, 18, -10);
      aCtx.putImageData(outImg, 0, 0);
      ctx.drawImage(aCanvas, pad, pad);
    }
  }

  ctx.strokeStyle = 'rgba(30, 30, 30, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(pad + 0.5, pad + 0.5, photoSize - 1, photoSize - 1);

  ctx.fillStyle = 'rgba(30, 30, 30, 0.48)';
  ctx.font = '20px "Courier New", ui-monospace, monospace';
  ctx.fillText('PHOTOAUTOMAT  ·  DOUBLE EXP', pad, cardH - 44);
  return canvas;
}

/** Composes a printable vertical-rib interlaced lenticular card from captured frames. */
export function composeLenticularSheet(frames: HTMLCanvasElement[], ribWidth = 4): HTMLCanvasElement {
  const cardW = 760;
  const cardH = 920;
  const pad = 42;
  const photoSize = cardW - pad * 2;
  const canvas = document.createElement('canvas');
  canvas.width = cardW;
  canvas.height = cardH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = '#f5f4f0';
  ctx.fillRect(0, 0, cardW, cardH);

  const usable = frames.slice(0, SHOT_COUNT);
  if (usable.length > 0) {
    const normalized = usable.map((frame) => {
      const tmp = document.createElement('canvas');
      tmp.width = photoSize;
      tmp.height = photoSize;
      const tCtx = tmp.getContext('2d');
      if (tCtx) coverDraw(tCtx, frame, 0, 0, photoSize, photoSize, frame.width, frame.height);
      return tmp;
    });
    const rib = Math.max(2, Math.round(ribWidth));
    for (let x = 0; x < photoSize; x += rib) {
      const idx = Math.floor(x / rib) % normalized.length;
      const w = Math.min(rib, photoSize - x);
      ctx.drawImage(normalized[idx], x, 0, w, photoSize, pad + x, pad, w, photoSize);
      // Subtle lenticular ridge highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(pad + x, pad, 1, photoSize);
    }
  }

  ctx.strokeStyle = 'rgba(30, 30, 30, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(pad + 0.5, pad + 0.5, photoSize - 1, photoSize - 1);

  ctx.fillStyle = 'rgba(30, 30, 30, 0.48)';
  ctx.font = '20px "Courier New", ui-monospace, monospace';
  ctx.fillText('PHOTOAUTOMAT  ·  LENTICULAR', pad, cardH - 44);
  return canvas;
}

export function downloadCanvas(canvas: HTMLCanvasElement, filename: string): Promise<void> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('sheet failed'));
        return;
      }
      const href = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = href;
      a.download = filename;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(href), 1500);
      resolve();
    }, 'image/png');
  });
}

export type CatJumpCamera = {
  canvas: HTMLCanvasElement;
  triggerJump: () => void;
  reset: () => void;
  isJumped: () => boolean;
  dispose: () => void;
};

/**
 * Read the synthetic camera directly: WebKit can leave captureStream() at zero videoWidth.
 * Starts on an empty desk (proving zero false triggers); once triggered, a cat
 * springs onto the laptop camera frame and gently shifts across the four shots.
 */
export function createCatJumpCamera(
  catImageUrl = '/tools/photoautomat/cat-sim.jpg',
): CatJumpCamera {
  const size = 480;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const catImg = new Image();
  catImg.crossOrigin = 'anonymous';
  let catLoaded = false;
  catImg.onload = () => {
    catLoaded = true;
  };
  catImg.src = catImageUrl;

  let jumped = false;
  let jumpAt = 0;

  const drawFrame = () => {
    if (!ctx) return;
    const now = performance.now();

    // Empty desk / room backdrop behind a laptop camera (no cat-like shapes)
    const wall = ctx.createLinearGradient(0, 0, 0, size);
    wall.addColorStop(0, '#c8c0b4');
    wall.addColorStop(0.7, '#9c9286');
    wall.addColorStop(1, '#5d5349');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, size, size);

    // Subtle sunlit window rectangle on the left
    ctx.fillStyle = 'rgba(248, 244, 232, 0.32)';
    ctx.fillRect(28, 36, 130, 190);

    // Desk plane + subtle laptop edge at bottom
    ctx.fillStyle = '#4a4139';
    ctx.fillRect(0, size * 0.78, size, size * 0.22);
    ctx.fillStyle = '#2d2d30';
    ctx.fillRect(size * 0.14, size * 0.88, size * 0.72, size * 0.12);

    if (jumped && catLoaded) {
      const elapsed = Math.max(0, now - jumpAt);
      const t = Math.min(1, elapsed / 420);
      // Ease-out back curve so the cat visibly springs up onto the PC
      const ease = 1 - Math.pow(1 - t, 3);
      const swayX = t >= 1 ? Math.sin(elapsed / 520) * 14 : 0;
      const bobY = t >= 1 ? Math.cos(elapsed / 680) * 6 : 0;
      const drawW = size * 0.92;
      const drawH = size * 0.92;
      const x = (size - drawW) / 2 + swayX;
      const y = size - ease * (drawH + size * 0.04) + bobY;
      ctx.drawImage(catImg, x, y, drawW, drawH);
    }
  };

  drawFrame();
  const timer = window.setInterval(drawFrame, 50);

  return {
    canvas,
    triggerJump() {
      if (!jumped) {
        jumped = true;
        jumpAt = performance.now();
        drawFrame();
      }
    },
    reset() {
      jumped = false;
      jumpAt = 0;
      drawFrame();
    },
    isJumped: () => jumped,
    dispose() {
      window.clearInterval(timer);
    },
  };
}
