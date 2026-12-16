'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import ArcadeLayout from './ArcadeLayout';
import './je-ne-sais-quoi.css';
import {
  ARCHETYPES,
  DEMURE_SHADES,
  MOOD_PRESETS,
  REGISTERS,
  renderMoodboardPng,
  synthesizeNaturalBeauty,
  type ArchetypeId,
  type BoardSurface,
  type DemureShadeId,
  type MoodFragment,
  type MotifKind,
  type RegisterId,
  type UserPin,
} from '../../lib/tools/jeNeSaisQuoi';

const STORAGE_KEY = 'aileena:je-ne-sais-quoi:v1';

function MotifPlate({ motif, colors }: { motif: MotifKind; colors: [string, string, string] }) {
  const [c0, c1, c2] = colors;

  return (
    <div className="jnsq-plate" style={{ background: c0 }} aria-hidden>
      <svg viewBox="0 0 240 112" preserveAspectRatio="none">
        <rect width="240" height="112" fill={c0} />
        {motif === 'chalk-track' && (
          <>
            <path d="M-10 88 Q 110 24 250 42" fill="none" stroke={c1} strokeWidth="20" opacity="0.88" />
            <path d="M-10 92 Q 110 28 250 46" fill="none" stroke="#fbfaf6" strokeWidth="1.5" strokeDasharray="6 6" />
            <circle cx="192" cy="30" r="10" fill={c2} />
          </>
        )}
        {motif === 'bias-drape' && (
          <>
            <polygon points="0,0 132,0 92,112 0,112" fill={c1} />
            <path d="M128,0 C145,42 110,72 152,112" fill="none" stroke={c2} strokeWidth="6" />
            <line x1="170" y1="0" x2="146" y2="112" stroke={c1} strokeWidth="1" opacity="0.35" />
          </>
        )}
        {motif === 'cantilever' && (
          <>
            <rect x="0" y="0" width="96" height="112" fill={c1} opacity="0.22" />
            <rect x="28" y="22" width="184" height="24" fill={c2} />
            <rect x="136" y="46" width="16" height="66" fill={c1} />
            <line x1="28" y1="78" x2="212" y2="78" stroke={c2} strokeWidth="1" opacity="0.4" />
          </>
        )}
        {motif === 'water-ripple' && (
          <>
            <ellipse cx="120" cy="56" rx="88" ry="34" fill="none" stroke={c1} strokeWidth="1.5" />
            <ellipse cx="120" cy="56" rx="58" ry="22" fill="none" stroke={c2} strokeWidth="1.2" opacity="0.7" />
            <ellipse cx="120" cy="56" rx="26" ry="10" fill={c1} opacity="0.38" />
          </>
        )}
        {motif === 'pulse-wave' && (
          <>
            <path d="M0 64 Q 40 64 62 64 L 78 24 L 96 92 L 114 48 L 130 64 L 240 64" fill="none" stroke={c1} strokeWidth="3.2" />
            <circle cx="78" cy="24" r="5" fill={c2} />
          </>
        )}
        {motif === 'margin-notes' && (
          <>
            <line x1="46" y1="0" x2="46" y2="112" stroke={c2} strokeWidth="1.5" />
            <line x1="62" y1="28" x2="210" y2="28" stroke={c1} strokeWidth="1.5" opacity="0.45" />
            <line x1="62" y1="48" x2="184" y2="48" stroke={c1} strokeWidth="1.5" opacity="0.45" />
            <line x1="62" y1="68" x2="200" y2="68" stroke={c1} strokeWidth="1.5" opacity="0.45" />
            <path d="M12 46 Q 28 38 38 50" fill="none" stroke={c2} strokeWidth="2.2" />
            <circle cx="24" cy="70" r="4" fill={c1} />
          </>
        )}
        {motif === 'silk-fold' && (
          <>
            <path d="M0,112 C60,82 88,20 148,16 C192,13 212,56 240,42 L240,112 Z" fill={c1} opacity="0.45" />
            <path d="M0,96 C70,66 112,48 164,56 C204,62 222,38 240,26" fill="none" stroke={c2} strokeWidth="2" />
          </>
        )}
        {motif === 'kohl-smudge' && (
          <>
            <ellipse cx="122" cy="56" rx="92" ry="26" fill={c1} opacity="0.65" />
            <path d="M24 62 Q 116 32 216 54" fill="none" stroke={c2} strokeWidth="4" strokeLinecap="round" />
            <circle cx="188" cy="48" r="14" fill={c1} opacity="0.55" />
          </>
        )}
        {motif === 'sun-stone' && (
          <>
            <path d="M52,112 L52,54 A68,54 0 0,1 188,54 L188,112 Z" fill={c1} opacity="0.72" />
            <circle cx="174" cy="28" r="14" fill={c2} />
          </>
        )}
        {motif === 'frost-facet' && (
          <>
            <polygon points="120,8 210,56 120,104 30,56" fill={c1} opacity="0.48" />
            <polygon points="120,8 210,56 120,56" fill={c2} opacity="0.32" />
            <line x1="120" y1="8" x2="120" y2="104" stroke={c2} strokeWidth="1.2" />
          </>
        )}
        {motif === 'ink-stripe' && (
          <>
            <rect x="0" y="18" width="240" height="8" fill={c1} />
            <rect x="0" y="40" width="240" height="8" fill={c1} />
            <rect x="0" y="62" width="240" height="8" fill={c1} />
            <rect x="0" y="84" width="240" height="8" fill={c1} />
            <circle cx="184" cy="56" r="18" fill={c2} />
          </>
        )}
        {motif === 'rain-check' && (
          <>
            <rect x="44" y="0" width="28" height="112" fill={c1} opacity="0.45" />
            <rect x="148" y="0" width="28" height="112" fill={c1} opacity="0.45" />
            <rect x="0" y="38" width="240" height="22" fill={c2} opacity="0.32" />
            <line x1="0" y1="49" x2="240" y2="49" stroke={c2} strokeWidth="1.5" />
          </>
        )}
        {motif === 'bauhaus-grid' && (
          <>
            <rect x="0" y="0" width="76" height="112" fill={c2} />
            <rect x="92" y="16" width="128" height="36" fill={c1} opacity="0.45" />
            <rect x="92" y="64" width="58" height="32" fill={c1} />
            <circle cx="192" cy="80" r="16" fill={c2} />
          </>
        )}
        {motif === 'jade-wash' && (
          <>
            <path d="M-8,84 C54,32 108,92 170,36 C204,6 226,42 248,24 L248,112 L-8,112 Z" fill={c1} opacity="0.46" />
            <circle cx="62" cy="36" r="16" fill={c2} opacity="0.72" />
          </>
        )}
        {motif === 'velvet-arch' && (
          <>
            <rect x="0" y="0" width="240" height="112" fill={c2} opacity="0.16" />
            <path d="M64,112 L64,46 C64,18 176,18 176,46 L176,112 Z" fill={c1} />
            <path d="M90,112 L90,56 C90,38 150,38 150,56 L150,112 Z" fill={c2} opacity="0.65" />
          </>
        )}
      </svg>
    </div>
  );
}

