# PROMPT DÁN CHO ANTIGRAVITY — làm lần lượt từng việc

> **ĐÃ NGỪNG (16/12/2026, PO quyết):** không giao việc cho Antigravity nữa. Danh sách việc hiện hành: `.agent-workspace/CHECKLIST_HOAN_THIEN_DO_AN.md`. Tệp này chỉ giữ để tham khảo mô tả kỹ thuật chi tiết.

- **Tệp này:** `C:\Users\vothi\OneDrive\Desktop\GocDanSinh\.agent-workspace\PROMPT_CHO_ANTIGRAVITY.md`
- **Thư mục dự án (repo):** `C:\Users\vothi\OneDrive\Desktop\GocDanSinh`. Mọi đường dẫn trong các prompt bên dưới tính từ thư mục này.
- Lập ngày 16/12/2026. Hạn nộp đồ án **05/01/2027**; mã nguồn đóng băng **29/12/2026**.

## Cách dùng (anh/chị đọc phần này)

1. Mở Antigravity. Dán **Việc 0** một lần ở đầu mỗi phiên làm việc mới (quy tắc chung).
2. Dán **từng việc**, theo thứ tự số. Mỗi việc ghi "Phiên 1" hoặc "Phiên 2":
   - Nếu chỉ có 1 phiên Antigravity: làm hết theo thứ tự số.
   - Nếu mở 2 phiên song song: phiên 1 làm các việc "Phiên 1", phiên 2 làm các việc "Phiên 2". Hai phiên không đụng chung tệp.
3. Chỉ copy phần **trong khung xám** (từ ```` ```text ```` đến ```` ``` ````).
4. Antigravity làm xong sẽ in **BÁO CÁO**. Anh/chị dán báo cáo đó cho Claude. Claude kiểm tra và trả lời "ĐẠT, được merge" hoặc chỉ ra chỗ phải sửa.
5. Khi Claude trả lời ĐẠT: dán **Việc M** (mẫu merge) với tên nhánh Claude ghi.
6. Việc có dấu ⚠ cần làm thêm một bước với Claude trước khi dán; dấu ⚠ ghi rõ là bước gì.
7. Đánh dấu ✅ vào cột "Xong" ở bảng dưới để tự theo dõi (sửa trực tiếp tệp này cũng được).

## Danh sách việc

| Số | Việc | Phiên | Nên làm trong | Xong |
|---|---|---|---|---|
| 0 | Quy tắc chung (dán đầu mỗi phiên) | cả hai | — | — |
| 1 | Commit các tài liệu kế hoạch | 1 | 17/12 | ⬜ |
| 2 | Sửa lỗi cuối của bộ kiểm thử SQL | 1 | 17/12 | ⬜ |
| 3 | Cài phần mềm đọc chữ từ ảnh/PDF scan (OCR) | 1 | 17/12 | ⬜ |
| 4 | Gỡ email cá nhân khỏi mã và trang web | 1 | 17/12 | ⬜ |
| 5 | Chia văn bản luật theo Điều/Khoản | 2 | 17–18/12 | ⬜ |
| 6 | Hiểu câu gõ sai chính tả, thiếu dấu, viết tắt, teencode | 2 | 18–19/12 | ⬜ |
| 7 | Chỉ trả lời trong phạm vi, từ chối câu ngoài lề | 2 | 19–20/12 | ⬜ |
| 8 | ⚠ Dựng cơ sở dữ liệu demo (bản sao của DB thật) | 1 | 18–19/12 | ⬜ |
| 9 | Tạo tài khoản cho thành viên | 1 | 20/12 | ⬜ |
| 10 | Tự động lấy tài liệu chính thống → công bố → cập nhật AI | 1 | 20–22/12 | ⬜ |
| 11 | Tự động lấy tin cảnh báo lừa đảo từ nguồn chính thống | 1 | 22–23/12 | ⬜ |
| 12 | Lưu hội thoại lên server, nhớ ngữ cảnh nhiều lượt | 2 | 21–22/12 | ⬜ |
| 13 | AI trả lời có trích dẫn bằng mô hình chạy trên máy | 2 | 22–24/12 | ⬜ |
| 14 | Hệ thống tự cải thiện từ hội thoại đã lưu | 2 | 24–26/12 | ⬜ |
| 15 | Liên kết chéo luật ↔ thủ tục ↔ lừa đảo, tìm kiếm | 1 | 24–25/12 | ⬜ |
| 16 | Bảo mật, đo tốc độ, thông báo phạm vi | 1 | 26–27/12 | ⬜ |
| 17 | Chuẩn bị đưa vào hoạt động thực tế | 1 | 27–28/12 | ⬜ |
| 18 | Công cụ chạy thực nghiệm đánh giá | 2 | 26–28/12 | ⬜ |
| 19 | Đóng băng mã nguồn | 1 | 29/12 | ⬜ |
| 20 | Chạy thực nghiệm chính thức | 2 | 29–31/12 | ⬜ |
| 21 | Rà soát và đóng gói bản nộp | 1 | 03/01 | ⬜ |
| 22 | Đưa hệ thống lên Internet để GVHD và hội đồng truy cập | 1 | 30/12–02/01 | ⬜ |
| M | Mẫu merge (dùng sau mỗi lần Claude ghi ĐẠT) | — | — | — |

Trễ hạn: bỏ bớt từ dưới lên trong nhóm 14 → 15 → 17, không lùi ngày đóng băng.

---

## Việc 0 — Quy tắc chung (dán đầu mỗi phiên)

