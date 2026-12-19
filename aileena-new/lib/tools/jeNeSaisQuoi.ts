export type StyleFamily = 'gothic-aw' | 'lowkey-chic' | 'east-london';

export type MetalVariant = 'gold' | 'silver';
export type MetalShape = 'hammered' | 'faceted' | 'liquid' | 'chain-link';
export type RedRegister = 'bloody' | 'crystal' | 'christmas';

export type ColourTagId = 'black' | 'metal' | 'red' | 'ivory' | 'wood' | 'stone';

export type FastenerKind = 'pin' | 'magnet' | 'tape' | 'torn';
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
  sublabel: string;
  hex: string;
  gradient?: string;
  textOn: string;
};

export type ThemePreset = {
  id: string;
  label: string;
  shortLabel: string;
  note: string;
  theme: BookColourTheme;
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
  /** Percentage position on the page (0..100). */
  x: number;
  y: number;
  /** Base width as % of page width (14..38). */
  widthPct: number;
  scale: number;
  rotation: number;
  z: number;
  isUserUpload?: boolean;
};

export type BoardDefinition = {
  id: string;
  chapter: 1 | 2 | 3;
  chapterTitle: string;
  folioLeft: string;
  folioRight: string;
  title: string;
  italianSubtitle: string;
  styleFamily: StyleFamily;
  defaultTemplate: TemplateId;
  coverImage: string;
  defaultNote: string;
  reservedHint?: string;
  items: PinnedItem[];
};

export type BookFolio =
  | { kind: 'index'; id: 'index'; label: string; folio: string }
  | {
      kind: 'chapter';
      id: string;
      chapter: 1 | 2 | 3;
      roman: string;
      title: string;
      subtitle: string;
      description: string;
      folio: string;
      heroImage: string;
      accentImage: string;
    }
  | { kind: 'board'; id: string; boardId: string; folio: string };

export type LookbookPlate = {
  id: string;
  folio: string;
  chapterRoman: string;
  chapterTitle: string;
  styleFamily: StyleFamily;
  lookNumber: string;
  title: string;
  caption: string;
  source: string;
  heroImage: string;
  detailImage: string;
  colourTag: ColourTagId;
};

export const DEFAULT_BOOK_THEME: BookColourTheme = {
  metal: 'gold',
  metalShape: 'hammered',
  red: 'bloody',
};

export const METAL_INFO: Record<
  MetalVariant,
  { label: string; tone: string; hex: string; gradient: string; accent: string }
> = {
  gold: {
    label: 'Gold Metallic',
    tone: 'warm · antique · tarnished',
    hex: '#b38b4d',
    gradient: 'linear-gradient(135deg, #211c16 0%, #6f5329 38%, #c9a45f 62%, #80612d 84%, #1a1510 100%)',
    accent: '#9a7438',
  },
  silver: {
    label: 'Silver Metallic',
    tone: 'cool · sharp · polished',
    hex: '#adb4bd',
    gradient: 'linear-gradient(135deg, #16191d 0%, #5c6470 36%, #dfe5ec 60%, #7d8694 82%, #14171c 100%)',
    accent: '#6c7583',
  },
};

export const METAL_SHAPES: { id: MetalShape; label: string; glyph: string; cue: string }[] = [
  { id: 'hammered', label: 'Hammered', glyph: '◌', cue: 'beaten antique surface' },
  { id: 'faceted', label: 'Faceted', glyph: '◇', cue: 'sharp cut bevels' },
  { id: 'liquid', label: 'Liquid-Smooth', glyph: '◠', cue: 'molten mirror curve' },
  { id: 'chain-link', label: 'Chain-Link', glyph: '∞', cue: 'heavy interlocked links' },
];

export const RED_REGISTERS: Record<
  RedRegister,
  {
    label: string;
    short: string;
    tone: string;
    hex: string;
    softBg: string;
    gradient: string;
    jewellery: string;
    lipstick: string;
    textile: string;
  }
