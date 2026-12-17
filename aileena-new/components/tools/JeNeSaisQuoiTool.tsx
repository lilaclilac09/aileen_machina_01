'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BOOK_FOLIOS,
  DEFAULT_BOOK_THEME,
  INITIAL_BOARDS,
  LOOKBOOK_PLATES,
  METAL_INFO,
  METAL_SHAPES,
  RED_REGISTERS,
  STYLE_FAMILY_META,
  TEMPLATES,
  THEME_PRESETS,
  applyTemplateLayout,
  buildPaletteStrip,
  getThemeSuggestions,
  snapToStyleZone,
  type BoardDefinition,
  type BookColourTheme,
  type ColourTagId,
  type FastenerKind,
  type MetalShape,
  type MetalVariant,
  type PinnedItem,
  type RedRegister,
  type TemplateId,
} from '../../lib/tools/jeNeSaisQuoi';
import './je-ne-sais-quoi.css';

const STORAGE_KEY = 'aileena:je-ne-sais-quoi:silver-spoon:v2';

type PersistedBookState = {
  theme: BookColourTheme;
  boards: Record<string, PinnedItem[]>;
  notes: Record<string, string>;
  templates: Record<string, TemplateId>;
};

type DragContext = {
  mode: 'move' | 'rotate';
  itemId: string;
  startClientX: number;
  startClientY: number;
  origX: number;
  origY: number;
  origRot: number;
  centerX: number;
  centerY: number;
  startAngle: number;
};

type CornerFlipState = {
  dir: 'next' | 'prev';
  startX: number;
  progress: number; // 0..1
};

function buildDefaultBoardsMap(): Record<string, PinnedItem[]> {
  const map: Record<string, PinnedItem[]> = {};
  for (const b of INITIAL_BOARDS) {
    map[b.id] = b.items.map((i) => ({ ...i }));
  }
  return map;
}

function buildDefaultNotesMap(): Record<string, string> {
  const map: Record<string, string> = {};
  for (const b of INITIAL_BOARDS) {
    map[b.id] = b.defaultNote;
  }
  return map;
}

function buildDefaultTemplatesMap(): Record<string, TemplateId> {
  const map: Record<string, TemplateId> = {};
  for (const b of INITIAL_BOARDS) {
    map[b.id] = b.defaultTemplate;
  }
  return map;
}

