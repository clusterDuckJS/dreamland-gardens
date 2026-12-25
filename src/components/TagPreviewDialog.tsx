import { useRef, useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import { formatPrice, STORE_CONFIG } from '../config/store';
import type { Plant, PlantVariant } from '../types/catalogue';
import { buildTagDeepLink } from '../utils/catalogue';
import { useDialogLightDismiss } from '../utils/dialog';
import { BrandLeafIcon } from './BrandLogo';
import { QrCode } from './QrCode';

interface TagPreviewDialogProps {
  open: boolean;
  plant: Plant | null;
  variant: PlantVariant | null;
  onClose: () => void;
  onOpenPlant: (code: string) => void;
}

export function TagPreviewDialog({
  open,
  plant,
  variant,
  onClose,
  onOpenPlant,
}: TagPreviewDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [copied, setCopied] = useState(false);

  useDialogLightDismiss(dialogRef, open, onClose);

  if (!plant || !variant) {
    return (
      <dialog ref={dialogRef} className="modal-dialog" aria-label="Display tag preview" />
    );
  }

  const deepLink = buildTagDeepLink(variant.code);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(variant.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      style={{ inlineSize: 'min(92dvw, 420px)' }}
      aria-labelledby="tag-preview-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="modal-header">
        <h1 id="tag-preview-title">Master Display Tag</h1>
        <form method="dialog">
          <button type="submit" className="icon-btn" aria-label="Close display tag preview">
            <X size={20} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </form>
      </div>

      <div className="modal-body" style={{ textAlign: 'center' }}>
        <div className="tag-stake-card" style={{ maxWidth: '290px', marginInline: 'auto' }}>
          <span className="tag-stake-brand">
            <BrandLeafIcon className="brand-leaf" />
            {STORE_CONFIG.name}
          </span>
          <p className="tag-stake-name">{plant.name}</p>
          <p className="tag-stake-variant">
            {variant.label} · {variant.potFinish}
          </p>
          <QrCode
            value={deepLink}
            size={168}
            label={`QR code for ${plant.name} (${variant.label}), tag code ${variant.code}`}
          />
          <p className="tag-stake-code">{variant.code}</p>
          <p className="tag-stake-price price-text">{formatPrice(variant.price)}</p>
          <p className="tag-stake-hint">
            1 master stake covers all matching pots · {plant.location.zoneName}
          </p>
        </div>

        <p style={{ fontSize: '0.8rem', color: 'var(--color-ink-muted)', marginTop: '1rem' }}>
          Scanning this QR code opens this exact variant directly with live pricing.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', justifyContent: 'center', marginTop: '1.15rem' }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleCopy}>
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            {copied ? 'Copied Code' : 'Copy Code'}
          </button>
          <button
            type="button"
            className="btn btn-solid btn-sm"
            onClick={() => {
              onClose();
              onOpenPlant(variant.code);
            }}
          >
            <ExternalLink size={14} aria-hidden="true" />
            Open Plant Page
          </button>
        </div>
      </div>
    </dialog>
  );
}