> = {
  bloody: {
    label: 'Bloody Red',
    short: 'Bloody',
    tone: 'deep · dark · gothic · McQueen accent',
    hex: '#5d111a',
    softBg: 'rgba(93, 17, 26, 0.08)',
    gradient: 'linear-gradient(135deg, #2b060b 0%, #5d111a 52%, #7d1924 100%)',
    jewellery: 'Bohemian garnet parure & dark ruby drop earrings',
    lipstick: 'Oxblood velvet stain — blotted once on tissue',
    textile: 'Crushed burgundy silk velvet & antique lace ribbon',
  },
  crystal: {
    label: 'Crystal Red',
    short: 'Crystal',
    tone: 'clear · jewel-bright · transparent',
    hex: '#b91c2e',
    softBg: 'rgba(185, 28, 46, 0.08)',
    gradient: 'linear-gradient(135deg, #7f0e1c 0%, #c82235 48%, #e44c5d 78%, #9e1526 100%)',
    jewellery: 'Faceted pigeon-blood ruby solitaire & glass-cut pendant',
    lipstick: 'Translucent cherry lacquer — glass shine',
    textile: 'Silk organza over crisp black wool crepe',
  },
  christmas: {
    label: 'Christmas Red',
    short: 'Christmas',
    tone: 'warm · soft · peace-and-love · festive',
    hex: '#9e2622',
    softBg: 'rgba(158, 38, 34, 0.08)',
    gradient: 'linear-gradient(135deg, #7a1b17 0%, #ad2f29 52%, #c9463c 100%)',
    jewellery: 'Warm cabochon coral-red brooch & soft gold locket',
    lipstick: 'Soft warm crimson balm — candlelit',
    textile: 'Brushed cashmere knit & grosgrain ribbon',
  },
};

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'gold-bloody',
    label: 'Gold + Bloody',
    shortLabel: 'Gold · Bloody',
    note: 'Tarnished antique gold on black with deep McQueen garnet red',
    theme: { metal: 'gold', metalShape: 'hammered', red: 'bloody' },
  },
  {
    id: 'silver-crystal',
    label: 'Silver + Crystal',
    shortLabel: 'Silver · Crystal',
    note: 'Sharp polished silver on black with jewel-bright crystal red',
    theme: { metal: 'silver', metalShape: 'faceted', red: 'crystal' },
  },
  {
    id: 'silver-bloody',
    label: 'Silver + Bloody',
    shortLabel: 'Silver · Bloody',
    note: 'East London chain-link silver on black with deep bloody red',
    theme: { metal: 'silver', metalShape: 'chain-link', red: 'bloody' },
  },
  {
    id: 'gold-christmas',
    label: 'Gold + Christmas',
    shortLabel: 'Gold · Christmas',
    note: 'Warm candlelit gold with soft peace-and-love festive red',
    theme: { metal: 'gold', metalShape: 'liquid', red: 'christmas' },
  },
  {
    id: 'gold-crystal',
    label: 'Gold + Crystal',
    shortLabel: 'Gold · Crystal',
    note: 'Liquid antique gold with transparent jewel-bright ruby red',
    theme: { metal: 'gold', metalShape: 'liquid', red: 'crystal' },
  },
];

export const TEMPLATES: { id: TemplateId; label: string; hint: string }[] = [
  { id: 'free', label: 'Studio Free', hint: 'Open magnetic pinboard' },
  { id: 'hero', label: 'Single Hero', hint: 'One dominant plate + quiet satellites' },
  { id: 'grid', label: 'Grid Collage', hint: 'Editorial contact sheet' },
  { id: 'flatlay', label: 'Jewellery Flat-Lay', hint: 'Jewellery & accessories at centre' },
  { id: 'pairing', label: 'Outfit + Architecture', hint: 'Diptych pairing with swatches below' },
];

export const STYLE_FAMILY_META: Record<
  StyleFamily,
  { chapter: 1 | 2 | 3; roman: string; title: string; short: string; italian: string }
> = {
  'gothic-aw': {
    chapter: 1,
    roman: 'I',
    title: 'Antique Gothic, McQueen Era',
    short: 'Autumn–Winter Gothic',
    italian: 'Gotico d’Inverno · Francia & Italia',
  },
  'lowkey-chic': {
    chapter: 2,
    roman: 'II',
    title: 'Mainstream Low-Key Chic',
    short: 'Low-Key Chic',
    italian: 'Eleganza Quieta · Sartoria & Rossetto',
  },
  'east-london': {
    chapter: 3,
    roman: 'III',
    title: 'East London Spicy-Hot-Chic',
    short: 'East London Street',
    italian: 'Londra Est · Pelle, Paillettes & Pelliccia',
  },
};

export function buildPaletteStrip(theme: BookColourTheme): PaletteSwatch[] {
  const metal = METAL_INFO[theme.metal];
  const red = RED_REGISTERS[theme.red];
  const shape = METAL_SHAPES.find((s) => s.id === theme.metalShape) ?? METAL_SHAPES[0];

  return [
    {
      id: 'black',
      name: 'Noir Ground',
      sublabel: theme.metal === 'gold' ? 'soot & velvet' : 'obsidian ink',
      hex: theme.metal === 'gold' ? '#1c1816' : '#121519',
      textOn: '#f4eee2',
    },
    {
      id: 'metal',
      name: metal.label,
      sublabel: shape.label.toLowerCase(),
      hex: metal.hex,
      gradient: metal.gradient,
      textOn: '#faf6ee',
    },
    {
      id: 'red',
      name: red.label,
      sublabel: red.short.toLowerCase() + ' register',
      hex: red.hex,
      gradient: red.gradient,
      textOn: '#fcf7f2',
    },
    {
      id: 'ivory',
      name: theme.metal === 'gold' ? 'Aged Ivory' : 'Chalk Paper',
      sublabel: 'lace & matte stock',
      hex: theme.metal === 'gold' ? '#efe7d6' : '#f0eff0',
      textOn: '#2a241d',
    },
    {
      id: 'wood',
      name: theme.metal === 'gold' ? 'Dark Timber' : 'Smoked Ash',
      sublabel: 'old panelling',
      hex: theme.metal === 'gold' ? '#4a3222' : '#3a393c',
      textOn: '#f4ede1',
    },
    {
      id: 'stone',
      name: theme.metal === 'gold' ? 'Aged Plaster' : 'Wet Slate',
      sublabel: 'winter façade',
      hex: theme.metal === 'gold' ? '#bfb3a0' : '#9ea4ad',
      textOn: '#221f1c',
    },
  ];
}

