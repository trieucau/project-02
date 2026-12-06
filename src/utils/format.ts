import type { Question } from '../types/question';

/**
 * Định dạng chuỗi ngày YYYY-MM-DD sang DD/MM/YYYY để hiển thị nhất quán trên bảng.
 */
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

/**
 * Trả về ngày hiện tại theo múi giờ local dưới dạng YYYY-MM-DD.
 */
export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Sinh mã câu hỏi tiếp theo không trùng lặp dựa trên giá trị số lớn nhất hiện có.
 */
export function generateNextQuestionId(questions: readonly Question[]): string {
  let maxNumber = 0;
  for (const question of questions) {
    const match = /^Q(\d+)$/i.exec(question.id.trim());
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed > maxNumber) {
        maxNumber = parsed;
      }
    }
  }
  const nextNumber = maxNumber + 1;
  return `Q${String(nextNumber).padStart(3, '0')}`;
}
