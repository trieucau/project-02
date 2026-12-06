import type { QuestionStatus, QuestionSubject } from '../types/question';

export const PAGE_SIZE = 10;

export const SUBJECT_OPTIONS: readonly QuestionSubject[] = [
  'Toán học',
  'Vật lý',
  'Hóa học',
  'Tiếng Anh',
  'Sinh học',
  'Ngữ văn',
] as const;

export const STATUS_CONFIG: Record<
  QuestionStatus,
  { label: string; tone: QuestionStatus }
> = {
  active: { label: 'Đang sử dụng', tone: 'active' },
  draft: { label: 'Bản nháp', tone: 'draft' },
  inactive: { label: 'Ngừng sử dụng', tone: 'inactive' },
};

export const STATUS_OPTIONS: readonly QuestionStatus[] = [
  'active',
  'draft',
  'inactive',
] as const;
