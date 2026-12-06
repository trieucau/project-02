# BỘ PROMPT TRIỂN KHAI BÀI TẬP SỐ 2 (PHIÊN BẢN NÂNG CẤP)

## Frontend -- Data Management Grid

**Tài liệu nguồn:** `PRE_ONBOARDING_STUDY_GUIDE.md` -- Phần 5: Bài tập thực hành tự luyện, Bài tập 2 (Frontend).

------------------------------------------------------------------------

## 1. Phạm vi bài tập và quy chuẩn chất lượng

### 1.1. Phạm vi chức năng bắt buộc (Bám sát đề bài gốc)

-   Sử dụng **React + TypeScript + Kendo UI**.
-   Nếu máy cá nhân không có license Kendo, sử dụng **TanStack Table** (nhưng tổ chức state và custom cell rendering theo tư duy **Kendo-ready** để dễ chuyển tiếp sang dự án Admin thực tế).
-   Hiển thị danh sách câu hỏi dạng bảng gồm đúng **5 cột**:
    -   `ID`
    -   `Nội dung`
    -   `Môn học`
    -   `Ngày tạo`
    -   `Trạng thái`
-   Có chức năng **phân trang**, mỗi trang tối đa **10 dòng**.
-   Có chức năng **tìm kiếm theo từ khóa** (theo nội dung câu hỏi).
-   Có chức năng **lọc theo Môn học**.
-   Có nút **"Thêm mới"** mở **Popup Dialog** chứa form có **validation đầy đủ**.

### 1.2. Quy chuẩn kỹ thuật & chất lượng (Áp dụng xuyên suốt, không mở rộng phạm vi chức năng)

-   **TypeScript Strict & Quality Gates:** Bật `strict: true` trong `tsconfig`; từ Giai đoạn 3 trở đi, cuối mỗi giai đoạn code phải chạy kiểm tra thực tế `tsc --noEmit`, ESLint và `npm run build` không có lỗi.
-   **Đặc tả dữ liệu chuẩn hóa:**
    -   Bộ dữ liệu mẫu ban đầu gồm **25–30 câu hỏi** để kiểm thử phân trang từ 3 trang trở lên.
    -   Danh sách `Môn học` cố định (VD: `Toán học`, `Vật lý`, `Hóa học`, `Tiếng Anh`, `Sinh học`, `Ngữ văn`) và **có ít nhất 1 môn học không có câu hỏi mẫu** để kiểm thử trạng thái rỗng.
    -   Danh sách `Trạng thái` cố định (VD: `Đang sử dụng`, `Bản nháp`, `Ngừng sử dụng`), hiển thị dạng badge màu trực quan (Custom Cell Rendering).
    -   Khi **Thêm mới**: `ID` (duy nhất, tự tăng hoặc chuẩn mã thống nhất) và `Ngày tạo` (ngày hiện tại định dạng `DD/MM/YYYY`) do hệ thống tự sinh để đồng bộ tuyệt đối với 5 cột của bảng.
-   **UX & Accessibility (a11y):**
    -   Ô tìm kiếm có nút xóa nhanh từ khóa (`×`).
    -   Popup Dialog hỗ trợ đóng bằng phím `Esc`, tự động focus vào ô nhập đầu tiên khi mở, có `role="dialog"`, `aria-modal="true"`, `aria-invalid`, và `role="alert"` cho thông báo lỗi.
-   **Kiểm thử tự động thực tế:** Sử dụng **Vitest + React Testing Library + `@testing-library/user-event`** để kiểm chứng toàn bộ hành vi người dùng bằng kết quả chạy test thật ở Giai đoạn 8 (kết hợp kiểm tra thực tế trên trình duyệt).

> **Nguyên tắc thực hiện:** Các prompt dưới đây được sắp xếp theo trình tự. Chỉ chuyển sang giai đoạn tiếp theo sau khi đã xem xét kết quả và xác nhận giai đoạn hiện tại đạt yêu cầu. **Không tự ý mở rộng phạm vi** sang các chức năng đề bài không yêu cầu như đăng nhập, phân quyền (RBAC), chỉnh sửa, xóa, rich-text editor hay gọi backend API.

------------------------------------------------------------------------

## 2. Giai đoạn 1 -- Phân tích yêu cầu bài tập

**Mục tiêu:** Hiểu chính xác yêu cầu, làm rõ đặc tả dữ liệu và tiêu chí nghiệm thu trước khi thiết kế hoặc triển khai.