export function getThemeSuggestions(theme: BookColourTheme): {
  jewellery: string;
  lipstick: string;
  textile: string;
  lightingCss: string;
} {
  const red = RED_REGISTERS[theme.red];
  const metal = METAL_INFO[theme.metal];
  const shape = METAL_SHAPES.find((s) => s.id === theme.metalShape) ?? METAL_SHAPES[0];
  const metalPrefix =
    theme.metal === 'gold'
      ? `Tarnished ${shape.label.toLowerCase()} gold`
      : `Polished ${shape.label.toLowerCase()} silver`;

  const lightingCss =
    theme.metal === 'gold'
      ? theme.red === 'bloody'
        ? 'radial-gradient(ellipse at 14% 12%, rgba(255, 240, 210, 0.42) 0%, rgba(244, 234, 216, 0.14) 52%, rgba(93, 17, 26, 0.05) 100%)'
        : theme.red === 'christmas'
          ? 'radial-gradient(ellipse at 16% 12%, rgba(255, 238, 206, 0.48) 0%, rgba(246, 232, 210, 0.16) 54%, rgba(158, 38, 34, 0.05) 100%)'
          : 'radial-gradient(ellipse at 15% 12%, rgba(255, 244, 224, 0.42) 0%, rgba(245, 238, 226, 0.14) 54%, rgba(185, 28, 46, 0.04) 100%)'
      : theme.red === 'crystal'
        ? 'radial-gradient(ellipse at 14% 12%, rgba(240, 246, 255, 0.46) 0%, rgba(232, 236, 242, 0.16) 54%, rgba(185, 28, 46, 0.04) 100%)'
        : 'radial-gradient(ellipse at 14% 12%, rgba(236, 242, 249, 0.42) 0%, rgba(228, 232, 238, 0.14) 54%, rgba(93, 17, 26, 0.05) 100%)';

  return {
    jewellery: `${metalPrefix} — ${red.jewellery.toLowerCase()}`,
    lipstick: red.lipstick,
    textile: `${red.textile} (${metal.tone})`,
    lightingCss,
  };
}

