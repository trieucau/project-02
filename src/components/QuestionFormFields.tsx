import type { RefObject } from 'react';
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
import { MathContent } from './MathContent';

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

export function QuestionFormFields({
  idPrefix,
  values,
  errors,
  contentInputRef,
  onUpdateField,
}: QuestionFormFieldsProps) {
  const topicSuggestions = values.subject
    ? TOPICS_BY_SUBJECT[values.subject]
    : [];

  const isChoiceType =
    values.questionType === 'single_choice' ||
    values.questionType === 'multiple_choice';

  const handleOptionTextChange = (idx: number, text: string) => {
    const next = values.options.map((opt, i) =>
      i === idx ? { ...opt, text } : opt,
    );
    onUpdateField('options', next);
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

  return (
    <div className="form-fields-stack">
      <div className="form-field">
        <label htmlFor={`${idPrefix}-content`} className="field-label">
          Nội dung câu hỏi (hỗ trợ LaTeX `$...$`) <span className="required-mark">*</span>
        </label>
        <textarea
          ref={contentInputRef}
          id={`${idPrefix}-content`}
          rows={3}
          maxLength={CONTENT_MAX_LENGTH + 50}
          className={`control-textarea${errors.content ? ' control-invalid' : ''}`}
          placeholder="Nhập nội dung câu hỏi (VD: Tìm nghiệm của phương trình $x^2 - 5x + 6 = 0$)..."
          value={values.content}
          aria-required="true"
          aria-invalid={Boolean(errors.content)}
          aria-describedby={errors.content ? `${idPrefix}-err-content` : undefined}
          onChange={(e) => onUpdateField('content', e.target.value)}
        />
        {errors.content && (
          <p id={`${idPrefix}-err-content`} className="field-error" role="alert">
            {errors.content}
          </p>
        )}
        {values.content.includes('$') && (
          <div className="math-preview-box">
            <span className="math-preview-label">Xem trước công thức:</span>
            <MathContent text={values.content} />
          </div>
        )}
      </div>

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

      {isChoiceType && (
        <div className="form-field">
          <span className="field-label">
            Phương án trả lời (chọn đáp án đúng)
          </span>
          <div className="options-editor">
            {values.options.map((opt, idx) => (
              <div key={opt.label} className="option-editor-row">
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
                  type="text"
                  className="control-input"
                  placeholder={`Nội dung phương án ${opt.label}...`}
                  value={opt.text}
                  onChange={(e) => handleOptionTextChange(idx, e.target.value)}
                />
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

      <div className="form-field">
        <label htmlFor={`${idPrefix}-explanation`} className="field-label">
          Lời giải / Hướng dẫn chấm
        </label>
        <textarea
          id={`${idPrefix}-explanation`}
          rows={2}
          className="control-textarea"
          placeholder="Nhập lời giải chi tiết (tùy chọn)..."
          value={values.explanation}
          onChange={(e) => onUpdateField('explanation', e.target.value)}
        />
      </div>
    </div>
  );
}