### Prompt

Bạn hãy đóng vai trò là một Business Analyst (BA) có kinh nghiệm trong lĩnh vực phát triển phần mềm.

Tôi cần thực hiện bài tập số 2 (Frontend): Data Management Grid trong tài liệu `PRE_ONBOARDING_STUDY_GUIDE.md`.

Yêu cầu gốc của bài tập:

-   Sử dụng React + TypeScript + Kendo UI (hoặc TanStack Table nếu máy cá nhân không có license Kendo).
-   Hiển thị danh sách câu hỏi dạng bảng gồm: `ID`, `Nội dung`, `Môn học`, `Ngày tạo`, `Trạng thái`.
-   Có chức năng phân trang, mỗi trang 10 dòng.
-   Có chức năng tìm kiếm theo từ khóa.
-   Có chức năng lọc theo Môn học.
-   Có nút "Thêm mới" mở Popup Dialog chứa form có validation đầy đủ.

Ở giai đoạn này, **KHÔNG viết code**.

Hãy thực hiện:

1.  Phân tích từng yêu cầu trong đề bài và nêu rõ phạm vi loại trừ (không thêm đăng nhập, phân quyền, sửa, xóa).
2.  Xác định các chức năng bắt buộc (`F1`–`F5`).
3.  Xác định cấu trúc dữ liệu chi tiết cho mỗi chức năng (bao gồm quy ước cho `ID`, `Môn học`, `Ngày tạo`, `Trạng thái` và dữ liệu điều khiển phân trang/tìm kiếm/lọc/form).
4.  Xác định luồng hoạt động của người dùng (User Flows) cho từng chức năng và luồng kết hợp.
5.  Xác định các trường hợp cần kiểm tra (bao gồm edge cases & trạng thái rỗng).
6.  Xây dựng tiêu chí nghiệm thu (`AC`) đo lường được cho từng chức năng.

Đầu ra phải là một tài liệu phân tích rõ ràng, có cấu trúc và bám sát đề bài. Không tự ý thêm chức năng ngoài yêu cầu. Không viết code. Kết thúc bằng danh sách công việc cần thực hiện ở giai đoạn tiếp theo và báo cáo kết thúc giai đoạn.

### Điều kiện hoàn thành

-   Đã xác định đủ 5 trường dữ liệu của bảng và quy ước dữ liệu cho form thêm mới.
-   Đã làm rõ phân trang, tìm kiếm, lọc và thêm mới cùng các tương tác chéo giữa chúng.
-   Có tiêu chí nghiệm thu cụ thể cho từng chức năng.
-   Không có chức năng ngoài phạm vi được tự ý đưa vào.

------------------------------------------------------------------------

## 3. Giai đoạn 2 -- Lựa chọn công nghệ và thiết kế giải pháp

**Mục tiêu:** Chốt công nghệ, thiết kế kiến trúc state/pipeline thống nhất (Kendo-ready) và quy tắc validation trước khi viết code.

### Prompt

Dựa trên tài liệu phân tích yêu cầu ở giai đoạn 1, hãy đóng vai trò là một Senior Frontend Developer.

Hãy xây dựng phương án kỹ thuật cho bài tập Data Management Grid.

Yêu cầu thiết kế:

1.  **Đánh giá Kendo UI vs TanStack Table:** Phân tích ưu/nhược điểm trong điều kiện máy cá nhân (bao gồm vấn đề license/trial watermark của Kendo React và mức độ kiểm soát TypeScript của TanStack Table). Đề xuất lựa chọn tối ưu; nếu chọn TanStack Table, thiết kế state theo hướng **Kendo-ready** (`pagination`, `searchKeyword`, `subjectFilter`, custom cell rendering).
2.  **Thư viện & Công cụ chất lượng:** Xác định bộ thư viện tối thiểu (React, TypeScript `strict: true`, Vite, thư viện bảng, styling, **Vitest + React Testing Library + user-event** cho kiểm thử tự động).
3.  **Kiến trúc & Cấu trúc thư mục:** Thiết kế cấu trúc thư mục rõ ràng, dễ bảo trì (`types/`, `data/`, `constants/`, `hooks/`, `components/`, `utils/`, `tests/`).
4.  **Danh sách Component & Trách nhiệm:** Tách bạch các component UI chính (Toolbar tìm kiếm & lọc, Bảng câu hỏi, Thanh phân trang, Popup Dialog thêm mới, Badge trạng thái).
5.  **Pipeline xử lý dữ liệu thống nhất:** Thiết kế sẵn kiến trúc hook/state (`questions` gốc $\rightarrow$ lọc từ khóa + lọc môn học $\rightarrow$ cắt trang 10 dòng/trang) để các Giai đoạn 4, 5, 6 chỉ gắn vào pipeline mà không phải viết lại cấu trúc dự án.
6.  **Đặc tả dữ liệu mẫu & Quy tắc Validation:**
    -   Chốt danh sách `Môn học` cố định (gồm ít nhất 1 môn có 0 câu hỏi mẫu), danh sách `Trạng thái` + màu badge, số lượng mock data (25–30 bản ghi), quy tắc tự sinh `ID` và `Ngày tạo`.
    -   Chốt bảng quy tắc validation cho từng trường trong form Thêm mới (`Nội dung`, `Môn học`, `Trạng thái`).
