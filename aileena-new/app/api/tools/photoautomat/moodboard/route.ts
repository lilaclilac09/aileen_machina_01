import { NextResponse } from 'next/server';
import { getVisitorRedis } from '../../../../../lib/visitorMemory';
import {
  MAX_MOODBOARD_STRIPS,
  isValidStripDataUrl,
  normalizeMoodboardStrips,
  type MoodboardStrip,
} from '../../../../../lib/tools/photoautomatMoodboard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const REDIS_KEY = 'photoautomat:moodboard:v1';

const globalForMoodboard = globalThis as typeof globalThis & {
  __photoautomatMoodboard?: MoodboardStrip[];
};

function memoryStore(): MoodboardStrip[] {
  if (!globalForMoodboard.__photoautomatMoodboard) {
    globalForMoodboard.__photoautomatMoodboard = [];
  }
  return globalForMoodboard.__photoautomatMoodboard;
}

async function loadStrips(): Promise<{ strips: MoodboardStrip[]; storage: 'redis' | 'memory' }> {
  const redis = getVisitorRedis();
  if (redis) {
    try {
      const raw = await redis.get<unknown>(REDIS_KEY);
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return { strips: normalizeMoodboardStrips(parsed), storage: 'redis' };
    } catch {
      /* fall through to memory store */
    }
  }
  return { strips: [...memoryStore()], storage: 'memory' };
}

async function saveStrips(strips: MoodboardStrip[]): Promise<'redis' | 'memory'> {
  const trimmed = strips.slice(0, MAX_MOODBOARD_STRIPS);
  const redis = getVisitorRedis();
  if (redis) {
    try {
      await redis.set(REDIS_KEY, JSON.stringify(trimmed));
      return 'redis';
    } catch {
      /* fall through to memory store */
    }
  }
  globalForMoodboard.__photoautomatMoodboard = trimmed;
  return 'memory';
}

export async function GET() {
  const { strips, storage } = await loadStrips();
  return NextResponse.json(
    { strips, storage },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }
  const { imageDataUrl, mode } = body as Record<string, unknown>;
  if (!isValidStripDataUrl(imageDataUrl)) {
    return NextResponse.json({ error: 'Invalid strip image data URL' }, { status: 400 });
  }
  const safeMode: 'cat' | 'booth' = mode === 'cat' ? 'cat' : 'booth';
  const entry: MoodboardStrip = {
    id: crypto.randomUUID(),
    imageDataUrl,
    mode: safeMode,
    createdAt: new Date().toISOString(),
  };

  const { strips: existing } = await loadStrips();
  const next = [entry, ...existing].slice(0, MAX_MOODBOARD_STRIPS);
  const storage = await saveStrips(next);
  return NextResponse.json(
    { strip: entry, strips: next, storage },
    { status: 201, headers: { 'Cache-Control': 'no-store' } },
  );
}
