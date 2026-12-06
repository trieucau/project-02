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
  QuestionFormErrors,
  QuestionFormValues,
  QuestionMutationInput,
  QuestionOption,
  QuestionStatus,
  QuestionSubject,
  QuestionType,
} from '../types/question';

const DEFAULT_OPTION_LABELS = ['A', 'B', 'C', 'D'];

/** Tạo state form rỗng mặc định cho câu hỏi mới. */
export function createEmptyFormValues(): QuestionFormValues {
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
    options: DEFAULT_OPTION_LABELS.map((label) => ({
      label,
      text: '',
      isCorrect: false,
    })),
    explanation: '',
    estimatedSeconds: '60',
    author: 'Nguyễn Minh Anh',
    draftAttachments: [],
  };
}

/** Chuyển dữ liệu câu hỏi hiện có sang state form để chỉnh sửa. */
export function questionToFormValues(q: Question): QuestionFormValues {
  const options = DEFAULT_OPTION_LABELS.map((label, idx) => {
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
    options,
    explanation: q.explanation,
    estimatedSeconds: String(q.estimatedSeconds),
    author: q.author,
    draftAttachments,
  };
}

/** Giải phóng toàn bộ ObjectURL tạm của ảnh câu hỏi và ảnh các phương án. */
export function revokeFormDraftPreviews(values: QuestionFormValues): void {
  revokeDraftPreviews(values.draftAttachments);
  const optionDrafts = values.options
    .map((o) => o.draftAttachment)
    .filter((d): d is DraftQuestionAttachment => Boolean(d));
  revokeDraftPreviews(optionDrafts);
}

/** Xóa lỗi của một trường cụ thể khi người dùng sửa lại giá trị. */
export function clearFormFieldError(
  errors: QuestionFormErrors,
  field: keyof QuestionFormValues,
): QuestionFormErrors {
  const errKey = field as keyof QuestionFormErrors;
  if (!errors[errKey]) {
    return errors;
  }
  const next = { ...errors };
  delete next[errKey];
  return next;
}

/** Commit ảnh nháp xuống IndexedDB và chuẩn hóa payload lưu câu hỏi. */
export async function buildQuestionMutationInput(
  values: QuestionFormValues,
): Promise<QuestionMutationInput> {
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

  return {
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
  };
}
