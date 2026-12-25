import { useCallback, useMemo, useRef, useState } from 'react';
import { QrCode as QrIcon, Search, X } from 'lucide-react';
import { formatPrice } from '../config/store';
import type { Plant } from '../types/catalogue';
import { findVariantByCode, getSuggestions } from '../utils/catalogue';
import { useDialogLightDismiss } from '../utils/dialog';
import { FEATURED_LOOKUP_CODES } from '../data/plants';

interface LookupDialogProps {
  open: boolean;
  plants: Plant[];
  onClose: () => void;
  onSelectCode: (code: string, fromScan?: boolean) => void;
  onSwitchToScanner: () => void;
}

export function LookupDialog({
  open,
  plants,
  onClose,
  onSelectCode,
  onSwitchToScanner,
}: LookupDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  const handleClose = useCallback(() => {
    setError('');
    onClose();
  }, [onClose]);

  useDialogLightDismiss(dialogRef, open, handleClose);

  const suggestions = useMemo(() => {
    if (!query.trim()) return [];
    return getSuggestions(plants, query, 8);
  }, [plants, query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const match = findVariantByCode(plants, query);
    if (match) {
      setQuery('');
      setError('');
      onClose();
      onSelectCode(match.variant.code, true);
      return;
    }
    if (suggestions.length > 0) {
      const first = suggestions[0];
      setQuery('');
      setError('');
      onClose();
      onSelectCode(first.variant.code, false);
      return;
    }
    setError(`No plant or display tag matched "${query.trim()}". Check the stake code (e.g. MON06).`);
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      aria-labelledby="lookup-dialog-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="modal-header">
        <h1 id="lookup-dialog-title">Look Up by Tag Code or Name</h1>
        <form method="dialog">
          <button type="submit" className="icon-btn" aria-label="Close code lookup">
            <X size={20} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </form>
      </div>

      <div className="modal-body">
        <search>
          <form onSubmit={handleSubmit}>
            <label
              htmlFor="modal-lookup-input"
              style={{ display: 'block', fontSize: '0.84rem', color: 'var(--color-ink-secondary)', marginBottom: '0.5rem' }}
            >
              Type the alphanumeric code printed under the pot QR or search any plant name.
            </label>
            <div style={{ display: 'flex', border: '1px solid var(--color-ink-strong)', background: '#fff' }}>
              <input
                id="modal-lookup-input"
                type="search"
                autoFocus
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. MON10, SNK04, Monstera"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="search"
                style={{ flex: 1, minInlineSize: 0, minBlockSize: '50px', padding: '0.7rem 1rem', border: 0, fontSize: 'max(1rem, 0.9375rem)' }}
              />
              <button type="submit" className="hero-lookup-submit" aria-label="Search plants">
                <Search size={16} aria-hidden="true" style={{ display: 'inline', verticalAlign: 'middle' }} />
              </button>
            </div>
          </form>
        </search>

        {error && (
          <p role="alert" style={{ marginTop: '0.75rem', fontSize: '0.84rem', color: 'var(--color-danger)' }}>
            {error}
          </p>
        )}

        {suggestions.length > 0 && (
          <ul style={{ marginTop: '1rem', border: '1px solid var(--color-border)' }}>
            {suggestions.map(({ plant, variant }) => (
              <li key={variant.code}>
                <button
                  type="button"
                  className="suggestion-item"
                  onClick={() => {
                    setQuery('');
                    onClose();
                    onSelectCode(variant.code, true);
                  }}
                >
                  <span className="suggestion-meta">
                    <img src={variant.image} alt="" className="suggestion-thumb" />
                    <span>
                      <span className="suggestion-title" style={{ display: 'block' }}>{plant.name}</span>
                      <span className="suggestion-sub">{variant.label} · {plant.location.zoneName}</span>
                    </span>
                  </span>
                  <span className="suggestion-right">
                    <span className="suggestion-code">{variant.code}</span>
                    <span className="suggestion-price price-text">{formatPrice(variant.price)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <div style={{ marginTop: '1.25rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>Quick tags:</span>
            {FEATURED_LOOKUP_CODES.slice(0, 4).map((code) => (
              <button
                key={code}
                type="button"
                className="sample-chip"
                onClick={() => {
                  setQuery('');
                  onClose();
                  onSelectCode(code, true);
                }}
              >
                {code}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              onClose();
              onSwitchToScanner();
            }}
          >
            <QrIcon size={14} aria-hidden="true" />
            Use Camera
          </button>
        </div>
      </div>
    </dialog>
  );
}
