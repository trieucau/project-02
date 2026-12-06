import type { Question } from '../types/question';

/**
 * 28 câu hỏi mẫu phục vụ phát triển và kiểm thử (chia 3 trang: 10 + 10 + 8).
 * Môn "Ngữ văn" cố tình không có dữ liệu mẫu để kiểm thử trạng thái rỗng khi lọc.
 */
export const MOCK_QUESTIONS: Question[] = [
  {
    id: 'Q001',
    content: 'Tìm tập xác định của hàm số y = log2(x^2 - 4x + 3).',
    subject: 'Toán học',
    createdAt: '2026-11-01',
    status: 'active',
  },
  {
    id: 'Q002',
    content: 'Một con lắc lò xo dao động điều hòa với chu kỳ T = 0,4 s. Tính tần số góc của dao động.',
    subject: 'Vật lý',
    createdAt: '2026-11-02',
    status: 'active',
  },
  {
    id: 'Q003',
    content: 'Cho kim loại Fe tác dụng hoàn toàn với dung dịch HNO3 loãng dư, sản phẩm khử duy nhất thu được là gì?',
    subject: 'Hóa học',
    createdAt: '2026-11-03',
    status: 'active',
  },
  {
    id: 'Q004',
    content: 'Choose the correct option to complete the sentence: "If she had studied harder, she _____ the exam."',
    subject: 'Tiếng Anh',
    createdAt: '2026-11-04',
    status: 'draft',
  },
  {
    id: 'Q005',
    content: 'Trong quá trình nhân đôi ADN, enzim nào có vai trò tổng hợp mạch mới theo chiều 5\' đến 3\'?',
    subject: 'Sinh học',
    createdAt: '2026-11-05',
    status: 'active',
  },
  {
    id: 'Q006',
    content: 'Tính nguyên hàm của hàm số f(x) = 3x^2 + cos(x) trên tập số thực R.',
    subject: 'Toán học',
    createdAt: '2026-11-06',
    status: 'active',
  },
  {
    id: 'Q007',
    content: 'Sóng cơ truyền trong môi trường đàn hồi với bước sóng 2 m và tần số 50 Hz. Tính tốc độ truyền sóng.',
    subject: 'Vật lý',
    createdAt: '2026-11-07',
    status: 'inactive',
  },
  {
    id: 'Q008',
    content: 'Thủy phân hoàn toàn este etyl axetat trong dung dịch NaOH đun nóng thu được muối nào?',
    subject: 'Hóa học',
    createdAt: '2026-11-08',
    status: 'active',
  },
  {
    id: 'Q009',
    content: 'Identify the underlined word that needs correction: "Neither the teacher nor the students was ready."',
    subject: 'Tiếng Anh',
    createdAt: '2026-11-09',
    status: 'active',
  },
  {
    id: 'Q010',
    content: 'Ở thực vật, bào quan nào trực tiếp thực hiện pha sáng của quá trình quang hợp?',
    subject: 'Sinh học',
    createdAt: '2026-11-10',
    status: 'draft',
  },
  {
    id: 'Q011',
    content: 'Giải phương trình lượng giác sin(2x) = 1/2 trên đoạn [0; pi].',
    subject: 'Toán học',
    createdAt: '2026-11-11',
    status: 'active',
  },
  {
    id: 'Q012',
    content: 'Trong mạch điện xoay chiều RLC mắc nối tiếp xảy ra cộng hưởng điện khi hệ số công suất bằng bao nhiêu?',
    subject: 'Vật lý',
    createdAt: '2026-11-12',
    status: 'active',
  },
  {
    id: 'Q013',
    content: 'Chất nào sau đây làm mất màu dung dịch nước brom ở điều kiện thường: etan, etilen hay benzen?',
    subject: 'Hóa học',
    createdAt: '2026-11-13',
    status: 'inactive',
  },
  {
    id: 'Q014',
    content: 'Select the word closest in meaning to "abundant" in the following passage about renewable energy.',
    subject: 'Tiếng Anh',
    createdAt: '2026-11-14',
    status: 'active',
  },
  {
    id: 'Q015',
    content: 'Cơ chế điều hòa hoạt động của opêron Lac ở vi khuẩn E. coli chịu sự kiểm soát trực tiếp của yếu tố nào?',
    subject: 'Sinh học',
    createdAt: '2026-11-15',
    status: 'active',
  },
  {
    id: 'Q016',
    content: 'Trong không gian Oxyz, viết phương trình mặt phẳng đi qua điểm M(1; -2; 3) và vuông góc với trục Oz.',
    subject: 'Toán học',
    createdAt: '2026-11-16',
    status: 'draft',
  },
  {
    id: 'Q017',
    content: 'Hiện tượng quang điện ngoài chỉ xảy ra khi bước sóng ánh sáng kích thích thỏa mãn điều kiện nào?',
    subject: 'Vật lý',
    createdAt: '2026-11-17',
    status: 'active',
  },
  {
    id: 'Q018',
    content: 'Đốt cháy hoàn toàn 0,1 mol glucozơ cần vừa đủ bao nhiêu mol khí O2 ở điều kiện tiêu chuẩn?',
    subject: 'Hóa học',
    createdAt: '2026-11-18',
    status: 'active',
  },
  {
    id: 'Q019',
    content: 'Rewrite the sentence using passive voice: "The committee will announce the final results tomorrow."',
    subject: 'Tiếng Anh',
    createdAt: '2026-11-19',
    status: 'draft',
  },
  {
    id: 'Q020',
    content: 'Đột biến lệch bội dạng thể ba (2n + 1) thường hình thành do sự rối loạn phân ly nhiễm sắc thể ở kỳ nào?',
    subject: 'Sinh học',
    createdAt: '2026-11-20',
    status: 'active',
  },
  {
    id: 'Q021',
    content: 'Tìm giá trị lớn nhất của hàm số y = x^3 - 3x + 2 trên đoạn [-2; 2].',
    subject: 'Toán học',
    createdAt: '2026-11-21',
    status: 'active',
  },
  {
    id: 'Q022',
    content: 'Trong thí nghiệm Y-âng về giao thoa ánh sáng, khoảng vân i phụ thuộc như thế nào vào bước sóng ánh sáng?',
    subject: 'Vật lý',
    createdAt: '2026-11-22',
    status: 'draft',
  },
  {
    id: 'Q023',
    content: 'Polime nào được điều chế bằng phản ứng trùng ngưng: PVC, polietilen hay nilon-6,6?',
    subject: 'Hóa học',
    createdAt: '2026-11-23',
    status: 'active',
  },
  {
    id: 'Q024',
    content: 'Fill in the blank with the appropriate preposition: "She is keen _____ learning data structures."',
    subject: 'Tiếng Anh',
    createdAt: '2026-11-24',
    status: 'inactive',
  },
  {
    id: 'Q025',
    content: 'Trong hệ sinh thái, nhóm sinh vật nào giữ vai trò phân giải xác chết và chất thải hữu cơ thành chất vô cơ?',
    subject: 'Sinh học',
    createdAt: '2026-11-25',
    status: 'active',
  },
  {
    id: 'Q026',
    content: 'Tính thể tích khối chóp S.ABCD có đáy là hình vuông cạnh a và chiều cao SA = a*sqrt(3).',
    subject: 'Toán học',
    createdAt: '2026-11-26',
    status: 'active',
  },
  {
    id: 'Q027',
    content: 'Hạt nhân nguyên tử được cấu tạo từ những loại hạt cơ bản nào và lực hạt nhân có bán kính tác dụng ra sao?',
    subject: 'Vật lý',
    createdAt: '2026-11-27',
    status: 'active',
  },
  {
    id: 'Q028',
    content: 'Cho cấp số cộng (un) có số hạng đầu u1 = 3 và công sai d = 4. Tính giá trị của số hạng thứ 10.',
    subject: 'Toán học',
    createdAt: '2026-11-28',
    status: 'draft',
  },
];

