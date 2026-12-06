import type {
  BloomLevel,
  DifficultyLevel,
  QuestionOption,
  QuestionSubject,
  QuestionType,
} from '../types/question';
import { normalizeVietnamese } from '../utils/format';

export interface QuestionTemplate {
  subject: QuestionSubject;
  questionType: QuestionType;
  bloomLevel: BloomLevel;
  difficulty: DifficultyLevel;
  content: string;
  options: QuestionOption[];
  explanation: string;
  tags: string[];
  estimatedSeconds: number;
  searchNormalized: string;
}

interface RawTemplate {
  subject: QuestionSubject;
  questionType: QuestionType;
  bloomLevel: BloomLevel;
  difficulty: DifficultyLevel;
  content: string;
  options: QuestionOption[];
  explanation: string;
  tags: string[];
  estimatedSeconds: number;
}

const RAW_TEMPLATES: RawTemplate[] = [
  // Toán học
  {
    subject: 'Toán học',
    questionType: 'single_choice',
    bloomLevel: 'Nhận biết',
    difficulty: 'Dễ',
    content: 'Tìm tập xác định của hàm số $y = \\log_2(x^2 - 4x + 3)$.',
    options: [
      { label: 'A', text: '$(-\\infty; 1) \\cup (3; +\\infty)$', isCorrect: true },
      { label: 'B', text: '$(1; 3)$', isCorrect: false },
      { label: 'C', text: '$[1; 3]$', isCorrect: false },
      { label: 'D', text: '$\\mathbb{R} \\setminus \\{1; 3\\}$', isCorrect: false },
    ],
    explanation: 'Điều kiện xác định $x^2 - 4x + 3 > 0 \\Leftrightarrow x < 1$ hoặc $x > 3$.',
    tags: ['logarit', 'ham-so'],
    estimatedSeconds: 45,
  },
  {
    subject: 'Toán học',
    questionType: 'single_choice',
    bloomLevel: 'Thông hiểu',
    difficulty: 'Trung bình',
    content: 'Tính tích phân $I = \\int_0^1 (2x + e^x)\\,dx$.',
    options: [
      { label: 'A', text: '$e$', isCorrect: true },
      { label: 'B', text: '$e + 1$', isCorrect: false },
      { label: 'C', text: '$e - 1$', isCorrect: false },
      { label: 'D', text: '$2e$', isCorrect: false },
    ],
    explanation: '$I = [x^2 + e^x]_0^1 = (1 + e) - (0 + 1) = e$.',
    tags: ['tich-phan', 'nguyen-ham'],
    estimatedSeconds: 60,
  },
  {
    subject: 'Toán học',
    questionType: 'single_choice',
    bloomLevel: 'Vận dụng',
    difficulty: 'Khó',
    content: 'Tìm số giá trị nguyên của tham số $m$ để hàm số $y = x^3 - 3mx^2 + 3(m^2 - 1)x$ đạt cực tiểu tại $x = 2$.',
    options: [
      { label: 'A', text: '1', isCorrect: true },
      { label: 'B', text: '2', isCorrect: false },
      { label: 'C', text: '0', isCorrect: false },
      { label: 'D', text: 'Vô số', isCorrect: false },
    ],
    explanation: 'Giải $y\'(2) = 0$ và kiểm tra $y\'\'(2) > 0$ để thu được giá trị $m$ thỏa mãn.',
    tags: ['cuc-tri', 'tham-so'],
    estimatedSeconds: 120,
  },
  {
    subject: 'Toán học',
    questionType: 'multiple_choice',
    bloomLevel: 'Vận dụng cao',
    difficulty: 'Rất khó',
    content: 'Trong không gian $Oxyz$, cho mặt cầu $(S): (x-1)^2 + (y+2)^2 + (z-3)^2 = 16$. Khẳng định nào sau đây đúng?',
    options: [
      { label: 'A', text: 'Tâm mặt cầu là $I(1; -2; 3)$', isCorrect: true },
      { label: 'B', text: 'Bán kính mặt cầu $R = 4$', isCorrect: true },
      { label: 'C', text: 'Mặt cầu đi qua gốc tọa độ $O(0;0;0)$', isCorrect: false },
      { label: 'D', text: 'Khoảng cách từ $I$ đến $(Oxy)$ bằng $3$', isCorrect: true },
    ],
    explanation: 'Kiểm tra từng mệnh đề từ phương trình chuẩn mặt cầu tâm $I(1;-2;3)$, $R=4$.',
    tags: ['oxyz', 'mat-cau'],
    estimatedSeconds: 150,
  },
  {
    subject: 'Toán học',
    questionType: 'fill_in_blank',
    bloomLevel: 'Vận dụng',
    difficulty: 'Khó',
    content: 'Cho cấp số cộng $(u_n)$ có $u_1 = 3$ và công sai $d = 4$. Giá trị của $u_{10}$ bằng bao nhiêu?',
    options: [
      { label: 'Đáp án', text: '39', isCorrect: true },
    ],
    explanation: '$u_{10} = u_1 + 9d = 3 + 9 \\cdot 4 = 39$.',
    tags: ['cap-so-cong', 'day-so'],
    estimatedSeconds: 75,
  },

  // Vật lý
  {
    subject: 'Vật lý',
    questionType: 'single_choice',
    bloomLevel: 'Nhận biết',
    difficulty: 'Dễ',
    content: 'Một con lắc lò xo dao động điều hòa với chu kỳ $T = 0{,}4\\text{ s}$. Tần số góc $\\omega$ bằng bao nhiêu?',
    options: [
      { label: 'A', text: '$5\\pi\\text{ rad/s}$', isCorrect: true },
      { label: 'B', text: '$2{,}5\\pi\\text{ rad/s}$', isCorrect: false },
      { label: 'C', text: '$10\\pi\\text{ rad/s}$', isCorrect: false },
      { label: 'D', text: '$0{,}8\\pi\\text{ rad/s}$', isCorrect: false },
    ],
    explanation: 'Áp dụng công thức $\\omega = \\frac{2\\pi}{T} = \\frac{2\\pi}{0{,}4} = 5\\pi\\text{ rad/s}$.',
    tags: ['dao-dong', 'con-lac'],
    estimatedSeconds: 40,
  },
  {
    subject: 'Vật lý',
    questionType: 'single_choice',
    bloomLevel: 'Thông hiểu',
    difficulty: 'Trung bình',
    content: 'Sóng cơ truyền trong môi trường đàn hồi với bước sóng $\\lambda = 2\\text{ m}$ và tần số $f = 50\\text{ Hz}$. Tính tốc độ truyền sóng $v$.',
    options: [
      { label: 'A', text: '$100\\text{ m/s}$', isCorrect: true },
      { label: 'B', text: '$25\\text{ m/s}$', isCorrect: false },
      { label: 'C', text: '$50\\text{ m/s}$', isCorrect: false },
      { label: 'D', text: '$200\\text{ m/s}$', isCorrect: false },
    ],
    explanation: 'Tốc độ truyền sóng $v = \\lambda \\cdot f = 2 \\cdot 50 = 100\\text{ m/s}$.',
    tags: ['song-co', 'buoc-song'],
    estimatedSeconds: 45,
  },
  {
    subject: 'Vật lý',
    questionType: 'true_false',
    bloomLevel: 'Thông hiểu',
    difficulty: 'Trung bình',
    content: 'Trong mạch điện xoay chiều $RLC$ mắc nối tiếp, khi xảy ra cộng hưởng điện thì hệ số công suất $\\cos\\varphi = 1$.',
    options: [
      { label: 'A', text: 'Đúng', isCorrect: true },
      { label: 'B', text: 'Sai', isCorrect: false },
    ],
    explanation: 'Khi cộng hưởng $Z_L = Z_C \\Rightarrow \\varphi = 0 \\Rightarrow \\cos\\varphi = 1$.',
    tags: ['dien-xoay-chieu', 'cong-huong'],
    estimatedSeconds: 35,
  },
  {
    subject: 'Vật lý',
    questionType: 'single_choice',
    bloomLevel: 'Vận dụng',
    difficulty: 'Khó',
    content: 'Trong thí nghiệm Y-âng về giao thoa ánh sáng, khoảng cách hai khe $a = 1\\text{ mm}$, $D = 2\\text{ m}$, $\\lambda = 0{,}6\\,\\mu\\text{m}$. Tính khoảng vân $i$.',
    options: [
      { label: 'A', text: '$1{,}2\\text{ mm}$', isCorrect: true },
      { label: 'B', text: '$0{,}6\\text{ mm}$', isCorrect: false },
      { label: 'C', text: '$2{,}4\\text{ mm}$', isCorrect: false },
      { label: 'D', text: '$0{,}3\\text{ mm}$', isCorrect: false },
    ],
    explanation: '$i = \\frac{\\lambda D}{a} = \\frac{0{,}6 \\cdot 2}{1} = 1{,}2\\text{ mm}$.',
    tags: ['giao-thoa', 'song-anh-sang'],
    estimatedSeconds: 90,
  },

  // Hóa học
  {
    subject: 'Hóa học',
    questionType: 'single_choice',
    bloomLevel: 'Nhận biết',
    difficulty: 'Dễ',
    content: 'Thủy phân hoàn toàn este etyl axetat ($\\text{CH}_3\\text{COOC}_2\\text{H}_5$) trong dung dịch $\\text{NaOH}$ đun nóng thu được muối nào?',
    options: [
      { label: 'A', text: '$\\text{CH}_3\\text{COONa}$', isCorrect: true },
      { label: 'B', text: '$\\text{C}_2\\text{H}_5\\text{COONa}$', isCorrect: false },
      { label: 'C', text: '$\\text{HCOONa}$', isCorrect: false },
      { label: 'D', text: '$\\text{C}_2\\text{H}_5\\text{ONa}$', isCorrect: false },
    ],
    explanation: 'Phản ứng xà phòng hóa tạo natri axetat $\\text{CH}_3\\text{COONa}$ và etanol.',
    tags: ['este', 'xa-phong-hoa'],
    estimatedSeconds: 35,
  },
  {
    subject: 'Hóa học',
    questionType: 'single_choice',
    bloomLevel: 'Thông hiểu',
    difficulty: 'Trung bình',
    content: 'Cho kim loại $\\text{Fe}$ tác dụng hoàn toàn với dung dịch $\\text{HNO}_3$ loãng dư, sản phẩm khử duy nhất là khí không màu hóa nâu ngoài không khí. Khí đó là gì?',
    options: [
      { label: 'A', text: '$\\text{NO}$', isCorrect: true },
      { label: 'B', text: '$\\text{NO}_2$', isCorrect: false },
      { label: 'C', text: '$\\text{N}_2\\text{O}$', isCorrect: false },
      { label: 'D', text: '$\\text{NH}_3$', isCorrect: false },
    ],
    explanation: 'Khí $\\text{NO}$ không màu dễ bị oxi hóa bởi $\\text{O}_2$ tạo $\\text{NO}_2$ màu nâu đỏ.',
    tags: ['kim-loai', 'hno3'],
    estimatedSeconds: 50,
  },
  {
    subject: 'Hóa học',
    questionType: 'single_choice',
    bloomLevel: 'Vận dụng',
    difficulty: 'Khó',
    content: 'Đốt cháy hoàn toàn $0{,}1\\text{ mol}$ glucozơ ($\\text{C}_6\\text{H}_{12}\\text{O}_6$) cần vừa đủ bao nhiêu mol khí $\\text{O}_2$?',
    options: [
      { label: 'A', text: '$0{,}6\\text{ mol}$', isCorrect: true },
      { label: 'B', text: '$0{,}3\\text{ mol}$', isCorrect: false },
      { label: 'C', text: '$1{,}2\\text{ mol}$', isCorrect: false },
      { label: 'D', text: '$0{,}5\\text{ mol}$', isCorrect: false },
    ],
    explanation: '$\\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2 \\rightarrow 6\\text{CO}_2 + 6\\text{H}_2\\text{O} \\Rightarrow n_{\\text{O}_2} = 0{,}6\\text{ mol}$.',
    tags: ['glucozo', 'cacbohidrat'],
    estimatedSeconds: 70,
  },
  {
    subject: 'Hóa học',
    questionType: 'multiple_choice',
    bloomLevel: 'Vận dụng cao',
    difficulty: 'Rất khó',
    content: 'Những polime nào sau đây được điều chế bằng phản ứng trùng ngưng?',
    options: [
      { label: 'A', text: 'Nilon-6,6', isCorrect: true },
      { label: 'B', text: 'Poli(etylen terephtalat)', isCorrect: true },
      { label: 'C', text: 'Poli(vinyl clorua)', isCorrect: false },
      { label: 'D', text: 'Polietilen', isCorrect: false },
    ],
    explanation: 'Nilon-6,6 và PET điều chế bằng phản ứng trùng ngưng có tách phân tử nhỏ.',
    tags: ['polime', 'trung-ngung'],
    estimatedSeconds: 95,
  },

  // Tiếng Anh
  {
    subject: 'Tiếng Anh',
    questionType: 'single_choice',
    bloomLevel: 'Nhận biết',
    difficulty: 'Dễ',
    content: 'Choose the correct option: "If she had studied harder, she _____ the scholarship."',
    options: [
      { label: 'A', text: 'would have won', isCorrect: true },
      { label: 'B', text: 'will win', isCorrect: false },
      { label: 'C', text: 'would win', isCorrect: false },
      { label: 'D', text: 'won', isCorrect: false },
    ],
    explanation: 'Câu điều kiện loại 3 diễn tả giả thiết trái với quá khứ: If + Past Perfect, S + would have + V3/ed.',
    tags: ['conditional', 'grammar'],
    estimatedSeconds: 30,
  },
  {
    subject: 'Tiếng Anh',
    questionType: 'single_choice',
    bloomLevel: 'Thông hiểu',
    difficulty: 'Trung bình',
    content: 'Identify the underlined part that needs correction: "Neither the teacher nor the students was ready for the test."',
    options: [
      { label: 'A', text: 'was -> were', isCorrect: true },
      { label: 'B', text: 'Neither -> Either', isCorrect: false },
      { label: 'C', text: 'the students -> student', isCorrect: false },
      { label: 'D', text: 'for -> at', isCorrect: false },
    ],
    explanation: 'Với cấu trúc Neither... nor..., động từ chia theo chủ ngữ gần nhất (the students -> were).',
    tags: ['subject-verb-agreement', 'error-id'],
    estimatedSeconds: 45,
  },
  {
    subject: 'Tiếng Anh',
    questionType: 'single_choice',
    bloomLevel: 'Vận dụng',
    difficulty: 'Khó',
    content: 'Select the word closest in meaning to "abundant" in the context of renewable energy sources.',
    options: [
      { label: 'A', text: 'plentiful', isCorrect: true },
      { label: 'B', text: 'scarce', isCorrect: false },
      { label: 'C', text: 'fragile', isCorrect: false },
      { label: 'D', text: 'obsolete', isCorrect: false },
    ],
    explanation: '"Abundant" mang nghĩa dồi dào, phong phú, đồng nghĩa với "plentiful".',
    tags: ['vocabulary', 'synonym'],
    estimatedSeconds: 50,
  },
  {
    subject: 'Tiếng Anh',
    questionType: 'essay',
    bloomLevel: 'Vận dụng cao',
    difficulty: 'Rất khó',
    content: 'Write a short paragraph (120–150 words) discussing the benefits of adaptive digital assessments in modern schools.',
    options: [],
    explanation: 'Chấm theo tiêu chí: bố cục mạch lạc, từ vựng học thuật, ngữ pháp chính xác và lập luận thuyết phục.',
    tags: ['writing', 'essay'],
    estimatedSeconds: 600,
  },

  // Sinh học
  {
    subject: 'Sinh học',
    questionType: 'single_choice',
    bloomLevel: 'Nhận biết',
    difficulty: 'Dễ',
    content: 'Trong quá trình nhân đôi ADN, enzim nào tổng hợp mạch mới theo chiều $5\' \\rightarrow 3\'$?',
    options: [
      { label: 'A', text: 'ADN pôlimeraza', isCorrect: true },
      { label: 'B', text: 'ARN pôlimeraza', isCorrect: false },
      { label: 'C', text: 'Ligaza', isCorrect: false },
      { label: 'D', text: 'Restrictaza', isCorrect: false },
    ],
    explanation: 'Enzim ADN pôlimeraza xúc tác kéo dài mạch polinucleotit mới theo chiều 5\' đến 3\'.',
    tags: ['adn', 'nhan-doi'],
    estimatedSeconds: 35,
  },
  {
    subject: 'Sinh học',
    questionType: 'single_choice',
    bloomLevel: 'Thông hiểu',
    difficulty: 'Trung bình',
    content: 'Ở thực vật, bào quan nào trực tiếp thực hiện pha sáng của quá trình quang hợp?',
    options: [
      { label: 'A', text: 'Tilacôit của lục lạp', isCorrect: true },
      { label: 'B', text: 'Chất nền ti thể', isCorrect: false },
      { label: 'C', text: 'Ribôxôm', isCorrect: false },
      { label: 'D', text: 'Bộ máy Gôngi', isCorrect: false },
    ],
    explanation: 'Pha sáng diễn ra trên màng tilacôit nhờ hệ sắc tố quang hợp.',
    tags: ['quang-hop', 'luc-lap'],
    estimatedSeconds: 45,
  },
  {
    subject: 'Sinh học',
    questionType: 'single_choice',
    bloomLevel: 'Vận dụng',
    difficulty: 'Khó',
    content: 'Đột biến lệch bội dạng thể ba ($2n + 1$) hình thành chủ yếu do sự rối loạn phân ly của một cặp nhiễm sắc thể ở kỳ nào?',
    options: [
      { label: 'A', text: 'Kỳ sau của giảm phân', isCorrect: true },
      { label: 'B', text: 'Kỳ trung gian', isCorrect: false },
      { label: 'C', text: 'Kỳ đầu nguyên phân', isCorrect: false },
      { label: 'D', text: 'Kỳ cuối giảm phân II', isCorrect: false },
    ],
    explanation: 'Không phân ly ở kỳ sau tạo giao tử $(n+1)$ kết hợp giao tử $n$ tạo hợp tử $(2n+1)$.',
    tags: ['dot-bien', 'nhiem-sac-the'],
    estimatedSeconds: 80,
  },

  // Ngữ văn
  {
    subject: 'Ngữ văn',
    questionType: 'essay',
    bloomLevel: 'Vận dụng',
    difficulty: 'Khó',
    content: 'Phân tích giá trị nhân đạo sâu sắc trong truyện ngắn "Vợ nhặt" của nhà văn Kim Lân.',
    options: [],
    explanation: 'Nêu bật niềm cảm thông với người nông dân trong nạn đói 1945 và khát vọng sống, tình người ấm áp.',
    tags: ['vo-nhat', 'nghi-luan-van-hoc'],
    estimatedSeconds: 900,
  },
  {
    subject: 'Ngữ văn',
    questionType: 'single_choice',
    bloomLevel: 'Nhận biết',
    difficulty: 'Dễ',
    content: 'Bài thơ "Tây Tiến" của Quang Dũng được sáng tác vào năm nào và gắn với binh đoàn nào?',
    options: [
      { label: 'A', text: 'Năm 1948, gắn với đoàn quân Tây Tiến', isCorrect: true },
      { label: 'B', text: 'Năm 1945, gắn với Việt Bắc', isCorrect: false },
      { label: 'C', text: 'Năm 1954, gắn với Điện Biên Phủ', isCorrect: false },
      { label: 'D', text: 'Năm 1960, gắn với Trường Sơn', isCorrect: false },
    ],
    explanation: 'Quang Dũng viết "Tây Tiến" cuối năm 1948 tại Phù Lưu Chanh.',
    tags: ['tay-tien', 'tho-khang-chien'],
    estimatedSeconds: 35,
  },
  {
    subject: 'Ngữ văn',
    questionType: 'true_false',
    bloomLevel: 'Thông hiểu',
    difficulty: 'Trung bình',
    content: 'Trong đoạn trích "Đất Nước" (Nguyễn Khoa Điềm), tư tưởng cốt lõi là "Đất Nước của Nhân dân".',
    options: [
      { label: 'A', text: 'Đúng', isCorrect: true },
      { label: 'B', text: 'Sai', isCorrect: false },
    ],
    explanation: 'Nguyễn Khoa Điềm lý giải Đất Nước qua chiều sâu văn hóa, lịch sử do Nhân dân kiến tạo.',
    tags: ['dat-nuoc', 'nguyen-khoa-diem'],
    estimatedSeconds: 40,
  },
];

export const QUESTION_TEMPLATES: QuestionTemplate[] = RAW_TEMPLATES.map((tpl) => ({
  ...tpl,
  searchNormalized: normalizeVietnamese(
    `${tpl.content} ${tpl.explanation} ${tpl.tags.join(' ')}`,
  ),
}));
