'use client';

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
  analyzeFrameForBooth,
  applyFilmStill,
  applyPhotoFilter,
  attachCameraStream,
  captureFrame,
  composeDoubleExposure,
  composeLenticularSheet,
  composeSheet,
  createCatJumpCamera,
  detectDeviceKind,
  downloadCanvas,
  lenticularFrameIndex,
  listCameras,
  paintPurikura,
  printFrame,
  requestUserCamera,
  simulationFrame,
  cameraCrop,
  type CameraChoice,
  type CatJumpCamera,
  type DeviceKind,
  type FrameAnalysis,
  type PhotoFilterId,
  type PrintFormat,
  type StripLayout,
} from '../../lib/tools/photoautomat';
import { flashTimesMs } from '../../lib/tools/photoautomatData';
import { detectFaces, loadFaceDetector, shapeFaces, type Face } from '../../lib/tools/photoautomatFaces';
import {
  encodeStripForMoodboard,
  fetchMoodboardStrips,
  pinStripToMoodboard,
  type MoodboardStrip,
} from '../../lib/tools/photoautomatMoodboard';
import type { BoothStageHandle } from '../../lib/tools/photoautomatStage';
import PhotoautomatStage from './PhotoautomatStage';
import StripJewels from './StripJewels';
import { catSample, decorate, type Design } from '../../lib/tools/photoautomatGems';
import PhotoautomatShare, { FileIcon, Ribbon, type PhotoExport } from './PhotoautomatShare';
import './photoautomat.css';

type Phase = 'outside' | 'idle' | 'ready' | 'armed' | 'count' | 'flash' | 'develop' | 'print' | 'blocked';
type CatWatchState = 'idle' | 'detected' | 'locked';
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

type BoothSample = { design: Design; url: string };
type Shot = { raw: HTMLCanvasElement; faces?: Face[] };

async function locateSitters(shots: Shot[]) {
  if (shots.every(shot => shot.faces)) return;
  // A slow model download must never hold up the strip indefinitely.
  const model = await Promise.race([
    loadFaceDetector(),
    new Promise<null>(resolve => window.setTimeout(() => resolve(null), 3000)),
  ]);
  if (!model) return;
  for (const shot of shots) {
    shot.faces ??= await detectFaces(model, shot.raw);
  }
}

function boothSample(design: Design): BoothSample {
  return { design, url: encodeStripForMoodboard(decorate(design), 192) };
}

