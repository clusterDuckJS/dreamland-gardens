import { useRef, useState } from 'react';
import { Check, Copy, Minus, Plus, Trash2, X } from 'lucide-react';
import { formatPrice, STORE_CONFIG } from '../config/store';
import type { ListItem, Plant } from '../types/catalogue';
import { findVariantByCode } from '../utils/catalogue';
import { useDialogLightDismiss } from '../utils/dialog';

interface NurseryListDialogProps {
  open: boolean;
  items: ListItem[];
  plants: Plant[];
  onClose: () => void;
  onUpdateQty: (code: string, delta: number) => void;
  onRemove: (code: string) => void;
  onClear: () => void;
  onOpenPlant: (code: string) => void;
}

export function NurseryListDialog({
  open,
  items,
  plants,
  onClose,
  onUpdateQty,
  onRemove,
  onClear,
  onOpenPlant,
}: NurseryListDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [copied, setCopied] = useState(false);

  useDialogLightDismiss(dialogRef, open, onClose);

  const hydrated = items
    .map((item) => {
      const resolved = findVariantByCode(plants, item.variantCode);
      if (!resolved) return null;
      return { ...item, ...resolved };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const total = hydrated.reduce((sum, entry) => sum + entry.variant.price * entry.quantity, 0);

  const handleCopySummary = async () => {
    const lines = [
      `${STORE_CONFIG.name} — My Nursery Shortlist`,
      '--------------------------------',
      ...hydrated.map(
        (entry) =>
          `${entry.quantity}× ${entry.plant.name} (${entry.variant.label}) [${entry.variant.code}] — ${formatPrice(
            entry.variant.price * entry.quantity
          )}`
      ),
      '--------------------------------',
      `Estimated Total: ${formatPrice(total)}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="drawer-dialog"
      aria-labelledby="nursery-list-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="modal-header" style={{ background: '#fff' }}>
        <h1 id="nursery-list-title">My Nursery List ({items.reduce((n, i) => n + i.quantity, 0)})</h1>
        <form method="dialog">
          <button type="submit" className="icon-btn" aria-label="Close nursery list">
            <X size={20} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </form>
      </div>

      <div className="drawer-body">
        {hydrated.length === 0 ? (
          <div style={{ paddingBlock: '3rem', textAlign: 'center', color: 'var(--color-ink-muted)' }}>
            <p style={{ fontSize: '0.95rem', marginBottom: '0.5rem', color: 'var(--color-ink)' }}>
              Your shortlist is empty.
            </p>
            <p style={{ fontSize: '0.84rem' }}>
              As you walk the nursery and scan display tags, save plants here to keep a live running total for billing.
            </p>
          </div>
        ) : (
          <div>
            {hydrated.map(({ variantCode, quantity, plant, variant }) => (
              <div key={variantCode} className="list-item">
                <img src={variant.image} alt={`${plant.name} ${variant.label}`} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPlant(variant.code);
                      }}
                      style={{
                        border: 0,
                        background: 'transparent',
                        padding: 0,
                        textAlign: 'start',
                        fontWeight: 500,
                        fontSize: '0.9rem',
                        color: 'var(--color-ink-strong)',
                      }}
                    >
                      {plant.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemove(variant.code)}
                      aria-label={`Remove ${plant.name} ${variant.label}`}
                      style={{ border: 0, background: 'transparent', padding: '2px', color: 'var(--color-ink-muted)' }}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                  <p style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)', marginBlock: '0.1rem 0.45rem' }}>
                    {variant.label} · <span className="mono-code" style={{ fontSize: '0.74rem' }}>{variant.code}</span>
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div className="qty-stepper" style={{ minBlockSize: '34px', borderColor: 'var(--color-border-strong)' }}>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(variant.code, -1)}
                        aria-label={`Decrease quantity of ${plant.name}`}
                        style={{ inlineSize: '30px', blockSize: '32px' }}
                      >
                        <Minus size={13} aria-hidden="true" />
                      </button>
                      <span style={{ fontSize: '0.82rem', minInlineSize: '24px' }}>{quantity}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(variant.code, 1)}
                        aria-label={`Increase quantity of ${plant.name}`}
                        style={{ inlineSize: '30px', blockSize: '32px' }}
                      >
                        <Plus size={13} aria-hidden="true" />
                      </button>
                    </div>
                    <strong className="price-text" style={{ fontSize: '0.9rem' }}>
                      {formatPrice(variant.price * quantity)}
                    </strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {hydrated.length > 0 && (
        <div className="drawer-footer">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.45rem' }}>
            <span style={{ fontSize: '0.82rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--color-ink-secondary)' }}>
              Estimated Total
            </span>
            <strong className="price-text" style={{ fontSize: '1.25rem', color: 'var(--color-ink-strong)' }}>
              {formatPrice(total)}
            </strong>
          </div>
          <p style={{ fontSize: '0.75rem', color: 'var(--color-ink-muted)', marginBottom: '1rem' }}>
            Show this list &amp; tag codes at the billing counter for quick pickup.
          </p>
          <div style={{ display: 'grid', gap: '0.55rem' }}>
            <button type="button" className="btn btn-solid" onClick={handleCopySummary}>
              {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              {copied ? 'List Copied to Clipboard' : 'Copy List for Counter'}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClear}>
              Clear List
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
