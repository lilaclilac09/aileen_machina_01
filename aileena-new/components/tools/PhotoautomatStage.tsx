'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BOOTH, clockLabel } from '../../lib/tools/photoautomatData';
import type { MoodboardStrip } from '../../lib/tools/photoautomatMoodboard';
import type { BoothStageHandle, BoothStageState } from '../../lib/tools/photoautomatStage';

export type StageLabels = {
  hint: string;
  curtain: string;
  sit: string;
  xray: string;
  spin: string;
  download: string;
  save: string;
  again: string;
  inspect: string;
  flash: string;
  flashValue: string;
  baths: string;
  bathNames: readonly string[];
  clock: string;
  seat: string;
  seatValue: string;
  sharePrint: string;
};

const IDLE: BoothStageState = { curtain: false, spin: false, xray: false, bath: -1, clock: 0, strip: 'none' };

export default function PhotoautomatStage({
  hidden,
  sample,
  sampleUrl,
  stripControls,
  processing,
  labels,
  speed,
  moodboardStrips,
  onReady,
  onUnsupported,
  onEntered,
  onSave,
  onAgain,
  onShare,
}: {
  hidden: boolean;
  sample: ReactNode;
  sampleUrl: string;
  stripControls: ReactNode;
  processing: boolean;
  labels: StageLabels;
  /** How many times faster than the real booth the shot clock runs here. */
  speed: number;
  moodboardStrips: MoodboardStrip[];
  onReady: (stage: BoothStageHandle | null) => void;
  onUnsupported: () => void;
  onEntered: () => void;
  onSave: () => void;
  onAgain: () => void;
  onShare: () => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<BoothStageHandle | null>(null);
  // Reserve two adjacent slots on the 3D booth without counting the samples as visitor pins.
  const portrait = '/tools/photoautomat/berlin.webp';
  const surface = useMemo(() => [
    { id: 'berlin', imageDataUrl: portrait },
    ...(sampleUrl ? [{ id: 'local-sample', imageDataUrl: sampleUrl }] : []),
    ...moodboardStrips,
  ], [moodboardStrips, sampleUrl]);
  const samples = sample && (
    <>
      <div className="foto-sample foto-portrait">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={portrait} alt="Photoautomat · Berlin" />
      </div>
      {sample}
    </>
  );
  const stripsRef = useRef(surface);
  const callbacks = useRef({ onReady, onUnsupported, onEntered });
  const [state, setState] = useState<BoothStageState>(IDLE);
  const [scene, setScene] = useState<'still' | 'loading' | 'ready' | 'unsupported'>('still');
  const [still, setStill] = useState<'street' | 'curtain' | 'xray'>('street');
  const loadScene = scene === 'loading' || scene === 'ready';
  const ready = scene === 'ready';

  useEffect(() => {
    callbacks.current = { onReady, onUnsupported, onEntered };
  });

  useEffect(() => {
    stripsRef.current = surface;
    stageRef.current?.setMoodboardStrips(surface);
  }, [surface]);

  useEffect(() => {
    if (!window.matchMedia('(pointer: coarse), (max-width: 768px)').matches &&
        new URLSearchParams(window.location.search).get('catSim') !== '1') {
      setScene('loading');
    }
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !loadScene) return;
    let cancelled = false;
    let stage: BoothStageHandle | undefined;
    function fail() {
      if (cancelled) return;
      cancelled = true;
      setState(IDLE);
      setScene('unsupported');
      callbacks.current.onUnsupported();
    }
    const timeout = window.setTimeout(fail, 8000);
    host.addEventListener('webglcontextlost', fail, true);
    void import('../../lib/tools/photoautomatStage').then(({ mountBoothStage }) => {
      if (cancelled) return;
      stage = mountBoothStage(host, {
        onState: setState,
        onEntered: () => callbacks.current.onEntered(),
        onFirstFrame: () => {
          if (cancelled || !stage) return;
          window.clearTimeout(timeout);
          stageRef.current = stage;
          stage.setMoodboardStrips(stripsRef.current);
          callbacks.current.onReady(stage);
          setScene('ready');
        },
      });
    }).catch(fail);
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      host.removeEventListener('webglcontextlost', fail, true);
      stageRef.current = null;
      callbacks.current.onReady(null);
      stage?.dispose();
    };
  }, [loadScene]);

  const developing = ready && state.bath >= 0;
  const curtain = ready ? state.curtain : still !== 'street';
  const xray = ready ? state.xray : still === 'xray';
  const seatCm = Math.round(((BOOTH.lensDistanceM[0] + BOOTH.lensDistanceM[1]) / 2) * 100);

  return (
    <div
      className="foto-stage"
      data-testid="foto-stage"
      data-scene={scene}
      data-curtain={curtain ? 'open' : 'closed'}
      data-spin={state.spin ? 'yes' : 'no'}
      data-xray={xray ? 'yes' : 'no'}
      data-bath={developing ? BOOTH.baths[state.bath] : 'none'}
      data-strip={state.strip}
      data-moodboard-count={moodboardStrips.length}
      hidden={hidden}
    >
      {!ready && (
        <div className="foto-still">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img data-testid="foto-booth" fetchPriority="high" src={`/tools/photoautomat/${still}.webp`} alt="Photoautomat" />
          {!xray && samples}
          {!xray && moodboardStrips.length > 0 && (
            <div className="foto-pins">
              {moodboardStrips.map((item) => (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img key={item.id} src={item.imageDataUrl} alt="" />
              ))}
            </div>
          )}
        </div>
      )}
      <div className="foto-gl" style={{ visibility: ready ? 'visible' : 'hidden' }} ref={hostRef} />
      {ready && !xray && samples}
      <dl className="foto-readout" data-testid="foto-readout">
        <dt>{labels.flash}</dt>
        <dd>
          {labels.flashValue.replace('{first}', String(BOOTH.firstFlashS)).replace('{gap}', String(BOOTH.flashGapS)).replace('{speed}', String(speed))}
        </dd>
        <dt>{labels.seat}</dt>
        <dd>{labels.seatValue.replace('{cm}', String(seatCm))}</dd>
        <dt>{labels.baths}</dt>
        <dd>
          {labels.bathNames.map((name, index) => (
            <span key={name} className={state.bath === index ? 'is-now' : undefined}>
              {index ? ' → ' : ''}
              {name}
            </span>
          ))}
        </dd>
        <dt>{labels.clock}</dt>
        <dd className={developing ? 'is-now' : undefined} data-testid="foto-clock">
          {clockLabel(state.strip === 'none' ? state.clock : BOOTH.developS)} / {clockLabel(BOOTH.developS)}
        </dd>
      </dl>
      {!ready || developing || state.strip === 'slot' || state.strip === 'held' ? null : (
        <p className="foto-hint">{labels.hint}</p>
      )}
      {state.strip === 'held' ? (
        <div className="foto-stage-filters">{stripControls}</div>
      ) : null}
      <div className="foto-stage-actions">
        {ready && state.strip === 'slot' ? (
          <button type="button" data-testid="foto-take" onClick={() => stageRef.current?.takeStrip()}>
            {labels.download}
          </button>
        ) : ready && state.strip === 'held' ? (
          <>
            <button type="button" data-testid="foto-download" disabled={processing} onClick={onSave}>
              {labels.save}
            </button>
            <button type="button" data-testid="foto-share" disabled={processing} onClick={onShare}>
              {labels.sharePrint}
            </button>
            <button type="button" data-testid="foto-again" onClick={onAgain}>
              {labels.again}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              data-testid="foto-curtain"
              aria-pressed={curtain}
              disabled={developing}
              onClick={() => {
                if (stageRef.current) stageRef.current.toggleCurtain();
                else setStill(curtain ? 'street' : 'curtain');
              }}
            >
              {labels.curtain}
            </button>
            <button type="button" data-testid="foto-enter" disabled={developing} onClick={() => {
              if (stageRef.current) stageRef.current.enter();
              else {
                if (loadScene) setScene('still');
                setStill('street');
                onEntered();
              }
            }}>
              {labels.sit}
            </button>
            <button
              type="button"
              data-testid="foto-xray"
              aria-pressed={xray}
              disabled={developing}
              onClick={() => {
                if (stageRef.current) stageRef.current.toggleXray();
                else setStill(xray ? 'curtain' : 'xray');
              }}
            >
              {labels.xray}
            </button>
            {ready ? (
              <button
                type="button"
                data-testid="foto-spin"
                aria-pressed={state.spin}
                disabled={developing}
                onClick={() => stageRef.current?.toggleSpin()}
              >
                {labels.spin}
              </button>
            ) : scene !== 'unsupported' && (
              <button type="button" disabled={loadScene} onClick={() => setScene('loading')}>
                {loadScene ? '3D…' : '3D'}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