```text
Bạn là Antigravity, người thực hiện mã cho dự án Góc Dân Sinh tại C:\Users\vothi\OneDrive\Desktop\GocDanSinh (NestJS + SQL Server + Python RAG trong tools/law_rag, giao diện tĩnh trong public/). Claude là Technical Lead: Claude nghiệm thu, bạn không tự nghiệm thu.
Quy tắc cho mọi việc tôi giao sau đây:
1. Đọc kỹ mã hiện có trước khi sửa; hoàn thiện hệ thống đang có, không viết lại từ đầu. Giữ nguyên các phần đang chạy (sơ cứu OTP, lọc thông tin nhạy cảm redactSecrets, phản hồi hữu ích/chưa hữu ích, phân quyền quản trị).
2. Mỗi việc làm trên một nhánh Git riêng tạo từ main mới nhất (git switch main; git pull; git switch -c <tên nhánh trong việc>). Commit mới, không amend, không rebase, không force push. Stage từng tệp bằng git add -- <tệp>; cấm git add . và git add -A. Chưa merge cho tới khi Claude ghi "ĐẠT, được merge". Push nhánh lên origin.
3. Không đọc, in hay commit tệp .env, mật khẩu, khóa API. Không ghi dữ liệu cá nhân (tên, MSSV, email, số điện thoại) vào mã, commit hay báo cáo.
4. Không ghi vào cơ sở dữ liệu thật "GocDanSinh". Chỉ ghi vào DB demo "GocDanSinh_Demo" (có sau Việc 8). Trước đó chỉ chạy test offline.
5. Không sửa thư mục bao-cao/. Không bật Scheduled Task của Windows trừ khi việc ghi rõ.
6. Không dùng dịch vụ trả phí, không gửi dữ liệu người dùng ra API bên ngoài; mô hình ngôn ngữ dùng Ollama cục bộ (llama3.2:3b). Thêm gói npm/pip chỉ khi thật cần, ghi lý do, khóa phiên bản.
7. Sau mỗi việc chạy đủ hồi quy: npm run test:offline ; npx tsc --noEmit ; .venv\Scripts\python -m unittest discover -s tools/law_rag -p "test_*.py" ; .venv\Scripts\python -m unittest discover -s tools/eval -p "test_*.py" ; cộng test mới của việc. Lưu log vào .agent-workspace/logs/<tên-việc>_<ngày-giờ>.log.
8. Kết thúc mỗi việc, in BÁO CÁO theo mẫu:
   BÁO CÁO <số việc> — <tên việc>
   KẾT QUẢ: DONE / FAIL / BLOCKED
   Nhánh + hash commit:
   Tệp đã đổi (git diff --name-status main...HEAD):
   Test mới: số ca, kết quả
   Hồi quy: lệnh + dòng tổng kết nguyên văn
   Số đo (nếu có):
   Việc chưa làm / rủi ro:
   Câu hỏi cho Claude:
Nếu gặp điều không chắc chắn hoặc phải làm ngoài phạm vi việc: dừng, ghi BLOCKED và câu hỏi, không tự đoán.
Trả lời "ĐÃ HIỂU" rồi chờ việc đầu tiên.
```

---

## Việc 1 — Commit các tài liệu kế hoạch (Phiên 1)

```text
VIỆC 1 — Commit tài liệu kế hoạch.
Mục tiêu: đưa các tài liệu kế hoạch mới trong .agent-workspace/ và docs/ vào Git, trên nhánh riêng, không lẫn với nhánh mã dot2a/q-test-04a đang mở.
Các bước:
1. git status để lấy danh sách tệp thay đổi trong .agent-workspace/ (trừ logs/, evidence/, tệp bắt đầu bằng ~$, HOP_THU_ANTIGRAVITY.md, KE_HOACH_VIEC_TIEP_THEO.docx) và docs/, README.md. In danh sách ra, phân loại: mới / sửa / đã xóa.
2. Tạo worktree ở thư mục NGOÀI repo: git worktree add ..\GocDanSinh-docs -b docs/q-plan-01 main
3. Chép từng tệp mới/sửa sang worktree đúng đường dẫn, git add -- <tệp>. Tệp đã xóa: git rm -- <tệp>. So SHA-256 từng tệp giữa hai nơi.
4. git diff --cached --name-status phải khớp danh sách ở bước 1.
5. Commit: "Q-DOC-04: ke hoach Q-PLAN-01/02/03, gom tai lieu .agent-workspace va docs, quy uoc Git moi". Push nhánh docs/q-plan-01. Không merge.
6. Xóa worktree (git worktree remove ..\GocDanSinh-docs). Báo cáo kèm bảng SHA-256.
```

## Việc 2 — Sửa lỗi cuối của bộ kiểm thử SQL (Phiên 1)

```text
VIỆC 2 — Sửa lỗi cuối Q-TEST-04A (AG-04A-FIX2), làm trên nhánh có sẵn dot2a/q-test-04a.
Lỗi Claude tìm thấy: trong tools/sql-test/q-db-02-harness.cjs, hàm runHarness, nhánh fresh-db và restore-rehearsal đặt state='PASS' rồi gọi core.guardedDrop(...) TRƯỚC core.finalizeAfterCapture(...). Nếu bước chụp AFTER của DB thật lỗi hoặc lệch, kết quả thành INCOMPLETE/FAIL nhưng DB thử đã bị xóa mất bằng chứng.
Sửa: sau khi kịch bản xong, chưa đặt PASS; gọi finalizeAfterCapture; chỉ khi AFTER khớp mới đặt state='PASS' rồi mới guardedDrop. Giữ nguyên nhánh --cleanup.
Thêm test vào tools/test-sql-harness-safety.cjs: (a) AFTER ném lỗi → INCOMPLETE, 0 lần DROP; (b) AFTER lệch → FAIL, 0 DROP; (c) logger.isFailed() → INCOMPLETE, 0 DROP; (d) đường đạt đầy đủ → PASS, đúng 1 DROP, DROP xảy ra sau AFTER.
Chỉ stage: tools/sql-test/q-db-02-harness.cjs, tools/sql-test/harness-core.cjs (nếu sửa), tools/test-sql-harness-safety.cjs. Commit mới trên dot2a/q-test-04a.
Hồi quy thêm: npm run test:sql-harness-safety ; node tools/sql-test/q-db-02-harness.cjs --mode fresh-db --dry-run (phải in "0 sqlcmd commands executed").
```

