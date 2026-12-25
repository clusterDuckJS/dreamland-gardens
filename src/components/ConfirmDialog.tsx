import { useRef } from 'react';
import { X } from 'lucide-react';
import { useDialogLightDismiss } from '../utils/dialog';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  busy = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  useDialogLightDismiss(dialogRef, open, onCancel);

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      style={{ inlineSize: 'min(92dvw, 440px)' }}
      aria-labelledby="confirm-dialog-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="modal-header">
        <h1 id="confirm-dialog-title">{title}</h1>
        <form method="dialog">
          <button type="submit" className="icon-btn" aria-label="Close confirmation dialog">
            <X size={20} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </form>
      </div>
      <div className="modal-body">
        <p style={{ fontSize: '0.9rem', color: 'var(--color-ink-secondary)', marginBottom: '1.5rem' }}>
          {message}
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onCancel}
            autoFocus
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-sm"
            style={{ background: 'var(--color-danger)', borderColor: 'var(--color-danger)', color: '#fff' }}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
