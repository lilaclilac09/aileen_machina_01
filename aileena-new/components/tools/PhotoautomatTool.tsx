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
  PHOTO_FILTERS,
  SHOT_COUNT,
  SHOT_CLOCK_SPEED,
  SWIPE_COMMIT,
  analyzeFrameForBooth,
  applyFilmStill,
  applyPhotoFilter,
  attachCameraStream,
  captureFrame,
  composeSheet,
  computeFrameMotion,
  detectDeviceKind,
  downloadCanvas,
  downsampleLuma,
  listCameras,
  requestUserCamera,
  simulationFrame,
  squareCrop,
  type CameraChoice,
  type DeviceKind,
  type FrameAnalysis,
  type PhotoFilterId,
} from '../../lib/tools/photoautomat';
import { flashTimesMs } from '../../lib/tools/photoautomatData';
import { paintCabinInterior } from '../../lib/tools/photoautomatPaint';
import { createBoothSound, type BoothSoundEngine } from '../../lib/tools/photoautomatSound';
import type { BoothStageHandle } from '../../lib/tools/photoautomatStage';
import './photoautomat.css';

const PhotoautomatStage = dynamic(() => import('./PhotoautomatStage'), { ssr: false });

type Phase = 'outside' | 'idle' | 'ready' | 'armed' | 'count' | 'flash' | 'develop' | 'print' | 'blocked';
type CatWatchState = 'idle' | 'loading' | 'scanning' | 'motion' | 'locked';
type CatBox = { x: number; y: number; w: number; h: number; score: number };

type CocoModel = {
  detect: (input: HTMLCanvasElement | HTMLVideoElement) => Promise<
    Array<{ class: string; score: number; bbox: [number, number, number, number] }>
  >;
};

let cachedCatModelPromise: Promise<CocoModel> | null = null;