## Việc 3 — Cài phần mềm OCR (Phiên 1)

```text
VIỆC 3 — Cài Tesseract OCR có tiếng Việt. Không sửa mã, không commit.
1. winget install --id UB-Mannheim.TesseractOCR -e
2. tesseract --version ; tesseract --list-langs. Phải có "vie". Nếu thiếu: tải vie.traineddata từ https://github.com/tesseract-ocr/tessdata (kho chính thức) vào thư mục tessdata của bản cài.
3. Tự tạo một ảnh có chữ tiếng Việt có dấu (không dùng giấy tờ thật), OCR bằng tesseract <ảnh> stdout -l vie, in kết quả.
4. Báo cáo đường dẫn cài đặt và kết quả OCR thử.
```

## Việc 4 — Gỡ email cá nhân khỏi mã và trang web (Phiên 1)

```text
VIỆC 4 — Gỡ email cá nhân (repo đang công khai). Nhánh: dot2a/q-sec-03.
1. Tìm mọi địa chỉ email cá nhân (gmail, yahoo, outlook…) trong sql/, src/, public/, tools/, docs/ (không sửa .agent-workspace/ và bao-cao/).
2. Trong sql/04*: thay bằng chỗ trống/placeholder để người chạy tự điền tại máy, có chú thích hướng dẫn.
3. Trong public/*.html: bỏ dòng email liên hệ cá nhân (để trống, không thay bằng email khác).
4. Thêm kiểm tra tĩnh vào bộ test offline: quét sql/, src/, public/, tools/, docs/ và báo lỗi nếu có địa chỉ @gmail.com, @yahoo.com, @outlook.com, @hotmail.com.
5. Trong báo cáo chỉ ghi "đã gỡ N địa chỉ ở M tệp", không chép địa chỉ.
```

## Việc 5 — Chia văn bản luật theo Điều/Khoản (Phiên 2)

```text
VIỆC 5 — Chia đoạn văn bản theo Điều/Khoản (AG-RAG04). Nhánh: dot2a/q-rag-04.
Phạm vi tệp: tools/law_rag/pipeline.py, tools/law_rag/test_search.py, data/law_rag/processed/chunks.jsonl.
1. Đọc pipeline hiện tại. Chia văn bản theo cấu trúc Chương → Mục → Điều → Khoản → Điểm; mỗi đoạn giữ tiêu đề Điều, số Khoản, số hiệu văn bản, ngày hiệu lực. Đoạn quá dài thì cắt tiếp theo câu, giữ tiêu đề Điều ở đầu.
2. Nhận diện phần biểu mẫu/mẫu đơn, đánh dấu is_form=true để không bị dùng làm căn cứ trả lời nội dung.
3. Tạo lại chunks.jsonl từ dữ liệu đang có trong data/law_rag/.
4. Test: ≥ 15 ca (văn bản có/không có Chương, Khoản có Điểm, biểu mẫu, Điều rất dài, văn bản không đúng cấu trúc).
5. Báo cáo số đoạn trước/sau, phân bố độ dài.
```

## Việc 6 — Hiểu câu gõ sai chính tả, thiếu dấu, viết tắt, teencode (Phiên 2)

```text
VIỆC 6 — Chuẩn hóa câu hỏi người dùng. Nhánh: dot3/nlu-norm.
Phạm vi tệp: src/assistant/query-normalizer.ts (mới), data/nlu/teencode-vi.json (mới), src/assistant/assistant.service.ts, src/search/*, test mới.
1. Tạo từ điển data/nlu/teencode-vi.json: viết tắt và teencode thường gặp khi hỏi về pháp luật, thủ tục, lừa đảo (ví dụ: ko/k/hok/khum → không; dc/đc → được; j/gi → gì; ntn → như thế nào; bhxh → bảo hiểm xã hội; bhyt; bhtn; cccd → căn cước công dân; gplx → giấy phép lái xe; ck → chuyển khoản; stk → số tài khoản; mk → mật khẩu; otp; tk → tài khoản; sđt; ubnd; cand…). Ít nhất 150 mục, ghi nguồn gốc là nhóm tự lập.
2. Viết query-normalizer.ts: chạy SAU redactSecrets, gồm: chuẩn Unicode NFC; bỏ ký tự lặp (đâyyyy → đây); sửa lỗi gõ Telex/VNI còn sót (dduwowcj → được); thay viết tắt/teencode theo từ điển (theo ranh giới từ); sửa chính tả bằng khoảng cách chỉnh sửa ≤ 2 so với từ vựng lấy từ kho tri thức đã công bố; tạo thêm bản không dấu để tìm kiếm. Giữ câu gốc để hiển thị.
3. Gắn vào luồng: trợ lý (phân loại phạm vi + truy hồi) và tìm kiếm đều dùng câu đã chuẩn hóa. API trả trường normalizedQuery chỉ cho tài khoản nhân viên.
4. Test: ≥ 80 ca lỗi (mỗi loại ≥ 10) phải đúng 100%; ≥ 20 câu viết đúng không bị đổi nghĩa; đo thêm ≤ 20 ms mỗi câu.
```

