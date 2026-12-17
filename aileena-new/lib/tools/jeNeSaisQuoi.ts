export type StyleFamily = 'gothic-aw' | 'lowkey-chic';

export type MetalVariant = 'gold' | 'silver';
export type MetalShape = 'hammered' | 'faceted' | 'liquid' | 'chain-link';
export type RedRegister = 'bloody' | 'crystal' | 'christmas';

export type ColourTagId = 'black' | 'metal' | 'red' | 'ivory' | 'wood' | 'stone';

export type FastenerKind = 'pin' | 'magnet' | 'tape';
export type ItemKind = 'photo' | 'swatch' | 'jewellery' | 'scrap';

export type TemplateId = 'free' | 'hero' | 'grid' | 'flatlay' | 'pairing';

export type BookColourTheme = {
  metal: MetalVariant;
  metalShape: MetalShape;
  red: RedRegister;
};

export type PaletteSwatch = {
  id: ColourTagId;
  name: string;
  hex: string;
  note: string;
};

export type ThemePreset = {
  id: string;
  label: string;
  shortLabel: string;
  theme: BookColourTheme;
  moodLine: string;
};

export type PinnedItem = {
  id: string;
  title: string;
  frenchLabel: string;
  source: string;
  imageUrl: string;
  kind: ItemKind;
  fastener: FastenerKind;
  styleFamily: StyleFamily;
  colourTag: ColourTagId;
  /** Percentage position on the white mood board (0..100). */
  x: number;
  y: number;
  /** Base width as % of board width (14..38). */
  widthPct: number;
  scale: number;
  rotation: number;
  z: number;
  isUserUpload?: boolean;
};

export type BoardDefinition = {
  id: string;
  chapter: 1 | 2;
  chapterTitle: string;
  folioLeft: string;
  folioRight: string;
  title: string;
  italianSubtitle: string;
  styleFamily: StyleFamily;
  defaultTemplate: TemplateId;
  coverImage: string;
  defaultNote: string;
  items: PinnedItem[];
};

export type BookFolio =
  | { kind: 'index'; id: 'index'; label: string; folio: string }
  | {
      kind: 'chapter';
      id: string;
      chapter: 1 | 2;
      roman: string;
      title: string;
      subtitle: string;
      description: string;
      folio: string;
      heroImage: string;
      accentImage: string;
    }
  | { kind: 'board'; id: string; boardId: string; folio: string };

export const DEFAULT_BOOK_THEME: BookColourTheme = {
  metal: 'gold',
  metalShape: 'hammered',
  red: 'bloody',
};

export const METAL_SHAPES: { id: MetalShape; label: string; cue: string }[] = [
  { id: 'hammered', label: 'Hammered', cue: 'hand-beaten facets catching low candlelight' },
  { id: 'faceted', label: 'Faceted', cue: 'architectural knife-edges, crisp reflection' },
  { id: 'liquid', label: 'Liquid-Smooth', cue: 'molten specular curve, quiet luxury' },
  { id: 'chain-link', label: 'Chain-Link', cue: 'weighted antique links, drape & clink' },
];