export const INITIAL_BOARDS: BoardDefinition[] = [
  {
    id: 'winter-gothic',
    chapter: 1,
    chapterTitle: 'Chapter I · Antique Gothic, McQueen Era',
    folioLeft: '04',
    folioRight: '05',
    title: 'Winter Gothic & Antique Plaster',
    italianSubtitle: 'Architettura d’inverno, velluto e granato',
    styleFamily: 'gothic-aw',
    defaultTemplate: 'free',
    coverImage: '/tools/jnsq/gothic-paris.jpg',
    defaultNote:
      'Old limestone and aged plaster hold the silence; blood-red garnet is the only voltage. French lace softens the collar while Italian dark walnut anchors the room.',
    items: [
      {
        id: 'wg-arch',
        title: 'Basilique Saint-Denis Gothic Arch',
        frenchLabel: 'Voûte d’hiver, Paris',
        source: 'Paris · carved winter limestone',
        imageUrl: '/tools/jnsq/gothic-paris.jpg',
        kind: 'photo',
        fastener: 'pin',
        styleFamily: 'gothic-aw',
        colourTag: 'stone',
        x: 13,
        y: 8,
        widthPct: 33,
        scale: 1,
        rotation: -1.4,
        z: 2,
      },
      {
        id: 'wg-velvet',
        title: 'Crushed Oxblood Silk Velvet',
        frenchLabel: 'Velours lie-de-vin',
        source: 'Textile swatch · Lyons',
        imageUrl: '/tools/jnsq/burgundy-velvet.jpg',
        kind: 'swatch',
        fastener: 'torn',
        styleFamily: 'gothic-aw',
        colourTag: 'red',
        x: 50,
        y: 7,
        widthPct: 24,
        scale: 1,
        rotation: 2.1,
        z: 3,
      },
      {
        id: 'wg-garnet',
        title: 'Bohemian Blood-Red Garnet Parure',
        frenchLabel: 'Parure en grenat sombre',
        source: 'Antique jewellery · McQueen accent',
        imageUrl: '/tools/jnsq/bloody-garnet.jpg',
        kind: 'jewellery',
        fastener: 'magnet',
        styleFamily: 'gothic-aw',
        colourTag: 'red',
        x: 54,
        y: 35,
        widthPct: 31,
        scale: 1,
        rotation: -1.8,
        z: 6,
      },
      {
        id: 'wg-lace',
        title: 'Chantilly Ivory Lace Trim',
        frenchLabel: 'Dentelle ivoire',
        source: 'Antique haberdashery',
        imageUrl: '/tools/jnsq/french-lace.jpg',
        kind: 'swatch',
        fastener: 'tape',
        styleFamily: 'gothic-aw',
        colourTag: 'ivory',
        x: 15,
        y: 44,
        widthPct: 27,
        scale: 1,
        rotation: 1.5,
        z: 4,
      },
      {
        id: 'wg-brass',
        title: 'Tarnished Baroque Brass Mirror',
        frenchLabel: 'Miroir en laiton patiné',
        source: 'Venetian antique object',
        imageUrl: '/tools/jnsq/tarnished-brass.jpg',
        kind: 'jewellery',
        fastener: 'pin',
        styleFamily: 'gothic-aw',
        colourTag: 'metal',
        x: 75,
        y: 8,
        widthPct: 19,
        scale: 1,
        rotation: 1.1,
        z: 5,
      },
      {
        id: 'wg-letter',
        title: 'Handwritten 18th-C. French Letter',
        frenchLabel: 'Note manuscrite, encre ferrogallique',
        source: 'Torn archival paper scrap',
        imageUrl: '/tools/jnsq/french-letter.jpg',
        kind: 'scrap',
        fastener: 'torn',
        styleFamily: 'gothic-aw',
        colourTag: 'ivory',
        x: 41,
        y: 66,
        widthPct: 22,
        scale: 1,
        rotation: -2.4,
        z: 7,
      },
      {
        id: 'wg-wood',
        title: 'Aged Dark Walnut Timber',
        frenchLabel: 'Boiserie ancienne',
        source: 'Texture sample · Italian palazzo',
        imageUrl: '/tools/jnsq/dark-wood.jpg',
        kind: 'swatch',
        fastener: 'magnet',
        styleFamily: 'gothic-aw',
        colourTag: 'wood',
        x: 16,
        y: 72,
        widthPct: 22,
        scale: 1,
        rotation: 1.8,
        z: 1,
      },
    ],
  },
  {
    id: 'candlelight-jewellery',
    chapter: 1,
    chapterTitle: 'Chapter I · Antique Gothic, McQueen Era',
    folioLeft: '06',
    folioRight: '07',
    title: 'Candlelight, Brass & Blood-Red Jewels',
    italianSubtitle: 'Lume di candela, ottone antico e rubino',
    styleFamily: 'gothic-aw',
    defaultTemplate: 'flatlay',
    coverImage: '/tools/jnsq/bloody-garnet.jpg',
    defaultNote:
      'Jewellery ties the winter silhouette together: heavy antique garnet against dark wool, candlelight catching hammered brass and silk bias.',
    items: [
      {
        id: 'cj-garnet',
        title: 'Antique Garnet Necklace & Drops',
        frenchLabel: 'Collier grenat de Bohême',
        source: 'Estate case · c. 1890',
        imageUrl: '/tools/jnsq/bloody-garnet.jpg',
        kind: 'jewellery',
        fastener: 'magnet',
        styleFamily: 'gothic-aw',
        colourTag: 'red',
        x: 34,
        y: 22,
        widthPct: 33,
        scale: 1,
        rotation: -1.1,
        z: 5,
      },
      {
        id: 'cj-chandelier',
        title: 'Brass Candle Chandelier',
        frenchLabel: 'Lustre à bougies',
        source: 'Palazzo lighting study',
        imageUrl: '/tools/jnsq/candle-chandelier.jpg',
        kind: 'photo',
        fastener: 'pin',
        styleFamily: 'gothic-aw',
        colourTag: 'metal',
        x: 12,
        y: 8,
        widthPct: 25,
        scale: 1,
        rotation: -2.0,
        z: 2,
      },
      {
        id: 'cj-ruby',
        title: 'Faceted Ruby Halo Ring',
        frenchLabel: 'Bague rubis ancien',
        source: 'Jewellery flat-lay',
        imageUrl: '/tools/jnsq/ruby-ring.jpg',
        kind: 'jewellery',
        fastener: 'magnet',
        styleFamily: 'gothic-aw',
        colourTag: 'red',
        x: 68,
        y: 12,
        widthPct: 22,
        scale: 1,
        rotation: 2.3,
        z: 4,
      },
      {
        id: 'cj-venice',
        title: 'Venetian Canal Palazzo',
        frenchLabel: 'Façade vénitienne',
        source: 'Italian feminine architecture',
        imageUrl: '/tools/jnsq/venice-palazzo.jpg',
        kind: 'photo',
        fastener: 'pin',
        styleFamily: 'gothic-aw',
        colourTag: 'stone',
        x: 13,
        y: 58,
        widthPct: 29,
        scale: 1,
        rotation: 1.2,
        z: 3,
      },
      {
        id: 'cj-silk',
        title: 'Ivory Silk Bias Drape',
        frenchLabel: 'Soie ivoire fluide',
        source: 'Textile swatch · Como',
        imageUrl: '/tools/jnsq/ivory-silk.jpg',
        kind: 'swatch',
        fastener: 'torn',
        styleFamily: 'gothic-aw',
        colourTag: 'ivory',
        x: 47,
        y: 63,
        widthPct: 24,
        scale: 1,
        rotation: -1.6,
        z: 3,
      },
      {
        id: 'cj-plaster',
        title: 'Aged Lime Plaster Wall',
        frenchLabel: 'Plâtre patiné',
        source: 'Wall sample · winter light',
        imageUrl: '/tools/jnsq/aged-plaster.jpg',
        kind: 'swatch',
        fastener: 'tape',
        styleFamily: 'gothic-aw',
        colourTag: 'stone',
        x: 72,
        y: 56,
        widthPct: 20,
        scale: 1,
        rotation: 1.8,
        z: 1,
      },
    ],
  },
  {
    id: 'lowkey-chic',
    chapter: 2,
    chapterTitle: 'Chapter II · Mainstream Low-Key Chic',
    folioLeft: '12',
    folioRight: '13',
    title: 'Clean Tailoring & One Strong Lipstick',
    italianSubtitle: 'Taglio pulito, toni neutri e un solo rossetto',
    styleFamily: 'lowkey-chic',
    defaultTemplate: 'pairing',
    coverImage: '/shelf/living-black-and-white.jpg',
    defaultNote:
      'Quiet, current, unhurried: sharp dark wool tailoring, crisp architecture, understated metal, and one decisive red lip that carries the whole room.',
    items: [
      {
        id: 'lc-city',
        title: 'Monochrome Rainy Avenue',
        frenchLabel: 'Architecture de ville',
        source: 'Street architecture pairing',
        imageUrl: '/shelf/living-black-and-white.jpg',
        kind: 'photo',
        fastener: 'pin',
        styleFamily: 'lowkey-chic',
        colourTag: 'black',
        x: 12,
        y: 9,
        widthPct: 34,
        scale: 1,
        rotation: -0.9,
        z: 2,
      },
      {
        id: 'lc-wardrobe',
        title: 'Midnight Tailored Wool Coat',
        frenchLabel: 'Manteau droit, laine froide',
        source: 'Garment reference · clean shoulder',
        imageUrl: '/shelf/living-wardrobe.jpg',
        kind: 'photo',
        fastener: 'pin',
        styleFamily: 'lowkey-chic',
        colourTag: 'black',
        x: 50,
        y: 10,
        widthPct: 31,
        scale: 1,
        rotation: 1.0,
        z: 3,
      },
      {
        id: 'lc-lipstick',
        title: 'One Strong Red Lipstick',
        frenchLabel: 'Rouge à lèvres signature',
        source: 'Beauty anchor · satin matte',
        imageUrl: '/tools/jnsq/red-lipstick.jpg',
        kind: 'jewellery',
        fastener: 'magnet',
        styleFamily: 'lowkey-chic',
        colourTag: 'red',
        x: 68,
        y: 52,
        widthPct: 22,
        scale: 1,
        rotation: -1.7,
        z: 6,
      },
      {
        id: 'lc-table',
        title: 'Quiet Morning Linen & Espresso',
        frenchLabel: 'Lin brut & porcelaine',
        source: 'Neutral palette texture',
        imageUrl: '/shelf/living-table.jpg',
        kind: 'swatch',
        fastener: 'tape',
        styleFamily: 'lowkey-chic',
        colourTag: 'ivory',
        x: 13,
        y: 54,
        widthPct: 27,
        scale: 1,
        rotation: 1.3,
        z: 4,
      },
      {
        id: 'lc-museum',
        title: 'Gallery Floor & Ticket Stub',
        frenchLabel: 'Entrée galerie',
        source: 'Paper scrap · daytime chic',
        imageUrl: '/shelf/living-museum.jpg',
        kind: 'scrap',
        fastener: 'torn',
        styleFamily: 'lowkey-chic',
        colourTag: 'stone',
        x: 43,
        y: 56,
        widthPct: 22,
        scale: 1,
        rotation: -1.5,
        z: 5,
      },
      {
        id: 'lc-ring',
        title: 'Understated Ruby Solitaire',
        frenchLabel: 'Solitaire discret',
        source: 'Accessory · single gleam',
        imageUrl: '/tools/jnsq/ruby-ring.jpg',
        kind: 'jewellery',
        fastener: 'magnet',
        styleFamily: 'lowkey-chic',
        colourTag: 'metal',
        x: 44,
        y: 34,
        widthPct: 18,
        scale: 1,
        rotation: 2.0,
        z: 7,
      },
    ],
  },
  {
    id: 'east-london-street',
    chapter: 3,
    chapterTitle: 'Chapter III · East London Spicy-Hot-Chic',
    folioLeft: '18',
    folioRight: '19',
    title: 'Jaded London · Leather, Sequin & Fur',
    italianSubtitle: 'Londra Est · Pelle borchiata, paillettes e pelliccia',
    styleFamily: 'east-london',
    defaultTemplate: 'free',
    coverImage: '/tools/jnsq/el-alloy.jpg',
    defaultNote:
      'Tight, sexy, new-gothic street: liquid silver sequins over studded leather, bloody-red hooded fur crossing zebra stripes, vintage fur beside the black cab, and 6AM stockings after the escalator.',
    items: [
      {
        id: 'el-alloy',
        title: 'Alloy · Liquid Silver Sequin & Spikes',
        frenchLabel: 'Paillettes argent & cuir clouté',
        source: 'Jaded London · Dusk / Alloy',
        imageUrl: '/tools/jnsq/el-alloy.jpg',
        kind: 'photo',
        fastener: 'pin',
        styleFamily: 'east-london',
        colourTag: 'metal',
        x: 12,
        y: 7,
        widthPct: 26,
        scale: 1,
        rotation: -1.4,
        z: 5,
      },
      {
        id: 'el-outerwear',
        title: 'Bloody-Red Hooded Fur on Zebra',
        frenchLabel: 'Fourrure rouge sang, passage piéton',
        source: 'Jaded London · Outerwear',
        imageUrl: '/tools/jnsq/el-outerwear.jpg',
        kind: 'photo',
        fastener: 'tape',
        styleFamily: 'east-london',
        colourTag: 'red',
        x: 41,
        y: 6,
        widthPct: 25,
        scale: 1,
        rotation: 1.6,
        z: 6,
      },
      {
        id: 'el-escalator',
        title: 'The Situation Has Escalated',
        frenchLabel: 'Escalator de Londres, nuit',
        source: 'Jaded London · Street editorial',
        imageUrl: '/tools/jnsq/el-escalator.jpg',
        kind: 'photo',
        fastener: 'pin',
        styleFamily: 'east-london',
        colourTag: 'black',
        x: 69,
        y: 8,
        widthPct: 23,
        scale: 1,
        rotation: -0.9,
        z: 3,
      },
      {
        id: 'el-taxi',
        title: 'Taxi Activation · Full-Length Fur',
        frenchLabel: 'Taxi londonien & poudrier',
        source: 'Jaded London · East London brick',
        imageUrl: '/tools/jnsq/el-taxi.jpg',
        kind: 'photo',
        fastener: 'torn',
        styleFamily: 'east-london',
        colourTag: 'wood',
        x: 13,
        y: 52,
        widthPct: 25,
        scale: 1,
        rotation: 1.2,
        z: 4,
      },
      {
        id: 'el-6am',
        title: '6AM · Twin Fur & Seamed Stockings',
        frenchLabel: 'Six heures du matin, talons rouges',
        source: 'Jaded London · 6AM lookbook',
        imageUrl: '/tools/jnsq/el-6am.jpg',
        kind: 'photo',
        fastener: 'magnet',
        styleFamily: 'east-london',
        colourTag: 'black',
        x: 42,
        y: 52,
        widthPct: 24,
        scale: 1,
        rotation: -1.6,
        z: 4,
      },
      {
        id: 'el-armour',
        title: 'Armour · Studded Leather & Cuff',
        frenchLabel: 'Cuir noir clouté & manchette',
        source: 'Jaded London · Armour',
        imageUrl: '/tools/jnsq/el-armour.jpg',
        kind: 'photo',
        fastener: 'magnet',
        styleFamily: 'east-london',
        colourTag: 'black',
        x: 69,
        y: 52,
        widthPct: 23,
        scale: 1,
        rotation: 1.8,
        z: 2,
      },
    ],
  },
  {
    id: 'east-london-archive',
    chapter: 3,
    chapterTitle: 'Chapter III · East London Spicy-Hot-Chic',
    folioLeft: '20',
    folioRight: '21',
    title: 'Deadly Doll & Chrome Hearts · Reserved',
    italianSubtitle: 'Pagine riservate · Nuovi lookbook & borchie',
    styleFamily: 'east-london',
    defaultTemplate: 'pairing',
    coverImage: '/tools/jnsq/el-ballerina.jpg',
    reservedHint: 'Reserved East London pages — pin Deadly Doll & Chrome Hearts lookbook pieces here.',
    defaultNote:
      'Reserved space in Chapter III for upcoming Deadly Doll and Chrome Hearts references: studded ballerina flats, heavy silver crosses, tight baby tees, and raw East London street frames.',
    items: [
      {
        id: 'ela-ballerina',
        title: 'Ballerina · Grunge Denim & Studio',
        frenchLabel: 'Ballerines & denim brut',
        source: 'Jaded London · Ballerina',
        imageUrl: '/tools/jnsq/el-ballerina.jpg',
        kind: 'photo',
        fastener: 'pin',
        styleFamily: 'east-london',
        colourTag: 'stone',
        x: 14,
        y: 12,
        widthPct: 30,
        scale: 1,
        rotation: -1.1,
        z: 3,
      },
      {
        id: 'ela-armour',
        title: 'Chrome Cuff & Studded Belt Anchor',
        frenchLabel: 'Repère métal & cuir',
        source: 'East London hardware anchor',
        imageUrl: '/tools/jnsq/el-armour.jpg',
        kind: 'jewellery',
        fastener: 'magnet',
        styleFamily: 'east-london',
        colourTag: 'metal',
        x: 52,
        y: 14,
        widthPct: 27,
        scale: 1,
        rotation: 1.5,
        z: 4,
      },
      {
        id: 'ela-lip',
        title: 'Late-Night Red Lip Accent',
        frenchLabel: 'Rouge de minuit',
        source: 'Beauty anchor · East London',
        imageUrl: '/tools/jnsq/red-lipstick.jpg',
        kind: 'jewellery',
        fastener: 'tape',
        styleFamily: 'east-london',
        colourTag: 'red',
        x: 26,
        y: 58,
        widthPct: 22,
        scale: 1,
        rotation: -1.8,
        z: 5,
      },
    ],
  },
];