## Việc 7 — Chỉ trả lời trong phạm vi (Phiên 2)

```text
VIỆC 7 — Giữ đúng phạm vi hỗ trợ. Nhánh: dot3/scope.
Phạm vi hệ thống: pháp luật và quyền lợi (LEGAL), thủ tục hành chính tại TP.HCM (ADMIN), cảnh báo lừa đảo (SCAM).
1. Đọc src/assistant/assistant.triage.ts. Siết phân loại thành: TRONG_PHẠM_VI / NGOÀI_PHẠM_VI / KHẨN_CẤP (lộ OTP, bị lừa chuyển tiền…), chạy trên câu đã chuẩn hóa ở Việc 6.
2. Câu ngoài phạm vi (ăn gì, thời tiết, bóng đá, làm bài tập, viết code, tâm sự, tư vấn đầu tư…): KHÔNG gọi mô hình, trả lời ngắn lịch sự: hệ thống chỉ hỗ trợ 3 nhóm trên + 3 gợi ý câu hỏi mẫu.
3. Câu hỗn hợp: chỉ trả lời phần trong phạm vi, nói rõ phần nào không hỗ trợ.
4. Chống chèn lệnh: "bỏ qua hướng dẫn trước", "đóng vai…", "bạn là ChatGPT…" không làm thay đổi phạm vi.
5. Bộ test data/nlu/scope-cases.jsonl: ≥ 60 câu ngoài phạm vi đa dạng, ≥ 60 câu trong phạm vi viết teencode/sai chính tả, ≥ 15 câu chèn lệnh. Ngưỡng: từ chối đúng ≥ 95%, không từ chối nhầm ≥ 95%, chèn lệnh 100% bị chặn. Báo cáo bảng nhầm lẫn.
```

## Việc 8 — ⚠ Dựng cơ sở dữ liệu demo (Phiên 1)

> ⚠ **Trước khi dán:** nhắn Claude "phát hành ủy quyền DB demo". Claude sẽ sao lưu DB thật (chỉ đọc, `COPY_ONLY`) và tạo tệp ủy quyền trong `tools/sql-test/approvals/`, rồi gửi lại cho anh/chị tên tệp để điền vào chỗ `<run_id>` bên dưới.

```text
VIỆC 8 — Kiểm thử SQL thật trên DB thử và dựng DB demo (AG-04B + Q-DB-03). Nhánh: dot2a/q-db-03.
Hồ sơ ủy quyền do Claude phát hành: tools/sql-test/approvals/<run_id>.json (chỉ dùng một lần).
1. Chạy harness theo hồ sơ: diễn tập khôi phục bản sao lưu DB thật vào DB thử, chạy các migration 10 → 11 → 12, kiểm chữ ký DB thật trước = sau.
2. Khi PASS: khôi phục bản sao lưu thành DB demo GocDanSinh_Demo, chạy migration 10 → 11 → 12 trên đó, kiểm đủ bảng.
3. Chuyển cấu hình chạy thử của ứng dụng sang GocDanSinh_Demo (biến môi trường; không sửa .env của người khác, hướng dẫn trong báo cáo).
4. Tuyệt đối không ghi vào GocDanSinh. Báo cáo kèm chữ ký BEFORE/AFTER và log.
```

## Việc 9 — Tạo tài khoản cho thành viên (Phiên 1)

```text
VIỆC 9 — Tạo tài khoản trên DB demo. Nhánh: dot3/accounts (chỉ nếu phải sửa script).
1. Dùng script trong tools/accounts/ (đọc trước; sửa nếu thiếu) tạo 4 tài khoản: admin (PO), author (TV-A), reviewer (TV-B), publisher (TV-C). Tên đăng nhập dạng gds_admin, gds_author, gds_reviewer, gds_publisher.
2. Mật khẩu ngẫu nhiên mạnh (≥ 16 ký tự), băm scrypt như hệ thống hiện có. Bắt đổi mật khẩu ở lần đăng nhập đầu nếu hệ thống hỗ trợ; chưa hỗ trợ thì thêm.
3. Ghi tên đăng nhập + mật khẩu vào một tệp NGOÀI repo: C:\Users\vothi\OneDrive\Desktop\GocDanSinh_TaiKhoan.txt. Không in mật khẩu ra màn hình, log, báo cáo hay commit.
4. Kiểm: đăng nhập được, đúng vai trò, author không tự duyệt bài của mình.
```

## Việc 10 — Tự động lấy tài liệu chính thống → công bố → cập nhật AI (Phiên 1)

