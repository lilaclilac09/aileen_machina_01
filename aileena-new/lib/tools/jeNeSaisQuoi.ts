export type RegisterId =
  | 'sporty'
  | 'fashion'
  | 'architectural'
  | 'vulnerability'
  | 'physical-emotional'
  | 'sexy-brain'
  | 'demure'
  | 'desperation';

export type DemureShadeId =
  | 'quiet-velvet'
  | 'sharp-porcelain'
  | 'warm-ink'
  | 'undone-lace';

export type ArchetypeId =
  | 'italian'
  | 'slavic'
  | 'french'
  | 'british'
  | 'german'
  | 'chinese'
  | 'russian';

export type BoardSurface = 'paper' | 'vellum' | 'darkroom';

export type MotifKind =
  | 'chalk-track'
  | 'bias-drape'
  | 'cantilever'
  | 'water-ripple'
  | 'pulse-wave'
  | 'margin-notes'
  | 'silk-fold'
  | 'kohl-smudge'
  | 'sun-stone'
  | 'frost-facet'
  | 'ink-stripe'
  | 'rain-check'
  | 'bauhaus-grid'
  | 'jade-wash'
  | 'velvet-arch';

export type MoodFragment = {
  id: string;
  group: 'register' | 'demure' | 'archetype';
  label: string;
  kicker: string;
  cue: string;
  material: string;
  poise: string;
  colors: [string, string, string];
  motif: MotifKind;
  tilt: number;
};

export type UserPin = {
  id: string;
  kind: 'photo' | 'note';
  text?: string;
  imageDataUrl?: string;
  tilt: number;
};

export const REGISTERS: MoodFragment[] = [
  {
    id: 'sporty',
    group: 'register',
    label: 'Sporty',
    kicker: '01 · MOTION',
    cue: 'sweat-sheen collarbone, windbreaker over bare shoulder',
    material: 'nylon · court chalk · salt skin',
    poise: 'unbothered stride, zero apology',
    colors: ['#e9ece6', '#2e5d56', '#d87b52'],
    motif: 'chalk-track',
    tilt: -1.4,
  },
  {
    id: 'fashion',
    group: 'register',
    label: 'Fashion',
    kicker: '02 · SILHOUETTE',
    cue: 'bias-cut silk, wrong-shoe theory, sharp collar',
    material: 'charmeuse · wool gabardine · lacquer',
    poise: 'runway nonchalance in a grocery aisle',
    colors: ['#f2ede3', '#1c1915', '#b94132'],
    motif: 'bias-drape',
    tilt: 1.1,
  },
  {
    id: 'architectural',
    group: 'register',
    label: 'Architectural',
    kicker: '03 · STRUCTURE',
    cue: 'bone structure as concrete, cantilevered lapel',
    material: 'travertine · raw linen · brushed steel',
    poise: 'negative space does the talking',
    colors: ['#ebe7de', '#5f5b52', '#1f2326'],
    motif: 'cantilever',
    tilt: -0.6,
  },
  {
    id: 'vulnerability',
    group: 'register',
    label: 'Vulnerability',
    kicker: '04 · OPEN',
    cue: 'unguarded gaze, damp lashes, soft wrists',
    material: 'sheer organza · warm milk · thin paper',
    poise: 'nothing armored, nothing to prove',
    colors: ['#f6efe8', '#cbb8ac', '#7f6960'],
    motif: 'water-ripple',
    tilt: 1.6,
  },
  {
    id: 'physical-emotional',
    group: 'register',
    label: 'Physical & Emotional',
    kicker: '05 · PULSE',
    cue: 'heartbeat at the throat, warmth before the sentence',
    material: 'suede · rose clay · skin temperature',
    poise: 'posture that feels before it speaks',
    colors: ['#f4e8e2', '#c07c6b', '#4d2b26'],
    motif: 'pulse-wave',
    tilt: -1.1,
  },
  {
    id: 'sexy-brain',
    group: 'register',
    label: 'Sexy Brain',
    kicker: '06 · INTELLECT',
    cue: 'sharp wit in a quiet voice, margin notes at midnight',
    material: 'fountain ink · tortoise frame · vellum',
    poise: 'dangerous curiosity, slow smile',
    colors: ['#eef0ec', '#1e353b', '#00a99f'],
    motif: 'margin-notes',
    tilt: 0.9,
  },
  {
    id: 'demure',
    group: 'register',
    label: 'Demure',
    kicker: '07 · RESTRAINT',
    cue: 'lowered eyes, clean hem, gravity in the pause',
    material: 'matte silk · pearl button · rice paper',
    poise: 'withholding as magnetism',
    colors: ['#f5f1e8', '#9c9284', '#2e2923'],
    motif: 'silk-fold',
    tilt: -0.8,
  },
  {
    id: 'desperation',
    group: 'register',
    label: 'Desperation',
    kicker: '08 · TENSION',
    cue: 'smudged kohl at 2 a.m., breathless edge of wanting',
    material: 'crushed velvet · wet asphalt · red wax',
    poise: 'raw urgency that breaks the polite frame',
    colors: ['#261d1c', '#8c2d2d', '#e8d8cc'],
    motif: 'kohl-smudge',
    tilt: 1.8,
  },
];