export const RED_REGISTERS: {
  id: RedRegister;
  label: string;
  hex: string;
  deepHex: string;
  desc: string;
}[] = [
  {
    id: 'bloody',
    label: 'Bloody Red',
    hex: '#6d111a',
    deepHex: '#47090f',
    desc: 'deep, dark, gothic — the McQueen accent',
  },
  {
    id: 'crystal',
    label: 'Crystal Red',
    hex: '#c91c34',
    deepHex: '#941125',
    desc: 'clear, jewel-bright, transparent ruby',
  },
  {
    id: 'christmas',
    label: 'Christmas Red',
    hex: '#b82e2a',
    deepHex: '#8d201c',
    desc: 'warm, soft, peace-and-love, festive',
  },
];

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'gold-bloody',
    label: 'Gold Metallic + Bloody Red',
    shortLabel: 'Gold · Bloody',
    theme: { metal: 'gold', metalShape: 'hammered', red: 'bloody' },
    moodLine: 'Antique tarnished brass, candlelight plaster & McQueen oxblood garnet.',
  },
  {
    id: 'silver-crystal',
    label: 'Silver Metallic + Crystal Red',
    shortLabel: 'Silver · Crystal',
    theme: { metal: 'silver', metalShape: 'faceted', red: 'crystal' },
    moodLine: 'Cool polished silver, sharp winter daylight & transparent jewel-bright ruby.',
  },
  {
    id: 'gold-christmas',
    label: 'Gold Metallic + Christmas Red',
    shortLabel: 'Gold · Christmas',
    theme: { metal: 'gold', metalShape: 'liquid', red: 'christmas' },
    moodLine: 'Warm heirloom gold, soft hearth glow & peace-and-love festive red.',
  },
  {
    id: 'silver-bloody',
    label: 'Silver Metallic + Bloody Red',
    shortLabel: 'Silver · Bloody',
    theme: { metal: 'silver', metalShape: 'chain-link', red: 'bloody' },
    moodLine: 'Cold gothic chain-link steel against deep blood-red velvet and garnet.',
  },
  {
    id: 'gold-crystal',
    label: 'Gold Metallic + Crystal Red',
    shortLabel: 'Gold · Crystal',
    theme: { metal: 'gold', metalShape: 'faceted', red: 'crystal' },
    moodLine: 'Tarnished Venetian gold paired with clear, glass-bright ruby accents.',
  },
];

export const TEMPLATES: { id: TemplateId; label: string; desc: string }[] = [
  { id: 'free', label: 'Studio Free', desc: 'Organic hand-pinned studio balance' },
  { id: 'hero', label: 'Single Hero', desc: 'One dominant centerpiece + satellite swatches' },
  { id: 'grid', label: 'Grid Collage', desc: 'Clean editorial gallery alignment' },
  { id: 'flatlay', label: 'Jewellery Flat-Lay', desc: 'Collector radial arrangement around accent metal' },
  { id: 'pairing', label: 'Outfit + Architecture', desc: 'Tall architecture column paired with garment & lip' },
];

export function getRedSpec(red: RedRegister) {
  return RED_REGISTERS.find((r) => r.id === red) ?? RED_REGISTERS[0];
}

export function buildPaletteStrip(theme: BookColourTheme): PaletteSwatch[] {
  const redSpec = getRedSpec(theme.red);
  const metalHex = theme.metal === 'gold' ? '#b8924a' : '#b7c0ca';
  const metalName = theme.metal === 'gold' ? 'Tarnished Gold' : 'Polished Silver';
  const ivoryHex = theme.metal === 'gold' ? '#efe6d5' : '#eceef0';
  const woodHex = theme.metal === 'gold' ? '#4b3627' : '#35383d';
  const stoneHex = theme.metal === 'gold' ? '#8c8376' : '#7b838c';

  return [
    { id: 'black', name: 'Noir Ground', hex: '#181615', note: 'velvet & ink anchor' },
    { id: 'metal', name: metalName, hex: metalHex, note: theme.metalShape },
    { id: 'red', name: redSpec.label, hex: redSpec.hex, note: redSpec.desc },
    { id: 'ivory', name: 'Aged Ivory', hex: ivoryHex, note: 'lace, silk & lime plaster' },
    { id: 'wood', name: theme.metal === 'gold' ? 'Dark Wood' : 'Slate Wool', hex: woodHex, note: 'panelling & tailoring' },
    { id: 'stone', name: 'Winter Stone', hex: stoneHex, note: 'old building facade' },
  ];
}

