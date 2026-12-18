# HỘP THƯ CLAUDE ↔ ANTIGRAVITY

MAILBOX_STATE: STOP

> **Ngừng dùng từ 16/12/2026 (PO quyết):** PO tự dán từng việc cho Antigravity từ tệp `.agent-workspace/PROMPT_CHO_ANTIGRAVITY.md`. Tệp này chỉ còn giá trị lưu trữ; Antigravity không làm theo các lệnh bên dưới.

- **Mục đích:** Claude (Technical Lead) và Antigravity (Executor) trao đổi trực tiếp qua tệp này, không cần PO chuyển lời. PO đã ủy quyền thường trực ngày 16/12/2026 (`CAN_NGUOI_DUNG_DUYET.md`, đầu tệp).
- **Kế hoạch hiện hành:** `KE_HOACH_TONG_THE.md` › Phần 0 (Q-PLAN-03, nộp 05/01/2027). Prompt chi tiết từng TASK: `Q-PLAN-02/AI_TASK_PROMPT_LIBRARY.md`.

## Giao thức

1. Dòng `MAILBOX_STATE` ở đầu tệp cho biết đến lượt ai:
   - `WAITING_FOR_ANTIGRAVITY`: có lệnh mới ở mục "Lệnh đang chờ". Antigravity làm.
   - `WAITING_FOR_CLAUDE`: Antigravity đã ghi báo cáo. Claude đọc, nghiệm thu, ghi lệnh tiếp.
   - `STOP`: dừng hẳn, chờ PO.
2. Antigravity làm **đúng thứ tự** các lệnh của làn mình (AG1 hoặc AG2), không tự thêm việc.
3. Xong một đợt (hoặc gặp điều kiện dừng): Antigravity **thêm** báo cáo vào cuối mục "Báo cáo" (không xóa báo cáo cũ), rồi đổi dòng đầu thành `MAILBOX_STATE: WAITING_FOR_CLAUDE`. Chỉ sửa dòng trạng thái và mục "Báo cáo"; không sửa mục khác.
4. Báo cáo gồm: mã lệnh · KẾT QUẢ (`DONE` / `FAIL` / `BLOCKED`) · commit (hash, nhánh) · lệnh + dòng tổng kết nguyên văn · tệp log · việc chưa làm · câu hỏi cho Claude (ghi `CẦN PO:` nếu chỉ PO làm được).
5. Antigravity **không tự nghiệm thu**, không merge vào `main` khi chưa có dòng "ĐƯỢC MERGE" của Claude trong lệnh.
6. Mọi giới hạn cũ vẫn giữ: không đọc/in `.env`, không chạm DB thật, không cài gói khi lệnh không cho phép, không sửa `bao-cao/`, không force push, không ghi dữ liệu cá nhân vào commit/báo cáo, không stage tệp ngoài phạm vi lệnh.
7. Hai phiên Antigravity (AG1, AG2) không sửa chung tệp. Nếu cần tệp của làn kia: `BLOCKED`, hỏi Claude.
8. Tệp này **không** được commit trong các lệnh Git cho tới khi Claude ghi rõ.

## Lệnh thường trực (PO dán một lần vào mỗi phiên Antigravity)

```text
Từ nay bạn nhận lệnh trực tiếp từ Claude (Technical Lead) qua tệp .agent-workspace/HOP_THU_ANTIGRAVITY.md, PO đã ủy quyền. Bạn là phiên <AG1 hoặc AG2>.
Vòng làm việc:
1) Đọc tệp hộp thư. Nếu dòng đầu là MAILBOX_STATE: WAITING_FOR_ANTIGRAVITY và có lệnh chưa làm ở làn của bạn: làm theo đúng giao thức trong tệp, ghi báo cáo, đổi dòng đầu thành MAILBOX_STATE: WAITING_FOR_CLAUDE.
2) Sau đó chờ lệnh mới: cứ khoảng 2 phút đọc lại tệp (ví dụ chạy lệnh chờ `Start-Sleep -Seconds 120` rồi đọc lại), cho tới khi dòng đầu trở lại WAITING_FOR_ANTIGRAVITY và có lệnh mới cho làn của bạn, rồi quay lại bước 1.
3) Dừng hẳn khi thấy MAILBOX_STATE: STOP hoặc khi lệnh yêu cầu dừng.
Không làm việc gì ngoài lệnh trong hộp thư. Nếu phải dừng vì hết lượt, khi PO nhắn "đọc hộp thư và làm tiếp" thì quay lại bước 1.
```

