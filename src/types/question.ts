export type QuestionSubject =
  | 'Toán học'
  | 'Vật lý'
  | 'Hóa học'
  | 'Tiếng Anh'
  | 'Sinh học'
  | 'Ngữ văn';

export type GradeLevel =
  | 'Lớp 10'
  | 'Lớp 11'
  | 'Lớp 12'
  | 'Đánh giá năng lực';

export type BloomLevel =
  | 'Nhận biết'
  | 'Thông hiểu'
  | 'Vận dụng'
  | 'Vận dụng cao';

export type DifficultyLevel = 'Dễ' | 'Trung bình' | 'Khó' | 'Rất khó';

export type QuestionType =
  | 'single_choice'
  | 'multiple_choice'
  | 'true_false'
  | 'fill_in_blank'
  | 'essay';

export type QuestionStatus =
  | 'draft'
  | 'in_review'
  | 'active'
  | 'piloting'
  | 'archived';

export interface QuestionAttachment {
  id: string;
  url?: string;
  name: string;
  alt: string;
  mimeType: string;
  width: number;
  height: number;
  sizeBytes: number;
}

export interface DraftQuestionAttachment {
  attachment: QuestionAttachment;
  previewUrl: string;
  pendingBlob?: Blob;
  pendingThumbBlob?: Blob;
}

export interface QuestionOption {
  label: string;
  text: string;
  isCorrect: boolean;
  attachment?: QuestionAttachment;
}

export interface DraftQuestionOption {
  label: string;
  text: string;
  isCorrect: boolean;
  attachment?: QuestionAttachment;
  draftAttachment?: DraftQuestionAttachment;
}

export interface Question {
  rowIndex: number;
  id: string;
  code: string;
  version: number;
  questionType: QuestionType;
  content: string;
  options: QuestionOption[];
  explanation: string;
  subject: QuestionSubject;
  gradeLevel: GradeLevel;
  topic: string;
  bloomLevel: BloomLevel;
  difficulty: DifficultyLevel;
  tags: string[];
  usageCount: number;
  correctRate: number;
  discriminationIndex: number;
  estimatedSeconds: number;
  status: QuestionStatus;
  author: string;
  reviewer: string;
  createdAt: string;
  updatedAt: string;
  attachments?: QuestionAttachment[];
}

export interface QuestionMutationInput {
  content: string;
  questionType: QuestionType;
  subject: QuestionSubject;
  gradeLevel: GradeLevel;
  topic: string;
  bloomLevel: BloomLevel;
  difficulty: DifficultyLevel;
  status: QuestionStatus;
  tags: string[];
  options: QuestionOption[];
  explanation: string;
  estimatedSeconds: number;
  author: string;
  attachments?: QuestionAttachment[];
}

export interface QuestionFormValues {
  content: string;
  questionType: QuestionType | '';
  subject: QuestionSubject | '';
  gradeLevel: GradeLevel | '';
  topic: string;
  bloomLevel: BloomLevel | '';
  difficulty: DifficultyLevel | '';
  status: QuestionStatus | '';
  tagsText: string;
  options: DraftQuestionOption[];
  explanation: string;
  estimatedSeconds: string;
  author: string;
  draftAttachments: DraftQuestionAttachment[];
}

export type QuestionFormErrors = Partial<
  Record<
    | 'content'
    | 'questionType'
    | 'subject'
    | 'gradeLevel'
    | 'topic'
    | 'bloomLevel'
    | 'difficulty'
    | 'status'
    | 'options'
    | 'estimatedSeconds'
    | 'author',
    string
  >
>;

export type QuestionSortField =
  | 'rowIndex'
  | 'createdAt'
  | 'difficulty'
  | 'bloomLevel'
  | 'correctRate'
  | 'usageCount';

export type SortDirection = 'asc' | 'desc';

export interface QuestionFilters {
  keyword: string;
  subjects: QuestionSubject[];
  gradeLevels: GradeLevel[];
  bloomLevels: BloomLevel[];
  difficulties: DifficultyLevel[];
  questionTypes: QuestionType[];
  statuses: QuestionStatus[];
  hasImageOnly?: boolean;
}

export interface FacetCounts {
  subjects: Record<QuestionSubject, number>;
  gradeLevels: Record<GradeLevel, number>;
  bloomLevels: Record<BloomLevel, number>;
  difficulties: Record<DifficultyLevel, number>;
  questionTypes: Record<QuestionType, number>;
  statuses: Record<QuestionStatus, number>;
}

export interface EngineTelemetry {
  totalRecords: number;
  matchedRecords: number;
  selectedCount: number;
  activeInUseSelectedCount: number;
  indexBuildTimeMs: number;
  lastQueryTimeMs: number;
  estimatedMemoryMb: number;
}

export type ViewMode = 'virtual' | 'paginated';
export type RowDensity = 'compact' | 'comfortable';

export type NoticeTone = 'success' | 'warning' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  tone: NoticeTone;
  message: string;
  detail?: string;
  /** Thời gian tự đóng (ms). Giá trị 0 nghĩa là giữ cố định tới khi người dùng tự đóng. */
  durationMs?: number;
  actionType?: 'undo' | 'reset_filters';
  actionLabel?: string;
}
