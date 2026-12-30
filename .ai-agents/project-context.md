# NGỮ CẢNH ĐẶC THÙ CỦA DỰ ÁN (PROJECT-SPECIFIC OVERLAY)

## 1. Thông tin chung & Kiến trúc
- **Tên dự án:** AI Academic Writting Coach
- **Mô hình kiến trúc:** Monolithic
- **Ngôn ngữ chính & Framework:**
    - **Backend:** Python 3.12 (FastAPI), SQLAlchemy
    - **Frontend:** Next.js 15, TypeScript, TailwindCSS
    - **Database:** PostgreSQL
- **Môi trường dự án:** development (đối với môi trường dev chỉ cần tất cả các tính năng chạy ổn định và bảo mật cơ bản thì đã xem là hoàn thành, và chưa cần phải triển khai lên môi trường production)
- **Dự án ở môi trường dev hầu như đã gần hoàn thành. Nhưng còn trình soạn thảo văn bản ở giao diện workspace chưa ổn định và còn lỗi nên cần tái cấu trúc bên dưới nhưng giữ nguyên giao diện đã xây dựng. Các agent nên hạn chế thay đổi các tính năng đã hoạt động ổn định.**
---

## 2. Phân quyền Thư mục cho từng Tác nhân (File Ownership Boundaries)
Các Agent chỉ có quyền **GHI (Write/Modify)** trong các đường dẫn được cấp phép dưới đây:

| Tác nhân (Role) | Đường dẫn được phép GHI (Allowed Write Paths) | Đường dẫn CẤM GHI (Forbidden Paths) |
| :--- | :--- | :--- |
| **Architect Agent** | `docs/specs/**`, `docs/architecture/**`, `openapi.yaml` | Toàn bộ thư mục mã nguồn và cấu hình |
| **Backend Agent** | `backend/**` | `frontend/**`, `tests/**`, `.github/**`, `docs/architecture/**`, `openapi.yaml` |
| **Frontend Agent** | `frontend/**` | `backend/**`, `tests/**`, `.github/**`, `docs/architecture/**`, `openapi.yaml` |
| **Quality & CI Agent** | `tests/**`, `docs/specs/ui-feedback.md`, `.github/workflows/**`, `.env.example` | Toàn bộ code nghiệp vụ trong `backend/**` và `frontend/**` (Chỉ được ĐỌC) |

---

## 3. Bộ lệnh Tiêu chuẩn (Standard CLI Commands)
Các Agent phải sử dụng đúng các câu lệnh dưới đây để tự kiểm tra kết quả:

- **Chạy Server:**
    - Backend: `cd backend` sau đó chạy `.venv/Scripts/Activate` sau đó chạy `uvicorn main:app --reload --host 0.0.0.0 --port 8000`
    - Frontend: `cd frontend` sau đó chạy `npm run dev`

- **Kiểm tra Linter / Format:**
    - Backend: `cd backend` sau đó chạy `.venv/Scripts/Activate` sau đó chạy `ruff check` hoặc `ruff check --fix`
    - Frontend: `cd frontend` sau đó chạy `npm run lint`

- **Chạy Unit / Integration Test:**
    - Backend: `cd backend` sau đó chạy `.venv/Scripts/Activate` sau đó chạy `pytest`
    - Frontend: `cd frontend` (chưa có)

- **Build Dự án:**
    - Frontend: `cd frontend` sau đó chạy `npm run build`
---

## 4. Quy tắc Nghiệp vụ & Kỹ thuật Đặc thù (Domain Rules)
*(Bổ sung các lưu ý riêng của dự án này để Agent tuân thủ)*
- Tạm thời không có quy tắc nghiệp vụ đặc thù. Chủ yếu tuân theo các quy tắc được định nghĩa trong các file tài liệu.
- Tạm thời không có quy tắc kỹ thuật đặc thù. Chủ yếu tuân theo các quy tắc được định nghĩa trong các file tài liệu.