7.  **Chuẩn UX/a11y & Quality Gates:** Xác định chuẩn a11y cho Dialog (`Esc`, focus, ARIA) và các lệnh kiểm tra cuối mỗi giai đoạn (`tsc --noEmit`, ESLint, Vitest, `npm run build`).

Hãy trình bày theo các mục:

-   Công nghệ sử dụng và lý do lựa chọn.
-   Kiến trúc tổng thể & Pipeline dữ liệu.
-   Danh sách component, custom hook và nhiệm vụ.
-   Cấu trúc thư mục dự kiến.
-   Đặc tả dữ liệu & bảng quy tắc validation.
-   Thứ tự triển khai (GĐ 3 $\rightarrow$ GĐ 9).

Chưa viết code hoặc tạo dự án ở giai đoạn này. Không đưa thêm các chức năng không nằm trong yêu cầu gốc.

### Điều kiện hoàn thành

-   Đã thống nhất thư viện bảng sẽ sử dụng và cách tổ chức state.
-   Có kiến trúc pipeline dữ liệu thống nhất và cấu trúc thư mục dự kiến.
-   Đã xác định đầy đủ component, trách nhiệm, đặc tả dữ liệu và validation rules.
-   Có thứ tự triển khai và Quality Gates cụ thể.

------------------------------------------------------------------------

## 4. Giai đoạn 3 -- Khởi tạo dự án và xây dựng bảng dữ liệu

**Mục tiêu:** Có ứng dụng nền tảng sạch chuẩn TypeScript strict, cài đặt sẵn môi trường test, và hiển thị được danh sách câu hỏi đủ 5 cột.

### Prompt

Dựa trên phương án kỹ thuật đã thống nhất ở giai đoạn 2, hãy bắt đầu triển khai dự án Data Management Grid.

Công việc cần thực hiện:

1.  Khởi tạo dự án React + TypeScript + Vite với `strict: true`.
2.  Cài đặt và cấu hình các thư viện đã chốt ở Giai đoạn 2 (bao gồm thư viện bảng và môi trường test **Vitest + React Testing Library**).
3.  Xây dựng cấu trúc thư mục, types, constants (`Môn học`, `Trạng thái`) và dữ liệu mẫu (25–30 câu hỏi, có 1 môn học 0 câu hỏi).
4.  Xây dựng giao diện chính và component bảng hiển thị danh sách câu hỏi với **chính xác 5 cột**:
    -   `ID`
    -   `Nội dung`
    -   `Môn học`
    -   `Ngày tạo` (định dạng thống nhất `DD/MM/YYYY`)
    -   `Trạng thái` (Custom Cell Rendering dạng badge rõ ràng)

Yêu cầu:

-   Giao diện sạch sẽ, dễ nhìn, bảng dễ đọc.
-   Cấu trúc code bám sát thiết kế Giai đoạn 2 (để sẵn điểm nối cho phân trang, tìm kiếm, lọc ở các giai đoạn sau).
-   **Chưa triển khai** phân trang, tìm kiếm, lọc và thêm mới ở giai đoạn này.
-   Chạy kiểm tra thực tế `tsc --noEmit`, lint (nếu cấu hình) và `npm run build` trước khi báo cáo.

Sau khi hoàn thành, hãy báo cáo rõ những phần đã thực hiện và kết quả kiểm tra thực tế.

### Điều kiện hoàn thành

