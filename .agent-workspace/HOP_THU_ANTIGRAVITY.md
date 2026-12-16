# HỘP THƯ CLAUDE ↔ ANTIGRAVITY

MAILBOX_STATE: WAITING_FOR_ANTIGRAVITY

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

## Báo cáo

(Antigravity thêm báo cáo bên dưới, mới nhất ở cuối.)
