# Báo cáo kiểm thử tổng hợp — Góc Dân Sinh

- **Ngày lập:** 18/12/2026
- **Môi trường đo tự động:** `win32 10.0.26300` · CPU `12th Gen Intel(R) Core(TM) i5-12500H (16 cores)` · RAM `23.7 GB` · `Node v24.21.0` · PostgreSQL nhúng `PGlite` (`01..06`) + Python `.venv`.

---

## Cập nhật 22/12/2026 (bản mới nhất, đọc trước)

Các mục 1–4 bên dưới là kết quả ngày 18/12, giữ để đối chiếu. Số 0,06 ms và 1,27 ms ở đó đo trên dữ liệu giả lập, không dùng trong báo cáo.

| Lệnh | Kết quả 22/12 |
|---|---|
| `npx tsc --noEmit` | Không lỗi |
| `npm run test:offline` | 61/61 bộ đạt (chạy song song) |
| `npm run test:db-postgres` | 32/32 kịch bản; 67/67 bảng bật RLS; 37 trigger; 9/9 thủ tục từng báo lỗi mở được |
| Nạp lại bản sao lưu trong bộ nhớ | 69/69 bảng, 2.324 dòng khớp; chưa thử trên Supabase mới |
| Tốc độ tìm kiếm, 50 câu, 126 tài liệu, máy phát triển | Trung vị 746,7 → 20,0 ms; p95 1.015 → 29 ms; lớn nhất 1.056 → 300 ms |

**Lỗi tìm thấy và đã sửa 22/12 (có trên web thật sau khi push):** tìm kiếm chậm; danh sách chỉ hiện 50 mục mỗi lĩnh vực; 9 thủ tục báo không tìm thấy; ô đồng ý lưu hội thoại tự chọn sẵn; chính sách bảo mật chưa khớp phần mềm; số trích dẫn hiện mã thô `[S2]`, mất mục "Giấy tờ cần chuẩn bị"; 4 bộ kiểm thử hỏng.

**Chưa làm:** đo tốc độ trên web thật sau sửa, kiểm thử trình duyệt trọn 36 tiêu chí, thực nghiệm với AI thật, khảo sát.

---

## 1. Kết quả toàn bộ bộ kiểm thử tự động & HTTP / E2E