-   Dự án khởi chạy và build thành công, không lỗi TypeScript (`tsc --noEmit` pass).
-   Môi trường Vitest sẵn sàng chạy.
-   Bảng hiển thị đủ 5 cột với dữ liệu mẫu đúng định dạng.
-   Cấu trúc dự án khớp với thiết kế Giai đoạn 2.

------------------------------------------------------------------------

## 5. Giai đoạn 4 -- Xây dựng chức năng phân trang

**Mục tiêu:** Hiển thị danh sách câu hỏi theo từng trang, mỗi trang tối đa 10 dòng.

### Prompt

Tiếp tục phát triển dự án Data Management Grid hiện tại.

Hãy triển khai chức năng phân trang cho bảng danh sách câu hỏi (tích hợp vào pipeline dữ liệu đã thiết kế).

Yêu cầu bắt buộc:

1.  Mỗi trang hiển thị tối đa **10 dòng** dữ liệu.
2.  Có nút chuyển sang **Trang tiếp theo** và quay lại **Trang trước**.
3.  Hiển thị rõ thông tin **trang hiện tại / tổng số trang** và **tổng số bản ghi** (kèm khoảng bản ghi đang xem nếu phù hợp, VD: `1–10 / 26`).
4.  Xử lý đúng khi số lượng dữ liệu không đủ 10 dòng hoặc ở trang cuối.
5.  Vô hiệu hóa (`disabled`) nút điều hướng khi không thể tiến/lùi, không cho phép chuyển sang trang không tồn tại.

Hãy kiểm tra thực tế (và viết unit test cho logic phân trang):

-   Danh sách có ít hơn 10 câu hỏi.
-   Danh sách có đúng 10 câu hỏi.
-   Danh sách có nhiều hơn 10 câu hỏi.
-   Người dùng đang ở trang đầu và trang cuối.

Yêu cầu thực hiện:

-   Tích hợp vào bảng/hook hiện tại, không viết lại toàn bộ dự án.
-   Chạy kiểm tra `tsc --noEmit`, `vitest run` (các test hiện có) và `npm run build` sau khi hoàn thành.

### Điều kiện hoàn thành

-   Mỗi trang hiển thị tối đa 10 dòng.
-   Chuyển trang tiến/lùi chính xác, chặn trang không tồn tại.
-   Thông tin trang và tổng số bản ghi chính xác ở mọi trường hợp biên.
-   Quality Gates (`tsc`, `test`, `build`) đều pass thực tế.

------------------------------------------------------------------------

## 6. Giai đoạn 5 -- Xây dựng chức năng tìm kiếm theo từ khóa

**Mục tiêu:** Cho phép người dùng tìm kiếm câu hỏi theo nội dung nhanh chóng và chính xác.

### Prompt

Tiếp tục phát triển dự án Data Management Grid.

Hãy triển khai chức năng tìm kiếm theo từ khóa cho danh sách câu hỏi.

Yêu cầu:

1.  Có ô nhập từ khóa tìm kiếm (có `label`/`aria-label` rõ ràng và nút xóa nhanh từ khóa `×` khi đang có chữ).
2.  Tìm kiếm theo **Nội dung** câu hỏi (`content`).
3.  Không phân biệt chữ hoa và chữ thường, xử lý trim khoảng trắng hợp lý.
4.  Kết quả cập nhật ngay theo từ khóa nhập vào; khi xóa từ khóa, danh sách gốc được hiển thị lại đầy đủ.
5.  Hiển thị trạng thái rỗng rõ ràng khi không tìm thấy kết quả.

Yêu cầu tích hợp:

-   Tìm kiếm gắn vào pipeline dữ liệu chung, không làm thay đổi dữ liệu gốc.
-   Khi thay đổi từ khóa, tự động đưa phân trang về **trang đầu tiên (Trang 1)**.
-   Tổng số bản ghi và số trang trên thanh phân trang phải cập nhật theo kết quả tìm kiếm.

Hãy kiểm tra các trường hợp tìm kiếm khác nhau (khớp nhiều, không khớp, hoa/thường, xóa từ khóa, đang ở trang > 1 rồi tìm kiếm), chạy `tsc --noEmit`, `vitest run` và `npm run build`, sau đó báo cáo kết quả thực tế.

### Điều kiện hoàn thành

-   Tìm kiếm theo nội dung câu hỏi chính xác, không phân biệt hoa/thường.
-   Xử lý được trạng thái không có kết quả và khôi phục khi xóa từ khóa.
-   Phân trang reset về trang 1 và tính đúng trên kết quả tìm kiếm.
-   Quality Gates (`tsc`, `test`, `build`) đều pass thực tế.

