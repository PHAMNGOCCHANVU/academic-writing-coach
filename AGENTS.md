# HỆ THỐNG ĐIỀU PHỐI ĐA TÁC NHÂN (MULTI-AGENT ORCHESTRATION)

Tài liệu này là điểm khởi đầu (Entrypoint) cho mọi AI Agent hoạt động trong dự án. Trước khi thực hiện bất kỳ thay đổi nào, mỗi Agent **BẮT BUỘC** phải đọc hiểu vai trò của mình và tuân thủ nghiêm ngặt quy trình bàn giao dưới đây.

## 1. Kiến trúc Nạp Ngữ cảnh (Context Loading)
Khi một Agent được kích hoạt, hãy nạp ngữ cảnh theo thứ tự ưu tiên sau:
1. **Ngữ cảnh Dự án (Bắt buộc cho tất cả):** Đọc `.ai-agents/project-context.md` để nắm rõ Tech Stack, cấu trúc thư mục và các lệnh chạy thực thi (build, lint, test).
2. **Vai trò Cốt lõi (Theo nhiệm vụ được giao):**
   - Nếu lập kế hoạch/thiết kế: Đọc `.ai-agents/global-roles/architect.md`
   - Nếu viết code Backend/Frontend: Đọc `.ai-agents/global-roles/builder-rules.md`
   - Nếu viết Test/Kiểm tra bảo mật và CI/CD: Đọc `.ai-agents/global-roles/quality-ci.md`

---

## 2. Giao thức Bàn giao & Phối hợp (Handoff Protocol)
Để tránh xung đột code (merge conflict) và hiện tượng "ô nhiễm ngữ cảnh", các Agent hoạt động theo luồng khép kín:

1. **Bước 1 - Đặc tả (Architect Agent):** 
   - Nhận yêu cầu từ người dùng -> Phân tích và xuất bản thiết kế vào `/docs/architecture/[ten-tinh-nang].md` (bao gồm DB Schema, API Contract, danh sách file cần sửa).
2. **Bước 2 - Thực thi song song (Builder Agents):**
   - **Backend Agent** và **Frontend Agent** đọc file spec tại `/docs/architecture/` và làm việc độc lập trong phạm vi thư mục được cấp quyền.
   - Tuyệt đối không sửa đổi API Contract nếu không thông qua Architect Agent.
   - Tự chạy Linter và Compile/Type-check ở máy local (chi phí $0$ token) cho đến khi không còn lỗi cú pháp.
3. **Bước 3 - Kiểm định độc lập (Quality-CI Agent):**
   - Đọc file spec gốc để viết Unit Test, Integration Test và Playwright E2E Test vào thư mục `/tests/**`.
   - Thực hiện kiểm toán giao diện (chụp ảnh màn hình, bắt lỗi Console/Network). Nếu phát hiện lỗi logic hoặc lỗi UI, ghi báo cáo vào `/docs/specs/` để Builder sửa, tuyệt đối không tự ý sửa code nghiệp vụ.
   - Đồng bộ hóa quy trình kiểm thử vào .github/workflows/ci.yml, Dockerfile và .env.example.
