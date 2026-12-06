import {
  BLOOM_CONFIG,
  DIFFICULTY_CONFIG,
  QUESTION_TYPE_CONFIG,
  STATUS_CONFIG,
} from '../constants/question';
import type {
  BloomLevel,
  DifficultyLevel,
  QuestionStatus,
  QuestionType,
} from '../types/question';

export function StatusBadge({ status }: { status: QuestionStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span className={`badge badge-status--${cfg.tone}`}>{cfg.label}</span>
  );
}

export function BloomBadge({ level }: { level: BloomLevel }) {
  const cfg = BLOOM_CONFIG[level];
  return (
    <span className={`badge badge-bloom--${cfg.tone}`}>{cfg.label}</span>
  );
}

export function DifficultyBadge({ level }: { level: DifficultyLevel }) {
  const cfg = DIFFICULTY_CONFIG[level];
  return (
    <span className={`badge badge-diff--${cfg.tone}`}>{cfg.label}</span>
  );
}

export function QuestionTypeBadge({ type }: { type: QuestionType }) {
  const cfg = QUESTION_TYPE_CONFIG[type];
  return (
    <span className="badge badge-type" title={cfg.label}>
      {cfg.shortLabel}
    </span>
  );
}
