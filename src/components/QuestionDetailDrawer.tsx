import {
  CopyPlus,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { QUESTION_TYPE_CONFIG } from '../constants/question';
import {
  commitDraftAttachments,
  revokeDraftPreviews,
} from '../services/mediaStorage';
import type {
  BloomLevel,
  DifficultyLevel,
  DraftQuestionAttachment,
  GradeLevel,
  Question,
  QuestionAttachment,
  QuestionFormErrors,
  QuestionFormValues,
  QuestionMutationInput,
  QuestionOption,
  QuestionStatus,
  QuestionSubject,
  QuestionType,
} from '../types/question';
import { formatDate, formatDuration } from '../utils/format';
import { hasValidationErrors, validateQuestionForm } from '../utils/validation';
import {
  BloomBadge,
  DifficultyBadge,
  QuestionTypeBadge,
  StatusBadge,
} from './Badges';
import { InlineAlert } from './InlineAlert';
import { MathContent } from './MathContent';
import { ImageLightboxModal, MediaImage } from './MediaPreview';
import { QuestionFormFields } from './QuestionFormFields';

interface QuestionDetailDrawerProps {
  question: Question | null;
  onClose: () => void;
  onUpdate: (rowIndex: number, input: QuestionMutationInput) => void;
  onCloneVersion: (rowIndex: number) => void;
  onDelete: (rowIndex: number) => void;
}

function toFormValues(q: Question): QuestionFormValues {
  const defaultOptions = ['A', 'B', 'C', 'D'].map((label, idx) => {
    const existing = q.options[idx];
    return existing
      ? {
          ...existing,
          draftAttachment: existing.attachment
            ? {
                attachment: existing.attachment,
                previewUrl: existing.attachment.url ?? '',
              }
            : undefined,
        }
      : { label, text: '', isCorrect: false };
  });

  const draftAttachments: DraftQuestionAttachment[] = (q.attachments ?? []).map(
    (att) => ({
      attachment: att,
      previewUrl: att.url ?? '',
    }),
  );

  return {
    content: q.content,
    questionType: q.questionType,
    subject: q.subject,
    gradeLevel: q.gradeLevel,
    topic: q.topic,
    bloomLevel: q.bloomLevel,
    difficulty: q.difficulty,
    status: q.status,
    tagsText: q.tags.join(', '),
    options: defaultOptions,
    explanation: q.explanation,
    estimatedSeconds: String(q.estimatedSeconds),
    author: q.author,
    draftAttachments,
  };
}

export function QuestionDetailDrawer({
  question,
  onClose,
  onUpdate,
  onCloneVersion,
  onDelete,
}: QuestionDetailDrawerProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [values, setValues] = useState<QuestionFormValues | null>(null);
  const [errors, setErrors] = useState<QuestionFormErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [lightboxItem, setLightboxItem] = useState<{
    attachment: QuestionAttachment;
    url: string;
  } | null>(null);

  useEffect(() => {
    if (!question) {
      return;
    }
    setIsEditing(false);
    setConfirmDelete(false);
    setValues(toFormValues(question));
    setErrors({});
    setIsSaving(false);
    setLightboxItem(null);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !lightboxItem) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [question, onClose, lightboxItem]);

  if (!question || !values) {
    return null;
  }

  const isInUseActive = question.status === 'active' && question.usageCount > 0;

  const updateField = <K extends keyof QuestionFormValues>(
    field: K,
    value: QuestionFormValues[K],
  ) => {
    setValues((prev) => (prev ? { ...prev, [field]: value } : prev));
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

  const cleanupEditDrafts = () => {
    revokeDraftPreviews(values.draftAttachments);
    const optDrafts = values.options
      .map((o) => o.draftAttachment)
      .filter((d): d is NonNullable<typeof d> => Boolean(d));
    revokeDraftPreviews(optDrafts);
  };

  const handleSaveEdit = async (event: React.FormEvent<HTMLFormElement>) => {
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
          if (opt.draftAttachment?.pendingBlob) {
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

      onUpdate(question.rowIndex, {
        content: values.content.trim(),
        questionType: values.questionType as QuestionType,
        subject: values.subject as QuestionSubject,
        gradeLevel: values.gradeLevel as GradeLevel,
        topic: values.topic.trim(),
        bloomLevel: values.bloomLevel as BloomLevel,
        difficulty: values.difficulty as DifficultyLevel,
        status: values.status as QuestionStatus,
        tags: values.tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        options: finalOptions,
        explanation: values.explanation.trim(),
        estimatedSeconds: Number(values.estimatedSeconds),
        author: values.author.trim(),
        attachments: committedAttachments,
      });
      cleanupEditDrafts();
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="drawer-backdrop"
      onClick={() => {
        cleanupEditDrafts();
        onClose();
      }}
    >
      <aside
        className="drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-question-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-header">
          <div>
            <div className="drawer-id-row">
              <span className="cell-code">{question.code}</span>
              <span className="version-tag">v{question.version}</span>
              <StatusBadge status={question.status} />
            </div>
            <h2 id="drawer-question-title" className="drawer-title">
              {isEditing
                ? 'Chỉnh sửa câu hỏi'
                : `Chi tiết câu hỏi ${question.id}`}
            </h2>
          </div>

          <button
            type="button"
            className="dialog-close-btn"
            aria-label="Đóng ngăn chi tiết"
            onClick={() => {
              cleanupEditDrafts();
              onClose();
            }}
          >
            <X size={18} />
          </button>
        </div>

        {isEditing ? (
          <form className="drawer-form" noValidate onSubmit={handleSaveEdit}>
            <div className="drawer-body">
              {isInUseActive && (
                <InlineAlert
                  tone="warning"
                  message={`Câu hỏi đang hoạt động và đã dùng trong ${question.usageCount} lượt thi. Khuyến nghị Nhân bản phiên bản mới để bảo toàn lịch sử điểm.`}
                />
              )}

              {hasValidationErrors(errors) && (
                <InlineAlert
                  tone="error"
                  message={`Có ${Object.keys(errors).length} trường thông tin chưa hợp lệ. Vui lòng kiểm tra lại trước khi lưu.`}
                />
              )}

              <QuestionFormFields
                idPrefix="edit"
                values={values}
                errors={errors}
                onUpdateField={updateField}
              />
            </div>

            <div className="drawer-footer">
              <button
                type="button"
                className="btn-secondary"
                disabled={isSaving}
                onClick={() => {
                  cleanupEditDrafts();
                  setValues(toFormValues(question));
                  setErrors({});
                  setIsEditing(false);
                }}
              >
                Hủy sửa
              </button>
              <button type="submit" className="btn-primary" disabled={isSaving}>
                {isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="drawer-body">
              {isInUseActive && (
                <InlineAlert
                  tone="warning"
                  message={`Đã sử dụng trong ${question.usageCount} đề thi — nên nhân bản phiên bản mới khi thay đổi nội dung học thuật.`}
                />
              )}

              <section className="detail-section">
                <h3 className="detail-heading">Nội dung câu hỏi</h3>
                <div className="detail-content-box">
                  <MathContent text={question.content} />
                </div>

                {question.attachments && question.attachments.length > 0 && (
                  <div className="detail-media-grid">
                    {question.attachments.map((att) => (
                      <figure key={att.id} className="detail-media-card">
                        <MediaImage
                          attachment={att}
                          onZoom={(a, url) =>
                            setLightboxItem({ attachment: a, url })
                          }
                        />
                        {att.alt && (
                          <figcaption className="detail-media-caption">
                            {att.alt}
                          </figcaption>
                        )}
                      </figure>
                    ))}
                  </div>
                )}

                {question.options.length > 0 && (
                  <ul className="detail-options-list">
                    {question.options.map((opt) => (
                      <li
                        key={opt.label}
                        className={`detail-option-item${
                          opt.isCorrect ? ' detail-option-item--correct' : ''
                        }`}
                      >
                        <span className="option-label-chip">{opt.label}</span>
                        <div className="detail-option-content">
                          <MathContent text={opt.text} />
                          {opt.attachment && (
                            <div className="detail-option-media">
                              <MediaImage
                                attachment={opt.attachment}
                                onZoom={(a, url) =>
                                  setLightboxItem({ attachment: a, url })
                                }
                              />
                            </div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {question.explanation && (
                  <div className="detail-explanation">
                    <strong>Lời giải:</strong>{' '}
                    <MathContent text={question.explanation} />
                  </div>
                )}
              </section>

              <section className="detail-section">
                <h3 className="detail-heading">Thuộc tính sư phạm</h3>
                <dl className="meta-grid">
                  <div>
                    <dt>Môn học</dt>
                    <dd>{question.subject}</dd>
                  </div>
                  <div>
                    <dt>Khối lớp</dt>
                    <dd>{question.gradeLevel}</dd>
                  </div>
                  <div>
                    <dt>Chuyên đề</dt>
                    <dd>{question.topic}</dd>
                  </div>
                  <div>
                    <dt>Loại câu hỏi</dt>
                    <dd>
                      <QuestionTypeBadge type={question.questionType} />{' '}
                      <span className="meta-sub">
                        ({QUESTION_TYPE_CONFIG[question.questionType].label})
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt>Thang Bloom</dt>
                    <dd>
                      <BloomBadge level={question.bloomLevel} />
                    </dd>
                  </div>
                  <div>
                    <dt>Độ khó</dt>
                    <dd>
                      <DifficultyBadge level={question.difficulty} />
                    </dd>
                  </div>
                  <div>
                    <dt>Thời gian dự kiến</dt>
                    <dd>{formatDuration(question.estimatedSeconds)}</dd>
                  </div>
                  <div>
                    <dt>Tags</dt>
                    <dd className="tags-wrap">
                      {question.tags.length > 0
                        ? question.tags.map((tag) => (
                            <span key={tag} className="tag-pill">
                              #{tag}
                            </span>
                          ))
                        : '—'}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="detail-section">
                <h3 className="detail-heading">Chỉ số tâm trắc học & Vận hành</h3>
                <div className="psychometrics-grid">
                  <div className="psycho-card">
                    <span className="psycho-label">Lượt sử dụng</span>
                    <strong className="psycho-value">{question.usageCount}</strong>
                  </div>
                  <div className="psycho-card">
                    <span className="psycho-label">Tỷ lệ đúng (p-value)</span>
                    <strong className="psycho-value">{question.correctRate}%</strong>
                  </div>
                  <div className="psycho-card">
                    <span className="psycho-label">Độ phân biệt</span>
                    <strong className="psycho-value">
                      {question.discriminationIndex}
                    </strong>
                  </div>
                </div>
              </section>

              <section className="detail-section">
                <h3 className="detail-heading">Kiểm duyệt & Lịch sử</h3>
                <dl className="meta-grid">
                  <div>
                    <dt>Người biên soạn</dt>
                    <dd>{question.author}</dd>
                  </div>
                  <div>
                    <dt>Người duyệt</dt>
                    <dd>{question.reviewer}</dd>
                  </div>
                  <div>
                    <dt>Ngày tạo</dt>
                    <dd>{formatDate(question.createdAt)}</dd>
                  </div>
                  <div>
                    <dt>Cập nhật gần nhất</dt>
                    <dd>{formatDate(question.updatedAt)}</dd>
                  </div>
                </dl>
              </section>
            </div>

            <div className="drawer-footer drawer-footer--split">
              <div className="drawer-footer-left">
                {!confirmDelete ? (
                  <button
                    type="button"
                    className="btn-danger-outline"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    Xóa câu hỏi
                  </button>
                ) : (
                  <div className="bulk-confirm-group">
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() => {
                        onDelete(question.rowIndex);
                        onClose();
                      }}
                    >
                      Xác nhận xóa
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setConfirmDelete(false)}
                    >
                      Hủy
                    </button>
                  </div>
                )}
              </div>

              <div className="drawer-footer-right">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    onCloneVersion(question.rowIndex);
                    onClose();
                  }}
                >
                  <CopyPlus size={14} aria-hidden="true" />
                  Nhân bản v{question.version + 1}
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setIsEditing(true)}
                >
                  <Pencil size={14} aria-hidden="true" />
                  Chỉnh sửa
                </button>
              </div>
            </div>
          </>
        )}
      </aside>

      <ImageLightboxModal
        item={lightboxItem}
        onClose={() => setLightboxItem(null)}
      />
    </div>
  );
}