export default function JeNeSaisQuoiTool() {
  const [viewMode, setViewMode] = useState<'book' | 'lookbook'>('book');
  const [folioIndex, setFolioIndex] = useState(2); // Opens directly on Board 01 (Winter Gothic)
  const [lookIndex, setLookIndex] = useState(3); // Opens Lookbook on Chapter III (East London Alloy) or user can swipe all 6
  const [turnDir, setTurnDir] = useState<'next' | 'prev' | null>(null);
  const [turnKey, setTurnKey] = useState(0);

  // Real corner-drag page flip state (iOS & desktop pointer)
  const [cornerFlip, setCornerFlip] = useState<CornerFlipState | null>(null);
  const lookSwipeStartX = useRef<number | null>(null);

  // Persistent book-level colour tone (never resets on page turn or mode switch)
  const [bookTheme, setBookTheme] = useState<BookColourTheme>(DEFAULT_BOOK_THEME);
  const [boardsState, setBoardsState] =
    useState<Record<string, PinnedItem[]>>(buildDefaultBoardsMap);
  const [notesState, setNotesState] =
    useState<Record<string, string>>(buildDefaultNotesMap);
  const [templatesState, setTemplatesState] =
    useState<Record<string, TemplateId>>(buildDefaultTemplatesMap);

  // Board interaction state
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeColourFilter, setActiveColourFilter] = useState<ColourTagId | null>(null);
  const [showZones, setShowZones] = useState(false);
  const [settlingId, setSettlingId] = useState<string | null>(null);
  const [showThemeDrawer, setShowThemeDrawer] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const bookRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragContext | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  // Hydrate persisted state from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedBookState>;
        if (parsed.theme?.metal && parsed.theme?.metalShape && parsed.theme?.red) {
          setBookTheme(parsed.theme);
        }
        if (parsed.boards) {
          setBoardsState((prev) => ({ ...prev, ...parsed.boards }));
        }
        if (parsed.notes) {
          setNotesState((prev) => ({ ...prev, ...parsed.notes }));
        }
        if (parsed.templates) {
          setTemplatesState((prev) => ({ ...prev, ...parsed.templates }));
        }
      }
    } catch {
      /* ignore corrupt storage */
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist book theme, board items, notes & templates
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
      /* ignore quota errors */
    }
  }, [hydrated, bookTheme, boardsState, notesState, templatesState]);

  const currentFolio = BOOK_FOLIOS[folioIndex] ?? BOOK_FOLIOS[0];
  const currentBoardDef: BoardDefinition | null = useMemo(() => {
    if (currentFolio.kind !== 'board') return null;
    return INITIAL_BOARDS.find((b) => b.id === currentFolio.boardId) ?? null;
  }, [currentFolio]);

  const currentItems: PinnedItem[] = useMemo(() => {
    if (!currentBoardDef) return [];
    return boardsState[currentBoardDef.id] ?? currentBoardDef.items;
  }, [boardsState, currentBoardDef]);

  const currentTemplate: TemplateId = currentBoardDef
    ? templatesState[currentBoardDef.id] ?? currentBoardDef.defaultTemplate
    : 'free';

  const currentNote: string = currentBoardDef
    ? notesState[currentBoardDef.id] ?? currentBoardDef.defaultNote
    : '';

  const paletteStrip = useMemo(() => buildPaletteStrip(bookTheme), [bookTheme]);
  const suggestions = useMemo(() => getThemeSuggestions(bookTheme), [bookTheme]);
  const metalInfo = METAL_INFO[bookTheme.metal];
  const redInfo = RED_REGISTERS[bookTheme.red];
  const shapeInfo =
    METAL_SHAPES.find((s) => s.id === bookTheme.metalShape) ?? METAL_SHAPES[0];

  const selectedItem = useMemo(
    () => currentItems.find((i) => i.id === selectedId) ?? null,
    [currentItems, selectedId],
  );

  // Page turn — preserves bookTheme continuously
  const goToFolio = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(BOOK_FOLIOS.length - 1, nextIndex));
      if (clamped === folioIndex) return;
      setTurnDir(clamped > folioIndex ? 'next' : 'prev');
      setTurnKey((k) => k + 1);
      setFolioIndex(clamped);
      setSelectedId(null);
      setActiveColourFilter(null);
    },
    [folioIndex],
  );

  const goToLook = useCallback(
    (nextLook: number) => {
      const clamped = Math.max(0, Math.min(LOOKBOOK_PLATES.length - 1, nextLook));
      if (clamped === lookIndex) return;
      setTurnDir(clamped > lookIndex ? 'next' : 'prev');
      setTurnKey((k) => k + 1);
      setLookIndex(clamped);
    },
    [lookIndex],
  );

  // Keyboard arrow navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT') return;
      if (e.key === 'ArrowRight') {
        if (viewMode === 'book') goToFolio(folioIndex + 1);
        else goToLook(lookIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        if (viewMode === 'book') goToFolio(folioIndex - 1);
        else goToLook(lookIndex - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewMode, folioIndex, lookIndex, goToFolio, goToLook]);

  // Real corner-drag page flip (touch + mouse)
  const startCornerFlip = (dir: 'next' | 'prev', e: React.PointerEvent) => {
    if (dir === 'next' && folioIndex >= BOOK_FOLIOS.length - 1) return;
    if (dir === 'prev' && folioIndex <= 0) return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setCornerFlip({ dir, startX: e.clientX, progress: 0.06 });
  };

  const moveCornerFlip = (e: React.PointerEvent) => {
    if (!cornerFlip || !bookRef.current) return;
    const width = Math.max(280, bookRef.current.getBoundingClientRect().width * 0.45);
    const delta =
      cornerFlip.dir === 'next'
        ? cornerFlip.startX - e.clientX
        : e.clientX - cornerFlip.startX;
    const progress = Math.max(0.02, Math.min(1, delta / width));
    setCornerFlip({ ...cornerFlip, progress });
  };

  const endCornerFlip = () => {
    if (!cornerFlip) return;
    const { dir, progress } = cornerFlip;
    setCornerFlip(null);
    // Tap (tiny drag < 0.09) OR dragged past 0.22 completes the page turn
    if (progress < 0.09 || progress >= 0.22) {
      goToFolio(dir === 'next' ? folioIndex + 1 : folioIndex - 1);
    }
  };

  const updateCurrentItems = useCallback(
    (updater: (items: PinnedItem[]) => PinnedItem[]) => {
      if (!currentBoardDef) return;
      const bid = currentBoardDef.id;
      setBoardsState((prev) => ({
        ...prev,
        [bid]: updater(prev[bid] ?? currentBoardDef.items),
      }));
    },
    [currentBoardDef],
  );

  const bringToFront = useCallback(
    (id: string) => {
      setSelectedId(id);
      updateCurrentItems((items) => {
        const maxZ = items.reduce((m, it) => Math.max(m, it.z), 1);
        return items.map((it) => (it.id === id ? { ...it, z: maxZ + 1 } : it));
      });
    },
    [updateCurrentItems],
  );

  // Pointer drag (move & rotate)
  const onItemPointerDown = (e: React.PointerEvent, item: PinnedItem) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    e.stopPropagation();
    bringToFront(item.id);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      mode: 'move',
      itemId: item.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: item.x,
      origY: item.y,
      origRot: item.rotation,
      centerX: 0,
      centerY: 0,
      startAngle: 0,
    };
  };

  const onRotatePointerDown = (e: React.PointerEvent, item: PinnedItem) => {
    e.preventDefault();
    e.stopPropagation();
    bringToFront(item.id);
    const pieceEl = (e.currentTarget as HTMLElement).closest('.pinned-piece');
    if (!pieceEl) return;
    const rect = pieceEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startAngle = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      mode: 'rotate',
      itemId: item.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: item.x,
      origY: item.y,
      origRot: item.rotation,
      centerX: cx,
      centerY: cy,
      startAngle,
    };
  };

  const onBoardPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    if (d.mode === 'move') {
      const dxPct = ((e.clientX - d.startClientX) / rect.width) * 100;
      const dyPct = ((e.clientY - d.startClientY) / rect.height) * 100;
      const nextX = Math.max(8, Math.min(82, d.origX + dxPct));
      const nextY = Math.max(2, Math.min(82, d.origY + dyPct));
      updateCurrentItems((items) =>
        items.map((it) => (it.id === d.itemId ? { ...it, x: nextX, y: nextY } : it)),
      );
    } else if (d.mode === 'rotate') {
      const angle = (Math.atan2(e.clientY - d.centerY, e.clientX - d.centerX) * 180) / Math.PI;
      const nextRot = Math.max(-24, Math.min(24, d.origRot + (angle - d.startAngle)));
      updateCurrentItems((items) =>
        items.map((it) => (it.id === d.itemId ? { ...it, rotation: nextRot } : it)),
      );
    }
  };

  const onBoardPointerUp = () => {
    const d = dragRef.current;
    if (!d) return;
    dragRef.current = null;

    if (d.mode === 'move' && showZones) {
      updateCurrentItems((items) =>
        items.map((it) => {
          if (it.id !== d.itemId) return it;
          const snapped = snapToStyleZone(it.x, it.y);
          return { ...it, x: snapped.x, y: snapped.y, styleFamily: snapped.zone };
        }),
      );
    }

    setSettlingId(d.itemId);
    window.setTimeout(() => {
      setSettlingId((curr) => (curr === d.itemId ? null : curr));
    }, 340);
  };

  const scaleItem = (id: string, delta: number) => {
    updateCurrentItems((items) =>
      items.map((it) =>
        it.id === id
          ? { ...it, scale: Math.max(0.68, Math.min(1.55, +(it.scale + delta).toFixed(2))) }
          : it,
      ),
    );
  };

  const onItemWheel = (e: React.WheelEvent, item: PinnedItem) => {
    if (selectedId !== item.id) return;
    e.preventDefault();
    scaleItem(item.id, e.deltaY < 0 ? 0.06 : -0.06);
  };

  const retagItemColour = (id: string, colour: ColourTagId) => {
    updateCurrentItems((items) =>
      items.map((it) => (it.id === id ? { ...it, colourTag: colour } : it)),
    );
  };

  const applyTemplate = (template: TemplateId) => {
    if (!currentBoardDef) return;
    setTemplatesState((prev) => ({ ...prev, [currentBoardDef.id]: template }));
    if (template === 'free') {
      updateCurrentItems(() => currentBoardDef.items.map((i) => ({ ...i })));
    } else {
      updateCurrentItems((items) => applyTemplateLayout(items, template));
    }
  };

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentBoardDef) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const fasteners: FastenerKind[] = ['pin', 'magnet', 'tape', 'torn'];
      const chosenFastener = fasteners[currentItems.length % fasteners.length];
      const maxZ = currentItems.reduce((m, it) => Math.max(m, it.z), 5);
      const newItem: PinnedItem = {
        id: `upload-${Date.now()}`,
        title: file.name.replace(/\.[^.]+$/, '') || 'Studio Upload',
        frenchLabel: 'Pièce ajoutée · atelier',
        source: 'Personal upload',
        imageUrl: dataUrl,
        kind: 'photo',
        fastener: chosenFastener,
        styleFamily: currentBoardDef.styleFamily,
        colourTag: activeColourFilter ?? 'red',
        x: 34,
        y: 30,
        widthPct: 26,
        scale: 1,
        rotation: -1.4,
        z: maxZ + 1,
        isUserUpload: true,
      };
      updateCurrentItems((items) => [...items, newItem]);
      setSelectedId(newItem.id);
      setSettlingId(newItem.id);
      window.setTimeout(() => setSettlingId(null), 360);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const removeUploadedItem = (id: string) => {
    updateCurrentItems((items) => items.filter((it) => it.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const setMetal = (metal: MetalVariant) => setBookTheme((t) => ({ ...t, metal }));
  const setMetalShape = (metalShape: MetalShape) =>
    setBookTheme((t) => ({ ...t, metalShape }));
  const setRed = (red: RedRegister) => setBookTheme((t) => ({ ...t, red }));

  const themeVars = {
    '--accent-red': redInfo.hex,
    '--accent-red-soft': redInfo.softBg,
    '--accent-metal': metalInfo.accent,
    '--metal-gradient': metalInfo.gradient,
    '--board-light': suggestions.lightingCss,
  } as React.CSSProperties;

  const currentLook = LOOKBOOK_PLATES[lookIndex] ?? LOOKBOOK_PLATES[0];

  return (
    <div
      className="book-table"
      style={themeVars}
      data-metal={bookTheme.metal}
      data-red={bookTheme.red}
      data-testid="jnsq-tool"
    >
      {/* Whisper-quiet top margin rail — no website hero, no pill clutter */}
      <nav className="table-rail" aria-label="Book navigation">
        <div className="table-rail-left">
          <span className="rail-book-title">Je ne sais quoi</span>
        </div>

        <div className="table-rail-chapters" role="tablist">
          <button
            type="button"
            className={`rail-link ${viewMode === 'book' && folioIndex === 0 ? 'is-active' : ''}`}
            onClick={() => {
              setViewMode('book');
              goToFolio(0);
            }}
            data-testid="nav-index"
          >
            Index
          </button>
          <button
            type="button"
            className={`rail-link ${viewMode === 'book' && folioIndex >= 1 && folioIndex <= 3 ? 'is-active' : ''}`}
            onClick={() => {
              setViewMode('book');
              goToFolio(2);
            }}
            data-testid="nav-ch1"
          >
            I · Gothic
          </button>
          <button
            type="button"
            className={`rail-link ${viewMode === 'book' && folioIndex >= 4 && folioIndex <= 5 ? 'is-active' : ''}`}
            onClick={() => {
              setViewMode('book');
              goToFolio(5);
            }}
            data-testid="nav-board-3"
          >
            II · Low-Key
          </button>
          <button
            type="button"
            className={`rail-link ${viewMode === 'book' && folioIndex >= 6 ? 'is-active' : ''}`}
            onClick={() => {
              setViewMode('book');
              goToFolio(7);
            }}
            data-testid="nav-ch3"
          >
            III · East London
          </button>
        </div>

        <div className="table-rail-right">
          <div className="mode-switch" role="group" aria-label="Reading mode">
            <button
              type="button"
              className={`mode-btn ${viewMode === 'book' ? 'is-active' : ''}`}
              onClick={() => setViewMode('book')}
              data-testid="mode-book"
            >
              Book
            </button>
            <button
              type="button"
              className={`mode-btn ${viewMode === 'lookbook' ? 'is-active' : ''}`}
              onClick={() => setViewMode('lookbook')}
              data-testid="mode-lookbook"
            >
              Lookbook
            </button>
          </div>

          <button
            type="button"
            className="colour-story-trigger"
            onClick={() => setShowThemeDrawer((v) => !v)}
            data-testid="active-colour-story"
            title="Switch book-wide colour story (persists across every page)"
          >
            <span className="story-dot" style={{ background: metalInfo.gradient }} />
            <span className="story-dot" style={{ background: redInfo.gradient }} />
            <span className="story-label">
              {metalInfo.label} ({shapeInfo.label}) + {redInfo.label}
            </span>
          </button>
        </div>
      </nav>

      {/* Collapsible quiet colour-story drawer (one-tap presets + granular metal/shape/red) */}
      {showThemeDrawer ? (
        <div className="colour-drawer" data-testid="colour-drawer">
          <div className="drawer-row">
            <span className="drawer-kicker">Book Colour Story (persists across all pages)</span>
            <div className="drawer-presets">
              {THEME_PRESETS.map((preset) => {
                const isActive =
                  preset.theme.metal === bookTheme.metal &&
                  preset.theme.red === bookTheme.red &&
                  preset.theme.metalShape === bookTheme.metalShape;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    className={`drawer-preset ${isActive ? 'is-active' : ''}`}
                    onClick={() => setBookTheme(preset.theme)}
                    data-testid={`preset-${preset.id}`}
                  >
                    <span
                      className="drawer-dot"
                      style={{ background: METAL_INFO[preset.theme.metal].gradient }}
                    />
                    <span
                      className="drawer-dot"
                      style={{ background: RED_REGISTERS[preset.theme.red].gradient }}
                    />
                    {preset.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="drawer-row drawer-row--fine">
            <div className="drawer-group">
              <span className="drawer-sub">Metal</span>
              {(['gold', 'silver'] as MetalVariant[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`drawer-chip ${bookTheme.metal === m ? 'is-active' : ''}`}
                  onClick={() => setMetal(m)}
                  data-testid={`metal-${m}`}
                >
                  {METAL_INFO[m].label}
                </button>
              ))}
            </div>
            <div className="drawer-group">
              <span className="drawer-sub">Shape</span>
              {METAL_SHAPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`drawer-chip ${bookTheme.metalShape === s.id ? 'is-active' : ''}`}
                  onClick={() => setMetalShape(s.id)}
                  data-testid={`shape-${s.id}`}
                >
                  {s.glyph} {s.label}
                </button>
              ))}
            </div>
            <div className="drawer-group">
              <span className="drawer-sub">Red</span>
              {(['bloody', 'crystal', 'christmas'] as RedRegister[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`drawer-chip ${bookTheme.red === r ? 'is-active' : ''}`}
                  onClick={() => setRed(r)}
                  data-testid={`red-${r}`}
                >
                  <span className="drawer-dot" style={{ background: RED_REGISTERS[r].hex }} />
                  {RED_REGISTERS[r].label}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* ================================================================
          PHYSICAL OPEN BOOK ON THE STUDIO TABLE
         ================================================================ */}
      <main className="book-stage">
        <div className="book-cover-board" ref={bookRef}>
          {/* Stacked worn paper block edges */}
          <div className="book-edge book-edge--left" aria-hidden />
          <div className="book-edge book-edge--right" aria-hidden />

          {/* Woven silk ribbon bookmark draping out the bottom of the spine */}
          <div className="book-ribbon-bookmark" aria-hidden />

          {viewMode === 'lookbook' ? (
            /* ============================================================
               LOOKBOOK MODE — FULL-BLEED SWIPEABLE FASHION SPREADS
               ============================================================ */
            <div
              key={`look-${lookIndex}-${turnKey}`}
              className={`open-spread open-spread--lookbook ${
                turnDir === 'next'
                  ? 'open-spread--turn-next'
                  : turnDir === 'prev'
                    ? 'open-spread--turn-prev'
                    : ''
              }`}
              data-testid="lookbook-spread"
              onPointerDown={(e) => {
                lookSwipeStartX.current = e.clientX;
              }}
              onPointerUp={(e) => {
                if (lookSwipeStartX.current === null) return;
                const dx = e.clientX - lookSwipeStartX.current;
                lookSwipeStartX.current = null;
                if (dx < -45) goToLook(lookIndex + 1);
                else if (dx > 45) goToLook(lookIndex - 1);
              }}
            >
              <div className="book-gutter" aria-hidden />

              {/* Left full-bleed photographic plate printed into matte stock */}
              <section className="lookbook-left">
                <img
                  src={currentLook.heroImage}
                  alt={currentLook.title}
                  className="lookbook-bleed-img"
                />
                <span className="lookbook-plate-folio">
                  Ch. {currentLook.chapterRoman} · {currentLook.folio}
                </span>
              </section>

              {/* Right editorial lookbook page */}
              <section className="lookbook-right">
                <div className="lookbook-right-top">
                  <span className="folio-kicker">
                    Chapter {currentLook.chapterRoman} · {currentLook.chapterTitle}
                  </span>
                  <span className="folio-num">{currentLook.lookNumber}</span>
                </div>

                <div className="lookbook-detail-wrap">
                  <img
                    src={currentLook.detailImage}
                    alt={currentLook.title}
                    className="lookbook-detail-img"
                  />
                </div>

                <div className="lookbook-copy">
                  <h1 className="book-display-title">{currentLook.title}</h1>
                  <p className="book-italic-sub">{currentLook.caption}</p>
                  <span className="lookbook-source">{currentLook.source}</span>
                </div>

                {/* Persistent colour strip printed along bottom of lookbook page */}
                <div className="lookbook-palette-row">
                  {paletteStrip.map((sw) => (
                    <span
                      key={sw.id}
                      className="lookbook-swatch"
                      style={{ background: sw.gradient ?? sw.hex }}
                      title={`${sw.name} — ${sw.sublabel}`}
                    />
                  ))}
                  <span className="lookbook-story-note">
                    {metalInfo.label} · {redInfo.label}
                  </span>
                </div>

                <div className="lookbook-nav">
                  <button
                    type="button"
                    className="folio-turn-link"
                    disabled={lookIndex === 0}
                    onClick={() => goToLook(lookIndex - 1)}
                    data-testid="look-prev"
                  >
                    ← Previous look
                  </button>
                  <span className="lookbook-swipe-hint">Swipe or use arrows</span>
                  <button
                    type="button"
                    className="folio-turn-link"
                    disabled={lookIndex === LOOKBOOK_PLATES.length - 1}
                    onClick={() => goToLook(lookIndex + 1)}
                    data-testid="look-next"
                  >
                    Next look →
                  </button>
                </div>
              </section>
            </div>
          ) : (
            /* ============================================================
               BOOK MODE — TRUE LIVED-IN SILVER SPOON SPREADS
               ============================================================ */
            <div
              key={`folio-${folioIndex}-${turnKey}`}
              className={`open-spread ${
                turnDir === 'next'
                  ? 'open-spread--turn-next'
                  : turnDir === 'prev'
                    ? 'open-spread--turn-prev'
                    : ''
              }`}
              data-testid="book-spread"
            >
              {/* Deep central binding gutter shadow */}
              <div className="book-gutter" aria-hidden />

              {/* Live 3D corner-drag bending leaf overlay */}
              {cornerFlip ? (
                <div
                  className={`corner-flip-leaf corner-flip-leaf--${cornerFlip.dir}`}
                  style={{
                    transform:
                      cornerFlip.dir === 'next'
                        ? `rotateY(${-172 * cornerFlip.progress}deg)`
                        : `rotateY(${172 * cornerFlip.progress}deg)`,
                    opacity: 0.96,
                  }}
                  aria-hidden
                />
              ) : null}

              {/* ---------- INDEX SPREAD ---------- */}
              {currentFolio.kind === 'index' ? (
                <>
                  <section className="book-page book-page--left book-index-left">
                    <div className="page-running-head">
                      <span>IL CUCCHIAIO · ATELIER</span>
                      <span>INDEX</span>
                    </div>
                    <div className="index-colophon">
                      <span className="folio-kicker">A Personal Bible of Taste &amp; Dress</span>
                      <h1 className="book-display-title book-display-title--xl">
                        Je ne sais quoi
                      </h1>
                      <p className="book-italic-sub">
                        Woman. Woman. Woman. You are born natural beautiful.
                      </p>
                      <p className="book-body-prose">
                        Three style chapters bound as one lived-in volume. Set your metal and red
                        register once — every plate, lighting tone, and palette strip across the
                        book holds that colour story until you turn it yourself.
                      </p>

                      <div className="index-story-stamp">
                        <span className="stamp-label">ACTIVE BOOK TONE</span>
                        <strong>
                          {metalInfo.label} ({shapeInfo.label}) + {redInfo.label}
                        </strong>
                        <div className="index-mini-strip">
                          {paletteStrip.map((sw) => (
                            <span
                              key={sw.id}
                              className="index-mini-chip"
                              style={{ background: sw.gradient ?? sw.hex }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="page-folio-foot">
                      <span>i</span>
                    </div>
                  </section>

                  <section className="book-page book-page--right book-index-right">
                    <div className="page-running-head">
                      <span>CONTENTS · FIVE BOARDS</span>
                      <span>ii</span>
                    </div>
                    <div className="index-list">
                      {INITIAL_BOARDS.map((b) => {
                        const targetIdx = BOOK_FOLIOS.findIndex(
                          (f) => f.kind === 'board' && f.boardId === b.id,
                        );
                        return (
                          <button
                            key={b.id}
                            type="button"
                            className="index-entry"
                            onClick={() => goToFolio(targetIdx)}
                            data-testid={`index-card-${b.id}`}
                          >
                            <div className="index-entry-thumb">
                              <img src={b.coverImage} alt={b.title} />
                            </div>
                            <div className="index-entry-text">
                              <span className="index-entry-ch">
                                Ch. {STYLE_FAMILY_META[b.styleFamily].roman} · p. {b.folioLeft}–
                                {b.folioRight}
                              </span>
                              <span className="index-entry-title">{b.title}</span>
                              <span className="index-entry-sub">{b.italianSubtitle}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <div className="page-folio-foot page-folio-foot--right">
                      <span>ii</span>
                    </div>
                  </section>
                </>
              ) : null}

              {/* ---------- CHAPTER DIVIDER SPREAD ---------- */}
              {currentFolio.kind === 'chapter' ? (
                <>
                  <section className="book-page book-page--left book-chapter-left">
                    <div className="page-running-head">
                      <span>CHAPTER {currentFolio.roman}</span>
                      <span>{currentFolio.folio.split('–')[0]?.trim()}</span>
                    </div>
                    <div className="chapter-plates">
                      <div className="chapter-plate-hero">
                        <img src={currentFolio.heroImage} alt={currentFolio.title} />
                      </div>
                      <div className="chapter-plate-accent">
                        <img src={currentFolio.accentImage} alt="" />
                      </div>
                    </div>
                    <div className="page-folio-foot">
                      <span>{currentFolio.folio.split('–')[0]?.trim()}</span>
                    </div>
                  </section>

                  <section className="book-page book-page--right book-chapter-right">
                    <div className="page-running-head">
                      <span>STYLE FAMILY</span>
                      <span>{currentFolio.folio.split('–')[1]?.trim()}</span>
                    </div>
                    <div className="chapter-copy">
                      <span className="chapter-roman">{currentFolio.roman}</span>
                      <h1 className="book-display-title book-display-title--xl">
                        {currentFolio.title}
                      </h1>
                      <p className="book-italic-sub">{currentFolio.subtitle}</p>
                      <p className="book-body-prose">{currentFolio.description}</p>

                      <div className="chapter-strip-row">
                        {paletteStrip.map((sw) => (
                          <span
                            key={sw.id}
                            className="chapter-strip-dot"
                            style={{ background: sw.gradient ?? sw.hex }}
                            title={sw.name}
                          />
                        ))}
                      </div>

                      <button
                        type="button"
                        className="chapter-open-link"
                        onClick={() => goToFolio(folioIndex + 1)}
                      >
                        Turn to first board →
                      </button>
                    </div>
                    <div className="page-folio-foot page-folio-foot--right">
                      <span>{currentFolio.folio.split('–')[1]?.trim()}</span>
                    </div>
                  </section>
                </>
              ) : null}

              {/* ---------- BOARD SPREAD (LEFT: PINBOARD IN PAPER, RIGHT: RECIPE NOTES) ---------- */}
              {currentFolio.kind === 'board' && currentBoardDef ? (
                <>
                  {/* LEFT PAGE — Lived-in studio pinboard printed into matte book stock */}
                  <section className="book-page book-page--left book-board-page">
                    <div className="page-running-head">
                      <span>{currentBoardDef.chapterTitle}</span>
                      <span>p. {currentBoardDef.folioLeft}</span>
                    </div>

                    {/* Quiet hairline studio strip: templates + zones + upload */}
                    <div className="board-margin-tools">
                      <div className="margin-templates" role="group" aria-label="Template frames">
                        {TEMPLATES.map((tpl) => (
                          <button
                            key={tpl.id}
                            type="button"
                            className={`margin-tool-btn ${
                              currentTemplate === tpl.id ? 'is-active' : ''
                            }`}
                            onClick={() => applyTemplate(tpl.id)}
                            data-testid={`template-${tpl.id}`}
                          >
                            {tpl.label}
                          </button>
                        ))}
                      </div>
                      <div className="margin-actions">
                        <button
                          type="button"
                          className={`margin-tool-btn ${showZones ? 'is-active' : ''}`}
                          onClick={() => setShowZones((z) => !z)}
                          data-testid="toggle-zones"
                        >
                          Zones
                        </button>
                        <button
                          type="button"
                          className="margin-tool-btn margin-tool-btn--pin"
                          onClick={() => uploadInputRef.current?.click()}
                          data-testid="upload-photo-btn"
                        >
                          + Pin photo
                        </button>
                        <input
                          ref={uploadInputRef}
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={handleUploadFile}
                        />
                      </div>
                    </div>

                    {/* WHITE MATTE PAPER PINBOARD SURFACE */}
                    <div
                      ref={boardRef}
                      className={`pinboard-page-canvas ${
                        activeColourFilter ? 'pinboard-page-canvas--filtering' : ''
                      }`}
                      onPointerMove={onBoardPointerMove}
                      onPointerUp={onBoardPointerUp}
                      onPointerCancel={onBoardPointerUp}
                      onClick={(e) => {
                        if (e.target === boardRef.current) setSelectedId(null);
                      }}
                      data-testid="pinboard-canvas"
                    >
                      {/* Optional soft style zones */}
                      {showZones ? (
                        <div className="pinboard-zones" aria-hidden>
                          <div className="pinboard-zone">
                            <span>I · Antique Gothic, McQueen Era</span>
                          </div>
                          <div className="pinboard-zone">
                            <span>II · Mainstream Low-Key Chic</span>
                          </div>
                          <div className="pinboard-zone">
                            <span>III · East London Spicy-Hot-Chic</span>
                          </div>
                        </div>
                      ) : null}

                      {/* Reserved drop-in frame on Chapter III Deadly Doll / Chrome Hearts page */}
                      {currentBoardDef.reservedHint ? (
                        <button
                          type="button"
                          className="reserved-plate-slot"
                          onClick={() => uploadInputRef.current?.click()}
                          data-testid="reserved-upload-slot"
                        >
                          <span className="reserved-slot-kicker">DEADLY DOLL · CHROME HEARTS</span>
                          <span className="reserved-slot-copy">
                            Tap to pin lookbook plate onto reserved page
                          </span>
                        </button>
                      ) : null}

                      {/* Edge-pinned colour strip */}
                      <aside
                        className="edge-palette-strip"
                        aria-label="Pinned palette strip"
                        data-testid="edge-colour-strip"
                      >
                        <span className="edge-strip-pin" aria-hidden />
                        {paletteStrip.map((sw) => {
                          const isFilter = activeColourFilter === sw.id;
                          return (
                            <button
                              key={sw.id}
                              type="button"
                              className={`edge-swatch ${isFilter ? 'is-selected' : ''}`}
                              style={{ background: sw.gradient ?? sw.hex }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveColourFilter((curr) =>
                                  curr === sw.id ? null : sw.id,
                                );
                              }}
                              title={`${sw.name} — tap to highlight matching pieces`}
                              data-testid={`strip-colour-${sw.id}`}
                            />
                          );
                        })}
                        {activeColourFilter ? (
                          <button
                            type="button"
                            className="edge-strip-clear"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveColourFilter(null);
                            }}
                            title="Clear colour highlight"
                          >
                            ×
                          </button>
                        ) : null}
                      </aside>

                      {/* PINNED PLATES — INK ABSORBED INTO MATTE PAPER, NO FLOATING WEB CARDS */}
                      {currentItems.map((item) => {
                        const isSelected = selectedId === item.id;
                        const isHighlighted =
                          activeColourFilter !== null && item.colourTag === activeColourFilter;
                        const isDimmed =
                          activeColourFilter !== null && item.colourTag !== activeColourFilter;
                        const isSettling = settlingId === item.id;

                        return (
                          <div
                            key={item.id}
                            className={`pinned-piece pinned-piece--${item.fastener} ${
                              isSelected ? 'pinned-piece--selected' : ''
                            } ${isHighlighted ? 'pinned-piece--highlighted' : ''} ${
                              isDimmed ? 'pinned-piece--dimmed' : ''
                            } ${isSettling ? 'pinned-piece--settling' : ''}`}
                            style={{
                              left: `${item.x}%`,
                              top: `${item.y}%`,
                              width: `${item.widthPct}%`,
                              zIndex: item.z,
                              transform: `rotate(${item.rotation}deg) scale(${item.scale})`,
                            }}
                            onPointerDown={(e) => onItemPointerDown(e, item)}
                            onWheel={(e) => onItemWheel(e, item)}
                            data-testid={`pinned-${item.id}`}
                            data-colour-tag={item.colourTag}
                          >
                            {/* Physical attachment */}
                            {item.fastener === 'pin' ? (
                              <span className="attach attach--pin" aria-hidden />
                            ) : item.fastener === 'magnet' ? (
                              <span className="attach attach--magnet" aria-hidden />
                            ) : item.fastener === 'tape' ? (
                              <>
                                <span className="attach attach--tape-l" aria-hidden />
                                <span className="attach attach--tape-r" aria-hidden />
                              </>
                            ) : null}

                            {/* Printed-into-paper plate */}
                            <div className="paper-plate">
                              <img
                                src={item.imageUrl}
                                alt={item.title}
                                draggable={false}
                                className="paper-plate-img"
                              />
                              <span className="paper-plate-caption">{item.frenchLabel}</span>
                            </div>

                            {/* Quiet designer handles on selection */}
                            {isSelected ? (
                              <>
                                <button
                                  type="button"
                                  className="piece-rotate-handle"
                                  onPointerDown={(e) => onRotatePointerDown(e, item)}
                                  title="Drag to rotate"
                                  aria-label={`Rotate ${item.title}`}
                                  data-testid={`rotate-handle-${item.id}`}
                                >
                                  ↻
                                </button>
                                <div className="piece-scale-bar">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      scaleItem(item.id, -0.1);
                                    }}
                                    aria-label="Scale down"
                                  >
                                    −
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      scaleItem(item.id, 0.1);
                                    }}
                                    aria-label="Scale up"
                                  >
                                    +
                                  </button>
                                  {item.isUserUpload ? (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        removeUploadedItem(item.id);
                                      }}
                                      aria-label="Remove uploaded piece"
                                    >
                                      ×
                                    </button>
                                  ) : null}
                                </div>
                              </>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>

                    <div className="page-folio-foot">
                      <span>{currentBoardDef.folioLeft}</span>
                      <span className="foot-hint">Drag · scroll to scale · ↻ rotate</span>
                    </div>
                  </section>

                  {/* RIGHT PAGE — Recipe-style Silver Spoon notes page */}
                  <section
                    className="book-page book-page--right book-notes-page"
                    data-testid="notes-page"
                  >
                    <div className="page-running-head">
                      <span>NOTES &amp; INGREDIENTS</span>
                      <span>p. {currentBoardDef.folioRight}</span>
                    </div>

                    <div className="notes-title-block">
                      <span className="folio-kicker">
                        Chapter {STYLE_FAMILY_META[currentBoardDef.styleFamily].roman} ·{' '}
                        {STYLE_FAMILY_META[currentBoardDef.styleFamily].short}
                      </span>
                      <h1 className="book-display-title">{currentBoardDef.title}</h1>
                      <p className="book-italic-sub">{currentBoardDef.italianSubtitle}</p>
                    </div>

                    {/* Printed palette strip + quick theme controls */}
                    <div className="notes-section">
                      <div className="notes-section-head">
                        <span>PALETTE STRIP</span>
                        <span className="notes-story-readout">
                          {metalInfo.label} · {shapeInfo.label} · {redInfo.label}
                        </span>
                      </div>

                      <div className="notes-palette-grid">
                        {paletteStrip.map((sw) => {
                          const isFilter = activeColourFilter === sw.id;
                          return (
                            <button
                              key={sw.id}
                              type="button"
                              className={`notes-swatch-item ${isFilter ? 'is-active' : ''}`}
                              onClick={() =>
                                setActiveColourFilter((curr) =>
                                  curr === sw.id ? null : sw.id,
                                )
                              }
                              data-testid={`notes-colour-${sw.id}`}
                            >
                              <span
                                className="notes-swatch-bar"
                                style={{ background: sw.gradient ?? sw.hex }}
                              />
                              <span className="notes-swatch-name">{sw.name}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Inline metal / red switches right on the page */}
                      <div className="notes-tone-inline">
                        <div className="tone-pair">
                          {(['gold', 'silver'] as MetalVariant[]).map((m) => (
                            <button
                              key={m}
                              type="button"
                              className={`tone-word ${bookTheme.metal === m ? 'is-active' : ''}`}
                              onClick={() => setMetal(m)}
                            >
                              {m === 'gold' ? 'Gold' : 'Silver'}
                            </button>
                          ))}
                        </div>
                        <span className="tone-sep">/</span>
                        <div className="tone-pair">
                          {(['bloody', 'crystal', 'christmas'] as RedRegister[]).map((r) => (
                            <button
                              key={r}
                              type="button"
                              className={`tone-word ${bookTheme.red === r ? 'is-active' : ''}`}
                              onClick={() => setRed(r)}
                            >
                              {RED_REGISTERS[r].short} Red
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Active piece colour re-tagging */}
                    {selectedItem ? (
                      <div className="notes-selected-tagger">
                        <span className="tagger-name">Tag “{selectedItem.title}”</span>
                        <div className="tagger-dots">
                          {paletteStrip.map((sw) => (
                            <button
                              key={sw.id}
                              type="button"
                              className={`tagger-dot ${
                                selectedItem.colourTag === sw.id ? 'is-active' : ''
                              }`}
                              style={{ background: sw.gradient ?? sw.hex }}
                              onClick={() => retagItemColour(selectedItem.id, sw.id)}
                              title={`Tag as ${sw.name}`}
                            />
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {/* Recipe-style ingredients list */}
                    <div className="notes-section">
                      <div className="notes-section-head">
                        <span>INGREDIENTS · {currentItems.length} PLATES</span>
                        <span>SOURCE</span>
                      </div>
                      <ol className="ingredients-list">
                        {currentItems.map((it, idx) => {
                          const sw = paletteStrip.find((s) => s.id === it.colourTag);
                          const isSel = selectedId === it.id;
                          return (
                            <li
                              key={it.id}
                              className={`ingredient-row ${isSel ? 'is-selected' : ''}`}
                              onClick={() => bringToFront(it.id)}
                            >
                              <span className="ingredient-num">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span
                                className="ingredient-swatch"
                                style={{ background: sw?.gradient ?? sw?.hex }}
                              />
                              <span className="ingredient-title">{it.title}</span>
                              <span className="ingredient-src">{it.source}</span>
                            </li>
                          );
                        })}
                      </ol>
                    </div>

                    {/* Matching theme suggestions */}
                    <div className="notes-pairing-line">
                      <span>
                        <strong>Jewel:</strong> {suggestions.jewellery}
                      </span>
                      <span>
                        <strong>Lip:</strong> {suggestions.lipstick}
                      </span>
                    </div>

                    {/* Handwritten-style margin annotations */}
                    <div className="notes-section notes-section--hand">
                      <label htmlFor="book-annotation" className="notes-section-head">
                        <span>MARGIN NOTES</span>
                        <span>saved</span>
                      </label>
                      <textarea
                        id="book-annotation"
                        className="margin-handwriting"
                        rows={3}
                        value={currentNote}
                        onChange={(e) =>
                          setNotesState((prev) => ({
                            ...prev,
                            [currentBoardDef.id]: e.target.value,
                          }))
                        }
                        placeholder="Write a quiet margin note for this board..."
                      />
                    </div>

                    <div className="page-folio-foot page-folio-foot--right">
                      <span>{currentBoardDef.folioRight}</span>
                    </div>
                  </section>
                </>
              ) : null}

              {/* TACTILE PEELABLE PAGE CORNERS (REAL DRAG-TO-FLIP ON iOS & DESKTOP) */}
              {folioIndex > 0 ? (
                <button
                  type="button"
                  className="page-corner page-corner--prev"
                  onPointerDown={(e) => startCornerFlip('prev', e)}
                  onPointerMove={moveCornerFlip}
                  onPointerUp={endCornerFlip}
                  onPointerCancel={endCornerFlip}
                  aria-label="Turn to previous spread"
                  title="Drag or tap corner to turn back"
                  data-testid="page-prev"
                />
              ) : null}

              {folioIndex < BOOK_FOLIOS.length - 1 ? (
                <button
                  type="button"
                  className="page-corner page-corner--next"
                  onPointerDown={(e) => startCornerFlip('next', e)}
                  onPointerMove={moveCornerFlip}
                  onPointerUp={endCornerFlip}
                  onPointerCancel={endCornerFlip}
                  aria-label="Turn to next spread"
                  title="Drag or tap corner to turn page"
                  data-testid="page-next"
                />
              ) : null}
            </div>
          )}
        </div>

        {/* Quiet page-number index beneath the open book */}
        {viewMode === 'book' ? (
          <footer className="book-folio-bar">
            <button
              type="button"
              className="folio-turn-link"
              disabled={folioIndex === 0}
              onClick={() => goToFolio(folioIndex - 1)}
            >
              ← Prev
            </button>
            <span className="folio-readout" data-testid="folio-readout">
              p. {currentFolio.folio} · Drag page corner to flip
            </span>
            <button
              type="button"
              className="folio-turn-link"
              disabled={folioIndex === BOOK_FOLIOS.length - 1}
              onClick={() => goToFolio(folioIndex + 1)}
            >
              Next →
            </button>
          </footer>
        ) : null}
      </main>
    </div>
  );
}