export function getThemeSuggestions(theme: BookColourTheme): {
  jewellery: string;
  lipstick: string;
  textile: string;
  lightingCss: string;
} {
  const shapeLabel = METAL_SHAPES.find((s) => s.id === theme.metalShape)?.label.toLowerCase() ?? 'hammered';

  const jewellery =
    theme.metal === 'gold'
      ? theme.red === 'bloody'
        ? `Antique ${shapeLabel} gold setting with dark Bohemian garnet & blood-red cabochon drops.`
        : theme.red === 'crystal'
          ? `Warm ${shapeLabel} brass-gold bezel with clear faceted ruby & rock-crystal pendants.`
          : `Soft ${shapeLabel} heirloom gold locket with warm coral-crimson glass beads.`
      : theme.red === 'bloody'
        ? `Oxidised ${shapeLabel} sterling silver choker with deep oxblood garnet teardrops.`
        : theme.red === 'crystal'
          ? `Mirror-polished ${shapeLabel} silver ring with transparent jewel-bright crystal ruby.`
          : `Brushed ${shapeLabel} silver cuff with soft festive carmine enamel inlay.`;

  const lipstick =
    theme.red === 'bloody'
      ? 'Velvet matte oxblood-blackcherry stain, blotted at the edges (McQueen winter lip).'
      : theme.red === 'crystal'
        ? 'Sheer glass-gloss ruby tint — translucent, cool blue-red, razor-clean.'
        : 'Warm cashmere true-red satin — soft, luminous, peace-and-love festive.';

  const textile =
    theme.metal === 'gold'
      ? 'Crushed burgundy silk velvet, ivory Chantilly lace, aged lime plaster & dark walnut.'
      : 'Midnight tailored virgin wool, liquid pearl silk, rainy limestone & black Chantilly lace.';

  const lightingCss =
    theme.metal === 'gold'
      ? theme.red === 'christmas'
        ? 'radial-gradient(ellipse at 16% 12%, rgba(255, 241, 214, 0.72) 0%, rgba(250, 245, 236, 0.12) 48%, rgba(168, 92, 68, 0.06) 100%)'
        : 'radial-gradient(ellipse at 14% 10%, rgba(255, 246, 226, 0.76) 0%, rgba(248, 244, 237, 0.15) 50%, rgba(86, 52, 42, 0.07) 100%)'
      : 'radial-gradient(ellipse at 14% 10%, rgba(242, 248, 255, 0.78) 0%, rgba(246, 247, 249, 0.15) 50%, rgba(56, 68, 84, 0.07) 100%)';

  return { jewellery, lipstick, textile, lightingCss };
}