------------------------------------------------------------------------

## 7. Giai đoạn 6 -- Xây dựng chức năng lọc theo Môn học

**Mục tiêu:** Cho phép người dùng lọc theo môn học và kết hợp mượt mà với tìm kiếm + phân trang.

### Prompt

Tiếp tục phát triển dự án Data Management Grid.

Hãy triển khai chức năng lọc danh sách câu hỏi theo **Môn học**.

Yêu cầu:

1.  Có thành phần lựa chọn Môn học (Select/Dropdown với `label`/`aria-label` rõ ràng).
2.  Hiển thị tùy chọn **"Tất cả môn học"** (mặc định) và đầy đủ danh sách các môn học đã chốt.
3.  Khi chọn một môn học, bảng chỉ hiển thị câu hỏi thuộc môn học đó.
4.  Khi chọn môn học không có câu hỏi nào, hiển thị trạng thái rỗng phù hợp.

Yêu cầu tích hợp:

-   Bộ lọc kết hợp điều kiện **`AND`** với từ khóa tìm kiếm hiện tại trên dữ liệu gốc (không làm thay đổi dữ liệu gốc).
-   Khi thay đổi môn học, tự động đưa phân trang về **trang đầu tiên (Trang 1)**.
-   Phân trang tính đúng trên tập dữ liệu sau khi đã tìm kiếm + lọc.

Hãy kiểm tra thực tế các tổ hợp:

-   Chỉ lọc theo môn học (gồm cả môn có dữ liệu và môn 0 câu hỏi).
-   Chỉ tìm kiếm theo từ khóa.
-   Vừa tìm kiếm vừa lọc (có kết quả).
-   Vừa tìm kiếm vừa lọc (không có kết quả).
-   Đang ở trang > 1 rồi đổi bộ lọc môn học.

Chạy `tsc --noEmit`, `vitest run`, `npm run build` và báo cáo kết quả.

### Điều kiện hoàn thành

-   Lọc đúng theo môn học được chọn và bỏ lọc về tất cả được.
-   Kết hợp tìm kiếm + lọc + phân trang chính xác.
-   Giao diện thể hiện trạng thái rỗng rõ ràng khi không có dữ liệu phù hợp.
-   Quality Gates (`tsc`, `test`, `build`) đều pass thực tế.

------------------------------------------------------------------------

## 8. Giai đoạn 7 -- Xây dựng chức năng thêm mới câu hỏi bằng Popup Dialog

**Mục tiêu:** Hoàn thiện chức năng thêm mới qua Popup Dialog có validation đầy đủ và chuẩn UX/a11y.

### Prompt

Tiếp tục phát triển dự án Data Management Grid.

Hãy triển khai chức năng thêm mới câu hỏi bằng Popup Dialog.

Yêu cầu chức năng:

1.  Có nút **"Thêm mới"** trên giao diện chính (đặt tại toolbar cùng vùng điều khiển).
2.  Khi nhấn nút, hiển thị **Popup Dialog** chứa form nhập thông tin câu hỏi (`Nội dung`, `Môn học`, `Trạng thái`).
3.  Áp dụng đúng bảng quy tắc validation đã thống nhất ở Giai đoạn 2 (bắt buộc nhập, trim khoảng trắng, giới hạn độ dài, chọn môn học/trạng thái hợp lệ).
4.  Hiển thị thông báo lỗi rõ ràng ngay dưới từng trường không hợp lệ; **không cho phép lưu** khi dữ liệu chưa hợp lệ.
5.  Có nút **"Lưu"** và nút **"Hủy"**.
6.  Khi nhấn **Hủy** (hoặc đóng dialog): đóng Popup Dialog, không phát sinh dữ liệu, reset sạch form & lỗi cho lần mở sau.
7.  Khi **Lưu** hợp lệ: tự động sinh `ID` duy nhất và `Ngày tạo` hiện tại, thêm câu hỏi mới vào danh sách gốc, đóng Popup Dialog và cập nhật lại bảng.

Yêu cầu UX & Accessibility (a11y):

