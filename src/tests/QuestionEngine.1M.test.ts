import { describe, expect, it } from 'vitest';
import { EMPTY_FILTERS } from '../constants/question';
import { QuestionEngine } from '../engine/QuestionEngine';

describe('QuestionEngine — Benchmark & Windowed Operations trên 1M & 10M bản ghi', () => {
  it('khởi tạo 1.000.000 bản ghi, lọc Bitset, Windowed Fetch, tìm kiếm, sắp xếp, CRUD & Bulk Ops', () => {
    const engine = new QuestionEngine();
    engine.initDataset(1_000_000);

    const initTelemetry = engine.getTelemetry(1_000_000);
    expect(initTelemetry.totalRecords).toBe(1_000_000);
    expect(initTelemetry.estimatedMemoryMb).toBeLessThan(25);

    // 1. Lọc Bitset đa thuộc tính trên 1 triệu bản ghi (không cấp phát Int32Array 40MB)
    const multiFilterRes = engine.query(
      {
        ...EMPTY_FILTERS,
        subjects: ['Toán học'],
        gradeLevels: ['Lớp 12'],
        bloomLevels: ['Vận dụng'],
        statuses: ['active'],
      },
      'rowIndex',
      'desc',
    );
    expect(multiFilterRes.matchedRecords).toBeGreaterThan(0);
    expect(multiFilterRes.telemetry.lastQueryTimeMs).toBeLessThan(100);

    const sampleWindow = engine.getWindow(0, 5);
    expect(sampleWindow.rows).toHaveLength(5);
    expect(
      sampleWindow.rows.every(
        (r) =>
          r.subject === 'Toán học' &&
          r.gradeLevel === 'Lớp 12' &&
          r.bloomLevel === 'Vận dụng' &&
          r.status === 'active',
      ),
    ).toBe(true);

    // 2. Tìm kiếm bỏ dấu tiếng Việt & theo ID trên 1 triệu bản ghi
    const kwRes = engine.query(
      { ...EMPTY_FILTERS, keyword: 'ham so' },
      'rowIndex',
      'desc',
    );
    expect(kwRes.matchedRecords).toBeGreaterThan(10_000);
    expect(kwRes.telemetry.lastQueryTimeMs).toBeLessThan(150);

    const idRes = engine.query(
      { ...EMPTY_FILTERS, keyword: 'Q00500000' },
      'rowIndex',
      'desc',
    );
    expect(idRes.matchedRecords).toBe(1);
    const exactRow = engine.getWindow(0, 1).rows[0];
    expect(exactRow.id).toBe('Q00500000');

    // 3. Sắp xếp trên tập lọc
    engine.query(
      { ...EMPTY_FILTERS, subjects: ['Vật lý'] },
      'correctRate',
      'desc',
    );
    const topTwo = engine.getWindow(0, 2).rows;
    expect(topTwo[0].correctRate).toBeGreaterThanOrEqual(topTwo[1].correctRate);

    // 4. CRUD trên 1 triệu bản ghi: Thêm, Sửa, Nhân bản v2, Xóa & Hoàn tác
    const added = engine.addQuestion({
      content: 'Tính đạo hàm của hàm số $y = \\sin(2x) + e^{3x}$.',
      questionType: 'single_choice',
      subject: 'Toán học',
      gradeLevel: 'Lớp 12',
      topic: 'Hàm số & Cực trị',
      bloomLevel: 'Thông hiểu',
      difficulty: 'Trung bình',
      status: 'active',
      tags: ['dao-ham'],
      options: [
        { label: 'A', text: '$2\\cos(2x) + 3e^{3x}$', isCorrect: true },
        { label: 'B', text: '$\\cos(2x) + e^{3x}$', isCorrect: false },
      ],
      explanation: 'Áp dụng đạo hàm hàm hợp.',
      estimatedSeconds: 45,
      author: 'Nguyễn Minh Anh',
      attachments: [
        {
          id: 'med_test_1',
          name: 'do-thi.webp',
          alt: 'Đồ thị hàm sin',
          mimeType: 'image/webp',
          width: 800,
          height: 600,
          sizeBytes: 12000,
        },
      ],
    });
    expect(engine.getActiveCount()).toBe(1_000_001);
    expect(added.id).toBe('Q01000001');

    // Lọc nhanh 1-bit hasImageOnly trên 1.000.001 bản ghi chỉ trả về đúng 1 câu có ảnh
    const imgFilterRes = engine.query(
      { ...EMPTY_FILTERS, hasImageOnly: true },
      'rowIndex',
      'desc',
    );
    expect(imgFilterRes.matchedRecords).toBe(1);
    expect(engine.getWindow(0, 1).rows[0].attachments).toHaveLength(1);

    const updated = engine.updateQuestion(added.rowIndex, {
      content: 'Tính đạo hàm cấp hai của hàm số $y = \\sin(2x) + e^{3x}$.',
      questionType: 'single_choice',
      subject: 'Toán học',
      gradeLevel: 'Lớp 12',
      topic: 'Hàm số & Cực trị',
      bloomLevel: 'Vận dụng',
      difficulty: 'Khó',
      status: 'in_review',
      tags: ['dao-ham-cap-2'],
      options: added.options,
      explanation: added.explanation,
      estimatedSeconds: 75,
      author: added.author,
    });
    expect(updated.difficulty).toBe('Khó');
    expect(updated.status).toBe('in_review');

    const cloned = engine.cloneAsNewVersion(added.rowIndex);
    expect(cloned.version).toBe(2);
    expect(cloned.status).toBe('draft');
    expect(engine.getActiveCount()).toBe(1_000_002);

    // 4b. Kiểm tra matchesFilters() khi câu hỏi khớp vs bị ẩn bởi bộ lọc
    expect(
      engine.matchesFilters(updated.rowIndex, {
        ...EMPTY_FILTERS,
        subjects: ['Toán học'],
      }),
    ).toBe(true);
    expect(
      engine.matchesFilters(updated.rowIndex, {
        ...EMPTY_FILTERS,
        subjects: ['Vật lý'],
      }),
    ).toBe(false);
    expect(
      engine.matchesFilters(updated.rowIndex, {
        ...EMPTY_FILTERS,
        keyword: 'đạo hàm',
      }),
    ).toBe(true);
    expect(
      engine.matchesFilters(updated.rowIndex, {
        ...EMPTY_FILTERS,
        keyword: 'từ khóa không tồn tại xyz',
      }),
    ).toBe(false);

    // 5. Bulk Operations trên hàng trăm nghìn bản ghi khớp bộ lọc & activeInUseSelectedCount
    engine.query(
      { ...EMPTY_FILTERS, subjects: ['Ngữ văn'] },
      'rowIndex',
      'desc',
    );
    engine.selectAllMatched();
    const initialTel = engine.getTelemetry(0);
    const bulkSelected = initialTel.selectedCount;
    expect(bulkSelected).toBeGreaterThan(160_000);
    expect(initialTel.activeInUseSelectedCount).toBeGreaterThan(0);

    expect(engine.bulkUpdateStatus('archived')).toBe(bulkSelected);
    expect(engine.getTelemetry(0).activeInUseSelectedCount).toBe(0);

    expect(engine.bulkUpdateStatus('piloting')).toBe(bulkSelected);
    expect(engine.bulkDeleteSelected()).toBe(bulkSelected);
    expect(engine.getActiveCount()).toBe(1_000_002 - bulkSelected);

    expect(engine.undoLastDelete()).toBe(bulkSelected);
    expect(engine.getActiveCount()).toBe(1_000_002);
  });

  it('xử lý thực tế quy mô 10.000.000 (10 triệu) bản ghi với RAM < 185 MB, Windowed Fetch & Bulk Ops ~1.66M dòng', () => {
    const engine = new QuestionEngine();
    engine.initDataset(10_000_000);

    const initTelemetry = engine.getTelemetry(10_000_000);
    expect(initTelemetry.totalRecords).toBe(10_000_000);
    expect(initTelemetry.estimatedMemoryMb).toBeLessThan(185);

    // Default query không lọc trên 10M dòng + rút cửa sổ cuối cùng (dòng thứ 10 triệu)
    const allRes = engine.query(EMPTY_FILTERS, 'rowIndex', 'desc');
    expect(allRes.matchedRecords).toBe(10_000_000);
    expect(allRes.telemetry.lastQueryTimeMs).toBeLessThan(60);

    const tailWindow = engine.getWindow(9_999_995, 10_000_000);
    expect(tailWindow.rows).toHaveLength(5);
    expect(tailWindow.rows[4].id).toBe('Q00000001');

    // Lọc đa thuộc tính trên 10 triệu bản ghi
    const multiFilterRes = engine.query(
      {
        ...EMPTY_FILTERS,
        subjects: ['Toán học'],
        gradeLevels: ['Lớp 12'],
        bloomLevels: ['Vận dụng'],
        statuses: ['active'],
      },
      'rowIndex',
      'desc',
    );
    expect(multiFilterRes.matchedRecords).toBeGreaterThan(50_000);
    expect(multiFilterRes.telemetry.lastQueryTimeMs).toBeLessThan(350);

    // Tìm chính xác dòng thứ 10.000.000
    const idRes = engine.query(
      { ...EMPTY_FILTERS, keyword: 'Q10000000' },
      'rowIndex',
      'desc',
    );
    expect(idRes.matchedRecords).toBe(1);
    expect(engine.getWindow(0, 1).rows[0].id).toBe('Q10000000');

    // Bulk Ops trên > 1.66 triệu bản ghi Ngữ văn
    engine.query(
      { ...EMPTY_FILTERS, subjects: ['Ngữ văn'] },
      'rowIndex',
      'desc',
    );
    engine.selectAllMatched();
    const bulkSelected = engine.getTelemetry(0).selectedCount;
    expect(bulkSelected).toBeGreaterThan(1_600_000);

    expect(engine.bulkUpdateStatus('piloting')).toBe(bulkSelected);
    expect(engine.bulkDeleteSelected()).toBe(bulkSelected);
    expect(engine.getActiveCount()).toBe(10_000_000 - bulkSelected);
    expect(engine.undoLastDelete()).toBe(bulkSelected);
    expect(engine.getActiveCount()).toBe(10_000_000);
  }, 20000);
});
