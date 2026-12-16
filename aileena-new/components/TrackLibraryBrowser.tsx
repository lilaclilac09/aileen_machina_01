'use client';
import { useState, useRef, useMemo, useEffect, useSyncExternalStore } from 'react';

/**
 * Fallback cover used when a track has no thumb (or its thumb URL 404s).
 * Self-contained SVG data-URI — concentric cyan rings + a note glyph on the
 * deck-black background. Lets /addmusic add a track by ID alone, no art needed.
 */
/**
 * Module-level cache for covers resolved client-side via Spotify oEmbed.
 * Persists across component re-mounts so we never re-fetch the same cover
 * within a single page session.
 */
const COVER_CACHE = new Map<string, string>();

async function fetchSpotifyCover(trackId: string, signal: AbortSignal): Promise<string | null> {
  // Spotify's public oEmbed endpoint supports CORS, so the visitor's browser
  // can hit it directly even when our server-side network policy can't.
  const u = `https://open.spotify.com/oembed?url=${encodeURIComponent(
    `https://open.spotify.com/track/${trackId}`,
  )}`;
  const res = await fetch(u, { signal });
  if (!res.ok) return null;
  const data = (await res.json()) as { thumbnail_url?: string };
  return data.thumbnail_url ?? null;
}

export const PLACEHOLDER_THUMB =
  "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='300'%20height='300'%3E%3Crect%20width='300'%20height='300'%20fill='%230b0d10'/%3E%3Ccircle%20cx='150'%20cy='150'%20r='118'%20fill='none'%20stroke='%2300ffea'%20stroke-opacity='0.22'/%3E%3Ccircle%20cx='150'%20cy='150'%20r='78'%20fill='none'%20stroke='%2300ffea'%20stroke-opacity='0.15'/%3E%3Ctext%20x='150'%20y='172'%20font-family='monospace'%20font-size='44'%20fill='%2300ffea'%20fill-opacity='0.4'%20text-anchor='middle'%3E%E2%99%AA%3C/text%3E%3C/svg%3E";

type Track = {
  id: string;
  spotifyId?: string;
  title: string;
  artist?: string;
  album?: string;
  bpm: number;
  key: string;
  dur: number;
  thumb: string;
};

type ViewMode = 'list' | 'playlist';

/* ─── Duration formatter ─────────────────────────────────── */
function fmtDur(s: number): string {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function albumLabel(track: Track): string {
  return track.album?.trim() || track.title;
}

/* ─── Waveform generator (same seed logic as DJStation) ──── */
const WAVE_BARS = 48;
function generateWaveform(seed: string): number[] {
  let h = 0;
  for (const c of seed) h = (h << 5) - h + c.charCodeAt(0);
  const out: number[] = [];
  for (let i = 0; i < WAVE_BARS; i++) {
    h = ((h * 1103515245) + 12345) & 0x7fffffff;
    const env = Math.sin((i / WAVE_BARS) * Math.PI) * 0.45 + 0.55;
    out.push(0.06 + ((h % 100) / 100) * env * 0.94);
  }
  return out;
}

/* ─── Design tokens — agent cream + deep green ───────────── */
const T = {
  // Material A: dark matte chassis
  chassis:  '#11161c',
  chassisHi:'#171c22',
  edge:     'rgba(255,253,248,0.04)',
  border:   'rgba(255,253,248,0.08)',
  rowTop:   'rgba(255,253,248,0.04)',
  rowBot:   'rgba(0,0,0,0.28)',

  // Material B: agent deep teal (not fluorescent cyan)
  cyanCore: '#00a89d',
  cyanSoft: '#008f86',
  cyanGlow: 'rgba(0,168,157,0.22)',
  cyanDim:  'rgba(0,168,157,0.10)',

  // Typography — agent console cream
  l1: '#fffdf8',
  l2: 'rgba(255,253,248,0.55)',
  l3t: '#fffdf8',
  l3m: 'rgba(255,253,248,0.42)',

  // Functional state colors
  green:  '#007d75',
  orange: '#f97316',
  deckA:  '#00a89d',
  deckB:  '#89a8e0',
};

export default function TrackLibraryBrowser({ tracks, onLoadTrack, onLoadNext, onSetDragTrack,
  playingLeft, playingRight, leftPos, leftDur, rightPos, rightDur }: {
  tracks: Track[];
  onLoadTrack?: (side: 'left' | 'right', track: Track) => void;
  onLoadNext?: (track: Track) => void;
  onSetDragTrack?: (track: Track) => void;
  playingLeft?: string | null;
  playingRight?: string | null;
  leftPos?: number;
  leftDur?: number;
  rightPos?: number;
  rightDur?: number;
}) {
  const [mode, setMode] = useState<ViewMode>('playlist');
  const [playlistIdx, setPlaylistIdx] = useState(0);
  const [query, setQuery] = useState('');

  const filtered = query.trim()
    ? tracks.filter(t =>
        t.title.toLowerCase().includes(query.toLowerCase()) ||
        String(t.bpm).includes(query) ||
        t.key.toLowerCase().includes(query.toLowerCase()))
    : tracks;

  return (
    <div style={{ marginTop: 20 }} aria-label="DJ set carousel">
      {/* ── Content ── */}
      {mode === 'list' ? (
        <ListView
          tracks={filtered} query={query} onQuery={setQuery}
          onLoadNext={onLoadNext}
          onSetDragTrack={onSetDragTrack}
          playingLeft={playingLeft} playingRight={playingRight}
          leftPos={leftPos} leftDur={leftDur}
          rightPos={rightPos} rightDur={rightDur}
        />
      ) : (
        <PlaylistCarousel
          tracks={tracks}
          activeIdx={playlistIdx}
          setActiveIdx={setPlaylistIdx}
          onLoadTrack={onLoadTrack}
          onLoadNext={onLoadNext}
          onSetDragTrack={onSetDragTrack}
        />
      )}

      {/* ── View switcher — chassis inset track ── */}
      <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 14, paddingBottom: 6 }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center',
          background: 'rgba(0,0,0,0.38)',
          border: `1px solid ${T.border}`,
          boxShadow: `inset 0 2px 4px rgba(0,0,0,0.5), 0 1px 0 ${T.edge}`,
          borderRadius: 10, padding: 3, gap: 2,
        }}>
          {([
            {
              m: 'playlist' as ViewMode,
              icon: (active: boolean) => {
                const ink = active ? T.cyanCore : T.l2;
                return (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <rect x="0" y="0" width="7" height="7" rx="1.5" fill={ink}/>
                    <rect x="9" y="0" width="7" height="7" rx="1.5" fill={ink}/>
                    <rect x="0" y="9" width="7" height="7" rx="1.5" fill={ink}/>
                    <rect x="9" y="9" width="7" height="7" rx="1.5" fill={ink}/>
                  </svg>
                );
              },
            },
            {
              m: 'list' as ViewMode,
              icon: (active: boolean) => {
                const ink    = active ? T.cyanCore : T.l2;
                const stroke = active ? `${T.cyanSoft}88` : `${T.l2}55`;
                const fill   = active ? T.cyanDim : 'rgba(255,255,255,0.04)';
                return (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <rect x="0" y="0.5" width="16" height="6" rx="1.5" fill={fill} stroke={stroke} strokeWidth="1.1"/>
                    <rect x="1.5" y="2"   width="3"  height="3"  rx="0.6" fill={ink}/>
                    <line x1="6.5" y1="3.5" x2="13.5" y2="3.5" stroke={ink} strokeWidth="1.3" strokeLinecap="round"/>
                    <rect x="0" y="9.5" width="16" height="6" rx="1.5" fill={fill} stroke={stroke} strokeWidth="1.1"/>
                    <rect x="1.5" y="11" width="3"  height="3"  rx="0.6" fill={ink}/>
                    <line x1="6.5" y1="12.5" x2="13.5" y2="12.5" stroke={ink} strokeWidth="1.3" strokeLinecap="round"/>
                  </svg>
                );
              },
            },
          ] as const).map(({ m, icon }) => {
            const active = mode === m;
            return (
              <button
                key={m}
                type="button"
                data-testid={m === 'list' ? 'dj-view-list' : 'dj-view-covers'}
                aria-label={m === 'list' ? 'List' : 'Covers'}
                onClick={() => setMode(m)}
                style={{
                  width: 46, height: 34,
                  borderRadius: 7, border: active ? `1px solid ${T.cyanGlow}` : '1px solid transparent',
                  cursor: 'pointer',
                  background: active ? T.cyanDim : 'transparent',
                  boxShadow: active
                    ? `inset 0 2px 5px rgba(0,0,0,0.4), 0 0 6px ${T.cyanGlow}`
                    : 'none',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'background 0.18s, box-shadow 0.18s, border-color 0.18s',
                }}
              >
                {icon(active)}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ─── LIST VIEW ─────────────────────────────────────────── */
function ListView({
  tracks, query, onQuery, onLoadNext, onSetDragTrack,
  playingLeft, playingRight, leftPos, leftDur, rightPos, rightDur,
}: {
  tracks: Track[]; query: string; onQuery: (q: string) => void;
  onLoadNext?: (track: Track) => void;
  onSetDragTrack?: (track: Track) => void;
  playingLeft?: string | null; playingRight?: string | null;
  leftPos?: number; leftDur?: number;
  rightPos?: number; rightDur?: number;
}) {
  const [sortField, setSortField] = useState<'title' | 'bpm'>('title');
  const [sortDir,   setSortDir]   = useState<'asc' | 'desc'>('asc');

  function toggleSort(field: 'title' | 'bpm') {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  }

  const sorted = [...tracks].sort((a, b) => {
    const av = sortField === 'title' ? a.title.toLowerCase() : a.bpm;
    const bv = sortField === 'title' ? b.title.toLowerCase() : b.bpm;
    return sortDir === 'asc' ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1);
  });

  return (
    <div style={{ overflow: 'hidden', background: T.chassis }}>
      {/* ── Search + sort bar ── */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '8px 14px 8px 12px',
        borderBottom: `1px solid ${T.border}`,
        background: T.chassisHi,
        boxShadow: `0 1px 0 ${T.edge}`,
      }}>
        <svg width="10" height="10" viewBox="0 0 12 12" fill="none" style={{ flexShrink: 0 }}>
          <circle cx="5" cy="5" r="4" stroke={T.l2} strokeWidth="1.2"/>
          <line x1="8.5" y1="8.5" x2="11" y2="11" stroke={T.l2} strokeWidth="1.2" strokeLinecap="round"/>
        </svg>
        <input
          value={query}
          onChange={e => onQuery(e.target.value)}
          placeholder="SEARCH TITLE · BPM · KEY"
          style={{
            flex: 1, background: 'transparent', border: 'none', outline: 'none',
            fontFamily: 'monospace', fontSize: '0.30rem',
            fontWeight: 500, letterSpacing: '0.10em',
            color: query ? T.l3t : T.l2,
          }}
        />
        {query && (
          <button onClick={() => onQuery('')} style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: T.l2, fontSize: '0.8rem', lineHeight: 1, padding: '0 2px',
          }}>×</button>
        )}
        <div style={{ width: 1, height: 10, background: T.border, flexShrink: 0 }} />
        {/* Sort toggles — layer 2 / layer 1 active */}
        {([{ f: 'title', l: 'A–Z' }, { f: 'bpm', l: 'BPM' }] as const).map(({ f, l }) => {
          const active = sortField === f;
          return (
            <button key={f} onClick={() => toggleSort(f)} style={{
              background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px',
              fontFamily: 'monospace', fontSize: '0.28rem',
              fontWeight: active ? 600 : 500,
              letterSpacing: '0.12em',
              color: active ? T.cyanSoft : T.l2,
              display: 'flex', alignItems: 'center', gap: 3,
              transition: 'color 0.15s',
            }}>
              {l}
              {active && <span style={{ fontSize: '0.6rem', opacity: 0.7 }}>{sortDir === 'asc' ? '↑' : '↓'}</span>}
            </button>
          );
        })}
      </div>

      {/* ── Column headers — layer 2 ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '32px 1fr auto 52px',
        padding: '5px 14px 5px 0',
        background: T.chassisHi,
        borderBottom: `1px solid ${T.border}`,
      }}>
        <span style={{
          fontFamily: 'monospace', fontSize: '0.26rem',
          fontWeight: 500, letterSpacing: '0.12em',
          color: T.l2, paddingLeft: 14,
        }}>#</span>
        <span style={{
          fontFamily: 'monospace', fontSize: '0.26rem',
          fontWeight: 500, letterSpacing: '0.12em',
          color: T.l2, textTransform: 'uppercase',
        }}>TRACK</span>
        <span style={{
          fontFamily: 'monospace', fontSize: '0.26rem',
          fontWeight: 500, letterSpacing: '0.12em',
          color: T.l2, paddingRight: 14, textTransform: 'uppercase',
        }}>INFO</span>
        <span style={{
          fontFamily: 'monospace', fontSize: '0.26rem',
          fontWeight: 500, letterSpacing: '0.12em',
          color: T.l2, textAlign: 'right', textTransform: 'uppercase',
        }}>DUR</span>
      </div>

      {/* ── Track rows ── */}
      {tracks.length === 0 && (
        <p style={{
          fontFamily: 'monospace', fontSize: '0.30rem',
          fontWeight: 400, letterSpacing: '0.15em',
          color: T.l2, padding: '14px 14px',
        }}>
          NO RESULTS
        </p>
      )}
      {sorted.map((track, i) => {
        const isLeft  = track.id === playingLeft;
        const isRight = track.id === playingRight;
        return (
          <ListTrackRow
            key={track.id} index={i + 1} track={track}
            isPlayingLeft={isLeft} isPlayingRight={isRight}
            pos={isLeft ? (leftPos ?? 0) : isRight ? (rightPos ?? 0) : 0}
            dur={isLeft ? (leftDur ?? 0) : isRight ? (rightDur ?? 0) : 0}
            onLoadNext={onLoadNext}
            onSetDragTrack={onSetDragTrack}
          />
        );
      })}
    </div>
  );
}

function ListTrackRow({ index, track, isPlayingLeft, isPlayingRight, pos, dur,
  onLoadNext, onSetDragTrack }: {
  index: number; track: Track;
  isPlayingLeft: boolean; isPlayingRight: boolean;
  pos: number; dur: number;
  onLoadNext?: (track: Track) => void;
  onSetDragTrack?: (track: Track) => void;
}) {
  const [hov, setHov] = useState(false);
  const isPlaying = isPlayingLeft || isPlayingRight;
  const deckLabel = isPlayingLeft ? 'A' : isPlayingRight ? 'B' : null;
  const deckColor = isPlayingLeft ? T.deckA : T.deckB;
  const progress  = dur > 0 ? Math.min(1, pos / dur) : 0;
  const bars      = useMemo(() => generateWaveform(track.id), [track.id]);
  const beatMs    = 60000 / track.bpm;

  return (
    <div
      data-testid="dj-list-row"
      data-track-id={track.id}
      draggable={true}
      onDragStart={(e) => {
        onSetDragTrack?.(track);
        try {
          e.dataTransfer.setData('text/plain', track.id);
          e.dataTransfer.effectAllowed = 'copy';
        } catch {
          /* some browsers throw on setData during tests */
        }
      }}
      onDoubleClick={() => onLoadNext?.(track)}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: 'grid',
        gridTemplateColumns: '36px 1fr 120px 64px',
        alignItems: 'center',
        paddingRight: 14,
        minHeight: 52,
        background: isPlaying
          ? 'rgba(92,210,255,0.05)'
          : hov ? 'rgba(255,255,255,0.018)' : T.chassis,
        borderTop: `1px solid ${T.rowTop}`,
        boxShadow: `inset 0 -1px 0 ${T.rowBot}`,
        borderLeft: isPlaying ? `2px solid ${deckColor}` : `2px solid transparent`,
        cursor: 'grab',
        transition: 'background 0.12s, border-left-color 0.18s',
      }}
    >
      {/* Index / deck badge */}
      <span style={{
        fontFamily: 'monospace', fontSize: '0.72rem', fontWeight: 600,
        letterSpacing: '0.06em', color: isPlaying ? deckColor : T.l2,
        textAlign: 'center', transition: 'color 0.2s',
      }}>
        {deckLabel ?? String(index).padStart(2, '0')}
      </span>

      {/* Title + waveform stacked */}
      <div style={{ minWidth: 0, paddingRight: 12 }}>
        <span style={{
          display: 'block',
          fontFamily: 'monospace', fontSize: '0.82rem', fontWeight: 500,
          letterSpacing: '0.02em',
          color: isPlaying ? T.l1 : T.l3t,
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          marginBottom: 5,
          transition: 'color 0.2s',
        }}>
          {track.title}
        </span>
        {/* Waveform */}
        <svg width="100%" height="20" viewBox={`0 0 ${WAVE_BARS * 2.5} 20`}
          preserveAspectRatio="none" style={{ display: 'block' }}>
          {bars.map((h, i) => {
            const barH   = Math.max(1.5, h * 18);
            const x      = i * 2.5;
            const played = i / WAVE_BARS < progress;
            const color  = !isPlaying
              ? 'rgba(255,255,255,0.18)'
              : played
                ? (isPlayingLeft ? T.cyanCore : T.cyanSoft)
                : `${deckColor}44`;
            return (
              <rect
                key={i}
                x={x} y={(20 - barH) / 2} width={1.6} height={barH}
                fill={color} rx="0.5"
                style={isPlaying && played ? {
                  animation: `waveGlow ${beatMs}ms ease-in-out infinite`,
                  animationDelay: `${(i / WAVE_BARS) * beatMs * 0.5}ms`,
                } : undefined}
              />
            );
          })}
          {/* Playhead */}
          {isPlaying && dur > 0 && (
            <line
              x1={progress * WAVE_BARS * 2.5} y1={0}
              x2={progress * WAVE_BARS * 2.5} y2={20}
              stroke={deckColor} strokeWidth="1.5"
              style={{ filter: `drop-shadow(0 0 2px ${deckColor})` }}
            />
          )}
        </svg>
      </div>

      {/* BPM · KEY */}
      <span style={{
        fontFamily: 'monospace', fontSize: '0.70rem', fontWeight: 400,
        letterSpacing: '0.06em', color: isPlaying ? T.cyanSoft : T.l3m,
        whiteSpace: 'nowrap', paddingRight: 12,
        transition: 'color 0.2s',
      }}>
        {track.bpm} · {track.key}
      </span>

      {/* Duration */}
      <span style={{
        fontFamily: 'monospace', fontSize: '0.70rem', fontWeight: 400,
        letterSpacing: '0.04em', fontVariantNumeric: 'tabular-nums',
        color: isPlaying ? T.cyanSoft : T.l3m,
        textAlign: 'right', transition: 'color 0.2s',
      }}>
        {fmtDur(track.dur)}
      </span>
    </div>
  );
}

function subscribeFinePointer(onStoreChange: () => void) {
  const mq = window.matchMedia('(pointer: fine)');
  mq.addEventListener('change', onStoreChange);
  return () => mq.removeEventListener('change', onStoreChange);
}
function getFinePointerSnapshot() {
  return window.matchMedia('(pointer: fine)').matches;
}
function getFinePointerServerSnapshot() {
  return false;
}
/** Desktop mouse: HTML5 drag CD → plate. Touch keeps swipe. */
function useFinePointer() {
  return useSyncExternalStore(subscribeFinePointer, getFinePointerSnapshot, getFinePointerServerSnapshot);
}

/* ─── PLAYLIST CAROUSEL ───────────────────────────────────── */
function PlaylistCarousel({
  tracks,
  activeIdx,
  setActiveIdx,
  onLoadTrack,
  onLoadNext,
  onSetDragTrack,
}: {
  tracks: Track[];
  activeIdx: number;
  setActiveIdx: (i: number) => void;
  onLoadTrack?: (side: 'left' | 'right', track: Track) => void;
  onLoadNext?: (track: Track) => void;
  onSetDragTrack?: (track: Track) => void;
}) {
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const finePointer = useFinePointer();

  // Newest-first display (allDeckTracks() reverses append-only source arrays and drops duplicate IDs).

  // Resolve missing/placeholder covers in the visitor's browser via Spotify
  // oEmbed. The server side can't reach api.spotify.com from the sandbox, but
  // the browser can — and oEmbed's CORS is open. Results are cached at the
  // module level so re-mounting the carousel doesn't refire fetches.
  const [resolvedCovers, setResolvedCovers] = useState<Record<string, string>>(
    () => Object.fromEntries(COVER_CACHE),
  );
  useEffect(() => {
    const controller = new AbortController();
    const needed = tracks.filter((t) => {
      const spotifyKey = t.spotifyId ?? (/^[a-zA-Z0-9]{22}$/.test(t.id) ? t.id : null);
      return spotifyKey && (!t.thumb || t.thumb === PLACEHOLDER_THUMB) && !COVER_CACHE.has(spotifyKey);
    });
    needed.forEach(async (t) => {
      const spotifyKey = t.spotifyId ?? t.id;
      try {
        const thumb = await fetchSpotifyCover(spotifyKey, controller.signal);
        if (!thumb) return;
        COVER_CACHE.set(spotifyKey, thumb);
        setResolvedCovers((prev) => ({ ...prev, [t.id]: thumb }));
      } catch {
        // CORS / network / abort — silently fall back to placeholder
      }
    });
    return () => controller.abort();
  }, [tracks]);

  // Double-click a CD cover loads Deck A first, then Deck B, then A again.
  const nextDblclickSide = useRef<'left' | 'right'>('left');
  const lastCoverClick = useRef<{ id: string; t: number } | null>(null);
  const justLoadedAt = useRef(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const wheelAccumRef = useRef(0);
  const wheelLockedRef = useRef(false);
  const wheelIdleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wheelLastAbsRef = useRef(0);
  const wheelLastStepAtRef = useRef(0);
  const ptrStartX = useRef<number | null>(null);
  const dragX = useRef(0);
  const lastMoveT = useRef(0);
  const velocityX = useRef(0);
  const movedEnough = useRef(false);
  const activeIdxRef = useRef(activeIdx);
  const tracksLenRef = useRef(tracks.length);
  useEffect(() => {
    activeIdxRef.current = activeIdx;
  }, [activeIdx]);
  useEffect(() => {
    tracksLenRef.current = tracks.length;
  }, [tracks.length]);
  const active = tracks[activeIdx];

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const isHorizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 4;
      const isShiftWheel = e.shiftKey && Math.abs(e.deltaY) > 4;
      if (!isHorizontal && !isShiftWheel) return;

      const delta = isHorizontal ? e.deltaX : e.deltaY;
      const dir = delta > 0 ? 1 : -1;
      const cur = activeIdxRef.current;
      const max = tracksLenRef.current - 1;
      const canMove = (dir === 1 && cur < max) || (dir === -1 && cur > 0);
      if (!canMove) {
        wheelAccumRef.current = 0;
        return;
      }

      e.preventDefault();
      const now = performance.now();
      const absDelta = Math.abs(delta);

      if (wheelIdleTimerRef.current) clearTimeout(wheelIdleTimerRef.current);
      wheelIdleTimerRef.current = setTimeout(() => {
        wheelLockedRef.current = false;
        wheelAccumRef.current = 0;
        wheelLastAbsRef.current = 0;
      }, 140);

      if (wheelLockedRef.current) {
        const isFreshFlick =
          now - wheelLastStepAtRef.current >= 260 &&
          absDelta >= 24 &&
          absDelta > wheelLastAbsRef.current + 18;
        wheelLastAbsRef.current = absDelta;
        if (!isFreshFlick) {
          wheelAccumRef.current = 0;
          return;
        }
        wheelLockedRef.current = false;
      }

      wheelLastAbsRef.current = absDelta;
      wheelAccumRef.current += delta;
      if (Math.abs(wheelAccumRef.current) >= 48) {
        const stepDir = wheelAccumRef.current > 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        wheelLockedRef.current = true;
        wheelLastStepAtRef.current = now;
        setActiveIdx(Math.max(0, Math.min(max, cur + stepDir)));
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
      if (wheelIdleTimerRef.current) clearTimeout(wheelIdleTimerRef.current);
    };
  }, [setActiveIdx]);

  function loadCoverInOrder(track: Track) {
    if (onLoadNext) {
      onLoadNext(track);
      return;
    }
    const side = nextDblclickSide.current;
    onLoadTrack?.(side, track);
    nextDblclickSide.current = side === 'left' ? 'right' : 'left';
  }

  function onPtrDown(e: React.PointerEvent<HTMLDivElement>) {
    // Fine pointer uses HTML5 drag-to-plate; swipe capture steals that gesture.
    if (finePointer) return;
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    ptrStartX.current = e.clientX;
    dragX.current = 0;
    velocityX.current = 0;
    lastMoveT.current = performance.now();
    movedEnough.current = false;
    setIsDragging(true);
    setDragOffset(0);
  }
  function onPtrMove(e: React.PointerEvent<HTMLDivElement>) {
    if (finePointer || ptrStartX.current === null) return;
    const now = performance.now();
    const rawDx = e.clientX - ptrStartX.current;
    const idx = activeIdxRef.current;
    const atEdge = (idx === 0 && rawDx > 0) || (idx === tracksLenRef.current - 1 && rawDx < 0);
    const damped = atEdge ? rawDx * 0.25 : rawDx;
    const maxPull = SPACING * 0.9;
    const dx = Math.max(-maxPull, Math.min(maxPull, damped));
    const dt = Math.max(1, now - lastMoveT.current);
    velocityX.current = (dx - dragX.current) / dt;
    dragX.current = dx;
    lastMoveT.current = now;
    if (Math.abs(rawDx) > 6) movedEnough.current = true;
    setDragOffset(dx);
  }
  function finishDrag() {
    if (finePointer || ptrStartX.current === null) return;
    const dx = dragX.current;
    const flick = velocityX.current * 140; // gentle impulse, capped to 1 card
    const travel = dx + flick;
    const idx = activeIdxRef.current;
    if (travel < -44 && idx < tracksLenRef.current - 1) setActiveIdx(idx + 1);
    else if (travel > 44 && idx > 0) setActiveIdx(idx - 1);
    ptrStartX.current = null;
    dragX.current = 0;
    velocityX.current = 0;
    setIsDragging(false);
    setDragOffset(0);
  }

  function onStageKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (activeIdx > 0) setActiveIdx(activeIdx - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (activeIdx < tracks.length - 1) setActiveIdx(activeIdx + 1);
    }
  }

  const CARD = 154;
  const SPACING = 118;

  const maxDots = 9;
  const dotStart = Math.max(0, Math.min(tracks.length - maxDots, activeIdx - Math.floor(maxDots / 2)));
  const dotEnd = Math.min(tracks.length, dotStart + maxDots);

  return (
    <div style={{ padding: '16px 0 8px' }}>
      {/* ── Coverflow stage ── */}
      <div
        ref={stageRef}
        tabIndex={0}
        onKeyDown={onStageKeyDown}
        style={{
          position: 'relative',
          height: CARD + 16,
          overflow: 'hidden',
          touchAction: 'pan-y',
          outline: 'none',
        }}
      >
        {/* Prev arrow */}
        <button
          type="button"
          data-testid="dj-carousel-prev"
          aria-label="Previous CD"
          onClick={() => activeIdx > 0 && setActiveIdx(activeIdx - 1)}
          style={{
            position: 'absolute', left: 6, top: '50%', transform: 'translateY(-50%)',
            zIndex: 30, background: 'none', border: 'none', cursor: 'pointer',
            color: activeIdx > 0 ? T.l2 : T.border,
            fontSize: '1.4rem', lineHeight: 1, padding: '6px 10px',
            transition: 'color 0.2s',
          }}
        >‹</button>
        {/* Next arrow */}
        <button
          type="button"
          data-testid="dj-carousel-next"
          aria-label="Next CD"
          onClick={() => activeIdx < tracks.length - 1 && setActiveIdx(activeIdx + 1)}
          style={{
            position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)',
            zIndex: 30, background: 'none', border: 'none', cursor: 'pointer',
            color: activeIdx < tracks.length - 1 ? T.l2 : T.border,
            fontSize: '1.4rem', lineHeight: 1, padding: '6px 10px',
            transition: 'color 0.2s',
          }}
        >›</button>

        {/* Desktop: HTML5 drag CD → plate. Touch: swipe only. */}
        <div
          onPointerDown={onPtrDown}
          onPointerMove={onPtrMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          style={{
            position: 'absolute', inset: 0,
            cursor: isDragging ? 'grabbing' : 'grab',
            userSelect: 'none',
            WebkitUserSelect: 'none',
            touchAction: 'pan-y',
          }}
        >
          {tracks.map((track, i) => {
            const rel = i - activeIdx;
            const abs = Math.abs(rel);
            if (abs > 3) return null;

            const scale   = 1 - abs * 0.14;
            const opacity = 1 - abs * 0.22;
            // 1:1 finger follow while dragging — no 0.55 dampening lag
            const tx      = rel * SPACING + dragOffset;
            const zIndex  = 20 - abs;

            return (
              <div
                key={`${track.id}-${i}`}
                data-dj-set-card
                data-testid="dj-carousel-card"
                data-track-id={track.id}
                data-track-title={track.title}
                draggable={finePointer}
                onDragStart={(e) => {
                  if (!finePointer) {
                    e.preventDefault();
                    return;
                  }
                  const prev = lastCoverClick.current;
                  if (prev && Date.now() - prev.t < 400) {
                    e.preventDefault();
                    return;
                  }
                  onSetDragTrack?.(track);
                  try {
                    e.dataTransfer.setData('text/plain', track.id);
                    e.dataTransfer.effectAllowed = 'copy';
                  } catch {
                    /* some browsers throw on setData during tests */
                  }
                }}
                onPointerUp={(e) => {
                  if (!finePointer || e.button !== 0 || movedEnough.current) return;
                  const now = Date.now();
                  const prev = lastCoverClick.current;
                  if (prev && prev.id === track.id && now - prev.t < 400) {
                    if (now - justLoadedAt.current < 80) return;
                    justLoadedAt.current = now;
                    loadCoverInOrder(track);
                    lastCoverClick.current = null;
                    return;
                  }
                  lastCoverClick.current = { id: track.id, t: now };
                }}
                onClick={(e) => {
                  if (movedEnough.current) return;
                  if (e.detail === 2) {
                    const now = Date.now();
                    if (now - justLoadedAt.current < 80) return;
                    justLoadedAt.current = now;
                    loadCoverInOrder(track);
                    if (rel !== 0) setActiveIdx(i);
                    return;
                  }
                  if (rel !== 0) setActiveIdx(i);
                  else onSetDragTrack?.(track);
                }}
                style={{
                  position: 'absolute',
                  width: CARD, height: CARD,
                  top: '50%', left: '50%',
                  transform: `translateX(calc(-50% + ${tx}px)) translateY(-50%) scale(${scale})`,
                  transition: isDragging
                    ? 'none'
                    : 'transform 0.42s cubic-bezier(0.22,1,0.36,1), opacity 0.34s ease',
                  zIndex, opacity,
                  cursor: finePointer
                    ? (rel === 0 ? 'grab' : 'pointer')
                    : rel === 0 ? (isDragging ? 'grabbing' : 'grab') : 'pointer',
                  willChange: isDragging ? 'transform' : undefined,
                }}
              >
                {/* Simple cover — no double title strip / heavy frame */}
                <div style={{
                  width: '100%', height: '100%',
                  borderRadius: 2,
                  overflow: 'hidden',
                  border: rel === 0 ? `1px solid ${T.cyanSoft}` : '1px solid transparent',
                  boxShadow: rel === 0
                    ? `0 0 0 1px ${T.cyanGlow}, 0 8px 22px rgba(0,0,0,0.5)`
                    : '0 4px 14px rgba(0,0,0,0.4)',
                  position: 'relative',
                  background: '#0b0d10',
                }}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- carousel thumbs + onError fallback; next/image would crop */}
                  <img
                    src={resolvedCovers[track.id] || track.thumb || PLACEHOLDER_THUMB} alt={track.title}
                    onError={(e) => {
                      if (e.currentTarget.src !== PLACEHOLDER_THUMB) e.currentTarget.src = PLACEHOLDER_THUMB;
                    }}
                    style={{
                      width: '100%', height: '100%', objectFit: 'cover', display: 'block',
                      pointerEvents: 'none',
                    }}
                    draggable={false}
                  />
                  {rel === 0 && (
                    <div style={{
                      position: 'absolute', bottom: 0, left: 0, right: 0,
                      padding: '10px 8px 6px',
                      background: 'linear-gradient(to top, rgba(0,0,0,0.72) 0%, transparent 100%)',
                      pointerEvents: 'none',
                    }}>
                      <p style={{
                        fontFamily: 'monospace',
                        fontSize: '0.3rem',
                        fontWeight: 600,
                        letterSpacing: '0.08em',
                        color: T.l1,
                        textTransform: 'uppercase',
                        textAlign: 'center',
                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                        margin: 0,
                      }}>{albumLabel(track)}</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Position indicators — windowed chassis dots ── */}
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 14 }}>
        {tracks.slice(dotStart, dotEnd).map((t, offset) => {
          const i = dotStart + offset;
          const isEdge =
            (offset === 0 && dotStart > 0) ||
            (offset === dotEnd - dotStart - 1 && dotEnd < tracks.length);
          return (
            <div
              key={`${t.id}-${i}`}
              onClick={() => setActiveIdx(i)}
              style={{
                flexShrink: 0,
                width: i === activeIdx ? 20 : isEdge ? 3 : 5,
                height: isEdge && i !== activeIdx ? 3 : 4,
                borderRadius: 2,
                background: i === activeIdx ? T.cyanSoft : T.border,
                boxShadow: i === activeIdx ? `0 0 6px ${T.cyanGlow}` : 'none',
                transition: 'all 0.25s cubic-bezier(0.4,0,0.2,1)',
                cursor: 'pointer',
              }}
            />
          );
        })}
        <span style={{
          marginLeft: 6,
          fontFamily: 'monospace',
          fontSize: '0.62rem',
          letterSpacing: '0.08em',
          color: T.l3m,
          fontVariantNumeric: 'tabular-nums',
        }}>
          {activeIdx + 1}/{tracks.length}
        </span>
      </div>

      {/* ── Track readout below indicators — Layer 1 + Layer 3 meta ── */}
      {active && onLoadTrack && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 14 }}>
          <button
            type="button"
            className="dj-tap"
            aria-label={`Load ${active.title} to deck A`}
            onClick={() => onLoadTrack('left', active)}
            style={{
              minWidth: 88, minHeight: 44, padding: '0 16px',
              borderRadius: 8, cursor: 'pointer',
              background: T.cyanDim, border: `1px solid ${T.cyanGlow}`,
              color: T.deckA, fontFamily: 'monospace', fontSize: '0.72rem',
              fontWeight: 700, letterSpacing: '0.14em',
            }}
          >
            → A
          </button>
          <button
            type="button"
            className="dj-tap"
            aria-label={`Load ${active.title} to deck B`}
            onClick={() => onLoadTrack('right', active)}
            style={{
              minWidth: 88, minHeight: 44, padding: '0 16px',
              borderRadius: 8, cursor: 'pointer',
              background: 'rgba(137,168,224,0.12)', border: '1px solid rgba(137,168,224,0.35)',
              color: T.deckB, fontFamily: 'monospace', fontSize: '0.72rem',
              fontWeight: 700, letterSpacing: '0.14em',
            }}
          >
            → B
          </button>
        </div>
      )}

      {active && (
        <div style={{
          display: 'flex', alignItems: 'baseline', justifyContent: 'center',
          gap: '1em', marginTop: 10, marginBottom: 0,
        }}>
          <span
            data-testid="dj-carousel-active-id"
            data-track-id={active.id}
            data-album={albumLabel(active)}
            style={{
            fontFamily: 'monospace',
            fontSize: '0.36rem',
            fontWeight: 600,
            letterSpacing: '0.10em',
            color: T.l1,
            textTransform: 'uppercase',
          }}>
            {albumLabel(active)}
          </span>
          <span style={{
            fontFamily: 'monospace',
            fontSize: '0.28rem',
            fontWeight: 400,
            letterSpacing: '0.08em',
            color: T.l3m,
          }}>
            {active.title} · {active.bpm} BPM · {active.key} · {fmtDur(active.dur)}
          </span>
        </div>
      )}
    </div>
  );
}