export const BOARDS: BoardDefinition[] = [
  {
    id: 'winter-gothic',
    chapter: 1,
    chapterTitle: 'Capitolo I · Autumn–Winter Gothic',
    folioLeft: 'p. 04',
    folioRight: 'p. 05',
    title: 'Winter Gothic & Antique Plaster',
    italianSubtitle: 'Architettura d’inverno, velluto e granato',
    styleFamily: 'gothic-aw',
    defaultTemplate: 'free',
    coverImage: '/tools/jnsq/gothic-paris.jpg',
    defaultNote:
      'French gothic stone arches against Venetian plaster and dark timber. Let the blood-red garnet necklace sit like one pulse of warmth on ivory lace.',
    items: [
      {
        id: 'wg-gothic',
        title: 'Basilique Saint-Denis Arch',
        frenchLabel: 'Voûte d’hiver, Paris',
        source: 'Gothic limestone nave · winter daylight',
        imageUrl: '/tools/jnsq/gothic-paris.jpg',
        kind: 'photo',
        fastener: 'pin',
        styleFamily: 'gothic-aw',
        colourTag: 'stone',
        x: 24,
        y: 25,
        widthPct: 28,
        scale: 1,
        rotation: -2.5,
        z: 10,
      },
      {
        id: 'wg-velvet',
        title: 'Crushed Oxblood Velvet',
        frenchLabel: 'Velours sang-de-bœuf',
        source: 'Silk-pile burgundy textile swatch',
        imageUrl: '/tools/jnsq/burgundy-velvet.jpg',
        kind: 'swatch',
        fastener: 'magnet',
        styleFamily: 'gothic-aw',
        colourTag: 'red',
        x: 56,
        y: 21,
        widthPct: 21,
        scale: 1,
        rotation: 3.2,
        z: 11,
      },
      {
        id: 'wg-garnet',
        title: 'Bohemian Blood-Red Garnet',
        frenchLabel: 'Parure en grenat sombre',
        source: 'Antique velvet box · McQueen accent',
        imageUrl: '/tools/jnsq/bloody-garnet.jpg',
        kind: 'jewellery',
        fastener: 'pin',
        styleFamily: 'gothic-aw',
        colourTag: 'red',
        x: 78,
        y: 34,
        widthPct: 26,
        scale: 1,
        rotation: -1.8,
        z: 14,
      },
      {
        id: 'wg-lace',
        title: 'Chantilly Ivory Lace',
        frenchLabel: 'Dentelle ancienne sur noir',
        source: 'French bobbin lace on noir velvet',
        imageUrl: '/tools/jnsq/french-lace.jpg',
        kind: 'swatch',
        fastener: 'pin',
        styleFamily: 'gothic-aw',
        colourTag: 'black',
        x: 25,
        y: 62,
        widthPct: 23,
        scale: 1,
        rotation: 2.4,
        z: 12,
      },
      {
        id: 'wg-brass',
        title: 'Baroque Tarnished Brass Mirror',
        frenchLabel: 'Miroir en laiton patiné',
        source: 'Italian cast-brass scroll frame',
        imageUrl: '/tools/jnsq/tarnished-brass.jpg',
        kind: 'jewellery',
        fastener: 'magnet',
        styleFamily: 'gothic-aw',
        colourTag: 'metal',
        x: 53,
        y: 54,
        widthPct: 21,
        scale: 1,
        rotation: -1.2,
        z: 13,
      },
      {
        id: 'wg-letter',
        title: 'Handwritten French Letter',
        frenchLabel: 'Monsieur mon Cousin…',
        source: '18th c. sepia ink on laid cotton paper',
        imageUrl: '/tools/jnsq/french-letter.jpg',
        kind: 'scrap',
        fastener: 'tape',
        styleFamily: 'gothic-aw',
        colourTag: 'ivory',
        x: 78,
        y: 72,
        widthPct: 21,
        scale: 1,
        rotation: 4.1,
        z: 15,
      },
      {
        id: 'wg-wood',
        title: '1890s Dark Timber',
        frenchLabel: 'Boiserie ancienne',
        source: 'Aged dark wood floorboard grain',
        imageUrl: '/tools/jnsq/dark-wood.jpg',
        kind: 'swatch',
        fastener: 'magnet',
        styleFamily: 'gothic-aw',
        colourTag: 'wood',
        x: 47,
        y: 83,
        widthPct: 21,
        scale: 1,
        rotation: -3.1,
        z: 9,
      },
    ],
  },
  {
    id: 'candlelight-jewellery',
    chapter: 1,
    chapterTitle: 'Capitolo I · Autumn–Winter Gothic',
    folioLeft: 'p. 08',
    folioRight: 'p. 09',
    title: 'Candlelight, Brass & Blood-Red Jewels',
    italianSubtitle: 'Lume di candela, ottone e gioielli rossi',
    styleFamily: 'gothic-aw',
    defaultTemplate: 'flatlay',
    coverImage: '/tools/jnsq/bloody-garnet.jpg',
    defaultNote:
      'Jewellery flat-lay under warm winter side-light. Tarnished brass chandelier tones meeting faceted ruby and deep garnet on ivory silk.',
    items: [
      {
        id: 'cj-garnet',
        title: 'Antique Garnet Parure',
        frenchLabel: 'Collier de sang',
        source: '19th c. Bohemian garnet & gold',
        imageUrl: '/tools/jnsq/bloody-garnet.jpg',
        kind: 'jewellery',
        fastener: 'pin',
        styleFamily: 'gothic-aw',
        colourTag: 'red',
        x: 50,
        y: 46,
        widthPct: 30,
        scale: 1,
        rotation: -1.4,
        z: 15,
      },
      {
        id: 'cj-chandelier',
        title: 'Brass Candle Chandelier',
        frenchLabel: 'Lustre aux chandelles',
        source: 'Warm tarnished brass arms in low light',
        imageUrl: '/tools/jnsq/candle-chandelier.jpg',
        kind: 'photo',
        fastener: 'pin',
        styleFamily: 'gothic-aw',
        colourTag: 'metal',
        x: 24,
        y: 23,
        widthPct: 25,
        scale: 1,
        rotation: -3.2,
        z: 11,
      },
      {
        id: 'cj-ruby',
        title: 'Faceted Ruby Halo Ring',
        frenchLabel: 'Bague rubis facetté',
        source: 'Jewel-bright crystal red solitaire',
        imageUrl: '/tools/jnsq/ruby-ring.jpg',
        kind: 'jewellery',
        fastener: 'magnet',
        styleFamily: 'gothic-aw',
        colourTag: 'red',
        x: 78,
        y: 24,
        widthPct: 22,
        scale: 1,
        rotation: 3.6,
        z: 12,
      },
      {
        id: 'cj-venice',
        title: 'Palazzo Ca’ Sagredo',
        frenchLabel: 'Palais d’hiver, Venise',
        source: 'Italian Venetian stone facade on canal',
        imageUrl: '/tools/jnsq/venice-palazzo.jpg',
        kind: 'photo',
        fastener: 'tape',
        styleFamily: 'gothic-aw',
        colourTag: 'stone',
        x: 25,
        y: 74,
        widthPct: 26,
        scale: 1,
        rotation: 2.2,
        z: 10,
      },
      {
        id: 'cj-silk',
        title: 'Liquid Ivory Silk Satin',
        frenchLabel: 'Satin de soie ivoire',
        source: 'Bias-cut ivory silk ribbon drape',
        imageUrl: '/tools/jnsq/ivory-silk.jpg',
        kind: 'swatch',
        fastener: 'magnet',
        styleFamily: 'gothic-aw',
        colourTag: 'ivory',
        x: 75,
        y: 76,
        widthPct: 24,
        scale: 1,
        rotation: -2.8,
        z: 13,
      },
      {
        id: 'cj-plaster',
        title: 'Aged Dark Lime Plaster',
        frenchLabel: 'Plâtre patiné',
        source: 'Old building interior mineral wall',
        imageUrl: '/tools/jnsq/aged-plaster.jpg',
        kind: 'swatch',
        fastener: 'magnet',
        styleFamily: 'gothic-aw',
        colourTag: 'black',
        x: 50,
        y: 82,
        widthPct: 18,
        scale: 1,
        rotation: 1.5,
        z: 9,
      },
    ],
  },
  {
    id: 'lowkey-chic',
    chapter: 2,
    chapterTitle: 'Capitolo II · Mainstream Low-Key Chic',
    folioLeft: 'p. 14',
    folioRight: 'p. 15',
    title: 'Quiet Tailoring & One Strong Lipstick',
    italianSubtitle: 'Sartoria pulita, lino naturale e un solo rossetto',
    styleFamily: 'lowkey-chic',
    defaultTemplate: 'pairing',
    coverImage: '/tools/jnsq/red-lipstick.jpg',
    defaultNote:
      'Polished, quiet, current. Midnight virgin wool tailoring, raw Belgian linen, rainy stone streets — and one uncompromised red lip as the single punctuation mark.',
    items: [
      {
        id: 'lc-city',
        title: 'Rainy Winter Avenue',
        frenchLabel: 'Pluie d’hiver, architecture',
        source: 'Monochrome stone buildings & wet asphalt',
        imageUrl: '/shelf/living-black-and-white.jpg',
        kind: 'photo',
        fastener: 'pin',
        styleFamily: 'lowkey-chic',
        colourTag: 'stone',
        x: 27,
        y: 34,
        widthPct: 30,
        scale: 1,
        rotation: -1.4,
        z: 11,
      },
      {
        id: 'lc-wool',
        title: 'Midnight Tailored Wool',
        frenchLabel: 'Laine vierge tailleur',
        source: 'Heavy structured suiting weave',
        imageUrl: '/shelf/living-wardrobe.jpg',
        kind: 'swatch',
        fastener: 'magnet',
        styleFamily: 'lowkey-chic',
        colourTag: 'wood',
        x: 64,
        y: 23,
        widthPct: 23,
        scale: 1,
        rotation: 2.1,
        z: 12,
      },
      {
        id: 'lc-lip',
        title: 'One Strong Lipstick',
        frenchLabel: 'Rouge pur, seule accentuation',
        source: 'Architectural satin-matte crimson bullet',
        imageUrl: '/tools/jnsq/red-lipstick.jpg',
        kind: 'jewellery',
        fastener: 'pin',
        styleFamily: 'lowkey-chic',
        colourTag: 'red',
        x: 80,
        y: 53,
        widthPct: 20,
        scale: 1,
        rotation: 2.8,
        z: 15,
      },
      {
        id: 'lc-linen',
        title: 'Espresso on Raw Linen',
        frenchLabel: 'Lin écru & porcelaine',
        source: 'Quiet morning neutral palette',
        imageUrl: '/shelf/living-table.jpg',
        kind: 'photo',
        fastener: 'magnet',
        styleFamily: 'lowkey-chic',
        colourTag: 'ivory',
        x: 29,
        y: 75,
        widthPct: 26,
        scale: 1,
        rotation: 1.9,
        z: 13,
      },
      {
        id: 'lc-ticket',
        title: 'Museum Admission Stub',
        frenchLabel: 'Billet de musée déchiré',
        source: 'Torn deckle-edge cotton card',
        imageUrl: '/shelf/living-museum.jpg',
        kind: 'scrap',
        fastener: 'tape',
        styleFamily: 'lowkey-chic',
        colourTag: 'ivory',
        x: 59,
        y: 77,
        widthPct: 23,
        scale: 1,
        rotation: -3.2,
        z: 14,
      },
      {
        id: 'lc-ruby',
        title: 'Understated Ruby Solitaire',
        frenchLabel: 'Point de lumière',
        source: 'Fine metal halo ring',
        imageUrl: '/tools/jnsq/ruby-ring.jpg',
        kind: 'jewellery',
        fastener: 'magnet',
        styleFamily: 'lowkey-chic',
        colourTag: 'metal',
        x: 56,
        y: 49,
        widthPct: 19,
        scale: 1,
        rotation: -2.0,
        z: 14,
      },
    ],
  },
  {
    id: 'atelier-free',
    chapter: 2,
    chapterTitle: 'Capitolo II · Mainstream Low-Key Chic',
    folioLeft: 'p. 18',
    folioRight: 'p. 19',
    title: 'Atelier Study — Gothic Meets Low-Key',
    italianSubtitle: 'Tavola libera · contrasto tra due famiglie',
    styleFamily: 'gothic-aw',
    defaultTemplate: 'grid',
    coverImage: '/tools/jnsq/ivory-silk.jpg',
    defaultNote:
      'Where both style families converse on one white pinboard: McQueen velvet and garnet above, clean tailoring and one strong lipstick below. Pin your own textiles straight onto the board.',
    items: [
      {
        id: 'af-gothic',
        title: 'Saint-Denis Stone',
        frenchLabel: 'Pierre gothique',
        source: 'Chapter I · Autumn–Winter Gothic',
        imageUrl: '/tools/jnsq/gothic-paris.jpg',
        kind: 'photo',
        fastener: 'pin',
        styleFamily: 'gothic-aw',
        colourTag: 'stone',
        x: 24,
        y: 27,
        widthPct: 25,
        scale: 1,
        rotation: -1.8,
        z: 10,
      },
      {
        id: 'af-garnet',
        title: 'Blood-Red Garnet',
        frenchLabel: 'Grenat d’hiver',
        source: 'Chapter I · Jewellery Accent',
        imageUrl: '/tools/jnsq/bloody-garnet.jpg',
        kind: 'jewellery',
        fastener: 'pin',
        styleFamily: 'gothic-aw',
        colourTag: 'red',
        x: 53,
        y: 26,
        widthPct: 24,
        scale: 1,
        rotation: 1.4,
        z: 12,
      },
      {
        id: 'af-silk',
        title: 'Ivory Silk Folds',
        frenchLabel: 'Soie crème',
        source: 'Shared neutral bridge',
        imageUrl: '/tools/jnsq/ivory-silk.jpg',
        kind: 'swatch',
        fastener: 'magnet',
        styleFamily: 'lowkey-chic',
        colourTag: 'ivory',
        x: 80,
        y: 28,
        widthPct: 22,
        scale: 1,
        rotation: -2.2,
        z: 11,
      },
      {
        id: 'af-wool',
        title: 'Tailored Wool Swatch',
        frenchLabel: 'Tailleur calme',
        source: 'Chapter II · Low-Key Chic',
        imageUrl: '/shelf/living-wardrobe.jpg',
        kind: 'swatch',
        fastener: 'magnet',
        styleFamily: 'lowkey-chic',
        colourTag: 'black',
        x: 27,
        y: 72,
        widthPct: 24,
        scale: 1,
        rotation: 2.0,
        z: 13,
      },
      {
        id: 'af-lip',
        title: 'One Strong Lipstick',
        frenchLabel: 'Le rouge',
        source: 'Chapter II · Beauty Punctuation',
        imageUrl: '/tools/jnsq/red-lipstick.jpg',
        kind: 'jewellery',
        fastener: 'pin',
        styleFamily: 'lowkey-chic',
        colourTag: 'red',
        x: 55,
        y: 71,
        widthPct: 19,
        scale: 1,
        rotation: -2.6,
        z: 14,
      },
      {
        id: 'af-envelope',
        title: 'Cotton Paper Envelope',
        frenchLabel: 'Papier vergé ivoire',
        source: 'Tactile archival correspondence',
        imageUrl: '/shelf/living-letter.jpg',
        kind: 'scrap',
        fastener: 'tape',
        styleFamily: 'lowkey-chic',
        colourTag: 'ivory',
        x: 80,
        y: 73,
        widthPct: 23,
        scale: 1,
        rotation: 3.1,
        z: 12,
      },
    ],
  },
];