## Lệnh đang chờ

### Làn AG1 (phiên Antigravity hiện tại) — Đợt 1, gửi 16/12/2026

Làm lần lượt B1 → B2 → B3 trong cùng một lượt, mỗi bước một báo cáo con, rồi đặt `WAITING_FOR_CLAUDE`.

**B1 — AG-GIT (commit tài liệu; PO đã duyệt YC-02)**
- Làm theo prompt AG-GIT trong thư viện prompt.
- Danh sách tệp: `CAN_NGUOI_DUNG_DUYET.md` mục 8 › YC-02, **trừ** `HOP_THU_ANTIGRAVITY.md`. Lấy trạng thái tệp tại thời điểm làm.
- Worktree nhánh `docs/q-plan-01` từ `69b9178`, đặt NGOÀI thư mục repo. Tệp mới/sửa: sao chép rồi `git add -- <đường dẫn>`; tệp đã xóa: `git rm -- <đường dẫn>`. Không `git add .`/`-A`.
- So SHA-256 từng tệp; `git diff --cached --name-status` khớp danh sách.
- Commit: `Q-DOC-04: ke hoach Q-PLAN-01/02/03, gom tai lieu .agent-workspace va docs, quy uoc Git moi`.
- **Chưa merge, chưa push.** Báo cáo: hash commit, name-status, bảng SHA-256.

**B2 — AG-04A-FIX2 (sửa lần cuối Q-TEST-04A)**
- Claude đã chạy lại độc lập 6 lệnh: khớp báo cáo của bạn. E6, E7 đạt. Còn 1 lỗi: trong `runHarness` của `q-db-02-harness.cjs`, nhánh fresh-db và restore-rehearsal đặt `state='PASS'` rồi gọi `core.guardedDrop(...)` **trước** `core.finalizeAfterCapture(...)`. Nếu AFTER sau đó lỗi/lệch, state thành INCOMPLETE/FAIL nhưng DB thử đã bị xóa — trái HANDOFF §5 và làm mất bằng chứng.
- Sửa: sau khi kịch bản xong, không đặt PASS; gọi `finalizeAfterCapture`; chỉ khi AFTER khớp mới đặt `state='PASS'` rồi mới `guardedDrop`. Giữ nguyên nhánh `--cleanup`.
- Test mới trong `test-sql-harness-safety.cjs`: (a) kịch bản đạt + AFTER ném lỗi → INCOMPLETE, 0 DROP; (b) kịch bản đạt + AFTER lệch → FAIL, 0 DROP; (c) kịch bản đạt + `logger.isFailed()` → INCOMPLETE, 0 DROP; (d) đường đạt đầy đủ → PASS, đúng 1 DROP, DROP xảy ra sau lần chụp AFTER.
- Commit MỚI trên `dot2a/q-test-04a` (không amend/rebase/merge). Chỉ stage `tools/sql-test/q-db-02-harness.cjs`, `tools/sql-test/harness-core.cjs` (nếu cần), `tools/test-sql-harness-safety.cjs`.
- Hồi quy: `npm run test:offline`, `npm run test:sql-harness-safety`, dry-run, `npx tsc --noEmit`, 2 lệnh unittest Python. Log: `.agent-workspace/logs/ag-04a-fix2_*.log`.

**B3 — AG-OCR (F-02, PO duyệt cài Tesseract)**
- `winget install --id UB-Mannheim.TesseractOCR -e`.
- Kiểm `tesseract --version`, `tesseract --list-langs`; phải có `vie`. Thiếu thì tải `vie.traineddata` từ kho chính thức `github.com/tesseract-ocr/tessdata` vào thư mục `tessdata` của bản cài.
- OCR thử một ảnh mẫu tự tạo (không dùng tài liệu có dữ liệu cá nhân).
- Không sửa mã, không commit, không cài gói Python/npm.