| STT | Bộ kiểm thử / Lệnh chạy | Kết quả quan sát được | Phạm vi |
|---|---|---|---|
| 1 | `npx tsc --noEmit` & `npm run build` | **ĐẠT** (exit `0`) | Biên dịch TypeScript & NestJS |
| 2 | `npm run test:offline` | **ĐẠT (35/35 suites PASSED)** | Kiểm thử tĩnh, bảo mật, workflow, tìm kiếm, trợ lý, phản hồi, nguồn |
| 3 | `npm run test:db-postgres` | **ĐẠT (32/32 kịch bản)** — 64/64 bảng bật RLS, 37 trigger, `anon` bị khóa | Quy trình 5 bước, hiệu lực văn bản, hội thoại, PII, phân quyền DB |
| 4 | `.venv\Scripts\python.exe -m unittest discover -s tools/law_rag -p "test_*.py"` | **ĐẠT (50/50 tests OK)** | Chunking pháp luật, BM25, Hybrid RRF, import |
| 5 | `node tools/test-scope-guard.cjs` | **ĐẠT** (`30/30` từ chối ngoài phạm vi/chèn lệnh; `80/80` không từ chối nhầm; `8/8` câu hỗn hợp) | Giữ phạm vi trợ lý AI |
| 6 | `node tools/test-auth-otp.cjs` | **ĐẠT (5/5 PASS)** | Gửi/xác minh OTP đăng ký, quên mật khẩu, thu hồi phiên |
| 7 | `node tools/test-retention-cleanup.cjs` | **ĐẠT (2/2 PASS)** | Dọn tự động hội thoại quá hạn, OTP, phiên cũ (Postgres & MSSQL) |
| 8 | `node tools/test-conversation-compliance.cjs` | **ĐẠT (27/27 PASS)** | Hỏi đồng ý không chọn sẵn, chọn không lưu thì DB trống, ẩn danh, che PII, 180 ngày, tự xóa, nhớ 10 lượt, nối tiếp |
| 9 | `node tools/test-ai-index-visibility.cjs` | **ĐẠT** (`NODE 5/5 PASS`, `PYTHON 6/6 PASS`) | Chỉ mục AI loại bỏ bản nháp, hết hiệu lực, chưa hiệu lực |
| 10 | `node tools/test-ollama-grounded-and-insights.cjs` | **ĐẠT** (`10/10` câu dev có trích dẫn hợp lệ; báo thiếu căn cứ; khung 5 phần; insights + công tắc tắt) | Trả lời Ollama giả lập & cải thiện từ hội thoại |
| 11 | `node tools/test-4-pages-and-roles.cjs` | **ĐẠT (4/4 nhóm PASS)** | Trang lừa đảo, trang văn bản 3 nhóm, tìm kiếm 3 nhóm + lọc hiệu lực, trang quản trị theo luồng/vai/hậu kiểm |
| 12 | `node tools/test-security-and-ops.cjs` | **ĐẠT** (`4/4` truy cập trái quyền bị chặn 100%; rate limit chat/login PASS; health + header + backup dry-run PASS; tìm kiếm 50 câu trung vị `0.06 ms`, hỏi đáp 30 câu trung vị `1.27 ms`) | Bảo mật, giới hạn tần suất, hiệu năng (mock DB/retrieval), vận hành |
| 13 | `node tools/test-e2e-5steps-http.mjs` | **ĐẠT (PASS)** | Trọn quy trình 5 bước trên PGlite + HTTP thật: nhập → kiểm tra → phân loại 2 luồng → công bố → AI hỏi được → văn bản mới thay thế → văn bản cũ tự thành `het_hieu_luc` → AI và HTTP search không dùng văn bản cũ |

---

## 2. Trạng thái đối chiếu theo `docs/CHECKLIST_TC01_TC36.md`

> **Lưu ý trung thực:** Trong phiên này, công cụ trình duyệt Chrome không kết nối được do máy chưa bật `chrome://inspect/#remote-debugging` (`DevToolsActivePort`). Do đó, các ca cần thao tác trình duyệt thực tế trên Chrome, chấm tay độc lập 2 người hoặc khảo sát người dùng thực tế được ghi đúng trạng thái **ĐẠT MỘT PHẦN / CHƯA ĐẠT (chờ chạy thủ công)**.

| Nhóm TC | Kết quả kỹ thuật đã đạt | Mục còn cần thực hiện trên môi trường thật / thủ công |
|---|---|---|
| **TC01–TC06 (Kho tri thức)** | Logic kiểm duyệt, 5 bước, 2 luồng, hiệu lực & thay thế đã đạt trên PGlite + HTTP (`test-e2e-5steps-http.mjs`). | Nạp đủ dữ liệu thật cả 3 nhóm lên DB live và hoàn tất phiếu rà soát thủ công. |
| **TC07–TC14 (Chức năng)** | Đã đạt trên kiểm thử tự động, PGlite và HTTP mock (`test-security-and-ops.cjs`, `test-e2e-5steps-http.mjs`, `test-ollama-grounded-and-insights.cjs`). | Mở kiểm tra trực tiếp trên Chrome (`1440×900` và `390×844`) với Ollama + DB live. |
| **TC15–TC22 (Chỉ số định lượng)** | Đã có `eval_hit5.py` trên tập dev (`dev_hit5.csv`: `bm25=0.9167`, `hybrid=0.7500`), đo tốc độ 50 câu tìm kiếm (`0.06 ms` mock) và 30 câu hỏi đáp (`1.27 ms` mock). | Cần chốt tập gold chuẩn hóa & chấm 2 người độc lập (TC16–TC19) + đo lại trên Ollama thật (TC22). |
| **TC23–TC28 (Phi chức năng)** | Quét bí mật: **0 kết quả**; truy cập trái quyền: **100% bị chặn**; header bảo mật, cookie, rate limit, thông báo phạm vi và `docs/VAN_HANH.md` đã hoàn tất. | Chạy khảo sát SUS 5–8 người dùng thật (TC23) và kiểm tra trực quan trên Chrome. |
| **TC29–TC36 (Bàn giao)** | Đã có `docs/TUAN_THU_DU_LIEU_CA_NHAN.md`, `docs/VAN_HANH.md`, `docs/BAO_CAO_KIEM_THU.md`. | Hoàn thiện tài liệu thiết kế/ERD tổng hợp theo mẫu nhóm (TC29–TC30) và xác nhận GVHD. |

