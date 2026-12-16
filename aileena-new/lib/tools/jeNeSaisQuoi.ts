export type StickerShape = 'ticket' | 'oval' | 'seal' | 'stamp' | 'slip';

export type StickerGroup = 'version' | 'demure' | 'woman';

export type MirrorSticker = {
  id: string;
  group: StickerGroup;
  label: string;
  sub: string;
  cue: string;
  shape: StickerShape;
  bg: string;
  ink: string;
  accent: string;
  /** Default scattered position (% of board) surrounding the Mirror. */
  homeX: number;
  homeY: number;
  tilt: number;
  serial?: string;
};

export type PlacedSticker = {
  id: string;
  /** Percentage coordinates on the board (0..100). */
  x: number;
  y: number;
  tilt: number;
  z: number;
  inMirror: boolean;
  /** Present only for user-uploaded photo stickers. */
  photoDataUrl?: string;
  photoLabel?: string;
};

export const MIRROR_STICKERS: MirrorSticker[] = [
  // Top arc — surrounding the Mirror
  {
    id: 'french',
    group: 'woman',
    label: 'French',
    sub: 'FR · 01',
    cue: 'undone hair, bare lip, effortless contradiction',
    shape: 'ticket',
    bg: '#f7f3eb',
    ink: '#2d2822',
    accent: '#9d483f',
    homeX: 14,
    homeY: 11,
    tilt: -6,
    serial: '№ 014',
  },
  {
    id: 'chinese',
    group: 'woman',
    label: 'Chinese',
    sub: 'CN · 02',
    cue: 'ink-wash grace, jade stillness, silk collar',
    shape: 'oval',
    bg: '#edf2ee',
    ink: '#24332f',
    accent: '#6f968b',
    homeX: 33,
    homeY: 7,
    tilt: 3,
  },
  {
    id: 'sexy-brain',
    group: 'version',
    label: 'Sexy Brain',
    sub: 'WIT',
    cue: 'sharp wit in a quiet voice, midnight margin notes',
    shape: 'seal',
    bg: '#e9f2f0',
    ink: '#1f3638',
    accent: '#4aa39b',
    homeX: 52,
    homeY: 6,
    tilt: -4,
  },
  {
    id: 'italian',
    group: 'woman',
    label: 'Italian',
    sub: 'IT · 03',
    cue: 'sun-warmed skin, espresso poise, linen & gold',
    shape: 'ticket',
    bg: '#f8efe2',
    ink: '#3a281a',
    accent: '#c88753',
    homeX: 71,
    homeY: 8,
    tilt: 5,
    serial: '№ 028',
  },
  {
    id: 'slavic',
    group: 'woman',
    label: 'Slavic',
    sub: 'SLV',
    cue: 'high cheekbones, winter frost, folklore gaze',
    shape: 'stamp',
    bg: '#eef1f5',
    ink: '#25313d',
    accent: '#8295a8',
    homeX: 88,
    homeY: 13,
    tilt: -5,
  },

  // Left flank
  {
    id: 'sporty',
    group: 'version',
    label: 'Sporty',
    sub: 'MOTION',
    cue: 'sweat-sheen collarbone, unbothered stride',
    shape: 'ticket',
    bg: '#edf2ec',
    ink: '#22352f',
    accent: '#5c8c78',
    homeX: 9,
    homeY: 29,
    tilt: 4,
    serial: '№ 009',
  },
  {
    id: 'vulnerability',
    group: 'version',
    label: 'Vulnerability',
    sub: 'OPEN',
    cue: 'unguarded gaze, damp lashes, soft wrists',
    shape: 'oval',
    bg: '#f9f1ec',
    ink: '#4d3a34',
    accent: '#cfaea1',
    homeX: 11,
    homeY: 47,
    tilt: -3,
  },
  {
    id: 'architectural',
    group: 'version',
    label: 'Architectural',
    sub: 'LINE',
    cue: 'bone structure as concrete, cantilevered collar',
    shape: 'ticket',
    bg: '#f2eee6',
    ink: '#2b2824',
    accent: '#7a7468',
    homeX: 10,
    homeY: 65,
    tilt: -7,
    serial: '№ 041',
  },
  {
    id: 'quiet-velvet',
    group: 'demure',
    label: 'Quiet Velvet',
    sub: 'DEMURE I',
    cue: 'old-library stillness, slow cadence',
    shape: 'slip',
    bg: '#f1eaec',
    ink: '#3d2c32',
    accent: '#8c6b75',
    homeX: 13,
    homeY: 82,
    tilt: 5,
  },

  // Right flank
  {
    id: 'fashion',
    group: 'version',
    label: 'Fashion',
    sub: 'DRAPE',
    cue: 'bias-cut silk, wrong-shoe theory',
    shape: 'stamp',
    bg: '#f7f1e8',
    ink: '#29231d',
    accent: '#b85c4f',
    homeX: 90,
    homeY: 30,
    tilt: 6,
  },
  {
    id: 'demure',
    group: 'version',
    label: 'Demure',
    sub: 'STILL',
    cue: 'lowered eyes, gravity in the pause',
    shape: 'seal',
    bg: '#f6f2e9',
    ink: '#363029',
    accent: '#a99d8d',
    homeX: 89,
    homeY: 48,
    tilt: -4,
  },
  {
    id: 'desperation',
    group: 'version',
    label: 'Desperation',
    sub: '2 A.M.',
    cue: 'smudged kohl, breathless edge of wanting',
    shape: 'seal',
    bg: '#f3e5e4',
    ink: '#4d2022',
    accent: '#a8474a',
    homeX: 90,
    homeY: 66,
    tilt: 7,
  },
  {
    id: 'russian',
    group: 'woman',
    label: 'Russian',
    sub: 'RU · 07',
    cue: 'snow light, dark velvet, literary intensity',
    shape: 'seal',
    bg: '#f4eaec',
    ink: '#3a1e24',
    accent: '#94434e',
    homeX: 86,
    homeY: 83,
    tilt: -6,
  },

  // Bottom arc
  {
    id: 'physical-emotional',
    group: 'version',
    label: 'Physical & Emotional',
    sub: 'PULSE',
    cue: 'heartbeat at the throat, warmth before words',
    shape: 'slip',
    bg: '#f9eee8',
    ink: '#492b24',
    accent: '#c48372',
    homeX: 29,
    homeY: 88,
    tilt: -2,
  },
  {
    id: 'sharp-porcelain',
    group: 'demure',
    label: 'Sharp Porcelain',
    sub: 'DEMURE II',
    cue: 'cool poise, iron under silk',
    shape: 'stamp',
    bg: '#eff4f2',
    ink: '#243430',
    accent: '#849e95',
    homeX: 46,
    homeY: 89,
    tilt: 3,
  },
  {
    id: 'warm-ink',
    group: 'demure',
    label: 'Warm Ink',
    sub: 'DEMURE III',
    cue: 'tea steam, soft-spoken precision',
    shape: 'oval',
    bg: '#f6f0e6',
    ink: '#342c22',
    accent: '#9a8870',
    homeX: 61,
    homeY: 89,
    tilt: -3,
  },
  {
    id: 'undone-lace',
    group: 'demure',
    label: 'Undone Lace',
    sub: 'DEMURE IV',
    cue: 'half-tucked collar, shy laugh, bare ankles',
    shape: 'oval',
    bg: '#faf4ee',
    ink: '#4d3f38',
    accent: '#d2bfb1',
    homeX: 74,
    homeY: 87,
    tilt: 4,
  },
  {
    id: 'british',
    group: 'woman',
    label: 'British',
    sub: 'UK',
    cue: 'dry wit, rain-damp trench, vintage knit',
    shape: 'stamp',
    bg: '#eef1ec',
    ink: '#2b332c',
    accent: '#6f8270',
    homeX: 21,
    homeY: 19,
    tilt: 4,
  },
  {
    id: 'german',
    group: 'woman',
    label: 'German',
    sub: 'DE',
    cue: 'bare face, Bauhaus line, clear-eyed composure',
    shape: 'ticket',
    bg: '#f2f1ed',
    ink: '#252624',
    accent: '#7c7e79',
    homeX: 78,
    homeY: 19,
    tilt: -4,
    serial: '№ 004',
  },
];