export const DEMURE_SHADES: MoodFragment[] = [
  {
    id: 'quiet-velvet',
    group: 'demure',
    label: 'Quiet Velvet',
    kicker: 'DEMURE · I',
    cue: 'old-library stillness, slow cadence, shadowed collarbone',
    material: 'dark plum velvet · cedar',
    poise: 'unhurried, almost inaudible',
    colors: ['#e8e1df', '#5a4249', '#241a1d'],
    motif: 'silk-fold',
    tilt: -1.2,
  },
  {
    id: 'sharp-porcelain',
    group: 'demure',
    label: 'Sharp Porcelain',
    kicker: 'DEMURE · II',
    cue: 'cool poise, iron under silk, immaculate distance',
    material: 'celadon glaze · crisp poplin',
    poise: 'polite smile, untouchable spine',
    colors: ['#eff2ef', '#8ea39b', '#22302c'],
    motif: 'cantilever',
    tilt: 0.7,
  },
  {
    id: 'warm-ink',
    group: 'demure',
    label: 'Warm Ink',
    kicker: 'DEMURE · III',
    cue: 'tea steam, attentive listening, soft-spoken precision',
    material: 'sumi ink · unbleached cotton',
    poise: 'gentle presence that anchors the room',
    colors: ['#f3ede2', '#8f7d67', '#2b241c'],
    motif: 'jade-wash',
    tilt: -0.5,
  },
  {
    id: 'undone-lace',
    group: 'demure',
    label: 'Undone Lace',
    kicker: 'DEMURE · IV',
    cue: 'half-tucked collar, shy laugh, bare ankles',
    material: 'vintage lace · washed linen',
    poise: 'modesty that accidentally disarms',
    colors: ['#f7f2ec', '#d5c3b6', '#6b5850'],
    motif: 'water-ripple',
    tilt: 1.3,
  },
];

