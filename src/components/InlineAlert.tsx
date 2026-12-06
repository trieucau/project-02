import {
  AlertTriangle,
  CheckCircle2,
  Info,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import type { NoticeTone } from '../types/question';

interface InlineAlertProps {
  tone: NoticeTone;
  message: string;
  detail?: string;
  actionLabel?: string;
  isUndoAction?: boolean;
  onAction?: () => void;
  onDismiss?: () => void;
  className?: string;
}

const ICONS: Record<NoticeTone, typeof Info> = {
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
  info: Info,
};

export function InlineAlert({
  tone,
  message,
  detail,
  actionLabel,
  isUndoAction = false,
  onAction,
  onDismiss,
  className = '',
}: InlineAlertProps) {
  const Icon = ICONS[tone];
  const isAssertive = tone === 'error' || tone === 'warning';

  return (
    <div
      className={`inline-alert inline-alert--${tone} ${className}`.trim()}
      role={isAssertive ? 'alert' : 'status'}
      aria-live={isAssertive ? 'assertive' : 'polite'}
    >
      <Icon size={16} className="inline-alert-icon" aria-hidden="true" />

      <div className="inline-alert-body">
        <span className="inline-alert-msg">{message}</span>
        {detail && <span className="inline-alert-detail">{detail}</span>}
      </div>

      <div className="inline-alert-actions">
        {actionLabel && onAction && (
          <button
            type="button"
            className="inline-alert-btn"
            onClick={onAction}
          >
            {isUndoAction && <RotateCcw size={12} aria-hidden="true" />}
            {actionLabel}
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            className="inline-alert-close"
            aria-label="Đóng thông báo"
            onClick={onDismiss}
          >
            <X size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
