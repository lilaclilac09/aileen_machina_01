'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import ScrollUnlock from '../../app/blog/ScrollUnlock';
import { useLanguage } from '../LanguageProvider';
import { t } from '../../lib/translations';
import {
  COUNT_BEAT_MS,
  DEVELOP_WALL_MS,
  FLASH_MS,
  SHOT_COUNT,
  SHOT_CLOCK_SPEED,
  SWIPE_COMMIT,
  attachCameraStream,
  captureFrame,
  applySoftFocus,
  composeSheet,
  downloadCanvas,
  listCameras,
  requestUserCamera,
  type CameraChoice,
  simulationFrame,
  squareCrop,
  applyFilmStill,
} from '../../lib/tools/photoautomat';
import { flashTimesMs } from '../../lib/tools/photoautomatData';
import { paintCabinInterior } from '../../lib/tools/photoautomatPaint';
import type { BoothStageHandle } from '../../lib/tools/photoautomatStage';
import './photoautomat.css';

const PhotoautomatStage = dynamic(() => import('./PhotoautomatStage'), { ssr: false });

type Phase = 'outside' | 'idle' | 'ready' | 'armed' | 'count' | 'flash' | 'develop' | 'print' | 'blocked';

function AllowPrompt({
  template,
  allow,
}: {
  template: string;
  allow: string;
}) {
  const mark = '{allow}';
  const at = template.indexOf(mark);
  const before = at === -1 ? template : template.slice(0, at);
  const after = at === -1 ? '' : template.slice(at + mark.length);
  return (
    <span className="foto-sit-copy">
      {before}
      <em className="foto-sit-allow">{allow}</em>
      {after}
    </span>
  );
}

function VibrateSign() {
  return (
    <svg
      className="foto-vibrate"
      data-testid="foto-vibrate"
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="18" y="8" width="12" height="32" rx="2.4" />
      <path d="M13 16c-2.4 2.8-2.4 13.2 0 16" />
      <path d="M8 12c-4 4.6-4 19.4 0 24" />
      <path d="M35 16c2.4 2.8 2.4 13.2 0 16" />
      <path d="M40 12c4 4.6 4 19.4 0 24" />
    </svg>
  );
}

