const EPOCH_BASE_MS = Date.UTC(2020, 0, 1);
const MS_PER_DAY = 86_400_000;

export function formatDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) {
    return isoDate;
  }
  const [year, month, day] = parts;
  if (!year || !month || !day) {
    return isoDate;
  }
  return `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${year}`;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isoDateToEpochDays(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map((v) => Number.parseInt(v, 10));
  if (!y || !m || !d) {
    return 0;
  }
  return Math.max(
    0,
    Math.floor((Date.UTC(y, m - 1, d) - EPOCH_BASE_MS) / MS_PER_DAY),
  );
}

export function epochDaysToIsoDate(days: number): string {
  const dt = new Date(EPOCH_BASE_MS + days * MS_PER_DAY);
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dt.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatNumber(value: number): string {
  return value.toLocaleString('vi-VN');
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem === 0 ? `${mins} phút` : `${mins}p ${rem}s`;
}

/**
 * Chuẩn hóa chuỗi tiếng Việt (lowercase + bỏ dấu) để tìm kiếm nhanh không phân biệt dấu.
 */
export function normalizeVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

/**
 * Tách phần văn bản thuần từ nội dung HTML CKEditor để kiểm tra độ dài & lập chỉ mục tìm kiếm.
 */
export function stripHtmlToText(input: string): string {
  return input
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}
