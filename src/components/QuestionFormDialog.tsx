import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  commitDraftAttachments,
  revokeDraftPreviews,
} from '../services/mediaStorage';
import type {
  BloomLevel,
  DifficultyLevel,
  GradeLevel,
  QuestionFormErrors,
  QuestionFormValues,
  QuestionMutationInput,
  QuestionOption,
  QuestionStatus,
  QuestionSubject,
  QuestionType,
} from '../types/question';
import {
  loadFromIndexedDB,
  removeFromIndexedDB,
  saveToIndexedDB,
} from '../utils/draftStorage';
import { hasValidationErrors, validateQuestionForm } from '../utils/validation';
import { InlineAlert } from './InlineAlert';
import { QuestionFormFields } from './QuestionFormFields';

interface QuestionFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (input: QuestionMutationInput) => void;
}

const DRAFT_KEY = 'new-question-draft';

function createEmptyFormValues(): QuestionFormValues {
  return {
    content: '',
    questionType: '',
    subject: '',
    gradeLevel: '',
    topic: '',
    bloomLevel: '',
    difficulty: '',
    status: '',
    tagsText: '',
    options: [
      { label: 'A', text: '', isCorrect: false },
      { label: 'B', text: '', isCorrect: false },
      { label: 'C', text: '', isCorrect: false },
      { label: 'D', text: '', isCorrect: false },
    ],
    explanation: '',
    estimatedSeconds: '60',
    author: 'Nguyễn Minh Anh',
    draftAttachments: [],
  };
}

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
    setErrors((prev) => {
      const errKey = field as keyof QuestionFormErrors;
      if (!prev[errKey]) {
        return prev;
      }
      const next = { ...prev };
      delete next[errKey];
      return next;
    });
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

  const cleanupTempPreviews = () => {
    revokeDraftPreviews(values.draftAttachments);
    const optDrafts = values.options
      .map((o) => o.draftAttachment)
      .filter((d): d is NonNullable<typeof d> => Boolean(d));
    revokeDraftPreviews(optDrafts);
  };

  const handleCancel = () => {
    cleanupTempPreviews();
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
      const committedAttachments = await commitDraftAttachments(
        values.draftAttachments,
      );

      const isChoiceType =
        values.questionType === 'single_choice' ||
        values.questionType === 'multiple_choice';

      const finalOptions: QuestionOption[] = [];
      if (isChoiceType) {
        for (const opt of values.options) {
          if (opt.text.trim().length === 0 && !opt.draftAttachment) {
            continue;
          }
          let committedOptImg = opt.attachment;
          if (opt.draftAttachment) {
            const [saved] = await commitDraftAttachments([opt.draftAttachment]);
            committedOptImg = saved;
          }
          finalOptions.push({
            label: opt.label,
            text: opt.text,
            isCorrect: opt.isCorrect,
            attachment: committedOptImg,
          });
        }
      }

      const tags = values.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      onSubmit({
        content: values.content.trim(),
        questionType: values.questionType as QuestionType,
        subject: values.subject as QuestionSubject,
        gradeLevel: values.gradeLevel as GradeLevel,
        topic: values.topic.trim(),
        bloomLevel: values.bloomLevel as BloomLevel,
        difficulty: values.difficulty as DifficultyLevel,
        status: values.status as QuestionStatus,
        tags,
        options: finalOptions,
        explanation: values.explanation.trim(),
        estimatedSeconds: Number(values.estimatedSeconds),
        author: values.author.trim(),
        attachments: committedAttachments,
      });

      cleanupTempPreviews();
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