export const ARCHETYPES: MoodFragment[] = [
  {
    id: 'italian',
    group: 'archetype',
    label: 'Italian',
    kicker: 'TYPE · IT',
    cue: 'sun-warmed skin, espresso poise, linen & gold',
    material: 'terracotta · olive silk · 18k hoop',
    poise: 'unapologetic warmth, effortless cinema',
    colors: ['#f4ead8', '#c8844c', '#3c2516'],
    motif: 'sun-stone',
    tilt: -1.0,
  },
  {
    id: 'slavic',
    group: 'archetype',
    label: 'Slavic',
    kicker: 'TYPE · SLV',
    cue: 'high cheekbones, winter frost, steel gaze',
    material: 'silver birch · shearling · cold glass',
    poise: 'folklore melancholy with sharp edges',
    colors: ['#eaedf0', '#7e90a1', '#1e2832'],
    motif: 'frost-facet',
    tilt: 1.2,
  },
  {
    id: 'french',
    group: 'archetype',
    label: 'French',
    kicker: 'TYPE · FR',
    cue: 'undone hair, bare lip, trench over nothing planned',
    material: 'navy wool · newsprint · espresso',
    poise: 'effortless contradiction, never over-tried',
    colors: ['#f2efe8', '#3c4959', '#9d382f'],
    motif: 'ink-stripe',
    tilt: -0.7,
  },
  {
    id: 'british',
    group: 'archetype',
    label: 'British',
    kicker: 'TYPE · UK',
    cue: 'dry wit, rain-damp trench, vintage knit',
    material: 'tweed · wet slate · moss wool',
    poise: 'cool understatement, arched eyebrow',
    colors: ['#e9ece6', '#566958', '#252924'],
    motif: 'rain-check',
    tilt: 0.8,
  },
  {
    id: 'german',
    group: 'archetype',
    label: 'German',
    kicker: 'TYPE · DE',
    cue: 'bare face, Bauhaus line, clear-eyed composure',
    material: 'matte black · concrete · raw silver',
    poise: 'zero ornament, total clarity',
    colors: ['#eeede9', '#6e706c', '#161716'],
    motif: 'bauhaus-grid',
    tilt: -0.4,
  },
  {
    id: 'chinese',
    group: 'archetype',
    label: 'Chinese',
    kicker: 'TYPE · CN',
    cue: 'ink-wash grace, jade stillness, modern silk collar',
    material: 'celadon jade · mulberry silk · pine ink',
    poise: 'quiet depth, bone-clean silhouette',
    colors: ['#eff2eb', '#5d8a7e', '#1a2926'],
    motif: 'jade-wash',
    tilt: 1.0,
  },
  {
    id: 'russian',
    group: 'archetype',
    label: 'Russian',
    kicker: 'TYPE · RU',
    cue: 'snow light, dark velvet, literary intensity',
    material: 'crimson velvet · white frost · antique gold',
    poise: 'regal bearing with a storm underneath',
    colors: ['#ece7e4', '#7a2c36', '#191417'],
    motif: 'velvet-arch',
    tilt: -1.5,
  },
];

export type MoodPreset = {
  id: string;
  label: string;
  registers: RegisterId[];
  demureShades: DemureShadeId[];
  archetypes: ArchetypeId[];
  surface: BoardSurface;
};

export const MOOD_PRESETS: MoodPreset[] = [
  {
    id: 'born-natural',
    label: 'Born Natural',
    registers: ['architectural', 'sexy-brain', 'demure', 'vulnerability'],
    demureShades: ['sharp-porcelain'],
    archetypes: ['french', 'chinese'],
    surface: 'paper',
  },
  {
    id: 'midnight-piste',
    label: '2 a.m. Piste',
    registers: ['fashion', 'desperation', 'physical-emotional'],
    demureShades: ['quiet-velvet'],
    archetypes: ['italian', 'russian'],
    surface: 'darkroom',
  },
  {
    id: 'court-to-salon',
    label: 'Court to Salon',
    registers: ['sporty', 'architectural', 'sexy-brain'],
    demureShades: ['warm-ink'],
    archetypes: ['german', 'british'],
    surface: 'vellum',
  },
  {
    id: 'winter-lace',
    label: 'Winter Lace',
    registers: ['vulnerability', 'demure', 'desperation'],
    demureShades: ['undone-lace'],
    archetypes: ['slavic', 'french'],
    surface: 'vellum',
  },
];

export type BeautySynthesis = {
  formula: string;
  palette: string[];
  poiseLine: string;
  pisteLine: string;
  materials: string[];
  fragments: MoodFragment[];
};

