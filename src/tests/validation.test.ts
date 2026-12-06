import { describe, expect, it } from 'vitest';
import {
  CONTENT_MAX_LENGTH,
  hasValidationErrors,
  validateQuestionForm,
} from '../utils/validation';

describe('validateQuestionForm', () => {
  it('trả về đầy đủ lỗi khi bỏ trống các trường bắt buộc', () => {
    const errors = validateQuestionForm({
      content: '',
      subject: '',
      status: '',
    });

    expect(hasValidationErrors(errors)).toBe(true);
    expect(errors.content).toBe('Vui lòng nhập nội dung câu hỏi.');
    expect(errors.subject).toBe('Vui lòng chọn môn học.');
    expect(errors.status).toBe('Vui lòng chọn trạng thái.');
  });

  it('báo lỗi khi nội dung chỉ chứa khoảng trắng hoặc ngắn hơn 10 ký tự', () => {
    const whitespaceErrors = validateQuestionForm({
      content: '     ',
      subject: 'Toán học',
      status: 'active',
    });
    expect(whitespaceErrors.content).toBe('Vui lòng nhập nội dung câu hỏi.');

    const shortErrors = validateQuestionForm({
      content: 'Ngắn quá',
      subject: 'Toán học',
      status: 'active',
    });
    expect(shortErrors.content).toBe(
      'Nội dung câu hỏi phải có ít nhất 10 ký tự.',
    );
  });

  it('báo lỗi khi nội dung vượt quá 500 ký tự', () => {
    const errors = validateQuestionForm({
      content: 'a'.repeat(CONTENT_MAX_LENGTH + 1),
      subject: 'Vật lý',
      status: 'draft',
    });

    expect(errors.content).toBe(
      'Nội dung câu hỏi không được vượt quá 500 ký tự.',
    );
  });

  it('không trả về lỗi khi dữ liệu hợp lệ', () => {
    const errors = validateQuestionForm({
      content: '  Giải phương trình bậc hai ax^2 + bx + c = 0.  ',
      subject: 'Toán học',
      status: 'active',
    });

    expect(hasValidationErrors(errors)).toBe(false);
    expect(errors).toEqual({});
  });
});
