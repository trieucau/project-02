import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type {
  BloomLevel,
  DifficultyLevel,
  GradeLevel,
  QuestionFormErrors,
  QuestionFormValues,
  QuestionMutationInput,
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
  const contentInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let cancelled = false;
    setValues(createEmptyFormValues());
    setErrors({});
    setHasSavedDraft(false);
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
      void saveToIndexedDB(DRAFT_KEY, next);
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
      setValues(draft);
      setHasSavedDraft(false);
    }
  };

  const handleCancel = () => {
    void removeFromIndexedDB(DRAFT_KEY);
    onClose();
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateQuestionForm(values);

    if (hasValidationErrors(validationErrors)) {
      setErrors(validationErrors);
      return;
    }

    const tags = values.tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const isChoiceType =
      values.questionType === 'single_choice' ||
      values.questionType === 'multiple_choice';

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
      options: isChoiceType
        ? values.options.filter((opt) => opt.text.trim().length > 0)
        : [],
      explanation: values.explanation.trim(),
      estimatedSeconds: Number(values.estimatedSeconds),
      author: values.author.trim(),
    });
    void removeFromIndexedDB(DRAFT_KEY);
    onClose();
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
              Thiết lập đầy đủ thuộc tính sư phạm, tương tác & kiểm duyệt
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
          <div className="draft-banner">
            <span>Phát hiện bản nháp chưa lưu trong IndexedDB.</span>
            <button
              type="button"
              className="btn-link-clear"
              onClick={handleRestoreDraft}
            >
              Khôi phục bản nháp
            </button>
          </div>
        )}

        <form className="dialog-form" noValidate onSubmit={handleSubmit}>
          <div className="dialog-body dialog-body--scroll">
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
              onClick={handleCancel}
            >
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
