import { act, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../App';
import { Pagination } from '../components/Pagination';
import { QuestionTable } from '../components/QuestionTable';
import { QuestionToolbar } from '../components/QuestionToolbar';
import { generateMockQuestions, MOCK_QUESTIONS } from '../data/mockQuestions';
import { useQuestionGrid } from '../hooks/useQuestionGrid';

describe('useQuestionGrid & Data Pipeline (Bước 3)', () => {
  it('xử lý đúng phân trang khi dữ liệu ít hơn 10 dòng (5 dòng)', () => {
    const { result } = renderHook(() =>
      useQuestionGrid(MOCK_QUESTIONS.slice(0, 5)),
    );

    expect(result.current.totalItems).toBe(5);
    expect(result.current.totalPages).toBe(1);
    expect(result.current.currentPage).toBe(1);
    expect(result.current.paginatedQuestions).toHaveLength(5);

    act(() => {
      result.current.goToNextPage();
    });
    expect(result.current.currentPage).toBe(1);

    act(() => {
      result.current.goToPreviousPage();
    });
    expect(result.current.currentPage).toBe(1);
  });

  it('xử lý đúng phân trang khi dữ liệu có đúng 10 dòng', () => {
    const { result } = renderHook(() =>
      useQuestionGrid(MOCK_QUESTIONS.slice(0, 10)),
    );

    expect(result.current.totalItems).toBe(10);
    expect(result.current.totalPages).toBe(1);
    expect(result.current.paginatedQuestions).toHaveLength(10);
  });

  it('phân trang 28 dòng thành 3 trang (10 + 10 + 8) và chặn vượt biên', () => {
    const { result } = renderHook(() => useQuestionGrid(MOCK_QUESTIONS));

    expect(result.current.totalItems).toBe(28);
    expect(result.current.totalPages).toBe(3);
    expect(result.current.paginatedQuestions).toHaveLength(10);
    expect(result.current.paginatedQuestions[0].id).toBe('Q001');

    act(() => {
      result.current.goToNextPage();
    });
    expect(result.current.currentPage).toBe(2);
    expect(result.current.paginatedQuestions).toHaveLength(10);
    expect(result.current.paginatedQuestions[0].id).toBe('Q011');

    act(() => {
      result.current.goToNextPage();
    });
    expect(result.current.currentPage).toBe(3);
    expect(result.current.paginatedQuestions).toHaveLength(8);
    expect(result.current.paginatedQuestions[0].id).toBe('Q021');

    act(() => {
      result.current.goToNextPage();
    });
    expect(result.current.currentPage).toBe(3);

    act(() => {
      result.current.goToPage(0);
    });
    expect(result.current.currentPage).toBe(1);
  });

  it('tìm kiếm không phân biệt hoa/thường, reset về trang 1 và khôi phục khi xóa từ khóa', () => {
    const { result } = renderHook(() => useQuestionGrid(MOCK_QUESTIONS));

    act(() => {
      result.current.goToNextPage();
    });
    expect(result.current.currentPage).toBe(2);

    act(() => {
      result.current.setSearchKeyword('  HÀM SỐ  ');
    });
    expect(result.current.currentPage).toBe(1);
    expect(result.current.totalItems).toBeGreaterThan(0);
    expect(
      result.current.filteredQuestions.every((q) =>
        q.content.toLowerCase().includes('hàm số'),
      ),
    ).toBe(true);

    act(() => {
      result.current.clearSearch();
    });
    expect(result.current.totalItems).toBe(28);
    expect(result.current.currentPage).toBe(1);
  });

  it('lọc theo môn học, xử lý môn không có câu hỏi (Ngữ văn) và kết hợp tìm kiếm', () => {
    const { result } = renderHook(() => useQuestionGrid(MOCK_QUESTIONS));

    act(() => {
      result.current.goToNextPage();
    });
    expect(result.current.currentPage).toBe(2);

    act(() => {
      result.current.setSelectedSubject('Toán học');
    });
    expect(result.current.currentPage).toBe(1);
    expect(result.current.totalItems).toBe(7);
    expect(
      result.current.filteredQuestions.every((q) => q.subject === 'Toán học'),
    ).toBe(true);

    act(() => {
      result.current.setSearchKeyword('hàm số');
    });
    expect(result.current.totalItems).toBe(3);

    act(() => {
      result.current.setSelectedSubject('Ngữ văn');
    });
    expect(result.current.totalItems).toBe(0);
    expect(result.current.paginatedQuestions).toHaveLength(0);

    act(() => {
      result.current.clearSearch();
      result.current.setSelectedSubject('ALL');
    });
    expect(result.current.totalItems).toBe(28);
  });

  it('giao diện App tích hợp Toolbar + Table + Pagination hoạt động đồng bộ', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Trang 1 hiển thị 1 header + 10 rows
    expect(screen.getAllByRole('row')).toHaveLength(11);
    expect(
      screen.getByText(
        (_, node) =>
          node?.tagName === 'SPAN' && node.textContent === 'Trang 1 / 3',
      ),
    ).toBeInTheDocument();

    // Chuyển trang 2 rồi trang 3
    await user.click(screen.getByRole('button', { name: 'Trang sau' }));
    expect(screen.getByText('Q011')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Trang sau' }));
    expect(screen.getAllByRole('row')).toHaveLength(9); // 1 header + 8 rows

    // Chọn môn Ngữ văn -> trạng thái rỗng + reset trang 1
    await user.selectOptions(screen.getByLabelText('Môn học'), 'Ngữ văn');
    expect(
      screen.getByText(
        'Không tìm thấy câu hỏi phù hợp với điều kiện tìm kiếm hoặc lọc.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Trang trước' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Trang sau' })).toBeDisabled();

    // Chọn lại Tất cả môn học và tìm kiếm rồi bấm nút xóa nhanh
    await user.selectOptions(screen.getByLabelText('Môn học'), 'ALL');
    const searchInput = screen.getByLabelText('Tìm kiếm');
    await user.type(searchInput, 'cấp số cộng');
    expect(screen.getByText('Q028')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Xóa từ khóa tìm kiếm' }),
    );
    expect(screen.getAllByRole('row')).toHaveLength(11);
  });

  it('kiểm thử hiệu năng với 1.000 câu hỏi (chỉ render 10 dòng/trang và lọc nhanh)', async () => {
    const user = userEvent.setup();
    const dataset1000 = generateMockQuestions(1000);
    expect(dataset1000).toHaveLength(1000);

    function Harness1000() {
      const grid = useQuestionGrid(dataset1000);
      return (
        <div>
          <QuestionToolbar
            searchKeyword={grid.searchKeyword}
            selectedSubject={grid.selectedSubject}
            onSearchChange={grid.setSearchKeyword}
            onClearSearch={grid.clearSearch}
            onSubjectChange={grid.setSelectedSubject}
            onOpenAddDialog={() => {}}
          />
          <QuestionTable data={grid.paginatedQuestions} />
          <Pagination
            currentPage={grid.currentPage}
            totalPages={grid.totalPages}
            totalItems={grid.totalItems}
            pageSize={grid.pageSize}
            onPreviousPage={grid.goToPreviousPage}
            onNextPage={grid.goToNextPage}
          />
        </div>
      );
    }

    const renderStart = performance.now();
    render(<Harness1000 />);
    const renderElapsedMs = performance.now() - renderStart;

    // 1000 bản ghi chia 100 trang, DOM chỉ render tối đa 10 dòng dữ liệu + 1 header
    expect(screen.getAllByRole('row')).toHaveLength(11);
    expect(
      screen.getByText(
        (_, node) =>
          node?.tagName === 'SPAN' && node.textContent === 'Trang 1 / 100',
      ),
    ).toBeInTheDocument();
    expect(renderElapsedMs).toBeLessThan(1000);

    const filterStart = performance.now();
    await user.selectOptions(screen.getByLabelText('Môn học'), 'Toán học');
    await user.type(screen.getByLabelText('Tìm kiếm'), 'chuyên đề 12');
    const filterElapsedMs = performance.now() - filterStart;

    expect(screen.getAllByRole('row').length).toBeLessThanOrEqual(11);
    expect(filterElapsedMs).toBeLessThan(1500);
  });
});