export function getStickerById(id: string): MirrorSticker | undefined {
  return MIRROR_STICKERS.find((s) => s.id === id);
}

/** True when a percentage coordinate (x, y) sits inside the central oval Mirror. */
export function isInsideMirror(x: number, y: number): boolean {
  const cx = 50;
  const cy = 50;
  const rx = 25;
  const ry = 31;
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  return dx * dx + dy * dy <= 1.05;
}

/** Initial board: all 19 tickets/stickers surrounding the Mirror, with 3 softly resting inside to invite play. */
export function createInitialPlacements(): PlacedSticker[] {
  const starterInMirror: Record<string, { x: number; y: number; tilt: number }> = {
    french: { x: 43, y: 39, tilt: -5 },
    demure: { x: 57, y: 46, tilt: 4 },
    vulnerability: { x: 47, y: 55, tilt: -2 },
  };
  return MIRROR_STICKERS.map((s, idx) => {
    const start = starterInMirror[s.id];
    if (start) {
      return { id: s.id, x: start.x, y: start.y, tilt: start.tilt, z: 10 + idx, inMirror: true };
    }
    return { id: s.id, x: s.homeX, y: s.homeY, tilt: s.tilt, z: idx + 1, inMirror: false };
  });
}

export type MirrorReflection = {
  names: string[];
  whisper: string;
  palette: string[];
  auraA: string;
  auraB: string;
};

