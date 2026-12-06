import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../App';

describe('Enterprise Question Bank UI Integration', () => {
  it('hiển thị HUD thông số, chuyển chế độ Phân trang, lọc đa thuộc tính & xóa Filter Chips', async () => {
    const user = userEvent.setup();
    render(<App initialDatasetSize={1000} />);

    // Đợi Engine build xong 1.000 bản ghi
    await waitFor(() => {
      expect(screen.getAllByText('1.000').length).toBeGreaterThanOrEqual(2);
    });

    // Chuyển sang chế độ Phân trang và chỉnh về 10 dòng/trang
    await user.click(screen.getByRole('button', { name: /Phân trang/i }));
    await user.selectOptions(screen.getByLabelText('Số dòng mỗi trang'), '10');
    await waitFor(() => {
      expect(screen.getAllByRole('row')).toHaveLength(11); // 1 header + 10 rows
    });

    // Lọc kết hợp Môn học + Mức Bloom + Từ khóa -> hiển thị Active Filter Chips
    await user.selectOptions(screen.getByLabelText('Môn học'), 'Toán học');
    await user.selectOptions(screen.getByLabelText('Thang Bloom'), 'Vận dụng');
    await user.type(screen.getByLabelText(/Tìm kiếm nhanh/i), 'cap so cong');

    expect(
      screen.getByRole('button', { name: /Môn: Toán học/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Bloom: Vận dụng/i }),
    ).toBeInTheDocument();

    // Bấm xóa tất cả bộ lọc -> khôi phục đủ 1.000 bản ghi khớp
    await user.click(
      screen.getByRole('button', { name: 'Xóa tất cả bộ lọc' }),
    );
    await waitFor(() => {
      expect(screen.getAllByText('1.000').length).toBeGreaterThanOrEqual(2);
    });
  });

  it('thêm mới câu hỏi qua Popup Dialog (validate + lưu), xem Drawer, sửa, nhân bản v2, xóa & hoàn tác', async () => {
    const user = userEvent.setup();
    render(<App initialDatasetSize={1000} />);

    await waitFor(() => {
      expect(screen.getAllByText('1.000').length).toBeGreaterThanOrEqual(2);
    });
    await user.click(screen.getByRole('button', { name: /Phân trang/i }));

    // 1. Mở Dialog thêm mới & kiểm tra validation khi bỏ trống
    await user.click(screen.getByRole('button', { name: /Thêm mới/i }));
    const dialog = await screen.findByRole(
      'dialog',
      { name: /Thêm mới câu hỏi/i },
      { timeout: 4000 },
    );
    await user.click(within(dialog).getByRole('button', { name: 'Lưu' }));
    expect(
      within(dialog).getByText('Vui lòng nhập nội dung câu hỏi.'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(/trường thông tin chưa hợp lệ/i),
    ).toBeInTheDocument();

    // 2. Nhập đầy đủ thông tin hợp lệ + chèn ký hiệu vào Phương án A qua nút Công thức MathLive
    await user.type(
      within(dialog).getByLabelText(/Nội dung câu hỏi/i),
      'Tìm giá trị nhỏ nhất của biểu thức $P = x + \\frac{4}{x}$ với $x > 0$.',
    );
    await user.selectOptions(
      within(dialog).getByLabelText(/Môn học/i),
      'Toán học',
    );
    await user.selectOptions(
      within(dialog).getByLabelText(/Khối lớp/i),
      'Lớp 12',
    );
    await user.selectOptions(
      within(dialog).getByLabelText(/Loại câu hỏi/i),
      'single_choice',
    );

    // Chèn công thức cho Phương án A qua MathEquationModal và chọn Phương án A đúng
    await user.click(
      within(dialog).getByRole('button', {
        name: /Chèn công thức vào phương án A/i,
      }),
    );
    const mathModal = screen.getByRole('dialog', {
      name: /Trình soạn công thức trực quan/i,
    });
    await user.click(within(mathModal).getByRole('button', { name: 'Phân số' }));
    await user.click(
      within(mathModal).getByRole('button', { name: 'Chèn công thức' }),
    );
    await user.type(
      within(dialog).getByLabelText(/Nội dung phương án B/i),
      '$P = 8$',
    );
    await user.click(
      within(dialog).getByRole('radio', { name: /Đáp án A là đúng/i }),
    );

    await user.type(
      within(dialog).getByLabelText(/Chuyên đề/i),
      'Bất đẳng thức Cô-si',
    );
    await user.selectOptions(
      within(dialog).getByLabelText(/Mức Bloom/i),
      'Vận dụng',
    );
    await user.selectOptions(
      within(dialog).getByLabelText(/Độ khó/i),
      'Khó',
    );
    await user.selectOptions(
      within(dialog).getByLabelText(/Trạng thái/i),
      'active',
    );

    // Đính kèm 1 hình ảnh minh họa vào câu hỏi trước khi Lưu
    const imgFile = new File([new Uint8Array([137, 80, 78, 71])], 'do-thi.png', {
      type: 'image/png',
    });
    const fileInput = within(dialog).getByLabelText(
      /Tải lên hình ảnh câu hỏi/i,
    );
    await user.upload(fileInput, imgFile);
    await waitFor(() => {
      expect(within(dialog).getByText('do-thi.png')).toBeInTheDocument();
    });

    await user.click(within(dialog).getByRole('button', { name: 'Lưu' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getAllByText('1.001').length).toBeGreaterThanOrEqual(2);
      expect(screen.getByText('Q00001001')).toBeInTheDocument();
      expect(screen.getByText('1 ảnh')).toBeInTheDocument();
    });

    // Lọc "Chỉ câu có hình ảnh" -> ra đúng Q00001001 rồi tắt lọc
    await user.click(
      screen.getByRole('button', {
        name: /Chỉ câu có hình ảnh/i,
        pressed: false,
      }),
    );
    await waitFor(() => {
      expect(screen.getAllByRole('row')).toHaveLength(2);
    });
    await user.click(
      screen.getByRole('button', {
        name: /Chỉ câu có hình ảnh/i,
        pressed: true,
      }),
    );
    await waitFor(() => {
      expect(screen.getAllByRole('row')).toHaveLength(26);
    });

    // 3. Mở Drawer chi tiết của câu hỏi mới -> Chỉnh sửa -> Nhân bản v2 -> Xóa & Hoàn tác
    await user.click(
      screen.getByRole('button', { name: /Xem chi tiết TOAN-12-00001001/i }),
    );
    const drawer = await screen.findByRole(
      'dialog',
      { name: /Chi tiết câu hỏi Q00001001/i },
      { timeout: 4000 },
    );
    expect(within(drawer).getByText('Bất đẳng thức Cô-si')).toBeInTheDocument();

    await user.click(within(drawer).getByRole('button', { name: /Nhân bản/i }));
    await waitFor(() => {
      expect(screen.getAllByText('1.002').length).toBeGreaterThanOrEqual(2);
      expect(screen.getByText('Q00001002')).toBeInTheDocument();
    });

    // Mở chi tiết Q00001002 và xóa -> Undo
    await user.click(
      screen.getByRole('button', { name: /Xem chi tiết TOAN-12-00001002/i }),
    );
    const drawer2 = screen.getByRole('dialog');
    await user.click(within(drawer2).getByRole('button', { name: /Xóa câu hỏi/i }));
    await user.click(within(drawer2).getByRole('button', { name: /Xác nhận xóa/i }));

    await waitFor(() => {
      expect(screen.getAllByText('1.001').length).toBeGreaterThanOrEqual(2);
    });

    await user.click(screen.getByRole('button', { name: /Hoàn tác/i }));
    await waitFor(() => {
      expect(screen.getAllByText('1.002').length).toBeGreaterThanOrEqual(2);
    });
  }, 15000);

  it('hỗ trợ chọn hàng loạt toàn bộ kết quả lọc, đổi trạng thái & xóa hàng loạt kèm Hoàn tác', async () => {
    const user = userEvent.setup();
    render(<App initialDatasetSize={1000} />);

    await waitFor(() => {
      expect(screen.getAllByText('1.000').length).toBeGreaterThanOrEqual(2);
    });

    await user.click(screen.getByRole('button', { name: /Phân trang/i }));
    await user.selectOptions(screen.getByLabelText('Môn học'), 'Ngữ văn');

    await waitFor(() => {
      expect(
        screen.getByLabelText('Chọn tất cả dòng đang hiển thị'),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByLabelText('Chọn tất cả dòng đang hiển thị'));
    await waitFor(() => {
      expect(
        screen.getByRole('region', { name: 'Thao tác hàng loạt' }),
      ).toBeInTheDocument();
    });

    // Cảnh báo inline trong BulkActionBar khi có câu hỏi đang sử dụng trong đề thi
    const bulkRegion = screen.getByRole('region', {
      name: 'Thao tác hàng loạt',
    });
    expect(
      within(bulkRegion).getByText(/đã từng xuất hiện trong đề thi/i),
    ).toBeInTheDocument();

    // Chọn tất cả kết quả đang lọc môn Ngữ văn
    await user.click(
      screen.getByRole('button', { name: /Chọn tất cả .* kết quả đang lọc/i }),
    );

    // Đổi trạng thái hàng loạt sang Chờ duyệt
    await user.selectOptions(
      screen.getByLabelText('Đổi trạng thái hàng loạt'),
      'in_review',
    );
    await waitFor(() => {
      expect(
        screen.getByText(/Đã cập nhật trạng thái cho/i),
      ).toBeInTheDocument();
    });

    // Xóa hàng loạt và hoàn tác
    await user.click(screen.getByRole('button', { name: /Xóa đã chọn/i }));
    await user.click(screen.getByRole('button', { name: /Xác nhận xóa/i }));
    await waitFor(() => {
      expect(screen.getByText(/Đã xóa hàng loạt/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Hoàn tác/i }));
    const hud = screen.getByRole('region', {
      name: 'Thông số hiệu năng hệ thống',
    });
    await waitFor(() => {
      expect(within(hud).getByText('1.000')).toBeInTheDocument();
      expect(within(hud).getByText('166')).toBeInTheDocument();
    });
  }, 15000);

  it('hiển thị cảnh báo inline khi thêm câu hỏi bị ẩn bởi bộ lọc và cho phép bỏ bộ lọc để xem', async () => {
    const user = userEvent.setup();
    render(<App initialDatasetSize={1000} />);

    await waitFor(() => {
      expect(screen.getAllByText('1.000').length).toBeGreaterThanOrEqual(2);
    });
    await user.click(screen.getByRole('button', { name: /Phân trang/i }));

    // Bật bộ lọc Môn học = Vật lý
    await user.selectOptions(screen.getByLabelText('Môn học'), 'Vật lý');
    await waitFor(() => {
      expect(screen.getByText(/Đang lọc:/i)).toBeInTheDocument();
    });

    // Thêm câu hỏi môn Toán học (không khớp bộ lọc Vật lý)
    await user.click(screen.getByRole('button', { name: /Thêm mới/i }));
    const dialog = await screen.findByRole(
      'dialog',
      { name: /Thêm mới câu hỏi/i },
      { timeout: 4000 },
    );

    await user.type(
      within(dialog).getByLabelText(/Nội dung câu hỏi/i),
      'Tính nguyên hàm của hàm số $f(x) = \\cos(x)$.',
    );
    await user.selectOptions(
      within(dialog).getByLabelText(/Môn học/i),
      'Toán học',
    );
    await user.selectOptions(
      within(dialog).getByLabelText(/Khối lớp/i),
      'Lớp 12',
    );
    await user.selectOptions(
      within(dialog).getByLabelText(/Loại câu hỏi/i),
      'essay',
    );
    await user.type(
      within(dialog).getByLabelText(/Chuyên đề/i),
      'Nguyên hàm & Tích phân',
    );
    await user.selectOptions(
      within(dialog).getByLabelText(/Mức Bloom/i),
      'Thông hiểu',
    );
    await user.selectOptions(
      within(dialog).getByLabelText(/Độ khó/i),
      'Dễ',
    );
    await user.selectOptions(
      within(dialog).getByLabelText(/Trạng thái/i),
      'active',
    );

    await user.click(within(dialog).getByRole('button', { name: 'Lưu' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(
        screen.getByText(/không hiển thị ở danh sách hiện tại vì đang bật bộ lọc/i),
      ).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole('button', { name: /Bỏ bộ lọc để xem/i }),
    );
    await waitFor(() => {
      expect(screen.queryByText(/Đang lọc:/i)).not.toBeInTheDocument();
      expect(screen.getByText('Q00001001')).toBeInTheDocument();
    });

    // Đổi thời gian tự tắt toast trên thanh công cụ -> xuất hiện toast thông báo ở góc trên
    await user.selectOptions(
      screen.getByLabelText('Thời gian tự tắt toast'),
      '3000',
    );
    await waitFor(() => {
      expect(
        screen.getByText(/Đã đặt thời gian tự tắt thông báo: 3 giây/i),
      ).toBeInTheDocument();
    });
  }, 15000);
});