export function synthesizeNaturalBeauty(
  registers: RegisterId[],
  demureShades: DemureShadeId[],
  archetypes: ArchetypeId[],
): BeautySynthesis {
  const regItems = REGISTERS.filter((r) => registers.includes(r.id as RegisterId));
  const demItems = DEMURE_SHADES.filter((d) => demureShades.includes(d.id as DemureShadeId));
  const archItems = ARCHETYPES.filter((a) => archetypes.includes(a.id as ArchetypeId));
  const fragments = [...archItems, ...regItems, ...demItems];

  const archText = archItems.map((a) => a.label).join(' × ');
  const regText = regItems.map((r) => r.label).join(' + ');
  const demText = demItems.length > 0 ? `(${demItems.map((d) => d.label).join(', ')})` : '';
  const parts = [archText, [regText, demText].filter(Boolean).join(' ')].filter(Boolean);
  const formula = parts.length > 0 ? parts.join(' · ') : 'Uncomposed — pick fragments to distill';

  const paletteSet: string[] = [];
  for (const f of fragments) {
    for (const c of f.colors) {
      if (!paletteSet.includes(c)) paletteSet.push(c);
      if (paletteSet.length >= 6) break;
    }
    if (paletteSet.length >= 6) break;
  }
  const palette = paletteSet.length > 0 ? paletteSet : ['#fbfaf6', '#e8e2d5', '#00a99f', '#14110c'];

  const hasTension = registers.includes('desperation') || registers.includes('vulnerability');
  const hasEdge = registers.includes('architectural') || registers.includes('sexy-brain') || registers.includes('fashion');
  const hasRestraint = registers.includes('demure') || demItems.length > 0;
  const hasMotion = registers.includes('sporty') || registers.includes('physical-emotional');

  let poiseLine = 'Natural beauty starts where performance stops.';
  if (hasRestraint && hasTension) {
    poiseLine = 'Still surface, high voltage underneath — the contrast is the charm.';
  } else if (hasEdge && hasMotion) {
    poiseLine = 'Clean line in motion: nothing stiff, nothing accidental.';
  } else if (hasEdge && hasRestraint) {
    poiseLine = 'Precision held back by one breath — intellect wearing silk.';
  } else if (hasTension && hasMotion) {
    poiseLine = 'Alive in the room before a word is spoken.';
  } else if (fragments.length > 0) {
    poiseLine = fragments[0].poise + '.';
  }

  const pisteCues = fragments.slice(0, 3).map((f) => f.cue);
  const pisteLine =
    pisteCues.length > 0
      ? pisteCues.join(' / ')
      : 'Mix archetypes, registers, and shades of demure to read the piste.';

  const materials = Array.from(
    new Set(
      fragments
        .flatMap((f) => f.material.split('·').map((s) => s.trim()))
        .filter(Boolean),
    ),
  ).slice(0, 6);

  return { formula, palette, poiseLine, pisteLine, materials, fragments };
}

/**
 * Renders the current mood board into a downloadable PNG proof sheet.
 */