const GENERATOR_SUBJECTS = [
  'Toán học',
  'Vật lý',
  'Hóa học',
  'Tiếng Anh',
  'Sinh học',
] as const;

const GENERATOR_STATUSES = ['active', 'draft', 'inactive'] as const;

/**
 * Sinh tập dữ liệu giả lập số lượng lớn (VD: 1.000 bản ghi) phục vụ kiểm thử hiệu năng.
 * Giữ nguyên môn "Ngữ văn" rỗng để đồng bộ kịch bản kiểm thử bộ lọc.
 */
export function generateMockQuestions(count: number): Question[] {
  return Array.from({ length: count }, (_, index) => {
    const number = index + 1;
    const subject = GENERATOR_SUBJECTS[index % GENERATOR_SUBJECTS.length];
    const status = GENERATOR_STATUSES[index % GENERATOR_STATUSES.length];
    const day = String((index % 28) + 1).padStart(2, '0');
    const id = `Q${String(number).padStart(4, '0')}`;

    return {
      id,
      content: `Câu hỏi kiểm thử hiệu năng #${number} thuộc môn ${subject} về kiến thức trọng tâm chuyên đề ${(index % 12) + 1}.`,
      subject,
      createdAt: `2026-11-${day}`,
      status,
    };
  });
}
