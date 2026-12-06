import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../App';

describe('AddQuestionDialog & Tích hợp thêm mới (Bước 4)', () => {
  it('mở Popup Dialog khi nhấn "Thêm mới" và auto-focus vào ô Nội dung', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Thêm mới' }));

    const dialog = screen.getByRole('dialog', { name: 'Thêm mới câu hỏi' });
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(
      within(dialog).getByLabelText(/Nội dung câu hỏi/i),
    ).toHaveFocus();
  });

  it('hiển thị lỗi validation rõ ràng và không lưu khi dữ liệu thiếu hoặc không hợp lệ', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Thêm mới' }));
    const dialog = screen.getByRole('dialog');

    await user.click(within(dialog).getByRole('button', { name: 'Lưu' }));

    expect(
      within(dialog).getByText('Vui lòng nhập nội dung câu hỏi.'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText('Vui lòng chọn môn học.'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText('Vui lòng chọn trạng thái.'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByLabelText(/Nội dung câu hỏi/i),
    ).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Tổng số: 28 câu hỏi/)).toBeInTheDocument();
  });

  it('đóng dialog khi nhấn Hủy hoặc Esc, không thêm dữ liệu và reset sạch form khi mở lại', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Thêm mới' }));
    const dialog = screen.getByRole('dialog');

    await user.type(
      within(dialog).getByLabelText(/Nội dung câu hỏi/i),
      'Nội dung đang nhập dở',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Lưu' }));
    expect(
      within(dialog).getByText('Vui lòng chọn môn học.'),
    ).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Hủy' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText(/Tổng số: 28 câu hỏi/)).toBeInTheDocument();

    // Mở lại lần 2 -> form và lỗi đã được reset sạch
    await user.click(screen.getByRole('button', { name: 'Thêm mới' }));
    const reopenedDialog = screen.getByRole('dialog');
    expect(
      within(reopenedDialog).getByLabelText(/Nội dung câu hỏi/i),
    ).toHaveValue('');
    expect(
      within(reopenedDialog).queryByRole('alert'),
    ).not.toBeInTheDocument();

    // Nhấn Esc -> đóng dialog
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('lưu câu hỏi hợp lệ -> đóng dialog, sinh Q029, hiển thị trong bảng và tìm kiếm/lọc được', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Thêm mới' }));
    const dialog = screen.getByRole('dialog');

    await user.type(
      within(dialog).getByLabelText(/Nội dung câu hỏi/i),
      'Phân tích giá trị nhân đạo trong tác phẩm Vợ nhặt của Kim Lân.',
    );
    await user.selectOptions(
      within(dialog).getByLabelText(/Môn học/i),
      'Ngữ văn',
    );
    await user.selectOptions(
      within(dialog).getByLabelText(/Trạng thái/i),
      'active',
    );

    await user.click(within(dialog).getByRole('button', { name: 'Lưu' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText(/Tổng số: 29 câu hỏi/)).toBeInTheDocument();
    expect(screen.getByText('Q029')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Phân tích giá trị nhân đạo trong tác phẩm Vợ nhặt của Kim Lân.',
      ),
    ).toBeInTheDocument();

    // Có thể lọc theo môn Ngữ văn và tìm kiếm theo từ khóa
    await user.selectOptions(screen.getByLabelText('Môn học'), 'Ngữ văn');
    await user.type(screen.getByLabelText('Tìm kiếm'), 'vợ nhặt');
    expect(screen.getAllByRole('row')).toHaveLength(2); // 1 header + 1 Q029
    expect(screen.getByText('Q029')).toBeInTheDocument();
  });
});