export async function renderMoodboardPng(
  synthesis: BeautySynthesis,
  surface: BoardSurface,
  userPins: UserPin[],
): Promise<string> {
  const width = 1400;
  const cols = 3;
  const totalItems = synthesis.fragments.length + userPins.length;
  const rows = Math.max(1, Math.ceil(totalItems / cols));
  const cardW = 390;
  const cardH = 260;
  const gap = 36;
  const headerH = 190;
  const footerH = 190;
  const height = headerH + rows * (cardH + gap) + footerH;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const bg =
    surface === 'darkroom' ? '#171513' : surface === 'vellum' ? '#f3efe6' : '#fbfaf6';
  const ink = surface === 'darkroom' ? '#f4efe6' : '#14110c';
  const muted = surface === 'darkroom' ? 'rgba(244,239,230,0.62)' : 'rgba(20,17,12,0.58)';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle proof-sheet registration ticks
  ctx.strokeStyle = surface === 'darkroom' ? 'rgba(244,239,230,0.16)' : 'rgba(20,17,12,0.14)';
  ctx.lineWidth = 1;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  // Header
  ctx.fillStyle = '#00a99f';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText('JE NE SAIS QUOI · TASTE & STYLE MOOD BOARD', 72, 86);

  ctx.fillStyle = ink;
  ctx.font = '600 38px "Nunito", system-ui, sans-serif';
  ctx.fillText('woman. woman. woman. born natural beautiful.', 72, 134);

  ctx.fillStyle = muted;
  ctx.font = '400 18px "JetBrains Mono", monospace';
  ctx.fillText(synthesis.formula.slice(0, 92), 72, 166);

  // Load any user photos first
  const loadedImages = new Map<string, HTMLImageElement>();
  await Promise.all(
    userPins
      .filter((p) => p.kind === 'photo' && p.imageDataUrl)
      .map(
        (pin) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => {
              loadedImages.set(pin.id, img);
              resolve();
            };
            img.onerror = () => resolve();
            img.src = pin.imageDataUrl!;
          }),
      ),
  );

  // Draw pinned fragments
  const allEntries: Array<{ type: 'frag'; item: MoodFragment } | { type: 'pin'; item: UserPin }> = [
    ...synthesis.fragments.map((item) => ({ type: 'frag' as const, item })),
    ...userPins.map((item) => ({ type: 'pin' as const, item })),
  ];

  allEntries.forEach((entry, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = 72 + col * (cardW + gap);
    const y = headerH + row * (cardH + gap);

    ctx.save();
    ctx.translate(x + cardW / 2, y + cardH / 2);
    const tiltRad = ((entry.item.tilt || 0) * Math.PI) / 180;
    ctx.rotate(tiltRad);
    ctx.translate(-cardW / 2, -cardH / 2);

    // Paper shadow
    ctx.fillStyle = surface === 'darkroom' ? 'rgba(0,0,0,0.45)' : 'rgba(20,17,12,0.08)';
    ctx.fillRect(6, 8, cardW, cardH);

    // Card fill
    ctx.fillStyle = surface === 'darkroom' ? '#23201d' : '#fffdf8';
    ctx.fillRect(0, 0, cardW, cardH);
    ctx.strokeStyle = surface === 'darkroom' ? 'rgba(244,239,230,0.16)' : 'rgba(20,17,12,0.14)';
    ctx.strokeRect(0, 0, cardW, cardH);

    if (entry.type === 'frag') {
      const f = entry.item;
      // 3-tone swatch band
      ctx.fillStyle = f.colors[0];
      ctx.fillRect(18, 18, cardW - 36, 94);
      ctx.fillStyle = f.colors[1];
      ctx.fillRect(18, 18, (cardW - 36) * 0.42, 94);
      ctx.fillStyle = f.colors[2];
      ctx.fillRect(18 + (cardW - 36) * 0.42, 18, 22, 94);

      ctx.fillStyle = muted;
      ctx.font = '500 13px "JetBrains Mono", monospace';
      ctx.fillText(f.kicker, 18, 138);

      ctx.fillStyle = ink;
      ctx.font = '600 24px "Nunito", system-ui, sans-serif';
      ctx.fillText(f.label, 18, 168);

      ctx.fillStyle = muted;
      ctx.font = '400 15px "Nunito", system-ui, sans-serif';
      const cueLine = f.cue.length > 44 ? `${f.cue.slice(0, 43)}…` : f.cue;
      ctx.fillText(cueLine, 18, 198);

      ctx.font = '400 13px "JetBrains Mono", monospace';
      ctx.fillText(f.material.slice(0, 42), 18, 232);
    } else if (entry.item.kind === 'photo') {
      const img = loadedImages.get(entry.item.id);
      if (img) {
        const scale = Math.min((cardW - 36) / img.naturalWidth, (cardH - 64) / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.drawImage(img, 18 + (cardW - 36 - dw) / 2, 18 + (cardH - 64 - dh) / 2, dw, dh);
      }
      ctx.fillStyle = muted;
      ctx.font = '500 13px "JetBrains Mono", monospace';
      ctx.fillText(entry.item.text || 'PINNED PHOTO', 18, cardH - 18);
    } else {
      ctx.fillStyle = '#00a99f';
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.fillText('PERSONAL NOTE', 22, 42);
      ctx.fillStyle = ink;
      ctx.font = '500 22px "Nunito", system-ui, sans-serif';
      ctx.fillText((entry.item.text || '').slice(0, 34), 22, 118);
    }

    ctx.restore();
  });

  // Footer receipt strip
  const fy = height - footerH + 26;
  ctx.strokeStyle = surface === 'darkroom' ? 'rgba(244,239,230,0.2)' : 'rgba(20,17,12,0.18)';
  ctx.beginPath();
  ctx.moveTo(72, fy);
  ctx.lineTo(width - 72, fy);
  ctx.stroke();

  // Palette swatches
  synthesis.palette.forEach((hex, i) => {
    ctx.fillStyle = hex;
    ctx.fillRect(72 + i * 44, fy + 24, 34, 34);
    ctx.strokeStyle = surface === 'darkroom' ? 'rgba(244,239,230,0.22)' : 'rgba(20,17,12,0.18)';
    ctx.strokeRect(72 + i * 44, fy + 24, 34, 34);
  });

  ctx.fillStyle = ink;
  ctx.font = '600 20px "Nunito", system-ui, sans-serif';
  ctx.fillText(synthesis.poiseLine.slice(0, 86), 72, fy + 92);

  ctx.fillStyle = muted;
  ctx.font = '400 14px "JetBrains Mono", monospace';
  ctx.fillText(`aileena.xyz/tools/je-ne-sais-quoi · ${synthesis.materials.join(' · ')}`, 72, fy + 124);

  return canvas.toDataURL('image/png');
}