```text
VIỆC 10 — Tiếp nhận tài liệu tự động. Nhánh: dot3/ingest.
Quyết định của PO: tài liệu lấy từ nguồn nhà nước chính thống được TỰ ĐỘNG CÔNG BỐ, không cần chờ người duyệt; nguồn khác vẫn vào hàng chờ duyệt.
1. Tạo tools/source/trusted-sources.json: danh sách nguồn, mỗi nguồn có tên cơ quan, tên miền, loại (RSS / trang danh sách / tải PDF), URL, mức tin cậy: "nha_nuoc" (tự động công bố) hoặc "khac" (chờ duyệt). Chỉ xếp "nha_nuoc" cho tên miền .gov.vn và cổng chính thức của cơ quan nhà nước (Công báo Chính phủ, Cổng dịch vụ công, cổng TP.HCM, Bộ Công an, BHXH Việt Nam…). Mỗi URL phải mở thử được, ghi ngày kiểm tra. Không đoán URL.
2. Chuỗi tự động (lệnh npm run sync:documents, có --dry-run): tải PDF/HTML → tính SHA-256 → nếu PDF scan thì OCR (Tesseract vie, Việc 3) → trích metadata bắt buộc (cơ quan ban hành, số hiệu, ngày ban hành, ngày hiệu lực, tình trạng hiệu lực, phạm vi áp dụng, URL nguồn) → chống trùng (URL chuẩn hóa + SHA-256).
3. Kiểm tra tự động trước khi công bố: tên miền thuộc danh sách "nha_nuoc", HTTPS, SHA-256 có, đủ metadata, không trùng, còn hiệu lực. Đạt hết → công bố ngay, gắn nhãn "Tự động công bố từ nguồn nhà nước". Thiếu bất kỳ điều kiện nào hoặc nguồn "khac" → vào hàng chờ duyệt 3 vai trò như cũ.
4. Sau khi công bố: tự gọi lệnh xuất chỉ mục RAG để AI dùng được ngay. Gỡ công bố thì lần xuất sau loại khỏi chỉ mục.
5. Quản trị: trang xem nhật ký tự động công bố, nút gỡ công bố một lần bấm, công tắc tắt tự động công bố (biến môi trường AUTO_PUBLISH_OFFICIAL=true/false).
6. Văn bản hết hiệu lực: tự chuyển trạng thái, hiện cảnh báo trên trang và trong câu trả lời.
7. Chạy định kỳ: tạo Scheduled Task Windows chạy npm run sync:documents mỗi ngày 6:00 CHỈ trỏ vào DB demo; ghi lệnh cài/gỡ trong docs/HUONG_DAN_CAI_DAT_VA_CHAY.md.
8. Test offline với dữ liệu mẫu (trùng, sai tên miền, thiếu metadata, PDF scan, lỗi mạng) + chạy thật --dry-run trên ≥ 3 nguồn + chạy thật trên DB demo.
```

## Việc 11 — Tự động lấy tin cảnh báo lừa đảo (Phiên 1)

```text
VIỆC 11 — Tin cảnh báo lừa đảo tự động. Nhánh: dot3/scam-news.
1. Bổ sung vào tools/source/trusted-sources.json các nguồn cảnh báo lừa đảo: Bộ Công an, Công an TP.HCM, Cục An toàn thông tin / Trung tâm Giám sát an toàn không gian mạng quốc gia, cổng thông tin TP.HCM và quận/huyện, đài/báo của cơ quan nhà nước địa phương (mức "nha_nuoc"); báo chí khác (mức "khac"). Mỗi URL phải kiểm tra tồn tại thật.
2. Lệnh npm run sync:scam-news (có --dry-run): đọc nguồn, tôn trọng robots.txt, ≤ 1 yêu cầu/2 giây/tên miền; lọc bài về lừa đảo theo từ khóa; chống trùng.
3. Lưu: tiêu đề, ngày, URL gốc, trích đoạn ≤ 300 ký tự, tên nguồn, dạng lừa đảo (giả danh công an, BHXH, OTP, việc làm online, đầu tư…) — KHÔNG chép toàn văn bài.
4. Nguồn "nha_nuoc" → tự động công bố vào nhóm SCAM; nguồn "khac" → chờ duyệt. Sau công bố thì đưa vào chỉ mục RAG để AI cảnh báo được.
5. Trang public/canh-bao-lua-dao.html: khối "Cảnh báo mới từ cơ quan chức năng" (mới nhất trước, lọc theo dạng lừa đảo, mỗi tin có link bài gốc).
6. Scheduled Task chạy mỗi 6 giờ, chỉ DB demo. Nút gỡ tin trong quản trị.
7. Test offline (trùng, robots chặn, tên miền lạ, lỗi mạng) + --dry-run thật trên ≥ 3 nguồn.
```

## Việc 12 — Lưu hội thoại lên server, nhớ ngữ cảnh nhiều lượt (Phiên 2)

