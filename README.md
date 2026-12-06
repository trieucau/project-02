# Quản lý Ngân hàng Câu hỏi — Enterprise Data Management Grid (1.000.000 – 10.000.000 bản ghi)

Ứng dụng **Frontend Question Bank Management Module** được xây dựng theo định hướng kỹ thuật từ `PRE_ONBOARDING_STUDY_GUIDE.md`, kết hợp các công nghệ bảng & khảo thí chuẩn doanh nghiệp với kiến trúc **Off-Main-Thread (Web Worker + Bit-Packed Columnar TypedArrays + Bitset + Scaled Virtual Scroll)** giúp thao tác mượt mà tới **10.000.000 bản ghi** trong trình duyệt mà không bị đơ hay lag giao diện.

---

## 1. Công nghệ sử dụng

* **React 18 + TypeScript (`strict: true`) + Vite:** Tận dụng `useTransition`, `useMemo`, `useCallback` và custom hook `useQuestionEngine`.
* **TanStack Table v8 (`@tanstack/react-table`):** Quản lý cấu trúc cột, hiển thị/ẩn cột, sắp xếp, chọn dòng và Custom Cell Rendering theo tư duy controlled state tương đồng Kendo React Grid.
* **TanStack Virtual (`@tanstack/react-virtual`) + Scaled Virtual Scroll:** Viewport virtualization cho chế độ **Cuộn ảo 10M dòng**; tự động chuyển sang **Scaled Virtual Windowing** khi chiều cao logic vượt giới hạn `~33.5M px` của trình duyệt Chrome (nén tọa độ thanh cuộn về `8M px` và bắt sự kiện `wheel` 1:1 pixel mượt 60 FPS), hỗ trợ chuyển đổi linh hoạt sang chế độ **Phân trang** (`10 / 25 / 50 / 100` dòng/trang).
* **Web Worker + Ultra-Lean Packed Columnar + Windowed Bitset Engine (`Uint32Array`, `Int32Array`):**
  * Nén 11 thuộc tính vào `packedMeta: Uint32Array` (4 bytes/dòng) và 4 chỉ số thống kê vào `packedStats: Uint32Array` (4 bytes/dòng) — tổng bộ nhớ **< 185 MB cho 10 triệu bản ghi**.
  * Main Thread **không giữ `Int32Array(10M)` (40 MB)**; Worker dùng chỉ mục block (`resultBlockCounts`) và `GET_WINDOW` để chỉ hydrate đúng ~35 dòng đang hiển thị trong `< 0.05 ms`.
* **CKEditor 5 + MathLive + KaTeX (`mhchem`) + DOMPurify:**
  * Soạn thảo giàu định dạng (**CKEditor 5** GPL) cho Nội dung & Lời giải, kết hợp trình soạn công thức trực quan WYSIWYG (**MathLive** xuất LaTeX & MathML) và bảng ký hiệu nhanh cho **cả Nội dung lẫn từng Phương án A/B/C/D**.
  * Tích hợp `katex/contrib/mhchem` (Toán/Lý/Hóa) và `DOMPurify` (chống XSS); tách chunk bằng `React.lazy()` và `manualChunks` để không tốn RAM khi chỉ xem bảng.
* **Quản lý hình ảnh tối ưu RAM & chống file rác (`src/services/mediaStorage.ts`):**
  * Giữ ảnh tạm dạng `Blob`/`ObjectURL` khi đang soạn (hỗ trợ chọn file, kéo-thả, dán `Ctrl+V` hoặc URL); **chỉ nén WebP (max `1280px`) + tạo thumbnail (`96px`) và lưu vào IndexedDB khi bấm Lưu** (hủy form không tạo file rác).
  * Lưu 1 bit cờ `hasImage` trong `packedMeta` giúp lọc `"Chỉ câu có hình ảnh"` trên 10 triệu dòng tức thì; trên bảng chỉ hiện badge/thumbnail `28px` giữ chiều cao dòng cố định, dùng LRU `ObjectURL` cache tự `revokeObjectURL`, và xem phóng to Lightbox trong Drawer.
* **Vitest + React Testing Library + `@testing-library/user-event`:** Kiểm thử tự động unit, integration và benchmark hiệu năng 1.000.000 bản ghi.

---

## 2. Thuộc tính & Chức năng nghiệp vụ

### Bộ thuộc tính câu hỏi chuẩn Item Bank
1. **Định danh & Phiên bản:** `ID` (`Q0000001`), `Mã câu hỏi` (`TOAN-12-0000001`), `Phiên bản` (`v1`, `v2`...).
2. **Nội dung & Tương tác:** `Loại câu hỏi` (1 đáp án, Nhiều đáp án, Đúng/Sai, Điền khuyết, Tự luận), `Nội dung` (hỗ trợ LaTeX `$...$`), `Phương án A/B/C/D`, `Lời giải chi tiết`.
3. **Phân loại sư phạm:** `Môn học`, `Khối lớp`, `Chuyên đề/Chương`, `Thang nhận thức Bloom` (*Nhận biết, Thông hiểu, Vận dụng, Vận dụng cao*), `Độ khó` (*Dễ, Trung bình, Khó, Rất khó*), `Tags`.
4. **Chỉ số tâm trắc học & Vận hành:** `Số lượt sử dụng`, `Tỷ lệ làm đúng (p-value)`, `Độ phân biệt`, `Thời gian làm bài dự kiến`.
5. **Vòng đời kiểm duyệt & Audit:** `Trạng thái` (*Đang sử dụng, Chờ duyệt, Bản nháp, Thử nghiệm, Lưu trữ*), `Người biên soạn`, `Người duyệt`, `Ngày tạo`, `Cập nhật gần nhất`.

