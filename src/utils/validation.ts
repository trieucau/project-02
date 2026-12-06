import { STATUS_OPTIONS, SUBJECT_OPTIONS } from '../constants/question';
import type {
  QuestionFormErrors,
  QuestionFormValues,
  QuestionStatus,
  QuestionSubject,
} from '../types/question';

export const CONTENT_MIN_LENGTH = 10;
export const CONTENT_MAX_LENGTH = 500;

export function validateQuestionForm(
  values: QuestionFormValues,
): QuestionFormErrors {
  const errors: QuestionFormErrors = {};
  const trimmedContent = values.content.trim();

  if (!trimmedContent) {
    errors.content = 'Vui lòng nhập nội dung câu hỏi.';
  } else if (trimmedContent.length < CONTENT_MIN_LENGTH) {
    errors.content = `Nội dung câu hỏi phải có ít nhất ${CONTENT_MIN_LENGTH} ký tự.`;
  } else if (trimmedContent.length > CONTENT_MAX_LENGTH) {
    errors.content = `Nội dung câu hỏi không được vượt quá ${CONTENT_MAX_LENGTH} ký tự.`;
  }

  if (
    !values.subject ||
    !SUBJECT_OPTIONS.includes(values.subject as QuestionSubject)
  ) {
    errors.subject = 'Vui lòng chọn môn học.';
  }

  if (
    !values.status ||
    !STATUS_OPTIONS.includes(values.status as QuestionStatus)
  ) {
    errors.status = 'Vui lòng chọn trạng thái.';
  }

  return errors;
}

export function hasValidationErrors(errors: QuestionFormErrors): boolean {
  return Object.keys(errors).length > 0;
}