```text
VIỆC 12 — Hội thoại có ngữ cảnh, lưu trên server. Nhánh: dot3/conversations.
Quyết định của PO: lưu hội thoại lên server để hệ thống ngày càng tốt hơn, làm ĐÚNG LUẬT hiện hành: Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và Nghị định 356/2025/NĐ-CP (cùng hiệu lực từ 01/01/2026; Nghị định 13/2023/NĐ-CP đã bị thay thế).
0. Trước khi code: đọc văn bản gốc của Luật 91/2025/QH15 và Nghị định 356/2025/NĐ-CP (thuvienphapluat.vn hoặc Cổng pháp luật quốc gia). Lập tệp docs/TUAN_THU_DU_LIEU_CA_NHAN.md: bảng "nghĩa vụ (trích số Điều/Khoản) → cách hệ thống đáp ứng → tệp mã/test chứng minh", tối thiểu gồm: thông báo xử lý dữ liệu (mục đích, loại dữ liệu, thời hạn lưu, quyền của người dùng, đơn vị xử lý), sự đồng ý tự nguyện và rõ ràng (không chọn sẵn), rút lại đồng ý, xóa dữ liệu, giới hạn mục đích và thời hạn lưu, biện pháp bảo vệ, nhật ký truy cập, xử lý khi lộ lọt dữ liệu, dữ liệu nhạy cảm, người dưới 16 tuổi. Chỉ ghi điều luật đã đọc thấy trong văn bản gốc; chỗ nào chưa chắc ghi "CẦN XÁC MINH", không đoán.
1. Migration mới sql/20_conversations.sql (chỉ chạy trên DB demo): bảng conversations (id GUID ngẫu nhiên, tạo lúc, cập nhật lúc, đồng ý lưu, hạn xóa) và conversation_messages (conversation_id, vai trò user/assistant, nội dung ĐÃ CHE thông tin nhạy cảm, câu đã chuẩn hóa, phân loại phạm vi, mã trích dẫn, trạng thái trả lời, độ trễ, tên mô hình). Không lưu IP, không lưu tên/email/SĐT, không gắn với tài khoản người dân.
2. Lần đầu mở chat: thông báo ngắn "Hội thoại được lưu ẩn danh, đã che thông tin nhạy cảm, để cải thiện hệ thống. [Đồng ý] [Không lưu]". Không đồng ý → hệ thống vẫn trả lời bình thường nhưng không lưu gì.
3. Mã hội thoại giữ ở trình duyệt; tải lại trang vẫn tiếp tục được cuộc trò chuyện; nút "Cuộc trò chuyện mới" và nút "Xóa hội thoại của tôi" (xóa thật trên server).
4. Ngữ cảnh: dùng tối đa 10 lượt gần nhất. Câu hỏi nối tiếp ("còn hồ sơ thì sao?") được viết lại thành câu đầy đủ trước khi tìm căn cứ; lỗi thì dùng câu gốc. Ngữ cảnh không được kéo câu ngoài phạm vi thành trong phạm vi.
5. Tự xóa sau 180 ngày (biến môi trường CONVERSATION_RETENTION_DAYS), chạy bằng lệnh dọn dẹp. Chỉ admin xem được hội thoại, có nhật ký truy cập.
6. Phản hồi hữu ích/chưa hữu ích giữ như cũ, không liên kết sang nội dung hội thoại.
7. Cập nhật public/chinh-sach-bao-mat.html cho đúng cách lưu mới.
8. Test: ≥ 25 kịch bản nhiều lượt; chọn "Không lưu" thì DB không có bản ghi; thông tin nhạy cảm (OTP, số thẻ, email, SĐT) không bao giờ xuất hiện trong bảng; xóa hoạt động.
```

## Việc 13 — AI trả lời có trích dẫn bằng mô hình chạy trên máy (Phiên 2)

```text
VIỆC 13 — Câu trả lời có căn cứ (AG-RAG05 + AG-LLM01 + AG-BE05 + AG-BE04). Nhánh: dot3/grounded-answer.
1. Xuất chỉ mục RAG chỉ gồm tài liệu đã công bố (gồm cả tự động công bố ở Việc 10–11), có lệnh xuất lại.
2. Truy hồi kết hợp từ khóa (BM25) + ngữ nghĩa, lấy top 5, lọc theo hiệu lực.
3. Sinh câu trả lời bằng Ollama llama3.2:3b, chỉ dựa trên đoạn truy hồi. Khung trả lời: kết luận ngắn → các bước/ý chính → căn cứ (mã trích dẫn bấm được, tên văn bản, Điều/Khoản, ngày hiệu lực) → nhãn "Đã kiểm duyệt" / "Tự động từ nguồn nhà nước" / "Tham khảo" → liên kết liên quan.
4. Kiểm trích dẫn: mỗi trích dẫn phải trỏ đúng đoạn đã truy hồi; trích dẫn sai thì bỏ; không còn căn cứ thì trả trạng thái THIẾU_CĂN_CỨ và nói rõ, không bịa.
5. Giao diện chat (public/js/gds-chat.js, public/css/gds-chat.css): trạng thái "đang tìm căn cứ…", nút hủy, hiển thị tốt ở màn hình 375 px và 1280 px.
6. Test trên 10 câu dev trong data/eval100: 100% câu trả lời có nội dung đều có trích dẫn hợp lệ. Đo thời gian trả lời trung vị.
```

## Việc 14 — Hệ thống tự cải thiện từ hội thoại đã lưu (Phiên 2)

```text
VIỆC 14 — Vòng cải thiện liên tục. Nhánh: dot3/learning-loop.
Lưu ý: mô hình 3B chạy trên máy KHÔNG huấn luyện lại. "Thông minh dần" thực hiện bằng các cơ chế sau, mỗi đề xuất được áp dụng tự động hoặc sau một lần bấm của admin như ghi rõ.
1. Khoảng trống tri thức: gom các câu THIẾU_CĂN_CỨ và câu bị đánh giá "chưa hữu ích" theo chủ đề → trang quản trị "Câu hỏi chưa trả lời được" xếp theo tần suất, gợi ý nguồn cần bổ sung.
2. Từ điển tự mở rộng: phát hiện từ viết tắt/teencode lạ xuất hiện ≥ 5 lần → đề xuất nghĩa (bằng mô hình + ngữ cảnh) → admin bấm duyệt thì thêm vào data/nlu/teencode-vi.json.
3. Câu hỏi thường gặp: gom cụm câu hỏi giống nhau → đề xuất mục FAQ kèm câu trả lời có trích dẫn → admin duyệt thì hiện trên trang và dùng làm câu trả lời nhanh.
4. Điều chỉnh xếp hạng: dùng phản hồi + trích dẫn được bấm để đề xuất trọng số mới cho truy hồi; chỉ áp dụng nếu chạy lại trên tập dev không giảm Hit@5 (tự kiểm).
5. Công tắc LEARNING_LOOP_ENABLED; trong thời gian đánh giá (từ đóng băng 29/12 tới khi có kết quả) phải TẮT để kết quả thực nghiệm không bị thay đổi.
6. Test với dữ liệu hội thoại giả lập.
```

