# 🟦 PHẦN 2: CHUẨN BỊ CHO FRONTEND KHẢO THÍ (`C:\UND\UND.TEST.FE`)

_Mức độ: Dễ ➔ Trung bình | Thời lượng khuyến nghị: 3 - 5 ngày_

> **Đặc thù của dự án Khảo thí**: Là màn hình thi trực tuyến của học sinh, yêu cầu **tính ổn định tuyệt đối**, **không được mất bài làm khi rớt mạng**, **chống gian lận**, và **hiển thị công thức Toán/Lý/Hóa chuẩn xác**.

### 1. React 18 Core & Quản lý vòng đời (Lifecycle)

- **Khái niệm cần học**:
  - `useEffect`: Tránh chạy vô tận (infinite loop), dọn dẹp effect (cleanup function) khi unmount (đặc biệt là timer đếm ngược thời gian thi, event listeners).
  - `useCallback` & `useMemo`: Tối ưu re-render khi danh sách câu hỏi lớn (50 - 100 câu).
  - Custom Hooks: Tách logic nghiệp vụ ra khỏi giao diện (VD: hook đếm ngược thời gian thi `useCountdown`, hook bắt phím tắt).
- **Tài liệu tham khảo**:
  - [React Dev: Synchronizing with Effects](https://react.dev/learn/synchronizing-with-effects)

### 2. Lưu trữ ngoại tuyến với IndexedDB

- **Khái niệm cần học**:
  - Tại sao không dùng `LocalStorage` cho bài thi lớn? (LocalStorage giới hạn 5MB, là synchronous làm đơ UI thread).
  - Nguyên lý hoạt động của **IndexedDB**: Asynchronous, Object Store, Transaction, Key-Path.
  - Cách lưu nháp đáp án: Mỗi khi thí sinh chọn đáp án, tự động ghi vào IndexedDB. Khi tải lại trang (F5) hoặc mất kết nối mạng, đọc từ IndexedDB để khôi phục bài làm.
- **Tài liệu tham khảo**:
  - [MDN: Working with IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB)

### 3. Web APIs cho Chống gian lận (Anti-Cheat / Screen Guard)

- **Khái niệm cần học**:
  - **Page Visibility API**: Lắng nghe sự kiện `document.addEventListener('visibilitychange', ...)` để phát hiện khi thí sinh chuyển tab hoặc thu nhỏ trình duyệt.
  - **Window Focus/Blur Events**: `window.onblur`, `window.onfocus` để phát hiện click ra ngoài cửa sổ thi.
  - **Fullscreen API**: `element.requestFullscreen()`, kiểm tra `document.fullscreenElement` để ép thí sinh làm bài trong chế độ toàn màn hình.
  - **Keyboard Event Prevention**: Chặn `Ctrl+C`, `Ctrl+V`, `F12` (Inspect), `Ctrl+P` (In).

### 4. Hiển thị công thức Toán & Khoa học (MathML / KaTeX)

- **Khái niệm cần học**:
  - Bản chất của MathML (XML tags: `<math>`, `<mfrac>`, `<msqrt>`, `<mi>`, `<mo>`).
  - Bản chất của LaTeX / KaTeX: `$x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$`.
  - Regular Expressions (Regex): Xử lý chuỗi, bóc tách và thay thế các ký tự toán học, tránh lỗi ESLint `no-useless-escape`.

### 5. Unit Testing với Vitest & React Testing Library

- **Khái niệm cần học**:
  - Cú pháp `describe`, `it`, `expect`.
  - Mocking: `vi.fn()`, `vi.mock()`, `vi.spyOn()`.
  - Truy vấn phần tử: `getByText`, `findByRole`, `queryByTestId`.
  - Kiểm thử bất đồng bộ với `waitFor`.
- **Tài liệu tham khảo**:
  - [Vitest Getting Started](https://vitest.dev/guide/)
  - [Testing Library: Common Mistakes](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)

---

# 🟨 PHẦN 3: CHUẨN BỊ CHO FRONTEND QUẢN TRỊ (`d:\ssk.admin.fe`)

_Mức độ: Trung bình | Thời lượng khuyến nghị: 4 - 5 ngày_

> **Đặc thù của dự án Admin**: Quản lý khối lượng dữ liệu khổng lồ (hàng nghìn câu hỏi, đề thi, đơn hàng, người dùng), giao diện dạng bảng phức tạp, và phân quyền chặt chẽ theo vai trò (RBAC).

### 1. Kendo React UI Kit

- **Khái niệm cần học**:
  - **Kendo Grid**:
    - Data binding, State quản lý paging (`skip`, `take`), sorting (`sort`), filtering (`filter`).
    - Custom Cell Rendering: Tự vẽ cột thao tác (nút Xem, Sửa, Xóa, Đổi trạng thái).
    - Inline Editing & Popup Editing.
  - **Kendo DropDowns, DateInputs, Dialogs**: Cách sử dụng Controlled Components trong Form.
- **Tài liệu tham khảo**:
  - [Kendo React Grid Documentation & Examples](https://www.telerik.com/kendo-react-ui/components/grid/)

### 2. Soạn thảo văn bản & công thức với CKEditor 5

- **Khái niệm cần học**:
  - Kiến trúc Data & View của CKEditor 5.
  - Cách tích hợp MathType (WIRIS) để chèn công thức toán vào nội dung câu hỏi.
  - Xử lý dữ liệu HTML đầu ra: Sanitize để chống XSS (Cross-Site Scripting).
- **Tài liệu tham khảo**:
  - [CKEditor 5 React integration](https://ckeditor.com/docs/ckeditor5/latest/installation/integrations/react.html)

### 3. Phân quyền người dùng theo vai trò (RBAC - Role-Based Access Control)

- **Khái niệm cần học**:
  - Cấu trúc User State và Permission List lưu trong React Context.
  - Xây dựng component bảo vệ: `<PermissionGuard requiredPermission="EXAM_DELETE"> <DeleteButton /> </PermissionGuard>`.
  - Route Guard: Chặn truy cập URL trái phép bằng `react-router-dom` (Navigate to 403 Forbidden nếu không đủ quyền).

### 4. Quản lý HTTP Client với Axios Interceptors

- **Khái niệm cần học**:
  - **Request Interceptor**: Tự động lấy Access Token từ Storage gắn vào header `Authorization: Bearer <token>`.
  - **Response Interceptor**: Xử lý tập trung lỗi `401 Unauthorized` (Token hết hạn) ➔ kích hoạt luồng gọi Refresh Token ➔ chạy lại các request đang chờ trong queue mà không làm gián đoạn người dùng.
- **Tài liệu tham khảo**:
  - [Axios: Handling Refresh Tokens with Interceptors](https://thedutchlab.com/insights/using-axios-interceptors-for-refreshing-tokens)

---

# 🟥 PHẦN 4: CHUẨN BỊ CHO BACKEND MICROSERVICES (`D:\und.be`)

_Mức độ: Trung bình ➔ Khó | Thời lượng khuyến nghị: 7 - 10 ngày_

> **Đặc thù của dự án Backend**: Xây dựng theo **Clean Architecture**, **DDD (Domain-Driven Design)**, tách biệt module rõ ràng, chia luồng đọc/ghi với **CQRS + MediatR**, kết hợp **EF Core 6** (ghi) và **Dapper** (đọc tốc độ cao).

### 1. C# 10 / .NET 6 Core nâng cao

- **Khái niệm cần học**:
  - **Async / Await & Task Parallel Library**: Hiểu `ConfigureAwait(false)`, `CancellationToken`, tránh Deadlock và Thread Starvation.
  - **Dependency Injection (DI)** trong .NET: Phân biệt `Transient`, `Scoped`, `Singleton`. Hiểu Composition Root.
  - **Middleware Pipeline**: Cách request đi qua các Middleware (Exception Handling, Authentication, Logging) và quay ngược trở ra.
- **Tài liệu tham khảo**:
  - [Microsoft Learn: Dependency injection in ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/dependency-injection)

### 2. Kiến trúc Clean Architecture & DDD Rules

- **Quy tắc vàng của hệ thống (BẮT BUỘC NHỚ)**:
  ```text
  API → APPLICATION → DOMAIN
  API → INFRASTRUCTURE (Composition Root / DI)
  INFRASTRUCTURE → DOMAIN
  ```

  - **Domain**: Chứa Entities, Value Objects, Domain Exceptions, Enums. **TUYỆT ĐỐI KHÔNG** phụ thuộc vào bất kỳ thư viện ngoài hay DB nào.
  - **Application**: Chứa Use Cases, DTOs, Commands, Queries, MediatR Handlers, Interfaces.
  - **Infrastructure**: Triển khai các Interfaces từ Domain/Application (kết nối SQL Server, Redis, Kafka, gọi API bên thứ 3).
  - **API**: Chỉ làm nhiệm vụ Controller, Map HTTP Request/Response, cấu hình DI và Auth.
  - **QUY TẮC CẤM**:
    - ❌ Không gọi DbContext hoặc SQL trực tiếp từ API Controller.
    - ❌ Không gọi DbContext chéo giữa các Module (VD: Module `EXAM` không được chọc vào DbContext của `PAYMENT`).
    - ❌ Không đưa Business Logic vào tầng Infrastructure.

### 3. Pattern CQRS & Thư viện MediatR

- **Khái niệm cần học**:
  - **CQRS (Command Query Responsibility Segregation)**:
    - **Command**: Thao tác thay đổi dữ liệu (Create, Update, Delete) ➔ Trả về ID hoặc Result.
    - **Query**: Thao tác chỉ đọc dữ liệu (GetById, GetList, Report) ➔ Không làm thay đổi trạng thái hệ thống.
  - **MediatR**:
    - `IRequest<TResponse>` & `IRequestHandler<TRequest, TResponse>`.
    - **Pipeline Behaviors**: Tự động validate input với `FluentValidation` trước khi vào Handler; tự động log request và đo lường thời gian thực thi (PerformanceBehavior).
- **Tài liệu tham khảo**:
  - [CQRS Pattern with MediatR in ASP.NET Core (Code-Maze)](https://code-maze.com/cqrs-mediatr-in-aspnet-core/)

### 4. Truy xuất dữ liệu: Entity Framework Core 6 vs Dapper

- **Khái niệm cần học**:
  - **Entity Framework Core**:
    - Dùng cho **Commands**: Đảm bảo tính toàn vẹn (Unit of Work, Transaction), Change Tracker, Navigation Properties.
    - Cấu hình Entity bằng `IEntityTypeConfiguration<T>` (Fluent API) thay vì Data Annotations.
    - Tránh N+1 Query: Sử dụng `.Include()` / `.ThenInclude()`.
  - **Dapper**:
    - Dùng cho **Queries**: Đọc dữ liệu nhanh, map thẳng kết quả SQL/Stored Procedure sang DTO mà không qua Change Tracker.
    - `IDbConnection.QueryAsync<T>`, `QueryMultipleAsync`, truyền tham số an toàn với `DynamicParameters`.
- **Tài liệu tham khảo**:
  - [Dapper Tutorial - High Performance Micro-ORM](https://dapper-tutorial.net/)

### 5. Hệ thống xác thực (Identity & Challenge Token)

- **Khái niệm cần học**:
  - JWT Structure: Header, Payload (Claims: `sub`, `role`, `permission`), Signature.
  - Mã hóa bất đối xứng RSA (Public Key / Private Key): Cơ chế Token Challenge giữa API Gateway và các Service nội bộ.
  - Role-based & Policy-based Authorization trong ASP.NET Core (`[Authorize(Policy = "...")]`).

### 6. Xử lý nền & Hàng đợi (Hangfire, Kafka, Redis)

- **Khái niệm cần học**:
  - **Redis**: Dùng làm Distributed Cache (cache danh mục đề, session đăng nhập) và Distributed Lock.
  - **Hangfire**: Lập lịch chạy nền (Recurring Jobs, Fire-and-Forget, Delayed Jobs) kèm Web Dashboard theo dõi.
  - **Kafka cơ bản**: Producer bắn event (VD: `ExamSubmittedEvent`, `OrderPaidEvent`), Consumer lắng nghe và xử lý bất đồng bộ.

---

# 🛠️ PHẦN 5: BÀI TẬP THỰC HÀNH TỰ LUYỆN (PET PROJECTS)

_Trước khi xin cấp quyền vào code thật, hãy tự code 3 bài tập nhỏ sau để người hướng dẫn (Mentor) đánh giá:_

### 🧪 Bài tập 1 (Frontend): Mini Quiz App (Đánh giá năng lực Khảo thí)

- **Yêu cầu**: Dùng React + TypeScript + Vite.
  1. Hiển thị 5 câu hỏi trắc nghiệm có đồng hồ đếm ngược 10 phút.
  2. Bắt sự kiện chuyển tab (Visibility API): Nếu rời tab quá 3 lần thì tự động nộp bài.
  3. Mỗi lần chọn đáp án, lưu vào `IndexedDB`. Khi nhấn F5, khôi phục lại toàn bộ đáp án đã chọn và thời gian còn lại.
  4. Viết 2 unit test bằng Vitest kiểm tra component câu hỏi.

### 🧪 Bài tập 2 (Frontend): Data Management Grid (Đánh giá năng lực Admin)

- **Yêu cầu**: Dùng React + TypeScript + Kendo UI (hoặc TanStack Table nếu không có license Kendo ở máy cá nhân).
  1. Hiển thị danh sách câu hỏi dạng bảng gồm: ID, Nội dung, Môn học, Ngày tạo, Trạng thái.
  2. Có chức năng Phân trang (10 dòng/trang), Tìm kiếm theo từ khóa và Lọc theo Môn học.
  3. Có nút "Thêm mới" mở Popup Dialog có form validate đầy đủ.

### 🧪 Bài tập 3 (Backend): Clean Architecture Mini API (Đánh giá năng lực Backend)

- **Yêu cầu**: Tạo Solution .NET 6 gồm 4 projects (`API`, `Application`, `Domain`, `Infrastructure`).
  1. Nghiệp vụ: Quản lý Đề thi (`Exam`: `Id`, `Title`, `DurationMinutes`, `CreatedAt`, `IsPublished`).
  2. Viết `CreateExamCommand` dùng **EF Core** + **FluentValidation**.
  3. Viết `GetExamsQuery` dùng **Dapper** truy vấn phân trang với SQL/Stored Procedure.
  4. Đăng ký DI chuẩn Clean Architecture và test toàn bộ qua Swagger UI.

---

# 🔗 BẢNG TỔNG HỢP LINK TÀI LIỆU HỌC NHANH

| Chủ đề              | Tài liệu đề xuất                                                                                                              | Thời gian đọc |
| :------------------ | :---------------------------------------------------------------------------------------------------------------------------- | :------------ |
| **Git**             | [Atlassian Git Workflow](https://www.atlassian.com/git/tutorials/comparing-workflows)                                         | 2 giờ         |
| **TypeScript**      | [Total TypeScript Beginner/Intermediate](https://www.totaltypescript.com/tutorials)                                           | 4 giờ         |
| **React 18**        | [Official React.dev Tutorial](https://react.dev/learn)                                                                        | 6 giờ         |
| **IndexedDB**       | [MDN IndexedDB Guide](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)                                         | 3 giờ         |
| **Vitest**          | [Vitest Official Docs](https://vitest.dev/guide/)                                                                             | 2 giờ         |
| **Kendo UI**        | [Kendo React Grid Overview](https://www.telerik.com/kendo-react-ui/components/grid/)                                          | 4 giờ         |
| **.NET Clean Arch** | [Jason Taylor - Clean Architecture with ASP.NET Core (YouTube / GitHub)](https://github.com/jasontaylordev/CleanArchitecture) | 6 giờ         |
| **CQRS & MediatR**  | [Code-Maze CQRS with MediatR](https://code-maze.com/cqrs-mediatr-in-aspnet-core/)                                             | 4 giờ         |
| **Dapper**          | [Dapper Tutorial](https://dapper-tutorial.net/)                                                                               | 3 giờ         |

---

_Chúc bạn có quá trình chuẩn bị hiệu quả và sớm hòa nhập vào đội ngũ phát triển!_