export const BOOK_FOLIOS: BookFolio[] = [
  { kind: 'index', id: 'index', label: 'Index', folio: 'i – ii' },
  {
    kind: 'chapter',
    id: 'chapter-1',
    chapter: 1,
    roman: 'I',
    title: 'Antique Gothic, McQueen Era',
    subtitle: 'French Feminine × Italian Feminine · Dominant Autumn–Winter',
    description:
      'Old buildings, aged plaster, dark wood, Chantilly lace, crushed velvet, tarnished brass, candlelight — bound together by blood-red jewellery.',
    folio: '02 – 03',
    heroImage: '/tools/jnsq/gothic-paris.jpg',
    accentImage: '/tools/jnsq/bloody-garnet.jpg',
  },
  { kind: 'board', id: 'board-winter-gothic', boardId: 'winter-gothic', folio: '04 – 05' },
  {
    kind: 'board',
    id: 'board-candlelight',
    boardId: 'candlelight-jewellery',
    folio: '06 – 07',
  },
  {
    kind: 'chapter',
    id: 'chapter-2',
    chapter: 2,
    roman: 'II',
    title: 'Mainstream Low-Key Chic',
    subtitle: 'Quiet · Polished · Current',
    description:
      'Clean tailoring, unhurried neutral textures, understated silver or gold gleam, and one decisive red lipstick.',
    folio: '10 – 11',
    heroImage: '/shelf/living-wardrobe.jpg',
    accentImage: '/tools/jnsq/red-lipstick.jpg',
  },
  { kind: 'board', id: 'board-lowkey', boardId: 'lowkey-chic', folio: '12 – 13' },
  {
    kind: 'chapter',
    id: 'chapter-3',
    chapter: 3,
    roman: 'III',
    title: 'East London Spicy-Hot-Chic',
    subtitle: 'Jaded London · Deadly Doll · Chrome Hearts',
    description:
      'Tight, sexy, new-gothic street: studded leather, liquid silver sequins, hooded fur coats, ballerina flats, escalators, and late-night black cabs.',
    folio: '16 – 17',
    heroImage: '/tools/jnsq/el-alloy.jpg',
    accentImage: '/tools/jnsq/el-outerwear.jpg',
  },
  {
    kind: 'board',
    id: 'board-east-london',
    boardId: 'east-london-street',
    folio: '18 – 19',
  },
  {
    kind: 'board',
    id: 'board-east-london-archive',
    boardId: 'east-london-archive',
    folio: '20 – 21',
  },
];