async function loadCatDetector(): Promise<CocoModel> {
  if (!cachedCatModelPromise) {
    cachedCatModelPromise = (async () => {
      const [cocoSsd] = await Promise.all([
        import('@tensorflow-models/coco-ssd'),
        import('@tensorflow/tfjs'), // peer backend — loaded for side effects
      ]);
      return cocoSsd.load({ base: 'lite_mobilenet_v2' }) as Promise<CocoModel>;
    })().catch((err) => {
      cachedCatModelPromise = null;
      throw err;
    });
  }
  return cachedCatModelPromise;
}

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
  const soundRef = useRef<BoothSoundEngine | null>(null);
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
  const [soundOn, setSoundOn] = useState(true);
  const [filter, setFilter] = useState<PhotoFilterId>('bw');
  const filterRef = useRef<PhotoFilterId>('bw');
  const prevFilterRef = useRef<PhotoFilterId>('bw');
  const [device, setDevice] = useState<DeviceKind>('macbook');
  const deviceRef = useRef<DeviceKind>('macbook');
  const betaRef = useRef<number | null>(null);
  const [analysis, setAnalysis] = useState<FrameAnalysis | null>(null);
  const [catMode, setCatMode] = useState(false);
  const [catState, setCatState] = useState<CatWatchState>('idle');
  const [catBox, setCatBox] = useState<CatBox | null>(null);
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
    setDevice(detectDeviceKind());
    const engine = createBoothSound();
    soundRef.current = engine;
    liveRef.current = true;
    return () => {
      liveRef.current = false;
      stopStream();
      engine.dispose();
      soundRef.current = null;
    };
  }, [stopStream]);

  useEffect(() => {
    catModeRef.current = catMode;
  }, [catMode]);

  useEffect(() => {
    filterRef.current = filter;
  }, [filter]);

  useEffect(() => {
    deviceRef.current = device;
  }, [device]);

  // Read real phone tilt (beta) when in phone mode if supported by the browser.
  useEffect(() => {
    if (device !== 'phone' || typeof window === 'undefined') {
      betaRef.current = null;
      return;
    }
    const onOrient = (event: DeviceOrientationEvent) => {
      if (typeof event.beta === 'number' && Number.isFinite(event.beta)) {
        betaRef.current = event.beta;
      }
    };
    window.addEventListener('deviceorientation', onOrient);
    return () => window.removeEventListener('deviceorientation', onOrient);
  }, [device]);

  const onStreet = phase === 'outside' || phase === 'develop' || (street && phase === 'print');

  useEffect(() => {
    const engine = soundRef.current;
    if (!engine) return;
    engine.setEnabled(soundOn);
    engine.setAmbience(!soundOn ? 'off' : onStreet ? 'street' : 'cabin');
  }, [soundOn, onStreet]);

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
    let lastAnalyze = 0;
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
            if (now - lastAnalyze > 280) {
              lastAnalyze = now;
              setAnalysis(
                analyzeFrameForBooth(
                  image.data,
                  side,
                  side,
                  deviceRef.current,
                  betaRef.current,
                  catModeRef.current,
                ),
              );
            }
            const activeFilter = filterRef.current;
            if (activeFilter === 'bw') applyFilmStill(image.data, side, side);
            else applyPhotoFilter(image.data, side, side, activeFilter);
            ctx.putImageData(image, 0, 0);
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
    soundRef.current?.unlock();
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
      const activeFilter = filterRef.current;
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
          soundRef.current?.playTick(beat);
          if (mode === 'simulate') showFrame(simulationFrame(n, (beat - 2) * 0.35, 640, activeFilter));
        }
        await until(flashes[n]);
        if (!liveRef.current) return;
        setCount(null);
        setPhase('flash');
        soundRef.current?.playFlash();
        await new Promise((r) => window.setTimeout(r, FLASH_MS));
        const frame =
          mode === 'simulate'
            ? simulationFrame(n, 0, 720, activeFilter)
            : captureFrame(video!, activeFilter);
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
        soundRef.current?.playDevelop();
        await stage.develop(sheet, DEVELOP_WALL_MS);
      }
      const blob = await new Promise<Blob | null>((resolve) => sheet.toBlob(resolve, 'image/png'));
      if (!blob || !liveRef.current) return;
      setSheetUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(blob);
      });
      soundRef.current?.playStripDrop();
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
    soundRef.current?.playSwipe();
    setDrag(1);
    setPhase('armed');
    await runSequence('camera');
  }, [runSequence]);

  const startSimulation = useCallback(async () => {
    soundRef.current?.unlock();
    soundRef.current?.playSwipe();
    setPhase('armed');
    await runSequence('simulate');
  }, [runSequence]);

  function onToggleCatMode() {
    soundRef.current?.unlock();
    const next = !catMode;
    setCatMode(next);
    if (next) {
      if (filter !== 'infrared') prevFilterRef.current = filter;
      setFilter('infrared');
      if (phase === 'idle' || phase === 'blocked') {
        void openCamera();
      }
    } else {
      setCatBox(null);
      setCatState('idle');
      if (filter === 'infrared') setFilter(prevFilterRef.current);
    }
  }

  // IR Cat Camera mode: sequential COCO-SSD cat detection on a dedicated 320x320 canvas
  // (avoids overlapping inferences and hidden-video WebKit stalls). Falls back to real IR motion detection if offline.
  useEffect(() => {
    if (!catMode || phase !== 'ready' || !live) {
      setCatState('idle');
      setCatBox(null);
      return;
    }
    let cancelled = false;
    const detectSide = 320;
    const detectCanvas = document.createElement('canvas');
    detectCanvas.width = detectSide;
    detectCanvas.height = detectSide;
    const detectCtx = detectCanvas.getContext('2d', { willReadFrequently: true });

    const drawSourceFrame = (): boolean => {
      const video = videoRef.current;
      if (!video || !detectCtx || video.readyState < 2 || video.videoWidth === 0) return false;
      const crop = squareCrop(video.videoWidth, video.videoHeight);
      detectCtx.save();
      detectCtx.translate(detectSide, 0);
      detectCtx.scale(-1, 1);
      detectCtx.drawImage(video, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, detectSide, detectSide);
      detectCtx.restore();
      return true;
    };

    const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

    void (async () => {
      setCatState('loading');
      let model: CocoModel | null = null;
      try {
        model = await loadCatDetector();
      } catch {
        model = null;
      }
      if (cancelled) return;

      if (model) {
        setCatState('scanning');
        let hits = 0;
        while (!cancelled && liveRef.current && catModeRef.current) {
          if (drawSourceFrame()) {
            try {
              const preds = await model.detect(detectCanvas);
              if (cancelled) return;
              const bestCat = preds
                .filter((p) => p.class === 'cat' && p.score >= 0.35)
                .sort((a, b) => b.score - a.score)[0];
              if (bestCat) {
                const [bx, by, bw, bh] = bestCat.bbox;
                setCatBox({
                  x: Math.max(0, Math.min(1, bx / detectSide)),
                  y: Math.max(0, Math.min(1, by / detectSide)),
                  w: Math.max(0.08, Math.min(1, bw / detectSide)),
                  h: Math.max(0.08, Math.min(1, bh / detectSide)),
                  score: bestCat.score,
                });
                hits += 1;
                if (hits >= 2) {
                  setCatState('locked');
                  soundRef.current?.playCatLock();
                  await sleep(360);
                  if (!cancelled && liveRef.current) void startBooth();
                  return;
                }
              } else {
                hits = 0;
                setCatBox(null);
              }
            } catch {
              /* skip transient frame error */
            }
          }
          await sleep(320);
        }
      } else {
        // Honest fallback when TFJS CDN is unreachable: real pixel-diff IR motion sensor
        setCatState('motion');
        let prevLuma: Uint8Array | null = null;
        let warmup = 0;
        let motionHits = 0;
        while (!cancelled && liveRef.current && catModeRef.current) {
          if (drawSourceFrame() && detectCtx) {
            const img = detectCtx.getImageData(0, 0, detectSide, detectSide);
            const cur = downsampleLuma(img.data, detectSide, detectSide, 32);
            if (prevLuma && warmup >= 2) {
              const delta = computeFrameMotion(prevLuma, cur, 24);
              if (delta >= 0.065) {
                motionHits += 1;
                if (motionHits >= 2) {
                  setCatState('locked');
                  soundRef.current?.playCatLock();
                  await sleep(320);
                  if (!cancelled && liveRef.current) void startBooth();
                  return;
                }
              } else {
                motionHits = 0;
              }
            } else {
              warmup += 1;
            }
            prevLuma = cur;
          }
          await sleep(350);
        }
      }
    })();

    return () => {
      cancelled = true;
      setCatBox(null);
      setCatState('idle');
    };
  }, [phase, catMode, live, startBooth]);

  function pointerPos(clientX: number) {
    const slot = slotRef.current;
    if (!slot) return 0;
    const rect = slot.getBoundingClientRect();
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  }

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (phase !== 'ready') return;
    soundRef.current?.unlock();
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
    setAnalysis(null);
    setCatBox(null);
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

  const angleTip = !analysis
    ? device === 'macbook'
      ? tx.angleMacCloseLid
      : tx.anglePhoneTiltDown
    : analysis.angleStatus === 'good'
      ? tx.angleGood
      : analysis.angleStatus === 'too_dark'
        ? tx.angleDark
        : analysis.angleStatus === 'backlit'
          ? tx.angleBacklit
          : analysis.angleStatus === 'tilt_down'
            ? device === 'macbook'
              ? tx.angleMacCloseLid
              : tx.anglePhoneTiltDown
            : device === 'macbook'
              ? tx.angleMacRaise
              : tx.anglePhoneLift;

  const filterLabels: Record<PhotoFilterId, string> = {
    bw: tx.filterBw,
    warm: tx.filterWarm,
    soft: tx.filterSoft,
    highkey: tx.filterHighkey,
    infrared: tx.filterInfrared,
  };

  const catWatchLabel =
    catState === 'loading'
      ? tx.catLoading
      : catState === 'motion'
        ? tx.catMotionFallback
        : catState === 'locked'
          ? tx.catLocked
          : catState === 'scanning'
            ? tx.waitCat
            : null;

  return (
    <div
      className="foto-root"
      data-testid="foto-root"
      data-phase={phase}
      data-live={live ? 'yes' : 'no'}
      data-filter={filter}
      data-cat-mode={catMode ? 'on' : 'off'}
    >
      <ScrollUnlock />
      <div className="foto-top">
        <Link href="/tools" className="foto-back">
          {tx.backToTools}
        </Link>
        <div className="foto-top-right">
          <button
            type="button"
            className={`foto-sound${soundOn ? ' is-on' : ''}`}
            data-testid="foto-sound"
            aria-pressed={soundOn}
            onClick={() => setSoundOn((now) => !now)}
          >
            {soundOn ? tx.soundOn : tx.soundOff}
          </button>
          {canLeave ? (
            <button type="button" className="foto-out" data-testid="foto-out" onClick={leaveCabin}>
              {tx.outside}
            </button>
          ) : (
            <span className="foto-tag">{tx.tag}</span>
          )}
        </div>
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
          onCurtain={() => {
            soundRef.current?.unlock();
            soundRef.current?.playCurtain();
          }}
          onEntered={() => {
            soundRef.current?.unlock();
            setPhase('idle');
          }}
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
          className={`foto-cabin${catMode ? ' is-ir' : ''}`}
          data-testid="foto-cabin"
          style={{ backgroundImage: `url(${cabinWall})` }}
        >
          <div className={`foto-glass${catMode ? ' is-ir' : ''}`}>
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
            {live && phase === 'ready' && !catMode ? (
              <div
                className={`foto-guide-overlay${analysis?.angleStatus === 'good' ? ' is-good' : ''}`}
                aria-hidden="true"
              >
                <span className="foto-eyeline" />
              </div>
            ) : null}
            {catMode ? (
              <div className="foto-ir-hud" data-testid="foto-ir-hud" aria-hidden="true">
                <span className="foto-ir-rec">
                  <i className="foto-ir-dot" />
                  IR-CAM · AUTO
                </span>
                <span className="foto-ir-cross" />
                {catBox ? (
                  <div
                    className="foto-ir-box"
                    style={{
                      left: `${catBox.x * 100}%`,
                      top: `${catBox.y * 100}%`,
                      width: `${catBox.w * 100}%`,
                      height: `${catBox.h * 100}%`,
                    }}
                  >
                    <span className="foto-ir-tag">CAT {Math.round(catBox.score * 100)}%</span>
                  </div>
                ) : null}
              </div>
            ) : null}
            {count != null ? <div className="foto-count">{count}</div> : null}
          </div>
          <button
            type="button"
            className={`foto-cat${catMode ? ' is-on' : ''}`}
            data-testid="foto-cat-toggle"
            aria-pressed={catMode}
            onClick={onToggleCatMode}
          >
            {tx.catMode}
          </button>
          {catWatchLabel ? (
            <div
              className={`foto-cat-watch is-live${catState === 'locked' ? ' is-locked' : ''}`}
              data-testid="foto-cat-watch"
              role="status"
            >
              {catWatchLabel}
            </div>
          ) : null}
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
          {!shooting && (phase === 'idle' || phase === 'ready' || phase === 'blocked') ? (
            <div className="foto-dock" data-testid="foto-dock">
              <div className="foto-angle-row">
                <div className="foto-device-switch" role="group" aria-label="device angle">
                  <button
                    type="button"
                    className={device === 'macbook' ? 'is-on' : undefined}
                    data-testid="foto-device-macbook"
                    aria-pressed={device === 'macbook'}
                    onClick={() => setDevice('macbook')}
                  >
                    {tx.deviceMac}
                  </button>
                  <button
                    type="button"
                    className={device === 'phone' ? 'is-on' : undefined}
                    data-testid="foto-device-phone"
                    aria-pressed={device === 'phone'}
                    onClick={() => setDevice('phone')}
                  >
                    {tx.devicePhone}
                  </button>
                </div>
                <span
                  className={`foto-angle-tip${analysis?.angleStatus === 'good' ? ' is-good' : ''}`}
                  data-testid="foto-angle-tip"
                >
                  {angleTip}
                </span>
              </div>
              <div className="foto-filters" role="group" aria-label="filters" data-testid="foto-filters">
                {PHOTO_FILTERS.map((id) => {
                  const isBest = analysis?.recommendedFilter === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`foto-filter-btn${filter === id ? ' is-on' : ''}${isBest ? ' is-best' : ''}`}
                      data-testid={`foto-filter-${id}`}
                      aria-pressed={filter === id}
                      onClick={() => {
                        soundRef.current?.unlock();
                        setFilter(id);
                      }}
                    >
                      <span>{filterLabels[id]}</span>
                      {isBest ? <em className="foto-best-dot">{tx.bestTag}</em> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
