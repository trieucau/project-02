import { ImagePlus, Plus, Sigma, Sparkles, Trash2 } from 'lucide-react';
import type { RefObject } from 'react';
import { useRef, useState } from 'react';
import {
  AUTHORS,
  BLOOM_OPTIONS,
  DIFFICULTY_OPTIONS,
  GRADE_OPTIONS,
  QUESTION_TYPE_CONFIG,
  QUESTION_TYPE_OPTIONS,
  STATUS_CONFIG,
  STATUS_OPTIONS,
  SUBJECT_OPTIONS,
  TOPICS_BY_SUBJECT,
} from '../constants/question';
import {
  prepareDraftAttachment,
  revokeSafeObjectUrl,
} from '../services/mediaStorage';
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
import { CONTENT_MAX_LENGTH } from '../utils/validation';
import { ImageAttachmentField } from './editor/ImageAttachmentField';
import { MathEquationModal } from './editor/MathEquationModal';
import { RichTextField } from './editor/RichTextField';
import { SymbolQuickPalette } from './editor/SymbolQuickPalette';
import { MathContent } from './MathContent';
import { MediaImage } from './MediaPreview';
import { InlineAlert } from './InlineAlert';

interface QuestionFormFieldsProps {
  idPrefix: string;
  values: QuestionFormValues;
  errors: QuestionFormErrors;
  contentInputRef?: RefObject<HTMLTextAreaElement>;
  onUpdateField: <K extends keyof QuestionFormValues>(
    field: K,
    value: QuestionFormValues[K],
  ) => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function QuestionFormFields({
  idPrefix,
  values,
  errors,
  contentInputRef,
  onUpdateField,
}: QuestionFormFieldsProps) {
  const [mathModalState, setMathModalState] = useState<{
    isOpen: boolean;
    targetLabel: string;
    onInsert: (snippet: string) => void;
  }>({
    isOpen: false,
    targetLabel: '',
    onInsert: () => {},
  });

  const [activeOptionPaletteIdx, setActiveOptionPaletteIdx] = useState<
    number | null
  >(null);
  const [optionFeedback, setOptionFeedback] = useState<{
    tone: 'warning' | 'error';
    message: string;
  } | null>(null);
  const optionInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const optionFileInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const topicSuggestions = values.subject
    ? TOPICS_BY_SUBJECT[values.subject]
    : [];

  const isChoiceType =
    values.questionType === 'single_choice' ||
    values.questionType === 'multiple_choice';

  const hasFilledChoiceOptions = values.options.some(
    (opt) => opt.text.trim().length > 0 || Boolean(opt.draftAttachment || opt.attachment),
  );
  const showNonChoiceOptionsWarning =
    Boolean(values.questionType) && !isChoiceType && hasFilledChoiceOptions;

  const openMathModalFor = (
    targetLabel: string,
    onInsert: (snippet: string) => void,
  ) => {
    setMathModalState({
      isOpen: true,
      targetLabel,
      onInsert,
    });
  };

  const handleOptionTextChange = (idx: number, text: string) => {
    const next = values.options.map((opt, i) =>
      i === idx ? { ...opt, text } : opt,
    );
    onUpdateField('options', next);
  };

  const insertIntoOption = (idx: number, snippet: string) => {
    const currentText = values.options[idx]?.text ?? '';
    const el = optionInputRefs.current[idx];
    if (!el) {
      handleOptionTextChange(
        idx,
        `${currentText}${currentText ? ' ' : ''}${snippet}`,
      );
      return;
    }
    const start = el.selectionStart ?? currentText.length;
    const end = el.selectionEnd ?? currentText.length;
    const nextText = `${currentText.slice(0, start)}${snippet}${currentText.slice(end)}`;
    handleOptionTextChange(idx, nextText);
  };

  const handleToggleCorrectOption = (idx: number) => {
    const next = values.options.map((opt, i) => {
      if (values.questionType === 'single_choice') {
        return { ...opt, isCorrect: i === idx };
      }
      return i === idx ? { ...opt, isCorrect: !opt.isCorrect } : opt;
    });
    onUpdateField('options', next);
  };

  const handleAddOption = () => {
    if (values.options.length >= OPTION_LABELS.length) {
      return;
    }
    const nextLabel = OPTION_LABELS[values.options.length];
    onUpdateField('options', [
      ...values.options,
      { label: nextLabel, text: '', isCorrect: false },
    ]);
  };

  const handleRemoveOption = (idx: number) => {
    if (values.options.length <= 2) {
      return;
    }
    const targetDraft = values.options[idx]?.draftAttachment;
    if (targetDraft?.pendingBlob) {
      revokeSafeObjectUrl(targetDraft.previewUrl);
    }
    const filtered = values.options
      .filter((_, i) => i !== idx)
      .map((opt, i) => ({ ...opt, label: OPTION_LABELS[i] }));
    onUpdateField('options', filtered);
    if (activeOptionPaletteIdx === idx) {
      setActiveOptionPaletteIdx(null);
    }
  };

  const handleOptionImageSelect = async (idx: number, file: File) => {
    setOptionFeedback(null);
    const res = await prepareDraftAttachment(
      file,
      `Hình minh họa phương án ${values.options[idx]?.label ?? ''}`,
    );
    if (res.error) {
      setOptionFeedback({ tone: 'error', message: res.error });
      return;
    }
    if (!res.draft) {
      return;
    }
    if (res.warning) {
      setOptionFeedback({ tone: 'warning', message: res.warning });
    }
    const prevDraft = values.options[idx]?.draftAttachment;
    if (prevDraft?.pendingBlob) {
      revokeSafeObjectUrl(prevDraft.previewUrl);
    }
    const next = values.options.map((opt, i) =>
      i === idx
        ? {
            ...opt,
            attachment: res.draft!.attachment,
            draftAttachment: res.draft,
          }
        : opt,
    );
    onUpdateField('options', next);
  };

  const handleRemoveOptionImage = (idx: number) => {
    const prevDraft = values.options[idx]?.draftAttachment;
    if (prevDraft?.pendingBlob) {
      revokeSafeObjectUrl(prevDraft.previewUrl);
    }
    const next = values.options.map((opt, i) =>
      i === idx
        ? { ...opt, attachment: undefined, draftAttachment: undefined }
        : opt,
    );
    onUpdateField('options', next);
  };

  return (
    <div className="form-fields-stack">
      <RichTextField
        id={`${idPrefix}-content`}
        label="Nội dung câu hỏi"
        required
        value={values.content}
        placeholder="Nhập nội dung câu hỏi hoặc dùng CKEditor / MathLive / Ký hiệu nhanh..."
        error={errors.content}
        rows={3}
        maxLength={CONTENT_MAX_LENGTH + 200}
        textareaRef={contentInputRef}
        onChange={(val) => onUpdateField('content', val)}
        onOpenMathModal={(cb) => openMathModalFor('Nội dung câu hỏi', cb)}
      />

      <ImageAttachmentField
        drafts={values.draftAttachments}
        onChange={(next) => onUpdateField('draftAttachments', next)}
      />

      <div className="form-row">
        <div className="form-field">
          <label htmlFor={`${idPrefix}-subject`} className="field-label">
            Môn học <span className="required-mark">*</span>
          </label>
          <select
            id={`${idPrefix}-subject`}
            className={`control-select${errors.subject ? ' control-invalid' : ''}`}
            value={values.subject}
            aria-required="true"
            aria-invalid={Boolean(errors.subject)}
            onChange={(e) =>
              onUpdateField('subject', e.target.value as QuestionSubject | '')
            }
          >
            <option value="">-- Chọn môn học --</option>
            {SUBJECT_OPTIONS.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>
          {errors.subject && (
            <p className="field-error" role="alert">
              {errors.subject}
            </p>
          )}
        </div>

        <div className="form-field">
          <label htmlFor={`${idPrefix}-grade`} className="field-label">
            Khối lớp <span className="required-mark">*</span>
          </label>
          <select
            id={`${idPrefix}-grade`}
            className={`control-select${errors.gradeLevel ? ' control-invalid' : ''}`}
            value={values.gradeLevel}
            aria-required="true"
            aria-invalid={Boolean(errors.gradeLevel)}
            onChange={(e) =>
              onUpdateField('gradeLevel', e.target.value as GradeLevel | '')
            }
          >
            <option value="">-- Chọn khối lớp --</option>
            {GRADE_OPTIONS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          {errors.gradeLevel && (
            <p className="field-error" role="alert">
              {errors.gradeLevel}
            </p>
          )}
        </div>
      </div>

      <div className="form-row">
        <div className="form-field">
          <label htmlFor={`${idPrefix}-type`} className="field-label">
            Loại câu hỏi <span className="required-mark">*</span>
          </label>
          <select
            id={`${idPrefix}-type`}
            className={`control-select${errors.questionType ? ' control-invalid' : ''}`}
            value={values.questionType}
            aria-required="true"
            aria-invalid={Boolean(errors.questionType)}
            onChange={(e) =>
              onUpdateField('questionType', e.target.value as QuestionType | '')
            }
          >
            <option value="">-- Chọn loại --</option>
            {QUESTION_TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {QUESTION_TYPE_CONFIG[t].label}
              </option>
            ))}
          </select>
          {errors.questionType && (
            <p className="field-error" role="alert">
              {errors.questionType}
            </p>
          )}
        </div>

        <div className="form-field">
          <label htmlFor={`${idPrefix}-topic`} className="field-label">
            Chuyên đề / Chương <span className="required-mark">*</span>
          </label>
          <input
            id={`${idPrefix}-topic`}
            type="text"
            list={`${idPrefix}-topic-list`}
            className={`control-input${errors.topic ? ' control-invalid' : ''}`}
            placeholder="Nhập hoặc chọn chuyên đề..."
            value={values.topic}
            aria-required="true"
            aria-invalid={Boolean(errors.topic)}
            onChange={(e) => onUpdateField('topic', e.target.value)}
          />
          <datalist id={`${idPrefix}-topic-list`}>
            {topicSuggestions.map((tp) => (
              <option key={tp} value={tp} />
            ))}
          </datalist>
          {errors.topic && (
            <p className="field-error" role="alert">
              {errors.topic}
            </p>
          )}
        </div>
      </div>

      <div className="form-row form-row--3">
        <div className="form-field">
          <label htmlFor={`${idPrefix}-bloom`} className="field-label">
            Mức Bloom <span className="required-mark">*</span>
          </label>
          <select
            id={`${idPrefix}-bloom`}
            className={`control-select${errors.bloomLevel ? ' control-invalid' : ''}`}
            value={values.bloomLevel}
            aria-required="true"
            aria-invalid={Boolean(errors.bloomLevel)}
            onChange={(e) =>
              onUpdateField('bloomLevel', e.target.value as BloomLevel | '')
            }
          >
            <option value="">-- Chọn Bloom --</option>
            {BLOOM_OPTIONS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          {errors.bloomLevel && (
            <p className="field-error" role="alert">
              {errors.bloomLevel}
            </p>
          )}
        </div>

        <div className="form-field">
          <label htmlFor={`${idPrefix}-difficulty`} className="field-label">
            Độ khó <span className="required-mark">*</span>
          </label>
          <select
            id={`${idPrefix}-difficulty`}
            className={`control-select${errors.difficulty ? ' control-invalid' : ''}`}
            value={values.difficulty}
            aria-required="true"
            aria-invalid={Boolean(errors.difficulty)}
            onChange={(e) =>
              onUpdateField(
                'difficulty',
                e.target.value as DifficultyLevel | '',
              )
            }
          >
            <option value="">-- Chọn độ khó --</option>
            {DIFFICULTY_OPTIONS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          {errors.difficulty && (
            <p className="field-error" role="alert">
              {errors.difficulty}
            </p>
          )}
        </div>

        <div className="form-field">
          <label htmlFor={`${idPrefix}-status`} className="field-label">
            Trạng thái <span className="required-mark">*</span>
          </label>
          <select
            id={`${idPrefix}-status`}
            className={`control-select${errors.status ? ' control-invalid' : ''}`}
            value={values.status}
            aria-required="true"
            aria-invalid={Boolean(errors.status)}
            onChange={(e) =>
              onUpdateField('status', e.target.value as QuestionStatus | '')
            }
          >
            <option value="">-- Chọn trạng thái --</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {STATUS_CONFIG[st].label}
              </option>
            ))}
          </select>
          {errors.status && (
            <p className="field-error" role="alert">
              {errors.status}
            </p>
          )}
        </div>
      </div>

      {showNonChoiceOptionsWarning && (
        <InlineAlert
          tone="warning"
          message="Loại câu hỏi mới không dùng danh sách phương án A–F; các phương án đã nhập trước đó sẽ không được lưu."
        />
      )}

      {isChoiceType && (
        <div className="form-field">
          <div className="rich-field-header">
            <span className="field-label">
              Phương án trả lời (hỗ trợ MathLive, Ký hiệu nhanh & Hình ảnh)
            </span>
            {values.options.length < OPTION_LABELS.length && (
              <button
                type="button"
                className="btn-tool-pill"
                onClick={handleAddOption}
              >
                <Plus size={13} aria-hidden="true" />
                Thêm phương án
              </button>
            )}
          </div>

          {optionFeedback && (
            <InlineAlert
              tone={optionFeedback.tone}
              message={optionFeedback.message}
              onDismiss={() => setOptionFeedback(null)}
            />
          )}

          <div className="options-editor">
            {values.options.map((opt, idx) => (
              <div key={opt.label} className="option-card">
                <div className="option-editor-row">
                  <input
                    type={
                      values.questionType === 'single_choice'
                        ? 'radio'
                        : 'checkbox'
                    }
                    name={`${idPrefix}-correct-opt`}
                    aria-label={`Đáp án ${opt.label} là đúng`}
                    checked={opt.isCorrect}
                    onChange={() => handleToggleCorrectOption(idx)}
                  />
                  <span className="option-label-chip">{opt.label}</span>
                  <input
                    ref={(el) => {
                      optionInputRefs.current[idx] = el;
                    }}
                    type="text"
                    className="control-input"
                    aria-label={`Nội dung phương án ${opt.label}`}
                    placeholder={`Nội dung phương án ${opt.label} (VD: $\\frac{1}{2}$ hoặc $\\ce{H2O}$)...`}
                    value={opt.text}
                    onChange={(e) => handleOptionTextChange(idx, e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn-option-tool"
                    title={`Chèn công thức MathLive vào phương án ${opt.label}`}
                    aria-label={`Chèn công thức vào phương án ${opt.label}`}
                    onClick={() =>
                      openMathModalFor(`Phương án ${opt.label}`, (snippet) =>
                        insertIntoOption(idx, snippet),
                      )
                    }
                  >
                    <Sigma size={14} />
                  </button>
                  <button
                    type="button"
                    className={`btn-option-tool${
                      activeOptionPaletteIdx === idx
                        ? ' btn-option-tool--active'
                        : ''
                    }`}
                    title={`Ký hiệu nhanh cho phương án ${opt.label}`}
                    aria-label={`Ký hiệu nhanh cho phương án ${opt.label}`}
                    onClick={() =>
                      setActiveOptionPaletteIdx((prev) =>
                        prev === idx ? null : idx,
                      )
                    }
                  >
                    <Sparkles size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn-option-tool"
                    title={`Đính kèm ảnh vào phương án ${opt.label}`}
                    aria-label={`Đính kèm ảnh vào phương án ${opt.label}`}
                    onClick={() => optionFileInputRefs.current[idx]?.click()}
                  >
                    <ImagePlus size={14} />
                  </button>
                  <input
                    ref={(el) => {
                      optionFileInputRefs.current[idx] = el;
                    }}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                    className="sr-only"
                    aria-label={`Tệp ảnh phương án ${opt.label}`}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        void handleOptionImageSelect(idx, f);
                        e.target.value = '';
                      }
                    }}
                  />
                  {values.options.length > 2 && (
                    <button
                      type="button"
                      className="btn-option-tool btn-option-tool--danger"
                      title={`Xóa phương án ${opt.label}`}
                      aria-label={`Xóa phương án ${opt.label}`}
                      onClick={() => handleRemoveOption(idx)}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>

                {(opt.draftAttachment || opt.attachment) && (
                  <div className="option-image-row">
                    {opt.draftAttachment?.previewUrl ? (
                      <img
                        src={opt.draftAttachment.previewUrl}
                        alt={opt.draftAttachment.attachment.alt}
                        className="option-image-thumb"
                      />
                    ) : opt.attachment ? (
                      <MediaImage
                        attachment={opt.attachment}
                        preferThumb
                        className="option-image-thumb"
                      />
                    ) : null}
                    <span className="option-image-name">
                      {(opt.draftAttachment?.attachment ?? opt.attachment)?.name}
                    </span>
                    <button
                      type="button"
                      className="btn-link-clear"
                      onClick={() => handleRemoveOptionImage(idx)}
                    >
                      Gỡ ảnh
                    </button>
                  </div>
                )}

                {activeOptionPaletteIdx === idx && (
                  <SymbolQuickPalette
                    compact
                    onInsert={(snippet) => insertIntoOption(idx, snippet)}
                  />
                )}

                {opt.text.includes('$') && (
                  <div className="option-math-preview">
                    <MathContent text={opt.text} />
                  </div>
                )}
              </div>
            ))}
          </div>
          {errors.options && (
            <p className="field-error" role="alert">
              {errors.options}
            </p>
          )}
        </div>
      )}

      <div className="form-row form-row--3">
        <div className="form-field">
          <label htmlFor={`${idPrefix}-seconds`} className="field-label">
            Thời gian (giây) <span className="required-mark">*</span>
          </label>
          <input
            id={`${idPrefix}-seconds`}
            type="number"
            min={10}
            max={3600}
            className={`control-input${errors.estimatedSeconds ? ' control-invalid' : ''}`}
            value={values.estimatedSeconds}
            onChange={(e) => onUpdateField('estimatedSeconds', e.target.value)}
          />
          {errors.estimatedSeconds && (
            <p className="field-error" role="alert">
              {errors.estimatedSeconds}
            </p>
          )}
        </div>

        <div className="form-field">
          <label htmlFor={`${idPrefix}-author`} className="field-label">
            Người biên soạn <span className="required-mark">*</span>
          </label>
          <input
            id={`${idPrefix}-author`}
            type="text"
            list={`${idPrefix}-author-list`}
            className={`control-input${errors.author ? ' control-invalid' : ''}`}
            value={values.author}
            onChange={(e) => onUpdateField('author', e.target.value)}
          />
          <datalist id={`${idPrefix}-author-list`}>
            {AUTHORS.map((a) => (
              <option key={a} value={a} />
            ))}
          </datalist>
          {errors.author && (
            <p className="field-error" role="alert">
              {errors.author}
            </p>
          )}
        </div>

        <div className="form-field">
          <label htmlFor={`${idPrefix}-tags`} className="field-label">
            Tags (cách nhau dấu phẩy)
          </label>
          <input
            id={`${idPrefix}-tags`}
            type="text"
            className="control-input"
            placeholder="VD: on-thi, cuc-tri"
            value={values.tagsText}
            onChange={(e) => onUpdateField('tagsText', e.target.value)}
          />
        </div>
      </div>

      <RichTextField
        id={`${idPrefix}-explanation`}
        label="Lời giải / Hướng dẫn chấm"
        value={values.explanation}
        placeholder="Nhập lời giải chi tiết (hỗ trợ CKEditor 5, MathLive & Ký hiệu nhanh)..."
        rows={2}
        onChange={(val) => onUpdateField('explanation', val)}
        onOpenMathModal={(cb) => openMathModalFor('Lời giải chi tiết', cb)}
      />

      <MathEquationModal
        isOpen={mathModalState.isOpen}
        targetLabel={mathModalState.targetLabel}
        onClose={() =>
          setMathModalState((prev) => ({ ...prev, isOpen: false }))
        }
        onInsert={mathModalState.onInsert}
      />
    </div>
  );
}