export const BOOK_FOLIOS: BookFolio[] = [
  { kind: 'index', id: 'index', label: 'Index', folio: 'i – ii' },
  {
    kind: 'chapter',
    id: 'ch-1',
    chapter: 1,
    roman: 'Capitolo I',
    title: 'Autumn–Winter Gothic',
    subtitle: 'McQueen-era · French Feminine × Italian Feminine',
    description:
      'Old buildings, aged plaster, dark wood, Chantilly lace, crushed velvet, tarnished brass, candlelight tones, deep burgundy and ivory — anchored by blood-red jewellery.',
    folio: 'p. 02 – 03',
    heroImage: '/tools/jnsq/gothic-paris.jpg',
    accentImage: '/tools/jnsq/bloody-garnet.jpg',
  },
  { kind: 'board', id: 'board-winter-gothic', boardId: 'winter-gothic', folio: 'p. 04 – 05' },
  {
    kind: 'board',
    id: 'board-candlelight-jewellery',
    boardId: 'candlelight-jewellery',
    folio: 'p. 08 – 09',
  },
  {
    kind: 'chapter',
    id: 'ch-2',
    chapter: 2,
    roman: 'Capitolo II',
    title: 'Mainstream Low-Key Chic',
    subtitle: 'Quiet · Polished · Current',
    description:
      'Clean tailoring, neutral wool and raw linen palette, understated heirloom accessories, and one strong lipstick as the single deliberate punctuation.',
    folio: 'p. 12 – 13',
    heroImage: '/shelf/living-black-and-white.jpg',
    accentImage: '/tools/jnsq/red-lipstick.jpg',
  },
  { kind: 'board', id: 'board-lowkey-chic', boardId: 'lowkey-chic', folio: 'p. 14 – 15' },
  { kind: 'board', id: 'board-atelier-free', boardId: 'atelier-free', folio: 'p. 18 – 19' },
];

