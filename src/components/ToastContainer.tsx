import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { NoticeTone, ToastMessage } from '../types/question';

interface ToastContainerProps {
  toasts: ToastMessage[];
  defaultDurationMs: number;
  onAction: (toast: ToastMessage) => void;
  onDismiss: (id: string) => void;
}

const ICONS: Record<NoticeTone, typeof Info> = {
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
  info: Info,
};

interface ToastCardProps {
  toast: ToastMessage;
  defaultDurationMs: number;
  onAction: (toast: ToastMessage) => void;
  onDismiss: (id: string) => void;
}

function ToastCard({
  toast,
  defaultDurationMs,
  onAction,
  onDismiss,
}: ToastCardProps) {
  const effectiveDuration =
    toast.durationMs !== undefined ? toast.durationMs : defaultDurationMs;
  const [remainingMs, setRemainingMs] = useState(effectiveDuration);
  const [isPaused, setIsPaused] = useState(false);
  const remainingRef = useRef(effectiveDuration);

  useEffect(() => {
    remainingRef.current = effectiveDuration;
    setRemainingMs(effectiveDuration);
  }, [toast.id, effectiveDuration]);

  useEffect(() => {
    if (effectiveDuration <= 0 || isPaused) {
      return;
    }

    const tickMs = 100;
    const timer = window.setInterval(() => {
      const next = Math.max(0, remainingRef.current - tickMs);
      remainingRef.current = next;
      setRemainingMs(next);
      if (next <= 0) {
        window.clearInterval(timer);
        onDismiss(toast.id);
      }
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [toast.id, effectiveDuration, isPaused, onDismiss]);

  const Icon = ICONS[toast.tone];
  const isAssertive = toast.tone === 'error' || toast.tone === 'warning';
  const progressPercent =
    effectiveDuration > 0
      ? Math.max(0, Math.min(100, (remainingMs / effectiveDuration) * 100))
      : 0;
  const remainingSeconds = Math.max(1, Math.ceil(remainingMs / 1000));

  return (
    <div
      className={`toast-card toast-card--${toast.tone}`}
      role={isAssertive ? 'alert' : 'status'}
      aria-live={isAssertive ? 'assertive' : 'polite'}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
    >
      <div className="toast-card-main">
        <Icon size={18} className="toast-card-icon" aria-hidden="true" />

        <div className="toast-card-body">
          <div className="toast-card-message">{toast.message}</div>
          {toast.detail && (
            <div className="toast-card-detail">{toast.detail}</div>
          )}
          {toast.actionLabel && (
            <div className="toast-card-actions">
              <button
                type="button"
                className="btn-toast-action"
                onClick={() => onAction(toast)}
              >
                {toast.actionType === 'undo' && (
                  <RotateCcw size={12} aria-hidden="true" />
                )}
                {toast.actionLabel}
              </button>
            </div>
          )}
        </div>

        <div className="toast-card-meta">
          {effectiveDuration > 0 && (
            <span
              className="toast-timer-badge"
              title={
                isPaused
                  ? 'Đang tạm dừng bộ đếm khi trỏ chuột'
                  : `Tự đóng sau ${remainingSeconds} giây`
              }
            >
              <Clock size={11} aria-hidden="true" />
              {isPaused ? 'Dừng' : `${remainingSeconds}s`}
            </span>
          )}
          <button
            type="button"
            className="btn-toast-close"
            aria-label="Đóng thông báo"
            onClick={() => onDismiss(toast.id)}
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {effectiveDuration > 0 && (
        <div className="toast-progress-track" aria-hidden="true">
          <div
            className="toast-progress-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      )}
    </div>
  );
}

export function ToastContainer({
  toasts,
  defaultDurationMs,
  onAction,
  onDismiss,
}: ToastContainerProps) {
  if (toasts.length === 0) {
    return null;
  }

  return (
    <aside
      className="toast-viewport"
      aria-label="Thông báo hệ thống"
    >
      {toasts.map((toast) => (
        <ToastCard
          key={toast.id}
          toast={toast}
          defaultDurationMs={defaultDurationMs}
          onAction={onAction}
          onDismiss={onDismiss}
        />
      ))}
    </aside>
  );
}
