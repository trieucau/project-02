import {
  BLOOM_OPTIONS,
  DIFFICULTY_OPTIONS,
  GRADE_OPTIONS,
  QUESTION_TYPE_OPTIONS,
  STATUS_OPTIONS,
  SUBJECT_OPTIONS,
} from '../constants/question';
import type {
  BloomLevel,
  DifficultyLevel,
  GradeLevel,
  QuestionFormErrors,
  QuestionFormValues,
  QuestionStatus,
  QuestionSubject,
  QuestionType,
} from '../types/question';
import { stripHtmlToText } from './mathRenderer';

export const CONTENT_MIN_LENGTH = 10;
export const CONTENT_MAX_LENGTH = 1000;
export const MIN_ESTIMATED_SECONDS = 10;
export const MAX_ESTIMATED_SECONDS = 3600;

export function validateQuestionForm(
  values: QuestionFormValues,
): QuestionFormErrors {
  const errors: QuestionFormErrors = {};
  const trimmedContent = stripHtmlToText(values.content);

  if (!trimmedContent) {
    errors.content = 'Vui lòng nhập nội dung câu hỏi.';
  } else if (trimmedContent.length < CONTENT_MIN_LENGTH) {
    errors.content = `Nội dung câu hỏi phải có ít nhất ${CONTENT_MIN_LENGTH} ký tự.`;
  } else if (trimmedContent.length > CONTENT_MAX_LENGTH) {
    errors.content = `Nội dung câu hỏi không được vượt quá ${CONTENT_MAX_LENGTH} ký tự.`;
  }

  if (
    !values.questionType ||
    !QUESTION_TYPE_OPTIONS.includes(values.questionType as QuestionType)
  ) {
    errors.questionType = 'Vui lòng chọn loại câu hỏi.';
  }

  if (
    !values.subject ||
    !SUBJECT_OPTIONS.includes(values.subject as QuestionSubject)
  ) {
    errors.subject = 'Vui lòng chọn môn học.';
  }

  if (
    !values.gradeLevel ||
    !GRADE_OPTIONS.includes(values.gradeLevel as GradeLevel)
  ) {
    errors.gradeLevel = 'Vui lòng chọn khối lớp.';
  }

  if (!values.topic.trim()) {
    errors.topic = 'Vui lòng nhập hoặc chọn chuyên đề.';
  }

  if (
    !values.bloomLevel ||
    !BLOOM_OPTIONS.includes(values.bloomLevel as BloomLevel)
  ) {
    errors.bloomLevel = 'Vui lòng chọn mức nhận thức Bloom.';
  }

  if (
    !values.difficulty ||
    !DIFFICULTY_OPTIONS.includes(values.difficulty as DifficultyLevel)
  ) {
    errors.difficulty = 'Vui lòng chọn độ khó.';
  }

  if (
    !values.status ||
    !STATUS_OPTIONS.includes(values.status as QuestionStatus)
  ) {
    errors.status = 'Vui lòng chọn trạng thái.';
  }

  if (!values.author.trim()) {
    errors.author = 'Vui lòng nhập tên người biên soạn.';
  }

  const parsedSeconds = Number(values.estimatedSeconds);
  if (
    !values.estimatedSeconds.trim() ||
    !Number.isFinite(parsedSeconds) ||
    !Number.isInteger(parsedSeconds) ||
    parsedSeconds < MIN_ESTIMATED_SECONDS ||
    parsedSeconds > MAX_ESTIMATED_SECONDS
  ) {
    errors.estimatedSeconds = `Thời gian dự kiến phải là số nguyên từ ${MIN_ESTIMATED_SECONDS} đến ${MAX_ESTIMATED_SECONDS} giây.`;
  }

  if (
    values.questionType === 'single_choice' ||
    values.questionType === 'multiple_choice'
  ) {
    const filledOptions = values.options.filter(
      (opt) => opt.text.trim().length > 0,
    );
    const correctCount = filledOptions.filter((opt) => opt.isCorrect).length;
    if (filledOptions.length < 2) {
      errors.options = 'Câu hỏi trắc nghiệm cần ít nhất 2 phương án trả lời.';
    } else if (values.questionType === 'single_choice' && correctCount !== 1) {
      errors.options = 'Trắc nghiệm 1 đáp án phải chọn chính xác 1 đáp án đúng.';
    } else if (values.questionType === 'multiple_choice' && correctCount < 1) {
      errors.options = 'Trắc nghiệm nhiều đáp án cần ít nhất 1 đáp án đúng.';
    }
  }

  return errors;
}

export function hasValidationErrors(errors: QuestionFormErrors): boolean {
  return Object.keys(errors).length > 0;
}
