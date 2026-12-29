'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { downloadCanvas } from '../../lib/tools/photoautomat';
import { decorate, drawGem, stones, type Design, type Gem, type Stone } from '../../lib/tools/photoautomatGems';
import { t } from '../../lib/translations';
import { useLanguage } from '../LanguageProvider';

function Swatch({ stone }: { stone: Stone }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!;
    ctx.clearRect(0, 0, 100, 100);
    drawGem(ctx, { stone, x: 50, y: 50, radius: 42 });
  }, [stone]);
  return <canvas width="100" height="100" ref={canvas} aria-hidden="true" />;
}

type Props = {
  design: Design;
  onClose: () => void;
  onApply?: (design: Design) => void;
  onDisplay: (design: Design) => void;
  onReset?: () => void;
};

type DragState = {
  id: number;
  index: number;
  dx: number;
  dy: number;
  start: Gem[];
  dropOff: boolean;
};

export default function StripJewels({ design, onClose, onApply, onDisplay, onReset }: Props) {
  const { language } = useLanguage();
  const tx = t[language].tools.photoAutomat.jewels;
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [stone, setStone] = useState<Stone>('diamond');
  const [radius, setRadius] = useState(58);
  const [gems, setGems] = useState(design.gems);
  const [history, setHistory] = useState<Gem[][]>([]);
  const drag = useRef<DragState | null>(null);
  const lastTap = useRef<{ t: number; id: number }>({ t: 0, id: -1 });
  const pending = useRef<{ x: number; y: number } | null>(null);
  const raf = useRef(0);
  const { paper } = design;

  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    return () => modal.close();
  }, []);

  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!;
    ctx.drawImage(paper, 0, 0);
    for (const gem of gems) drawGem(ctx, gem);
  }, [paper, gems]);

  function position(event: PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * paper.width / rect.width,
      y: (event.clientY - rect.top) * paper.height / rect.height,
    };
  }

  function start(event: PointerEvent<HTMLCanvasElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const { x, y } = position(event);
    let index = gems.length - 1;
    while (index >= 0 && Math.hypot(gems[index].x - x, gems[index].y - y) > Math.max(gems[index].radius + 10, 30)) index--;
    const hit = gems[index];
    // double-tap / double-click on a gem removes it
    if (hit) {
      const now = performance.now();
      if (lastTap.current.id === index && now - lastTap.current.t < 320) {
        setHistory(previous => [...previous.slice(-49), gems]);
        setGems(gems.filter((_, i) => i !== index));
        lastTap.current = { t: 0, id: -1 };
        return;
      }
      lastTap.current = { t: now, id: index };
    }
    setHistory(previous => [...previous.slice(-49), gems]);
    drag.current = {
      id: event.pointerId, index: hit ? index : gems.length, start: gems,
      dx: hit ? hit.x - x : 0, dy: hit ? hit.y - y : 0, dropOff: false,
    };
    if (!hit) setGems([...gems, { stone, x, y, radius }]);
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    const held = drag.current;
    if (!held || held.id !== event.pointerId) return;
    const { x, y } = position(event);
    held.dropOff = y > paper.height + 24;
    pending.current = { x, y };
    if (raf.current) return;
    raf.current = requestAnimationFrame(() => {
      raf.current = 0;
      const p = pending.current;
      const state = drag.current;
      if (!p || !state) return;
      setGems(current => current.map((gem, i) => i === state.index ? {
        ...gem,
        x: Math.max(0, Math.min(paper.width, p.x + state.dx)),
        y: Math.max(0, Math.min(paper.height, p.y + state.dy)),
      } : gem));
    });
  }

  function finish(event: PointerEvent<HTMLCanvasElement>) {
    const held = drag.current;
    if (!held || held.id !== event.pointerId) return;
    if (raf.current) { cancelAnimationFrame(raf.current); raf.current = 0; }
    if (held.dropOff) {
      // dropped outside the strip => remove the gem
      setGems(current => current.filter((_, i) => i !== held.index));
      lastTap.current = { t: 0, id: -1 };
      drag.current = null;
      return;
    }
    drag.current = null;
  }

  return (
    <dialog ref={dialog} className="foto-jewels" aria-label={tx.title} onCancel={onClose}>
      <header>
        <h2>{tx.title}</h2>
        <button type="button" onClick={onClose}>{tx.cancel}</button>
      </header>
      <p>{tx.hint}</p>
      <div className="foto-jewel-desk">
        <canvas ref={canvas} width={paper.width} height={paper.height} data-testid="foto-jewel-strip"
          aria-label={tx.hint} onPointerDown={start} onPointerMove={move}
          onPointerUp={finish} onPointerCancel={finish} />
        <div className="foto-jewel-tray">
          {stones.map(kind => (
            <button type="button" key={kind} aria-pressed={stone === kind}
              onClick={() => setStone(kind)} data-testid={`foto-gem-${kind}`}>
              <Swatch stone={kind} />{tx[kind]}
            </button>
          ))}
          <label>{tx.size}
            <input type="range" min="24" max="96" value={radius}
              onChange={event => setRadius(Number(event.target.value))} />
          </label>
          <div>
            <button type="button" disabled={!history.length} onClick={() => {
              setGems(history[history.length - 1]);
              setHistory(history.slice(0, -1));
            }}>{tx.undo}</button>
            <button type="button" disabled={!gems.length} onClick={() => {
              setHistory([...history, gems]);
              setGems([]);
            }}>{tx.clear}</button>
          </div>
        </div>
      </div>
      <footer>
        {onApply ? (
          <button type="button" onClick={() => onApply({ paper, gems })}>{tx.apply}</button>
        ) : (
          <button type="button" onClick={() => void downloadCanvas(decorate({ paper, gems }), 'photoautomat-strip.png')}>
            {tx.save}
          </button>
        )}
        <button type="button" data-testid="foto-display-local" onClick={() => onDisplay({ paper, gems })}>
          {tx.display}
        </button>
      </footer>
      <p>{tx.local} {onReset && <button type="button" onClick={onReset}>{tx.reset}</button>}</p>
    </dialog>
  );
}