export function getBoardById(boardId: string): BoardDefinition {
  return BOARDS.find((b) => b.id === boardId) ?? BOARDS[0];
}

/** Apply a photo-template composition to the current board's pinned items. */
export function applyTemplateLayout(items: PinnedItem[], template: TemplateId): PinnedItem[] {
  if (template === 'free') return items;

  if (template === 'hero') {
    const spots = [
      { x: 46, y: 46, scale: 1.32, rotation: -0.8 },
      { x: 18, y: 20, scale: 0.84, rotation: -3.4 },
      { x: 82, y: 24, scale: 0.86, rotation: 3.1 },
      { x: 19, y: 78, scale: 0.86, rotation: 2.4 },
      { x: 81, y: 76, scale: 0.88, rotation: -2.6 },
      { x: 52, y: 84, scale: 0.8, rotation: 1.4 },
      { x: 52, y: 14, scale: 0.78, rotation: -1.8 },
    ];
    return items.map((item, idx) => {
      const sp = spots[idx % spots.length];
      return { ...item, x: sp.x, y: sp.y, scale: sp.scale, rotation: sp.rotation, z: idx === 0 ? 22 : 10 + idx };
    });
  }

  if (template === 'grid') {
    const cols = 3;
    const rows = Math.max(2, Math.ceil(items.length / cols));
    return items.map((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = 22 + col * 28;
      const y = rows === 2 ? 29 + row * 42 : 20 + row * 30;
      const rotation = ((idx % 3) - 1) * 0.9;
      return { ...item, x, y, scale: 0.96, rotation, z: 10 + idx };
    });
  }

  if (template === 'flatlay') {
    const n = Math.max(1, items.length - 1);
    return items.map((item, idx) => {
      if (idx === 0) {
        return { ...item, x: 50, y: 49, scale: 1.18, rotation: -1.2, z: 20 };
      }
      const angle = ((idx - 1) / n) * Math.PI * 2 - Math.PI / 2;
      const x = Math.round(50 + Math.cos(angle) * 31);
      const y = Math.round(49 + Math.sin(angle) * 31);
      const rotation = Number((Math.sin(angle * 2) * 5).toFixed(1));
      return { ...item, x, y, scale: 0.88, rotation, z: 10 + idx };
    });
  }

  // 'pairing': Outfit + Architecture (tall architectural column left + stacked garments/jewels right)
  const pairingSpots = [
    { x: 28, y: 31, scale: 1.14, rotation: -1.0 },
    { x: 28, y: 74, scale: 1.04, rotation: 1.2 },
    { x: 64, y: 24, scale: 0.94, rotation: 1.8 },
    { x: 81, y: 50, scale: 0.92, rotation: -2.0 },
    { x: 61, y: 54, scale: 0.88, rotation: 2.2 },
    { x: 72, y: 80, scale: 0.94, rotation: -1.4 },
    { x: 50, y: 82, scale: 0.84, rotation: 1.6 },
  ];
  return items.map((item, idx) => {
    const sp = pairingSpots[idx % pairingSpots.length];
    return { ...item, x: sp.x, y: sp.y, scale: sp.scale, rotation: sp.rotation, z: 10 + idx };
  });
}

/** Gentle snap to the nearest style zone (Gothic top-left / Low-Key bottom-right) when enabled. */
export function snapToStyleZone(x: number, y: number): { x: number; y: number; zone: StyleFamily } {
  const zone: StyleFamily = y < 52 ? 'gothic-aw' : 'lowkey-chic';
  // Gently nudge away from the hard 52% divider line so zones stay visually legible
  const snappedY = y > 47 && y < 52 ? 45 : y >= 52 && y < 57 ? 59 : y;
  return { x, y: snappedY, zone };
}
