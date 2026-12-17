'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import ArcadeLayout from './ArcadeLayout';
import './je-ne-sais-quoi.css';
import {
  BOARDS,
  BOOK_FOLIOS,
  DEFAULT_BOOK_THEME,
  METAL_SHAPES,
  RED_REGISTERS,
  TEMPLATES,
  THEME_PRESETS,
  applyTemplateLayout,
  buildPaletteStrip,
  getBoardById,
  getRedSpec,
  getThemeSuggestions,
  snapToStyleZone,
  type BookColourTheme,
  type ColourTagId,
  type PinnedItem,
  type TemplateId,
} from '../../lib/tools/jeNeSaisQuoi';

const STORAGE_KEY = 'aileena:je-ne-sais-quoi:silver-spoon:v1';

type PersistedBookState = {
  theme: BookColourTheme;
  boards: Record<string, PinnedItem[]>;
  notes: Record<string, string>;
  templates: Record<string, TemplateId>;
};

type DragContext =
  | {
      mode: 'move';
      itemId: string;
      pointerId: number;
      offsetX: number;
      offsetY: number;
    }
  | {
      mode: 'rotate';
      itemId: string;
      pointerId: number;
      centerX: number;
      centerY: number;
      startAngle: number;
      initialRotation: number;
    };

function buildDefaultBoardsMap(): Record<string, PinnedItem[]> {
  const out: Record<string, PinnedItem[]> = {};
  for (const b of BOARDS) {
    out[b.id] = b.items.map((item) => ({ ...item }));
  }
  return out;
}

function buildDefaultNotesMap(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const b of BOARDS) {
    out[b.id] = b.defaultNote;
  }
  return out;
}

function buildDefaultTemplatesMap(): Record<string, TemplateId> {
  const out: Record<string, TemplateId> = {};
  for (const b of BOARDS) {
    out[b.id] = b.defaultTemplate;
  }
  return out;
}