export default function JeNeSaisQuoiTool() {
  const [registers, setRegisters] = useState<RegisterId[]>([
    'architectural',
    'sexy-brain',
    'demure',
    'vulnerability',
  ]);
  const [demureShades, setDemureShades] = useState<DemureShadeId[]>(['sharp-porcelain']);
  const [archetypes, setArchetypes] = useState<ArchetypeId[]>(['french', 'chinese']);
  const [surface, setSurface] = useState<BoardSurface>('paper');
  const [userPins, setUserPins] = useState<UserPin[]>([]);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [status, setStatus] = useState('');
  const [hydrated, setHydrated] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          registers?: RegisterId[];
          demureShades?: DemureShadeId[];
          archetypes?: ArchetypeId[];
          surface?: BoardSurface;
          userPins?: UserPin[];
        };
        if (Array.isArray(parsed.registers)) setRegisters(parsed.registers);
        if (Array.isArray(parsed.demureShades)) setDemureShades(parsed.demureShades);
        if (Array.isArray(parsed.archetypes)) setArchetypes(parsed.archetypes);
        if (parsed.surface === 'paper' || parsed.surface === 'vellum' || parsed.surface === 'darkroom') {
          setSurface(parsed.surface);
        }
        if (Array.isArray(parsed.userPins)) setUserPins(parsed.userPins.slice(0, 8));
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
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ registers, demureShades, archetypes, surface, userPins }),
      );
    } catch {
      // ignore quota errors
    }
  }, [hydrated, registers, demureShades, archetypes, surface, userPins]);

  const synthesis = useMemo(
    () => synthesizeNaturalBeauty(registers, demureShades, archetypes),
    [registers, demureShades, archetypes],
  );

  function flashStatus(msg: string) {
    setStatus(msg);
    window.setTimeout(() => {
      setStatus((prev) => (prev === msg ? '' : prev));
    }, 2400);
  }

  function toggleRegister(id: RegisterId) {
    setRegisters((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  function toggleDemureShade(id: DemureShadeId) {
    setDemureShades((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      if (next.length > 0 && !registers.includes('demure')) {
        setRegisters((curr) => [...curr, 'demure']);
      }
      return next;
    });
  }

  function toggleArchetype(id: ArchetypeId) {
    setArchetypes((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  function removeFragment(frag: MoodFragment) {
    if (frag.group === 'register') toggleRegister(frag.id as RegisterId);
    else if (frag.group === 'demure') toggleDemureShade(frag.id as DemureShadeId);
    else toggleArchetype(frag.id as ArchetypeId);
  }

  function applyPreset(presetId: string) {
    const preset = MOOD_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setRegisters(preset.registers);
    setDemureShades(preset.demureShades);
    setArchetypes(preset.archetypes);
    setSurface(preset.surface);
    flashStatus(`⚡ ${preset.label}.`);
  }

  function surpriseMix() {
    const pick = <T,>(arr: T[], count: number): T[] => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy.slice(0, count);
    };
    const nextRegs = pick(REGISTERS, 3).map((r) => r.id as RegisterId);
    const nextArch = pick(ARCHETYPES, 2).map((a) => a.id as ArchetypeId);
    const nextDem = nextRegs.includes('demure')
      ? [pick(DEMURE_SHADES, 1)[0].id as DemureShadeId]
      : Math.random() > 0.5
        ? [pick(DEMURE_SHADES, 1)[0].id as DemureShadeId]
        : [];
    setRegisters(nextRegs);
    setArchetypes(nextArch);
    setDemureShades(nextDem);
    flashStatus('⚡ Remixed.');
  }

  function resetBoard() {
    setRegisters([]);
    setDemureShades([]);
    setArchetypes([]);
    setUserPins([]);
    flashStatus('⚡ Cleared.');
  }

  function handlePhotoUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const tilt = Number(((Math.random() - 0.5) * 3).toFixed(1));
      setUserPins((prev) => [
        ...prev.slice(-7),
        {
          id: `photo-${Date.now()}`,
          kind: 'photo',
          text: file.name.replace(/\.[^.]+$/, '').slice(0, 28),
          imageDataUrl: dataUrl,
          tilt,
        },
      ]);
      flashStatus('⚡ Pinned.');
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  }

  function addNotePin() {
    const trimmed = noteDraft.trim();
    if (!trimmed) return;
    const tilt = Number(((Math.random() - 0.5) * 3).toFixed(1));
    setUserPins((prev) => [
      ...prev.slice(-7),
      {
        id: `note-${Date.now()}`,
        kind: 'note',
        text: trimmed.slice(0, 96),
        tilt,
      },
    ]);
    setNoteDraft('');
    setNoteOpen(false);
    flashStatus('⚡ Pinned.');
  }

  async function copyFormula() {
    const payload = `Je ne sais quoi — ${synthesis.formula}\n${synthesis.poiseLine}\n${synthesis.pisteLine}`;
    try {
      await navigator.clipboard.writeText(payload);
      flashStatus('⚡ Copied.');
    } catch {
      flashStatus('⚡ Copy failed.');
    }
  }

  async function exportBoard() {
    try {
      const dataUrl = await renderMoodboardPng(synthesis, surface, userPins);
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = 'je-ne-sais-quoi-moodboard.png';
      link.click();
      flashStatus('⚡ Exported.');
    } catch {
      flashStatus('⚡ Export failed.');
    }
  }

  const totalPinned = synthesis.fragments.length + userPins.length;

  return (
    <ArcadeLayout
      tag="TASTE"
      title="Je ne sais quoi"
      subtitle='woman. woman. woman. you are born natural beautiful — literally "I don&apos;t know what", that mysterious, unnameable beauty or charm.'
      marquee="JE NE SAIS QUOI · TASTE & STYLE · PISTE · MOOD BOARD · BORN NATURAL BEAUTIFUL"
      wide
    >
      <div className="jnsq-shell" data-testid="jnsq-tool">
        <div className="jnsq-manifesto">
          <p className="jnsq-manifesto-line">
            Put fragments together to find your natural beauty — taste, piste, posture, and the unnameable contrast.
          </p>
          <p className="jnsq-manifesto-sub">{totalPinned} pinned · local only</p>
        </div>

        <section className="jnsq-controls" aria-label="Mood board fragments">
          <div className="jnsq-group">
            <div className="jnsq-group-head">
              <span className="jnsq-group-label">Style &amp; Energy Versions</span>
              <span className="jnsq-group-count">{registers.length} / {REGISTERS.length}</span>
            </div>
            <div className="jnsq-chips">
              {REGISTERS.map((item) => {
                const active = registers.includes(item.id as RegisterId);
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    data-testid={`jnsq-register-${item.id}`}
                    className={`jnsq-chip${active ? ' jnsq-chip--active' : ''}`}
                    onClick={() => toggleRegister(item.id as RegisterId)}
                  >
                    <span className="jnsq-chip-dot" style={{ background: item.colors[1] }} />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="jnsq-group">
            <div className="jnsq-group-head">
              <span className="jnsq-group-label">All Kinds of Demure</span>
              <span className="jnsq-group-count">{demureShades.length} / {DEMURE_SHADES.length}</span>
            </div>
            <div className="jnsq-chips">
              {DEMURE_SHADES.map((item) => {
                const active = demureShades.includes(item.id as DemureShadeId);
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    data-testid={`jnsq-demure-${item.id}`}
                    className={`jnsq-chip${active ? ' jnsq-chip--active' : ''}`}
                    onClick={() => toggleDemureShade(item.id as DemureShadeId)}
                  >
                    <span className="jnsq-chip-dot" style={{ background: item.colors[1] }} />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="jnsq-group">
            <div className="jnsq-group-head">
              <span className="jnsq-group-label">Woman Archetypes</span>
              <span className="jnsq-group-count">{archetypes.length} / {ARCHETYPES.length}</span>
            </div>
            <div className="jnsq-chips">
              {ARCHETYPES.map((item) => {
                const active = archetypes.includes(item.id as ArchetypeId);
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    data-testid={`jnsq-archetype-${item.id}`}
                    className={`jnsq-chip${active ? ' jnsq-chip--active' : ''}`}
                    onClick={() => toggleArchetype(item.id as ArchetypeId)}
                  >
                    <span className="jnsq-chip-dot" style={{ background: item.colors[1] }} />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="jnsq-toolbar">
            <div className="jnsq-toolbar-left">
              {MOOD_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`jnsq-preset-${preset.id}`}
                  className="jnsq-action-btn"
                  onClick={() => applyPreset(preset.id)}
                >
                  {preset.label}
                </button>
              ))}
              <button
                type="button"
                data-testid="jnsq-surprise"
                className="jnsq-action-btn"
                onClick={surpriseMix}
              >
                Surprise
              </button>
            </div>

            <div className="jnsq-toolbar-right">
              {(['paper', 'vellum', 'darkroom'] as BoardSurface[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  data-testid={`jnsq-surface-${mode}`}
                  className={`jnsq-action-btn${surface === mode ? ' jnsq-action-btn--active' : ''}`}
                  onClick={() => setSurface(mode)}
                >
                  {mode}
                </button>
              ))}
              <button
                type="button"
                className="jnsq-action-btn"
                onClick={() => fileInputRef.current?.click()}
              >
                + Photo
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
                data-testid="jnsq-toggle-note"
                className={`jnsq-action-btn${noteOpen ? ' jnsq-action-btn--active' : ''}`}
                onClick={() => setNoteOpen((v) => !v)}
              >
                + Line
              </button>
              <button
                type="button"
                data-testid="jnsq-reset"
                className="jnsq-action-btn"
                onClick={resetBoard}
              >
                Clear
              </button>
            </div>
          </div>

          {noteOpen ? (
            <div className="jnsq-note-row">
              <input
                type="text"
                className="jnsq-note-input"
                data-testid="jnsq-note-input"
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addNotePin();
                }}
                placeholder="pin one line of taste (e.g. cold espresso, bare collarbone)"
                maxLength={96}
              />
              <button
                type="button"
                data-testid="jnsq-note-add"
                className="jnsq-action-btn jnsq-action-btn--primary"
                onClick={addNotePin}
              >
                Pin
              </button>
            </div>
          ) : null}
        </section>

        <section
          className={`jnsq-board jnsq-board--${surface}`}
          data-testid="jnsq-board"
          aria-label="Composed mood board"
        >
          <div className="jnsq-board-head">
            <span className="jnsq-board-meta">PROOF SHEET · {surface.toUpperCase()}</span>
            <span className="jnsq-board-meta">{totalPinned} FRAGMENTS</span>
          </div>

          {totalPinned === 0 ? (
            <div className="jnsq-empty" data-testid="jnsq-empty">
              nothing pinned yet — pick any version, demure shade, or archetype above.
            </div>
          ) : (
            <div className="jnsq-pin-grid">
              {synthesis.fragments.map((frag) => (
                <article
                  key={`${frag.group}-${frag.id}`}
                  className="jnsq-fragment"
                  data-testid={`jnsq-card-${frag.id}`}
                  style={{ transform: `rotate(${frag.tilt}deg)` }}
                >
                  <span className="jnsq-fragment-tape" aria-hidden />
                  <button
                    type="button"
                    className="jnsq-fragment-remove"
                    aria-label={`Unpin ${frag.label}`}
                    onClick={() => removeFragment(frag)}
                  >
                    ×
                  </button>
                  <MotifPlate motif={frag.motif} colors={frag.colors} />
                  <p className="jnsq-fragment-kicker">{frag.kicker}</p>
                  <h2 className="jnsq-fragment-title">{frag.label}</h2>
                  <p className="jnsq-fragment-cue">{frag.cue}</p>
                  <p className="jnsq-fragment-mat">{frag.material}</p>
                </article>
              ))}

              {userPins.map((pin) => (
                <article
                  key={pin.id}
                  className="jnsq-fragment"
                  data-testid={`jnsq-user-pin-${pin.id}`}
                  style={{ transform: `rotate(${pin.tilt}deg)` }}
                >
                  <span className="jnsq-fragment-tape" aria-hidden />
                  <button
                    type="button"
                    className="jnsq-fragment-remove"
                    aria-label="Remove pinned item"
                    onClick={() => setUserPins((prev) => prev.filter((p) => p.id !== pin.id))}
                  >
                    ×
                  </button>
                  {pin.kind === 'photo' && pin.imageDataUrl ? (
                    <>
                      <div className="jnsq-photo-wrap">
                        <img src={pin.imageDataUrl} alt={pin.text || 'Pinned photo'} />
                      </div>
                      <p className="jnsq-fragment-kicker">YOUR PHOTO</p>
                      <p className="jnsq-fragment-mat">{pin.text || 'local image'}</p>
                    </>
                  ) : (
                    <>
                      <p className="jnsq-fragment-kicker">YOUR LINE</p>
                      <p className="jnsq-note-body">“{pin.text}”</p>
                    </>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="jnsq-receipt" data-testid="jnsq-receipt" aria-label="Natural beauty synthesis">
          <div className="jnsq-receipt-top">
            <span className="jnsq-receipt-label">NATURAL BEAUTY READING · PROOF SLIP</span>
            {status ? (
              <span className="jnsq-status" data-testid="jnsq-status" role="status">
                {status}
              </span>
            ) : null}
          </div>

          <p className="jnsq-formula" data-testid="jnsq-formula">
            {synthesis.formula}
          </p>
          <p className="jnsq-poise">{synthesis.poiseLine}</p>
          <p className="jnsq-piste">piste · {synthesis.pisteLine}</p>

          <div className="jnsq-swatches" aria-label="Composed color palette">
            {synthesis.palette.map((hex) => (
              <span
                key={hex}
                className="jnsq-swatch"
                style={{ background: hex }}
                title={hex}
              />
            ))}
          </div>

          <div className="jnsq-receipt-actions">
            <button
              type="button"
              data-testid="jnsq-copy"
              className="jnsq-action-btn"
              onClick={copyFormula}
            >
              Copy formula
            </button>
            <button
              type="button"
              data-testid="jnsq-export"
              className="jnsq-action-btn jnsq-action-btn--primary"
              onClick={exportBoard}
            >
              Export PNG
            </button>
          </div>
        </section>
      </div>
    </ArcadeLayout>
  );
}