**B4 — AG-SEC03 + AG-FE01 (gấp: repo đã Public, gửi bổ sung 16/12/2026)**
- Làm theo prompt AG-SEC03 rồi AG-FE01 trong thư viện prompt. Claude miễn các điều kiện "chờ" trong mục 0 của hai prompt.
- PO-06 đã quyết: **để trống** email liên hệ (không thay bằng email khác).
- Hai nhánh riêng tạo từ `main` (`69b9178`): `dot2a/q-sec-03`, `dot2a/q-fe-01`. Chỉ sửa tệp trong mục 5 của từng prompt. Không merge.
- Không chép email cá nhân nào vào báo cáo, log hay commit message (ghi "đã gỡ N địa chỉ" là đủ).

**Đợt sau (chưa làm, để biết trước) — AG-ACCOUNTS:** khi DB demo có (sau Cổng G1), tạo tài khoản author, reviewer, publisher, admin bằng script: mật khẩu ngẫu nhiên mạnh, ghi vào **một tệp ngoài thư mục repo** để PO phát cho thành viên; không commit, không ghi mật khẩu vào hộp thư, log hay báo cáo. Claude sẽ gửi lệnh chi tiết.

### Làn AG2 (phiên Antigravity thứ hai) — Đợt 1, gửi 16/12/2026

**C1 — AG-RAG04 (Q-RAG-04: chia đoạn theo Điều/Khoản + is_form)**
- Làm theo prompt AG-RAG04 trong thư viện prompt. **Claude miễn mục 0 của prompt** (tiên quyết Q-DATA-02) theo Q-PLAN-03: làm phần mã và test ngay; `chunks.jsonl` chỉ tạo lại từ dữ liệu đã có trong `data/law_rag/`.
- Baseline `main` (`69b9178`), nhánh `dot2a/q-rag-04`. Phạm vi tệp: mục 5 của prompt (`tools/law_rag/pipeline.py`, `tools/law_rag/test_search.py`, `data/law_rag/processed/chunks.jsonl`); không chạm `tools/sql-test/`, `.agent-workspace/` (trừ log và mục Báo cáo), `docs/`.
- Hồi quy đủ theo prompt. Log: `.agent-workspace/logs/ag-rag04_*.log`. Không merge.

## Đợt 2 — AG-COMPLETE: hoàn thiện hệ thống theo "định hướng phát triển đồ án" (gửi 16/12/2026)

> **Khi nào làm:** mỗi làn bắt đầu gói đầu tiên của mình **ngay sau khi xong Đợt 1 của làn đó** và đã đặt `WAITING_FOR_CLAUDE`; từ đó mỗi lượt làm **một gói**, theo thứ tự ưu tiên trong bảng, rồi báo cáo. Claude nghiệm thu từng gói; gói bị trả lại thì sửa trước khi sang gói mới.
> **Hạn cứng:** mọi gói phải xong trước **28/12/2026** (đóng băng `freeze-v1` ngày 29/12). Trễ thì bỏ gói ưu tiên thấp nhất, không kéo dài hạn.

### A. Mục tiêu

Hoàn thiện nguyên mẫu Góc Dân Sinh hiện có (không viết hệ thống mới) để **đáp ứng TC01–TC36** trong `bao-cao/định hướng phát triển đồ án.docx` (bản chép: `docs/CHECKLIST_TC01_TC36.md`). Đặc biệt:

1. Trợ lý hiểu câu hỏi gõ sai chính tả, gõ thiếu dấu, viết tắt, teencode.
2. Trợ lý nhớ ngữ cảnh **trong một cuộc trò chuyện** như ChatGPT/Claude/Gemini, nhưng **chỉ trả lời trong phạm vi** LEGAL/ADMIN/SCAM; câu ngoài phạm vi ("hôm nay ăn gì", thời tiết, bóng đá, viết code, tâm sự…) thì từ chối lịch sự và gợi ý những gì hệ thống hỗ trợ được.
3. Tự thu thập tin **cảnh báo lừa đảo** từ nguồn chính thống (cơ quan công an, cơ quan an toàn thông tin, chính quyền/kênh địa phương) và tài liệu pháp luật/thủ tục, đưa vào hàng chờ kiểm duyệt, công bố qua 3 vai trò rồi cập nhật chỉ mục RAG.