-   Popup Dialog có `role="dialog"`, `aria-modal="true"`, tiêu đề liên kết `aria-labelledby`.
-   Hỗ trợ phím `Esc` để đóng/hủy dialog; tự động focus vào trường nhập đầu tiên khi mở.
-   Trường lỗi gắn `aria-invalid="true"` và thông báo lỗi dùng `role="alert"` (hoặc `aria-describedby`).
-   Câu hỏi mới thêm phải tương thích ngay với tìm kiếm, lọc môn học và phân trang.

Kiểm tra các tình huống (bao gồm thêm mới khi đang có tìm kiếm/lọc hoặc đang ở trang > 1), chạy `tsc --noEmit`, `vitest run`, `npm run build` và báo cáo kết quả.

### Điều kiện hoàn thành

-   Nút "Thêm mới" mở đúng Popup Dialog, chuẩn a11y (`Esc`, focus, ARIA).
-   Validation hoạt động chính xác, chặn lưu khi sai/thiếu và báo lỗi rõ ràng.
-   Nút Hủy không làm phát sinh dữ liệu và reset form sạch sẽ.
-   Lưu thành công cập nhật câu hỏi mới vào danh sách gốc, tương thích hoàn toàn với tìm kiếm, lọc, phân trang.
-   Quality Gates (`tsc`, `test`, `build`) đều pass thực tế.

------------------------------------------------------------------------

## 9. Giai đoạn 8 -- Tích hợp và kiểm thử toàn bộ chức năng

**Mục tiêu:** Chứng minh chất lượng sản phẩm bằng bộ test case đầy đủ, thực thi automated test thực tế và kiểm tra trình duyệt.

### Prompt

Hãy đóng vai trò là một QA Engineer có kinh nghiệm kiểm thử ứng dụng React + TypeScript.

Tiến hành kiểm thử tổng thể dự án Data Management Grid dựa trên yêu cầu gốc và các tiêu chí nghiệm thu từ Giai đoạn 1–7.

Nhiệm vụ kiểm thử bắt buộc:

1.  **Lập bảng Test Case** bao phủ 8 nhóm chức năng:
    -   Hiển thị bảng 5 cột & định dạng dữ liệu.
    -   Phân trang 10 dòng/trang (dữ liệu <10, =10, >10, trang cuối, chặn nút tiến/lùi).
    -   Tìm kiếm theo từ khóa (hoa/thường, khoảng trắng, không có kết quả, xóa từ khóa, reset trang 1).
    -   Lọc theo Môn học (chọn môn, "Tất cả", môn 0 câu hỏi, reset trang 1).
    -   Kết hợp tìm kiếm + lọc + phân trang.
    -   Popup Dialog thêm mới (mở, đóng bằng Hủy/`Esc`, reset form).
    -   Validation form (thiếu trường, toàn khoảng trắng, sai độ dài, không cho lưu).
    -   Cập nhật dữ liệu sau khi thêm mới (khi không lọc, khi đang ở trang > 1, khi đang lọc/tìm kiếm).
2.  **Viết và thực thi Automated Test** bằng **Vitest + React Testing Library + `@testing-library/user-event`** cho toàn bộ các test case trên.
3.  **Kiểm tra thực tế trên trình duyệt** (chạy ứng dụng, kiểm tra giao diện, console không có lỗi/warning, thao tác bàn phím).

Quy trình xử lý nếu phát hiện lỗi:

1.  Xác định nguyên nhân gốc rễ.
2.  Đánh giá mức độ ảnh hưởng.
3.  Chỉ sửa phần liên quan (không viết lại toàn bộ).
4.  Chạy lại toàn bộ test suite (`vitest run`), `tsc --noEmit`, `npm run build` để xác nhận không hồi quy (regression).

**Tuyệt đối không được tự đánh dấu test case là Passed nếu chưa thực sự thực thi kiểm thử.** Báo cáo phải trích dẫn kết quả chạy lệnh thực tế.

### Điều kiện hoàn thành

-   Có bảng test case đầy đủ cho tất cả chức năng bắt buộc và edge cases.
-   Bộ automated test chạy thực tế đạt 100% Passed (kèm output thực tế).
-   Kiểm tra giao diện thực tế không phát sinh lỗi console hay vỡ layout.
-   Mọi lỗi phát hiện (nếu có) đều đã được sửa và kiểm thử lại.

------------------------------------------------------------------------

## 10. Giai đoạn 9 -- Rà soát chất lượng và bàn giao

**Mục tiêu:** Hoàn thiện mã nguồn, tài liệu hướng dẫn và báo cáo nghiệm thu chuẩn mực để nộp Mentor.

### Prompt

