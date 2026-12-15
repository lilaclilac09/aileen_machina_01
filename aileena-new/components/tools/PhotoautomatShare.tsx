'use client';

import { useEffect, useRef, useState } from 'react';
import { t } from '../../lib/translations';
import { useLanguage } from '../LanguageProvider';

export function Ribbon() {
  return (
    <svg className="foto-ribbon" viewBox="0 0 80 56" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
      <path d="M40 18C-5-22-6 42 40 18C85-22 86 42 40 18M40 18C36 37 14 22 15 52M40 18C44 37 66 22 65 52" />
      <circle cx="40" cy="18" r="3" fill="currentColor" />
    </svg>
  );
}

export function FileIcon({ save = false }: { save?: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={save ? 'M12 2v13m-5-5 5 5 5-5M3 16v5h18v-5' : 'M12 15V2M7 7l5-5 5 5M3 11v11h18V11'} />
    </svg>
  );
}

export type PhotoExport = { canvas: HTMLCanvasElement; filename: string };

export default function PhotoautomatShare({
  photo, pinned, onPin, onSave, onClose, onView,
}: {
  photo: PhotoExport;
  pinned: boolean;
  onPin: () => Promise<void>;
  onSave: () => Promise<void>;
  onClose: () => void;
  onView: () => void;
}) {
  const { language } = useLanguage();
  const tx = t[language].tools.photoAutomat;
  const dialog = useRef<HTMLDialogElement>(null);
  const [file, setFile] = useState<File | null>();
  const [step, setStep] = useState<'choose' | 'confirm' | 'posting' | 'posted'>('choose');
  const [error, setError] = useState('');
  const busy = step === 'posting';

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    let cancelled = false;
    // Prepare before the tap: Safari requires share() in the user gesture.
    photo.canvas.toBlob((blob) => {
      if (cancelled) return;
      const png = blob && new File([blob], photo.filename, { type: 'image/png' });
      setFile(png && typeof navigator.share === 'function' && navigator.canShare?.({ files: [png] }) ? png : null);
    }, 'image/png');
    return () => {
      cancelled = true;
      element.close();
    };
  }, [photo]);

  async function send() {
    setError('');
    try {
      if (file) await navigator.share({ files: [file] });
      else await onSave();
      onClose();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setError(file ? tx.sendError : tx.saveError);
      setFile(null);
    }
  }

  async function confirmPin() {
    setStep('posting');
    setError('');
    try {
      await onPin();
      setStep('posted');
    } catch {
      setStep('confirm');
      setError(tx.moodboardError);
    }
  }

  return (
    <dialog
      className="foto-share-dialog"
      ref={dialog}
      aria-labelledby="foto-share-title"
      data-testid="foto-moodboard-choice"
      data-choice={step}
      onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}
    >
      <div className="foto-share-content">
        <h2 id="foto-share-title" aria-live="polite">
          {step === 'choose' ? tx.shareHeading : step === 'posted' ? tx.moodboardPinned : tx.moodboardPrompt}
        </h2>
        {step === 'choose' ? (
          <>
            <button type="button" data-testid="foto-send" disabled={file === undefined} onClick={() => void send()}>
              <span><FileIcon save={file === null} /></span>
              <strong>{file === null ? tx.save : tx.sendPhoto}</strong>
              <small>{file === null ? tx.sendFallback : tx.sendHint}</small>
            </button>
            <button type="button" data-testid={pinned ? 'foto-moodboard-view' : 'foto-moodboard-pin'}
              onClick={() => { if (pinned) onView(); else { setError(''); setStep('confirm'); } }}>
              <span><Ribbon /></span>
              <strong>{pinned ? tx.moodboardViewBooth : tx.moodboardPin}</strong>
              <small>{tx.pinHint}</small>
            </button>
          </>
        ) : step === 'posted' ? (
          <button type="button" className="foto-primary" data-testid="foto-moodboard-view" onClick={onView}>{tx.moodboardViewBooth}</button>
        ) : (
          <>
            <p>{tx.pinHint}</p>
            <button type="button" className="foto-primary" data-testid="foto-confirm-pin" disabled={busy} onClick={() => void confirmPin()}>
              {busy ? tx.moodboardPinning : tx.confirmPin}
            </button>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <button type="button" className="foto-cancel" disabled={busy} data-testid="foto-moodboard-private" onClick={onClose}>
          {step === 'posted' ? tx.donePrint : tx.cancelPrint}
        </button>
      </div>
    </dialog>
  );
}
