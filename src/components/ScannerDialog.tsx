import { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, ImageUp, X } from 'lucide-react';
import type { Plant } from '../types/catalogue';
import { extractCodeFromQrPayload, findVariantByCode } from '../utils/catalogue';
import { useDialogLightDismiss } from '../utils/dialog';
import { FEATURED_LOOKUP_CODES } from '../data/plants';

interface ScannerDialogProps {
  open: boolean;
  plants: Plant[];
  onClose: () => void;
  onDetected: (code: string) => void;
}

export function ScannerDialog({ open, plants, onClose, onDetected }: ScannerDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [error, setError] = useState('');
  const [manualCode, setManualCode] = useState('');

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const handleClose = useCallback(() => {
    stopCamera();
    setError('');
    setManualCode('');
    onClose();
  }, [onClose, stopCamera]);

  useDialogLightDismiss(dialogRef, open, handleClose);

  useEffect(() => {
    if (!open) stopCamera();
    return () => stopCamera();
  }, [open, stopCamera]);

  const handlePayload = useCallback(
    (rawPayload: string) => {
      const code = extractCodeFromQrPayload(rawPayload);
      const match = findVariantByCode(plants, code);
      if (match) {
        stopCamera();
        onDetected(match.variant.code);
        onClose();
      } else {
        setError(`Scanned "${rawPayload}", but no matching plant tag was found.`);
      }
    },
    [onClose, onDetected, plants, stopCamera]
  );

  const startScanLoop = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const tick = () => {
      if (!streamRef.current) return;
      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        });
        if (decoded?.data) {
          handlePayload(decoded.data);
          return;
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [handlePayload]);

  const startCamera = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera access is not supported in this browser. Upload a QR photo or type the code below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
      startScanLoop();
    } catch {
      setError('Could not access the camera. Allow camera permission, upload a photo of the QR tag, or enter its code.');
      stopCamera();
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(data.data, data.width, data.height);
        if (decoded?.data) {
          handlePayload(decoded.data);
        } else {
          setError('No readable QR code detected in that image. Try a clearer photo or type the alphanumeric code.');
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualCode.trim();
    if (!cleaned) {
      setError('Enter the alphanumeric code printed under the QR square.');
      return;
    }
    const match = findVariantByCode(plants, cleaned);
    if (!match) {
      setError(`No plant matched "${cleaned}". Try codes like MON06, SNK04, or BOU10.`);
      return;
    }
    handleClose();
    onDetected(match.variant.code);
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      aria-labelledby="scanner-dialog-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="modal-header">
        <h1 id="scanner-dialog-title">Scan Pot QR Tag</h1>
        <form method="dialog">
          <button type="submit" className="icon-btn" aria-label="Close QR scanner">
            <X size={20} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </form>
      </div>

      <div className="modal-body">
        <div className="scanner-viewport">
          <video ref={videoRef} playsInline muted style={{ display: cameraActive ? 'block' : 'none' }} />
          {cameraActive && <div className="scanner-reticle" aria-hidden="true" />}
          {!cameraActive && (
            <div className="scanner-placeholder">
              <Camera size={32} strokeWidth={1.4} style={{ margin: '0 auto 0.65rem', opacity: 0.9 }} aria-hidden="true" />
              <p>Point your camera at the single display QR stake for any plant group.</p>
            </div>
          )}
          <canvas ref={canvasRef} style={{ display: 'none' }} />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.9rem' }}>
          {!cameraActive ? (
            <button type="button" className="btn btn-solid btn-sm" onClick={startCamera} style={{ flex: '1 1 180px' }} autoFocus>
              <Camera size={16} aria-hidden="true" />
              Start Camera
            </button>
          ) : (
            <button type="button" className="btn btn-outline btn-sm" onClick={stopCamera} style={{ flex: '1 1 180px' }}>
              Stop Camera
            </button>
          )}

          <label className="btn btn-outline btn-sm" style={{ flex: '1 1 160px', cursor: 'pointer' }}>
            <ImageUp size={16} aria-hidden="true" />
            Upload QR Photo
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="visually-hidden"
            />
          </label>
        </div>

        {error && (
          <p role="alert" style={{ fontSize: '0.84rem', color: 'var(--color-danger)', marginBottom: '0.8rem' }}>
            {error}
          </p>
        )}

        <form onSubmit={handleManualSubmit} style={{ borderTop: '1px solid var(--color-border)', paddingTop: '0.9rem' }}>
          <label
            htmlFor="scanner-manual-code"
            style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '0.4rem' }}
          >
            Or type the alphanumeric code
          </label>
          <div style={{ display: 'flex', gap: 0, border: '1px solid var(--color-ink-strong)' }}>
            <input
              id="scanner-manual-code"
              type="text"
              value={manualCode}
              onChange={(e) => {
                setManualCode(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. MON06, SNK04"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              enterKeyHint="search"
              style={{ flex: 1, minInlineSize: 0, minBlockSize: '44px', padding: '0.55rem 0.9rem', border: 0, fontSize: 'max(1rem, 0.9rem)' }}
            />
            <button type="submit" className="btn btn-brand btn-sm" style={{ minBlockSize: '44px' }}>
              Find
            </button>
          </div>
        </form>

        <div style={{ marginTop: '0.9rem' }}>
          <p style={{ fontSize: '0.75rem', color: 'var(--color-ink-muted)', marginBottom: '0.5rem' }}>
            Demo: tap a tag below to simulate scanning it
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
            {FEATURED_LOOKUP_CODES.map((code) => (
              <button
                key={code}
                type="button"
                className="sample-chip"
                onClick={() => {
                  handleClose();
                  onDetected(code);
                }}
              >
                {code}
              </button>
            ))}
          </div>
        </div>
      </div>
    </dialog>
  );
}
