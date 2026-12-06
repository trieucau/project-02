import { useEffect, useRef, useState } from 'react';
import {
  STATUS_CONFIG,
  STATUS_OPTIONS,
  SUBJECT_OPTIONS,
} from '../constants/question';
import type {
  NewQuestionInput,
  QuestionFormErrors,
  QuestionFormValues,
  QuestionStatus,
  QuestionSubject,
} from '../types/question';
import {
  CONTENT_MAX_LENGTH,
  hasValidationErrors,
  validateQuestionForm,
} from '../utils/validation';

interface AddQuestionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (input: NewQuestionInput) => void;
}

const INITIAL_FORM_VALUES: QuestionFormValues = {
  content: '',
  subject: '',
  status: '',
};

export function AddQuestionDialog({
  isOpen,
  onClose,
  onSubmit,
}: AddQuestionDialogProps) {
  const [values, setValues] = useState<QuestionFormValues>(INITIAL_FORM_VALUES);
  const [errors, setErrors] = useState<QuestionFormErrors>({});
  const contentInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setValues(INITIAL_FORM_VALUES);
    setErrors({});
    contentInputRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const updateField = <K extends keyof QuestionFormValues>(
    field: K,
    value: QuestionFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) {
        return prev;
      }
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateQuestionForm(values);

    if (hasValidationErrors(validationErrors)) {
      setErrors(validationErrors);
      return;
    }

    onSubmit({
      content: values.content.trim(),
      subject: values.subject as QuestionSubject,
      status: values.status as QuestionStatus,
    });
    onClose();
  };

  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <div
        className="dialog-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-question-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="dialog-header">
          <h2 id="add-question-dialog-title" className="dialog-title">
            Thêm mới câu hỏi
          </h2>
          <button
            type="button"
            className="dialog-close-btn"
            aria-label="Đóng hộp thoại"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <form className="dialog-form" noValidate onSubmit={handleSubmit}>
          <div className="dialog-body">
            <div className="form-field">
              <label htmlFor="new-question-content" className="field-label">
                Nội dung câu hỏi <span className="required-mark">*</span>
              </label>
              <textarea
                ref={contentInputRef}
                id="new-question-content"
                rows={4}
                maxLength={CONTENT_MAX_LENGTH + 50}
                className={`control-textarea${errors.content ? ' control-invalid' : ''}`}
                placeholder="Nhập nội dung câu hỏi (10 - 500 ký tự)..."
                value={values.content}
                aria-required="true"
                aria-invalid={Boolean(errors.content)}
                aria-describedby={errors.content ? 'error-content' : undefined}
                onChange={(event) => updateField('content', event.target.value)}
              />
              {errors.content && (
                <p id="error-content" className="field-error" role="alert">
                  {errors.content}
                </p>
              )}
            </div>

            <div className="form-row">
              <div className="form-field">
                <label htmlFor="new-question-subject" className="field-label">
                  Môn học <span className="required-mark">*</span>
                </label>
                <select
                  id="new-question-subject"
                  className={`control-select${errors.subject ? ' control-invalid' : ''}`}
                  value={values.subject}
                  aria-required="true"
                  aria-invalid={Boolean(errors.subject)}
                  aria-describedby={errors.subject ? 'error-subject' : undefined}
                  onChange={(event) =>
                    updateField(
                      'subject',
                      event.target.value as QuestionSubject | '',
                    )
                  }
                >
                  <option value="">-- Chọn môn học --</option>
                  {SUBJECT_OPTIONS.map((subject) => (
                    <option key={subject} value={subject}>
                      {subject}
                    </option>
                  ))}
                </select>
                {errors.subject && (
                  <p id="error-subject" className="field-error" role="alert">
                    {errors.subject}
                  </p>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="new-question-status" className="field-label">
                  Trạng thái <span className="required-mark">*</span>
                </label>
                <select
                  id="new-question-status"
                  className={`control-select${errors.status ? ' control-invalid' : ''}`}
                  value={values.status}
                  aria-required="true"
                  aria-invalid={Boolean(errors.status)}
                  aria-describedby={errors.status ? 'error-status' : undefined}
                  onChange={(event) =>
                    updateField(
                      'status',
                      event.target.value as QuestionStatus | '',
                    )
                  }
                >
                  <option value="">-- Chọn trạng thái --</option>
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_CONFIG[status].label}
                    </option>
                  ))}
                </select>
                {errors.status && (
                  <p id="error-status" className="field-error" role="alert">
                    {errors.status}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="dialog-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="btn-primary">
              Lưu
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
