import { STATUS_CONFIG } from '../constants/question';
import type { QuestionStatus } from '../types/question';

interface StatusBadgeProps {
  status: QuestionStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  return (
    <span className={`status-badge status-badge--${config.tone}`}>
      {config.label}
    </span>
  );
}
