import React, {useEffect} from 'react';

export default function ConfirmModal({
  open,
  title,
  message,
  confirmText = 'Ок',
  cancelText,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) {
      return;
    }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (onCancel) {
          onCancel();
        } else {
          onConfirm();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel, onConfirm]);

  if (!open) {
    return null;
  }

  return (
    <div className="modal-backdrop" onClick={onCancel || onConfirm}>
      <div
        className="modal-window modal-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="modal-close"
          onClick={onCancel || onConfirm}
          aria-label="Закрыть"
        >
          ×
        </button>

        {title && (
          <h3 className="h20" style={{marginBottom: 12}}>
            {title}
          </h3>
        )}
        <p
          className="p14"
          style={{color: 'var(--color-text)', marginBottom: 24}}
        >
          {message}
        </p>

        <div style={{display: 'flex', justifyContent: 'center', gap: 12}}>
          {cancelText && (
            <button
              type="button"
              className="btn"
              style={{background: 'var(--color-surface)'}}
              onClick={onCancel}
            >
              {cancelText}
            </button>
          )}
          <button type="button" className="btn btn-blue" onClick={onConfirm}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
