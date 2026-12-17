'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import ArcadeLayout from './ArcadeLayout';
import './je-ne-sais-quoi.css';
import {
  MIRROR_STICKERS,
  createInitialPlacements,
  getStickerById,
  isInsideMirror,
  reflectMirror,
  renderMirrorPng,
  type PlacedSticker,
} from '../../lib/tools/jeNeSaisQuoi';

const STORAGE_KEY = 'aileena:je-ne-sais-quoi:mirror:v2';

type DragState = {
  id: string;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  offsetX: number;
  offsetY: number;
  moved: boolean;
};

export default function JeNeSaisQuoiTool() {
  const [placed, setPlaced] = useState<PlacedSticker[]>(() => createInitialPlacements());
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [mirrorHot, setMirrorHot] = useState(false);
  const [status, setStatus] = useState('');
  const [hydrated, setHydrated] = useState(false);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const topZRef = useRef(40);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PlacedSticker[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const maxZ = parsed.reduce((acc, item) => Math.max(acc, item.z || 1), 40);
          topZRef.current = maxZ + 1;
          setPlaced(parsed);
        }
      }
    } catch {
      // ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(placed));
    } catch {
      // ignore quota errors
    }
  }, [hydrated, placed]);

  const reflection = useMemo(() => reflectMirror(placed), [placed]);

  function flashStatus(msg: string) {
    setStatus(msg);
    window.setTimeout(() => {
      setStatus((prev) => (prev === msg ? '' : prev));
    }, 2200);
  }

  function handlePointerDown(event: React.PointerEvent<HTMLButtonElement>, item: PlacedSticker) {
    const board = boardRef.current;
    if (!board) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const rect = board.getBoundingClientRect();
    const itemPxX = (item.x / 100) * rect.width;
    const itemPxY = (item.y / 100) * rect.height;
    const pointerX = event.clientX - rect.left;
    const pointerY = event.clientY - rect.top;

    topZRef.current += 1;
    const nextZ = topZRef.current;

    dragRef.current = {
      id: item.id,
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      offsetX: pointerX - itemPxX,
      offsetY: pointerY - itemPxY,
      moved: false,
    };

    setDraggingId(item.id);
    setPlaced((prev) => prev.map((p) => (p.id === item.id ? { ...p, z: nextZ } : p)));
  }

  function handlePointerMove(event: React.PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    const board = boardRef.current;
    if (!drag || !board || drag.pointerId !== event.pointerId) return;

    const dist = Math.hypot(event.clientX - drag.startClientX, event.clientY - drag.startClientY);
    if (dist > 4) drag.moved = true;

    const rect = board.getBoundingClientRect();
    const rawX = ((event.clientX - rect.left - drag.offsetX) / rect.width) * 100;
    const rawY = ((event.clientY - rect.top - drag.offsetY) / rect.height) * 100;
    const x = Math.max(5, Math.min(95, rawX));
    const y = Math.max(6, Math.min(94, rawY));
    const inside = isInsideMirror(x, y);

    setMirrorHot(inside);
    setPlaced((prev) => prev.map((p) => (p.id === drag.id ? { ...p, x, y, inMirror: inside } : p)));
  }

  function handlePointerUp(event: React.PointerEvent<HTMLButtonElement>, item: PlacedSticker) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    const wasTap = !drag.moved;
    dragRef.current = null;
    setDraggingId(null);
    setMirrorHot(false);

    if (wasTap) {
      const def = getStickerById(item.id);
      topZRef.current += 1;
      const nextZ = topZRef.current;

      if (item.inMirror && def) {
        // Peel gently back out to the surrounding milk rim
        setPlaced((prev) =>
          prev.map((p) =>
            p.id === item.id
              ? { ...p, x: def.homeX, y: def.homeY, tilt: def.tilt, z: nextZ, inMirror: false }
              : p,
          ),
        );
      } else if (!item.inMirror) {
        // Glide softly into an open organic spot inside the Mirror
        const inCount = placed.filter((p) => p.inMirror).length;
        const angle = (inCount * 2.15) % (Math.PI * 2);
        const radius = Math.min(14, 5 + inCount * 2.2);
        const targetX = Math.max(33, Math.min(67, 50 + Math.cos(angle) * radius));
        const targetY = Math.max(31, Math.min(66, 48 + Math.sin(angle) * radius * 0.85));
        const tilt = Number((((inCount % 5) - 2) * 2.6).toFixed(1));
        setPlaced((prev) =>
          prev.map((p) =>
            p.id === item.id
              ? { ...p, x: targetX, y: targetY, tilt, z: nextZ, inMirror: true }
              : p,
          ),
        );
      }
    }
  }

  function remixMirror() {
    const shuffled = [...MIRROR_STICKERS].sort(() => Math.random() - 0.5);
    const chosen = new Set(shuffled.slice(0, 4).map((s) => s.id));
    let slot = 0;
    const spots = [
      { x: 42, y: 38, tilt: -5 },
      { x: 58, y: 42, tilt: 5 },
      { x: 44, y: 57, tilt: -3 },
      { x: 56, y: 60, tilt: 4 },
    ];
    setPlaced((prev) =>
      prev.map((item, idx) => {
        if (item.photoDataUrl) return item;
        const def = getStickerById(item.id);
        if (!def) return item;
        if (chosen.has(item.id)) {
          const sp = spots[slot++ % spots.length];
          return { ...item, x: sp.x, y: sp.y, tilt: sp.tilt, z: 30 + slot, inMirror: true };
        }
        return { ...item, x: def.homeX, y: def.homeY, tilt: def.tilt, z: idx + 1, inMirror: false };
      }),
    );
    flashStatus('⚡ Remixed.');
  }

  function clearMirror() {
    setPlaced((prev) =>
      prev
        .filter((item) => !item.photoDataUrl)
        .map((item, idx) => {
          const def = getStickerById(item.id);
          if (!def) return item;
          return { ...item, x: def.homeX, y: def.homeY, tilt: def.tilt, z: idx + 1, inMirror: false };
        }),
    );
    flashStatus('⚡ Cleared.');
  }

  function handlePhotoUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      topZRef.current += 1;
      const tilt = Number(((Math.random() - 0.5) * 9).toFixed(1));
      setPlaced((prev) => [
        ...prev,
        {
          id: `photo-${Date.now()}`,
          x: 50,
          y: 49,
          tilt,
          z: topZRef.current,
          inMirror: true,
          photoDataUrl: dataUrl,
          photoLabel: file.name.replace(/\.[^.]+$/, '').slice(0, 20),
        },
      ]);
      flashStatus('⚡ Placed.');
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  }

  async function savePng() {
    try {
      const dataUrl = await renderMirrorPng(placed, reflection);
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = 'the-mirror-je-ne-sais-quoi.png';
      link.click();
      flashStatus('⚡ Saved.');
    } catch {
      flashStatus('⚡ Save failed.');
    }
  }

  return (
    <ArcadeLayout
      tag="THE MIRROR"
      title="Je ne sais quoi"
      subtitle='woman. woman. woman. you are born natural beautiful — literally "I don&apos;t know what", that mysterious, unnameable beauty or charm.'
      marquee="JE NE SAIS QUOI · THE MIRROR · SOFT MILK BOARD · TICKETS & STICKERS · BORN NATURAL BEAUTIFUL"
      wide
    >
      <div className="milk-stage-wrap" data-testid="jnsq-tool">
        <div
          ref={boardRef}
          className="milk-board"
          data-testid="milk-board"
          aria-label="Soft milk board with the Mirror and surrounding tickets and stickers"
        >
          <div
            className={`milk-mirror${mirrorHot ? ' milk-mirror--hot' : ''}`}
            data-testid="the-mirror"
            style={{ '--mirror-aura-a': reflection.auraA } as CSSProperties}
          >
            <p className="milk-mirror-title">the Mirror</p>
            <div className="milk-mirror-bottom">
              <p className="milk-mirror-whisper" data-testid="mirror-whisper">
                {reflection.whisper}
              </p>
              {reflection.palette.length > 0 ? (
                <div className="milk-mirror-drops" aria-hidden>
                  {reflection.palette.map((hex) => (
                    <span key={hex} className="milk-mirror-drop" style={{ background: hex }} />
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          {placed.map((item) => {
            const isDragging = draggingId === item.id;

            if (item.photoDataUrl) {
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`mirror-photo-${item.id}`}
                  className={`mirror-sticker${item.inMirror ? ' mirror-sticker--in' : ''}${
                    isDragging ? ' mirror-sticker--dragging' : ''
                  }`}
                  style={
                    {
                      left: `${item.x}%`,
                      top: `${item.y}%`,
                      zIndex: item.z,
                      '--sticker-tilt': `${item.tilt}deg`,
                    } as CSSProperties
                  }
                  onPointerDown={(e) => handlePointerDown(e, item)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={(e) => handlePointerUp(e, item)}
                >
                  <span className="mirror-photo-sticker">
                    <img src={item.photoDataUrl} alt={item.photoLabel || 'Pinned photo'} />
                  </span>
                  <span
                    role="button"
                    tabIndex={0}
                    className="mirror-photo-remove"
                    aria-label="Remove photo"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      setPlaced((prev) => prev.filter((p) => p.id !== item.id));
                    }}
                  >
                    ×
                  </span>
                </button>
              );
            }

            const def = getStickerById(item.id);
            if (!def) return null;

            return (
              <button
                key={item.id}
                type="button"
                data-testid={`mirror-sticker-${def.id}`}
                data-in-mirror={item.inMirror ? 'true' : 'false'}
                title={def.cue}
                className={`mirror-sticker mirror-sticker--${def.shape}${
                  item.inMirror ? ' mirror-sticker--in' : ''
                }${isDragging ? ' mirror-sticker--dragging' : ''}`}
                style={
                  {
                    left: `${item.x}%`,
                    top: `${item.y}%`,
                    zIndex: item.z,
                    '--sticker-tilt': `${item.tilt}deg`,
                    '--s-bg': def.bg,
                    '--s-ink': def.ink,
                    '--s-accent': def.accent,
                  } as CSSProperties
                }
                onPointerDown={(e) => handlePointerDown(e, item)}
                onPointerMove={handlePointerMove}
                onPointerUp={(e) => handlePointerUp(e, item)}
              >
                <span className="mirror-sticker-body">
                  <span className="mirror-sticker-dot" aria-hidden />
                  <span className="mirror-sticker-label">{def.label}</span>
                  {def.serial ? (
                    <span className="mirror-sticker-serial">{def.serial}</span>
                  ) : (
                    <span className="mirror-sticker-sub">{def.sub}</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div className="milk-foot">
          <p className="milk-foot-reading" data-testid="mirror-reading">
            <strong>the Mirror</strong>
            {reflection.names.length > 0
              ? ` · ${reflection.names.join(' · ')}`
              : ' · tap or drag any ticket or sticker inward'}
          </p>
          <div className="milk-foot-actions">
            {status ? (
              <span className="milk-status" role="status">
                {status}
              </span>
            ) : null}
            <button type="button" data-testid="mirror-remix" className="milk-ghost-btn" onClick={remixMirror}>
              remix
            </button>
            <button type="button" data-testid="mirror-clear" className="milk-ghost-btn" onClick={clearMirror}>
              clear
            </button>
            <button
              type="button"
              className="milk-ghost-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              + photo
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              data-testid="mirror-save"
              className="milk-ghost-btn milk-ghost-btn--save"
              onClick={savePng}
            >
              save png
            </button>
          </div>
        </div>
      </div>
    </ArcadeLayout>
  );
}