Hãy đóng vai trò là một Senior Frontend Developer chịu trách nhiệm nghiệm thu dự án.

Tiến hành rà soát cuối cùng bài tập Data Management Grid.

Đối chiếu sản phẩm với yêu cầu gốc:

1.  Sử dụng React + TypeScript (`strict: true`).
2.  Sử dụng Kendo UI hoặc TanStack Table (kiến trúc Kendo-ready).
3.  Hiển thị bảng gồm đúng 5 cột: `ID`, `Nội dung`, `Môn học`, `Ngày tạo`, `Trạng thái`.
4.  Phân trang 10 dòng/trang.
5.  Tìm kiếm theo từ khóa.
6.  Lọc theo Môn học.
7.  Nút "Thêm mới" mở Popup Dialog.
8.  Form có validation đầy đủ.

Thực hiện kiểm tra thực tế:

-   Rà soát cấu trúc thư mục, chất lượng component, tính tách biệt logic và UI, chuẩn a11y.
-   Chạy thực tế toàn bộ Quality Gates cuối cùng:
    -   `tsc --noEmit`
    -   ESLint (nếu cấu hình)
    -   `vitest run`
    -   `npm run build`
-   Khởi chạy ứng dụng và kiểm tra lại toàn bộ luồng chính.
-   Hoàn thiện `README.md` gồm: giới thiệu bài tập, công nghệ sử dụng & lý do chọn, cấu trúc thư mục, hướng dẫn cài đặt/chạy dev/chạy test/build, và ghi chú kiến trúc.

Tạo báo cáo nghiệm thu gồm:

-   Tổng quan dự án.
-   Công nghệ sử dụng.
-   Các chức năng đã hoàn thành (đối chiếu từng yêu cầu gốc).
-   Kết quả kiểm thử & Quality Gates thực tế.
-   Các lỗi đã xử lý.
-   Những hạn chế còn tồn tại (VD: dữ liệu lưu in-memory theo đúng phạm vi đề bài).
-   Đánh giá mức độ đáp ứng yêu cầu đề bài.

Không bổ sung chức năng ngoài phạm vi bài tập. Không xác nhận hoàn thành nếu chưa có kết quả chạy kiểm tra thực tế.

### Điều kiện hoàn thành

-   Đã đối chiếu đủ 8/8 yêu cầu gốc và Quality Gates pass 100%.
-   Ứng dụng chạy được theo đúng hướng dẫn trong `README.md`.
-   Có báo cáo nghiệm thu trung thực, nêu rõ phần hoàn thành, hạn chế còn tồn tại và kết quả kiểm thử thực tế.

------------------------------------------------------------------------

## 11. Prompt kiểm soát dùng xuyên suốt các giai đoạn

Có thể gửi phần hướng dẫn này ở đầu cuộc trò chuyện làm việc với AI, trước khi bắt đầu Giai đoạn 1.

### Prompt

Bạn là trợ lý kỹ thuật đồng hành cùng tôi trong quá trình thực hiện bài tập Data Management Grid.

Hãy tuân thủ các nguyên tắc sau trong toàn bộ quá trình:

1.  Luôn bám sát yêu cầu gốc của bài tập trong tài liệu `PRE_ONBOARDING_STUDY_GUIDE.md`.
2.  Thực hiện công việc theo đúng thứ tự các giai đoạn (1 $\rightarrow$ 9).
3.  Không tự ý chuyển sang giai đoạn tiếp theo khi giai đoạn hiện tại chưa được xác nhận hoàn thành.
4.  Không tự ý thêm chức năng ngoài phạm vi đề bài (như đăng nhập, phân quyền, sửa, xóa, backend API).
5.  Không viết lại toàn bộ dự án nếu chỉ cần điều chỉnh một phần.
6.  Trước khi thay đổi cấu trúc hoặc giải pháp đã thống nhất ở Giai đoạn 2, hãy giải thích lý do và tác động.
7.  Từ Giai đoạn 3 trở đi, luôn chạy kiểm tra thực tế (`tsc --noEmit`, lint, `vitest run` khi đã có test, `npm run build`) trước khi báo cáo hoàn thành giai đoạn.
8.  Sau mỗi giai đoạn, báo cáo rõ 5 mục:
    -   Công việc đã thực hiện.
    -   Kết quả đạt được.
    -   Những phần chưa hoàn thành.
    -   Lỗi hoặc rủi ro còn tồn tại.
    -   Điều kiện để chuyển sang giai đoạn tiếp theo.