export function reflectMirror(placed: PlacedSticker[]): MirrorReflection {
  const active = placed
    .filter((p) => p.inMirror)
    .sort((a, b) => a.z - b.z)
    .map((p) => getStickerById(p.id))
    .filter((s): s is MirrorSticker => Boolean(s));

  const names = active.map((s) => s.label);
  const palette = Array.from(new Set(active.map((s) => s.accent))).slice(0, 6);
  const auraA = active[0]?.bg ?? '#fffdf8';
  const auraB = active[1]?.accent ?? active[0]?.accent ?? '#d7cfc2';

  const ids = new Set(active.map((s) => s.id));
  const hasTension = ids.has('desperation') || ids.has('vulnerability');
  const hasDemure =
    ids.has('demure') ||
    ids.has('quiet-velvet') ||
    ids.has('sharp-porcelain') ||
    ids.has('warm-ink') ||
    ids.has('undone-lace');
  const hasMind = ids.has('sexy-brain') || ids.has('architectural');
  const hasMotion = ids.has('sporty') || ids.has('physical-emotional');

  let whisper = 'drag tickets & stickers into the Mirror';
  if (active.length === 0) {
    whisper = 'drag tickets & stickers into the Mirror';
  } else if (hasDemure && hasTension) {
    whisper = 'still surface, soft voltage underneath — born natural beautiful.';
  } else if (hasMind && hasDemure) {
    whisper = 'quiet intellect held in milk and silk.';
  } else if (hasMotion && hasTension) {
    whisper = 'alive in the room before a single word.';
  } else if (active.length === 1) {
    whisper = active[0].cue + '.';
  } else {
    whisper = `${active[0].cue} · ${active[active.length - 1].cue}.`;
  }

  return { names, whisper, palette, auraA, auraB };
}

