export type ToolMaturity = 'useful' | 'experiment' | 'paused';

export type ToolTier = 'featured' | 'utility' | 'experiment' | 'paused';

export type ToolDefinition = {
  slug: string;
  tag: string;
  title: string;
  body: string;
  why: string;
  verdict: string;
  href: string;
  /** Honest maturity — do not mark unfinished work as live. */
  status: ToolMaturity;
  tier: ToolTier;
  /** Existing public asset only. Omit when none exists. */
  screenshot?: string;
  /** Hosted demo video (public path). Shown muted/looping on the cover plus a Watch demo link. */
  demoVideo?: string;
  demoPoster?: string;
  /** Live hosted app (opens in a new tab as "Try it"). */
  liveUrl?: string;
  arcade: {
    glyph: string;
    /** Flat fill for the geometric block (no border chrome). */
    screenGradient: string;
  };
};

/** Canonical Cafe Cursor redeem site (Shanghai credits). */
export const CAFE_CURSOR_URL = 'https://cursor-cafe.aileena.xyz/';

export const TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    slug: 'je-ne-sais-quoi',
    tag: 'TASTE',
    title: 'Je ne sais quoi',
    body: 'woman. woman. woman. you are born natural beautiful — taste & style mood board.',
    why: 'Literally "I don\'t know what", that mysterious, unnameable beauty or charm.',
    verdict: 'Mix sporty, fashion, architectural, vulnerability, sexy brain, demure, desperation, and archetypes.',
    href: '/tools/je-ne-sais-quoi',
    liveUrl: '/tools/je-ne-sais-quoi',
    status: 'useful',
    tier: 'featured',
    arcade: {
      glyph: '✧',
      screenGradient: '#f4efe6',
    },
  },
  {
    slug: 'photoautomat',
    tag: 'BOOTH',
    title: 'Photoautomat',
    body: 'Allow camera. Swipe. Four-strip.',
    why: 'Berlin booth interior. Live camera. No upload.',
    verdict: 'Useful. Four shots, local print only.',
    href: '/tools/photoautomat',
    liveUrl: '/tools/photoautomat',
    screenshot: '/tools/photoautomat/kotti-street.jpg',
    status: 'useful',
    tier: 'featured',
    arcade: {
      glyph: '▦',
      screenGradient: '#1c1612',
    },
  },
  {
    slug: 'tamper-check',
    tag: 'HW',
    title: 'Tamper Check',
    body: 'Weigh a Ledger against a same-batch reference. Added boards have mass.',
    why: 'Bugged Ledgers with an eSIM implant still passed Genuine Check. A $15 milligram scale does not care.',
    verdict: 'Weigh before you trust. Interactive mg-scale lab: weigh 3×, then two scales + a ruler find the centre of mass. Runs in your browser.',
    href: 'https://github.com/lilaclilac09/tamper-check',
    demoVideo: '/demos/tamper-check.mp4',
    liveUrl: '/tools/tamper-check',
    demoPoster: '/demos/tamper-check-poster.jpg',
    status: 'useful',
    tier: 'featured',
    arcade: {
      glyph: '⚖',
      screenGradient: '#e4ece6',
    },
  },
  {
    slug: 'nsight',
    tag: 'PERF',
    title: 'OKC Explorer',
    body: 'Floor vs gap in the Muse kernel pipeline — then methods on the hot slice.',
    why: 'Profile first. Count retrieval trips. Do not polish a slice that is already at the floor.',
    verdict: 'Separate the job from the time. Stop at the floor. Methods only on a gap.',
    href: '/nsight?view=diagnose',
    liveUrl: '/nsight?view=diagnose',
    status: 'useful',
    tier: 'utility',
    arcade: {
      glyph: '☰',
      screenGradient: '#e8eef4',
    },
  },
  {
    slug: 'cafe-cursor',
    tag: 'EVENT',
    title: 'Cafe Cursor',
    body: 'Claim Cursor credits for Cafe Cursor Shanghai — checked-in guests only.',
    why: 'The room needed a redeem path that was not a spreadsheet.',
    verdict: 'Actually useful when the room is real.',
    href: CAFE_CURSOR_URL,
    demoVideo: '/demos/cafe-cursor.mp4',
    demoPoster: '/demos/cafe-cursor-poster.jpg',
    liveUrl: 'https://cursor-cafe.aileena.xyz/',
    status: 'useful',
    tier: 'featured',
    arcade: {
      glyph: '◎',
      screenGradient: '#dde8e4',
    },
  },
  {
    slug: 'inkling-clips',
    tag: 'AUDIO',
    title: 'Audio Clipping',
    body: 'YouTube → short clips. No Inkling API, free-mode workaround.',
    why: 'Needed a cut without paying a listening API.',
    verdict: 'Small, ugly, useful.',
    href: '/tools/inkling-clips',
    demoVideo: '/demos/inkling-clips.mp4',
    liveUrl: '/tools/inkling-clips',
    status: 'useful',
    tier: 'utility',
    arcade: {
      glyph: '▶',
      screenGradient: '#d8eeeb',
    },
  },
  {
    slug: 'cafe-recap',
    tag: 'VIDEO',
    title: 'Cafe Recap Edit',
    body: 'Local JSON → ffmpeg recap loop. Plan, cut, verify.',
    why: 'A receipt from trying to edit an IRL night without opening CapCut first.',
    verdict: 'Not better than CapCut yet. Kept as an experiment.',
    href: '/tools/cafe-recap',
    demoVideo: '/demos/cafe-recap.mp4',
    liveUrl: '/tools/cafe-recap',
    status: 'experiment',
    tier: 'experiment',
    arcade: {
      glyph: '▣',
      screenGradient: '#e8efe8',
    },
  },
  {
    slug: 'ai-factory-sim',
    tag: 'SIM',
    title: 'AI Factory Sim',
    body: 'DSX shell with SemiAnalysis-style power, cooling and gap stressors.',
    why: 'Omniverse DSX is too heavy for a personal page; this keeps the twin idea visible in-browser.',
    verdict: 'Experiment. 800VDC, VR NVL72 and flaw toggles, no fake Omniverse stream.',
    href: '/tools/ai-factory-sim',
    demoVideo: '/demos/ai-factory-sim.mp4',
    liveUrl: '/tools/ai-factory-sim',
    status: 'experiment',
    tier: 'experiment',
    arcade: {
      glyph: '▦',
      screenGradient: '#d8eeeb',
    },
  },
  {
    slug: 'named-campuses',
    tag: 'MAP',
    title: 'Named Campuses',
    body: '2D icon plate of named China/Asia halls. Pins are geography, not a door census.',
    why: 'The 17 Aug 2026 figure was posted to show where next Chinese neocloud sits.',
    verdict: 'Original map. Sat stills on this page only. No 3D globe. No invented USD.',
    href: '/tools/named-campuses',
    liveUrl: '/tools/named-campuses',
    screenshot: '/tools/named-campuses/fig-map-icons.png',
    status: 'useful',
    tier: 'utility',
    arcade: {
      glyph: '⌖',
      screenGradient: '#f3efe4',
    },
  },
  {
    slug: 'intent',
    tag: 'READ',
    title: 'Intent Aggregator',
    body: 'Any text in. Structured intent, confidence, and a next step out.',
    why: 'Jev judges. The code decides the action. No audio, no stored transcript.',
    verdict: 'Experiment. The tools page is an English demo. Live judgments still need a server-side TypeSafe key.',
    href: '/tools/intent',
    demoVideo: '/demos/intent.mp4',
    liveUrl: '/tools/intent',
    status: 'experiment',
    tier: 'experiment',
    arcade: {
      glyph: '∴',
      screenGradient: '#e7e4f0',
    },
  },
  {
    slug: 'machina-college',
    tag: 'DESK',
    title: 'Machina College',
    body: 'Hear the sentence, then one book. Not a diagnosis. Not a therapist.',
    why: 'The console already had the shelf. The tools hub had no door for it.',
    verdict: 'Psychoeducation. One school, one title. Maps are not a license.',
    href: '/tools/machina-college',
    demoVideo: '/demos/machina-college.mp4',
    liveUrl: '/tools/machina-college',
    status: 'useful',
    tier: 'utility',
    arcade: {
      glyph: '¶',
      screenGradient: '#e7efe8',
    },
  },
  {
    slug: 'agent-gateway',
    tag: 'OSS',
    title: 'Agent-Gateway',
    body: 'Official keys stay on your box. Agents get a gateway key.',
    why: 'One local door for a person or a small team, without sharing console keys.',
    verdict: 'Runs on your machine. This page does not host the gateway.',
    href: '/tools/agent-gateway',
    demoVideo: '/demos/agent-gateway.mp4',
    liveUrl: '/tools/agent-gateway',
    status: 'useful',
    tier: 'utility',
    arcade: {
      glyph: '⇄',
      screenGradient: '#d8eeeb',
    },
  },
  {
    slug: 'computer',
    tag: 'AGENT',
    title: 'Computer',
    body: 'Owner computer in the site-agent dialog. Same window as chat. Not a second harness page.',
    why: 'Heavy work was growing a window next to Console. The dialog already had a mouth.',
    verdict: 'Experiment. Local shim. Not Cloudflare Computer. Merge stays blocked.',
    href: '/tools/computer',
    demoVideo: '/demos/computer.mp4',
    liveUrl: '/tools/computer',
    status: 'experiment',
    tier: 'experiment',
    arcade: {
      glyph: '⌘',
      screenGradient: '#dceee9',
    },
  },
  {
    slug: 'feed-flash',
    tag: 'RSS',
    title: 'Feed Flash',
    body: 'Headline desk, not shipped.',
    why: 'Wanted a thin RSS surface on the same stack.',
    verdict: 'Paused. Not a product yet.',
    href: '/tools/feed-flash',
    demoVideo: '/demos/feed-flash.mp4',
    status: 'paused',
    tier: 'paused',
    arcade: {
      glyph: '☰',
      screenGradient: '#ebe6db',
    },
  },
  {
    slug: 'chip-guess',
    tag: 'SEMIS',
    title: 'Chip Guess',
    body: 'Guess-the-die, not shipped.',
    why: 'A desk toy against the chip catalogue.',
    verdict: 'Paused. Not a product yet.',
    href: '/tools/chip-guess',
    demoVideo: '/demos/chip-guess.mp4',
    status: 'paused',
    tier: 'paused',
    arcade: {
      glyph: '◇',
      screenGradient: '#e4e8f0',
    },
  },
];

/** Kept routable at /tools/<slug>, but no longer shown on the hub. */
const UNLISTED_TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    slug: 'pricing-slot',
    tag: 'DATA',
    title: 'Pricing Lookup',
    body: 'SKU lookup, not shipped.',
    why: 'A slot for prices already in the site corpus.',
    verdict: 'Paused. Not a product yet.',
    href: '/tools/pricing-slot',
    demoVideo: '/demos/pricing-slot.mp4',
    status: 'paused',
    tier: 'paused',
    arcade: {
      glyph: '▢',
      screenGradient: '#efe6d6',
    },
  },
];

export function getToolBySlug(slug: string): ToolDefinition | undefined {
  return [...TOOL_DEFINITIONS, ...UNLISTED_TOOL_DEFINITIONS].find((t) => t.slug === slug);
}