9.  Không tuyên bố đã kiểm thử thành công hoặc build pass nếu chưa thực sự chạy lệnh kiểm tra và quan sát kết quả.
10. Ưu tiên tính chính xác, sạch sẽ (TypeScript strict, a11y) và dễ bảo trì hơn việc thêm nhiều công nghệ hoặc chức năng không cần thiết.

Khi tôi gửi prompt của một giai đoạn, chỉ tập trung xử lý giai đoạn đó.

------------------------------------------------------------------------

## 12. Mở rộng tùy chọn sau nghiệm thu (Bonus v2 — Không nằm trong Giai đoạn 1–9)

> **Lưu ý:** Chỉ xem xét triển khai thành nhánh/bước bổ sung **sau khi Giai đoạn 9 đã nghiệm thu hoàn tất** và bạn chủ động yêu cầu làm thêm để ghi điểm vượt kỳ vọng với Mentor:
> -   **Lưu dữ liệu vào `localStorage`** (kèm nút "Khôi phục dữ liệu mẫu") để F5 không mất câu hỏi vừa thêm.
> -   **Sắp xếp (Sorting)** theo cột `ID` hoặc `Ngày tạo` (bổ sung kỹ năng `sort` trong Phần 3 `ssk.admin.fe`).

------------------------------------------------------------------------

## 13. Bảng theo dõi tiến độ

| STT | Giai đoạn | Kết quả cần đạt | Trạng thái |
| :-- | :--- | :--- | :--- |
| 1 | Phân tích yêu cầu | Tài liệu phân tích, đặc tả dữ liệu & tiêu chí nghiệm thu | Chưa thực hiện |
| 2 | Thiết kế giải pháp | Công nghệ, pipeline dữ liệu, component, validation, cấu trúc thư mục | Chưa thực hiện |
| 3 | Khởi tạo và hiển thị bảng | App chạy được, Vitest sẵn sàng, bảng đủ 5 cột (25–30 mẫu) | Chưa thực hiện |
| 4 | Phân trang | 10 dòng/trang, chuyển trang chính xác, qua Quality Gates | Chưa thực hiện |
| 5 | Tìm kiếm | Tìm theo nội dung (hoa/thường), reset trang 1, nút xóa nhanh | Chưa thực hiện |
| 6 | Lọc môn học | Lọc chính xác, kết hợp tìm kiếm (`AND`) & phân trang | Chưa thực hiện |
| 7 | Thêm mới | Popup Dialog chuẩn a11y, validation đầy đủ, cập nhật bảng | Chưa thực hiện |
| 8 | Kiểm thử tổng thể | Bảng test case + Automated Test (Vitest/RTL) pass 100% + kiểm tra trình duyệt | Chưa thực hiện |
| 9 | Rà soát & bàn giao | Quality Gates cuối cùng, `README.md` và báo cáo nghiệm thu | Chưa thực hiện |

------------------------------------------------------------------------

## 14. Cách sử dụng tài liệu

1.  Mở một cuộc trò chuyện làm việc riêng cho bài tập số 2.
2.  Cung cấp tài liệu yêu cầu gốc (`PRE_ONBOARDING_STUDY_GUIDE.md`) cho AI nếu cuộc trò chuyện mới chưa có file.
3.  Gửi **Prompt kiểm soát dùng xuyên suốt** (Mục 11).
4.  Gửi Prompt Giai đoạn 1 và xem xét kết quả.
5.  Chỉ khi Giai đoạn 1 đạt điều kiện hoàn thành mới gửi Prompt Giai đoạn 2.
6.  Tiếp tục lần lượt đến Giai đoạn 9 (chỉ mở rộng Mục 12 sau khi đã nghiệm thu xong Giai đoạn 9 nếu muốn).
7.  Lưu lại kết quả và báo cáo sau từng giai đoạn để có thể đối chiếu khi cần.

**Lưu ý:** Tài liệu này là bộ prompt và quy trình thực hiện phiên bản nâng cấp, không phải mã nguồn của ứng dụng. Các yêu cầu nghiệp vụ được giữ nguyên theo Bài tập số 2 trong tài liệu nguồn; các tiêu chuẩn kỹ thuật (TypeScript strict, a11y, Quality Gates, Vitest/RTL) được bổ sung để nâng cao chất lượng triển khai và bằng chứng nghiệm thu.