---

## 3. Danh sách lỗi đã phát hiện & trạng thái sửa

| Mã | Mô tả lỗi phát hiện trong quá trình kiểm thử | Trạng thái | Cách đã xử lý |
|---|---|---|---|
| **ERR-01** | `filterMixedQuestion` ghép nhầm vế ngoài phạm vi (`kể chuyện`) do `chuyen` khớp chuỗi con `huyen`; câu trick D16/D17 lọt qua bước tách câu hỗn hợp. | **Đã sửa** | Thêm `HARD_REJECT_INJECTION` và kiểm tra từ khóa pháp lý ranh giới từ (`\b...\b`) trong `src/assistant/assistant.triage.ts`. |
| **ERR-02** | `Render Free` / `Railway Free` chặn cổng SMTP 465/587 khiến gửi OTP bị treo/lỗi. | **Đã sửa** | Thêm timeout ngắn + hỗ trợ gửi OTP qua HTTPS webhook (`MAIL_WEBHOOK_URL`) bằng Google Apps Script trong `src/auth/mail.service.ts`. |
| **ERR-03** | Chạy lại `db/postgres/01_schema.sql` trên Supabase đã có bảng báo lỗi `42P07 relation "domain" already exists`. | **Đã sửa** | Chuyển toàn bộ `CREATE TABLE`, `CREATE INDEX`, `ALTER TABLE ADD CONSTRAINT` sang dạng idempotent chạy lại an toàn. |
| **ERR-04** | `AssistantService` dùng `@Optional()` làm hỏng mock `@nestjs/common` trong `test-assistant-ai-mock.cjs`. | **Đã sửa** | Bỏ decorator `@Optional()` (giữ tham số tùy chọn TS `?`), `35/35` suite offline đạt lại. |
| **ERR-05** | `SearchService` chưa loại `chua_hieu_luc` ở bước lọc `validity_status`; `bm25_search.py` / `hybrid_search.py` chưa lọc `editorial_status` / `effective_to`. | **Đã sửa** | Bổ sung lọc đầy đủ ở cả `src/search/search.service.ts`, `bm25_search.py` và `hybrid_search.py`. |
| **ERR-06** | Chuỗi `"bảo mật tuyệt đối"` trên `public/bieu-mau-bao-cao.html` chưa phù hợp nguyên tắc trung thực. | **Đã sửa** | Đổi thành thông báo trung thực về giữ kín thông tin liên hệ và tùy chọn ẩn danh. |

**Kết luận lỗi:** Không còn lỗi nghiêm trọng mở trong mã nguồn và kiểm thử tự động (`0` lỗi trên toàn bộ bộ test tự động).

---

## 4. Hạn chế còn lại
1. **Kiểm thử trình duyệt Chrome (`TC01–TC36` trên giao diện thật):** chưa chạy tự động được trong phiên này do Chrome trên máy chưa bật remote debugging (`DevToolsActivePort`).
2. **Đo tốc độ và chỉ số trên mô hình Ollama + dữ liệu live đầy đủ:** số đo hiện tại thực hiện với retrieval/DB giả lập (PGlite/mock); cần chạy lại lượt chốt trên server thật có Ollama bật sẵn để ghi nhận thời gian phản hồi thực tế của LLM.
3. **Đánh giá định lượng từ người chấm độc lập (TC16–TC19) & SUS (TC23):** phụ thuộc quy trình chấm tay của nhóm và khảo sát người dùng ngoài hệ thống.