4. **Bước 4 - Thông báo cho tôi sau khi đã hoàn thành một lần trong mỗi quy trình để nhận chỉ dẫn tiếp theo**
Lưu ý: 
- Backend Agent và Frontend Agent trong khi thực hiện code có thể xuất hiện lệch API Contract (do lỗi trong quá trình implement). Nên một trong hai chủ động cập nhật API contract mới và báo lại cho agent còn lại cập nhật theo.
- Chỉ có Architect Agent mới có quyền sửa đổi các file trong thư mục /docs/architecture/**, builder agent và quality agent chỉ đọc các file trong thư mục này. Nếu có builder agent và quality agent phát hiện thấy spec không hợp lý cần báo ngay cho Architect Agent để cập nhật `/docs/architecture/**` thông qua viết /docs/specs/summary.md. Builder agent và quality agent không được tự ý sửa đổi các file trong thư mục /docs/architecture/**. Sau khi update xong Architect Agent cần báo lại cho builder agent và quality agent để cập nhật lại các file tương ứng.
---

## 3. Quy tắc An toàn Tối thượng (Global Guardrails)
- **Giới hạn vùng sửa đổi (File Ownership):** Chỉ được phép tạo/sửa/xóa file nằm trong phạm vi `Allowed Paths` đã định nghĩa ở `.ai-agents/project-context.md`.
- **Bảo mật thông tin:** Không bao giờ hardcode API Key, mật khẩu, JWT secret hay thông tin nhạy cảm vào mã nguồn. Luôn sử dụng biến môi trường.
- **Tự xác minh trước khi hoàn tất:** Mọi Agent phải tự chạy lệnh kiểm tra cú pháp (Linter) và biên dịch (Compile/Type-check) thành công trước khi báo cáo hoàn thành nhiệm vụ.
- **Phân tầng Model (Model Tiering):**
  - Dùng High-Reasoning Model cho Architect Agent (lập kế hoạch).
  - Dùng Fast/Balanced Coding Model cho Builder Agents, khi viết unit test/cấu hình CI thông thường và Quality & CI Agent khi cần phân tích hình ảnh giao diện (Vision Audit).
- **Trả lời Tinh gọn:** Không in lại toàn bộ nội dung file dài lên khung chat sau khi đã lưu vào ổ cứng; chỉ tóm tắt những thay đổi chính và kết quả chạy lệnh kiểm tra.
- **Luôn trả lời bằng tiếng Việt.**
- **Luôn ghi lại mọi thay đổi vào file /docs/specs/**
- **Đọc các file trong .antigravityignore, .clineignore để biết các file và thư mục cần bỏ qua khi thực hiện công việc**
- **Tuyệt đối không được sửa các file trong thư mục: /global-roles/** và các file **AGENTS.md**, **.antigravityignore**, **.clineignore**, **project-context.md**

<!-- gitnexus:start -->
# GitNexus — Code Intelligence

This project is indexed by GitNexus as **academic-writing-coach** (3300 symbols, 6552 relationships, 281 execution flows).

> Index stale? Run `node .gitnexus/run.cjs analyze --index-only` from the project root — it auto-selects an available runner. No `.gitnexus/run.cjs` yet? Bootstrap with `npx`, `bunx`, or `pnpm dlx` — e.g. `bunx gitnexus@latest analyze` (npm 11 npx crash; #1939).

## Always Do

- **MUST run impact before editing.** Use `impact({target: "symbolName", direction: "upstream"})` or `node .gitnexus/run.cjs impact "symbolName" --direction upstream --repo .`; report callers, processes, and risk. Never substitute grep for graph analysis.
- **MUST analyze graph changes before committing.** Use `detect_changes({scope: "all"})` (MCP) or `node .gitnexus/run.cjs detect-changes --scope all --repo .` (CLI fallback). `partial: true` or `truncated: true` is not a clean check — a zero means unseen, not unaffected; re-run it. For regression review: `detect_changes({scope: "compare", base_ref: "main"})` or `node .gitnexus/run.cjs detect-changes --scope compare --base-ref "main" --repo .`.
- MUST warn on HIGH/CRITICAL `risk` pre-edit; never use `riskSharedAxes` to waive a HIGH/CRITICAL `risk` warning. Compare File/symbol: MCP File omits axes; Graph-RAG expands File.
- **MUST treat `risk: UNKNOWN` as unresolved, not as low.** An empty caller set is not evidence the symbol is unused — it can also mean the callers are not resolvable by the index (plain-object property access, dynamic dispatch, cross-language calls). `impact` pairs `UNKNOWN` with a `riskNote` saying so. Confirm with a text search before treating the symbol as safe to change or delete; do not proceed on the strength of a zero.
- **MUST use `query({search_query: "concept"})` for concepts/flows, `context({name: "symbolName"})` for a named symbol, or `impact` for blast radius, on read-only callers, dependencies, imports, or execution flow.** Graph first; text search only for empty/`UNKNOWN`/literals.
- For security review, `explain({target: "fileOrSymbol"})` lists taint findings (source→sink flows; needs `analyze --pdg`).

## Never Do

- NEVER edit a function, class, or method before MCP/CLI impact analysis.
- NEVER ignore HIGH or CRITICAL risk warnings from impact analysis, and never read `UNKNOWN` as an all-clear — it means the walk could not answer, which is the one verdict that requires confirming by other means.
- NEVER rename symbols with find-and-replace — use `rename` which understands the call graph.
- NEVER commit before MCP/CLI graph change analysis.

## Resources

| Resource | Use for |
| --- | --- |
| `gitnexus://repo/academic-writing-coach/context` | Codebase overview, check index freshness |
| `gitnexus://repo/academic-writing-coach/clusters` | All functional areas |
| `gitnexus://repo/academic-writing-coach/processes` | All execution flows |
| `gitnexus://repo/academic-writing-coach/process/{name}` | Step-by-step execution trace |

## CLI

| Task | Read this skill file |
| --- | --- |
| Understand architecture / "How does X work?" | `.claude/skills/gitnexus-exploring/SKILL.md` |
| Blast radius / "What breaks if I change X?" | `.claude/skills/gitnexus-impact-analysis/SKILL.md` |
| Trace bugs / "Why is X failing?" | `.claude/skills/gitnexus-debugging/SKILL.md` |
| Rename / extract / split / refactor | `.claude/skills/gitnexus-refactoring/SKILL.md` |
| Tools, resources, schema reference | `.claude/skills/gitnexus-guide/SKILL.md` |
| Index, status, clean, wiki CLI commands | `.claude/skills/gitnexus-cli/SKILL.md` |

<!-- gitnexus:end -->
