/**
 * Opt-in collective moodboard for Photoautomat strips.
 * Nothing is ever uploaded unless the visitor explicitly chooses to pin their strip.
 */

export type MoodboardStrip = {
  id: string;
  imageDataUrl: string;
  mode: 'cat' | 'booth';
  createdAt: string;
};

export const MOODBOARD_ENDPOINT = '/api/tools/photoautomat/moodboard';
export const MOODBOARD_LOCAL_KEY = 'aileena:photoautomat:moodboard:v1';
export const MAX_MOODBOARD_STRIPS = 12;
export const MAX_MOODBOARD_DATA_URL_CHARS = 350_000;

export function isValidStripDataUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (value.length < 64 || value.length > MAX_MOODBOARD_DATA_URL_CHARS) return false;
  return /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(value);
}

export function normalizeMoodboardStrips(input: unknown): MoodboardStrip[] {
  if (!Array.isArray(input)) return [];
  const out: MoodboardStrip[] = [];
  const seen = new Set<string>();
  for (const item of input) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Record<string, unknown>;
    const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : '';
    if (!id || seen.has(id)) continue;
    if (!isValidStripDataUrl(raw.imageDataUrl)) continue;
    const mode = raw.mode === 'cat' ? 'cat' : 'booth';
    const createdAt =
      typeof raw.createdAt === 'string' && raw.createdAt.trim()
        ? raw.createdAt.trim()
        : new Date().toISOString();
    seen.add(id);
    out.push({ id, imageDataUrl: raw.imageDataUrl, mode, createdAt });
    if (out.length >= MAX_MOODBOARD_STRIPS) break;
  }
  return out;
}

/** Downscales a printed 4-strip canvas to a compact JPEG data URL for the booth moodboard. */
export function encodeStripForMoodboard(
  source: HTMLCanvasElement | HTMLImageElement,
  targetWidth = 240,
): string {
  const sw = source instanceof HTMLCanvasElement ? source.width : source.naturalWidth;
  const sh = source instanceof HTMLCanvasElement ? source.height : source.naturalHeight;
  const width = Math.max(80, Math.min(targetWidth, sw || targetWidth));
  const height = Math.max(160, Math.round((width * Math.max(1, sh)) / Math.max(1, sw)));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas context unavailable');
  ctx.fillStyle = '#f5f4f0';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', 0.8);
}

function readLocalCache(): MoodboardStrip[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(MOODBOARD_LOCAL_KEY);
    if (!raw) return [];
    return normalizeMoodboardStrips(JSON.parse(raw));
  } catch {
    return [];
  }
}

function writeLocalCache(strips: MoodboardStrip[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MOODBOARD_LOCAL_KEY, JSON.stringify(strips.slice(0, MAX_MOODBOARD_STRIPS)));
  } catch {
    /* ignore storage quota errors */
  }
}

export async function fetchMoodboardStrips(): Promise<MoodboardStrip[]> {
  try {
    const res = await fetch(MOODBOARD_ENDPOINT, { cache: 'no-store' });
    if (!res.ok) return readLocalCache();
    const data = (await res.json()) as { strips?: unknown };
    const strips = normalizeMoodboardStrips(data.strips);
    if (strips.length > 0) writeLocalCache(strips);
    return strips.length > 0 ? strips : readLocalCache();
  } catch {
    return readLocalCache();
  }
}

export async function pinStripToMoodboard(
  imageDataUrl: string,
  mode: 'cat' | 'booth',
): Promise<MoodboardStrip[]> {
  const res = await fetch(MOODBOARD_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageDataUrl, mode }),
  });
  if (!res.ok) {
    throw new Error(`moodboard pin failed (${res.status})`);
  }
  const data = (await res.json()) as { strips?: unknown };
  const strips = normalizeMoodboardStrips(data.strips);
  writeLocalCache(strips);
  return strips;
}