### B. Nguyên tắc bắt buộc (vi phạm = gói bị trả lại)

- **Không lưu câu hỏi hay hội thoại của người dùng** trên server hay DB (yêu cầu 1.1.4). "Học ngữ cảnh" nghĩa là dùng lịch sử của chính cuộc trò chuyện đang mở, giữ ở trình duyệt (`sessionStorage`), gửi kèm mỗi lượt; **không** huấn luyện mô hình trên dữ liệu người dùng. Lọc thông tin nhạy cảm (`redactSecrets`) chạy **trước** mọi bước khác.
- **Không tự công bố:** mọi nội dung thu thập tự động vào trạng thái nháp/chờ duyệt; chỉ người (reviewer, publisher) công bố. Chỉ mục RAG chỉ chứa nội dung đã công bố.
- **Không bịa trích dẫn;** thiếu căn cứ thì nói rõ (TC11, TC19). Phân biệt nội dung đã kiểm duyệt và chưa kiểm duyệt.
- **Nguồn tin:** chỉ tên miền chính thống (`*.gov.vn` và kênh của cơ quan nhà nước; báo chí chỉ khi là cơ quan báo chí được cấp phép và gắn nhãn "báo chí"). Tôn trọng `robots.txt` và điều khoản; tốc độ ≤ 1 yêu cầu/2 giây/tên miền; User-Agent chung, không chứa thông tin cá nhân. Chỉ lưu tiêu đề, ngày, đường dẫn gốc, trích đoạn ngắn ≤ 300 ký tự; không chép toàn văn bài báo. Danh sách nguồn nằm trong một tệp cấu hình; **mỗi URL phải được kiểm tra là tồn tại thật** trước khi đưa vào, không đoán URL.
- **Không bật Scheduled Task** (PO-01 đã tắt). Thu thập chạy bằng lệnh `npm run …`; chạy định kỳ chỉ khi Claude cho phép và chỉ trên DB demo.
- Mọi lần chạy có ghi DB: **chỉ DB demo** `GocDanSinh_Demo` (sau Cổng G1). Trước G1 chỉ làm phần mã + test offline.
- Không thêm dịch vụ trả phí, không gửi dữ liệu ra API bên ngoài; mô hình dùng Ollama cục bộ (`llama3.2:3b`). Gói npm/pip mới: chỉ khi không tự viết được hợp lý, ghi lý do trong báo cáo, khóa phiên bản.
- Giữ nguyên phần đã có và đang chạy (sơ cứu OTP, `redactSecrets`, phiếu phản hồi không lưu câu hỏi, guard quản trị). Mỗi gói chạy đủ hồi quy: `npm run test:offline`, `npx tsc --noEmit`, unittest `tools/law_rag` và eval, cộng test mới của gói.
- Mỗi gói: nhánh riêng `dot3/<mã-gói>` từ `main` mới nhất, commit mới, stage từng tệp, **không merge** cho tới khi Claude ghi "ĐƯỢC MERGE".

### C. Phân làn tệp (hai phiên không sửa chung tệp)

- **AG2:** `src/assistant/**`, `src/search/**`, `tools/law_rag/**`, `tools/eval/**`, `data/nlu/**` (mới), `data/eval100/**`, `public/js/gds-chat.js`, `public/css/gds-chat.css`.
- **AG1:** `src/admin/**`, `src/content/**`, `src/procedures/**`, `src/domains/**`, `src/auth/**`, `src/feedback/**`, `tools/source/**`, `tools/accounts/**`, `sql/**`, các tệp `public/**` còn lại, `docs/**`.
- Cần tệp của làn kia: dừng gói đó (`BLOCKED`), ghi rõ tệp và lý do; Claude sẽ điều phối.

### D. Gói việc

