# Quản lý Ngân hàng Câu hỏi — Enterprise Data Management Grid (1.000.000 – 10.000.000 bản ghi)

> **Live Demo (Vercel):** [https://project-02-six-beta.vercel.app/](https://project-02-six-beta.vercel.app/)
>
> Trải nghiệm trực tiếp hệ thống Quản lý Ngân hàng Câu hỏi quy mô 1 triệu – 10 triệu bản ghi với giao diện **MUI React (Light / Dark Mode)**, không cần cài đặt môi trường.

Ứng dụng **Frontend Question Bank Management Module** được xây dựng theo định hướng kỹ thuật từ `PRE_ONBOARDING_STUDY_GUIDE.md`, kết hợp **MUI React v6**, **TanStack Table / Virtual**, **CKEditor 5**, **MathLive / KaTeX** và kiến trúc **Off-Main-Thread (Web Worker + Bit-Packed Columnar TypedArrays + Bitset + Scaled Virtual Scroll)** giúp thao tác mượt mà tới **10.000.000 bản ghi** ngay trên trình duyệt.

---

## 1. Hướng dẫn cho người dùng lần đầu trải nghiệm

Khi lần đầu truy cập vào đường dẫn triển khai **[https://project-02-six-beta.vercel.app/](https://project-02-six-beta.vercel.app/)**, bạn có thể thao tác theo trình tự dưới đây để kiểm tra đầy đủ tính năng và hiệu năng:

### Bước 1: Chờ khởi tạo dữ liệu mặc định & theo dõi Performance HUD
* Ngay khi mở trang, Web Worker sẽ tự động khởi tạo mặc định **1.000.000 (`1M`) bản ghi** mẫu (thanh tiến trình hiển thị ngay trên **Performance HUD**).
* Sau khi quá trình dựng chỉ mục Bitset hoàn tất, HUD hiển thị các thông số thực tế: **Tổng kho**, **Khớp bộ lọc**, **Truy vấn Worker (`ms`)**, **Dựng Bitset (`ms`)** và **RAM Engine (`MB`)**.
* Bạn có thể bấm các nút quy mô **`1K` / `100K` / `1M` / `10M`** ở góc phải HUD để kiểm chứng khả năng mở rộng lên tới **10.000.000 câu hỏi**. *(Nếu trước đó bạn đã thêm/sửa/xóa câu hỏi trong phiên, hệ thống sẽ hiện cảnh báo xác nhận trước khi nạp lại dữ liệu mới.)*

### Bước 2: Chuyển chế độ Sáng / Tối & tùy biến bảng hiển thị
* **Giao diện Sáng / Tối:** Dùng cụm nút **`Sáng` / `Tối` / `Hệ thống`** ở góc trên bên phải để chuyển đổi theme MUI mượt mà.
* **Thanh công cụ bảng:**
  * Chuyển qua lại giữa **`Cuộn ảo 10M dòng`** (cuộn 60 FPS không phân trang) và **`Phân trang`** (`10 / 25 / 50 / 100` dòng/trang).
  * Chọn mật độ dòng **`Gọn`** hoặc **`Thoáng`**, bật/tắt **`Cột hiển thị`**.
  * Cài đặt **`Thời gian tự tắt toast`** (`3 giây`, `5 giây`, `8 giây`, `12 giây` hoặc `Không tự tắt`). Mọi tùy chọn giao diện được tự động lưu vào **IndexedDB** của trình duyệt cho các lần truy cập sau.

### Bước 3: Tìm kiếm siêu nhanh & Lọc đa thuộc tính
* Nhấn phím tắt **`Ctrl + K`** (hoặc gõ trực tiếp vào ô **Tìm kiếm nhanh**) để tìm theo nội dung, chuyên đề, tác giả hoặc mã câu hỏi (hỗ trợ bỏ dấu tiếng Việt, ví dụ: `Q0000500`, `cap so cong`).
* Kết hợp 6 bộ lọc thuộc tính (**Môn học, Khối lớp, Thang Bloom, Độ khó, Loại câu hỏi, Trạng thái**) kèm số đếm theo từng nhóm (**Facet Counts**) và nút **`Chỉ câu có hình ảnh`**.
* Bấm vào từng **Filter Chip** hoặc **`Xóa tất cả bộ lọc`** để quay về toàn bộ danh sách.

### Bước 4: Tạo mới câu hỏi với CKEditor 5, MathLive & Hình ảnh minh họa
* Bấm **`+ Thêm mới`** (góc phải thanh công cụ) để mở hộp thoại soạn thảo (hỗ trợ tự lưu nháp vào IndexedDB nếu lỡ đóng giữa chừng).
* Soạn **Nội dung câu hỏi** và **Lời giải** với **CKEditor 5**, bấm nút mở trình soạn công thức trực quan **MathLive** hoặc chèn nhanh ký hiệu Toán/Lý/Hóa cho cả **Nội dung** lẫn từng **Phương án A/B/C/D** (xem trước trực tiếp bằng **KaTeX + mhchem**).
* Đính kèm hình ảnh minh họa bằng cách **chọn file, kéo-thả hoặc dán `Ctrl+V`**: ảnh được nén tối ưu sang **WebP**, tạo thumbnail hiển thị ngay trước nội dung câu hỏi trên bảng và hỗ trợ bấm phóng to **Lightbox**.

### Bước 5: Xem chi tiết, Chỉnh sửa, Nhân bản phiên bản & Thao tác hàng loạt
* **Click vào bất kỳ dòng nào** trên bảng để mở **Slide-over Detail Drawer**: xem đầy đủ thông số tâm trắc học, ảnh phóng to, **Chỉnh sửa**, **Nhân bản phiên bản (`v2`)**, hoặc **Xóa câu hỏi**.
* **Thao tác hàng loạt:** Tích chọn nhiều dòng (hoặc bấm **`Chọn tất cả ... kết quả đang lọc`**) để **Đổi trạng thái hàng loạt**, **Đổi độ khó hàng loạt**, hoặc **Xóa hàng loạt**.
* Mọi thao tác CRUD/Bulk đều hiển thị **Toast thông báo có bộ đếm thời gian** ở góc trên bên phải màn hình (tạm dừng đếm khi rê chuột vào) kèm nút **`Hoàn tác`** khi xóa hoặc **`Bỏ bộ lọc để xem`** nếu bản ghi mới bị ẩn bởi bộ lọc hiện tại.

---

## 2. Công nghệ sử dụng

* **React 18 + TypeScript (`strict: true`) + Vite:** Tận dụng `useTransition`, `useMemo`, `useCallback` và custom hook `useQuestionEngine`.
* **MUI React v6 (`@mui/material` + `@emotion/react` + `@emotion/styled`):** Hệ thống theme hiện đại hỗ trợ **Light / Dark / System Mode**, kết hợp CSS variables cho lưới ảo để không phát sinh chi phí runtime Emotion trên từng ô dữ liệu.
* **TanStack Table v8 (`@tanstack/react-table`):** Quản lý cấu trúc cột, hiển thị/ẩn cột, sắp xếp, chọn dòng và Custom Cell Rendering theo controlled state.
* **TanStack Virtual (`@tanstack/react-virtual`) + Scaled Virtual Scroll:** Viewport virtualization cho chế độ **Cuộn ảo 10M dòng**; tự động chuyển sang **Scaled Virtual Windowing** khi chiều cao logic vượt giới hạn `~33.5M px` của trình duyệt Chrome (nén tọa độ thanh cuộn về `8M px` và bắt sự kiện `wheel` 1:1 pixel mượt 60 FPS), hỗ trợ chuyển linh hoạt sang chế độ **Phân trang**.
* **Web Worker + Ultra-Lean Packed Columnar + Windowed Bitset Engine (`Uint32Array`, `Int32Array`):**
  * Nén thuộc tính vào `packedMeta: Uint32Array` (4 bytes/dòng) và 4 chỉ số thống kê vào `packedStats: Uint32Array` (4 bytes/dòng) — tổng bộ nhớ **< 185 MB cho 10 triệu bản ghi**.
  * Main Thread **không giữ `Int32Array(10M)`**; Worker dùng chỉ mục block (`resultBlockCounts`) và `GET_WINDOW` để chỉ hydrate đúng khung hình đang hiển thị trong `< 0.05 ms`.
* **CKEditor 5 + MathLive + KaTeX (`mhchem`) + DOMPurify:** Soạn thảo giàu định dạng, công thức LaTeX/MathML/Hóa học an toàn XSS, tách chunk bằng `React.lazy()` và `manualChunks`.
* **Quản lý hình ảnh tối ưu RAM & chống file rác (`src/services/mediaStorage.ts`):** Giữ ảnh nháp dạng `Blob`/`ObjectURL`, chỉ nén WebP + lưu IndexedDB khi bấm Lưu, lọc 1-bit `hasImage`, và dùng LRU `ObjectURL` cache tự `revokeObjectURL`.
* **Vitest + React Testing Library + `@testing-library/user-event`:** Kiểm thử unit, integration và benchmark hiệu năng 1M & 10M bản ghi.

---

## 3. Thuộc tính & Chức năng nghiệp vụ

### Bộ thuộc tính câu hỏi chuẩn Item Bank
1. **Định danh & Phiên bản:** `ID` (`Q0000001`), `Mã câu hỏi` (`TOAN-12-0000001`), `Phiên bản` (`v1`, `v2`...).
2. **Nội dung & Tương tác:** `Loại câu hỏi` (1 đáp án, Nhiều đáp án, Đúng/Sai, Điền khuyết, Tự luận), `Nội dung` (hỗ trợ LaTeX `$...$`), `Phương án A/B/C/D`, `Lời giải chi tiết`, hình ảnh minh họa câu hỏi & phương án.
3. **Phân loại sư phạm:** `Môn học`, `Khối lớp`, `Chuyên đề/Chương`, `Thang nhận thức Bloom` (*Nhận biết, Thông hiểu, Vận dụng, Vận dụng cao*), `Độ khó` (*Dễ, Trung bình, Khó, Rất khó*), `Tags`.
4. **Chỉ số tâm trắc học & Vận hành:** `Số lượt sử dụng`, `Tỷ lệ làm đúng (p-value)`, `Độ phân biệt`, `Thời gian làm bài dự kiến`.
5. **Vòng đời kiểm duyệt & Audit:** `Trạng thái` (*Đang sử dụng, Chờ duyệt, Bản nháp, Thử nghiệm, Lưu trữ*), `Người biên soạn`, `Người duyệt`, `Ngày tạo`, `Cập nhật gần nhất`.

---

## 4. Cấu trúc thư mục

```text
src/
├── components/
│   ├── editor/
│   │   ├── ImageAttachmentField.tsx # Tải lên, kéo-thả, dán Ctrl+V, nén WebP
│   │   ├── MathEquationModal.tsx    # Trình soạn công thức trực quan MathLive (MUI Dialog)
│   │   ├── RichTextField.tsx        # CKEditor 5 + preview KaTeX/mhchem
│   │   └── SymbolQuickPalette.tsx   # Bảng chèn nhanh ký hiệu Toán/Lý/Hóa
│   ├── Badges.tsx                   # Status, Bloom, Difficulty, Type badges
│   ├── BulkActionBar.tsx            # Thanh thao tác hàng loạt & cảnh báo tác động lớn
│   ├── EnterpriseQuestionGrid.tsx   # TanStack Table + Scaled Virtual Scroll
│   ├── FilterPanel.tsx              # Tìm kiếm Ctrl+K, 6 bộ lọc, lọc ảnh & Filter Chips
│   ├── GridToolbar.tsx              # Virtual/Phân trang, mật độ, cột, timer Toast, Thêm mới
│   ├── InlineAlert.tsx              # Thông báo & cảnh báo ngữ cảnh inline (MUI Alert)
│   ├── MathContent.tsx              # Render KaTeX + sanitize DOMPurify
│   ├── MediaPreview.tsx             # Thumbnail bảng, ảnh chi tiết & Lightbox (MUI Dialog)
│   ├── Pagination.tsx               # Phân trang 10/25/50/100 dòng
│   ├── PerformanceHud.tsx           # HUD đo ms Worker, RAM & đổi quy mô 1K/100K/1M/10M
│   ├── QuestionDetailDrawer.tsx     # MUI Drawer xem chi tiết, sửa, nhân bản v2, xóa
│   ├── QuestionFormDialog.tsx       # MUI Dialog thêm mới + lưu nháp IndexedDB
│   ├── QuestionFormFields.tsx       # Form dùng chung cho Thêm & Sửa
│   └── ToastContainer.tsx           # Toast góc trên phải có bộ đếm & tạm dừng khi hover
├── constants/question.ts            # Danh mục môn, khối, Bloom, độ khó, trạng thái
├── data/questionTemplates.ts        # Kho mẫu câu hỏi đa môn có công thức LaTeX
├── engine/
│   ├── QuestionEngine.ts            # Columnar TypedArrays + Bitsets + CRUD/Bulk engine
│   ├── questionEngine.worker.ts     # Web Worker xử lý Off-Main-Thread
│   └── workerProtocol.ts            # Typed messages & Transferable ArrayBuffer
├── hooks/useQuestionEngine.ts       # Hook điều phối Worker / fallback & hàng đợi Toast
├── services/mediaStorage.ts         # Nén WebP, sanitize SVG XSS, IndexedDB Blob & LRU cache
├── theme/appTheme.ts                # Cấu hình MUI Theme Light / Dark / System
├── tests/
│   ├── setup.ts
│   ├── mediaStorage.test.ts         # Kiểm thử chuẩn hóa/làm sạch ảnh SVG & WebP
│   ├── ToastContainer.test.tsx      # Kiểm thử timer tự đóng & tạm dừng hover của Toast
│   ├── validation.test.ts           # Kiểm thử quy tắc hợp lệ form
│   ├── QuestionEngine.1M.test.ts    # Benchmark & kiểm thử quy mô 1M và 10M bản ghi
│   └── App.enterprise.test.tsx      # Integration tests UI (CRUD, Bulk, Filter, Theme Sáng/Tối)
├── types/question.ts
└── utils/
    ├── draftStorage.ts              # IndexedDB async helper
    ├── format.ts                    # Định dạng ngày/số, chuẩn hóa tiếng Việt
    ├── mathRenderer.ts              # KaTeX + DOMPurify helper
    ├── questionForm.ts              # Chuẩn hóa payload form & dọn preview ảnh dùng chung
    └── validation.ts                # Quy tắc kiểm tra hợp lệ form
```

---

## 5. Hướng dẫn cài đặt và chạy dưới local

```bash
# 1. Cài đặt dependencies
npm install

# 2. Chạy ứng dụng ở chế độ phát triển
npm run dev

# 3. Kiểm tra TypeScript (strict mode) & ESLint
npx tsc --noEmit
npm run lint

# 4. Chạy bộ kiểm thử tự động (gồm benchmark 1M & 10M bản ghi)
npm test

# 5. Build bản production
npm run build
```
