import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { QuestionTable } from '../components/QuestionTable';
import { MOCK_QUESTIONS } from '../data/mockQuestions';

describe('QuestionTable (Bước 2 - Base Grid)', () => {
  it('hiển thị chính xác 5 cột theo yêu cầu đề bài', () => {
    render(<QuestionTable data={MOCK_QUESTIONS.slice(0, 3)} />);

    const headers = screen
      .getAllByRole('columnheader')
      .map((header) => header.textContent?.trim());

    expect(headers).toEqual([
      'ID',
      'Nội dung',
      'Môn học',
      'Ngày tạo',
      'Trạng thái',
    ]);
  });

  it('render đúng dữ liệu và định dạng ngày tạo, trạng thái', () => {
    render(<QuestionTable data={MOCK_QUESTIONS.slice(0, 2)} />);

    const rows = screen.getAllByRole('row');
    expect(rows).toHaveLength(3); // 1 header + 2 data rows

    const firstDataRow = rows[1];
    expect(within(firstDataRow).getByText('Q001')).toBeInTheDocument();
    expect(within(firstDataRow).getByText('Toán học')).toBeInTheDocument();
    expect(within(firstDataRow).getByText('01/11/2026')).toBeInTheDocument();
    expect(within(firstDataRow).getByText('Đang sử dụng')).toBeInTheDocument();
  });

  it('hiển thị thông báo rỗng khi danh sách trống', () => {
    render(<QuestionTable data={[]} />);
    expect(screen.getByText('Không có dữ liệu câu hỏi.')).toBeInTheDocument();
  });
});