export default function PhotoautomatTool() {
  const { language } = useLanguage();
  const tx = t[language].tools.photoAutomat;
  const videoRef = useRef<HTMLVideoElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const framesRef = useRef<Shot[]>([]);
  const [locating, setLocating] = useState(false);
  const dragRef = useRef(false);
  const dragValueRef = useRef(0);
  const liveRef = useRef(true);
  const gradedOnce = useRef(false);
  const stageRef = useRef<BoothStageHandle | null>(null);
  const [cameras, setCameras] = useState<CameraChoice[]>([]);
  const [cameraId, setCameraId] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>('outside');
  const [drag, setDrag] = useState(0);
  const [count, setCount] = useState<number | null>(null);
  const [shots, setShots] = useState(0);
  const [live, setLive] = useState(false);
  const [graded, setGraded] = useState(false);
  const [sheetUrl, setSheetUrl] = useState<string | null>(null);
  const [doubleUrl, setDoubleUrl] = useState<string | null>(null);
  const [frameUrls, setFrameUrls] = useState<string[]>([]);
  const [printFormat, setPrintFormat] = useState<PrintFormat>('strip');
  const [layout, setLayout] = useState<StripLayout>('vertical');
  const layoutRef = useRef<StripLayout>('vertical');
  const [lenticularTilt, setLenticularTilt] = useState(-0.65);
  const lastDoubleRef = useRef<HTMLCanvasElement | null>(null);
  const lastLenticularRef = useRef<HTMLCanvasElement | null>(null);
  const [choice, setChoice] = useState<'auto' | PhotoFilterId>('auto');
  const [autoFilter, setAutoFilter] = useState<PhotoFilterId>('bw');
  const [catAuto, setCatAuto] = useState(true);
  const [device, setDevice] = useState<DeviceKind>('macbook');
  const deviceRef = useRef<DeviceKind>('macbook');
  const betaRef = useRef<number | null>(null);
  const [analysis, setAnalysis] = useState<FrameAnalysis | null>(null);
  const [catMode, setCatMode] = useState(false);
  const filter = choice === 'auto' ? (catMode ? 'bw' : autoFilter) : choice;
  const filterRef = useRef<PhotoFilterId>(filter);
  const runningRef = useRef(false);
  const [catState, setCatState] = useState<CatWatchState>('idle');
  const [catBox, setCatBox] = useState<CatBox | null>(null);
  const catModeRef = useRef(false);
  const [catSim, setCatSim] = useState(false);
  const [catSimJumped, setCatSimJumped] = useState(false);
  const catSimRef = useRef<CatJumpCamera | null>(null);
  const cameraRequest = useRef(0);
  const [moodboardStrips, setMoodboardStrips] = useState<MoodboardStrip[]>([]);
  const [editing, setEditing] = useState(false);
  const [sharing, setSharing] = useState<PhotoExport | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [pins, setPins] = useState<string[]>([]);
  const printDialog = useRef<HTMLDialogElement>(null);
  const printKey = `${printFormat}:${filter}:${layout}`;
  const pinned = pins.includes(printKey);
  const lastSheetRef = useRef<HTMLCanvasElement | null>(null);
  const printDesign = useRef<Design | null>(null);
  const [editor, setEditor] = useState<Design | null>(null);
  const [sample, setSample] = useState<BoothSample | null>(null);
  const [display, setDisplay] = useState<BoothSample | null>(null);

  useEffect(() => {
    const cat = new Image();
    cat.onload = () => {
      setSample(boothSample(catSample(cat)));
    };
    cat.src = '/tools/photoautomat/cat-sim.jpg';
    return () => { cat.onload = null; };
  }, []);
  const lastWasCatRef = useRef(false);
  const allowRef = useRef<HTMLButtonElement>(null);

  const stopStream = useCallback(() => {
    cameraRequest.current++;
    catSimRef.current?.dispose();
    catSimRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const currentCamera = useCallback(() => {
    if (catSimRef.current) return catSimRef.current.canvas;
    const video = videoRef.current;
    return video && video.readyState >= 2 && video.videoWidth > 0 ? video : null;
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
    liveRef.current = true;
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('catSim') === '1') {
      setCatSim(true);
      setPhase('idle');
    }
    void fetchMoodboardStrips().then((strips) => {
      if (liveRef.current) setMoodboardStrips(strips);
    });
    return () => {
      liveRef.current = false;
      stopStream();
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

  const onStreet = phase === 'outside' || phase === 'develop' || (!sheetUrl && phase === 'print');

  useEffect(() => {
    if (phase !== 'print' || onStreet) return;
    const dialog = printDialog.current!;
    dialog.showModal();
    return () => dialog.close();
  }, [phase, onStreet]);

  useEffect(() => {
    if (phase === 'idle' || phase === 'blocked') allowRef.current?.focus();
  }, [phase]);

  useEffect(() => {
    if (!live) return;
    const track = filter === 'y2k' && !catMode && !catSim;
    let detector: Awaited<ReturnType<typeof loadFaceDetector>> = null;
    if (track) void loadFaceDetector().then(model => { detector = model; });
    let cancelled = false;
    const side = 320;
    const buffer = document.createElement('canvas');
    buffer.width = buffer.height = side;
    const ctx = buffer.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    let raf = 0;
    let last = 0;
    let lastAnalyze = 0;
    let pendingFilter: PhotoFilterId | null = null;
    let pendingHits = 0;
    const tick = async (now: number) => {
      if (now - last > 48) {
        last = now;
        const video = currentCamera();
        const preview = previewRef.current;
        if (video && preview) {
          const crop = cameraCrop(video);
          if (preview.width !== side || preview.height !== side) {
            preview.width = side;
            preview.height = side;
          }
          const output = preview.getContext('2d');
          if (output) {
            ctx.save();
            ctx.translate(side, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(video, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, side, side);
            ctx.restore();
            const image = ctx.getImageData(0, 0, side, side);
            if (now - lastAnalyze > 280) {
              lastAnalyze = now;
              const next = analyzeFrameForBooth(
                image.data,
                side,
                side,
                deviceRef.current,
                betaRef.current,
                catModeRef.current,
              );
              setAnalysis(next);
              if (!runningRef.current && !catModeRef.current && next.recommendedFilter !== 'infrared') {
                if (next.recommendedFilter === pendingFilter) {
                  pendingHits += 1;
                } else {
                  pendingFilter = next.recommendedFilter;
                  pendingHits = 1;
                }
                if (pendingHits >= 2) setAutoFilter(next.recommendedFilter);
              }
            }
            const activeFilter = filterRef.current;
            // Detect on the exact ungraded frame we will show. Keep the previous
            // preview visible during inference and never queue old camera frames.
            const faces = detector ? await detectFaces(detector, image) : [];
            if (cancelled) return;
            shapeFaces(image, faces);
            if (activeFilter === 'bw') applyFilmStill(image.data, side, side);
            else applyPhotoFilter(image.data, side, side, activeFilter);
            output.putImageData(image, 0, 0);
            if (activeFilter === 'y2k') paintPurikura(output, catModeRef.current, faces);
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
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
    };
  }, [live, currentCamera, filter, catMode, catSim]);

  useEffect(() => {
    if (!catSim || phase !== 'idle' || catSimRef.current) return;
    catSimRef.current = createCatJumpCamera();
    setCatSimJumped(false);
    setLive(true);
    setPhase('ready');
  }, [catSim, phase]);

  const triggerCatSimJump = useCallback(() => {
    if (!catSimRef.current || catSimRef.current.isJumped()) return;
    catSimRef.current.triggerJump();
    setCatSimJumped(true);
  }, []);

  useEffect(() => {
    if (!catSim || !live || phase !== 'ready') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'c' || event.key === 'C') triggerCatSimJump();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [catSim, live, phase, triggerCatSimJump]);

  const openCamera = useCallback(async (deviceId?: string) => {
    if (streamRef.current && !deviceId) return streamRef.current;
    const request = ++cameraRequest.current;
    try {
      const stream = await requestUserCamera(deviceId);
      const video = videoRef.current;
      if (request !== cameraRequest.current || !video) {
        stream.getTracks().forEach((track) => track.stop());
        return null;
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = stream;
      await attachCameraStream(video, stream);
      if (request !== cameraRequest.current) return null;
      setCameraId(stream.getVideoTracks()[0]?.getSettings().deviceId ?? deviceId ?? null);
      setLive(true);
      setPhase('ready');
      void listCameras().catch(() => []).then((available) => {
        if (request === cameraRequest.current) setCameras(available);
      });
      return stream;
    } catch {
      if (request !== cameraRequest.current) return null;
      stopStream();
      setPhase('blocked');
      setLive(false);
      return null;
    }
  }, [stopStream]);

  /** Steps to the next camera the browser can see: phone back camera, USB webcam, capture card. */
  async function nextCamera() {
    if (cameras.length < 2) return;
    const at = cameras.findIndex((camera) => camera.deviceId === cameraId);
    await openCamera(cameras[(at + 1) % cameras.length].deviceId);
  }

  async function onAllow() {
    await openCamera();
  }

  const renderPrints = useCallback((grade: PhotoFilterId, nextLayout?: StripLayout) => {
    const useLayout = nextLayout ?? layoutRef.current;
    const frames = framesRef.current.map(({ raw, faces }) => printFrame(raw, grade, lastWasCatRef.current, faces));
    const design = { paper: composeSheet(frames, grade, useLayout), gems: printDesign.current?.gems ?? [] };
    printDesign.current = design;
    const sheet = decorate(design);
    lastSheetRef.current = sheet;
    if (!stageRef.current) {
      const doubleCard = composeDoubleExposure(frames);
      lastDoubleRef.current = doubleCard;
      lastLenticularRef.current = composeLenticularSheet(frames);
      setFrameUrls(frames.map((frame) => frame.toDataURL('image/jpeg', 0.88)));
      setDoubleUrl(doubleCard.toDataURL('image/jpeg', 0.92));
      setSheetUrl(sheet.toDataURL('image/jpeg', 0.96));
    }
    return sheet;
  }, []);

  const runSequence = useCallback(async (mode: 'camera' | 'simulate') => {
    if (runningRef.current) return;
    const video = currentCamera();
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
          if (mode === 'simulate') showFrame(simulationFrame(n, (beat - 2) * 0.35, 640, activeFilter));
        }
        await until(flashes[n]);
        if (!liveRef.current) return;
        setCount(null);
        setPhase('flash');
        await new Promise((r) => window.setTimeout(r, FLASH_MS));
        const frame =
          mode === 'simulate'
            ? simulationFrame(n, 0, 720, null)
            : captureFrame(video!);
        const skipFaces = mode === 'simulate' || catModeRef.current || catSimRef.current;
        framesRef.current.push({ raw: frame, faces: skipFaces ? [] : undefined });
        if (mode === 'simulate') showFrame(printFrame(frame, activeFilter, false));
        setShots(n + 1);
        setPhase('armed');
      }
      if (!liveRef.current) return;
      lastWasCatRef.current = catModeRef.current;
      if (activeFilter === 'y2k') await locateSitters(framesRef.current);
      if (!liveRef.current) return;
      const sheet = renderPrints(activeFilter);
      setPrintFormat('strip');
      setLenticularTilt(-0.65);
      setLive(false);
      stopStream();
      const stage = stageRef.current;
      if (stage) {
        setPhase('develop');
        await stage.develop(sheet, DEVELOP_WALL_MS);
      }
      if (!liveRef.current) return;
      setPhase('print');
    } finally {
      runningRef.current = false;
    }
  }, [showFrame, stopStream, renderPrints, currentCamera]);

  const startBooth = useCallback(async () => {
    if (!currentCamera()) {
      setDrag(0);
      return;
    }
    setDrag(1);
    setPhase('armed');
    await runSequence('camera');
  }, [runSequence, currentCamera]);

  const startSimulation = useCallback(async () => {
    stopStream();
    setPhase('armed');
    await runSequence('simulate');
  }, [runSequence, stopStream]);

  // Detection always uses the unfiltered camera, never the stickers in the preview.
  useEffect(() => {
    if (phase !== 'ready' || !live || !catAuto) {
      setCatBox(null);
      if (!catAuto || phase === 'idle' || phase === 'outside' || phase === 'blocked') {
        setCatMode(false);
        setCatState('idle');
      }
      return;
    }
    let cancelled = false;
    const detectSide = 320;
    const detectCanvas = document.createElement('canvas');
    detectCanvas.width = detectSide;
    detectCanvas.height = detectSide;
    const detectCtx = detectCanvas.getContext('2d', { willReadFrequently: true });

    const drawSourceFrame = (): boolean => {
      const video = currentCamera();
      if (!video || !detectCtx) return false;
      const crop = cameraCrop(video);
      detectCtx.save();
      detectCtx.translate(detectSide, 0);
      detectCtx.scale(-1, 1);
      detectCtx.drawImage(video, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, detectSide, detectSide);
      detectCtx.restore();
      return true;
    };

    const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

    void (async () => {
      let model: CocoModel | null = null;
      try {
        model = await loadCatDetector();
      } catch {
        // Stay silent if offline/blocked so humans are never false-triggered.
        return;
      }
      if (cancelled || !model) return;

      let hits = 0;
      let autoTriggeredCat = false;
      while (!cancelled && liveRef.current) {
        if (drawSourceFrame()) {
          try {
            const preds = await model.detect(detectCanvas);
            if (cancelled) return;
            const bestCat = preds
              .filter((p) => p.class === 'cat' && p.score >= 0.35)
              .sort((a, b) => b.score - a.score)[0];
            if (bestCat) {
              const [bx, by, bw, bh] = bestCat.bbox;
              if (!autoTriggeredCat) {
                autoTriggeredCat = true;
                catModeRef.current = true;
                setCatMode(true);
              }
              setCatState('detected');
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
                await sleep(360);
                if (!cancelled && liveRef.current) void startBooth();
                return;
              }
            } else {
              hits = 0;
              setCatBox(null);
              if (autoTriggeredCat) {
                autoTriggeredCat = false;
                catModeRef.current = false;
                setCatMode(false);
                setCatState('idle');
              }
            }
          } catch {
            /* skip transient frame error */
          }
        }
        await sleep(360);
      }
    })();

    return () => {
      cancelled = true;
      setCatBox(null);
    };
  }, [phase, live, catAuto, startBooth, currentCamera]);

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

  // Phone gyro tilt drives the lenticular flip card when in print + lenticular mode
  useEffect(() => {
    if (phase !== 'print' || printFormat !== 'lenticular') return;
    const onOrient = (event: DeviceOrientationEvent) => {
      if (typeof event.gamma !== 'number') return;
      const normalized = Math.max(-1, Math.min(1, event.gamma / 32));
      setLenticularTilt(normalized);
    };
    window.addEventListener('deviceorientation', onOrient);
    return () => window.removeEventListener('deviceorientation', onOrient);
  }, [phase, printFormat]);

  function onLenticularPointer(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const norm = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    setLenticularTilt(Math.max(-1, Math.min(1, norm)));
  }

  function openLenticular() {
    setPrintFormat('lenticular');
    const orientation = window.DeviceOrientationEvent as
      | (typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> })
      | undefined;
    // iOS requires a gesture. Drag and the slider work without sensor access.
    void orientation?.requestPermission?.().catch(() => undefined);
  }

  function currentExport(): PhotoExport | null {
    if (printFormat === 'lenticular' && lastLenticularRef.current) {
      return { canvas: lastLenticularRef.current, filename: 'photoautomat-lenticular.png' };
    }
    if (printFormat === 'double' && lastDoubleRef.current) {
      return { canvas: lastDoubleRef.current, filename: 'photoautomat-double-exposure.png' };
    }
    return lastSheetRef.current && { canvas: lastSheetRef.current, filename: 'photoautomat-strip.png' };
  }

  async function onDownload() {
    const photo = currentExport();
    if (!photo) return;
    setSaveFailed(false);
    try {
      await downloadCanvas(photo.canvas, photo.filename);
    } catch {
      setSaveFailed(true);
    }
  }

  async function onPinMoodboard(photo: PhotoExport) {
    const dataUrl = encodeStripForMoodboard(photo.canvas);
    const strips = await pinStripToMoodboard(dataUrl, lastWasCatRef.current ? 'cat' : 'booth');
    if (!liveRef.current) return;
    setMoodboardStrips(strips);
    setPins((previous) => [...previous, printKey]);
  }

  function onSeeOnBooth() {
    clearSession();
    stageRef.current?.focusMoodboard();
    setPhase('outside');
  }

  function clearSession() {
    setLocating(false);
    printDesign.current = null;
    setEditor(null);
    framesRef.current = [];
    lastSheetRef.current = null;
    lastDoubleRef.current = null;
    lastLenticularRef.current = null;
    setFrameUrls([]);
    setSheetUrl(null);
    setAutoFilter('bw');
    setDoubleUrl(null);
    setPrintFormat('strip');
    setSharing(null);
    setSaveFailed(false);
    setEditing(false);
    setPins([]);
    setShots(0);
    setCount(null);
    setDrag(0);
    setLive(false);
    setAnalysis(null);
    setCatBox(null);
    setCatSimJumped(false);
    if (catModeRef.current) {
      catModeRef.current = false;
      setCatMode(false);
      setCatState('idle');
    }
    gradedOnce.current = false;
    setGraded(false);
    stopStream();
  }

  function leaveCabin() {
    clearSession();
    stageRef.current?.reset();
    setPhase(catSim ? 'idle' : 'outside');
  }

  const shooting = phase === 'count' || phase === 'flash' || phase === 'armed';
  const canLeave = !catSim && (phase === 'idle' || phase === 'ready' || phase === 'blocked');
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

  const angleHint =
    !analysis || analysis.angleStatus === 'good'
      ? null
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

  const catWatchLabel =
    catState === 'locked'
      ? tx.catLocked
      : catState === 'detected'
        ? tx.waitCat
        : null;

  const shown = display ?? sample;
  function applyGems(design: Design) {
    const sheet = decorate(design);
    if (design.gems !== printDesign.current?.gems) {
      setPins(previous => previous.filter(key => !key.startsWith('strip:')));
    }
    printDesign.current = design;
    lastSheetRef.current = sheet;
    if (stageRef.current) stageRef.current.updateStrip(sheet);
    else setSheetUrl(sheet.toDataURL('image/jpeg', 0.96));
    setEditor(null);
  }

  function displayOnBooth(design: Design) {
    setDisplay(boothSample(design));
    clearSession();
    stageRef.current?.reset();
    setPhase('outside');
    window.scrollTo(0, 0);
  }

  const filterControls = (
    <div className="foto-filters" role="group" aria-label={tx.filterLabel} data-testid="foto-filters">
      {(['auto', 'bw', 'y2k', 'promax1', 'promax2', 'promax3', 'promax4'] as const).map((id) => (
        <button
          key={id}
          className={`foto-filter-${id}`}
          type="button"
          aria-pressed={choice === id}
          data-testid={`foto-filter-${id}`}
          disabled={locating}
          onClick={async () => {
            if (choice === id) return;
            if (phase === 'print' && id === 'y2k') {
              const shots = framesRef.current;
              setLocating(true);
              await locateSitters(shots);
              if (!liveRef.current || framesRef.current !== shots) return;
              setLocating(false);
            }
            setChoice(id);
            if (phase === 'print') {
              const grade = id === 'auto' ? (catMode ? 'bw' : autoFilter) : id;
              const sheet = renderPrints(grade);
              stageRef.current?.updateStrip(sheet);
            }
          }}
        >
          {((id === 'auto' && tx.filterAuto) || (id === 'bw' && tx.filterBw) || (id === 'y2k' && tx.filterY2k)
            || ({ promax1: tx.filterPromax1, promax2: tx.filterPromax2, promax3: tx.filterPromax3, promax4: tx.filterPromax4 } as const)[id as 'promax1' | 'promax2' | 'promax3' | 'promax4'])}
        </button>
      ))}
      {phase === 'print' && (
        <button type="button" className="foto-bedazzle" data-testid="foto-bedazzle" disabled={locating}
          onClick={() => setEditor(printDesign.current)}>
          {tx.jewels.title}
        </button>
      )}
      {phase !== 'print' && (
        <button
          className="foto-cat-switch"
          type="button"
          aria-pressed={catAuto}
          data-testid="foto-cat-toggle"
          onClick={() => setCatAuto((enabled) => !enabled)}
        >
          {tx.catMode}
        </button>
      )}
    </div>
  );

  return (
    <div
      className="foto-root"
      data-testid="foto-root"
      data-phase={phase}
      data-live={live ? 'yes' : 'no'}
      data-filter={filter}
      data-cat-mode={catMode ? 'on' : 'off'}
      data-cat-sim={catSim ? 'on' : 'off'}
    >
      <ScrollUnlock />
      {editor && (
        <StripJewels
          design={editor}
          onClose={() => setEditor(null)}
          onApply={phase === 'print' ? applyGems : undefined}
          onDisplay={displayOnBooth}
          onReset={phase === 'outside' && display ? () => {
            setDisplay(null);
            setEditor(null);
          } : undefined}
        />
      )}
      <div className="foto-top">
        {canLeave ? (
          <button type="button" className="foto-out" data-testid="foto-out" onClick={leaveCabin}>
            {tx.outside}
          </button>
        ) : (
          <span className="foto-tag">{tx.tag}</span>
        )}
      </div>

      {!catSim || onStreet ? (
        <PhotoautomatStage
          hidden={!onStreet}
          sampleUrl={shown?.url ?? ''}
          sample={phase === 'outside' && shown && (
            <button type="button" className="foto-sample" data-testid="foto-jewel-demo"
              onClick={() => setEditor(shown.design)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={shown.url} alt="" />
              <span>{tx.jewels.title}</span>
            </button>
          )}
          stripControls={phase === 'print' ? filterControls : null}
          processing={locating}
          labels={tx}
          speed={SHOT_CLOCK_SPEED}
          moodboardStrips={moodboardStrips}
          onReady={(stage) => {
            stageRef.current = stage;
          }}
          onUnsupported={() => {
            stageRef.current = null;
            if (phase === 'develop' || phase === 'print') {
              runningRef.current = false;
              renderPrints(filterRef.current);
              setPhase('print');
            }
          }}
          onEntered={() => setPhase('idle')}
          onSave={() => void onDownload()}
          onAgain={leaveCabin}
          onShare={() => setSharing(currentExport())}
        />
      ) : null}
      {onStreet ? null : phase === 'print' && sheetUrl ? (
        <dialog ref={printDialog} className="foto-print" data-testid="foto-print" data-print-format={printFormat} data-layout={layout}
          aria-label="Photoautomat" onCancel={(event) => { event.preventDefault(); setEditing(false); }}>
          <header className="foto-print-top">
            <button type="button" data-testid="foto-again" onClick={() => { clearSession(); stageRef.current?.reset(); setPhase('idle'); }}>
              ‹ {tx.retake}
            </button>
            <span>Photoautomat</span>
            <button type="button" data-testid="foto-edit" aria-expanded={editing} onClick={() => setEditing(!editing)}>
              {editing ? tx.donePrint : tx.editPrint}
            </button>
          </header>
          {editing && (
            <div className="foto-edit-controls">
            <div
              className="foto-print-modes"
              data-testid="foto-print-modes"
              role="tablist"
              aria-label="Print format"
            >
              <button
                type="button"
                role="tab"
                aria-selected={printFormat === 'strip'}
                className={printFormat === 'strip' ? 'is-active' : ''}
                data-testid="foto-mode-strip"
                onClick={() => setPrintFormat('strip')}
              >
                {tx.printStrip}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={printFormat === 'lenticular'}
                className={printFormat === 'lenticular' ? 'is-active' : ''}
                data-testid="foto-mode-lenticular"
                onClick={openLenticular}
              >
                {tx.printLenticular}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={printFormat === 'double'}
                className={printFormat === 'double' ? 'is-active' : ''}
                data-testid="foto-mode-double"
                onClick={() => setPrintFormat('double')}
              >
                {tx.printDouble}
              </button>
            </div>
              {printFormat === 'strip' && (
                <div className="foto-layout-modes" data-testid="foto-layout-modes" role="group" aria-label={tx.layoutLabel}>
                  {(['vertical', 'horizontal'] as const).map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={layout === id}
                      data-testid={`foto-layout-${id}`}
                      className={layout === id ? 'is-active' : ''}
                      onClick={() => {
                        if (layoutRef.current === id) return;
                        layoutRef.current = id;
                        setLayout(id);
                        if (phase === 'print') {
                          const sheet = renderPrints(filterRef.current, id);
                          stageRef.current?.updateStrip(sheet);
                        }
                      }}
                    >
                      {id === 'vertical' ? tx.layoutVertical : tx.layoutHorizontal}
                    </button>
                  ))}
                </div>
              )}
              {printFormat === 'strip' && filterControls}
            </div>
          )}
          <div className="foto-keepsake">
          {printFormat === 'lenticular' && frameUrls.length > 0 ? (
            (() => {
              const activeIdx = lenticularFrameIndex(lenticularTilt, frameUrls.length);
              const nextIdx = Math.min(frameUrls.length - 1, activeIdx + 1);
              const norm = (lenticularTilt + 1) / 2;
              const segPos = norm * frameUrls.length - activeIdx;
              const ghostOpacity = activeIdx === nextIdx ? 0 : Math.max(0, Math.min(0.42, (segPos - 0.6) * 1.05));
              const sheenPos = Math.round(50 + lenticularTilt * 45);
              return (
                <div className="foto-lenticular-wrap">
                  <div
                    className="foto-lenticular-card"
                    data-testid="foto-lenticular-card"
                    data-frame={activeIdx}
                    style={{
                      transform: `perspective(720px) rotateY(${(lenticularTilt * 18).toFixed(1)}deg) rotateX(${(-Math.abs(lenticularTilt) * 3.5).toFixed(1)}deg)`,
                    }}
                    onPointerMove={onLenticularPointer}
                    onPointerDown={onLenticularPointer}
                  >
                    <div className="foto-lenticular-window">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        className="foto-lenticular-img"
                        src={frameUrls[activeIdx]}
                        alt=""
                        draggable={false}
                      />
                      {ghostOpacity > 0.01 ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          className="foto-lenticular-img is-ghost"
                          src={frameUrls[nextIdx]}
                          alt=""
                          draggable={false}
                          style={{ opacity: ghostOpacity }}
                        />
                      ) : null}
                      <span className="foto-lenticular-ribs" aria-hidden="true" />
                      <span
                        className="foto-lenticular-sheen"
                        aria-hidden="true"
                        style={{
                          background: `linear-gradient(108deg, transparent ${sheenPos - 26}%, rgba(255,255,255,0.28) ${sheenPos}%, transparent ${sheenPos + 26}%)`,
                        }}
                      />
                    </div>
                    <div className="foto-lenticular-foot">
                      <span>PHOTOAUTOMAT · LENTICULAR</span>
                      <span>
                        {activeIdx + 1}/{frameUrls.length}
                      </span>
                    </div>
                  </div>
                  <div className="foto-lenticular-controls">
                    <input
                      type="range"
                      min={-1}
                      max={1}
                      step={0.02}
                      value={lenticularTilt}
                      aria-label={tx.lenticularHint}
                      data-testid="foto-lenticular-slider"
                      onChange={(e) => setLenticularTilt(Number(e.target.value))}
                    />
                    <span>{tx.lenticularHint}</span>
                  </div>
                </div>
              );
            })()
          ) : printFormat === 'double' && doubleUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              className="foto-double-sheet"
              data-testid="foto-double-sheet"
              src={doubleUrl}
              alt=""
            />
          ) : (
            <div className="foto-paper">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="foto-sheet" src={sheetUrl} alt={tx.printStrip} />
              <Ribbon />
            </div>
          )}
          </div>
          <p className="foto-privacy" role="status">
            {saveFailed ? tx.saveError : pinned ? tx.moodboardPinned : tx.sharePrivate}
          </p>
          <div className="foto-actions">
            <button type="button" data-testid="foto-download" disabled={locating} onClick={() => void onDownload()}>
              <FileIcon save /> {tx.save}
            </button>
            <button type="button" className="foto-primary" data-testid="foto-share" disabled={locating} onClick={() => setSharing(currentExport())}>
              <FileIcon /> {tx.sharePrint}
            </button>
          </div>
        </dialog>
      ) : (
        <div
          className={`foto-cabin${catMode ? ' is-cat' : ''}`}
          data-testid="foto-cabin"
        >
          <div className={`foto-glass${catMode ? ' is-cat' : ''}`}>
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
              <div className="foto-cat-hud" data-testid="foto-cat-hud" aria-hidden="true">
                <span className="foto-cat-rec">
                  <i className="foto-cat-dot" />
                  CAT-CAM · {filter === 'y2k' ? tx.filterY2k : tx.filterBw}
                </span>
                <span className="foto-cat-cross" />
                {catBox ? (
                  <div
                    className="foto-cat-box"
                    style={{
                      left: `${catBox.x * 100}%`,
                      top: `${catBox.y * 100}%`,
                      width: `${catBox.w * 100}%`,
                      height: `${catBox.h * 100}%`,
                    }}
                  >
                    <span className="foto-cat-tag">CAT {Math.round(catBox.score * 100)}%</span>
                  </div>
                ) : null}
              </div>
            ) : null}
            {count != null ? <div className="foto-count">{count}</div> : null}
          </div>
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
            <div className="foto-sit" data-testid="foto-sit" role="group" aria-label={tx.allow}>
              {filterControls}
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
          {phase === 'ready' && !catMode && filterControls}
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
          {catSim && live && phase === 'ready' ? (
            <button
              type="button"
              className="foto-cat-sim-btn"
              data-testid="foto-cat-sim-jump"
              disabled={catSimJumped}
              onClick={triggerCatSimJump}
            >
              {catSimJumped ? tx.catSimJumped : tx.catSimJump}
            </button>
          ) : null}
          {live && phase === 'ready' && !catMode && angleHint ? (
            <p className="foto-angle-whisper" data-testid="foto-angle-tip" role="status">
              {angleHint}
            </p>
          ) : null}
        </div>
      )}
      {sharing && (
        <PhotoautomatShare
          photo={sharing}
          pinned={pinned}
          onPin={() => onPinMoodboard(sharing)}
          onSave={() => downloadCanvas(sharing.canvas, sharing.filename)}
          onClose={() => setSharing(null)}
          onView={onSeeOnBooth}
        />
      )}
    </div>
  );
}