/** Exports the current soft milk board + Mirror + placed tickets/stickers to a PNG. */
export async function renderMirrorPng(
  placed: PlacedSticker[],
  reflection: MirrorReflection,
): Promise<string> {
  const W = 1400;
  const H = 980;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  // Soft milk gradient background
  const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.48, 40, W * 0.5, H * 0.5, W * 0.65);
  bgGrad.addColorStop(0, '#fffdf9');
  bgGrad.addColorStop(0.6, '#faf5ec');
  bgGrad.addColorStop(1, '#f1e9dc');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Header whisper
  ctx.fillStyle = 'rgba(42, 36, 29, 0.52)';
  ctx.font = '500 14px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('JE NE SAIS QUOI · THE MIRROR', W / 2, 46);

  ctx.fillStyle = '#241f19';
  ctx.font = '500 22px "Nunito", system-ui, sans-serif';
  ctx.fillText('woman. woman. woman. you are born natural beautiful.', W / 2, 78);

  // Central oval Mirror
  const cx = W * 0.5;
  const cy = H * 0.52;
  const rx = W * 0.23;
  const ry = H * 0.34;

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  const mirrorGrad = ctx.createRadialGradient(cx - rx * 0.2, cy - ry * 0.25, 20, cx, cy, ry * 1.1);
  mirrorGrad.addColorStop(0, '#ffffff');
  mirrorGrad.addColorStop(0.55, reflection.auraA);
  mirrorGrad.addColorStop(1, '#ede6da');
  ctx.fillStyle = mirrorGrad;
  ctx.shadowColor = 'rgba(42, 36, 29, 0.10)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 14;
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(42, 36, 29, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(cx, cy, rx - 10, ry - 10, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Load any user photo stickers
  const photoMap = new Map<string, HTMLImageElement>();
  await Promise.all(
    placed
      .filter((p) => p.photoDataUrl)
      .map(
        (p) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => {
              photoMap.set(p.id, img);
              resolve();
            };
            img.onerror = () => resolve();
            img.src = p.photoDataUrl!;
          }),
      ),
  );

  // Draw placed items in z-order (only Mirror items + gently faded rim items)
  const ordered = [...placed].sort((a, b) => a.z - b.z);
  for (const item of ordered) {
    const px = (item.x / 100) * W;
    const py = 90 + (item.y / 100) * (H - 160);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate((item.tilt * Math.PI) / 180);
    ctx.globalAlpha = item.inMirror ? 1 : 0.72;

    if (item.photoDataUrl) {
      const img = photoMap.get(item.id);
      const pw = 126;
      const ph = 142;
      ctx.fillStyle = '#fffdf9';
      ctx.shadowColor = 'rgba(42,36,29,0.14)';
      ctx.shadowBlur = 14;
      ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
      ctx.shadowBlur = 0;
      if (img) {
        const scale = Math.min((pw - 16) / img.naturalWidth, (ph - 34) / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.drawImage(img, -dw / 2, -ph / 2 + 8 + (ph - 34 - dh) / 2, dw, dh);
      }
      ctx.restore();
      continue;
    }

    const s = getStickerById(item.id);
    if (!s) {
      ctx.restore();
      continue;
    }

    ctx.shadowColor = 'rgba(42, 36, 29, 0.12)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;

    if (s.shape === 'seal') {
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fillStyle = s.bg;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = s.accent;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (s.shape === 'oval') {
      ctx.beginPath();
      ctx.ellipse(0, 0, 68, 30, 0, 0, Math.PI * 2);
      ctx.fillStyle = s.bg;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      const w = 136;
      const h = 48;
      ctx.fillStyle = s.bg;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(42,36,29,0.14)';
      ctx.lineWidth = 1;
      ctx.strokeRect(-w / 2, -h / 2, w, h);
    }

    ctx.fillStyle = s.accent;
    ctx.beginPath();
    ctx.arc(0, -11, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = s.ink;
    ctx.font = '600 14px "Nunito", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.label, 0, 8);

    ctx.restore();
  }

  // Footer reflection line
  ctx.fillStyle = 'rgba(36, 31, 25, 0.68)';
  ctx.font = 'italic 17px "Nunito", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(reflection.whisper, W / 2, H - 36);

  return canvas.toDataURL('image/png');
}