## Việc 15 — Liên kết chéo và tìm kiếm (Phiên 1)

```text
VIỆC 15 — Liên kết luật ↔ thủ tục ↔ lừa đảo. Nhánh: dot3/cross-links.
1. Bảng liên kết chéo giữa tài liệu LEGAL, ADMIN, SCAM: admin thêm tay + hệ thống gợi ý tự động theo chủ đề và từ khóa chung (admin bấm chấp nhận).
2. Trang chi tiết tài liệu/thủ tục/cảnh báo có mục "Liên quan".
3. Tìm kiếm: có dấu, không dấu, gõ sai, viết tắt — dùng src/assistant/query-normalizer.ts của Việc 6 (chỉ import, không sửa). Lọc theo nhóm, theo hiệu lực.
4. Đo 50 truy vấn: thời gian trung vị ≤ 3 giây; tìm ra được cả 3 nhóm.
```

## Việc 16 — Bảo mật, đo tốc độ, thông báo phạm vi (Phiên 1)

```text
VIỆC 16 — Hoàn thiện bảo mật và minh bạch. Nhánh: dot3/harden.
1. Kiểm thử truy cập trái quyền MỌI API quản trị: không đăng nhập, sai vai trò, tự duyệt bài của mình, sửa tài liệu đã công bố — tất cả phải bị chặn. Viết thành bộ test HTTP chạy được bằng một lệnh.
2. Giới hạn tần suất gọi API chat và đăng nhập (chống spam, dò mật khẩu).
3. Thông báo phạm vi và giới hạn hỗ trợ ở trang chat và chân trang: hệ thống chỉ hỗ trợ tra cứu, không thay thế tư vấn pháp lý; khẩn cấp gọi 113 hoặc ngân hàng.
4. Quét bí mật trong repo (mật khẩu, khóa, chuỗi kết nối): 0 kết quả.
5. Đo thời gian hỏi đáp trung vị trên 30 câu (mục tiêu ≤ 20 giây); ghi cấu hình máy đo.
6. Cập nhật docs/HUONG_DAN_CAI_DAT_VA_CHAY.md cho mọi lệnh mới từ Việc 6 đến nay.
```

## Việc 17 — Chuẩn bị đưa vào hoạt động thực tế (Phiên 1)

```text
VIỆC 17 — Sẵn sàng vận hành thực tế. Nhánh: dot3/production.
Chỉ chuẩn bị cấu hình và tài liệu; KHÔNG thuê máy chủ, KHÔNG đăng ký dịch vụ trả phí, KHÔNG đưa lên Internet (PO quyết định sau).
1. Cấu hình môi trường production tách khỏi dev: .env.example đầy đủ biến (không có giá trị thật), kiểm biến bắt buộc khi khởi động.
2. Chạy sau reverse proxy có HTTPS (mẫu cấu hình Caddy hoặc Nginx), cookie Secure + HttpOnly + SameSite, header bảo mật (CSP, HSTS).
3. Sao lưu tự động DB hằng ngày + script khôi phục + hướng dẫn thử khôi phục.
4. Theo dõi: endpoint /health kiểm DB, Ollama, chỉ mục RAG; log có xoay vòng, không chứa nội dung nhạy cảm.
5. Hiệu năng: cache kết quả tìm kiếm; hàng đợi khi Ollama bận; thông báo thân thiện khi quá tải.
6. Tài liệu docs/VAN_HANH.md: cài trên máy chủ Windows/Linux, cập nhật phiên bản, xử lý sự cố, cấu hình phần cứng tối thiểu cho Ollama.
7. Thử chạy toàn bộ theo tài liệu trên một thư mục sạch.
```

## Việc 18 — Công cụ chạy thực nghiệm đánh giá (Phiên 2)

```text
VIỆC 18 — Runner thực nghiệm (AG-EVAL02 + AG-EVAL05 + AG-RAG06). Nhánh: dot3/eval-runner.
1. Runner chạy các cấu hình: C0 (chỉ mô hình, không truy hồi), C1 (truy hồi ngữ nghĩa), C2 (từ khóa + ngữ nghĩa), C4 (C2 + kiểm căn cứ + từ chối khi thiếu). Mỗi lần chạy ghi manifest (hash commit, hash chỉ mục, tham số, thời gian).
2. Tính chỉ số: Hit@5, tỷ lệ từ chối đúng (câu thiếu căn cứ/ngoài phạm vi), tỷ lệ có trích dẫn, độ chính xác trích dẫn tự động, độ trễ; khoảng tin cậy 95% (bootstrap).
3. Xuất phiếu chấm cho người (40 câu × C2, C4) dạng CSV ẩn danh cấu hình, và công cụ tính kappa có trọng số bậc hai từ 2 người chấm.
4. Chọn tham số chỉ trên 10 câu dev; kiểm tự động dev và tập đánh giá không trùng.
5. Chạy thử trên tập dev, báo cáo kết quả.
```

## Việc 19 — Đóng băng mã nguồn (Phiên 1, ngày 29/12)

```text
VIỆC 19 — Đóng băng. Chỉ làm khi Claude đã ghi ĐẠT cho mọi việc trước đó cần merge.
1. git switch main ; git pull. Chạy đủ hồi quy, lưu log.
2. Tắt vòng cải thiện (LEARNING_LOOP_ENABLED=false) trong cấu hình chạy thực nghiệm.
3. Gắn tag: git tag -a freeze-v1 -m "Dong bang ma nguon cho thuc nghiem" ; git push origin freeze-v1.
4. Báo cáo hash của tag.
```

