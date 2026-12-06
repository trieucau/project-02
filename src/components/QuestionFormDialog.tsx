import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type {
  QuestionFormErrors,
  QuestionFormValues,
  QuestionMutationInput,
} from '../types/question';
import {
  loadFromIndexedDB,
  removeFromIndexedDB,
  saveToIndexedDB,
} from '../utils/draftStorage';
import {
  buildQuestionMutationInput,
  clearFormFieldError,
  createEmptyFormValues,
  revokeFormDraftPreviews,
} from '../utils/questionForm';
import { hasValidationErrors, validateQuestionForm } from '../utils/validation';
import { InlineAlert } from './InlineAlert';
import { QuestionFormFields } from './QuestionFormFields';

interface QuestionFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (input: QuestionMutationInput) => void;
}

const DRAFT_KEY = 'new-question-draft';

export function QuestionFormDialog({
  isOpen,
  onClose,
  onSubmit,
}: QuestionFormDialogProps) {
  const [values, setValues] = useState<QuestionFormValues>(createEmptyFormValues);
  const [errors, setErrors] = useState<QuestionFormErrors>({});
  const [hasSavedDraft, setHasSavedDraft] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const contentInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let cancelled = false;
    setValues(createEmptyFormValues());
    setErrors({});
    setHasSavedDraft(false);
    setIsSaving(false);
    contentInputRef.current?.focus();

    void loadFromIndexedDB<QuestionFormValues>(DRAFT_KEY).then((draft) => {
      if (!cancelled && draft && draft.content.trim().length > 0) {
        setHasSavedDraft(true);
      }
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelled = true;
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
    setValues((prev) => {
      const next = { ...prev, [field]: value };
      void saveToIndexedDB(DRAFT_KEY, {
        ...next,
        draftAttachments: [],
        options: next.options.map((o) => ({
          label: o.label,
          text: o.text,
          isCorrect: o.isCorrect,
        })),
      });
      return next;
    });
    setErrors((prev) => clearFormFieldError(prev, field));
  };

  const handleRestoreDraft = async () => {
    const draft = await loadFromIndexedDB<QuestionFormValues>(DRAFT_KEY);
    if (draft) {
      setValues({
        ...createEmptyFormValues(),
        ...draft,
        draftAttachments: [],
      });
      setHasSavedDraft(false);
    }
  };

  const handleCancel = () => {
    revokeFormDraftPreviews(values);
    void removeFromIndexedDB(DRAFT_KEY);
    onClose();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateQuestionForm(values);

    if (hasValidationErrors(validationErrors)) {
      setErrors(validationErrors);
      return;
    }

    setIsSaving(true);
    try {
      const payload = await buildQuestionMutationInput(values);
      onSubmit(payload);
      revokeFormDraftPreviews(values);
      void removeFromIndexedDB(DRAFT_KEY);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="dialog-backdrop" onClick={handleCancel}>
      <div
        className="dialog-panel dialog-panel--lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-question-dialog-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dialog-header">
          <div>
            <h2 id="add-question-dialog-title" className="dialog-title">
              Thêm mới câu hỏi
            </h2>
            <p className="dialog-subtitle">
              Thiết lập đầy đủ thuộc tính sư phạm, công thức & hình ảnh minh họa
            </p>
          </div>
          <button
            type="button"
            className="dialog-close-btn"
            aria-label="Đóng hộp thoại"
            onClick={handleCancel}
          >
            <X size={18} />
          </button>
        </div>

        {hasSavedDraft && (
          <InlineAlert
            tone="warning"
            message="Phát hiện bản nháp chưa lưu trong IndexedDB từ phiên trước."
            actionLabel="Khôi phục bản nháp"
            onAction={handleRestoreDraft}
            onDismiss={() => {
              void removeFromIndexedDB(DRAFT_KEY);
              setHasSavedDraft(false);
            }}
            className="inline-alert--flush"
          />
        )}

        <form className="dialog-form" noValidate onSubmit={handleSubmit}>
          <div className="dialog-body dialog-body--scroll">
            {hasValidationErrors(errors) && (
              <InlineAlert
                tone="error"
                message={`Có ${Object.keys(errors).length} trường thông tin chưa hợp lệ. Vui lòng kiểm tra các mục được đánh dấu bên dưới.`}
              />
            )}
            <QuestionFormFields
              idPrefix="add"
              values={values}
              errors={errors}
              contentInputRef={contentInputRef}
              onUpdateField={updateField}
            />
          </div>

          <div className="dialog-footer">
            <button
              type="button"
              className="btn-secondary"
              disabled={isSaving}
              onClick={handleCancel}
            >
              Hủy
            </button>
            <button type="submit" className="btn-primary" disabled={isSaving}>
              {isSaving ? 'Đang lưu...' : 'Lưu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