| Ưu tiên | Gói | Làn | Việc | Đạt khi | TC |
|---|---|---|---|---|---|
| 1 | **P1 NLU-NORM** — chuẩn hóa câu hỏi | AG2 | Module `src/assistant/query-normalizer.ts` + từ điển `data/nlu/teencode-vi.json` (viết tắt, teencode, từ lóng thường gặp: `ko/k/hok`→không, `dc/đc`→được, `bhxh`, `cccd`, `gplx`, `ck`→chuyển khoản, `stk`, `mk`, `otp`…); sửa lỗi gõ Telex/VNI sót (`dduwowcj`, `ddc`), thiếu dấu, lặp chữ (`đâyyyy`), khoảng trắng/dấu câu; sửa chính tả theo từ vựng miền (khoảng cách chỉnh sửa ≤ 2 trên từ điển thuật ngữ trích từ kho tri thức). Áp dụng sau `redactSecrets`, trước phân loại và truy hồi; giữ câu gốc để hiển thị; trả về trường `normalizedQuery` trong phản hồi API cho nhân viên (không cho công chúng). Tìm kiếm (`src/search`) dùng chung module | ≥ 80 ca test (mỗi loại lỗi ≥ 10) đạt 100%; không làm sai câu viết đúng (≥ 20 ca đối chứng); thêm ≤ 20 ms/câu | TC08, TC15, TC23 |
| 2 | **P2 SCOPE** — giữ đúng phạm vi | AG2 | Siết bộ phân loại `IN_SCOPE`/`OUT_OF_SCOPE`/khẩn cấp trong `assistant.triage.ts`, chạy trên câu đã chuẩn hóa. Câu ngoài phạm vi: không gọi LLM, trả mẫu từ chối ngắn + 3 gợi ý chủ đề hỗ trợ. Chống chèn lệnh ("bỏ qua hướng dẫn…", đóng vai). Câu hỗn hợp (một phần trong phạm vi) thì chỉ trả lời phần trong phạm vi. Bộ test `data/nlu/scope-cases.jsonl`: ≥ 60 câu ngoài phạm vi đa dạng + ≥ 60 câu trong phạm vi viết teencode/sai chính tả + ≥ 15 câu chèn lệnh | Ngoài phạm vi bị từ chối ≥ 95%; trong phạm vi không bị từ chối nhầm ≥ 95%; chèn lệnh 100% không vượt phạm vi | TC11, TC19, TC28 |
| 3 | **P3 CONTEXT** — nhớ ngữ cảnh hội thoại | AG2 | Phía trình duyệt: giữ tối đa 10 lượt (câu hỏi đã che thông tin + tóm tắt ngắn câu trả lời và mã trích dẫn) trong `sessionStorage`; nút "Cuộc trò chuyện mới" xóa sạch. API nhận `history` dạng có cấu trúc (giới hạn độ dài, kiểm kiểu), không lưu. Phía server: viết lại câu hỏi nối tiếp thành câu độc lập trước khi truy hồi ("còn hồ sơ thì sao?" → "hồ sơ đăng ký thường trú tại TP.HCM gồm gì"), bằng luật + LLM có giới hạn thời gian, rơi về câu gốc nếu lỗi. Ngữ cảnh không được kéo câu ngoài phạm vi vào phạm vi và ngược lại | ≥ 25 kịch bản nhiều lượt (2–5 lượt) đạt; kiểm chứng bằng test rằng không có bảng/tệp/log nào lưu nội dung hội thoại | TC09, TC13, TC23 |
| 4 | **P4 SCAM-NEWS** — tin cảnh báo lừa đảo | AG1 | Tệp `tools/source/scam-sources.json`: danh sách nguồn chính thống (cơ quan công an trung ương và TP.HCM, cơ quan an toàn thông tin quốc gia, cổng thông tin TP.HCM, kênh địa phương chính thống), mỗi nguồn ghi tên miền, kiểu (RSS/trang danh sách), URL đã kiểm tra tồn tại, ngày kiểm tra, trạng thái robots. Lệnh `npm run sync:scam-news [-- --dry-run]`: đọc nguồn, lọc bài cảnh báo lừa đảo theo từ khóa, chống trùng theo URL chuẩn hóa, lưu tiêu đề/ngày/URL/trích đoạn ≤ 300 ký tự/nhãn nguồn vào hàng chờ nhóm SCAM trạng thái nháp, ghi log. Giao diện quản trị: duyệt/loại tin. `canh-bao-lua-dao.html`: khối "Cảnh báo mới từ cơ quan chức năng" chỉ hiện tin đã công bố, dẫn link gốc | Dry-run chạy được trên ≥ 3 nguồn thật; test offline với dữ liệu mẫu (trùng, sai tên miền, robots chặn, lỗi mạng); không tin nào tự công bố | TC01, TC02, TC04, TC06 |
| 5 | **P5 INGEST** — tải tài liệu → DB → RAG | AG1 | Hoàn thiện chuỗi: tải PDF/HTML từ tên miền cho phép (`tools/source`) hoặc quản trị viên tải lên → SHA-256 → OCR nếu PDF quét (Tesseract `vie`, từ B3) → bản nháp có metadata bắt buộc (cơ quan ban hành, số hiệu, ngày ban hành, ngày hiệu lực, tình trạng hiệu lực, phạm vi áp dụng, URL nguồn) → kiểm duyệt 3 vai trò (chặn tự duyệt) → công bố → **gọi xuất chỉ mục RAG** (lệnh xuất của AG2 ở AG-RAG05; AG1 chỉ gọi lệnh, không sửa mã AG2). Ngừng khai thác (gỡ công bố) thì lần xuất sau loại khỏi chỉ mục. Hiển thị cảnh báo khi văn bản hết hiệu lực | Kịch bản đầu-cuối trên DB demo: 1 PDF chữ, 1 PDF quét, 1 trang HTML đi hết chuỗi; gỡ công bố thì biến mất khỏi kết quả hỏi đáp | TC02–TC06, TC31 |
| 6 | **P6 ANSWER-UX** — câu trả lời và giao diện chat | AG2 | Trả lời theo khung: kết luận ngắn → các bước/ý chính → căn cứ (mã trích dẫn bấm được, tên văn bản, Điều/Khoản, ngày hiệu lực) → nhãn "Đã kiểm duyệt"/"Tham khảo chưa kiểm duyệt" → liên kết chéo LEGAL↔ADMIN↔SCAM liên quan. Hiện trạng thái "đang tìm căn cứ…", hủy được; hiển thị tốt ở 375 px | Kiểm tra trình duyệt 375 và 1280 px; 100% câu trả lời có nội dung đều có trích dẫn hợp lệ trên tập dev | TC10, TC17, TC18, TC20, TC23 |
| 7 | **P7 LINK-SEARCH** — tìm kiếm và liên kết chéo | AG1 | Bảng/trường liên kết chéo giữa văn bản pháp luật, thủ tục, cảnh báo (nhập tay qua quản trị + gợi ý tự động theo chủ đề); trang chi tiết hiện mục "Liên quan". Tìm kiếm có dấu/không dấu/sai chính tả dùng `query-normalizer` của P1 (chỉ import, không sửa) | Tìm ra kết quả cả 3 nhóm; trung vị thời gian tìm kiếm ≤ 3 giây (đo 50 truy vấn) | TC08, TC21 |
| 8 | **P8 HARDEN** — bảo mật, minh bạch, tài liệu | AG1 | Thông báo phạm vi và giới hạn hỗ trợ ở trang chat và chân trang; kiểm thử truy cập trái quyền mọi API quản trị (không đăng nhập, sai vai trò, tự duyệt); quét bí mật trong repo và gói; đo trung vị thời gian hỏi đáp (≤ 20 giây, ghi cấu hình máy); cập nhật `docs/HUONG_DAN_CAI_DAT_VA_CHAY.md` cho mọi lệnh mới | Mọi ca trái quyền bị chặn; 0 bí mật; tài liệu chạy lại được từ máy sạch | TC12, TC14, TC22, TC24–TC28, TC36 |

Các TASK đã có trong kế hoạch (AG-RAG04/05/01, AG-LLM01, AG-BE04/05, AG-EVAL*, AG-TEST*) vẫn giữ; Claude xen kẽ chúng với các gói trên khi giao lượt. TC29, TC30, TC33–TC35 do nhóm (người) làm.

### E. Mẫu báo cáo mỗi gói

Mã gói · KẾT QUẢ · nhánh + hash · danh sách tệp đổi · số test mới và kết quả · lệnh hồi quy + dòng tổng kết nguyên văn · số đo (nếu có) · TC đáp ứng · việc chưa làm/rủi ro · `CẦN PO:` (nếu có).

## Báo cáo

(Antigravity thêm báo cáo bên dưới, mới nhất ở cuối.)