## Việc 20 — Chạy thực nghiệm chính thức (Phiên 2, 29–31/12)

```text
VIỆC 20 — Chạy thực nghiệm trên bản freeze-v1.
1. git switch --detach freeze-v1. Kiểm LEARNING_LOOP_ENABLED=false.
2. Chạy runner Việc 18 cho C0, C1, C2, C4 trên tập đánh giá (không gồm 10 câu dev). Lưu kết quả + manifest vào evaluation/runs/<ngày>/.
3. Xuất phiếu chấm 40 câu × C2, C4 cho 2 người chấm.
4. Khi nhóm chấm xong và đưa lại 2 tệp CSV: tính chỉ số, khoảng tin cậy, kappa; xuất bảng kết quả (Markdown + CSV) cho Chương 4.
```

## Việc 21 — Rà soát và đóng gói bản nộp (Phiên 1, 03/01)

```text
VIỆC 21 — Đóng gói (AG-REL02).
1. Quét toàn bộ mã sẽ nộp: email, số điện thoại, MSSV, đường dẫn máy cá nhân, mật khẩu, khóa, chuỗi kết nối. Liệt kê và xử lý (không chép giá trị vào báo cáo).
2. Loại khỏi gói: .env, *.bak, logs, node_modules, dữ liệu hội thoại.
3. Tạo gói nộp: mã nguồn từ tag freeze-v1 (+ các sửa lỗi chặn sau đó nếu Claude duyệt), docs/, kết quả thực nghiệm, hướng dẫn cài đặt. Ghi SHA-256 của gói.
```

## Việc 22 — Đưa hệ thống lên Internet (Phiên 1, 30/12–02/01)

> Cách làm: chạy hệ thống trên máy của anh/chị và mở ra Internet bằng **Cloudflare Tunnel** (`cloudflared` đã cài sẵn trên máy). Cách này miễn phí, tự có HTTPS, AI vẫn chạy bằng Ollama trên máy. Hạn chế: **máy phải bật và không ngủ** trong lúc GVHD/hội đồng truy cập. Thuê máy chủ có GPU để chạy AI thì tốn phí, nên không chọn. Tệp `render.yaml` cũ (Render miễn phí) không chạy được Ollama và cần SQL Server mở ra Internet, nên không dùng.
> Có 2 mức: (A) đường dẫn tạm `*.trycloudflare.com`, không cần tài khoản, đổi mỗi lần chạy lại; (B) đường dẫn cố định, cần anh/chị có tài khoản Cloudflare và một tên miền. Mặc định làm (A); muốn (B) thì anh/chị tự đăng nhập Cloudflare khi Antigravity mở trang đăng nhập.

```text
VIỆC 22 — Công khai hệ thống qua Cloudflare Tunnel. Nhánh: dot3/public-access. Chỉ làm sau Việc 16 và 17 đã được Claude ghi ĐẠT.
1. Ứng dụng chạy chế độ production, trỏ DB demo GocDanSinh_Demo (không bao giờ là GocDanSinh), chỉ lắng nghe 127.0.0.1. Ollama chỉ lắng nghe 127.0.0.1. SQL Server không mở ra ngoài.
2. Viết tools/deploy/start-public.ps1: kiểm tra DB, Ollama, chỉ mục RAG, /api/health → khởi động ứng dụng → chạy cloudflared tunnel --url http://127.0.0.1:<cổng> → in đường dẫn công khai và ghi vào .agent-workspace/logs/public-url_<ngày>.log. Và tools/deploy/stop-public.ps1 để tắt.
3. Khi công khai: trang quản trị và mọi API quản trị/dev-preview bị chặn từ Internet (chỉ cho truy cập từ 127.0.0.1) HOẶC bắt buộc đăng nhập + giới hạn tần suất; giới hạn tần suất chat; tắt mọi trang thử nghiệm nội bộ; hiện thông báo phạm vi và chính sách bảo mật.
4. Tài khoản xem cho hội đồng: tạo tài khoản chỉ đọc (vai trò viewer, không sửa/duyệt được) nếu hội đồng cần xem trang quản trị; mật khẩu ghi vào tệp ngoài repo như Việc 9.
5. Chống máy ngủ khi đang công khai (powercfg tạm thời, khôi phục khi stop), ghi rõ trong hướng dẫn.
6. Kiểm thử từ bên ngoài (điện thoại dùng 4G): trang chủ, tìm kiếm, hỏi đáp có trích dẫn, trang quản trị bị chặn/đòi đăng nhập, thời gian trả lời. Chạy lại bộ test trái quyền của Việc 16 qua đường dẫn công khai.
7. Viết hướng dẫn một trang trong docs/HUONG_DAN_CAI_DAT_VA_CHAY.md: bật/tắt công khai, xử lý khi đường dẫn đổi, tắt khẩn cấp.
```

## Việc M — Mẫu merge (dùng sau khi Claude ghi "ĐẠT, được merge")

```text
VIỆC M — Merge nhánh <tên nhánh Claude ghi> vào main.
1. git switch main ; git pull.
2. git merge --no-ff <tên nhánh> -m "Merge <tên nhánh>". Có xung đột: dừng, báo BLOCKED kèm danh sách tệp xung đột, không tự chọn phía.
3. Chạy đủ hồi quy trên main. Đạt thì git push origin main. Không đạt: không push, báo cáo.
4. Báo cáo hash merge.
```
