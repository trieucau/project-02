import { RotateCcw, X } from 'lucide-react';
import { useEffect } from 'react';
import type { ToastMessage } from '../types/question';

interface ToastBannerProps {
  toast: ToastMessage | null;
  onUndo: () => void;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onUndo, onDismiss }: ToastBannerProps) {
  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = window.setTimeout(onDismiss, toast.canUndo ? 7000 : 4000);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) {
    return null;
  }

  return (
    <div
      className={`toast-banner toast-banner--${toast.tone}`}
      role="status"
      aria-live="polite"
    >
      <span>{toast.message}</span>
      <div className="toast-actions">
        {toast.canUndo && (
          <button
            type="button"
            className="btn-toast-undo"
            onClick={() => {
              onUndo();
              onDismiss();
            }}
          >
            <RotateCcw size={13} aria-hidden="true" />
            Hoàn tác
          </button>
        )}
        <button
          type="button"
          className="btn-toast-close"
          aria-label="Đóng thông báo"
          onClick={onDismiss}
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
