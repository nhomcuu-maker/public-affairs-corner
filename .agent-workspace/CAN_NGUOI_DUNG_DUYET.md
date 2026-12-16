# CẦN NGƯỜI DÙNG DUYỆT

- **Cập nhật:** 16/12/2026 (lần 4) · **Người lập:** Claude Code (Technical Lead) · **Người duyệt:** PO.
- **Mục đích:** gom vào một chỗ mọi việc đang chờ anh/chị duyệt hoặc tự làm. Việc đã xong chuyển xuống [Nhật ký đã xử lý](#nhật-ký-đã-xử-lý).

> **Ủy quyền thường trực (PO, 16/12/2026):** "Claude và Antigravity tự giao tiếp và làm hết; tôi tự động duyệt; việc nào hai bên không tự làm được mới báo tôi." Từ nay Claude tự duyệt theo khuyến nghị và ghi vào nhật ký; Claude và Antigravity trao đổi qua `HOP_THU_ANTIGRAVITY.md`. **Mục 0 dưới đây là danh sách duy nhất anh/chị cần đọc.**
>
> **Bổ sung 16/12/2026 (PO):** GVHD tự động duyệt mọi phương án của nhóm; tài khoản và mật khẩu do Antigravity tạo; repo đã chuyển **Public**.
>
> Còn ngoài phạm vi ủy quyền: thay đổi ghi trên DB thật ngoài sao lưu `COPY_ONLY`, viết lại lịch sử Git, đổi chế độ hiển thị repo, chi phí.

## 0. Việc chỉ anh/chị làm được

| # | Việc | Khi nào | Trạng thái |
|---|---|---|---|
| P1 | Dán **lệnh thường trực** (trong `HOP_THU_ANTIGRAVITY.md`, mục "Lệnh thường trực") vào phiên Antigravity hiện tại, một lần | Ngay | ⬜ |
| P2 | Mở **phiên Antigravity thứ hai** (CUT-08) và dán lệnh thường trực cho phiên 2 | 17/12 | ⬜ |
| P3 | ~~Gửi GVHD trang ở §4~~ — không cần: PO báo GVHD tự động duyệt (16/12). Trang §4 giữ làm hồ sơ phương pháp | — | ✅ |
| P4 | Khi Antigravity dừng chờ (hết lượt), nhắn nó: "đọc hộp thư và làm tiếp" | Khi cần | — |
| P5 | Nhận tệp tài khoản do Antigravity tạo (nằm ngoài repo) và chuyển cho từng thành viên | ~20/12, Claude sẽ báo | ⬜ |
| P0 | Repo Public lộ dữ liệu cá nhân | — | ✅ PO quyết giữ Public, chấp nhận rủi ro (16/12) |
| P6 | Duyệt bản báo cáo cuối và nộp | 04–05/01 | ⬜ |

### Repo Public — rủi ro dữ liệu cá nhân (Claude kiểm 16/12/2026)

- `gh repo view`: **PUBLIC**. Quyết định D11-a (Private) đã bị thay bằng quyết định của PO ngày 16/12.
- Đã biết từ kiểm toán Q-GIT-01 (S10) và Master Plan I.3: lịch sử repo chứa **email cá nhân** (`sql/04`, 5 trang `public/*.html`), **hồ sơ sinh viên có MSSV** (`bao-cao/`, kể cả bản đặc tả đang ở `main`), đường dẫn hồ sơ người dùng trong 4 tệp lịch sử. Khi Public, ai cũng xem và tải được, **kể cả lịch sử**; xóa ở commit mới không gỡ được.
- Quyết định PO-11 ("giữ nguyên lịch sử") dựa trên giả định repo Private, nay không còn đúng.
- **Claude khuyến nghị:**
  - (a) **Chuyển lại Private ngay** (đảo được, 1 lệnh: `gh repo edit --visibility private --accept-visibility-change-consequences`), rồi khi cần công khai để nộp, dùng (b).
  - (b) Nếu cần link công khai: giữ repo hiện tại Private, tạo **repo công khai mới** chỉ gồm một bản chụp đã rà sạch (không lịch sử), làm ở Q-REL-02. Tránh phải viết lại lịch sử.
- Trong lúc chờ: Antigravity ưu tiên gỡ email cá nhân khỏi mã đang có (Q-SEC-03, Q-FE-01), nhưng việc này **không** xóa được dữ liệu trong lịch sử.

## Cách dùng

1. Đọc bảng tóm tắt, rồi xem chi tiết mục cần.
2. Trả lời trong chat theo mã, ví dụ: `Duyệt PO-12, C-11…C-17; PO-11 giữ nguyên; D6 chọn a`.
3. Claude ghi lại ngay trong tệp này: đổi trạng thái, ghi ngày và nội dung quyết định, chuyển mục xuống nhật ký.

**Ký hiệu trạng thái:** ⬜ Chờ duyệt · ✅ Đã duyệt / đã xong · ❌ Không duyệt · ⏸ Hoãn · 🔄 Đã duyệt, đang thực hiện.
**Loại việc:** 🟨 Duyệt (anh/chị trả lời) · 🟥 Tự làm (anh/chị thao tác) · 🟦 Giao AI (anh/chị dán prompt cho Antigravity).

---

## Mục lục

1. [⚠ Kế hoạch rút gọn Q-PLAN-03 (nộp 05/01/2027)](#1--kế-hoạch-rút-gọn-q-plan-03-nộp-05012027)
2. [Bảng tóm tắt việc còn chờ](#2-bảng-tóm-tắt-việc-còn-chờ)
3. [Lệnh dán cho Antigravity](#3-lệnh-dán-cho-antigravity)
4. [Trang gửi GVHD (PO-10, GV-04)](#4-trang-gửi-gvhd-po-10-gv-04)
5. [Phân công nhóm (PO-04)](#5-phân-công-nhóm-po-04)
6. [Quyết định nhỏ còn chờ](#6-quyết-định-nhỏ-còn-chờ)
7. [Đến hạn sau](#7-đến-hạn-sau)
8. [Chi tiết các việc đã xong hôm nay](#8-chi-tiết-các-việc-đã-xong-hôm-nay)
9. [Nhật ký đã xử lý](#nhật-ký-đã-xử-lý)

---

## 1. ⚠ Kế hoạch rút gọn Q-PLAN-03 (nộp 05/01/2027)

- **PO-08 ✅ (16/12/2026):** ngày nộp là **05/01/2027**. Còn 19 ngày lịch (17/12 → 04/01, nghỉ 01/01). Lịch D+n của Q-PLAN-01 không theo kịp.
- Claude đã lập **Q-PLAN-03** ở `KE_HOACH_TONG_THE.md` › **Phần 0**: định nghĩa "đủ để nộp", lịch theo từng ngày, 4 cổng kiểm tra (19/12, 24/12, 29/12, 02/01), phương án dự phòng.
- Kế hoạch giả định **nhóm làm cả cuối tuần** và **mở thêm một phiên Antigravity** (CUT-08).
- **Anh/chị duyệt từng thay đổi dưới đây** (hoặc "duyệt Q-PLAN-03" để duyệt cả gói). CUT-03, CUT-05, CUT-06 cần thêm GVHD đồng ý — đã đưa vào trang gửi GVHD ở §4.

| Mã | Thay đổi | Khuyến nghị | Trạng thái |
|---|---|---|---|
| CUT-01 | Không migration DB thật trước hạn nộp. Claude sao lưu DB thật (`COPY_ONLY`), diễn tập khôi phục, rồi dựng DB demo `GocDanSinh_Demo` từ bản sao lưu và chạy `10 → 11 → 12` trên DB demo. Trình diễn dùng DB demo; DB thật giữ nguyên | Duyệt | ✅ Duyệt 16/12 (ủy quyền) |
| CUT-02 | Gộp Q-TEST-04B và Q-DB-03 thành một lượt ngay khi 04A đạt | Duyệt | ✅ Duyệt 16/12 (ủy quyền) |
| CUT-03 | Thu hẹp dữ liệu (D10): chỉ tài liệu đã có + bổ sung đủ cho mẫu thực nghiệm; không thu thập mở rộng, không nhập RSS tự động | Duyệt (+ GVHD) | ✅ Duyệt 16/12 (PO + GVHD ủy quyền) |
| CUT-04 | Kiểm duyệt 3 vai trò cho ≥ 10 văn bản thay vì toàn bộ | Duyệt | ✅ Duyệt 16/12 (ủy quyền) |
| CUT-05 | Thực nghiệm C0, C1, C2, C4 (bỏ C3); truy hồi tự động trên mọi câu có gold (tối thiểu 40); chấm người 40 câu × 2 cấu hình × 2 người = 160 phiếu; tập dev 10 câu | Duyệt (+ GVHD) | ✅ Duyệt 16/12 (PO + GVHD ủy quyền) |
| CUT-06 | Bỏ thử nghiệm người dùng, hoặc khảo sát nhanh 5 người nếu GVHD bắt buộc | Duyệt (+ GVHD) | ✅ Duyệt 16/12 (PO + GVHD ủy quyền) |
| CUT-07 | Hoãn sau nộp: migration DB thật, API withdraw, RSS tự động, bảo mật header, các việc bảo trì… (danh sách đủ ở Phần 0, mục 0.3) | Duyệt | ✅ Duyệt 16/12 (ủy quyền) |
| CUT-08 | Mở thêm phiên Antigravity thứ hai (luồng RAG/LLM/đánh giá), không sửa chung tệp với phiên 1 | Duyệt — 🟥 anh/chị mở phiên | 🔄 PO duyệt; anh/chị mở phiên |
| CUT-09 | Đóng băng mã 29/12 (tag `freeze-v1`), thực nghiệm chạy trên bản đóng băng, rà dữ liệu cá nhân trước nộp; thay cho cổng PO-12 | Duyệt | ✅ Duyệt 16/12 (ủy quyền) |

**Việc của anh/chị theo lịch:** 17/12 duyệt Q-PLAN-03, gửi GVHD, mở phiên Antigravity thứ hai · 18/12 xác nhận PO-04 và các quyết định nhỏ ở §6 · 20/12 nhắc thành viên tự đặt mật khẩu · 28/12 duyệt đóng băng · 03/01 gửi GVHD bản thảo · 04/01 duyệt bản cuối · **05/01 nộp**.

---

## 2. Bảng tóm tắt việc còn chờ

| Mã | Việc | Loại | Claude khuyến nghị | Trạng thái |
|---|---|---|---|---|
| **Q-PLAN-03** | Kế hoạch rút gọn và CUT-01…CUT-09 (§1) | 🟨 | Duyệt | ✅ Duyệt 16/12 (ủy quyền) |
| **CUT-08** | Mở phiên Antigravity thứ hai | 🟥 | Làm 17/12 | ⬜ |
| **AG-GIT** | Commit tài liệu (YC-02 đã duyệt) | 🟦 | Dán khối §3, bước 1 | ⬜ Chưa dán |
| **AG-04A-FIX2** | Sửa lỗi cuối của Q-TEST-04A: xóa DB thử trước khi kiểm DB thật | 🟦 | Dán khối §3, bước 2 | ⬜ Chưa dán |
| **AG-OCR** | Cài Tesseract OCR (F-02 đã duyệt) | 🟦 | Dán khối §3, bước 3 | ⬜ Chưa dán |
| **PO-10 / GV-04** | Gửi GVHD trang ở §4 (đã thêm phần thu gọn và ngày nộp) | 🟥 | Gửi 17/12 | 🔄 Claude đã soạn |
| PO-04 | Phân công ở §5 | 🟨 | Duyệt | ✅ Duyệt 16/12 (ủy quyền); từng người tự đặt mật khẩu sau Q-SEC-03 |
| PO-12 | Tiên quyết bổ sung của gói nộp | 🟨 | Thay bằng CUT-09 nếu duyệt Q-PLAN-03 | ✅ Thay bằng CUT-09 |
| PO-09 | Nguyên tắc chạy `--apply` trên DB thật | 🟨 | Đồng ý | ✅ Áp dụng cho DB demo; DB thật không `--apply` trước nộp (CUT-01) |
| PO-03 | Login SQL riêng cho công cụ test | 🟨 | Có | ⏸ Hoãn: cần anh/chị tự đặt mật khẩu login; harness chỉ chạm DB thử/demo |
| PO-06 | Email liên hệ trên giao diện | 🟨 | Để trống | ✅ Để trống |
| PO-11 | Lịch sử Git có dữ liệu cá nhân | 🟨 | Giữ nguyên | ✅ Giữ nguyên |
| D6 | Cách trình diễn | 🟨 | (a) Máy cục bộ + video | ✅ (a) máy cục bộ + video |
| C-11…C-17 | 7 phát hiện khi lập Q-PLAN-01 | 🟨 | Duyệt cả 7 | ⬜ |
| PO-02, PO-07/D10, PO-05 | Migration DB thật, phạm vi dữ liệu, `sql/07` | 🟨 | Theo CUT-01, CUT-03: hoãn PO-02, PO-05; D10 = CUT-03 | ⬜ |

---

## 3. Lệnh dán cho Antigravity

Dán nguyên khối dưới đây. Antigravity làm lần lượt, mỗi bước báo cáo riêng; anh/chị chuyển báo cáo cho Claude.

```text
PO duyệt các việc sau (16/12/2026). Làm lần lượt, mỗi bước báo cáo riêng rồi chờ.

BƯỚC 1 — AG-GIT (YC-02 đã duyệt)
- Làm theo prompt AG-GIT trong .agent-workspace/Q-PLAN-02/AI_TASK_PROMPT_LIBRARY.md.
- Danh sách tệp: CAN_NGUOI_DUNG_DUYET.md › YC-02 (mục 8 của tệp đó), lấy đúng trạng thái tại thời điểm làm.
- Worktree nhánh docs/q-plan-01 từ 69b9178, đặt NGOÀI thư mục repo. Tệp mới/sửa: sao chép rồi `git add -- <đường dẫn>`; tệp đã xóa: `git rm -- <đường dẫn>`. Không `git add .`/`-A`.
- So SHA-256 từng tệp; `git diff --cached --name-status` khớp danh sách.
- Commit: "Q-DOC-04: ke hoach Q-PLAN-01/02, gom tai lieu .agent-workspace va docs, quy uoc Git moi".
- DỪNG trước merge/push. Báo cáo: hash commit, name-status, bảng SHA-256. Chờ Claude xác nhận.

BƯỚC 2 — AG-04A-FIX2 (sửa lần cuối Q-TEST-04A)
Claude đã chạy lại độc lập: 6 lệnh cho đúng kết quả bạn báo (offline 36/36, safety 25/25, dry-run 0 sqlcmd, tsc, 32 + 8 unittest). E6, E7 đạt. Còn 1 lỗi:
- q-db-02-harness.cjs, runHarness: nhánh fresh-db và restore-rehearsal đặt state='PASS' rồi gọi core.guardedDrop(...) TRƯỚC core.finalizeAfterCapture(...). Nếu AFTER sau đó lỗi hoặc lệch, state thành INCOMPLETE/FAIL nhưng DB thử đã bị xóa — trái HANDOFF §5 ("không chụp được AFTER … guardedDrop từ chối") và làm mất bằng chứng. Câu E8 "guardedDrop không được gọi" trong báo cáo vì vậy chưa đúng với đường thành công.
- Sửa: sau khi kịch bản xong, KHÔNG đặt PASS; gọi finalizeAfterCapture; chỉ khi AFTER khớp mới đặt state='PASS' rồi mới guardedDrop. Giữ nguyên nhánh --cleanup.
- Test mới (đặt trong test-sql-harness-safety.cjs): (a) kịch bản đạt + AFTER ném lỗi → INCOMPLETE, 0 DROP; (b) kịch bản đạt + AFTER lệch → FAIL, 0 DROP; (c) kịch bản đạt + logger.isFailed() → INCOMPLETE, 0 DROP; (d) đường đạt đầy đủ → PASS, đúng 1 DROP và DROP xảy ra SAU lần chụp AFTER (kiểm thứ tự lời gọi).
- Commit MỚI trên dot2a/q-test-04a (không amend/rebase/merge). Chỉ stage tools/sql-test/q-db-02-harness.cjs, tools/sql-test/harness-core.cjs (nếu cần), tools/test-sql-harness-safety.cjs.
- Hồi quy: test:offline 36/36, safety ≥ 25 + ca mới, dry-run, tsc, 2 unittest. Báo cáo: diff --stat, dòng tổng kết nguyên văn, bảng 4 ca mới, câu E8 sửa lại.
- CHƯA merge 04A vào main: chờ Claude báo "04A ĐẠT, được merge".

BƯỚC 3 — AG-OCR (F-02, PO duyệt cài Tesseract)
- Cài bản Windows chính thức: `winget install --id UB-Mannheim.TesseractOCR -e`.
- Kiểm: `tesseract --version`, `tesseract --list-langs`. Phải có `vie`; nếu thiếu, tải vie.traineddata từ kho chính thức github.com/tesseract-ocr/tessdata vào thư mục tessdata của bản cài.
- OCR thử một ảnh mẫu tự tạo (không dùng tài liệu có dữ liệu cá nhân).
- Không sửa mã, không commit, không cài thêm gói Python/npm (pytesseract…) khi chưa hỏi Claude.
- Báo cáo: phiên bản, đường dẫn cài, danh sách ngôn ngữ, kết quả OCR thử.
```

---

## 4. Trang gửi GVHD (PO-10, GV-04) — bản gộp 16/12/2026, gửi một lần

🟥 Anh/chị sao chép phần trong khung gửi GVHD (email hoặc tin nhắn). Khi GVHD trả lời, anh/chị chuyển lại; Claude ghi vào `DIEU_PHOI.md` › TECHNICAL_DECISIONS và đánh dấu GV-01…GV-04.

```text
Kính gửi Thầy/Cô,

Nhóm đồ án "Góc Dân Sinh" xin Thầy/Cô xác nhận một số điểm trước khi nhóm hoàn thiện hệ thống và chạy thực nghiệm (hạn nộp 05/01/2027). Mỗi mục nhóm đã ghi phương án đề xuất; Thầy/Cô chỉ cần trả lời "đồng ý" hoặc ghi ý kiến khác theo số mục.

A. THAY ĐỔI SO VỚI ĐỊNH HƯỚNG ĐÃ DUYỆT

1. Tự động công bố tài liệu từ nguồn nhà nước
   Định hướng ghi tài liệu mới "chưa được công bố tự động" và TC04 "100% tài liệu phục vụ hỏi đáp được phê duyệt". Nhóm đề xuất: tài liệu và tin cảnh báo lừa đảo lấy từ nguồn nhà nước chính thống (tên miền .gov.vn, cổng của cơ quan nhà nước) được công bố tự động nếu qua đủ kiểm tra tự động (đúng tên miền, HTTPS, mã SHA-256, đủ siêu dữ liệu, còn hiệu lực, không trùng), có nhãn "tự động từ nguồn nhà nước", có nút gỡ và công tắc tắt. Nguồn khác vẫn qua kiểm duyệt 3 vai trò. TC04 sửa thành "100% tài liệu phục vụ hỏi đáp được phê duyệt hoặc qua kiểm tra tự động nguồn nhà nước".

2. Lưu hội thoại trên máy chủ
   Nhóm đề xuất lưu hội thoại để hệ thống nhớ ngữ cảnh nhiều lượt và cải thiện dần: chỉ lưu khi người dùng đồng ý, ẩn danh (không lưu IP, tên, email, số điện thoại), che thông tin nhạy cảm trước khi lưu, tự xóa sau 180 ngày, người dùng tự xóa được; tuân theo Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và Nghị định 356/2025/NĐ-CP. Phản hồi hữu ích/chưa hữu ích vẫn không gắn với nội dung câu hỏi như định hướng.

3. Bổ sung chức năng trong phạm vi định hướng
   Nhận diện câu gõ sai chính tả, thiếu dấu, viết tắt, teencode; từ chối câu hỏi ngoài phạm vi; tự cập nhật tin cảnh báo lừa đảo từ cơ quan chức năng; vòng cải thiện từ hội thoại (thống kê câu chưa trả lời được, mở rộng từ điển viết tắt, đề xuất câu hỏi thường gặp; không huấn luyện lại mô hình); chuẩn bị cấu hình vận hành thực tế (HTTPS, sao lưu, theo dõi). Nhóm xin xác nhận các phần này không vượt giới hạn đề tài ở mục 2.5.

B. PHƯƠNG PHÁP THỰC NGHIỆM

4. Cấu hình so sánh: C0 (chỉ mô hình), C1 (RAG ngữ nghĩa), C2 (lai BM25 + ngữ nghĩa), C4 (C2 + kiểm tra căn cứ và từ chối có điều kiện). Tạm bỏ C3 (lọc hiệu lực/siêu dữ liệu) vì cần thêm kho văn bản hết hiệu lực mới thể hiện khác biệt; ghi vào phần hạn chế.

5. Kho dùng cho thực nghiệm: bản chụp đóng băng của kho đã công bố tại ngày 29/12/2026 (có mã băm). Trong lúc chạy thực nghiệm, vòng cải thiện tự động bị tắt để kết quả không thay đổi.

6. Lớp an toàn (hướng dẫn khi lộ OTP, che dữ liệu cá nhân) bật ở mọi cấu hình để so sánh công bằng.

7. Chấm bởi người: 40 câu (8 câu mỗi nhóm A–E) × 2 cấu hình C2 và C4 × 2 người chấm độc lập; 10 câu riêng làm tập phát triển, không dùng để báo cáo kết quả. Chỉ số truy xuất (Hit@5…) và tỷ lệ từ chối đúng tính tự động trên toàn bộ câu có căn cứ chuẩn.

8. Chỉ số: Accuracy chính là tỷ lệ câu đạt 2/2, báo cáo thêm tỷ lệ đạt ≥ 1 và điểm trung bình; Citation Accuracy tính ở mức câu, kèm tỷ lệ theo từng trích dẫn; độ trễ báo cáo trung vị và p95.

9. Độ đồng thuận hai người chấm: Cohen's kappa có trọng số bậc hai cho thang 0–2.

10. Khoảng tin cậy 95% (Wilson cho tỷ lệ, bootstrap cho trung bình); so ngưỡng TC15–TC20 bằng giá trị điểm và luôn kèm khoảng tin cậy, ghi rõ trường hợp cận dưới thấp hơn ngưỡng.

C. THỬ NGHIỆM NGƯỜI DÙNG VÀ HỒ SƠ

11. Khảo sát người dùng: (a) khảo sát nhu cầu tra cứu của người dân bằng phiếu trực tuyến ẩn danh, 18–22/12, mục tiêu ≥ 50 phiếu, dùng cho Chương 1–2 và để ưu tiên chủ đề; (b) đánh giá mức độ hài lòng với 5 người dùng theo 6 nhiệm vụ và 10 câu thang 1–5, 30/12–02/01. Nhóm xin Thầy/Cô góp ý bộ câu hỏi (nhóm gửi kèm).

12. Phụ lục 4 (phiếu đăng ký đề tài): cần bản PDF có chữ ký hay bản .docx hiện có là đủ?

13. Kiểu trích dẫn tài liệu tham khảo: theo quy định trích dẫn và chống đạo văn của Trường ĐH KHXH&NV — Thầy/Cô xác nhận kiểu cụ thể (APA hay IEEE)?

14. Trình diễn: nhóm sẽ công khai hệ thống lên Internet (đường dẫn HTTPS qua Cloudflare Tunnel, chạy trên máy của nhóm, dữ liệu demo) để Thầy/Cô và hội đồng truy cập, kèm video dự phòng. Nhóm sẽ gửi đường dẫn trước buổi bảo vệ.

Nhóm cảm ơn Thầy/Cô.
```

---

## 5. Phân công nhóm (PO-04)

🔄 **16/12/2026:** anh/chị giao Claude tự phân. Claude không ghi tên trong tài liệu; dùng mã theo **thứ tự tên trong Phụ lục 4, bỏ qua anh/chị**: TV-A là người đầu tiên, TV-B người thứ hai, TV-C người thứ ba.

| Vai trò | Người | Ràng buộc |
|---|---|---|
| Admin hệ thống, điều phối, gold và tập dev (4.12, N-10) | **Anh/chị (PO)** | Không chấm điểm câu mình soạn gold |
| Author — soạn nội dung (4.8) | **TV-A** | Khác Reviewer, Publisher |
| Reviewer — duyệt nội dung (4.8, 4.6) | **TV-B** | Khác Author |
| Publisher — công bố (4.8) | **TV-C** | Khác Author, Reviewer |
| Nguồn và metadata (4.24, 2.1, 4.5, 4.19) | TV-A, hỗ trợ: PO | — |
| Người chấm 1 / Người chấm 2 (6.2) | TV-B / TV-C | Chấm độc lập, không xem điểm của nhau |
| Thẩm định ngoài nhóm (4.21) | PO mời 2 người ngoài nhóm | Người ngoài nhóm |
| Viết báo cáo | Ch.1–2: TV-A · Ch.3: PO · Ch.4: TV-B và TV-C | — |
| Thử nghiệm người dùng (5.15) | TV-C (nếu GVHD yêu cầu, xem §4 câu 6) | — |

- **Tài khoản thật:** tạo sau khi Q-SEC-03 xong. Mỗi người **tự đặt mật khẩu**; không gửi mật khẩu cho Claude hay Antigravity, không commit.
- **Anh/chị cần:** báo "duyệt PO-04" hoặc đổi người ở dòng nào.

---

## 6. Quyết định nhỏ còn chờ

Chi tiết: `KE_HOACH_TONG_THE.md` › Phần 1, mục 10.2.

| Mã | Nội dung | Khuyến nghị | Trạng thái |
|---|---|---|---|
| PO-12 | Tiên quyết bổ sung của Q-REL-02: Q-EVAL-03, WP-SCORE, Q-TEST-05, Q-TEST-06, Q-DOC-01, Q-GOV-02; Q-DEF-01 cần thêm M6 | Duyệt (sẽ điều chỉnh theo Q-PLAN-03) | ⬜ |
| PO-09 | Chỉ chạy `--apply` trên DB thật sau khi Claude nghiệm thu bản DB thử và có BACKUP `COPY_ONLY` mới | Đồng ý | ⬜ |
| PO-03 | Tạo login SQL riêng (`dbcreator` + chỉ đọc `GocDanSinh`) cho công cụ test thay cho quyền sysadmin | Có | ⬜ |
| PO-06 | Email liên hệ trên giao diện | Để trống (đỡ tốn thời gian) | ⬜ |
| PO-11 | Lịch sử Git có dữ liệu cá nhân: giữ nguyên, repo Private | Giữ nguyên | ⬜ |
| D6 | Trình diễn: (a) máy cục bộ + video dự phòng; (b) Render; (c) GitHub Pages | (a) | ⬜ |
| C-11 | 4.13 hiểu là N-10 (gold dev), sửa chữ ở 4.13 | Duyệt | ✅ Duyệt 16/12 |
| C-12 | Thêm Q-DOC-05 vào TASK của 3.10 | Duyệt | ✅ Duyệt 16/12 |
| C-13 | Q-EVAL-03 hai pha; 6.3 làm ở WP-SCORE | Duyệt | ✅ Duyệt 16/12 |
| C-14 | 5.3: mã ở Q-BE-05, nghiệm thu cuối ở Q-LLM-01 | Duyệt | ✅ Duyệt 16/12 |
| C-15 | Tách gói WP-META cho 4.5, 4.19 | Duyệt | ✅ Duyệt 16/12 |
| C-16 | Bổ sung 25 dòng vào TASK_QUEUE §5 | Duyệt | ✅ Duyệt 16/12 |
| C-17 | Bổ sung tiên quyết cho Q-REL-02 (đi cùng PO-12) | Duyệt | ✅ Duyệt 16/12 |

---

## 7. Đến hạn sau

| Mã | Nội dung | Điều kiện để Claude trình | Trạng thái |
|---|---|---|---|
| PO-02 | Phương án migration DB thật: BACKUP `COPY_ONLY, CHECKSUM` + VERIFYONLY → chạy `10 → 11 → 12` → kiểm chữ ký → 2 phương án rollback | Sau Q-DB-03 (diễn tập trên bản phục hồi) | ⬜ |
| PO-07 / D10 | Phạm vi thu thập dữ liệu, chốt cùng GVHD | Đưa vào Q-PLAN-03 (do hạn nộp gần) | ⬜ |
| PO-05 | Có nạp `sql/07` (dữ liệu mẫu) vào DB thật không | Sau Q-DB-03; có thể bỏ nếu thiếu thời gian | ⬜ |

---

## 8. Chi tiết các việc đã xong hôm nay

### PO-00. Nghiệm thu Q-PLAN-01 và Q-PLAN-02 — ✅ Đã duyệt 16/12/2026, T0 = 16/12/2026

- **Q-PLAN-01** là kế hoạch điều phối tổng thể (lịch 3 kịch bản, đường găng, mốc M1–M7, rủi ro, các quyết định PO). Đọc ở `.agent-workspace/KE_HOACH_TONG_THE.md` › Phần 1 (trước là `PROJECT_EXECUTION_MASTER_PLAN.md`), kèm 3 CSV `PROJECT_DEPENDENCY_MATRIX.csv`, `PROJECT_RISK_REGISTER.csv`, `KE_HOACH_CAP_NHAT_2026-12-16.csv`.
- **Q-PLAN-02** là kế hoạch chi tiết 125 đầu việc, ở thư mục `.agent-workspace/Q-PLAN-02/`. Nên mở trước: `PO_ACTION_GUIDE.md` (sổ tay việc của PO), `TEAM_WORK_PLAN.xlsx` (việc của nhóm), `DAILY_EXECUTION_TRACKER.xlsx` (theo dõi hằng ngày). Còn lại: playbook từng đầu việc, thư viện prompt, kế hoạch chi tiết CSV/XLSX, ma trận minh chứng.
- **Lưu ý:** lịch D+n trong hai kế hoạch này không đáp ứng hạn nộp (xem §1); phần nội dung đầu việc vẫn dùng được, lịch sẽ thay bằng Q-PLAN-03.

### YC-02. Commit tài liệu — ✅ Đã duyệt 16/12/2026, chờ Antigravity làm (AG-GIT)

- Mọi thao tác Git do **Antigravity** làm (`DIEU_PHOI.md` › TECHNICAL_DECISIONS §0.3).
- **Tệp cần commit:**
  - `.agent-workspace/`: 21 tệp cũ đã xóa; `CAN_NGUOI_DUNG_DUYET.md`, `DIEU_PHOI.md`, `KE_HOACH_TONG_THE.md`, `DOT2A.md`, `LICH_SU_DA_NGHIEM_THU.md`; `KE_HOACH_CAP_NHAT_2026-12-16.csv`, `PROJECT_DEPENDENCY_MATRIX.csv`, `PROJECT_RISK_REGISTER.csv`; thư mục `Q-PLAN-02/`.
  - `docs/`: 15 tệp cũ đã xóa; `HUONG_DAN_CAI_DAT_VA_CHAY.md`, `DU_LIEU_VA_DONG_BO.md`, `KIEM_DUYET_VA_TAI_KHOAN.md`; `CHECKLIST_TC01_TC36.md`.
  - `README.md`.
- **Nhánh:** tách từ `main` (`69b9178`), không commit lên `dot2a/q-test-04a`.

### Q-TEST-04A. Nghiệm thu độc lập (CL-04A-ACC) — ❌ Chưa đạt, còn 1 lỗi (16/12/2026)

- Báo cáo AG-04A-FIX nhận đủ E1–E10; có commit mới `45cafe8` (3 tệp, +95/−24).
- **Claude chạy lại độc lập, cùng kết quả:** `test:offline` 36/36; `test:sql-harness-safety` 25/25; dry-run 0 lệnh sqlcmd; `tsc` exit 0; Law RAG 32 OK; Eval 8 OK.
- **Đạt:** E6 (hồ sơ phải nằm ở `tools/sql-test/approvals/<run_id>.json`, có test), E7 (ghi `sql_error_number`, có test).
- **Chưa đạt (E8):** ở đường chạy thành công, harness xóa DB thử **trước** khi kiểm DB thật lần cuối (AFTER). Nếu bước AFTER lỗi thì kết quả đúng là INCOMPLETE nhưng bằng chứng đã mất — trái HANDOFF §5. Sửa nhỏ, đã soạn ở §3 bước 2.
- Sau khi sửa và Claude kiểm lại đạt: Antigravity merge 04A vào `main`; Claude phát hành hồ sơ ủy quyền cho Q-TEST-04B.

### PO-01. Tạm dừng 2 Scheduled Task — ✅ Xong 16/12/2026

- Antigravity chạy 3 lệnh; **Claude kiểm lại bằng lệnh chỉ đọc**: `GocDanSinh-CongBao-RSS-0800` = Disabled, `GocDanSinh-PublicOfficialLibrary` = Disabled. Rủi ro X5 đã được chặn.

### F-01…F-09 — ✅ Đã xử lý 16/12/2026

| Mã | Quyết định | Việc tiếp theo |
|---|---|---|
| F-01 | ✅ Duyệt: nhóm điền mẫu metadata, Antigravity nạp bằng công cụ Q-DATA-02 | Theo lịch Q-PLAN-03 |
| F-02 | ✅ Duyệt cài Tesseract OCR | Antigravity cài (§3 bước 3) |
| F-04 | ✅ Duyệt | Claude đã đổi dòng 1.2 sang PARTIAL trong `KE_HOACH_CAP_NHAT_2026-12-16.csv` |
| F-05 | ✅ Duyệt: giữ NEEDS_VERIFICATION | Hỏi GVHD ở §4 câu 6 |
| F-03, F-06, F-07, F-08, F-09 | ✅ Ghi nhận | — |

### YC-01, YC-03. Gom tài liệu — ✅ Đã duyệt và đã làm 16/12/2026

| Tệp mới | Gồm |
|---|---|
| `.agent-workspace/DIEU_PHOI.md` | PROJECT_MASTER_CONTEXT, TECHNICAL_DECISIONS, TASK_QUEUE, GIT_LOG_DIEU_PHOI |
| `.agent-workspace/KE_HOACH_TONG_THE.md` | Q-PLAN-01, Master Plan v2.1 |
| `.agent-workspace/DOT2A.md` | PLAN_DOT2A, HANDOFF_Q-TEST-04 |
| `.agent-workspace/LICH_SU_DA_NGHIEM_THU.md` | 13 tệp lịch sử Đợt 1, 1b, Q-FIX-01B, Q-GIT-01 |
| `docs/HUONG_DAN_CAI_DAT_VA_CHAY.md` | 6 hướng dẫn cài đặt, chạy, triển khai |
| `docs/DU_LIEU_VA_DONG_BO.md` | 6 hướng dẫn dữ liệu và đồng bộ |
| `docs/KIEM_DUYET_VA_TAI_KHOAN.md` | 3 hướng dẫn kiểm duyệt và tài khoản |

Đã kiểm bằng script: 0 dòng bị mất. Bảng tra tên tệp cũ ở đầu `DIEU_PHOI.md`.

---

## Nhật ký đã xử lý

Mục mới nhất ở trên.

| Ngày | Mã | Quyết định của PO | Ghi chú |
|---|---|---|---|
| 17/12/2026 | Quy trình quản lý tài liệu 5 bước (góp ý GVHD) | ✅ GVHD + PO | ① Tiếp nhận và đối chiếu (Biên tập viên gộp nhập liệu + kiểm tra nội dung) → ② Kiểm tra tự động → ③ Phân loại và kiểm duyệt (rủi ro thấp: phê duyệt nhanh; rủi ro cao: xác minh) → ④ Phê duyệt công bố → ⑤ Quản lý hiệu lực và hậu kiểm (thay thế, sửa đổi, hết hiệu lực, lưu trữ phiên bản). **Thay cho** quyết định 16/12 tự động công bố nguồn nhà nước không qua người duyệt và cho 3 vai trò cũ. Chi tiết: `CHECKLIST_HOAN_THIEN_DO_AN.md` |
| 16/12/2026 | Ngừng giao việc cho Antigravity | ✅ PO quyết | Bỏ hoàn toàn; `PROMPT_CHO_ANTIGRAVITY.md` và `HOP_THU_ANTIGRAVITY.md` chỉ còn tham khảo. Việc hiện hành: `CHECKLIST_HOAN_THIEN_DO_AN.md` (98 việc, nhóm A–K). Commit/push Git do PO thực hiện; Claude chỉ chạy Git chỉ đọc |
| 16/12/2026 | Lưu hội thoại theo luật | ✅ PO: "cứ theo luật mà làm" | Căn cứ đúng: Luật 91/2025/QH15 + Nghị định 356/2025/NĐ-CP (hiệu lực 01/01/2026, thay Nghị định 13/2023). Việc 12 thêm bước lập bảng đối chiếu tuân thủ `docs/TUAN_THU_DU_LIEU_CA_NHAN.md` |
| 16/12/2026 | Đưa lên Internet | ✅ PO: "có" | Việc 22: Cloudflare Tunnel từ máy của nhóm, miễn phí, DB demo; máy phải bật khi hội đồng truy cập; đường dẫn cố định cần tài khoản Cloudflare + tên miền của PO |
| 16/12/2026 | Khảo sát nhu cầu + hài lòng | ✅ Kịp, làm song song | `KHAO_SAT_NGUOI_DUNG.md`: Phiếu 1 (18–22/12, ≥ 50 phiếu), Phiếu 2 (5 người, 30/12–02/01) |
| 16/12/2026 | Cách giao việc cho Antigravity | ✅ PO quyết | PO tự dán từng prompt từ `.agent-workspace/PROMPT_CHO_ANTIGRAVITY.md` (Việc 0–21, Việc M); hộp thư tự động ngừng (STOP). Báo cáo của Antigravity dán lại cho Claude nghiệm thu |
| 16/12/2026 | Tự động công bố nguồn nhà nước | ✅ PO quyết | Tài liệu và tin lừa đảo từ nguồn nhà nước (.gov.vn, cổng cơ quan nhà nước) qua kiểm tra tự động thì công bố ngay, gắn nhãn; nguồn khác vẫn duyệt 3 vai trò; có công tắc tắt và nút gỡ. **Lưu ý báo cáo:** mục 1.1.4 và TC04 của tệp định hướng ("chưa được công bố tự động", "100% được phê duyệt") cần sửa lời cho khớp |
| 16/12/2026 | Lưu hội thoại trên server | ✅ PO quyết | Lưu ẩn danh có đồng ý, che thông tin nhạy cảm, tự xóa sau 180 ngày, người dùng tự xóa được; dùng cho vòng cải thiện (Việc 14), không huấn luyện lại mô hình. Tin báo chí vẫn chỉ lưu tiêu đề, link, trích đoạn ≤ 300 ký tự |
| 16/12/2026 | AG-COMPLETE (Đợt 2: P1–P8) | ✅ PO yêu cầu; Claude soạn | Hoàn thiện theo "định hướng phát triển đồ án": chuẩn hóa teencode/sai chính tả, giữ phạm vi, ngữ cảnh hội thoại (chỉ ở trình duyệt, không lưu), tin cảnh báo lừa đảo từ nguồn chính thống (vào hàng chờ duyệt), tải tài liệu → DB → RAG, liên kết chéo, bảo mật. Hạn 28/12; trễ thì bỏ gói ưu tiên thấp. Đặc tả: `HOP_THU_ANTIGRAVITY.md` › Đợt 2 |
| 16/12/2026 | P0 — repo Public | ✅ PO: "kệ đi" | Giữ Public, chấp nhận rủi ro dữ liệu cá nhân trong lịch sử; Antigravity vẫn gỡ email khỏi mã hiện tại (B4) |
| 16/12/2026 | GVHD duyệt hết | ✅ PO báo | CUT-03, CUT-05, CUT-06, GV-01…GV-04 coi như đã duyệt theo phương án ở §4 |
| 16/12/2026 | Tài khoản, mật khẩu | ✅ PO giao Antigravity | Tạo bằng script, mật khẩu ngẫu nhiên, lưu ngoài repo; không commit, không ghi vào hộp thư |
| 16/12/2026 | Repo Public (thay D11-a) | PO đã làm | Claude cảnh báo lộ dữ liệu cá nhân trong lịch sử; chờ PO chọn P0 |
| 16/12/2026 | Ủy quyền thường trực | ✅ PO quyết | Claude tự duyệt theo khuyến nghị: Q-PLAN-03, CUT-01/02/04/07/09, PO-04, PO-06 (để trống), PO-09 (chỉ DB demo), PO-11 (giữ nguyên), PO-12 (= CUT-09), D6 (a), C-11…C-17. PO-03 hoãn. CUT-03/05/06 chờ GVHD |
| 16/12/2026 | PO-08 | ✅ Ngày nộp 05/01/2027 | Claude lập Q-PLAN-03 (`KE_HOACH_TONG_THE.md` › Phần 0), chờ duyệt |
| 16/12/2026 | PO-04 | Giao Claude tự phân | Claude đã phân (§5), chờ PO xác nhận |
| 16/12/2026 | PO-10 | Giao Claude soạn; PO tự gửi GVHD | Trang ở §4 |
| 16/12/2026 | F-01, F-02, F-04, F-05 | ✅ Duyệt | F-02: giao Antigravity cài OCR; F-04: đã sửa CSV |
| 16/12/2026 | F-03, F-06…F-09 | ✅ Ghi nhận | — |
| 16/12/2026 | PO-01 | ✅ Xong | Claude kiểm lại: 2 tác vụ Disabled |
| 16/12/2026 | Q-TEST-04A (CL-04A-ACC) | Claude nghiệm thu: chưa đạt | 1 lỗi thứ tự DROP/AFTER; giao AG-04A-FIX2 |
| 16/12/2026 | PO-00 | ✅ Nghiệm thu Q-PLAN-01, Q-PLAN-02 | T0 = 16/12/2026 |
| 16/12/2026 | YC-02 | ✅ Đã duyệt | Antigravity commit qua AG-GIT |
| 16/12/2026 | YC-03 | ✅ Đã duyệt, đã làm | `docs/` 15 tệp → 3 tệp; sửa README |
| 16/12/2026 | Quy ước Git (sửa §0.3) | ✅ PO quyết | Antigravity làm mọi thao tác Git; Claude chỉ định và kiểm |
| 16/12/2026 | YC-01 | ✅ Đã duyệt | 21 tệp → 4 tệp trong `.agent-workspace/` |
| 16/12/2026 | Gom tài liệu (lần 1) | ✅ Đã duyệt | Gộp các báo cáo Q-PLAN-01 vào một tài liệu có mục lục |
| 16/12/2026 | PO-00 phần 1 | ✅ Đã duyệt | Định hướng Q-PLAN-01; N-13 → DONE; N-02 → PARTIAL; cho sửa C-01…C-08 |
| 16/12/2026 | R3 | ✅ Đã duyệt | Che thêm S3/S4; commit `961daff`, `69b9178`, đã push |
| 16/12/2026 | Giao Q-TEST-04A | ✅ Đã duyệt | Antigravity đã làm (`a94a4dd`, `45cafe8`) |
| 16/12/2026 | Quản trị v2.1 + gói SQL-TEST | ✅ Đã duyệt | Commit `aa13393` (mốc M0) |
| 16/12/2026 | D1–D9, D11-a | ✅ Đã duyệt | D11-a: repo chuyển Private |
| 15/12/2026 | Merge Đợt 1/1b | ✅ Đã duyệt | `74f6521` |
