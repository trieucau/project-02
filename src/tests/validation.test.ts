import { describe, expect, it } from 'vitest';
import { renderSafeMathHtml, stripHtmlToText } from '../utils/mathRenderer';
import {
  CONTENT_MAX_LENGTH,
  hasValidationErrors,
  validateQuestionForm,
} from '../utils/validation';

const VALID_FORM = {
  content: 'Giải phương trình bậc hai $x^2 - 5x + 6 = 0$.',
  questionType: 'single_choice' as const,
  subject: 'Toán học' as const,
  gradeLevel: 'Lớp 10' as const,
  topic: 'Hàm số & Cực trị',
  bloomLevel: 'Thông hiểu' as const,
  difficulty: 'Trung bình' as const,
  status: 'active' as const,
  tagsText: 'phuong-trinh',
  options: [
    { label: 'A', text: '$x = 2; x = 3$', isCorrect: true },
    { label: 'B', text: '$x = -2; x = -3$', isCorrect: false },
  ],
  explanation: 'Phân tích thành nhân tử $(x-2)(x-3)=0$.',
  estimatedSeconds: '60',
  author: 'Nguyễn Minh Anh',
  draftAttachments: [],
};

describe('validateQuestionForm (v2 Enterprise)', () => {
  it('trả về đầy đủ lỗi khi bỏ trống các trường bắt buộc', () => {
    const errors = validateQuestionForm({
      content: '   ',
      questionType: '',
      subject: '',
      gradeLevel: '',
      topic: '',
      bloomLevel: '',
      difficulty: '',
      status: '',
      tagsText: '',
      options: [],
      explanation: '',
      estimatedSeconds: '',
      author: '',
      draftAttachments: [],
    });

    expect(hasValidationErrors(errors)).toBe(true);
    expect(errors.content).toBe('Vui lòng nhập nội dung câu hỏi.');
    expect(errors.questionType).toBe('Vui lòng chọn loại câu hỏi.');
    expect(errors.subject).toBe('Vui lòng chọn môn học.');
    expect(errors.gradeLevel).toBe('Vui lòng chọn khối lớp.');
    expect(errors.topic).toBe('Vui lòng nhập hoặc chọn chuyên đề.');
    expect(errors.bloomLevel).toBe('Vui lòng chọn mức nhận thức Bloom.');
    expect(errors.difficulty).toBe('Vui lòng chọn độ khó.');
    expect(errors.status).toBe('Vui lòng chọn trạng thái.');
    expect(errors.author).toBe('Vui lòng nhập tên người biên soạn.');
    expect(errors.estimatedSeconds).toBeTruthy();
  });

  it('kiểm tra độ dài nội dung tối thiểu 10 ký tự và tối đa 1000 ký tự', () => {
    const tooShort = validateQuestionForm({ ...VALID_FORM, content: 'Ngắn quá' });
    expect(tooShort.content).toBe(
      'Nội dung câu hỏi phải có ít nhất 10 ký tự.',
    );

    const tooLong = validateQuestionForm({
      ...VALID_FORM,
      content: 'a'.repeat(CONTENT_MAX_LENGTH + 1),
    });
    expect(tooLong.content).toBe(
      'Nội dung câu hỏi không được vượt quá 1000 ký tự.',
    );
  });

  it('kiểm tra đáp án cho câu hỏi trắc nghiệm 1 đáp án và nhiều đáp án', () => {
    const noCorrect = validateQuestionForm({
      ...VALID_FORM,
      options: [
        { label: 'A', text: 'Đáp án A', isCorrect: false },
        { label: 'B', text: 'Đáp án B', isCorrect: false },
      ],
    });
    expect(noCorrect.options).toBe(
      'Trắc nghiệm 1 đáp án phải chọn chính xác 1 đáp án đúng.',
    );

    const tooFewOptions = validateQuestionForm({
      ...VALID_FORM,
      options: [{ label: 'A', text: 'Chỉ có 1', isCorrect: true }],
    });
    expect(tooFewOptions.options).toBe(
      'Câu hỏi trắc nghiệm cần ít nhất 2 phương án trả lời.',
    );
  });

  it('hợp lệ khi đầy đủ dữ liệu chuẩn', () => {
    const errors = validateQuestionForm(VALID_FORM);
    expect(hasValidationErrors(errors)).toBe(false);
    expect(errors).toEqual({});
  });

  it('tách text từ HTML CKEditor khi validate và render an toàn công thức mhchem + chống XSS', () => {
    const emptyHtmlErrors = validateQuestionForm({
      ...VALID_FORM,
      content: '<p>&nbsp;</p>',
    });
    expect(emptyHtmlErrors.content).toBe('Vui lòng nhập nội dung câu hỏi.');

    expect(stripHtmlToText('<p>Tính <strong>giá trị</strong> $\\ce{H2O}$</p>')).toBe(
      'Tính giá trị $\\ce{H2O}$',
    );

    const rendered = renderSafeMathHtml(
      '<p>Phản ứng: $\\ce{2H2 + O2 -> 2H2O}$</p><script>alert(1)</script>',
    );
    expect(rendered).toContain('katex');
    expect(rendered).not.toContain('<script>');
  });
});
