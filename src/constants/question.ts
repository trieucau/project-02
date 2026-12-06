import type {
  BloomLevel,
  DifficultyLevel,
  GradeLevel,
  QuestionFilters,
  QuestionStatus,
  QuestionSubject,
  QuestionType,
} from '../types/question';

export const DATASET_SCALES = [1_000, 100_000, 1_000_000, 10_000_000] as const;
export const DEFAULT_DATASET_SIZE = 1_000_000;
export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const;

export const SUBJECT_OPTIONS: readonly QuestionSubject[] = [
  'Toán học',
  'Vật lý',
  'Hóa học',
  'Tiếng Anh',
  'Sinh học',
  'Ngữ văn',
] as const;

export const SUBJECT_CODES: Record<QuestionSubject, string> = {
  'Toán học': 'TOAN',
  'Vật lý': 'LY',
  'Hóa học': 'HOA',
  'Tiếng Anh': 'ANH',
  'Sinh học': 'SINH',
  'Ngữ văn': 'VAN',
};

export const GRADE_OPTIONS: readonly GradeLevel[] = [
  'Lớp 10',
  'Lớp 11',
  'Lớp 12',
  'Đánh giá năng lực',
] as const;

export const BLOOM_OPTIONS: readonly BloomLevel[] = [
  'Nhận biết',
  'Thông hiểu',
  'Vận dụng',
  'Vận dụng cao',
] as const;

export const BLOOM_CONFIG: Record<
  BloomLevel,
  { label: string; tone: 'remember' | 'understand' | 'apply' | 'analyze' }
> = {
  'Nhận biết': { label: 'Nhận biết', tone: 'remember' },
  'Thông hiểu': { label: 'Thông hiểu', tone: 'understand' },
  'Vận dụng': { label: 'Vận dụng', tone: 'apply' },
  'Vận dụng cao': { label: 'Vận dụng cao', tone: 'analyze' },
};

export const DIFFICULTY_OPTIONS: readonly DifficultyLevel[] = [
  'Dễ',
  'Trung bình',
  'Khó',
  'Rất khó',
] as const;

export const DIFFICULTY_CONFIG: Record<
  DifficultyLevel,
  { label: string; tone: 'easy' | 'medium' | 'hard' | 'expert' }
> = {
  Dễ: { label: 'Dễ', tone: 'easy' },
  'Trung bình': { label: 'Trung bình', tone: 'medium' },
  Khó: { label: 'Khó', tone: 'hard' },
  'Rất khó': { label: 'Rất khó', tone: 'expert' },
};

export const QUESTION_TYPE_OPTIONS: readonly QuestionType[] = [
  'single_choice',
  'multiple_choice',
  'true_false',
  'fill_in_blank',
  'essay',
] as const;

export const QUESTION_TYPE_CONFIG: Record<
  QuestionType,
  { label: string; shortLabel: string }
> = {
  single_choice: { label: 'Trắc nghiệm 1 đáp án', shortLabel: '1 đáp án' },
  multiple_choice: { label: 'Nhiều đáp án', shortLabel: 'Nhiều ĐA' },
  true_false: { label: 'Đúng / Sai', shortLabel: 'Đúng/Sai' },
  fill_in_blank: { label: 'Điền khuyết', shortLabel: 'Điền khuyết' },
  essay: { label: 'Tự luận', shortLabel: 'Tự luận' },
};

export const STATUS_OPTIONS: readonly QuestionStatus[] = [
  'active',
  'in_review',
  'draft',
  'piloting',
  'archived',
] as const;

export const STATUS_CONFIG: Record<
  QuestionStatus,
  { label: string; tone: QuestionStatus }
> = {
  active: { label: 'Đang sử dụng', tone: 'active' },
  in_review: { label: 'Chờ duyệt', tone: 'in_review' },
  draft: { label: 'Bản nháp', tone: 'draft' },
  piloting: { label: 'Thử nghiệm', tone: 'piloting' },
  archived: { label: 'Lưu trữ', tone: 'archived' },
};

export const TOPICS_BY_SUBJECT: Record<QuestionSubject, readonly string[]> = {
  'Toán học': [
    'Hàm số & Cực trị',
    'Mũ & Logarit',
    'Nguyên hàm - Tích phân',
    'Hình học không gian Oxyz',
    'Xác suất & Tổ hợp',
  ],
  'Vật lý': [
    'Dao động cơ học',
    'Sóng cơ & Sóng âm',
    'Dòng điện xoay chiều',
    'Sóng ánh sáng & Lượng tử',
    'Hạt nhân nguyên tử',
  ],
  'Hóa học': [
    'Este - Lipit',
    'Cacbohidrat',
    'Amin - Amino axit - Protein',
    'Đại cương kim loại',
    'Sắt & Hợp chất của sắt',
  ],
  'Tiếng Anh': [
    'Ngữ pháp & Thì động từ',
    'Từ vựng & Cụm động từ',
    'Đọc hiểu học thuật',
    'Tìm lỗi sai & Viết lại câu',
    'Giao tiếp tình huống',
  ],
  'Sinh học': [
    'Cơ chế di truyền & Biến dị',
    'Quy luật di truyền Menđen',
    'Di truyền quần thể',
    'Tiến hóa',
    'Sinh thái học',
  ],
  'Ngữ văn': [
    'Đọc hiểu văn bản nghị luận',
    'Thơ Việt Nam hiện đại',
    'Truyện ngắn hiện thực',
    'Ký & Tùy bút',
    'Nghị luận xã hội',
  ],
};

export const AUTHORS: readonly string[] = [
  'Nguyễn Minh Anh',
  'Trần Quốc Bảo',
  'Lê Thu Hà',
  'Phạm Hoàng Nam',
  'Vũ Thảo Vy',
  'Đỗ Quang Huy',
] as const;

export const REVIEWERS: readonly string[] = [
  'TS. Hoàng Văn Long',
  'ThS. Nguyễn Thị Lan',
  'ThS. Trần Đức Minh',
  'PGS. Phạm Thu Trang',
] as const;

export const EMPTY_FILTERS: QuestionFilters = {
  keyword: '',
  subjects: [],
  gradeLevels: [],
  bloomLevels: [],
  difficulties: [],
  questionTypes: [],
  statuses: [],
  hasImageOnly: false,
};

export type OptionalColumnKey =
  | 'code'
  | 'gradeLevel'
  | 'questionType'
  | 'bloomLevel'
  | 'difficulty'
  | 'correctRate'
  | 'usageCount'
  | 'createdAt'
  | 'status';

export const OPTIONAL_COLUMN_LABELS: Record<OptionalColumnKey, string> = {
  code: 'Mã câu hỏi',
  gradeLevel: 'Khối lớp',
  questionType: 'Loại câu hỏi',
  bloomLevel: 'Mức Bloom',
  difficulty: 'Độ khó',
  correctRate: 'Tỷ lệ đúng',
  usageCount: 'Lượt dùng',
  createdAt: 'Ngày tạo',
  status: 'Trạng thái',
};

export const DEFAULT_VISIBLE_COLUMNS: Record<OptionalColumnKey, boolean> = {
  code: true,
  gradeLevel: true,
  questionType: true,
  bloomLevel: true,
  difficulty: true,
  correctRate: true,
  usageCount: false,
  createdAt: true,
  status: true,
};