### Chức năng chính
* **Chuyển quy mô dữ liệu tức thì:** `1K` / `100K` / `1M` / `10M` bản ghi kèm **Live Performance HUD** đo thời gian dựng Bitset, thời gian truy vấn Worker (`ms`) và RAM Engine.
* **Tìm kiếm & Lọc đa thuộc tính:** Tìm kiếm bỏ dấu tiếng Việt (hỗ trợ phím tắt `Ctrl+K`), lọc đồng thời theo 6 nhóm thuộc tính kèm **Facet Counts** và **Active Filter Chips**.
* **Sắp xếp & Tùy biến bảng:** Sắp xếp theo `ID`, `Bloom`, `Độ khó`, `Tỷ lệ đúng`, `Lượt dùng`, `Ngày tạo`; ẩn/hiện cột; chuyển mật độ `Gọn` / `Thoáng`.
* **CRUD đầy đủ + Kiểm soát phiên bản:**
  * **Thêm mới** qua Popup Dialog chuẩn a11y (`Esc`, auto-focus, validation chi tiết, xem trước KaTeX, tự lưu nháp IndexedDB).
  * **Xem & Chỉnh sửa** qua Slide-over Detail Drawer, kèm **Nhân bản phiên bản mới (`v2`)** và cảnh báo khi sửa câu hỏi đang sử dụng trong đề thi.
  * **Xóa & Hoàn tác (Undo Toast).**
* **Thao tác hàng loạt (Bulk Operations):** Chọn từng dòng, chọn dòng hiển thị hoặc **Chọn tất cả kết quả đang lọc**; Đổi trạng thái hàng loạt, Đổi độ khó hàng loạt, Xóa hàng loạt kèm Hoàn tác.

---

## 3. Cấu trúc thư mục

```text
src/
├── components/
│   ├── editor/
│   │   ├── MathEquationModal.tsx   # Trình soạn công thức trực quan MathLive
│   │   ├── RichTextField.tsx       # CKEditor 5 + preview KaTeX/mhchem
│   │   └── SymbolQuickPalette.tsx  # Bảng chèn nhanh ký hiệu Toán/Lý/Hóa
│   ├── Badges.tsx                  # Status, Bloom, Difficulty, Type badges
│   ├── BulkActionBar.tsx           # Thanh thao tác hàng loạt
│   ├── EnterpriseQuestionGrid.tsx  # TanStack Table + TanStack Virtual
│   ├── FilterPanel.tsx             # Tìm kiếm Ctrl+K, 6 bộ lọc & Filter Chips
│   ├── GridToolbar.tsx             # Chuyển Virtual/Phân trang, mật độ, cột, Thêm mới
│   ├── MathContent.tsx             # Render KaTeX + sanitize DOMPurify
│   ├── Pagination.tsx              # Phân trang 10/25/50/100 dòng
│   ├── PerformanceHud.tsx          # HUD đo ms Worker, RAM & nút đổi quy mô 1K/100K/1M
│   ├── QuestionDetailDrawer.tsx    # Drawer xem chi tiết, sửa, nhân bản v2, xóa
│   ├── QuestionFormDialog.tsx      # Popup thêm mới + lưu nháp IndexedDB
│   ├── QuestionFormFields.tsx      # Form dùng chung cho Thêm & Sửa
│   └── ToastBanner.tsx             # Thông báo + nút Hoàn tác
├── constants/question.ts           # Danh mục môn, khối, Bloom, độ khó, trạng thái
├── data/questionTemplates.ts       # Kho mẫu câu hỏi đa môn có công thức LaTeX
├── engine/
│   ├── QuestionEngine.ts           # Columnar TypedArrays + Bitsets + CRUD/Bulk engine
│   ├── questionEngine.worker.ts    # Web Worker xử lý Off-Main-Thread
│   └── workerProtocol.ts           # Typed messages & Transferable ArrayBuffer
├── hooks/useQuestionEngine.ts      # Hook điều phối Worker / fallback & state UI
├── tests/
│   ├── setup.ts
│   ├── validation.test.ts
│   ├── QuestionEngine.1M.test.ts   # Benchmark & kiểm thử 1.000.000 bản ghi
│   └── App.enterprise.test.tsx     # Integration tests UI
├── types/question.ts
└── utils/
    ├── draftStorage.ts             # IndexedDB async helper
    ├── format.ts                   # Định dạng ngày/số, chuẩn hóa tiếng Việt
    ├── mathRenderer.ts             # KaTeX + DOMPurify helper
    └── validation.ts               # Quy tắc kiểm tra hợp lệ form
```

---

## 4. Hướng dẫn cài đặt và chạy

```bash
# 1. Cài đặt dependencies
npm install

# 2. Chạy ứng dụng ở chế độ phát triển
npm run dev

# 3. Kiểm tra TypeScript (strict mode) & ESLint
npx tsc --noEmit
npm run lint

# 4. Chạy bộ kiểm thử tự động (gồm benchmark 1.000.000 bản ghi)
npm test

# 5. Build bản production
npm run build
```