export default function PhotoautomatTool() {
  const { language } = useLanguage();
  const tx = t[language].tools.photoAutomat;
  const videoRef = useRef<HTMLVideoElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const framesRef = useRef<HTMLCanvasElement[]>([]);
  const dragRef = useRef(false);
  const dragValueRef = useRef(0);
  const liveRef = useRef(true);
  const gradedOnce = useRef(false);
  const stageRef = useRef<BoothStageHandle | null>(null);
  const [cameras, setCameras] = useState<CameraChoice[]>([]);
  const [cameraId, setCameraId] = useState<string | null>(null);
  const [street, setStreet] = useState(true);
  const [phase, setPhase] = useState<Phase>('outside');
  const [drag, setDrag] = useState(0);
  const [count, setCount] = useState<number | null>(null);
  const [shots, setShots] = useState(0);
  const [live, setLive] = useState(false);
  const [graded, setGraded] = useState(false);
  const [sheetUrl, setSheetUrl] = useState<string | null>(null);
  const [catMode, setCatMode] = useState(false);
  const [catWatch, setCatWatch] = useState(false);
  const [softFocus, setSoftFocus] = useState(true); // soft focus on by default
  const softFocusRef = useRef(true);
  const catModeRef = useRef(false);
  const allowRef = useRef<HTMLButtonElement>(null);
  const [cabinWall, setCabinWall] = useState('/tools/photoautomat/interior.jpg');

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const showFrame = useCallback((frame: HTMLCanvasElement) => {
    const preview = previewRef.current;
    const ctx = preview?.getContext('2d');
    if (!preview || !ctx) return;
    if (preview.width !== frame.width || preview.height !== frame.height) {
      preview.width = frame.width;
      preview.height = frame.height;
    }
    ctx.drawImage(frame, 0, 0);
    if (!gradedOnce.current) {
      gradedOnce.current = true;
      setGraded(true);
    }
  }, []);

  useEffect(() => {
    liveRef.current = true;
    return () => {
      liveRef.current = false;
      stopStream();
    };
  }, [stopStream]);

  useEffect(() => {
    catModeRef.current = catMode;
  }, [catMode]);

  useEffect(() => {
    softFocusRef.current = softFocus;
  }, [softFocus]);

  useEffect(() => {
    if (phase === 'idle' || phase === 'blocked') allowRef.current?.focus();
  }, [phase]);

  useEffect(() => {
    try {
      setCabinWall(paintCabinInterior().toDataURL('image/jpeg', 0.9));
    } catch {
      /* keep the still */
    }
  }, []);

  useEffect(() => {
    if (!live) return;
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      if (now - last > 48) {
        last = now;
        const video = videoRef.current;
        const preview = previewRef.current;
        if (video && preview && video.readyState >= 2 && video.videoWidth > 0) {
          const crop = squareCrop(video.videoWidth, video.videoHeight);
          const side = 320;
          if (preview.width !== side || preview.height !== side) {
            preview.width = side;
            preview.height = side;
          }
          const ctx = preview.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.save();
            ctx.translate(side, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(video, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, side, side);
            ctx.restore();
            const image = ctx.getImageData(0, 0, side, side);
            applyFilmStill(image.data, side, side);
            ctx.putImageData(image, 0, 0);
            if (softFocusRef.current) applySoftFocus(ctx, side, side);
            if (!gradedOnce.current) {
              gradedOnce.current = true;
              setGraded(true);
            }
          }
        }
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [live]);

  const openCamera = useCallback(async (deviceId?: string) => {
    if (streamRef.current && !deviceId) return streamRef.current;
    try {
      const stream = await requestUserCamera(deviceId);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = stream;
      const video = videoRef.current;
      if (video) await attachCameraStream(video, stream);
      setCameraId(stream.getVideoTracks()[0]?.getSettings().deviceId ?? deviceId ?? null);
      setCameras(await listCameras());
      setLive(true);
      setPhase('ready');
      return stream;
    } catch {
      setPhase('blocked');
      setLive(false);
      return null;
    }
  }, []);

  /** Steps to the next camera the browser can see: phone back camera, USB webcam, capture card. */
  async function nextCamera() {
    if (cameras.length < 2) return;
    const at = cameras.findIndex((camera) => camera.deviceId === cameraId);
    await openCamera(cameras[(at + 1) % cameras.length].deviceId);
  }

  async function onAllow() {
    await openCamera();
  }

  const runningRef = useRef(false);

  const runSequence = useCallback(async (mode: 'camera' | 'simulate') => {
    if (runningRef.current) return;
    const video = videoRef.current;
    if (mode === 'camera' && !video) return;
    runningRef.current = true;
    try {
      framesRef.current = [];
      setShots(0);
      const flashes = flashTimesMs(SHOT_COUNT);
      const started = performance.now();
      const until = (ms: number) =>
        new Promise((r) => window.setTimeout(r, Math.max(0, started + ms / SHOT_CLOCK_SPEED - performance.now())));
      for (let n = 0; n < SHOT_COUNT && liveRef.current; n += 1) {
        for (const beat of [3, 2, 1]) {
          await until(flashes[n] - beat * COUNT_BEAT_MS);
          if (!liveRef.current) return;
          setPhase('count');
          setCount(beat);
          if (mode === 'simulate') showFrame(simulationFrame(n, (beat - 2) * 0.35, 640, { soft: softFocusRef.current }));
        }
        await until(flashes[n]);
        if (!liveRef.current) return;
        setCount(null);
        setPhase('flash');
        await new Promise((r) => window.setTimeout(r, FLASH_MS));
        const frame =
          mode === 'simulate'
            ? simulationFrame(n, 0, 720, { soft: softFocusRef.current })
            : captureFrame(video!, { soft: softFocusRef.current });
        framesRef.current.push(frame);
        if (mode === 'simulate') showFrame(frame);
        setShots(n + 1);
        setPhase('armed');
      }
      if (!liveRef.current) return;
      const sheet = composeSheet(framesRef.current);
      setLive(false);
      stopStream();
      const stage = stageRef.current;
      if (stage) {
        setPhase('develop');
        await stage.develop(sheet, DEVELOP_WALL_MS);
      }
      const blob = await new Promise<Blob | null>((resolve) => sheet.toBlob(resolve, 'image/png'));
      if (!blob || !liveRef.current) return;
      setSheetUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(blob);
      });
      setPhase('print');
    } finally {
      runningRef.current = false;
    }
  }, [showFrame, stopStream]);

  const startBooth = useCallback(async () => {
    if (!streamRef.current) {
      setDrag(0);
      return;
    }
    setDrag(1);
    setPhase('armed');
    await runSequence('camera');
  }, [runSequence]);

  const startSimulation = useCallback(async () => {
    setPhase('armed');
    await runSequence('simulate');
  }, [runSequence]);

  // Cat mode: the cat is the photographer — watch for one and fire the 4-shot burst.
  useEffect(() => {
    if (!catMode || phase !== 'ready') return;
    let cancelled = false;
    let interval: number | undefined;
    let hits = 0;
    const video = videoRef.current;
    if (!video) return;
    void (async () => {
      try {
        const [cocoSsd] = await Promise.all([
          import('@tensorflow-models/coco-ssd'),
          import('@tensorflow/tfjs'), // peer backend — loaded for side effects
        ]);
        if (cancelled) return;
        const model = await cocoSsd.load({ base: 'lite_mobilenet_v2' });
        if (cancelled) return;
        setCatWatch(true);
        interval = window.setInterval(() => {
          void model.detect(video).then((preds) => {
            if (cancelled) return;
            if (preds.some((p) => p.class === 'cat' && p.score > 0.5)) {
              hits += 1;
              if (hits >= 2) {
                window.clearInterval(interval);
                void startBooth();
              }
            } else {
              hits = 0;
            }
          });
        }, 400);
      } catch {
        // model failed to load (offline etc.) — fall back to one auto-burst so the mode still works
        if (!cancelled) window.setTimeout(() => void startBooth(), 1500);
      }
    })();
    return () => {
      cancelled = true;
      if (interval) window.clearInterval(interval);
      setCatWatch(false);
    };
  }, [phase, catMode, startBooth]);

  function pointerPos(clientX: number) {
    const slot = slotRef.current;
    if (!slot) return 0;
    const rect = slot.getBoundingClientRect();
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  }

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (phase !== 'ready') return;
    dragRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    const next = pointerPos(event.clientX);
    dragValueRef.current = next;
    setDrag(next);
  }

  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    if (!dragRef.current) return;
    const next = pointerPos(event.clientX);
    dragValueRef.current = next;
    setDrag(next);
  }

  function onPointerUp() {
    if (!dragRef.current) return;
    dragRef.current = false;
    if (dragValueRef.current >= SWIPE_COMMIT) void startBooth();
    else {
      dragValueRef.current = 0;
      setDrag(0);
    }
  }

  async function onDownload() {
    if (!sheetUrl) return;
    const image = new Image();
    image.src = sheetUrl;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(image, 0, 0);
    await downloadCanvas(canvas, 'photoautomat-strip.png');
  }

  function leaveCabin() {
    framesRef.current = [];
    setShots(0);
    setCount(null);
    setDrag(0);
    setLive(false);
    gradedOnce.current = false;
    setGraded(false);
    stopStream();
    stageRef.current?.reset();
    setPhase(stageRef.current ? 'outside' : 'idle');
  }

  function onAgain() {
    leaveCabin();
    setSheetUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }

  const shooting = phase === 'count' || phase === 'flash' || phase === 'armed';
  const onStreet = phase === 'outside' || phase === 'develop' || (street && phase === 'print');
  const canLeave = street && (phase === 'idle' || phase === 'ready' || phase === 'blocked');
  const status =
    phase === 'blocked'
      ? tx.blocked
      : shooting
          ? tx.shooting
          : phase === 'print'
            ? tx.take
            : phase === 'ready'
              ? tx.swipe
              : tx.allow;

  return (
    <div className="foto-root" data-testid="foto-root" data-phase={phase} data-live={live ? 'yes' : 'no'}>
      <ScrollUnlock />
      <div className="foto-top">
        <Link href="/tools" className="foto-back">
          {tx.backToTools}
        </Link>
        {canLeave ? (
          <button type="button" className="foto-out" data-testid="foto-out" onClick={leaveCabin}>
            {tx.outside}
          </button>
        ) : (
          <span className="foto-tag">{tx.tag}</span>
        )}
      </div>

      {street ? (
        <PhotoautomatStage
          hidden={!onStreet}
          labels={tx}
          speed={SHOT_CLOCK_SPEED}
          onReady={(stage) => {
            stageRef.current = stage;
          }}
          onUnsupported={() => {
            setStreet(false);
            setPhase((now) => (now === 'outside' ? 'idle' : now));
          }}
          onEntered={() => setPhase('idle')}
          onSave={() => void onDownload()}
          onAgain={onAgain}
        />
      ) : null}
      {onStreet ? null : phase === 'print' && sheetUrl ? (
        <div className="foto-print" data-testid="foto-print">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="foto-sheet" src={sheetUrl} alt="" />
          <div className="foto-actions">
            <button type="button" data-testid="foto-download" onClick={() => void onDownload()}>
              {tx.download}
            </button>
            <button type="button" data-testid="foto-again" onClick={onAgain}>
              {tx.again}
            </button>
          </div>
        </div>
      ) : (
        <div
          className="foto-cabin"
          data-testid="foto-cabin"
          style={{ backgroundImage: `url(${cabinWall})` }}
        >
          <div className="foto-glass">
            <video
              ref={videoRef}
              className={`foto-video${live && !graded ? ' is-live' : ''}`}
              muted
              playsInline
              autoPlay
              data-testid="foto-video"
              data-live={live ? 'yes' : 'no'}
            />
            <canvas
              ref={previewRef}
              className={`foto-preview${graded ? ' is-on' : ''}`}
              data-testid="foto-preview"
            />
            {count != null ? <div className="foto-count">{count}</div> : null}
          </div>
          <button
            type="button"
            className={`foto-cat${catMode ? ' is-on' : ''}`}
            data-testid="foto-cat-toggle"
            aria-pressed={catMode}
            onClick={() => setCatMode((now) => !now)}
          >
            {tx.catMode}
          </button>
          <button
            type="button"
            className={`foto-soft${softFocus ? ' is-on' : ''}`}
            data-testid="foto-soft-toggle"
            aria-pressed={softFocus}
            onClick={() => setSoftFocus((now) => !now)}
          >
            {tx.softFocus}
          </button>
          {catWatch ? <div className="foto-cat-watch is-live" role="status">{tx.waitCat}</div> : null}
          {phase === 'idle' || phase === 'blocked' ? (
            <div className="foto-sit" data-testid="foto-sit" role="dialog" aria-modal="true" aria-label={tx.allow}>
              <button
                ref={allowRef}
                type="button"
                className={`foto-allow${phase === 'blocked' ? ' is-blocked' : ''}`}
                data-testid="foto-allow"
                aria-label={tx.pressHere.replace('{allow}', tx.allow)}
                onClick={() => {
                  void onAllow();
                }}
              >
                <VibrateSign />
                {phase === 'blocked' ? (
                  <span className="foto-sit-blocked" role="alert">
                    {tx.blocked}
                  </span>
                ) : null}
                <AllowPrompt template={tx.pressHere} allow={tx.allow} />
              </button>
              <button
                type="button"
                className="foto-sim"
                data-testid="foto-simulate"
                onClick={() => {
                  void startSimulation();
                }}
              >
                {tx.simulate}
              </button>
            </div>
          ) : null}
          {phase === 'ready' && cameras.length > 1 ? (
            <button type="button" className="foto-lens" data-testid="foto-lens" onClick={() => void nextCamera()}>
              {tx.lens} {cameras.findIndex((camera) => camera.deviceId === cameraId) + 1}/{cameras.length} ·{' '}
              {cameras.find((camera) => camera.deviceId === cameraId)?.label ?? ''}
            </button>
          ) : null}
          <div className={`foto-flash${phase === 'flash' ? ' is-on' : ''}`} />
          {shooting ? (
            <p className="foto-status" data-testid="foto-status">
              {status}
              {shots ? ` · ${shots}/${SHOT_COUNT}` : ''}
            </p>
          ) : null}
          {live ? (
            <div ref={slotRef} className="foto-slot" data-testid="foto-slot">
              <button
                type="button"
                className="foto-card"
                data-testid="foto-card"
                style={{ transform: `translateX(${Math.round(drag * 108)}%)` }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                disabled={phase !== 'ready'}
              >
                {tx.swipe}
              </button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