export const LOOKBOOK_PLATES: LookbookPlate[] = [
  {
    id: 'lb-01',
    folio: 'LOOK 01',
    chapterRoman: 'I',
    chapterTitle: 'Antique Gothic, McQueen Era',
    styleFamily: 'gothic-aw',
    lookNumber: '01 / 06',
    title: 'Basilique Limestone & Blood-Red Garnet',
    caption: 'Voûte d’hiver, Paris — antique garnet set against winter stone and crushed oxblood velvet.',
    source: 'Chapter I · Autumn–Winter Dominant',
    heroImage: '/tools/jnsq/gothic-paris.jpg',
    detailImage: '/tools/jnsq/bloody-garnet.jpg',
    colourTag: 'red',
  },
  {
    id: 'lb-02',
    folio: 'LOOK 02',
    chapterRoman: 'I',
    chapterTitle: 'Antique Gothic, McQueen Era',
    styleFamily: 'gothic-aw',
    lookNumber: '02 / 06',
    title: 'Venetian Palazzo & Tarnished Brass',
    caption: 'Candlelight over aged plaster, ivory silk bias, and a baroque tarnished mirror.',
    source: 'Chapter I · French × Italian Feminine',
    heroImage: '/tools/jnsq/venice-palazzo.jpg',
    detailImage: '/tools/jnsq/tarnished-brass.jpg',
    colourTag: 'metal',
  },
  {
    id: 'lb-03',
    folio: 'LOOK 03',
    chapterRoman: 'II',
    chapterTitle: 'Mainstream Low-Key Chic',
    styleFamily: 'lowkey-chic',
    lookNumber: '03 / 06',
    title: 'Midnight Tailoring & One Red Lip',
    caption: 'Clean shoulder in cold wool, rainy city monochrome, and a single satin-matte lipstick.',
    source: 'Chapter II · Quiet Polished Current',
    heroImage: '/shelf/living-wardrobe.jpg',
    detailImage: '/tools/jnsq/red-lipstick.jpg',
    colourTag: 'black',
  },
  {
    id: 'lb-04',
    folio: 'LOOK 04',
    chapterRoman: 'III',
    chapterTitle: 'East London Spicy-Hot-Chic',
    styleFamily: 'east-london',
    lookNumber: '04 / 06',
    title: 'Alloy · Liquid Silver Sequin & Spiked Leather',
    caption: 'Shutter-lit silver chainmail halter, studded leather belt, and heavy silver cuffs.',
    source: 'Chapter III · Jaded London Reference',
    heroImage: '/tools/jnsq/el-alloy.jpg',
    detailImage: '/tools/jnsq/el-armour.jpg',
    colourTag: 'metal',
  },
  {
    id: 'lb-05',
    folio: 'LOOK 05',
    chapterRoman: 'III',
    chapterTitle: 'East London Spicy-Hot-Chic',
    styleFamily: 'east-london',
    lookNumber: '05 / 06',
    title: 'Bloody-Red Hooded Fur · Zebra Crossing',
    caption: 'Deep crimson hooded fur over sheer black tights and slouch leather boots.',
    source: 'Chapter III · Outerwear & Street',
    heroImage: '/tools/jnsq/el-outerwear.jpg',
    detailImage: '/tools/jnsq/el-taxi.jpg',
    colourTag: 'red',
  },
  {
    id: 'lb-06',
    folio: 'LOOK 06',
    chapterRoman: 'III',
    chapterTitle: 'East London Spicy-Hot-Chic',
    styleFamily: 'east-london',
    lookNumber: '06 / 06',
    title: 'The Situation Has Escalated · 6AM',
    caption: 'London escalator metal, vintage fur, studded leather trousers, and seamed stockings at dawn.',
    source: 'Chapter III · Escalator & 6AM',
    heroImage: '/tools/jnsq/el-escalator.jpg',
    detailImage: '/tools/jnsq/el-6am.jpg',
    colourTag: 'black',
  },
];