export default function JeNeSaisQuoiTool() {
  // Open directly on Board 01 (index 2 in BOOK_FOLIOS) so the studio pinboard is live in 1 second
  const [folioIndex, setFolioIndex] = useState(2);
  const [turnDir, setTurnDir] = useState<'next' | 'prev' | null>(null);
  const [turnKey, setTurnKey] = useState(0);

  // Continuous Book-Level Colour Tone — persists across EVERY page turn
  const [bookTheme, setBookTheme] = useState<BookColourTheme>(DEFAULT_BOOK_THEME);
  const [boardsState, setBoardsState] = useState<Record<string, PinnedItem[]>>(buildDefaultBoardsMap);
  const [notesState, setNotesState] = useState<Record<string, string>>(buildDefaultNotesMap);
  const [templatesState, setTemplatesState] = useState<Record<string, TemplateId>>(buildDefaultTemplatesMap);

  const [activeColourFilter, setActiveColourFilter] = useState<ColourTagId | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [settlingId, setSettlingId] = useState<string | null>(null);
  const [zoneSnap, setZoneSnap] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragContext | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const topZRef = useRef(40);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedBookState>;
        if (parsed.theme) setBookTheme(parsed.theme);
        if (parsed.boards) setBoardsState((prev) => ({ ...prev, ...parsed.boards }));
        if (parsed.notes) setNotesState((prev) => ({ ...prev, ...parsed.notes }));
        if (parsed.templates) setTemplatesState((prev) => ({ ...prev, ...parsed.templates }));
      }
    } catch {
      // ignore local storage read errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedBookState = {
        theme: bookTheme,
        boards: boardsState,
        notes: notesState,
        templates: templatesState,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [hydrated, bookTheme, boardsState, notesState, templatesState]);

  const currentFolio = BOOK_FOLIOS[folioIndex] ?? BOOK_FOLIOS[0];
  const currentBoard = currentFolio.kind === 'board' ? getBoardById(currentFolio.boardId) : null;
  const currentItems = useMemo(
    () => (currentBoard ? boardsState[currentBoard.id] ?? currentBoard.items : []),
    [currentBoard, boardsState],
  );
  const currentTemplate: TemplateId = currentBoard
    ? templatesState[currentBoard.id] ?? currentBoard.defaultTemplate
    : 'free';

  const palette = useMemo(() => buildPaletteStrip(bookTheme), [bookTheme]);
  const suggestions = useMemo(() => getThemeSuggestions(bookTheme), [bookTheme]);
  const redSpec = useMemo(() => getRedSpec(bookTheme.red), [bookTheme.red]);

  const swatchById = useMemo(() => {
    const map: Record<ColourTagId, string> = {
      black: '#181615',
      metal: '#b8924a',
      red: redSpec.hex,
      ivory: '#efe6d5',
      wood: '#4b3627',
      stone: '#8c8376',
    };
    for (const sw of palette) map[sw.id] = sw.hex;
    return map;
  }, [palette, redSpec.hex]);

  const selectedItem = useMemo(
    () => currentItems.find((i) => i.id === selectedId) ?? null,
    [currentItems, selectedId],
  );

  function goToFolio(nextIndex: number) {
    const clamped = Math.max(0, Math.min(BOOK_FOLIOS.length - 1, nextIndex));
    if (clamped === folioIndex) return;
    setTurnDir(clamped > folioIndex ? 'next' : 'prev');
    setTurnKey((k) => k + 1);
    setFolioIndex(clamped);
    setSelectedId(null);
  }

  function updateCurrentItems(updater: (items: PinnedItem[]) => PinnedItem[]) {
    if (!currentBoard) return;
    setBoardsState((prev) => {
      const existing = prev[currentBoard.id] ?? currentBoard.items;
      return { ...prev, [currentBoard.id]: updater(existing) };
    });
  }

  function bringToFront(itemId: string) {
    topZRef.current += 1;
    const nextZ = topZRef.current;
    setSelectedId(itemId);
    updateCurrentItems((items) => items.map((it) => (it.id === itemId ? { ...it, z: nextZ } : it)));
  }

  function handlePiecePointerDown(event: React.PointerEvent<HTMLDivElement>, item: PinnedItem) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);

    const rect = canvas.getBoundingClientRect();
    const itemPxX = (item.x / 100) * rect.width;
    const itemPxY = (item.y / 100) * rect.height;
    const pointerX = event.clientX - rect.left;
    const pointerY = event.clientY - rect.top;

    bringToFront(item.id);
    setDraggingId(item.id);
    dragRef.current = {
      mode: 'move',
      itemId: item.id,
      pointerId: event.pointerId,
      offsetX: pointerX - itemPxX,
      offsetY: pointerY - itemPxY,
    };
  }

  function handleRotatePointerDown(event: React.PointerEvent<HTMLButtonElement>, item: PinnedItem) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);

    const rect = canvas.getBoundingClientRect();
    const centerX = rect.left + (item.x / 100) * rect.width;
    const centerY = rect.top + (item.y / 100) * rect.height;
    const startAngle = Math.atan2(event.clientY - centerY, event.clientX - centerX);

    setDraggingId(item.id);
    dragRef.current = {
      mode: 'rotate',
      itemId: item.id,
      pointerId: event.pointerId,
      centerX,
      centerY,
      startAngle,
      initialRotation: item.rotation,
    };
  }

  function handlePointerMove(event: React.PointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    const canvas = canvasRef.current;
    if (!drag || !canvas || drag.pointerId !== event.pointerId) return;

    if (drag.mode === 'move') {
      const rect = canvas.getBoundingClientRect();
      const rawX = ((event.clientX - rect.left - drag.offsetX) / rect.width) * 100;
      const rawY = ((event.clientY - rect.top - drag.offsetY) / rect.height) * 100;
      const x = Math.max(10, Math.min(92, rawX));
      const y = Math.max(10, Math.min(90, rawY));
      updateCurrentItems((items) => items.map((it) => (it.id === drag.itemId ? { ...it, x, y } : it)));
    } else {
      const currentAngle = Math.atan2(event.clientY - drag.centerY, event.clientX - drag.centerX);
      const degDelta = ((currentAngle - drag.startAngle) * 180) / Math.PI;
      const nextRot = Number((drag.initialRotation + degDelta).toFixed(1));
      updateCurrentItems((items) =>
        items.map((it) => (it.id === drag.itemId ? { ...it, rotation: nextRot } : it)),
      );
    }
  }

  function handlePointerUp(event: React.PointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    const finishedId = drag.itemId;
    const wasMove = drag.mode === 'move';
    dragRef.current = null;
    setDraggingId(null);

    if (wasMove && zoneSnap) {
      updateCurrentItems((items) =>
        items.map((it) => {
          if (it.id !== finishedId) return it;
          const snapped = snapToStyleZone(it.x, it.y);
          return { ...it, x: snapped.x, y: snapped.y, styleFamily: snapped.zone };
        }),
      );
    }

    // Trigger paper-weight settle overshoot animation
    setSettlingId(finishedId);
    window.setTimeout(() => {
      setSettlingId((prev) => (prev === finishedId ? null : prev));
    }, 380);
  }

  function handleScaleItem(itemId: string, delta: number) {
    updateCurrentItems((items) =>
      items.map((it) =>
        it.id === itemId
          ? { ...it, scale: Number(Math.max(0.65, Math.min(1.65, it.scale + delta)).toFixed(2)) }
          : it,
      ),
    );
  }

  function handleSelectTemplate(tpl: TemplateId) {
    if (!currentBoard) return;
    setTemplatesState((prev) => ({ ...prev, [currentBoard.id]: tpl }));
    updateCurrentItems((items) => applyTemplateLayout(items, tpl));
  }

  function handlePhotoUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !currentBoard) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      topZRef.current += 1;
      const newItem: PinnedItem = {
        id: `upload-${Date.now()}`,
        title: file.name.replace(/\.[^.]+$/, '').slice(0, 26) || 'Studio Upload',
        frenchLabel: 'Échantillon personnel',
        source: 'Pinned from studio upload',
        imageUrl: dataUrl,
        kind: 'photo',
        fastener: 'pin',
        styleFamily: currentBoard.styleFamily,
        colourTag: activeColourFilter ?? 'red',
        x: 52,
        y: 48,
        widthPct: 24,
        scale: 1,
        rotation: Number(((Math.random() - 0.5) * 6).toFixed(1)),
        z: topZRef.current,
        isUserUpload: true,
      };
      updateCurrentItems((items) => {
        const next = [...items, newItem];
        return currentTemplate === 'free' ? next : applyTemplateLayout(next, currentTemplate);
      });
      setSelectedId(newItem.id);
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  }

  function handleRetagSelected(tag: ColourTagId) {
    if (!selectedId) return;
    updateCurrentItems((items) =>
      items.map((it) => (it.id === selectedId ? { ...it, colourTag: tag } : it)),
    );
  }

  function handleResetBoard() {
    if (!currentBoard) return;
    setBoardsState((prev) => ({
      ...prev,
      [currentBoard.id]: currentBoard.items.map((item) => ({ ...item })),
    }));
    setTemplatesState((prev) => ({ ...prev, [currentBoard.id]: currentBoard.defaultTemplate }));
    setSelectedId(null);
  }

  const rootStyle = {
    '--accent-red': redSpec.hex,
    '--accent-red-deep': redSpec.deepHex,
    '--board-light': suggestions.lightingCss,
  } as CSSProperties;

  const activeStoryTitle = `${bookTheme.metal === 'gold' ? 'Gold' : 'Silver'} Metallic (${bookTheme.metalShape}) + ${redSpec.label}`;

  return (
    <ArcadeLayout
      tag="THE SILVER SPOON · STUDIO PINBOARD"
      title="Je ne sais quoi"
      subtitle="A magnetic studio mood-board book in the spirit of Il Cucchiaio d'Argento — photorealistic textiles, winter architecture, antique jewellery, and one continuous colour story across every page."
      marquee="JE NE SAIS QUOI · THE SILVER SPOON · PHOTOREALISTIC MAGNETIC PINBOARD · CONTINUOUS COLOUR STORY"
      wide
    >
      <div
        className="spoon-root"
        data-testid="jnsq-tool"
        data-metal={bookTheme.metal}
        data-red={bookTheme.red}
        style={rootStyle}
      >
        {/* Book Navigation Ribbon + Persistent Colour Story Badge */}
        <div className="spoon-ribbon">
          <div className="spoon-ribbon-left">
            <button
              type="button"
              data-testid="nav-index"
              className={`spoon-tab${folioIndex === 0 ? ' spoon-tab--active' : ''}`}
              onClick={() => goToFolio(0)}
            >
              Index
            </button>
            <button
              type="button"
              data-testid="nav-ch1"
              className={`spoon-tab${folioIndex === 1 ? ' spoon-tab--active' : ''}`}
              onClick={() => goToFolio(1)}
            >
              Capitolo I · Gothic
            </button>
            <button
              type="button"
              data-testid="nav-board-1"
              className={`spoon-tab${folioIndex === 2 ? ' spoon-tab--active' : ''}`}
              onClick={() => goToFolio(2)}
            >
              p. 04 Winter Plaster
            </button>
            <button
              type="button"
              data-testid="nav-board-2"
              className={`spoon-tab${folioIndex === 3 ? ' spoon-tab--active' : ''}`}
              onClick={() => goToFolio(3)}
            >
              p. 08 Jewels
            </button>
            <button
              type="button"
              data-testid="nav-ch2"
              className={`spoon-tab${folioIndex === 4 ? ' spoon-tab--active' : ''}`}
              onClick={() => goToFolio(4)}
            >
              Capitolo II · Low-Key
            </button>
            <button
              type="button"
              data-testid="nav-board-3"
              className={`spoon-tab${folioIndex === 5 ? ' spoon-tab--active' : ''}`}
              onClick={() => goToFolio(5)}
            >
              p. 14 Tailoring
            </button>
            <button
              type="button"
              data-testid="nav-board-4"
              className={`spoon-tab${folioIndex === 6 ? ' spoon-tab--active' : ''}`}
              onClick={() => goToFolio(6)}
            >
              p. 18 Atelier
            </button>
          </div>

          <div className="spoon-story-pill" data-testid="active-colour-story">
            <span className="spoon-story-dots" aria-hidden>
              <span className="spoon-story-dot" style={{ background: '#181615' }} />
              <span className="spoon-story-dot" style={{ background: swatchById.metal }} />
              <span className="spoon-story-dot" style={{ background: redSpec.hex }} />
            </span>
            <span>{activeStoryTitle}</span>
          </div>
        </div>

        {/* One-Tap Theme Presets + Weighted Page-Turn Controls */}
        <div className="spoon-preset-bar">
          <div className="spoon-presets" role="group" aria-label="Book colour presets">
            {THEME_PRESETS.map((preset) => {
              const isActive =
                bookTheme.metal === preset.theme.metal &&
                bookTheme.red === preset.theme.red &&
                bookTheme.metalShape === preset.theme.metalShape;
              const pRed = getRedSpec(preset.theme.red).hex;
              const pMetal = preset.theme.metal === 'gold' ? '#b8924a' : '#b7c0ca';
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`preset-${preset.id}`}
                  className={`spoon-preset-btn${isActive ? ' spoon-preset-btn--active' : ''}`}
                  onClick={() => setBookTheme(preset.theme)}
                  title={preset.moodLine}
                >
                  <span className="spoon-story-dots" aria-hidden>
                    <span className="spoon-story-dot" style={{ background: pMetal }} />
                    <span className="spoon-story-dot" style={{ background: pRed }} />
                  </span>
                  <span>{preset.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="spoon-nav-arrows">
            <button
              type="button"
              data-testid="page-prev"
              className="spoon-turn-btn"
              disabled={folioIndex <= 0}
              onClick={() => goToFolio(folioIndex - 1)}
            >
              ← Prev Page
            </button>
            <span className="spoon-folio-readout" data-testid="folio-readout">
              {currentFolio.folio}
            </span>
            <button
              type="button"
              data-testid="page-next"
              className="spoon-turn-btn"
              disabled={folioIndex >= BOOK_FOLIOS.length - 1}
              onClick={() => goToFolio(folioIndex + 1)}
            >
              Next Page →
            </button>
          </div>
        </div>

        {/* The Open Silver Spoon Book Spread */}
        <div className="spoon-book-stage">
          <div
            key={`${currentFolio.id}-${turnKey}`}
            className={`spoon-book${
              currentFolio.kind !== 'board' ? ' spoon-book--balanced' : ''
            }${
              turnDir === 'next'
                ? ' spoon-book--turn-next'
                : turnDir === 'prev'
                  ? ' spoon-book--turn-prev'
                  : ''
            }`}
            data-testid="book-spread"
          >
            {/* INDEX SPREAD */}
            {currentFolio.kind === 'index' ? (
              <>
                <div className="spoon-index-left">
                  <div>
                    <div className="spoon-running-head">
                      <span>Il Libro del Gusto · Indice</span>
                      <span className="spoon-folio-num">i</span>
                    </div>
                    <h2 className="spoon-book-display">
                      Je ne sais quoi
                      <br />
                      <em>The Silver Spoon</em>
                    </h2>
                    <p className="spoon-book-lede">
                      A studio pinboard bound like an Italian kitchen bible. Left pages hold real
                      photographed swatches, architecture, and jewellery pinned onto warm daylight
                      board; right pages record the colour strip, metal finish, ingredients, and
                      handwritten notes.
                    </p>
                  </div>

                  <div className="spoon-colour-box">
                    <p className="spoon-section-label">Continuous Book Colour Story</p>
                    <div className="spoon-swatch-row">
                      {palette.map((sw) => (
                        <div key={sw.id} className="spoon-swatch-btn">
                          <span className="spoon-swatch-tile" style={{ background: sw.hex }} />
                          <span className="spoon-swatch-name">{sw.name}</span>
                        </div>
                      ))}
                    </div>
                    <div className="spoon-pairing">
                      <div>
                        <strong>Jewellery:</strong> {suggestions.jewellery}
                      </div>
                      <div>
                        <strong>Lipstick:</strong> {suggestions.lipstick}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="spoon-index-right">
                  <div>
                    <div className="spoon-running-head">
                      <span>Tavole · All Mood Boards</span>
                      <span className="spoon-folio-num">ii</span>
                    </div>
                    <div className="spoon-index-grid" style={{ marginTop: 18 }}>
                      {BOARDS.map((b) => {
                        const targetIdx = BOOK_FOLIOS.findIndex(
                          (f) => f.kind === 'board' && f.boardId === b.id,
                        );
                        return (
                          <button
                            key={b.id}
                            type="button"
                            data-testid={`index-card-${b.id}`}
                            className="spoon-index-card"
                            onClick={() => goToFolio(targetIdx)}
                          >
                            <img src={b.coverImage} alt={b.title} className="spoon-index-thumb" />
                            <div className="spoon-index-meta">
                              <span>Ch. {b.chapter === 1 ? 'I' : 'II'}</span>
                              <span>{b.folioLeft}</span>
                            </div>
                            <span className="spoon-index-title">{b.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            ) : null}

            {/* CHAPTER DIVIDER SPREAD */}
            {currentFolio.kind === 'chapter' ? (
              <>
                <div className="spoon-chapter-left">
                  <div>
                    <span className="spoon-chapter-roman">{currentFolio.roman}</span>
                    <h2 className="spoon-chapter-title">{currentFolio.title}</h2>
                    <p className="spoon-chapter-sub">{currentFolio.subtitle}</p>
                    <p className="spoon-chapter-desc">{currentFolio.description}</p>
                  </div>

                  <div className="spoon-running-head" style={{ borderColor: 'rgba(246,241,232,0.16)', color: 'rgba(246,241,232,0.58)' }}>
                    <span>Continuous tone: {activeStoryTitle}</span>
                    <span className="spoon-folio-num" style={{ color: 'rgba(246,241,232,0.58)' }}>
                      {currentFolio.folio}
                    </span>
                  </div>
                </div>

                <div className="spoon-chapter-right">
                  <div className="spoon-running-head">
                    <span>Plate Study · {currentFolio.title}</span>
                    <span className="spoon-folio-num">{currentFolio.folio}</span>
                  </div>
                  <div className="spoon-chapter-plates">
                    <div className="spoon-chapter-plate">
                      <img src={currentFolio.heroImage} alt={currentFolio.title} />
                    </div>
                    <div className="spoon-chapter-plate spoon-chapter-plate--small">
                      <img src={currentFolio.accentImage} alt={`${currentFolio.title} accent`} />
                    </div>
                  </div>
                  <div className="spoon-pairing">
                    <div>
                      <strong>Active Metal &amp; Red:</strong> {activeStoryTitle}
                    </div>
                    <div>
                      <strong>Textile Direction:</strong> {suggestions.textile}
                    </div>
                  </div>
                </div>
              </>
            ) : null}

            {/* TWO-PAGE BOARD SPREAD (Left: Photorealistic White Magnetic Pinboard · Right: Silver Spoon Notes) */}
            {currentFolio.kind === 'board' && currentBoard ? (
              <>
                {/* LEFT PAGE: WHITE MAGNETIC PINBOARD */}
                <div className="spoon-left-page">
                  <div className="spoon-board-toolbar">
                    <div className="spoon-templates" role="group" aria-label="Board template layouts">
                      {TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          data-testid={`template-${tpl.id}`}
                          className={`spoon-tpl-btn${
                            currentTemplate === tpl.id ? ' spoon-tpl-btn--active' : ''
                          }`}
                          onClick={() => handleSelectTemplate(tpl.id)}
                          title={tpl.desc}
                        >
                          {tpl.label}
                        </button>
                      ))}
                    </div>

                    <div className="spoon-board-tools-right">
                      <button
                        type="button"
                        data-testid="toggle-zones"
                        className={`spoon-mini-btn${zoneSnap ? ' spoon-mini-btn--active' : ''}`}
                        onClick={() => setZoneSnap((v) => !v)}
                        title="Toggle soft style-zone snap guides"
                      >
                        Zones {zoneSnap ? 'On' : 'Off'}
                      </button>
                      <button
                        type="button"
                        data-testid="upload-photo-btn"
                        className="spoon-mini-btn"
                        onClick={() => uploadInputRef.current?.click()}
                      >
                        + Pin Photo
                      </button>
                      <input
                        ref={uploadInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        style={{ display: 'none' }}
                      />
                      <button
                        type="button"
                        className="spoon-mini-btn"
                        onClick={handleResetBoard}
                        title="Reset board item layout"
                      >
                        Reset
                      </button>
                    </div>
                  </div>

                  <div
                    ref={canvasRef}
                    className="pinboard-canvas"
                    data-testid="pinboard-canvas"
                    onClick={() => setSelectedId(null)}
                  >
                    {zoneSnap ? (
                      <div className="pinboard-zones" aria-hidden>
                        <div className="pinboard-zone">
                          <span>I · Autumn–Winter Gothic (McQueen-era)</span>
                        </div>
                        <div className="pinboard-zone">
                          <span>II · Mainstream Low-Key Chic</span>
                        </div>
                      </div>
                    ) : null}

                    {/* Edge-Pinned Colour Strip (held by two metal magnets) */}
                    <div
                      className="colour-strip-pinned"
                      data-testid="edge-colour-strip"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="colour-strip-magnet" aria-hidden />
                      {palette.map((sw) => {
                        const isFiltered = activeColourFilter === sw.id;
                        return (
                          <button
                            key={sw.id}
                            type="button"
                            data-testid={`strip-colour-${sw.id}`}
                            className={`colour-strip-chip${
                              isFiltered ? ' colour-strip-chip--active' : ''
                            }`}
                            style={{ background: sw.hex }}
                            title={`${sw.name} — tap to highlight matching pieces`}
                            aria-label={`Highlight ${sw.name}`}
                            aria-pressed={isFiltered}
                            onClick={() =>
                              setActiveColourFilter((prev) => (prev === sw.id ? null : sw.id))
                            }
                          />
                        );
                      })}
                      <span className="colour-strip-magnet" aria-hidden />
                    </div>

                    {/* Photorealistic Pinned Items */}
                    {currentItems.map((item) => {
                      const isSelected = selectedId === item.id;
                      const isDragging = draggingId === item.id;
                      const isSettling = settlingId === item.id;
                      const isHighlighted =
                        activeColourFilter !== null && item.colourTag === activeColourFilter;
                      const isDimmed =
                        activeColourFilter !== null && item.colourTag !== activeColourFilter;

                      return (
                        <div
                          key={item.id}
                          data-testid={`pinned-item-${item.id}`}
                          data-colour-tag={item.colourTag}
                          data-highlighted={isHighlighted ? 'true' : 'false'}
                          className={`pinned-piece${isSelected ? ' pinned-piece--selected' : ''}${
                            isDragging ? ' pinned-piece--dragging' : ''
                          }${isSettling ? ' pinned-piece--settling' : ''}${
                            isHighlighted ? ' pinned-piece--highlighted' : ''
                          }${isDimmed ? ' pinned-piece--dimmed' : ''}`}
                          style={
                            {
                              left: `${item.x}%`,
                              top: `${item.y}%`,
                              width: `${item.widthPct}%`,
                              zIndex: item.z,
                              '--item-rot': `${item.rotation}deg`,
                              '--item-scale': item.scale,
                            } as CSSProperties
                          }
                          onPointerDown={(e) => handlePiecePointerDown(e, item)}
                          onPointerMove={handlePointerMove}
                          onPointerUp={handlePointerUp}
                          onClick={(e) => e.stopPropagation()}
                          onWheel={(e) => {
                            if (!isSelected) return;
                            e.preventDefault();
                            handleScaleItem(item.id, e.deltaY < 0 ? 0.08 : -0.08);
                          }}
                        >
                          <span
                            className={`piece-fastener fastener--${item.fastener}`}
                            aria-hidden
                          />

                          <div
                            className={`piece-frame${
                              item.kind === 'swatch'
                                ? ' piece-frame--swatch'
                                : item.kind === 'scrap'
                                  ? ' piece-frame--scrap'
                                  : ''
                            }`}
                          >
                            <img src={item.imageUrl} alt={item.title} className="piece-img" />
                            {item.kind !== 'swatch' ? (
                              <div className="piece-caption">
                                <span>{item.frenchLabel}</span>
                                <span
                                  className="piece-colour-pip"
                                  style={{ background: swatchById[item.colourTag] }}
                                />
                              </div>
                            ) : null}
                          </div>

                          {isSelected ? (
                            <>
                              <div
                                className="piece-scale-bar"
                                onPointerDown={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  className="piece-scale-btn"
                                  aria-label="Scale down"
                                  onClick={() => handleScaleItem(item.id, -0.1)}
                                >
                                  −
                                </button>
                                <button
                                  type="button"
                                  className="piece-scale-btn"
                                  aria-label="Scale up"
                                  onClick={() => handleScaleItem(item.id, 0.1)}
                                >
                                  +
                                </button>
                              </div>
                              <button
                                type="button"
                                data-testid={`rotate-handle-${item.id}`}
                                className="piece-rotate-handle"
                                aria-label={`Rotate ${item.title}`}
                                title="Drag to rotate"
                                onPointerDown={(e) => handleRotatePointerDown(e, item)}
                                onPointerMove={handlePointerMove}
                                onPointerUp={handlePointerUp}
                              >
                                ↻
                              </button>
                            </>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>

                  <div
                    className="spoon-running-head"
                    style={{ borderBottom: 'none', paddingBottom: 0, paddingTop: 10 }}
                  >
                    <span>
                      Drag to move · Scroll or +/− to scale · Drag ↻ to rotate · Tap left strip to
                      filter colour
                    </span>
                    <span className="spoon-folio-num">{currentBoard.folioLeft}</span>
                  </div>
                </div>

                {/* RIGHT PAGE: THE SILVER SPOON NOTES PAGE */}
                <div className="spoon-right-page" data-testid="notes-page">
                  <div>
                    <div className="spoon-running-head">
                      <span>{currentBoard.chapterTitle}</span>
                      <span className="spoon-folio-num">{currentBoard.folioRight}</span>
                    </div>

                    <h2 className="spoon-page-title">{currentBoard.title}</h2>
                    <p className="spoon-page-subtitle">{currentBoard.italianSubtitle}</p>

                    {/* Colour Strip & Metal / Red Register Controls */}
                    <div className="spoon-colour-box">
                      <p className="spoon-section-label">
                        Palette Strip · Tap a Colour to Highlight Board
                        {activeColourFilter ? ' (Filtered)' : ''}
                      </p>
                      <div className="spoon-swatch-row">
                        {palette.map((sw) => {
                          const isFiltered = activeColourFilter === sw.id;
                          return (
                            <button
                              key={sw.id}
                              type="button"
                              data-testid={`notes-colour-${sw.id}`}
                              className={`spoon-swatch-btn${
                                isFiltered ? ' spoon-swatch-btn--active' : ''
                              }`}
                              onClick={() =>
                                setActiveColourFilter((prev) => (prev === sw.id ? null : sw.id))
                              }
                            >
                              <span className="spoon-swatch-tile" style={{ background: sw.hex }} />
                              <span className="spoon-swatch-name">{sw.name}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="spoon-control-row" aria-label="Metallic finish">
                        <button
                          type="button"
                          data-testid="metal-gold"
                          className={`spoon-chip${
                            bookTheme.metal === 'gold' ? ' spoon-chip--active' : ''
                          }`}
                          onClick={() => setBookTheme((t) => ({ ...t, metal: 'gold' }))}
                        >
                          Gold Metallic
                        </button>
                        <button
                          type="button"
                          data-testid="metal-silver"
                          className={`spoon-chip${
                            bookTheme.metal === 'silver' ? ' spoon-chip--active' : ''
                          }`}
                          onClick={() => setBookTheme((t) => ({ ...t, metal: 'silver' }))}
                        >
                          Silver Metallic
                        </button>
                        {METAL_SHAPES.map((sh) => (
                          <button
                            key={sh.id}
                            type="button"
                            className={`spoon-chip${
                              bookTheme.metalShape === sh.id ? ' spoon-chip--active' : ''
                            }`}
                            onClick={() => setBookTheme((t) => ({ ...t, metalShape: sh.id }))}
                            title={sh.cue}
                          >
                            {sh.label}
                          </button>
                        ))}
                      </div>

                      <div className="spoon-control-row" aria-label="Red register">
                        {RED_REGISTERS.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            data-testid={`red-${r.id}`}
                            className={`spoon-chip spoon-chip--red${
                              bookTheme.red === r.id ? ' spoon-chip--active' : ''
                            }`}
                            onClick={() => setBookTheme((t) => ({ ...t, red: r.id }))}
                            title={r.desc}
                          >
                            {r.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Selected Piece Colour Retagging */}
                    {selectedItem ? (
                      <div className="spoon-retag-bar" style={{ marginTop: 10 }}>
                        <span>Tag “{selectedItem.title}”:</span>
                        <span className="spoon-retag-dots">
                          {palette.map((sw) => (
                            <button
                              key={sw.id}
                              type="button"
                              className={`spoon-retag-dot${
                                selectedItem.colourTag === sw.id ? ' spoon-retag-dot--active' : ''
                              }`}
                              style={{ background: sw.hex }}
                              title={`Tag as ${sw.name}`}
                              onClick={() => handleRetagSelected(sw.id)}
                            />
                          ))}
                        </span>
                      </div>
                    ) : null}

                    {/* Recipe Ingredients List (Pinned Items with Sources) */}
                    <div style={{ marginTop: 14 }}>
                      <p className="spoon-section-label">
                        Ingredients · {currentItems.length} Pinned Pieces
                      </p>
                      <ul className="spoon-ingredients">
                        {currentItems.map((item) => (
                          <li
                            key={item.id}
                            className={`spoon-ingredient${
                              selectedId === item.id ? ' spoon-ingredient--selected' : ''
                            }`}
                            onClick={() => bringToFront(item.id)}
                          >
                            <span className="spoon-ingredient-main">
                              <span
                                className="piece-colour-pip"
                                style={{ background: swatchById[item.colourTag] }}
                              />
                              <span className="spoon-ingredient-title">{item.title}</span>
                            </span>
                            <span className="spoon-ingredient-source">{item.source}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Suggested Pairing + Handwritten-style Annotations */}
                  <div>
                    <div className="spoon-pairing">
                      <div>
                        <strong>Jewellery:</strong> {suggestions.jewellery}
                      </div>
                      <div>
                        <strong>Lipstick:</strong> {suggestions.lipstick}
                      </div>
                      <div>
                        <strong>Textiles:</strong> {suggestions.textile}
                      </div>
                    </div>

                    <textarea
                      aria-label="Handwritten board annotations"
                      className="spoon-handwriting"
                      value={notesState[currentBoard.id] ?? currentBoard.defaultNote}
                      onChange={(e) =>
                        setNotesState((prev) => ({
                          ...prev,
                          [currentBoard.id]: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </ArcadeLayout>
  );
}