export function applyTemplateLayout(items: PinnedItem[], template: TemplateId): PinnedItem[] {
  if (template === 'free') return items;

  return items.map((item, idx) => {
    if (template === 'hero') {
      if (idx === 0) {
        return { ...item, x: 16, y: 10, widthPct: 48, scale: 1, rotation: -0.6, z: 6 };
      }
      const satPositions = [
        { x: 67, y: 10, w: 23, r: 1.5 },
        { x: 66, y: 40, w: 24, r: -1.3 },
        { x: 67, y: 69, w: 22, r: 1.1 },
        { x: 16, y: 68, w: 22, r: -1.6 },
        { x: 41, y: 68, w: 22, r: 1.2 },
        { x: 14, y: 42, w: 20, r: -1.2 },
      ];
      const slot = satPositions[(idx - 1) % satPositions.length];
      return { ...item, x: slot.x, y: slot.y, widthPct: slot.w, scale: 1, rotation: slot.r, z: idx + 1 };
    }

    if (template === 'grid') {
      const cols = 3;
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      return {
        ...item,
        x: 12 + col * 28,
        y: 10 + row * 39,
        widthPct: 24,
        scale: 1,
        rotation: (idx % 2 === 0 ? -1 : 1) * 0.5,
        z: idx + 1,
      };
    }

    if (template === 'flatlay') {
      if (idx === 0) {
        return { ...item, x: 34, y: 26, widthPct: 34, scale: 1, rotation: -0.7, z: 8 };
      }
      const ring = [
        { x: 12, y: 8, w: 22, r: -2.0 },
        { x: 69, y: 9, w: 21, r: 2.1 },
        { x: 12, y: 60, w: 24, r: 1.4 },
        { x: 43, y: 66, w: 22, r: -1.5 },
        { x: 70, y: 58, w: 21, r: 1.6 },
        { x: 40, y: 6, w: 22, r: 0.7 },
      ];
      const slot = ring[(idx - 1) % ring.length];
      return { ...item, x: slot.x, y: slot.y, widthPct: slot.w, scale: 1, rotation: slot.r, z: idx + 1 };
    }

    // pairing: two large editorial plates side by side, swatches & accents below
    if (idx === 0) {
      return { ...item, x: 12, y: 9, widthPct: 37, scale: 1, rotation: -0.6, z: 4 };
    }
    if (idx === 1) {
      return { ...item, x: 53, y: 9, widthPct: 36, scale: 1, rotation: 0.7, z: 4 };
    }
    const subCol = (idx - 2) % 3;
    const subRow = Math.floor((idx - 2) / 3);
    return {
      ...item,
      x: 13 + subCol * 26,
      y: 58 + subRow * 22,
      widthPct: 22,
      scale: 1,
      rotation: (idx % 2 === 0 ? -1 : 1) * 1.1,
      z: idx + 2,
    };
  });
}

export function snapToStyleZone(
  x: number,
  y: number,
): { x: number; y: number; zone: StyleFamily } {
  const zone: StyleFamily = y < 34 ? 'gothic-aw' : y < 67 ? 'lowkey-chic' : 'east-london';
  const snappedY =
    y > 30 && y < 34
      ? 28
      : y >= 34 && y < 38
        ? 39
        : y > 63 && y < 67
          ? 61
          : y >= 67 && y < 71
            ? 72
            : y;
  return { x, y: snappedY, zone };
}
