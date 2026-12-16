# KE_HOACH_TONG_THE — Kế hoạch triển khai tổng thể GocDanSinh

**Phần 0 là kế hoạch rút gọn Q-PLAN-03 để nộp 05/01/2027 (hiện hành, chờ PO duyệt): lịch của Phần 0 thay lịch của Phần 1 và 2.** Phần 1 là kế hoạch điều phối Q-PLAN-01 (PO nghiệm thu 16/12/2026). Phần 2 là Master Plan v2.1 (nguồn chuẩn danh sách TASK, mục D).

## Mục lục

0. [Phần 0. Q-PLAN-03 — Kế hoạch rút gọn để nộp ngày 05/01/2027 (hiện hành)](#phần-0-q-plan-03--kế-hoạch-rút-gọn-để-nộp-ngày-05012027-hiện-hành)
1. [Phần 1. PROJECT_EXECUTION_MASTER_PLAN — Kế hoạch triển khai tổng thể GocDanSinh](#phần-1-project_execution_master_plan--kế-hoạch-triển-khai-tổng-thể-gocdansinh)
2. [Phần 2. PROJECT_IMPLEMENTATION_MASTER_PLAN — Kế hoạch triển khai tổng thể GocDanSinh](#phần-2-project_implementation_master_plan--kế-hoạch-triển-khai-tổng-thể-gocdansinh)

---
## Phần 0. Q-PLAN-03 — Kế hoạch rút gọn để nộp ngày 05/01/2027 (hiện hành)

> **Trạng thái:** Claude lập 16/12/2026, **chờ PO duyệt** (mục `Q-PLAN-03` trong `CAN_NGUOI_DUNG_DUYET.md`). Khi được duyệt, **lịch** của Phần 1 (Q-PLAN-01, D+n) và Phần 2 hết hiệu lực; **nội dung** từng đầu việc (mô tả, tiêu chí nghiệm thu, prompt trong `Q-PLAN-02/`) vẫn dùng.

### 0.1. Căn cứ

- PO xác nhận ngày nộp đồ án **05/01/2027** (16/12/2026). Phụ lục 5 đã nộp khoa ghi hoàn thiện bản Word/PDF 11/01/2027; kế hoạch này lấy mốc sớm hơn là 05/01.
- Thời gian còn lại: **17/12/2026 → 04/01/2027 = 19 ngày lịch**, nghỉ 01/01 → **18 ngày làm việc nếu làm cả cuối tuần** (kế hoạch giả định nhóm làm cả thứ Bảy, Chủ nhật đến hạn nộp).
- Q-PLAN-01 cần 46 / 78 / 138 ngày làm việc (nhanh / cơ sở / có phát sinh). Không thể giữ nguyên phạm vi: phải cắt và gộp.
- Hiện trạng chính (16/12): Q-TEST-04A còn 1 lỗi nhỏ (AG-04A-FIX2); DB thật chưa sao lưu, chưa migration; X5 đã chặn (PO-01); bộ 100 câu có sẵn nhưng **gold chưa xác minh**; chưa có câu trả lời sinh bằng mô hình (chỉ có lượt chạy chỉ-truy-hồi ngày 27/10); Ollama có `llama3.2:3b`; TC01–TC36: 0 đạt, 12 một phần.

### 0.2. Định nghĩa "đủ để nộp"

| # | Sản phẩm nộp | Mức tối thiểu |
|---|---|---|
| S1 | Hệ thống chạy được để trình diễn | Chạy trên máy cục bộ (D6-a) với DB demo; tra cứu → trả lời có trích dẫn nguồn đã duyệt; có video dự phòng |
| S2 | Quy trình quản lý tri thức | ≥ 10 văn bản đi đủ 3 vai trò độc lập author → reviewer → publisher, có nhật ký |
| S3 | RAG có trích dẫn | Chỉ mục chỉ lấy văn bản published; câu trả lời của mô hình cục bộ kèm trích dẫn hợp lệ; từ chối khi thiếu căn cứ |
| S4 | Thực nghiệm | Cấu hình C0, C1, C2, C4; chỉ số truy hồi tự động; chấm người trên mẫu 40 câu; kappa; độ trễ |
| S5 | Báo cáo đồ án | Chương 1–4 + kết luận, đúng định dạng và quy định trích dẫn của Trường |
| S6 | Hồ sơ kèm theo | Mã nguồn (repo Private, đã rà dữ liệu cá nhân), hướng dẫn chạy, kết quả thực nghiệm |

### 0.3. Thay đổi so với Q-PLAN-01 (cần PO duyệt; CUT-03, CUT-05, CUT-06 cần thêm GVHD đồng ý)

| Mã | Thay đổi | Lý do | Hệ quả ghi vào báo cáo |
|---|---|---|---|
| CUT-01 | **Không migration DB thật trước hạn nộp.** Claude BACKUP `COPY_ONLY, CHECKSUM` DB thật (lần đầu tiên có bản sao lưu) → diễn tập RESTORE (Q-DB-03) → khôi phục thành DB demo `GocDanSinh_Demo`, chạy `10 → 11 → 12` trên DB demo. Ứng dụng trình diễn trỏ tới DB demo. DB thật giữ nguyên | Bỏ chuỗi Q-DB-01A/Q-DB-04/PO-02 (khoảng 6 ngày) và rủi ro ghi DB thật | Migration DB thật là việc sau bảo vệ |
| CUT-02 | Gộp Q-TEST-04B và Q-DB-03 thành một lượt chạy liên tiếp ngay khi 04A đạt | Rút ngắn chuỗi DB | — |
| CUT-03 | **Thu hẹp phạm vi dữ liệu (D10):** chỉ dùng tài liệu đã có trong repo (9 tài liệu `law_rag` + kho thư viện hiện có) và bổ sung đủ để phủ các câu trong mẫu thực nghiệm; không thu thập mở rộng (WP-COLLECT), không nhập RSS tự động (Q-DATA-09) | Thu thập là đường găng do con người làm | Phạm vi dữ liệu nhỏ hơn đề cương; nêu ở phần hạn chế |
| CUT-04 | Kiểm duyệt 3 vai trò cho **≥ 10 văn bản** (thay cho 100% văn bản); phần còn lại giữ trạng thái chờ duyệt | Đủ chứng minh quy trình (TC01–TC05) | — |
| CUT-05 | **Thực nghiệm rút gọn:** cấu hình C0, C1, C2, C4 (**bỏ C3** vì cần kho thực nghiệm có văn bản không đủ điều kiện; kho thực nghiệm = kho vận hành đóng băng). Chỉ số truy hồi tự động trên mọi câu có gold đã xác minh (mục tiêu 100, tối thiểu 40). Chấm người (Accuracy, groundedness, citation) trên **40 câu** lấy theo tầng nhóm A–E (8 câu/nhóm) × 2 cấu hình (C2, C4) × 2 người chấm = 160 phiếu. Tập dev 10 câu riêng để chỉnh tham số | Chấm đủ 100 câu × 5 cấu hình × 2 người là 1.000 phiếu, không kịp | Cỡ mẫu nhỏ; báo cáo khoảng tin cậy; C3 là hướng phát triển |
| CUT-06 | Thử nghiệm người dùng: bỏ, hoặc khảo sát nhanh 5 người nếu GVHD bắt buộc (GV-04) | Thời gian | Nêu ở hạn chế |
| CUT-07 | **Hoãn sau nộp:** Q-DB-01A, Q-DB-01B, Q-DB-04, Q-BE-02, Q-BE-06, Q-SEC-01, Q-FE-02 (trừ thẻ nguồn tối thiểu), Q-MAINT-01, Q-DATA-06B, Q-DATA-08, Q-DATA-09, Q-EVAL-04, Q-TEST-05 (thay bằng thử cài nhanh), Q-DOC-03 (nhóm vẽ sơ đồ trực tiếp trong báo cáo), manifest Q-REL-01 giản lược | Không thuộc "đủ để nộp" | Mục "hướng phát triển" |
| CUT-08 | **Mở thêm phiên Antigravity thứ hai** cho luồng RAG/LLM/đánh giá, chạy song song luồng DB/dữ liệu/backend; hai phiên không sửa chung tệp | Một phiên Antigravity không đủ năng lực trong 18 ngày | — |
| CUT-09 | Cổng phát hành PO-12 rút gọn: đóng băng mã 29/12 (tag `freeze-v1`), chạy thực nghiệm trên bản đóng băng, rà dữ liệu cá nhân trước khi nộp | Giữ tính toàn vẹn thực nghiệm với chi phí thấp | — |

### 0.4. Lịch theo ngày

Bốn luồng: **AG1** (Antigravity phiên 1: DB, dữ liệu, backend) · **AG2** (Antigravity phiên 2: RAG, LLM, đánh giá) · **CL** (Claude: nghiệm thu, SQL theo gói, phát hành hồ sơ chạy) · **NH** (nhóm, PO).

| Ngày | AG1 | AG2 | CL | NH / PO |
|---|---|---|---|---|
| 17/12 | AG-GIT; AG-04A-FIX2 | (mở phiên) Q-DATA-04 ánh xạ chủ đề | Nghiệm thu AG-GIT, 04A; phát hành hồ sơ 04B | PO gửi GVHD trang phương án (có CUT-03/05/06); nhóm: WP-LIT, khung Chương 1–2, xác minh nguồn hiện có (WP-DATASRC) |
| 18–19/12 | Merge 04A; chạy 04B + Q-DB-03 (CUT-02); Q-SEC-03 | Q-RAG-04 chia đoạn Điều/Khoản | BACKUP `COPY_ONLY` DB thật; kiểm diễn tập; dựng `GocDanSinh_Demo` (CUT-01) | Nhóm: chọn 40 câu mẫu + 10 câu dev; bắt đầu xác minh gold (E-M1); rubric chấm (E-M2) |
| **Cổng G1 — 19/12** | DB demo đủ schema, chữ ký DB thật trước = sau; X5 vẫn Disabled | | | |
| 20–22/12 | Q-DATA-02 + Q-DATA-07 nạp tài liệu thành draft trên DB demo; Q-DATA-06A tài khoản thật | Q-RAG-05 xuất bản published → chỉ mục; Q-RAG-01 dịch vụ truy hồi | Nghiệm thu; kiểm tài khoản (tự duyệt, tự công bố bị chặn) | Từng người tự đặt mật khẩu; nhóm nhập metadata (WP-META); bắt đầu duyệt 3 vai trò |
| 23–24/12 | Q-BE-04 (INSUFFICIENT_EVIDENCE); Q-FE-01; Q-DATA-05 | Q-LLM-01 nối mô hình cục bộ; Q-BE-05 trích dẫn hợp lệ | Nghiệm thu | ≥ 10 văn bản published qua 3 vai trò (REVIEW-4.8); gold 40 câu xong |
| **Cổng G2 — 24/12** | ≥ 10 văn bản published; chỉ mục chỉ chứa published; trả lời có trích dẫn trên tập dev | | | |
| 25–27/12 | Q-TEST-02 kiểm thử HTTP chính; sửa lỗi | Q-EVAL-02 (chỉ số, sửa C19) + Q-EVAL-05 runner C0/C1/C2/C4; Q-RAG-06 chọn tham số trên dev | Nghiệm thu; rà toàn vẹn thực nghiệm (dev/test không trùng) | Nhóm viết Chương 1–2; gold bổ sung cho tối đa 100 câu; Chương 3 (thiết kế) |
| 28/12 | Q-TEST-03 kiểm thử trình duyệt nhanh; sửa lỗi | Chạy thử runner trên dev | Kiểm hồi quy toàn bộ | PO duyệt đóng băng |
| **Cổng G3 — 29/12** | Đóng băng mã: tag `freeze-v1` (Antigravity gắn, CUT-09) | | | |
| 29–30/12 | Q-DOC-06 hướng dẫn chạy + demo | Q-EVAL-03 chạy chính thức C0/C1/C2/C4 trên bản đóng băng; Q-TEST-06 độ trễ | Kiểm log chạy, manifest | Quay video trình diễn (D6) |
| 31/12–02/01 (nghỉ 01/01) | Sửa lỗi chặn (nếu có, chỉ ngoài phần đã đóng băng) | Tổng hợp chỉ số, khoảng tin cậy, kappa | Nghiệm thu kết quả | WP-SCORE: 2 người chấm độc lập 160 phiếu; xử lý bất đồng; Chương 4 (kết quả) |
| **Cổng G4 — 02/01** | Có đủ bảng kết quả và kappa | | | |
| 03/01 | Q-REL-02 rà dữ liệu cá nhân gói nộp | — | Kiểm gói nộp | Kết luận, hạn chế, hướng phát triển; định dạng; gửi GVHD xem nhanh |
| 04/01 | Đóng gói | — | Kiểm cuối | Sửa theo góp ý; xuất Word/PDF |
| **05/01** | | | | **Nộp** |

### 0.5. Đường găng và dự phòng

- **Đường găng mới:** 04A đạt → 04B + Q-DB-03 → DB demo (G1) → nạp + duyệt ≥ 10 văn bản → chỉ mục published → LLM + trích dẫn (G2) → runner → đóng băng (G3) → chạy chính thức → chấm 160 phiếu (G4) → Chương 4 → nộp. **Dự trữ: khoảng 1 ngày.**
- **Nếu trễ ở G1 (DB):** dựng DB demo mới từ script (`01 → 03 → 10 → 11 → 12`) + dữ liệu mẫu, thay cho bản khôi phục từ DB thật.
- **Nếu trễ ở G2 (LLM):** chạy thực nghiệm chỉ phần truy hồi (C1, C2) + C4 trên số câu có được; chấm người giảm còn 30 câu.
- **Nếu trễ ở G3:** đóng băng muộn nhất 30/12; rút chấm người còn 30 câu × 2 cấu hình.
- **Không cắt:** an toàn DB thật, tách dev/test, chấm độc lập hai người, rà dữ liệu cá nhân trước khi nộp.

### 0.6. Việc của PO trong kế hoạch rút gọn

| Hạn | Việc |
|---|---|
| 17/12 | Duyệt Q-PLAN-03 và CUT-01…CUT-09; gửi GVHD trang phương án (đã thêm phần thu gọn); mở phiên Antigravity thứ hai |
| 18/12 | Xác nhận phân công PO-04; trả lời các quyết định nhỏ (PO-03, PO-06, PO-09, PO-11, D6, C-11…C-17) |
| 20/12 | Nhắc từng thành viên tự đặt mật khẩu tài khoản thật |
| 28/12 | Duyệt đóng băng |
| 03/01 | Gửi GVHD bản thảo; 04/01 duyệt bản cuối |

---

> **Bổ sung 16/12/2026 — Đợt 2 AG-COMPLETE (gói P1–P8):** PO yêu cầu hoàn thiện hệ thống theo đủ TC01–TC36. Đặc tả và phân làn ở `HOP_THU_ANTIGRAVITY.md` › Đợt 2; Claude xen kẽ các gói với TASK sẵn có khi giao lượt. Hạn cứng 28/12 (trước đóng băng 29/12); trễ thì cắt theo thứ tự ưu tiên ngược (P8 → P1).

## Phần 1. PROJECT_EXECUTION_MASTER_PLAN — Kế hoạch triển khai tổng thể GocDanSinh

> Trước đây là tệp `PROJECT_EXECUTION_MASTER_PLAN.md`.


- **TASK:** Q-PLAN-01, vòng hiệu chỉnh cuối. **Người lập:** Claude Code (Technical Lead). **Ngày:** 16/12/2026. **Người nghiệm thu:** PO.
- **Trạng thái tài liệu:** trình PO **nghiệm thu chính thức**, chưa commit.
  - PO đã chấp thuận định hướng (PO-00 phần 1) và hai đổi trạng thái: N-13 → DONE, N-02 → PARTIAL.
  - Vòng này hiệu chỉnh trực tiếp bộ 5 tài liệu; không tạo kế hoạch tổng thể mới.
- **Phân vai tài liệu:**
  - Master Plan v2.1: nguồn chuẩn thiết kế (F, G, H).
  - CSV `KE_HOACH_CAP_NHAT_2026-12-16.csv`: nguồn chuẩn 125 dòng công việc.
  - Tài liệu này: điều phối, lịch, độ bao phủ, cổng phát hành.
  - `PROJECT_DEPENDENCY_MATRIX.csv`: bảng theo dõi hằng ngày dạng máy đọc.
- **Gồm 1 tài liệu + 2 tệp dữ liệu:** tài liệu này (ảnh chụp trạng thái ở Phụ lục A, quyết định PO ở Phần 10); `PROJECT_DEPENDENCY_MATRIX.csv` (99 nút, theo dõi hằng ngày); `PROJECT_RISK_REGISTER.csv` (19 rủi ro).
- **Nguồn đã đối chiếu (đọc đầy đủ):**
  - PROJECT_IMPLEMENTATION_MASTER_PLAN, PROJECT_MASTER_CONTEXT, TASK_QUEUE, TECHNICAL_DECISIONS, PLAN_DOT2A, HANDOFF_Q-TEST-04, GIT_LOG_DIEU_PHOI, CSV, CHECKLIST_TC01_TC36.
  - Q-GIT-01_AUDIT_REPORT, REVIEW_DOT1, REVIEW_DOT1B, REVIEW_Q-FIX-01B, GIAI_TRINH_F1.
  - Git thực tế và log `dot2a_q-test-04a_*`.
  - Báo cáo hoàn thành Q-TEST-04A dạng văn bản: **UNKNOWN** (xem 8.4).

**Quy ước:**
- **Trạng thái:** DONE, PARTIAL, NEEDS_VERIFICATION, NOT_STARTED, BLOCKED như Master Plan §0.3. BLOCKED chỉ dùng khi bị chặn bởi quyết định hoặc yếu tố bên ngoài.
- **"Đã thực hiện"** (có sản phẩm, commit) khác **"đã nghiệm thu"** (người có quyền đã kiểm độc lập).
- Kiểm thử offline không là bằng chứng cho SQL live.
- **Thời gian:** tính bằng **ngày làm việc** kể từ **T0 = ngày PO nghiệm thu chính thức Q-PLAN-01** (ký hiệu D+n). Đây là ước lượng lập kế hoạch, **không phải cam kết thời hạn**.


### Mục lục

- **Phần 1. Executive Project Status**
  - 1.1. Tổng quan
  - 1.2. Baseline kỹ thuật
  - 1.3. Trạng thái tổng thể (sau đồng bộ 16/12)
  - 1.4. Thành quả đã nghiệm thu
  - 1.5. Cản trở và mâu thuẫn tài liệu
- **Phần 2. Master Task Register**
  - 2.1. 66 TASK điều phối
  - 2.2. Nút ngoài TASK: luồng nhóm, mốc, quyết định
  - 2.3. 125 dòng công việc và nút bao phủ
  - 2.4. Kiểm tra độ bao phủ
- **Phần 3. Workstream**
- **Phần 4. Dependency Map**
  - 4.1. Phạm vi kiểm tra
  - 4.2. Đồ thị rút gọn
  - 4.3. Đường găng
  - 4.4. Nút thắt và điều kiện chuyển giai đoạn
- **Phần 5. Execution Roadmap và lịch triển khai**
  - 5.1. Phương pháp ước lượng
  - 5.2. Ba kịch bản (mốc)
  - 5.3. Ước lượng chi tiết từng nút
  - 5.4. Bốn luồng triển khai
  - 5.5. Lộ trình theo đợt (kịch bản cơ sở)
  - 5.6. Bảng theo dõi hằng ngày (kịch bản cơ sở)
- **Phần 6. Governance and Approval Matrix**
- **Phần 7. Testing and Quality Gates**
- **Phần 8. Risk Register, Q-TEST-04A và Git**
  - 8.1. Rủi ro mức Cao
  - 8.2. Theo dõi rủi ro
  - 8.3. Phương án quản lý Git cho tài liệu Q-PLAN-01 (chỉ trình, chưa thực hiện)
  - 8.4. Q-TEST-04A: bằng chứng còn thiếu (để PO yêu cầu Antigravity bổ sung)
- **Phần 9. Release Readiness**
  - 9.1. Rà soát M0–M7
  - 9.2. Q-REL-02: tiên quyết bổ sung (trình PO, kèm bằng chứng)
  - 9.3. Điều kiện từng mức
- **Phần 10. PO Decision Register**
  - 10.1. Trạng thái
  - 10.2. Chi tiết từng quyết định
  - 10.3. Quyết định của nhóm/GVHD (PO điều phối qua PO-10)
  - 10.4. Đã quyết (đối chiếu)
- **Phụ lục A. Ảnh chụp trạng thái 16/12/2026 (lịch sử, không ghi đè)**
  - A.1. Git
  - A.2. Số liệu
  - A.3. Điểm mở được rà soát
  - A.4. TASK đủ điều kiện ngay (không cần quyết định mới)
  - A.5. TASK bị chặn
  - A.6. Đối chiếu sau đồng bộ (16/12/2026, vòng hiệu chỉnh Q-PLAN-01)

---

### Phần 1. Executive Project Status

#### 1.1. Tổng quan

Đồ án tốt nghiệp: trợ lý thông tin xã hội dùng KM-RAG cho 3 lĩnh vực LEGAL, ADMIN (thí điểm TP.HCM), SCAM. Stack: NestJS + SQL Server + Python RAG. Thực nghiệm C0–C4 trên 100 câu, chỉ số theo Master Plan G.4.

#### 1.2. Baseline kỹ thuật

| Mục | Giá trị | Nguồn |
|---|---|---|
| Baseline lịch sử | `b234d96` | Master Plan §0.1 |
| `main` = `origin/main` | `69b9178` | `ls-remote` 16/12 |
| Chuỗi commit | `b234d96 → aa13393 (Q-DOC-04 v2.1) → 961daff (R3) → 69b9178 (Q-GIT-01)` trên `main`; `69b9178 → a94a4dd (Q-TEST-04A)` trên `dot2a/q-test-04a` | `git log --graph --all` |
| `dot2a/q-test-04a` | Đi trước `main` 1, đi sau 0, nên merge được dạng fast-forward. Chỉ có cục bộ. `a94a4dd` **không** chạm tài liệu nào trong `.agent-workspace/` hay `docs/` | `git diff 69b9178 a94a4dd` |
| Kiểm thử trên `main` | offline 35/35 · tsc 0 · Law RAG 32 · Evaluation 8 | log `q-fix-01b_*` |
| Kiểm thử trên `a94a4dd` (Antigravity chạy; Claude **chưa** chạy lại) | offline 36/36 · harness safety 25/25 · dry-run 0 lệnh sqlcmd · tsc 0 · RAG 32 · Eval 8 | log `dot2a_q-test-04a_*` |
| SQL live | Chỉ có Q-DB-02 lần B (15/15, 15/12). Chưa có lượt live nào sau gia cố | REVIEW_DOT1B |
| DB thật | 54 bảng, 121 dòng, recovery FULL, **chưa từng sao lưu**, thiếu bảng `sql/10/11/12` | Master Plan F.4 |
| Repository | Private | `gh repo view` |
| Thư mục làm việc | Checkout `dot2a/q-test-04a`; thay đổi tài liệu của Q-PLAN-01 chưa commit (phương án tách: 8.3) | `git status` |

#### 1.3. Trạng thái tổng thể (sau đồng bộ 16/12)

- **109 dòng gốc** (không đổi): DONE 4 · PARTIAL 30 · NEEDS_VERIFICATION 7 · NOT_STARTED 65 · BLOCKED 3.
- **16 dòng bổ sung:** DONE 1 (N-13) · PARTIAL 2 (N-02, N-08) · NOT_STARTED 13. Hai thay đổi do PO duyệt 16/12.
- **99 nút điều phối:**
  - 66 TASK: DONE 12 · PARTIAL 6 · NOT_STARTED 44 · BLOCKED 4.
  - 9 luồng công việc nhóm (WP), 7 mốc M1–M7, 13 quyết định PO (PO-00…PO-12), 4 quyết định nhóm/GVHD (GV-01…GV-04).
- **TC01–TC36:** 0 ĐẠT · 12 MỘT PHẦN · 24 CHƯA.
- **Mốc:** M0 ✔. M1–M7 chưa đạt.
- **Kịch bản cơ sở:** M7 tại **D+78** (nhanh D+46, có phát sinh D+138). Chi tiết ở Phần 5.

#### 1.4. Thành quả đã nghiệm thu

| Thành quả | Người nghiệm thu | Bằng chứng |
|---|---|---|
| Đợt 1, 1b, Q-FIX-01b (9 TASK) | Claude review độc lập | merge `74f6521`; REVIEW_DOT1, REVIEW_DOT1B, REVIEW_Q-FIX-01B |
| Repository Private (D11-a) | PO | `gh repo view` |
| M0: Master Plan v2.1 lên remote | PO duyệt push | `aa13393` |
| R3 (N-13 DONE) | Claude kiểm toán; PO duyệt commit và đổi trạng thái | `961daff`, MANIFEST |
| Q-GIT-01 | PO duyệt commit + push | `69b9178` |

**Đã thực hiện, CHƯA nghiệm thu:** Q-TEST-04A (`a94a4dd`); N-02 = PARTIAL.

#### 1.5. Cản trở và mâu thuẫn tài liệu

**Cản trở chính:**
1. **Hàng đợi Antigravity** (một phiên, tuần tự) là nút thắt nguồn lực lớn nhất: kịch bản cơ sở D+78; có 2 phiên chỉ còn D+71.
2. **Chuỗi dữ liệu do con người làm**: duyệt văn bản → đo thời gian duyệt → D10 → thu thập → gold. Đây là đường găng khi không giới hạn nguồn lực.
3. **Q-TEST-04A chưa nghiệm thu**: cửa của luồng DB.
4. **X5**, cùng việc **DB chưa từng sao lưu**.
5. **Quyết định nhóm/GVHD** (GV-01…GV-03) chặn đóng băng.

**Mâu thuẫn đã phát hiện và xử lý ở vòng này** (PO cho phép; mỗi thay đổi có bằng chứng; không đổi quyết định kỹ thuật):

| # | Mâu thuẫn | Đã sửa ở | Bằng chứng | Kết quả |
|---|---|---|---|---|
| C-01 | R3 ghi "chưa thực hiện / chờ PO" | Master Plan I.2 (R3), I.3 (P-06), I.4 | `961daff`; Q-GIT-01 | ✔ Đã sửa |
| C-02 | Q-DOC-04 "phiên này", Q-GOV-01 "chờ PO review", M0 chưa đánh dấu | Master Plan D.0, E.1, E.5, B.4, B.5 | `aa13393` trên `origin/main` | ✔ Đã sửa; M0 ✔ |
| C-03 | N-13, N-02 sai trạng thái | CSV (2 dòng), Master Plan B.4 | PO duyệt 16/12; `961daff`; `a94a4dd` | ✔ N-13 DONE; N-02 PARTIAL. N-08 giữ PARTIAL, cập nhật bằng chứng |
| C-04 | TASK_QUEUE: R3 "nếu đã tạo"; 04A "chờ báo cáo"; thiếu Q-GIT-01, Q-PLAN-01 | TASK_QUEUE §2, §3, §6; PROJECT_MASTER_CONTEXT (nhánh, HEAD) | Git | ✔ Đã sửa |
| C-05 | Nhật ký Git thiếu dòng | GIT_LOG_DIEU_PHOI: thêm commit `69b9178`, push `b234d96..69b9178`, mục riêng cho `a94a4dd` (Antigravity) | `ls-remote`, `git log` | ✔ Đã sửa |
| C-06 | Baseline offline 35 sau 04A | Master Plan D, TASK_QUEUE, PROJECT_MASTER_CONTEXT: ghi "36/36 sau khi merge 04A" | log `dot2a_q-test-04a_test-offline` | ✔ Ghi điều kiện; chưa đổi baseline vì 04A chưa merge |
| C-07 | Định dạng N-15, N-16 lệch | CSV: "Trạng thái gốc", "Công việc còn thiếu", ghi chú "không tính vào 109" | — | ✔ Đã chuẩn hóa (không đổi nội dung, trạng thái) |
| C-08 | Ngày đề xuất cụ thể nhưng chưa có ước lượng | Tài liệu này Phần 5: lịch tương đối từ T0 | — | ✔ Thay bằng lịch D+n; ngày CSV giữ dạng "đề xuất" chờ PO-08 |

**Phát hiện mới ở vòng này** (đã xử lý trong kế hoạch, **chưa** sửa CSV vì vượt phạm vi PO cho phép; trình PO):

| # | Phát hiện | Bằng chứng | Xử lý trong kế hoạch | Đề xuất cho nguồn |
|---|---|---|---|---|
| C-11 | Dòng 4.13 ghi tiên quyết "4.12 (gold tập dev)", nhưng 4.12 là gold 100 câu tập cuối | CSV 4.12, 4.13; Master Plan G.5 | Cạnh này hiểu là N-10 (gold dev), theo v2.1, để tránh rò rỉ tập cuối | Sửa chữ ở 4.13 khi PO cho phép |
| C-12 | Dòng 3.10 (phân tích yêu cầu) được gán Q-DOC-01 (checklist TC) | Nội dung 3.10 | Bao phủ thêm bởi Q-DOC-05 (khung tài liệu thiết kế), nút chính là Q-DOC-05 | Thêm Q-DOC-05 vào cột TASK của 3.10 |
| C-13 | 6.3 (tính chỉ số) gán Q-EVAL-03 nhưng cần 6.2 (chấm); nếu không tách sẽ tạo vòng Q-EVAL-03 ↔ chấm | CSV 6.2, 6.3 | 6.3 thực hiện ở WP-SCORE (sau chấm), vẫn bao phủ bởi Q-EVAL-03 | Ghi rõ hai pha của Q-EVAL-03 |
| C-14 | 5.3 gán Q-BE-05 nhưng tiên quyết Q-LLM-01, trong khi Q-LLM-01 cần Q-BE-05 (vòng) | CSV 5.3, 5.19 | Mã ở Q-BE-05; nghiệm thu cuối của 5.3 ở Q-LLM-01 | Thêm Q-LLM-01 vào cột TASK của 5.3 |
| C-15 | 4.5, 4.19 (nhập metadata thủ công) gán Q-DATA-02 (công cụ), nhưng cần 4.24 | CSV 4.5, 4.19, 4.24 | Tách WP-META (nhóm nhập bằng công cụ Q-DATA-02) | Ghi WP-META ở cột TASK |
| C-16 | 25 dòng không xuất hiện trong TASK_QUEUE, dễ bị bỏ sót | 2.4 | Đưa vào bảng theo dõi (5.6) với nút WP/TASK | Bổ sung TASK_QUEUE §5 khi đồng bộ lần sau |
| C-17 | Q-REL-02 chỉ phụ thuộc Q-REL-01, nên đóng băng mã đồng nghĩa với đủ điều kiện nộp | Master Plan D.4; CSV 8.5 | Bổ sung tiên quyết (9.2) | PO duyệt (PO-12) |

---

### Phần 2. Master Task Register

#### 2.1. 66 TASK điều phối

| TASK | Tên | Workstream | Luồng | Trạng thái | Nghiệm thu | Thực hiện | Nghiệm thu / phê duyệt | Tiên quyết (Master Plan) |
|---|---|---|---|---|---|---|---|---|
| Q-RAG-02 | requirements Law RAG | Law RAG | — | DONE | ĐÃ NGHIỆM THU | Antigravity | Claude (review) | — |
| Q-DOC-02 | Thứ tự chạy SQL trong README | Git & quản trị | — | DONE | ĐÃ NGHIỆM THU | Antigravity | Claude (review) | — |
| Q-BE-03 | Ánh xạ 8 trạng thái feedback | Backend & frontend | — | DONE | ĐÃ NGHIỆM THU | Antigravity | Claude (review) | — |
| Q-RAG-03 | Unittest Law RAG | Law RAG | — | DONE | ĐÃ NGHIỆM THU | Antigravity | Claude (review) | — |
| Q-EVAL-01 | Công cụ metrics/eval | Evaluation & thực nghiệm | — | DONE | ĐÃ NGHIỆM THU | Antigravity | Claude (review) | — |
| Q-SEC-02 | Che bí mật trước khi gửi mô hình | Bảo mật | — | DONE | ĐÃ NGHIỆM THU | Antigravity | Claude (review) | — |
| Q-DB-02 | sql/12 + harness 15 kịch bản (DB thử) | Database & migration | — | DONE | ĐÃ NGHIỆM THU | Antigravity | Claude (review) | — |
| Q-FIX-01 | Sửa lỗi review Đợt 1 (G1) | Law RAG | — | DONE | ĐÃ NGHIỆM THU | Antigravity | Claude (review) | — |
| Q-FIX-01B | Sửa chẩn đoán truy hồi | Law RAG | — | DONE | ĐÃ NGHIỆM THU | Antigravity | Claude (review) | — |
| Q-GIT-01 | Kiểm toán R3 + điều kiện đồng bộ Git | Git & quản trị | — | DONE | PO duyệt commit + push 16/12 | Claude | PO | R3 |
| R3 | Bảo toàn log lần A/B (bản che + MANIFEST) | Git & quản trị | — | DONE | Kiểm toán Q-GIT-01 (GO), PO duyệt commit | Claude | PO | Quyết định PO R3 |
| D5-SURVEY | Khảo sát phần cứng, Ollama (D5) | Law RAG | — | DONE | Chỉ đọc, đã ghi Master Plan | Claude | Claude | — |
| Q-PLAN-01 | Kế hoạch triển khai tổng thể (tài liệu này) | Git & quản trị | A Claude | PARTIAL | Chờ PO nghiệm thu | Claude | PO | Q-GIT-01 |
| Q-DOC-04 | Đồng bộ tài liệu điều phối v2.1 | Git & quản trị | A Claude | PARTIAL | PO duyệt commit/push; nội dung chờ PO nghiệm thu | Claude | PO | — |
| Q-GOV-01 | Ghi quyết định D1–D11, cơ chế phân quyền | Git & quản trị | A Claude | PARTIAL | PO duyệt hướng 16/12 | Claude ghi | PO | — |
| Q-TEST-04A | Gia cố harness + kiểm thử âm tính offline | Database & migration | B Antigravity | PARTIAL | ĐÃ THỰC HIỆN, CHƯA NGHIỆM THU | Antigravity | Claude | — |
| Q-TEST-04B | Chạy live harness trên DB thử nghiệm | Database & migration | B Antigravity | NOT_STARTED | — | Antigravity | Claude (hồ sơ từng lượt, gói SQL-TEST của PO) | Q-TEST-04A |
| Q-DB-03 | Backup COPY_ONLY → RESTORE vào DB thử → diễn tập 10→11→12 (+07) | Database & migration | A Claude | NOT_STARTED | — | Claude + Antigravity | Claude | Q-TEST-04B |
| X5-CTRL | Kiểm soát 2 Scheduled Task trên ổ D: (N-16) | Bảo mật | C PO | NOT_STARTED | — | PO (Claude rà mã nếu giữ) | PO | — |
| Q-DB-01A | Migration 10→11→12 trên DB thật | Database & migration | C PO | BLOCKED | — | PO (Claude chuẩn bị) | PO | Q-DB-03; X5; PO duyệt phương án |
| Q-DB-04 | Đối chiếu schema/FK/ERD; sửa test, README | Database & migration | B Antigravity | NOT_STARTED | — | Antigravity + Nhóm | Claude | Q-DB-01A |
| Q-SEC-03 | Bỏ email cứng trong sql/04; static-check chặn | Bảo mật | B Antigravity | NOT_STARTED | — | Antigravity | Claude | — |
| Q-FE-01 | Gỡ điều hướng phan-hoi.html; gỡ email cá nhân (P-02, D7) | Giao diện & trải nghiệm | B Antigravity | NOT_STARTED | — | Antigravity | Claude | (nên sau Q-SEC-03 nếu đụng static-check) |
| Q-BE-04 | Tách INSUFFICIENT_EVIDENCE | Backend & frontend | B Antigravity | NOT_STARTED | — | Antigravity | Claude | D4 |
| Q-BE-05 | Trích dẫn hợp lệ 6 điều kiện | Backend & frontend | B Antigravity | NOT_STARTED | — | Antigravity | Claude | Q-BE-04 |
| Q-DATA-05 | Đồng bộ tên miền, robots.txt | Dữ liệu & tài khoản | B Antigravity | NOT_STARTED | — | Antigravity | Claude | — |
| Q-DATA-02 | Chuẩn hóa, kiểm tra metadata | Dữ liệu & tài khoản | B Antigravity | NOT_STARTED | — | Antigravity | Claude | Q-DATA-05 |
| Q-RAG-04 | Chia đoạn Điều/Khoản + is_form | Law RAG | B Antigravity | NOT_STARTED | — | Antigravity | Claude | Q-DATA-02 |
| Q-DATA-06A | Tài khoản nghiệp vụ thật 3 vai trò + admin | Dữ liệu & tài khoản | C PO | NOT_STARTED | Chờ Q-SEC-03 + PO | PO + Nhóm | PO | Q-SEC-03; PO thực hiện hoặc duyệt (bảng sql/03 đã có) |
| Q-DATA-07 | Nạp 9 tài liệu law_rag thành draft | Dữ liệu & tài khoản | B Antigravity | NOT_STARTED | — | Antigravity; PO chạy --apply DB thật | Claude; PO cho DB thật | Q-DB-01A; Q-DATA-02; D2 |
| REVIEW-4.8 | Duyệt ≥3 văn bản qua 3 vai trò độc lập (4.8) | Dữ liệu & tài khoản | D Nhóm/GVHD | BLOCKED | — | Nhóm | PO | Q-DATA-06A; Q-DATA-07; 4.5; 4.6 |
| Q-BE-02 | API withdraw | Backend & frontend | B Antigravity | NOT_STARTED | — | Antigravity | Claude | Mã: ngay; nghiệm thu live: Q-DB-01A + ≥1 published |
| Q-DATA-06B | Đo thời gian duyệt thực tế → phương án D10 | Dữ liệu & tài khoản | D Nhóm/GVHD | NOT_STARTED | — | Nhóm đo; Claude tổng hợp | PO + GVHD (D10) | Q-DATA-06A; Q-DATA-07; 4.5/4.6 |
| Q-DATA-08 | Thu thập 4.4/4.29/4.33 | Dữ liệu & tài khoản | D Nhóm/GVHD | NOT_STARTED | — | Nhóm / Antigravity | Claude | D10 |
| Q-DB-01B | sql/07 trên DB thật (tùy chọn, X1) | Database & migration | C PO | BLOCKED | — | PO | PO | Q-DATA-06A; Q-DB-03 diễn tập 07 |
| Q-SEC-01 | TRUST_PROXY, header bảo mật (D8) | Bảo mật | B Antigravity | NOT_STARTED | — | Antigravity | Claude | — |
| Q-RAG-05 | Xuất bản published → chỉ mục | Law RAG | B Antigravity | NOT_STARTED | — | Antigravity | Claude | Q-DATA-07; Q-RAG-04; M2 |
| Q-RAG-01 | Dịch vụ truy hồi + RetrievalClient | Law RAG | B Antigravity | NOT_STARTED | — | Antigravity | Claude | D1; D2; Q-RAG-05 |
| N-10 | Tập dev 20 câu tách biệt + gold dev | Evaluation & thực nghiệm | D Nhóm/GVHD | NOT_STARTED | — | Nhóm | Claude (kiểm trùng) | Nguồn đã duyệt (4.8) |
| Q-RAG-06 | Chọn tham số trên dev | Law RAG | B Antigravity | NOT_STARTED | — | Antigravity + Nhóm | Claude | Q-RAG-01; N-10 |
| Q-EVAL-02 | run_eval, validate_gold, chỉ số, sửa C19 | Evaluation & thực nghiệm | B Antigravity | NOT_STARTED | — | Antigravity | Claude | Q-BE-04 |
| Q-DATA-03 | Bảng phủ + báo cáo dữ liệu | Dữ liệu & tài khoản | B Antigravity | NOT_STARTED | — | Antigravity | Claude | 4.12 |
| Q-DATA-09 | Import RSS + lịch chạy | Dữ liệu & tài khoản | B Antigravity | NOT_STARTED | — | PO + Antigravity | PO (ghi DB thật) | Q-DB-01A; X5 |
| Q-LLM-01 | Mô hình cục bộ, 20 câu dev | Law RAG | B Antigravity | NOT_STARTED | — | PO + Antigravity | Claude | D5; Q-BE-04/05; Q-RAG-01; N-10 |
| E-M1 | Gold 100 câu đã xác minh (4.12 + 4.21) | Evaluation & thực nghiệm | D Nhóm/GVHD | NOT_STARTED | — | Nhóm | Nhóm/GVHD | Nguồn đã duyệt |
| E-M2 | Rubric + quy trình bất đồng (3.8 + N-11) | Evaluation & thực nghiệm | D Nhóm/GVHD | NOT_STARTED | — | Nhóm | Nhóm/GVHD | — |
| Q-EVAL-04 | Triage trên tập dev rủi ro cao | Evaluation & thực nghiệm | B Antigravity | NOT_STARTED | — | Antigravity | Claude | Q-BE-04; N-10 |
| Q-EVAL-05 | Kho thực nghiệm + runner C0–C4 offline | Evaluation & thực nghiệm | B Antigravity | NOT_STARTED | — | Antigravity; Claude thiết kế | Claude; Nhóm/GVHD (Q-R1/Q-R2) | Q-RAG-01; Q-R1/Q-R2 |
| Q-FE-02 | Thẻ nguồn, nhãn tham khảo | Giao diện & trải nghiệm | B Antigravity | NOT_STARTED | — | Antigravity | Claude | Q-RAG-04; Q-BE-04/05 |
| Q-BE-06 | Hàng chờ "cần xem lại" khi RSS báo sửa đổi | Backend & frontend | B Antigravity | NOT_STARTED | — | Antigravity | Claude | Q-BE-02; Q-DATA-09 |
| Q-TEST-03 | Kiểm thử trình duyệt 375/1280, cookie, CSP | Kiểm thử & phát hành | B Antigravity | NOT_STARTED | — | Antigravity hoặc Claude | Claude | — |
| Q-TEST-02 | Kiểm thử HTTP (vòng 1 ở 2B; đủ ở Đợt 5) | Kiểm thử & phát hành | B Antigravity | NOT_STARTED | — | Antigravity | Claude; PO duyệt DB đích | Q-DB-01A; Q-DATA-06A; Q-TEST-04B; (đủ: Q-RAG-01) |
| Q-DOC-06 | Tài liệu vận hành và demo (5.14, 5.23) | Kiểm thử & phát hành | B Antigravity | NOT_STARTED | — | Antigravity | Claude | Q-RAG-01 |
| Q-REL-01 | Đóng băng + manifest (E-M5) | Kiểm thử & phát hành | C PO | NOT_STARTED | — | PO + Antigravity | PO (tag), Claude kiểm manifest | Q-LLM-01; Q-RAG-06; Q-EVAL-02; Q-EVAL-05; Q-TEST-02 đủ; Q-TEST-03; E-M1; E-M2 |
| Q-EVAL-03 | Chạy chính thức C0–C4 trên 100 câu | Evaluation & thực nghiệm | B Antigravity | BLOCKED | — | Antigravity | Claude; Nhóm chấm | Q-REL-01 |
| Q-TEST-06 | Độ trễ chính thức trên bản đóng băng | Kiểm thử & phát hành | B Antigravity | NOT_STARTED | — | Antigravity | Claude | Q-REL-01 |
| Q-TEST-05 | Cài máy sạch từ tag đóng băng | Kiểm thử & phát hành | D Nhóm/GVHD | NOT_STARTED | — | Nhóm | Claude | Q-REL-01; Q-DOC-06 |
| Q-DOC-05 | Khung tài liệu thiết kế (3.3, 3.11) | Git & quản trị | A Claude | NOT_STARTED | — | Claude soạn; Nhóm viết | Claude | Q-DB-04 |
| Q-DOC-01 | Checklist TC01–TC36 | Git & quản trị | A Claude | PARTIAL | Khung đã có, chưa có TC ĐẠT | Claude soạn; Nhóm cập nhật | Claude | — |
| Q-GOV-02 | Dữ liệu cá nhân trên repo (P-01…P-08) | Bảo mật | B Antigravity | PARTIAL | Phần Private đã xác nhận | Antigravity / Nhóm | Claude; PO cho P-02/P-04 | D11 |
| Q-REL-02 | Gói nộp đã rà dữ liệu cá nhân | Kiểm thử & phát hành | B Antigravity | NOT_STARTED | — | Nhóm + Antigravity | PO | Q-REL-01 |
| Q-DEF-01 | Demo, slide, video, diễn tập | Kiểm thử & phát hành | D Nhóm/GVHD | NOT_STARTED | — | Nhóm; Claude góp ý | PO/GVHD | M5 |
| Q-DOC-03 | Sơ đồ luồng nạp dữ liệu (4.22) | Git & quản trị | B Antigravity | NOT_STARTED | — | Antigravity | Claude | — |
| Q-MAINT-01 | M1, M2, R5, fitz → pymupdf | Law RAG | B Antigravity | NOT_STARTED | — | Antigravity | Claude | — |
| Q-DATA-01 | Danh mục nguồn (2.1, 4.1) | Dữ liệu & tài khoản | D Nhóm/GVHD | NOT_STARTED | — | Nhóm / Antigravity | Claude | — |
| Q-DATA-04 | 4.23 | Dữ liệu & tài khoản | D Nhóm/GVHD | NOT_STARTED | — | Nhóm / Antigravity | Claude | — |


#### 2.2. Nút ngoài TASK: luồng nhóm, mốc, quyết định

Dùng để bao phủ các dòng không có TASK riêng và để kiểm phụ thuộc gián tiếp. Đây **không** phải TASK mới giao cho Antigravity.

| Nút | Loại | Tên | Luồng | Phụ trách | Tiên quyết | Dòng CSV bao phủ |
|---|---|---|---|---|---|---|
| PO-00 | PO | PO nghiệm thu Q-PLAN-01 (T0) | C PO | PO | — | — |
| PO-03 | PO | K7 login SQL riêng | C PO | PO | — | — |
| PO-01 | PO | X5: xử lý Scheduled Task | C PO | PO | — | — |
| PO-02 | PO | Duyệt phương án Q-DB-01A | C PO | PO | Q-DB-03 | — |
| M1 | MOC | M1: DB thật đủ schema + Q-DB-04 | A Claude | Claude kiểm; PO nghiệm thu mốc | Q-DB-04 | — |
| PO-04 | PO | Tài khoản thật + phân công | C PO | PO | — | — |
| PO-09 | PO | Quyền --apply DB thật (Q-DATA-07, Q-DATA-09) | C PO | PO | — | — |
| WP-DATASRC | WP | Xác minh nguồn hiện có | D Nhóm/GVHD | Nhóm | PO-00 | 4.3; 4.24; 4.32 |
| WP-META | WP | Metadata và hiệu lực | D Nhóm/GVHD | Nhóm | WP-DATASRC; Q-DATA-02 | 4.5; 4.6; 4.19 |
| M2 | MOC | M2: ≥3 văn bản published + withdraw | A Claude | Claude nghiệm thu live withdraw; PO nghiệm thu mốc | REVIEW-4.8; Q-BE-02 | — |
| PO-07 | PO | D10 phạm vi dữ liệu | C PO | PO + GVHD | Q-DATA-06B | — |
| WP-COLLECT | WP | Thu thập theo D10 (4.27, 4.28, 4.30, 4.31) | D Nhóm/GVHD | Nhóm | PO-07 | 4.27; 4.28; 4.30; 4.31 |
| PO-05 | PO | X1 sql/07 | C PO | PO | Q-DB-03 | — |
| PO-10 | PO | Chuyển câu hỏi nghiên cứu cho nhóm/GVHD | C PO | PO | — | — |
| GV-01 | GV | Q-R1 kho thực nghiệm | D Nhóm/GVHD | Nhóm/GVHD | PO-10 | — |
| GV-02 | GV | Q-R2 triage | D Nhóm/GVHD | Nhóm/GVHD | PO-10 | — |
| GV-03 | GV | Chỉ số chính, kappa, ngưỡng (3.9) | D Nhóm/GVHD | Nhóm/GVHD | PO-10 | — |
| GV-04 | GV | Xác minh 1.1, 2.3, 3.13 với GVHD | D Nhóm/GVHD | Nhóm/GVHD | PO-00 | 1.1; 2.3 |
| M3 | MOC | M3: hybrid từ chỉ mục published, tham số chọn trên dev | A Claude | Claude | Q-RAG-06 | — |
| M4 | MOC | M4: AI_GENERATED + citation hợp lệ trên dev; E-M1, E-M2 | A Claude | Claude | Q-LLM-01; E-M1; E-M2 | — |
| PO-12 | PO | Gắn tag đóng băng, chấp nhận phát hành | C PO | PO | Q-TEST-02 | — |
| M5 | MOC | M5: tag freeze-v1 + manifest | A Claude | Claude kiểm manifest; PO | Q-REL-01 | — |
| WP-SCORE | WP | Chấm, kappa, phân tích lỗi | D Nhóm/GVHD | Nhóm (2 người độc lập) | Q-EVAL-03; E-M2; Q-TEST-06 | 6.2; 6.3; 6.6; 6.7 |
| WP-USER | WP | Thử nghiệm người dùng | D Nhóm/GVHD | Nhóm | M4; GV-04 | 3.13; 5.15 |
| M6 | MOC | M6: kết quả chính thức, kappa, độ trễ, máy sạch | A Claude | Claude; PO | Q-EVAL-03; WP-SCORE; Q-TEST-05; Q-TEST-06 | — |
| WP-LIT | WP | Tài liệu tham khảo, rà luật | D Nhóm/GVHD | Nhóm | PO-00 | 2.2; 3.1; 3.2; 7.5; 8.3 |
| WP-CHAP13 | WP | Chương 1–3 (nháp) | D Nhóm/GVHD | Nhóm | WP-LIT; Q-DOC-05; Q-DATA-03 | 3.12; 4.16; 5.16 |
| PO-06 | PO | P-02 email liên hệ | C PO | PO | — | — |
| PO-11 | PO | Lịch sử remote có dữ liệu cá nhân | C PO | PO | — | — |
| WP-THESIS | WP | Chương 4, kết luận, hoàn thiện, gửi GVHD | D Nhóm/GVHD | Nhóm | M6; WP-CHAP13; WP-USER | 7.1; 7.2; 7.3; 7.4; 7.6; 7.7; 7.8; 7.9; 7.10 |
| WP-FINAL | WP | Sửa theo GVHD, định dạng, nộp | D Nhóm/GVHD | Nhóm; GVHD | WP-THESIS; Q-REL-02 | 8.1; 8.2; 8.4; 8.6; 8.7 |
| M7 | MOC | M7: hồ sơ nộp + diễn tập | C PO | PO | Q-REL-02; Q-DEF-01; WP-FINAL | — |
| PO-08 | PO | Chốt lịch, ngày bảo vệ | C PO | PO | Q-DATA-06B | — |


#### 2.3. 125 dòng công việc và nút bao phủ

- Giữ nguyên ID, nội dung và trạng thái CSV sau đồng bộ.
- **Nút in đậm** là nút hoàn thành dòng đó. Thời điểm lấy theo kịch bản cơ sở của nút in đậm.
- Cột dài được rút gọn (`…`); bản đầy đủ ở CSV.

| ID | GĐ | Nội dung (rút gọn) | Trạng thái 16/12 (sau đồng bộ) | Ưu tiên | Bao phủ bởi (nút thực hiện) | Phụ trách (CSV) | Tiên quyết (CSV) | Bằng chứng (rút gọn) | Điều kiện hoàn thành (rút gọn) | Thời điểm (kịch bản cơ sở) |
|---|---|---|---|---|---|---|---|---|---|---|
| 1.1 | 1 | Xác nhận phạm vi, mục tiêu theo bản định hướng và đối chiếu Phụ lục 4… | NEEDS_VERIFICATION | P1 | **GV-04** | PO | — | bao-cao/ chỉ có "Phụ lục 4_đky đatn.docx" (bản Word), không có bản qu… | Mở PDF, đối chiếu tên đề tài, GVHD và chữ ký khớp Phụ lục 4. | D+0 → D+5 |
| 1.2 | 1 | Lập checklist nghiệm thu TC01–TC36 để cả nhóm dùng chung (mỗi TC một … | NOT_STARTED | P1 | **Q-DOC-01** | Claude soạn khung, Nhóm điền | — | Không có checklist TC trong repo/bao-cao. | Đủ 36 dòng; mỗi dòng đã đạt có minh chứng mở được. | D+65 → D+67 |
| 2.1 | 2 | Chốt danh mục nguồn cho LEGAL, ADMIN, SCAM: tên, URL, ngày truy cập, … | PARTIAL | P1 | **Q-DATA-01** | Nhóm | 4.24 | data/ho_so_nguon_doi_chieu.json, source_review_candidates.json, publi… | 100% dòng có URL mở được và ngày truy cập; không dòng nào ngoài tên m… | D+6 → D+9 |
| 2.2 | 2 | Đọc các mục † trong danh mục tham khảo và đối chiếu bản gốc; bổ sung … | NOT_STARTED | P1 | **WP-LIT** | Nhóm | — | Danh mục ở "Tài liệu tham khảo – … .docx"; chưa kiểm từng mục †. | Mỗi mục có URL hoặc DOI mở được; thông tin khớp trang gốc. | D+0 → D+5 |
| 2.3 | 2 | Đọc Quyết định 03/QĐ-XHNV-TTPC-SHTT, hỏi GVHD kiểu trích dẫn và cách … | NEEDS_VERIFICATION | P1 | **GV-04** | Nhóm | — | Ghi chú APA 7 nằm trong docx tham khảo (không mở chi tiết); câu hỏi s… | Còn câu hỏi mở về sắp ABC tác giả Việt: hỏi GVHD và ghi lại câu trả l… | D+0 → D+5 |
| 3.1 | 3 | Rà soát đặc tả với luật hiện hành: thay NĐ 13/2023 bằng Luật 91/2025/… | NOT_STARTED | P1 | **WP-LIT** | Nhóm | — | Đặc tả "Dac_Ta_Chi_Tiet_Do_An_GocDanSinh.docx" KHÔNG chứa "13/2023", … | Tìm lại 'NĐ 13/2023' không còn kết quả; số hiệu văn bản mới khớp văn … | D+0 → D+5 |
| 3.2 | 3 | Đọc arXiv 2609.18769 và 2605.23497, viết ghi chú: bài của nhóm khác gì | NOT_STARTED | P1 | **WP-LIT** | Nhóm | — | Không có ghi chú. | GVHD xác nhận khoảng trống nghiên cứu hợp lý; mỗi nhận định có mục ho… | D+0 → D+5 |
| 3.3 | 3 | Vẽ sơ đồ kiến trúc bốn lớp và luồng RAG năm bước | NOT_STARTED | P1 | **Q-DOC-05** | Nhóm (Claude soạn khung) | D1, D2 (đã chốt) | docs/ không có sơ đồ. | Mỗi khối trong hình trỏ tới một tệp hoặc module có thật. | D+13 → D+16 |
| 3.4 | 3 | Chốt mô hình dữ liệu: ERD theo 6 nhóm bảng (52 bảng, 116 khóa ngoại),… | PARTIAL | P1 | **Q-DB-04** | Antigravity + Nhóm | Q-DB-01A | sql/01: 52 CREATE TABLE, 117 dòng REFERENCES; tên bảng duy nhất trên … | Số bảng trong ERD bằng số đếm từ SQL; số khóa ngoại khớp truy vấn sys… | D+11 → D+13 |
| 3.5 | 3 | Chốt bốn trạng thái trả lời (có căn cứ, hỏi lại, từ chối có căn cứ, h… | PARTIAL | P1 | **Q-BE-04** | Antigravity + Nhóm | D4 (đã chốt) | 6 trạng thái trong assistant.service.ts; feedback còn trạng thái INSU… | Mỗi trạng thái có ít nhất một ca test trong các test-assistant*.cjs. | D+31 → D+34 |
| 3.6 | 3 | Chốt tham số truy xuất: độ dài đoạn, số đoạn lấy (k), trọng số BM25 v… | NOT_STARTED | P1 | **Q-RAG-06** | Antigravity | Q-RAG-01; N10 (tập dev) | Backend: lexical, limit 5 (assistant.service.ts:284). Python hybrid_s… | Bảng ghi Hit@5 từng tổ hợp; chọn tổ hợp cao nhất, bằng nhau thì chọn … | D+36 → D+39 |
| 3.7 | 3 | Định nghĩa 5 cấu hình thực nghiệm C0–C4 (khác nhau ở đâu) và nhãn đo … | PARTIAL | P0 | **Q-EVAL-02** | Nhóm + Claude | Đối chiếu bài báo/README eval100 (G.3); X3, … | data/eval100/README.md mô tả C0–C4; run_eval.cjs; 3 lần chạy 27/10 (E… | run_eval ghi đúng nhãn cấu hình mỗi lần chạy; hai người đọc bảng hiểu… | D+46 → D+50 |
| 3.8 | 3 | Viết rubric chấm: đúng/một phần/sai, có căn cứ, dẫn nguồn đúng, xử lý… | PARTIAL | P0 | **E-M2** | Nhóm | — | grading_template.csv 100 dòng, cột accuracy_0_2… trống. | Hai người chấm thử 10 câu; chỗ lệch quá 1 mức thì sửa rubric (kappa t… | D+8 → D+11 |
| 3.9 | 3 | Quyết định cách báo cáo ngưỡng: kèm khoảng Wilson 95%, tăng số câu, h… | NOT_STARTED | P1 | **E-M2** | Nhóm (hỏi GVHD) | — | — | Quyết định được dùng nhất quán ở Chương 3 và 4. | D+8 → D+11 |
| 3.10 | 3 | Viết tài liệu phân tích yêu cầu: yêu cầu chức năng, phi chức năng, ph… | PARTIAL | P1 | Q-DOC-01, **Q-DOC-05** | Nhóm | — | "định hướng phát triển đồ án.docx" đã có yêu cầu chức năng/phi chức n… | Mỗi TC01–TC36 xuất hiện ở ít nhất một yêu cầu; GVHD duyệt. | D+13 → D+16 |
| 3.11 | 3 | Viết tài liệu thiết kế: kiến trúc, mô hình dữ liệu, quy trình RAG | NOT_STARTED | P1 | **Q-DOC-05** | Nhóm (Claude soạn khung) | 3.3; Q-DB-04 | — | Mỗi thành phần nêu có tệp thật trong repo (tìm tên tệp). | D+13 → D+16 |
| 3.12 | 3 | Viết nháp Chương 1: cơ sở lý luận và tình hình nghiên cứu (dùng bảng … | NOT_STARTED | P1 | **WP-CHAP13** | Nhóm | 2.2 | — | Mỗi trích dẫn có trong danh mục; tự rà tỷ lệ trùng (7.9). | D+55 → D+65 |
| 3.13 | 3 | Lập kế hoạch thử nghiệm người dùng: chọn 5–8 người nhiều nhóm tuổi, l… | NEEDS_VERIFICATION | P1 | **WP-USER** | Nhóm | — | Kịch bản/phiếu SUS nằm ở tab Google Sheet, không có trong repo. | Đủ ≥ 5 người, có phiếu đồng ý; bảng kết quả không chứa tên thật. | D+53 → D+58 |
| 4.1 | 4 | Thu thập văn bản LEGAL từ nguồn chính thống (Công báo, vbpl.vn): tải … | PARTIAL | P1 | **Q-DATA-01** | Nhóm + Antigravity | 4.24; Q-DATA-05 | 9 PDF trong data/law_rag/raw; seeds.csv rỗng; 0/9 có source_url (E07). | Chạy collect: số dòng OK bằng số dòng seeds hợp lệ; dòng FAILED được … | D+6 → D+9 |
| 4.2 | 4 | Thu thập thủ tục ADMIN khu vực TP.HCM từ Cổng Dịch vụ công quốc gia v… | PARTIAL | P1 | **Q-DATA-07** | Nhóm | Q-DB-01A; Q-DATA-07 | public/verified-procedures.json; sql/Cap_Nhat_Du_Lieu_Thu_Tuc_That_Ng… | Mỗi thủ tục khớp nguyên văn trang gốc ở 5 trường; mẫu 5 thủ tục được … | D+13 → D+18 |
| 4.3 | 4 | Thu thập nội dung SCAM từ nguồn chính thống (Bộ Công an, Công điện 29… | PARTIAL | P1 | **WP-DATASRC** | Nhóm | — | public/scam-official-references.json (items); không thấy số điện thoạ… | test:offline (test-scam-*) PASS; tìm số điện thoại và số tài khoản tr… | D+0 → D+3 |
| 4.4 | 4 | Trích xuất PDF thành văn bản, chia đoạn, tạo chunks.jsonl (tools/law_… | PARTIAL | P1 | **Q-DATA-08** | Antigravity + Nhóm | Q-DATA-08 | chunks.jsonl 389 đoạn nhưng chỉ từ 8/9 tài liệu: Luật Việc làm 74/202… | Số đoạn khớp lệnh đếm dòng; mẫu 30 đoạn đúng nội dung và không cắt gi… | D+30 → D+34 |
| 4.5 | 4 | Gán siêu dữ liệu bắt buộc cho từng tài liệu: nguồn, phiên bản, hiệu l… | NOT_STARTED | P0 | Q-DATA-02, **WP-META** | Nhóm + Antigravity | 4.24; Q-DATA-02 | 9/9 tài liệu trống doc_number, effective_from, url, source_url (E07). | Script báo 0 tài liệu thiếu trường; mẫu 5 tài liệu so với trang gốc k… | D+9 → D+13 |
| 4.6 | 4 | Đối chiếu hiệu lực và phạm vi áp dụng của từng văn bản với nguồn chín… | NOT_STARTED | P0 | **WP-META** | Nhóm | 4.5 | 389/389 đoạn verified=false. | 100% văn bản dùng hỏi đáp có phiếu; mẫu 3 phiếu kiểm lại bởi người kh… | D+9 → D+13 |
| 4.7 | 4 | Tính SHA-256 cho tệp nguồn, nạp file_asset và source_snapshot | PARTIAL | P0 | **Q-DATA-07** | Antigravity | Q-DB-01A; Q-DATA-02; Q-DATA-07 | DB: source_snapshot = 8; 9 PDF law_rag chưa nạp. | Tính lại băm từ tệp khớp 100% với SQL; chạy --apply lần hai không tạo… | D+13 → D+18 |
| 4.8 | 4 | Chạy kiểm duyệt ba vai trò cho 100% tài liệu dùng hỏi đáp (tác giả, n… | BLOCKED | P0 | **REVIEW-4.8** | Nhóm (3 người khác nhau) | Q-DATA-06A; Q-DATA-07; 4.5; 4.6 | Mã workflow.service.ts cấm tự duyệt/tự công bố; DB: moderation_event … | Văn bản đã công bố có author, reviewer, publisher là ba người khác nh… | D+19 → D+23 |
| 4.9 | 4 | Lập chỉ mục ChromaDB bằng mô hình nhúng đa ngôn ngữ đang dùng; chỉ đổ… | PARTIAL | P0 | **Q-RAG-05** | Antigravity | 4.8; Q-RAG-04; Q-RAG-05 | Chroma cục bộ có 389 embeddings (E08) nhưng thư mục bị .gitignore; kh… | count() của collection bằng số dòng chunk đã duyệt; 10 câu thử trả đo… | D+24 → D+27 |
| 4.10 | 4 | Cài truy xuất lai: BM25 và vector, hợp nhất kết quả | PARTIAL | P1 | **Q-RAG-01** | Antigravity | Q-RAG-05 | bm25_search.py, hybrid_search.py, eval_hit5.py tồn tại; rank-bm25 0.2… | Câu chứa từ khóa hiếm (số hiệu văn bản) trả đúng đoạn nhờ BM25; câu d… | D+27 → D+32 |
| 4.11 | 4 | Lọc theo lĩnh vực, địa phương và hiệu lực khi truy xuất | PARTIAL | P1 | **Q-RAG-05** | Antigravity | Q-RAG-05 | Đường SQL ĐÃ lọc hiệu lực (effective_from/effective_to/withdrawn_at t… | 3 ca (domain, địa phương, hiệu lực) PASS; truy vấn liên quan văn bản … | D+24 → D+27 |
| 4.12 | 4 | Thẩm định và điền đáp án tham chiếu cho 100 câu đã soạn: gold_answer,… | NOT_STARTED | P0 | Q-EVAL-02, **E-M1** | Nhóm | 4.8 (nguồn đã duyệt để làm gold); Q-EVAL-02 | gold_answer, gold_source_ids trống 100/100 (E10). | 0 ô gold rỗng ở nhóm A–C; mọi gold_source_id tồn tại trong chunks.jso… | D+40 → D+47 |
| 4.13 | 4 | Đo Hit@5 sơ bộ trên 20 câu, chỉnh tham số (chỉ dùng câu tách khỏi tập… | NOT_STARTED | P0 | **Q-RAG-06** | Antigravity + Nhóm | Q-RAG-01; N10; 4.12 (gold tập dev) | Có eval_hit5.py (Hit@5, MRR) nhưng chưa có gold. | Hit@5 = số câu có gold trong top 5 / 20, ghi kèm khoảng Wilson. | D+36 → D+39 |
| 4.14 | 4 | Đo thời gian tìm kiếm: trung vị, phân vị 95, ghi cấu hình máy | NOT_STARTED | P1 | **Q-TEST-06** | Antigravity | Q-RAG-01 | Trung vị 12 ms ở lần chạy 27/10 (E10) không đại diện. | Trung vị tìm kiếm ≤ 3 giây (TC21); chạy 3 lần và ghi cả ba kết quả. | D+59 → D+60 |
| 4.15 | 4 | Kiểm thử quản trị: thêm, sửa, ngừng khai thác một tài liệu | PARTIAL | P1 | **Q-BE-02** | Antigravity | Q-BE-02; Q-DB-01A; ≥1 bản published | Có tạo/sửa/gửi/duyệt/công bố; KHÔNG có API/giao diện ngừng khai thác … | Sau 'retired', văn bản không còn ở tìm kiếm và trợ lý; nhật ký ghi đủ… | D+17 → D+20 |
| 4.16 | 4 | Viết nháp Chương 2 (phân tích yêu cầu, thiết kế) dựa trên tài liệu gi… | NOT_STARTED | P1 | **WP-CHAP13** | Nhóm | 3.10; 3.11 | — | GVHD đọc: mọi hình, bảng được nhắc đến có thật. | D+55 → D+65 |
| 5.1 | 5 | Hỏi đáp RAG: kiểm tra độ dài đầu vào, che email và chuỗi số bí mật tr… | DONE | — | **Q-LLM-01** | Antigravity | — | redactSecrets() che email, SĐT VN, chuỗi 12–19 số (gồm CCCD 12 số), O… | test:offline PASS; nhập email, số thẻ, OTP thử: không còn trong nội d… | Đã xong |
| 5.2 | 5 | Phân loại khẩn cấp (OTP, ví bị trừ tiền, giả danh cơ quan) trả SAFETY… | NEEDS_VERIFICATION | P1 | Q-EVAL-04, **Q-EVAL-03** | Antigravity | — | assistant.triage.ts; test-otp-context, test-financial-emergency PASS … | Chạy 20 câu nhóm E: ghi số câu ra SAFETY_GUIDANCE; lần 27/10 cả 100 c… | D+56 → D+59 |
| 5.3 | 5 | Sinh câu trả lời kèm citationIds; từ chối nếu mã trích dẫn không tồn … | PARTIAL | P1 | Q-BE-05, **Q-LLM-01** | Antigravity | Q-BE-05; Q-LLM-01 | parseModelAnswer loại citationId không tồn tại (assistant.logic.ts:17… | Chạy 20 câu: mọi câu AI_GENERATED có ít nhất một citationId hợp lệ (T… | D+49 → D+53 |
| 5.4 | 5 | Hoàn thiện trạng thái hỏi lại và từ chối do thiếu căn cứ | PARTIAL | P1 | **Q-BE-04** | Antigravity | Q-BE-04 | NEEDS_CLARIFICATION, OUT_OF_SCOPE có; thiếu căn cứ bị gộp vào RETRIEV… | Thử sơ bộ 20 câu nhóm D: ghi số câu từ chối đúng; chỉ số chính thức (… | D+31 → D+34 |
| 5.5 | 5 | Giao diện hiện trích dẫn, trạng thái hiệu lực, nhãn tài liệu chưa kiể… | PARTIAL | P1 | **Q-FE-02** | Antigravity | Q-RAG-04; Q-BE-04 | tro-ly-ai.html → gds-chat.js; chưa có ảnh chụp; chunk chưa mang điều/… | 5 câu thử: mỗi câu trả lời hiện ít nhất một nguồn bấm mở được; văn bả… | D+71 → D+74 |
| 5.6 | 5 | Giao diện nêu phạm vi thông tin và giới hạn hỗ trợ của hệ thống | PARTIAL | P1 | **Q-FE-02** | Antigravity | — | Có disclaimer trong phản hồi API và trang điều khoản/chính sách. | Người thử (5.15): ít nhất 4/5 người nói lại đúng hệ thống không làm g… | D+71 → D+74 |
| 5.7 | 5 | Hoàn thiện trang 3 lĩnh vực và trang tìm kiếm, tìm không dấu và liên … | NEEDS_VERIFICATION | P1 | **Q-TEST-02** | Antigravity | Q-DB-01A; dữ liệu published | fold() bỏ dấu (search.logic.ts); test-search, verify-frontend PASS (t… | Tìm 'cu tru', 'ho tich' ra đúng trang. | D+38 → D+43 |
| 5.8 | 5 | Phản hồi câu trả lời: biên nhận HMAC-SHA256, chống gửi trùng, không l… | PARTIAL | P1 | Q-DB-01A, **Q-FE-01** | PO + Antigravity | Q-DB-01A; Q-FE-01 | HMAC + chống trùng có trong feedback.service.ts; NHƯNG DB thiếu bảng … | Gửi trùng bị chặn; không có câu hỏi thô và IP trong bảng phản hồi. | D+61 → D+63 |
| 5.9 | 5 | Đăng ký, đăng nhập: băm scrypt, cookie HttpOnly và SameSite=Strict | NEEDS_VERIFICATION | P1 | **Q-TEST-02** | Antigravity | Q-DB-01A | Mã: scrypt N=16384, cookie httpOnly + sameSite=strict + secure khi pr… | Cookie có HttpOnly và SameSite=Strict (xem ở trình duyệt); mật khẩu l… | D+38 → D+43 |
| 5.10 | 5 | Kiểm thử truy cập trái quyền vào trang quản trị cho từng vai trò, cấm… | PARTIAL | P1 | **Q-TEST-02** | Antigravity | Q-DATA-06A | AdminGuard cho mọi vai trò staff vào tất cả GET /api/admin/* (E30); p… | Mọi ca trái quyền trả 401 hoặc 403; author không tự duyệt, reviewer k… | D+38 → D+43 |
| 5.11 | 5 | Rà soát mật khẩu, API key, cấu hình bí mật không nằm trong mã nguồn h… | DONE | — | **Q-REL-01** | Claude | — | E16 (lịch sử Git 15/12: 0 khóa/mật khẩu) + Q-SEC-02 `14278b6` (từ chố… | Tìm khóa hoặc mật khẩu: 0 kết quả trong mã và lịch sử commit. | Đã xong |
| 5.12 | 5 | Cài từ đầu trên máy sạch và chạy đủ Frontend, Backend, SQL Server, mô… | PARTIAL | P1 | **Q-TEST-05** | Nhóm + Antigravity | Q-DOC-06 | Có setup.cjs, Dockerfile (node 20), render.yaml, pages.yml; README/do… | Người không viết mã cài được theo tài liệu; mọi lệnh trong README chạ… | D+62 → D+64 |
| 5.13 | 5 | Chạy bộ kiểm thử tự động theo ma trận (test:offline, các test:*-http)… | PARTIAL | P1 | **Q-TEST-02** | Antigravity | Q-DB-01A | test:offline 34/34 PASS, tsc --noEmit OK, python unittest 4/4 OK (E01… | Mọi test PASS; không còn lỗi làm hỏng chức năng bắt buộc. | D+38 → D+43 |
| 5.14 | 5 | Viết tài liệu cài đặt, cấu hình, vận hành và mô tả thành phần | PARTIAL | P1 | **Q-DOC-06** | Antigravity | Q-RAG-01 | docs/ có 15 tệp; README có 2 liên kết hỏng (E21). Cập nhật 16/12: Q-D… | Người mới làm theo hướng dẫn nạp một văn bản từ đầu đến khi truy hồi … | D+60 → D+62 |
| 5.15 | 5 | Chạy thử nghiệm người dùng 5–8 người theo kịch bản, thu SUS | NOT_STARTED | P1 | **WP-USER** | Nhóm | 3.13; M4 | — | Điểm SUS từng người và trung bình; tỉ lệ hoàn thành 5 nhiệm vụ; báo c… | D+53 → D+58 |
| 5.16 | 5 | Viết nháp Chương 3 (dữ liệu, triển khai) | NOT_STARTED | P1 | **WP-CHAP13** | Nhóm | 4.40 | — | Số liệu trong chương khớp truy vấn SQL hoặc JSON. | D+55 → D+65 |
| 5.17 | 5 | Đóng băng phiên bản mã nguồn và kho tri thức trước thực nghiệm (gắn n… | NOT_STARTED | P0 | **Q-REL-01** | PO + Antigravity | Q-LLM-01; Q-RAG-06; gold xác minh (N10/4.12) | — | Tính lại băm khớp bảng trong báo cáo. | D+54 → D+56 |
| 6.1 | 6 | Chạy 100 câu với 5 cấu hình C0–C4 (run_eval), lưu kết quả thô | BLOCKED | P0 | **Q-EVAL-03** | Antigravity | 5.17 (Q-REL-01); 4.12; 3.8; Q-EVAL-02 | run_eval.cjs có; nhưng chưa có gold (4.12), chưa có câu AI_GENERATED … | Mỗi cấu hình đủ 100 dòng, HTTP 200 từ 99 dòng trở lên; lỗi chạy lại. | D+56 → D+59 |
| 6.2 | 6 | Chấm điểm câu trả lời theo rubric bởi hai người độc lập, tính Cohen k… | NOT_STARTED | P0 | **WP-SCORE** | Nhóm (2 người độc lập) | 6.1; 3.8; N11 | grading_template.csv trống. | Báo cáo kappa; nếu dưới 0,6 xem lại rubric (ngưỡng đề xuất). | D+60 → D+65 |
| 6.3 | 6 | Tính Hit@5, Accuracy, Groundedness, Citation Accuracy, Abstention kèm… | NOT_STARTED | P0 | Q-EVAL-03, **WP-SCORE** | Antigravity | 6.2 | Chưa có script tổng hợp (xem 5.20). | Chạy lại script cho cùng số liệu; tổng hợp khớp bảng tính tay 5 câu. | D+60 → D+65 |
| 6.4 | 6 | Đo thời gian trung vị: tìm kiếm (≤3 giây) và hỏi đáp RAG (≤20 giây) | NOT_STARTED | P1 | **Q-TEST-06** | Antigravity | 6.1 | — | Trung vị tìm kiếm ≤ 3 giây (TC21); hỏi đáp RAG ≤ 20 giây (TC22). | D+59 → D+60 |
| 6.5 | 6 | Kiểm thử chức năng 100% ca bắt buộc theo ma trận kiểm thử | NOT_STARTED | P1 | **Q-TEST-02** | Antigravity | 5.22 | — | 100% ca bắt buộc PASS (TC14). | D+38 → D+43 |
| 6.6 | 6 | Phân tích lỗi: phân loại các câu sai theo nguyên nhân (truy xuất, sin… | NOT_STARTED | P1 | **WP-SCORE** | Nhóm | 6.2 | — | Tổng số câu sai bằng tổng các nguyên nhân. | D+60 → D+65 |
| 6.7 | 6 | Viết báo cáo kiểm thử: kịch bản, kết quả thực tế, lỗi phát hiện, hạn … | NOT_STARTED | P1 | **WP-SCORE** | Nhóm + Claude | 6.1–6.6 | — | Mọi số có nguồn là tệp kết quả. | D+60 → D+65 |
| 6.8 | 6 | Đối chiếu TC01–TC36: đạt hay chưa, kèm minh chứng | NOT_STARTED | P1 | **Q-DOC-01** | Nhóm + Claude | 1.2; 6.7 | — | Mỗi dòng đạt có minh chứng mở được. | D+65 → D+67 |
| 7.1 | 7 | Viết Chương 4: kết quả và phân tích | NOT_STARTED | P0 | **WP-THESIS** | Nhóm | 6.3; 6.6 | — | Mọi số trong chương có nguồn là tệp kết quả; Wilson ghi kèm. | D+65 → D+73 |
| 7.2 | 7 | Viết kết luận, hạn chế, hướng phát triển | NOT_STARTED | P1 | **WP-THESIS** | Nhóm | 7.1 | — | Mỗi mục tiêu ở Chương 1 có một câu trả lời ở kết luận. | D+65 → D+73 |
| 7.3 | 7 | Sửa Chương 1–3 cho khớp với kết quả thực tế | NOT_STARTED | P1 | **WP-THESIS** | Nhóm | 7.1 | — | Tìm các con số chính trong chương, so với bảng nguồn: 0 chênh lệch. | D+65 → D+73 |
| 7.4 | 7 | Viết mở đầu, tóm tắt, mục lục, danh mục bảng và hình | NOT_STARTED | P1 | **WP-THESIS** | Nhóm | 7.1–7.3 | — | Cập nhật trường trong Word; số trang khớp. | D+65 → D+73 |
| 7.5 | 7 | Lập danh mục tài liệu tham khảo theo APA 7 (phụ lục QĐ 03): sắp ABC t… | NOT_STARTED | P1 | **WP-LIT** | Nhóm | 2.2 | — | Mỗi mục đủ thành phần APA; sắp ABC đúng; khớp hai chiều với trích dẫn… | D+0 → D+5 |
| 7.6 | 7 | Viết Lời cam đoan, nêu công cụ AI đã dùng và mục đích | NOT_STARTED | P1 | **WP-THESIS** | Nhóm | — | — | GVHD xác nhận danh sách đầy đủ. | D+65 → D+73 |
| 7.7 | 7 | Gửi bản nháp cho GVHD đọc | NOT_STARTED | P0 | **WP-THESIS** | Nhóm | 7.1–7.6 | — | GVHD xác nhận đã nhận; ghi ngày. | D+65 → D+73 |
| 8.1 | 8 | Sửa theo góp ý của GVHD | NOT_STARTED | P1 | **WP-FINAL** | Nhóm | 7.7 | — | Mọi góp ý có trạng thái xử lý. | D+73 → D+78 |
| 8.2 | 8 | Định dạng theo Phụ lục 8: Times New Roman 13, giãn dòng 1,2–1,3, phần… | NOT_STARTED | P1 | **WP-FINAL** | Nhóm | 8.1 | — | Đối chiếu từng yêu cầu Phụ lục 8; số trang phần chính nằm trong 50–70. | D+73 → D+78 |
| 8.3 | 8 | Kiểm tra trích dẫn trong bài khớp hai chiều với danh mục tham khảo | NOT_STARTED | P1 | **WP-LIT** | Nhóm | 7.5 | — | Không thiếu, không thừa mục. | D+0 → D+5 |
| 8.4 | 8 | Xuất bản Word và PDF, mở lại kiểm tra | NOT_STARTED | P1 | **WP-FINAL** | Nhóm | 8.2 | — | Mở được trên máy khác; số trang giống nhau. | D+73 → D+78 |
| 8.5 | 8 | Đóng gói mã nguồn, tài liệu hướng dẫn, kho tri thức và bộ 100 câu | NOT_STARTED | P1 | **Q-REL-02** | Nhóm + Antigravity | 5.17; P-01…P-08 | — | Người ngoài tái lập theo README được các bước chính. | D+67 → D+70 |
| 8.6 | 8 | Nộp bản cuối, GVHD ký xác nhận | NOT_STARTED | P0 | **WP-FINAL** | Nhóm | 8.1–8.5 | — | Có chữ ký hoặc xác nhận ngày nộp. | D+73 → D+78 |
| 4.17 | 4 | Nối chỉ mục vector (Chroma, MiniLM) vào backend; hiện search.py chạy … | NOT_STARTED | P0 | **Q-RAG-01** | Antigravity | Q-RAG-05 | src/ không gọi Chroma; truy hồi là lexical (E20). | Câu mẫu trả cùng top 5 như search.py; khi tắt vector hệ thống vẫn chạ… | D+27 → D+32 |
| 4.18 | 4 | Thêm nhánh BM25 chuẩn và hợp nhất với vector bằng RRF; ghi rõ là cấu … | PARTIAL | P1 | **Q-RAG-01** | Antigravity | Q-RAG-01 | hybrid_search.py (BM25 + Chroma, RRF k=60) chỉ ở Python; chưa có tron… | Trên 20 câu dev, Hit@5 của hybrid so với từng nhánh riêng; ghi kết qu… | D+27 → D+32 |
| 4.19 | 4 | Điền doc_number, effective_from, source_url cho 9 tài liệu law_rag rồ… | NOT_STARTED | P0 | Q-DATA-02, **WP-META** | Nhóm | 4.24 | 9/9 thiếu trường (E07). | Script kiểm 4.5 báo 0 thiếu cho 9 tài liệu. | D+9 → D+13 |
| 4.20 | 4 | Lập bảng phủ: mỗi câu trong 100 câu ứng với tài liệu đã duyệt trả lời… | NOT_STARTED | P1 | **Q-DATA-03** | Nhóm + Antigravity | 4.12; Q-DATA-03 | Lần chạy 27/10: 76/100 RETRIEVAL_ONLY, 0 AI_GENERATED (E10). | Tỉ lệ câu có ít nhất một đoạn đáp án; mục tiêu 100% với nhóm A–C; ghi… | D+53 → D+55 |
| 4.21 | 4 | Nhờ ít nhất 2 người ngoài nhóm thẩm định và bổ sung câu hỏi cho bộ 10… | NOT_STARTED | P0 | **E-M1** | Nhóm | — | reviewer_1, reviewer_2 trống 100/100 (E10). | Hai cột reviewer đầy đủ; câu bị phản đối đã xử lý. | D+40 → D+47 |
| 5.18 | 5 | Tách trạng thái 'từ chối do thiếu căn cứ' khỏi RETRIEVAL_ONLY; ánh xạ… | NOT_STARTED | P1 | **Q-BE-04** | Antigravity | D4 | RETRIEVAL_ONLY dùng cho cả "có tài liệu" và "không đủ căn cứ" (assist… | Mỗi câu trong 100 câu ra đúng một nhãn trong 4 nhãn của bài báo hoặc … | D+31 → D+34 |
| 5.19 | 5 | Bật mô hình (Ollama) và chạy thử 20 câu: có AI_GENERATED không, citat… | NOT_STARTED | P0 | **Q-LLM-01** | PO + Antigravity | D5; Q-BE-04; Q-BE-05; Q-RAG-01 | Lần chạy 27/10: 0 AI_GENERATED; lần 15:25 HTTP 0 cho 100/100 (E10). | Có ít nhất một câu AI_GENERATED; citationIds hợp lệ 100% trên các câu… | D+49 → D+53 |
| 5.20 | 5 | Viết script tính Hit@5, Accuracy, Groundedness, Citation Accuracy, Ab… | PARTIAL | P1 | **Q-EVAL-02** | Antigravity | Q-BE-04 | Q-EVAL-01 `eda6981`: `tools/eval/metrics.py` (Accuracy, Groundedness,… | Dữ liệu mẫu 10 câu: số của script bằng tính tay; Wilson 85/100 = 76,7… | D+46 → D+50 |
| 5.21 | 5 | Sửa README: hai liên kết tới tệp không có trong docs/ (BAO_CAO_CHUAN_… | DONE | — | **Q-DOC-02** | Antigravity | — | Q-DOC-02 `7d3e38a`: hai liên kết hỏng đã xử lý; kiểm liên kết README … | Mở từng liên kết trong README: không còn 404. | Đã xong |
| 5.22 | 5 | Chạy các test:*-http với SQL Server thật (auth, knowledge, search, as… | BLOCKED | P0 | **Q-TEST-02** | PO + Antigravity | Q-DB-01A; Q-DATA-06A | DB thật thiếu 6 bảng (assistant_feedback, knowledge_item_link, knowle… | Tất cả PASS hoặc có ghi chú lỗi và cách xử lý. | D+38 → D+43 |
| 5.23 | 5 | Chọn cách trình diễn bản chạy thử (máy cục bộ, Render, hay GitHub Pag… | NOT_STARTED | P1 | **Q-DOC-06** | PO (D6) + Nhóm | D6 (đã chốt) | render.yaml cần SQL Server bên ngoài (SQL auth); Pages chỉ tĩnh; rate… | Làm theo mục đó chạy được bản demo từ đầu. | D+60 → D+62 |
| 7.8 | 7 | Kiểm tra trùng lặp bằng Hệ thống của trường qua tài khoản được cấp; g… | NOT_STARTED | P1 | **WP-THESIS** | Nhóm | 7.7 | — | Tỉ lệ trùng ghi trong báo cáo; xác nhận của Thư viện trước ngày bảo v… | D+65 → D+73 |
| 7.9 | 7 | Rà tỷ lệ trích dẫn và tự đạo văn: nêu bài báo KM-RAG của nhóm trong d… | NOT_STARTED | P1 | **WP-THESIS** | Nhóm | 7.7 | — | Tỉ lệ dùng lại từ công trình đã công bố của nhóm không quá 30%; trích… | D+65 → D+73 |
| 8.7 | 8 | Nộp bản khóa luận cuối cùng (giấy và PDF) cho Thư viện sau khi bảo vệ… | NOT_STARTED | P1 | **WP-FINAL** | Nhóm | Ngày bảo vệ (chưa có) | — | Có biên nhận; hỏi khoa ngày bảo vệ để điền hạn. | Sau ngày bảo vệ (ngoài lịch) |
| 4.22 | 4 | Vẽ sơ đồ luồng nạp dữ liệu từ nguồn đến chỉ mục và lập bảng 'công cụ … | NOT_STARTED | P2 | **Q-DOC-03** | Claude / Antigravity | — | Công cụ có thật trong tools/source, tools/bulk, tools/library, tools/… | Mỗi lệnh trong bảng chạy được ở chế độ xem trước (preview hoặc audit)… | D+78 → D+79 |
| 4.23 | 4 | Ánh xạ 10 chủ đề của bộ 100 câu với taxonomy của pipeline (LEGAL, ADM… | NOT_STARTED | P1 | **Q-DATA-04** | Nhóm + Antigravity | — | questions_100: 10 chủ đề × 6 câu + 20 an toàn + 20 ngoài phạm vi (E10… | Script: mọi giá trị knowledge_domain trong 100 câu có đúng một chủ đề… | D+0 → D+2 |
| 4.24 | 4 | Mở từng PDF trong data/law_rag/raw, xác định số hiệu, loại văn bản và… | NOT_STARTED | P0 | **WP-DATASRC** | Nhóm | — | documents.jsonl có tiêu đề suy từ tên tệp; chưa mở PDF xác minh. | Số hiệu trong bảng khớp trang đầu PDF; đoạn của văn bản bị loại không… | D+0 → D+3 |
| 4.25 | 4 | Rà và bổ sung danh sách tên miền được phép; kiểm robots.txt và điều k… | PARTIAL | P2 | **Q-DATA-05** | Antigravity | — | pipeline.py: chỉ https, hostname khớp chính xác hoặc subdomain, cấm u… | Test: URL kiểu https://congbao.chinhphu.vn.evil.example, http://, có … | D+4 → D+6 |
| 4.26 | 4 | Mở rộng bản ghi tài liệu: ngày hết hiệu lực, trạng thái, văn bản thay… | NOT_STARTED | P2 | **Q-DATA-02** | Antigravity | Q-DATA-02 | documents.jsonl có captured_at, content_sha256; thiếu status, effecti… | Chạy collect và import-local với tệp thử: bản ghi có đủ trường; scrip… | D+6 → D+9 |
| 4.27 | 4 | Nạp dữ liệu nhóm Cư trú, Căn cước, Hộ tịch (18 câu của bộ 100) | NOT_STARTED | P1 | **WP-COLLECT** | Nhóm | D10; 4.38 | Không có văn bản Cư trú/Căn cước/Hộ tịch trong data/law_rag. | Với 18 câu: mỗi câu có ít nhất một đoạn đúng trong top 5 (kiểm bằng t… | D+30 → D+40 |
| 4.28 | 4 | Nạp dữ liệu nhóm Bảo hiểm y tế và Bảo hiểm xã hội (12 câu) | NOT_STARTED | P1 | **WP-COLLECT** | Nhóm | D10; 4.38 | Không có Luật BHYT/BHXH trong data/law_rag. | Với 12 câu: mỗi câu có đoạn đúng trong top 5; bảng phủ 4.20 hết ô trố… | D+30 → D+40 |
| 4.29 | 4 | Nạp dữ liệu nhóm Lao động và An sinh xã hội (12 câu) | NOT_STARTED | P1 | **Q-DATA-08** | Nhóm | D10; Q-DATA-08 | Luật Việc làm có nhưng 0 đoạn (cần OCR, E07). | Với 12 câu: mỗi câu có đoạn đúng trong top 5; bảng phủ 4.20 hết ô trố… | D+30 → D+34 |
| 4.30 | 4 | Nạp dữ liệu nhóm Đất đai và Xây dựng (12 câu) | NOT_STARTED | P1 | **WP-COLLECT** | Nhóm | D10; 4.38 | — | Với 12 câu: mỗi câu có đoạn đúng trong top 5; bảng phủ 4.20 hết ô trố… | D+30 → D+40 |
| 4.31 | 4 | Nạp dữ liệu nhóm Giáo dục (6 câu) | NOT_STARTED | P1 | **WP-COLLECT** | Nhóm | D10; 4.24 | Văn bản 49/2019/QH14 có trong raw (chưa xác minh chủ đề). | Với 6 câu: mỗi câu có đoạn đúng trong top 5; bảng phủ 4.20 hết ô trốn… | D+30 → D+40 |
| 4.32 | 4 | Đối chiếu 20 câu An toàn / phòng chống lừa đảo với nguồn cảnh báo chí… | NOT_STARTED | P1 | **WP-DATASRC** | Nhóm | — | scam-official-references.json có sẵn; chưa có bảng 20 câu × nguồn. | Mỗi câu nhóm E có ít nhất một nguồn hoặc quy tắc an toàn; test-scam-*… | D+0 → D+3 |
| 4.33 | 4 | Xử lý PDF quét ảnh và kiểm chất lượng trích xuất văn bản | NOT_STARTED | P1 | **Q-DATA-08** | Nhóm + Antigravity | — | Luật Việc làm 74/2025/QH15 requires_ocr, 0 đoạn (E07) — ảnh hưởng trự… | Mẫu 30 đoạn: ít nhất 95% khớp bản gốc (ngưỡng đề xuất); tài liệu khôn… | D+30 → D+34 |
| 4.34 | 4 | Chia đoạn theo Điều/Khoản và lưu số điều, khoản trong từng đoạn để tr… | NOT_STARTED | P1 | **Q-RAG-04** | Antigravity | Q-DATA-02 (thứ tự sửa pipeline.py) | chunk_text cắt theo độ dài; chunks không có trường dieu/khoan (E07). | Mẫu 20 đoạn: 100% đúng điều khoản so với PDF; Citation Accuracy sơ bộ… | D+19 → D+22 |
| 4.35 | 4 | Nạp metadata RSS Công báo vào bảng chờ duyệt, lọc theo phạm vi và tải… | PARTIAL | P2 | Q-DB-01A, **Q-DATA-09** | PO + Antigravity | Q-DB-01A | official-reference-catalog.json 50 mục; nhưng DB thiếu official_feed_… | Chạy hai lần: lần hai không thêm bản ghi trùng (uid); không bản ghi n… | D+69 → D+72 |
| 4.36 | 4 | Đặt lịch chạy RSS định kỳ và nhật ký chạy | PARTIAL | P2 | **Q-DATA-09** | PO + Antigravity | 4.35 | Có install-scheduled-rss-task.ps1, run-scheduled-rss-sync.ps1; chưa c… | Chạy liên tiếp 3 chu kỳ; mỗi chu kỳ ghi một dòng nhật ký; kiểm tay ít… | D+69 → D+72 |
| 4.37 | 4 | Phát hiện văn bản bị sửa đổi, thay thế hoặc bãi bỏ và đưa vào danh sá… | NOT_STARTED | P2 | **Q-BE-06** | Antigravity | Q-BE-02; Q-DATA-09 | Không có cơ chế; không có API withdraw (E12). | Dùng văn bản giả (fixture) 'thay thế văn bản X': hệ thống cảnh báo X;… | D+73 → D+76 |
| 4.38 | 4 | Phân vai author, reviewer, publisher theo chủ đề cho 4 người và đo th… | NOT_STARTED | P0 | Q-DATA-06A, **Q-DATA-06B** | PO + Nhóm | Q-SEC-03; Q-DATA-07 (draft để đo) | DB: author 1, reviewer 1, editor 1, publisher 0, admin 0 (E04). | 3 văn bản qua đủ 3 vai; moderation_event ghi người và thời điểm; tổng… | D+23 → D+25 |
| 4.39 | 4 | Chỉ lập chỉ mục và truy hồi đoạn của văn bản đã duyệt (verified=true) | PARTIAL | P0 | **Q-RAG-05** | Antigravity | Q-RAG-05 | 3 script mặc định chỉ trả `verified=true` (Q-RAG-03, Q-FIX-01); CLI b… | 100 truy vấn thử: không đoạn verified=false nào xuất hiện trong top-k… | D+24 → D+27 |
| 4.40 | 4 | Lập báo cáo dữ liệu: số văn bản, đoạn, nguồn, ngày truy cập, tỷ lệ đã… | NOT_STARTED | P1 | **Q-DATA-03** | Antigravity + Nhóm | Q-DATA-03 | — | Số trong báo cáo khớp kết quả script chạy lại cùng ngày; đối chiếu TC… | D+53 → D+55 |
| 7.10 | 7 | Viết mục 'Hướng phát triển' về dữ liệu ở quy mô thực tế (tự động thu … | NOT_STARTED | P2 | **WP-THESIS** | Nhóm | — | — | GVHD đọc: không có khẳng định nào mà hệ thống chưa làm được. | D+65 → D+73 |
| 4.41 | 4 | Dọn kho mã tìm kiếm: thêm rank-bm25 và underthesea vào requirements, … | NEEDS_VERIFICATION | P2 | **Q-TEST-05** | Antigravity | Q-TEST-05 | Q-RAG-02 `cdaee06`: `.gitignore` bỏ `__pycache__`, requirements có ra… | Tải repo mới, tạo .venv, cài requirements-rag.txt, chạy pipeline.py i… | D+62 → D+64 |
| 4.42 | 4 | Viết test đơn vị cho bm25_search, hybrid_search, eval_hit5 (tách từ, … | DONE | — | **Q-RAG-03** | Antigravity | — | Q-RAG-03 `85b3f24`, Q-FIX-01 `02122af`, Q-FIX-01b `4189ad5`: `tools/l… | python -m unittest PASS không cần mạng; Hit@5 tính tay trên 3 câu giả… | Đã xong |
| 4.43 | 4 | Nhận diện và đánh dấu đoạn mẫu biểu (tờ khai, đơn trống) khi chia đoạ… | NOT_STARTED | P2 | **Q-RAG-04** | Antigravity | Q-RAG-04 | chunks không có is_form. | Trong 30 đoạn kiểm tay, đoạn mẫu trống được gắn đúng; truy vấn thử kh… | D+19 → D+22 |
| N-01 | — | Sao lưu và diễn tập phục hồi DB trước migration | NOT_STARTED | P0 | **Q-DB-03** | PO + Antigravity | Q-TEST-04B | — | Bản .bak có SHA-256, RESTORE VERIFYONLY OK, phục hồi thành DB thử ngh… | D+5 → D+8 |
| N-02 | — | Gia cố SQL harness trước lần dùng tiếp (F1, R4, M3, M5) | PARTIAL | P0 | Q-TEST-04A, **Q-TEST-04B** | Antigravity | — | Q-TEST-04A: commit a94a4dd trên nhánh cục bộ dot2a/q-test-04a; log do… | HANDOFF_Q-TEST-04 §7–8 | D+3 → D+5 |
| N-03 | — | Diễn tập migration 07/10/11/12 trên bản phục hồi dữ liệu thật; kịch b… | NOT_STARTED | P0 | **Q-DB-03** | PO + Antigravity | Q-TEST-04B | — | PLAN_DOT2A §Q-DB-03 | D+5 → D+8 |
| N-04 | — | Xuất phiên bản published từ SQL → chunks → chỉ mục; đồng bộ khi công … | NOT_STARTED | P0 | **Q-RAG-05** | Antigravity | Q-DATA-07; Q-RAG-04; 4.8 | — | Master Plan F.8 | D+24 → D+27 |
| N-05 | — | Nạp tài liệu law_rag vào quy trình SQL (draft, idempotent, không tự p… | NOT_STARTED | P0 | **Q-DATA-07** | Antigravity; PO chạy --apply | Q-DB-01A; Q-DATA-02 | — | Chạy --apply 2 lần không trùng (trên DB thử trước) | D+13 → D+18 |
| N-06 | — | Làm sạch dữ liệu cá nhân trong mã, tài liệu, gói nộp (P-01…P-08); phầ… | NOT_STARTED | P1 | Q-GOV-02, **Q-SEC-03** | PO + Antigravity | — | — | Master Plan I.3 | D+16 → D+18 |
| N-07 | — | Kịch bản demo, slide, video dự phòng, diễn tập bảo vệ | NOT_STARTED | P1 | **Q-DEF-01** | Nhóm | M5 | — | Diễn tập 2 lần; video chạy được ngoại tuyến | D+65 → D+70 |
| N-08 | — | Cập nhật tài liệu điều phối đã lỗi thời | PARTIAL | P1 | **Q-DOC-04** | Claude | — | v2.1 commit aa13393 (đã push 16/12); đồng bộ C-01…C-08 theo Q-PLAN-01… | Không còn số liệu cũ (C6–C8) | D+0 → D+1 |
| N-09 | — | Sửa test tĩnh/tài liệu số bảng-FK sau migration | NOT_STARTED | P1 | **Q-DB-04** | Antigravity + Nhóm | Q-DB-01A | — | README, đặc tả, test dùng cùng con số đo thật | D+11 → D+13 |
| N-10 | — | Xây tập dev 20 câu TÁCH BIỆT khỏi 100 câu đánh giá cuối (không trùng,… | NOT_STARTED | P0 | Q-EVAL-02, **N-10** | Nhóm | 4.8 (nguồn đã duyệt) | — | Script kiểm 0 câu trùng/gần trùng với questions_100; gold đủ | D+23 → D+28 |
| N-11 | — | Quy trình chấm độc lập và xử lý bất đồng (định trước khi chấm) | NOT_STARTED | P0 | **E-M2** | Nhóm | 3.8 | — | Văn bản quy trình được duyệt trước 6.2 | D+8 → D+11 |
| N-12 | — | Đóng gói bằng chứng tái lập thực nghiệm (manifest Q-REL-01) | NOT_STARTED | P0 | **Q-REL-01** | PO + Antigravity | 5.17 | — | Master Plan G.6 | D+54 → D+56 |
| N-13 | — | Bảo toàn log lần A/B của Antigravity dưới dạng bản đã che (R3) — chỉ … | DONE | P2 | **R3** | PO + Claude | Quyết định PO | Commit 961daff (bản che v2 + MANIFEST, SHA-256 gốc và bản che); kiểm … | Bản che có SHA-256 bản gốc; log gốc không bị sửa/xóa | Đã xong |
| N-14 | — | (Bổ sung, sửa v2.1) Kiểm thử và hiệu chỉnh triage trên tập dev rủi ro… | NOT_STARTED | P1 | **Q-EVAL-04** | Antigravity | Q-BE-04; N-10 | — | Bảng trạng thái theo câu dev rủi ro cao; 0 câu tập cuối được dùng | D+76 → D+78 |
| N-15 | — | (Bổ sung v2.1) Kho thực nghiệm đóng băng tách biệt + runner ngoại tuy… | NOT_STARTED | P0 | **Q-EVAL-05** | Antigravity; Claude thiết kế | Q-RAG-01; Q-R1/Q-R2 (nhóm/GVHD) trước đóng b… | — | C1/C2 có thể trả văn bản không đủ điều kiện, C3/C4 thì không; API côn… | D+42 → D+47 |
| N-16 | — | (Bổ sung v2.1) Kiểm soát 2 Windows Scheduled Task ghi DB từ một bản s… | NOT_STARTED | P0 | **X5-CTRL** | PO; Claude rà mã nếu giữ | — | — | PO quyết tạm dừng/gỡ/giữ; kiểm lại trạng thái tác vụ trước Q-DB-01A | D+2 → D+3 |


#### 2.4. Kiểm tra độ bao phủ

| Câu hỏi | Kết quả |
|---|---|
| Dòng không có nút bao phủ | **0/125** |
| Dòng chưa có người thực hiện (cột phụ trách trống) | **0/125** |
| Dòng chưa có điều kiện nghiệm thu | **0/125** |
| Dòng chưa có thời điểm triển khai trong CSV | 5.1, 5.11, 5.20, 5.21, 4.42. Bốn dòng đầu là DONE; 5.20 (PARTIAL) nay có thời điểm theo Q-EVAL-02. Lịch D+n phủ mọi dòng chưa xong; riêng 8.7 diễn ra sau ngày bảo vệ |
| Dòng không có TASK Q-* (bao phủ bởi WP, REVIEW-4.8, E-M1/E-M2, GV-04, X5-CTRL, R3) | 44 dòng: phần lớn là việc của nhóm ở GĐ 2–3, 4.x (dữ liệu), 6–8, cùng N-11, N-13, N-16 |
| Dòng không xuất hiện trong TASK_QUEUE (nguy cơ bỏ sót) | **25**: 4.3 (WP-DATASRC), 4.8 (REVIEW-4.8), 5.16 (WP-CHAP13), 6.2 (WP-SCORE), 6.6 (WP-SCORE), 6.7 (WP-SCORE), 7.1 (WP-THESIS), 7.2 (WP-THESIS), 7.3 (WP-THESIS), 7.4 (WP-THESIS), 7.5 (WP-LIT), 7.6 (WP-THESIS), 7.7 (WP-THESIS), 8.1 (WP-FINAL), 8.2 (WP-FINAL), 8.3 (WP-LIT), 8.6 (WP-FINAL), 7.8 (WP-THESIS), 7.9 (WP-THESIS), 8.7 (WP-FINAL), 4.28 (WP-COLLECT), 4.30 (WP-COLLECT), 4.31 (WP-COLLECT), 7.10 (WP-THESIS), N-16 (X5-CTRL) |

**Nút bao phủ nhiều dòng:**

| Nút | Số dòng | Dòng |
|---|---|---|
| WP-THESIS | 9 | 7.1, 7.2, 7.3, 7.4, 7.6, 7.7, 7.8, 7.9, 7.10 |
| Q-TEST-02 | 6 | 5.7, 5.9, 5.10, 5.13, 6.5, 5.22 |
| WP-LIT | 5 | 2.2, 3.1, 3.2, 7.5, 8.3 |
| WP-FINAL | 5 | 8.1, 8.2, 8.4, 8.6, 8.7 |
| Q-EVAL-02 | 4 | 3.7, 4.12, 5.20, N-10 |
| Q-RAG-05 | 4 | 4.9, 4.11, 4.39, N-04 |
| WP-SCORE | 4 | 6.2, 6.3, 6.6, 6.7 |
| WP-COLLECT | 4 | 4.27, 4.28, 4.30, 4.31 |
| Q-DOC-01 | 3 | 1.2, 3.10, 6.8 |
| Q-DOC-05 | 3 | 3.3, 3.10, 3.11 |
| Q-BE-04 | 3 | 3.5, 5.4, 5.18 |
| E-M2 | 3 | 3.8, 3.9, N-11 |
| WP-CHAP13 | 3 | 3.12, 4.16, 5.16 |
| Q-DATA-07 | 3 | 4.2, 4.7, N-05 |
| WP-DATASRC | 3 | 4.3, 4.24, 4.32 |
| Q-DATA-08 | 3 | 4.4, 4.29, 4.33 |
| Q-DATA-02 | 3 | 4.5, 4.19, 4.26 |
| WP-META | 3 | 4.5, 4.6, 4.19 |
| Q-RAG-01 | 3 | 4.10, 4.17, 4.18 |
| Q-LLM-01 | 3 | 5.1, 5.3, 5.19 |
| Q-EVAL-03 | 3 | 5.2, 6.1, 6.3 |
| Q-REL-01 | 3 | 5.11, 5.17, N-12 |
| GV-04 | 2 | 1.1, 2.3 |
| Q-DATA-01 | 2 | 2.1, 4.1 |
| Q-DB-04 | 2 | 3.4, N-09 |
| Q-RAG-06 | 2 | 3.6, 4.13 |
| WP-USER | 2 | 3.13, 5.15 |
| E-M1 | 2 | 4.12, 4.21 |
| Q-TEST-06 | 2 | 4.14, 6.4 |
| Q-EVAL-04 | 2 | 5.2, N-14 |
| Q-FE-02 | 2 | 5.5, 5.6 |
| Q-DB-01A | 2 | 5.8, 4.35 |
| Q-TEST-05 | 2 | 5.12, 4.41 |
| Q-DOC-06 | 2 | 5.14, 5.23 |
| Q-DATA-03 | 2 | 4.20, 4.40 |
| Q-RAG-04 | 2 | 4.34, 4.43 |
| Q-DATA-09 | 2 | 4.35, 4.36 |
| Q-DB-03 | 2 | N-01, N-03 |


---

### Phần 3. Workstream

Phân theo 9 workstream ở cột `workstream` của ma trận. Phân theo luồng thực hiện A–D ở Phần 5.4.

#### Git & quản trị (9 nút: DONE 3, NOT_STARTED 2, PARTIAL 4)

- `Q-DOC-02` Thứ tự chạy SQL trong README: **DONE**, D+0→D+0 (ĐÃ NGHIỆM THU)
- `Q-GIT-01` Kiểm toán R3 + điều kiện đồng bộ Git: **DONE**, D+0→D+0 (PO duyệt commit + push 16/12)
- `R3` Bảo toàn log lần A/B (bản che + MANIFEST): **DONE**, D+0→D+0 (Kiểm toán Q-GIT-01 (GO), PO duyệt commit)
- `Q-PLAN-01` Kế hoạch triển khai tổng thể (tài liệu này): **PARTIAL**, D+0→D+0 (Chờ PO nghiệm thu)
- `Q-DOC-04` Đồng bộ tài liệu điều phối v2.1: **PARTIAL**, D+0→D+1 (PO duyệt commit/push; nội dung chờ PO nghiệm thu)
- `Q-GOV-01` Ghi quyết định D1–D11, cơ chế phân quyền: **PARTIAL**, D+30→D+31 (PO duyệt hướng 16/12)
- `Q-DOC-05` Khung tài liệu thiết kế (3.3, 3.11): **NOT_STARTED**, D+13→D+16
- `Q-DOC-01` Checklist TC01–TC36: **PARTIAL**, D+65→D+67 (Khung đã có, chưa có TC ĐẠT)
- `Q-DOC-03` Sơ đồ luồng nạp dữ liệu (4.22): **NOT_STARTED**, D+78→D+79

#### Backend & frontend (5 nút: DONE 1, NOT_STARTED 4)

- `Q-BE-03` Ánh xạ 8 trạng thái feedback: **DONE**, D+0→D+0 (ĐÃ NGHIỆM THU)
- `Q-BE-04` Tách INSUFFICIENT_EVIDENCE: **NOT_STARTED**, D+31→D+34
- `Q-BE-05` Trích dẫn hợp lệ 6 điều kiện: **NOT_STARTED**, D+34→D+37
- `Q-BE-02` API withdraw: **NOT_STARTED**, D+17→D+20
- `Q-BE-06` Hàng chờ "cần xem lại" khi RSS báo sửa đổi: **NOT_STARTED**, D+73→D+76

#### Database & migration (7 nút: BLOCKED 2, DONE 1, NOT_STARTED 3, PARTIAL 1)

- `Q-DB-02` sql/12 + harness 15 kịch bản (DB thử): **DONE**, D+0→D+0 (ĐÃ NGHIỆM THU)
- `Q-TEST-04A` Gia cố harness + kiểm thử âm tính offline: **PARTIAL**, D+0→D+3 (ĐÃ THỰC HIỆN, CHƯA NGHIỆM THU)
- `Q-TEST-04B` Chạy live harness trên DB thử nghiệm: **NOT_STARTED**, D+3→D+5
- `Q-DB-03` Backup COPY_ONLY → RESTORE vào DB thử → diễn tập 10→11→12 (+07): **NOT_STARTED**, D+5→D+8
- `Q-DB-01A` Migration 10→11→12 trên DB thật: **BLOCKED**, D+10→D+11
- `Q-DB-04` Đối chiếu schema/FK/ERD; sửa test, README: **NOT_STARTED**, D+11→D+13
- `Q-DB-01B` sql/07 trên DB thật (tùy chọn, X1): **BLOCKED**, D+19→D+20

#### Bảo mật (5 nút: DONE 1, NOT_STARTED 3, PARTIAL 1)

- `Q-SEC-02` Che bí mật trước khi gửi mô hình: **DONE**, D+0→D+0 (ĐÃ NGHIỆM THU)
- `X5-CTRL` Kiểm soát 2 Scheduled Task trên ổ D: (N-16): **NOT_STARTED**, D+2→D+3
- `Q-SEC-03` Bỏ email cứng trong sql/04; static-check chặn: **NOT_STARTED**, D+16→D+18
- `Q-SEC-01` TRUST_PROXY, header bảo mật (D8): **NOT_STARTED**, D+75→D+77
- `Q-GOV-02` Dữ liệu cá nhân trên repo (P-01…P-08): **PARTIAL**, D+63→D+65 (Phần Private đã xác nhận)

#### Dữ liệu & tài khoản (11 nút: BLOCKED 1, NOT_STARTED 10)

- `Q-DATA-05` Đồng bộ tên miền, robots.txt: **NOT_STARTED**, D+4→D+6
- `Q-DATA-02` Chuẩn hóa, kiểm tra metadata: **NOT_STARTED**, D+6→D+9
- `Q-DATA-06A` Tài khoản nghiệp vụ thật 3 vai trò + admin: **NOT_STARTED**, D+18→D+19 (Chờ Q-SEC-03 + PO)
- `Q-DATA-07` Nạp 9 tài liệu law_rag thành draft: **NOT_STARTED**, D+13→D+18
- `REVIEW-4.8` Duyệt ≥3 văn bản qua 3 vai trò độc lập (4.8): **BLOCKED**, D+19→D+23
- `Q-DATA-06B` Đo thời gian duyệt thực tế → phương án D10: **NOT_STARTED**, D+23→D+25
- `Q-DATA-08` Thu thập 4.4/4.29/4.33: **NOT_STARTED**, D+30→D+34
- `Q-DATA-03` Bảng phủ + báo cáo dữ liệu: **NOT_STARTED**, D+53→D+55
- `Q-DATA-09` Import RSS + lịch chạy: **NOT_STARTED**, D+69→D+72
- `Q-DATA-01` Danh mục nguồn (2.1, 4.1): **NOT_STARTED**, D+6→D+9
- `Q-DATA-04` 4.23: **NOT_STARTED**, D+0→D+2

#### Law RAG (11 nút: DONE 5, NOT_STARTED 6)

- `Q-RAG-02` requirements Law RAG: **DONE**, D+0→D+0 (ĐÃ NGHIỆM THU)
- `Q-RAG-03` Unittest Law RAG: **DONE**, D+0→D+0 (ĐÃ NGHIỆM THU)
- `Q-FIX-01` Sửa lỗi review Đợt 1 (G1): **DONE**, D+0→D+0 (ĐÃ NGHIỆM THU)
- `Q-FIX-01B` Sửa chẩn đoán truy hồi: **DONE**, D+0→D+0 (ĐÃ NGHIỆM THU)
- `D5-SURVEY` Khảo sát phần cứng, Ollama (D5): **DONE**, D+0→D+0 (Chỉ đọc, đã ghi Master Plan)
- `Q-RAG-04` Chia đoạn Điều/Khoản + is_form: **NOT_STARTED**, D+19→D+22
- `Q-RAG-05` Xuất bản published → chỉ mục: **NOT_STARTED**, D+24→D+27
- `Q-RAG-01` Dịch vụ truy hồi + RetrievalClient: **NOT_STARTED**, D+27→D+32
- `Q-RAG-06` Chọn tham số trên dev: **NOT_STARTED**, D+36→D+39
- `Q-LLM-01` Mô hình cục bộ, 20 câu dev: **NOT_STARTED**, D+49→D+53
- `Q-MAINT-01` M1, M2, R5, fitz → pymupdf: **NOT_STARTED**, D+77→D+79

#### Evaluation & thực nghiệm (8 nút: BLOCKED 1, DONE 1, NOT_STARTED 6)

- `Q-EVAL-01` Công cụ metrics/eval: **DONE**, D+0→D+0 (ĐÃ NGHIỆM THU)
- `N-10` Tập dev 20 câu tách biệt + gold dev: **NOT_STARTED**, D+23→D+28
- `Q-EVAL-02` run_eval, validate_gold, chỉ số, sửa C19: **NOT_STARTED**, D+46→D+50
- `E-M1` Gold 100 câu đã xác minh (4.12 + 4.21): **NOT_STARTED**, D+40→D+47
- `E-M2` Rubric + quy trình bất đồng (3.8 + N-11): **NOT_STARTED**, D+8→D+11
- `Q-EVAL-04` Triage trên tập dev rủi ro cao: **NOT_STARTED**, D+76→D+78
- `Q-EVAL-05` Kho thực nghiệm + runner C0–C4 offline: **NOT_STARTED**, D+42→D+47
- `Q-EVAL-03` Chạy chính thức C0–C4 trên 100 câu: **BLOCKED**, D+56→D+59

#### Giao diện & trải nghiệm (2 nút: NOT_STARTED 2)

- `Q-FE-01` Gỡ điều hướng phan-hoi.html; gỡ email cá nhân (P-02, D7): **NOT_STARTED**, D+61→D+63
- `Q-FE-02` Thẻ nguồn, nhãn tham khảo: **NOT_STARTED**, D+71→D+74

#### Kiểm thử & phát hành (8 nút: NOT_STARTED 8)

- `Q-TEST-03` Kiểm thử trình duyệt 375/1280, cookie, CSP: **NOT_STARTED**, D+52→D+54
- `Q-TEST-02` Kiểm thử HTTP (vòng 1 ở 2B; đủ ở Đợt 5): **NOT_STARTED**, D+38→D+43
- `Q-DOC-06` Tài liệu vận hành và demo (5.14, 5.23): **NOT_STARTED**, D+60→D+62
- `Q-REL-01` Đóng băng + manifest (E-M5): **NOT_STARTED**, D+54→D+56
- `Q-TEST-06` Độ trễ chính thức trên bản đóng băng: **NOT_STARTED**, D+59→D+60
- `Q-TEST-05` Cài máy sạch từ tag đóng băng: **NOT_STARTED**, D+62→D+64
- `Q-REL-02` Gói nộp đã rà dữ liệu cá nhân: **NOT_STARTED**, D+67→D+70
- `Q-DEF-01` Demo, slide, video, diễn tập: **NOT_STARTED**, D+65→D+70

#### Luồng nhóm (9 nút: NOT_STARTED 9)

- `WP-DATASRC` Xác minh nguồn hiện có: **NOT_STARTED**, D+0→D+3
- `WP-META` Metadata và hiệu lực: **NOT_STARTED**, D+9→D+13
- `WP-COLLECT` Thu thập theo D10 (4.27, 4.28, 4.30, 4.31): **NOT_STARTED**, D+30→D+40
- `WP-SCORE` Chấm, kappa, phân tích lỗi: **NOT_STARTED**, D+60→D+65
- `WP-USER` Thử nghiệm người dùng: **NOT_STARTED**, D+53→D+58
- `WP-LIT` Tài liệu tham khảo, rà luật: **NOT_STARTED**, D+0→D+5
- `WP-CHAP13` Chương 1–3 (nháp): **NOT_STARTED**, D+55→D+65
- `WP-THESIS` Chương 4, kết luận, hoàn thiện, gửi GVHD: **NOT_STARTED**, D+65→D+73
- `WP-FINAL` Sửa theo GVHD, định dạng, nộp: **NOT_STARTED**, D+73→D+78

---

### Phần 4. Dependency Map

#### 4.1. Phạm vi kiểm tra

Đồ thị gồm **99 nút**: 66 TASK, 9 WP, 7 mốc, 13 quyết định PO, 4 quyết định nhóm/GVHD. Có thêm cạnh suy ra từ cột "Điều kiện tiên quyết" của **125 dòng CSV**: mỗi dòng được quy về nút bao phủ chính của nó.

- **Cạnh của kế hoạch:**
  - tiên quyết của TASK;
  - mốc làm cổng (M1 → Q-DATA-07; M2 → Q-RAG-05; M3 → Q-LLM-01; M4 → Q-REL-01; M5 → Q-EVAL-03);
  - quyết định PO/GVHD → TASK chúng chặn.
- **Cạnh từ CSV:** 71 cạnh.
  - 20 cạnh đã được kế hoạch bao hàm (trực tiếp hoặc gián tiếp).
  - 6 cạnh mới đã thêm vào lịch: Q-DATA-05→Q-DATA-01, Q-DB-01A→Q-BE-02, Q-EVAL-03→Q-TEST-06, Q-REL-02→WP-FINAL, Q-TEST-06→WP-SCORE, WP-DATASRC→Q-DATA-01.
  - Không có tham chiếu nào không giải được.
- **Kết quả: không có vòng lặp**, kể cả phụ thuộc gián tiếp qua mốc, quyết định và dòng CSV.
  - Lần chạy đầu phát hiện 3 vòng do cách gán dòng → TASK trong CSV (C-13, C-14, C-15).
  - Đã xử lý bằng cách xác định nút hoàn thành của từng dòng; không đổi CSV.
  - Dòng DONE không được tính là nguồn phụ thuộc.

#### 4.2. Đồ thị rút gọn

```
L1 DB:  Q-TEST-04A → 04B → Q-DB-03 → PO-02 ┐
        PO-01 → X5-CTRL ───────────────────┴→ Q-DB-01A → Q-DB-04 → M1
M2:     M1 → Q-DATA-07 (+Q-DATA-02, WP-META, PO-09) ┐
        Q-SEC-03 + PO-04 → Q-DATA-06A ──────────────┼→ REVIEW-4.8 ┐
        Q-DB-01A → Q-BE-02 ──────────────────────────────────────┴→ M2
Dữ liệu: REVIEW-4.8 → Q-DATA-06B → PO-07 (D10) → WP-COLLECT → E-M1 → Q-DATA-03 → WP-CHAP13
RAG:    M2 + Q-RAG-04 → Q-RAG-05 → Q-RAG-01 → Q-RAG-06 (+N-10) → M3 → Q-LLM-01 (+Q-BE-05) → M4 (+E-M1, E-M2)
Đóng băng: M4, Q-RAG-06, Q-EVAL-02, Q-EVAL-05 (+GV-01/02), Q-TEST-02, Q-TEST-03, E-M1, E-M2, PO-12 → Q-REL-01 → M5
Sau đóng băng: M5 → Q-EVAL-03 → Q-TEST-06 → WP-SCORE → M6 (+Q-TEST-05) → WP-THESIS → WP-FINAL
Phát hành: Q-REL-02 ← Q-REL-01, Q-EVAL-03, Q-TEST-05, Q-TEST-06, Q-DOC-01, Q-GOV-02, WP-SCORE, PO-12 ; M7 ← Q-REL-02, Q-DEF-01, WP-FINAL
```

#### 4.3. Đường găng

| Góc nhìn | Chuỗi |
|---|---|
| **Không giới hạn nguồn lực** (CPM, kịch bản cơ sở, D+71) | PO-00 → Q-TEST-04A → Q-TEST-04B → Q-DB-03 → PO-02 → Q-DB-01A → Q-DB-04 → M1 → Q-DATA-07 → REVIEW-4.8 → Q-DATA-06B → PO-07 → WP-COLLECT → E-M1 → Q-DATA-03 → WP-CHAP13 → WP-THESIS → WP-FINAL → M7 |
| **Có giới hạn 1 phiên Antigravity** (kịch bản cơ sở, D+78) | Antigravity bận khoảng 61/79 ngày (≈ 77%); ngày trống chủ yếu là lúc chờ review hoặc quyết định. Phần cuối chuỗi là: ⟵ chờ Antigravity → Q-TEST-03 → Q-REL-01 → M5 → Q-EVAL-03 → Q-TEST-06 → WP-SCORE → M6 → WP-THESIS → WP-FINAL → M7 |

**Ý nghĩa:**
- Nút thắt thực tế là **năng lực thực hiện của Antigravity**.
- Sau khi có thêm năng lực, đường găng chuyển sang **chuỗi dữ liệu do con người làm** (duyệt văn bản → D10 → thu thập → gold → Chương 3).
- Hai biện pháp rút ngắn có giá trị nhất:
  - mở thêm một phiên Antigravity cho các luồng không trùng tệp;
  - PO và GVHD quyết D10 ngay khi có số đo (PO-07 có dự trữ 0 ngày).

#### 4.4. Nút thắt và điều kiện chuyển giai đoạn

| Chuyển | Điều kiện kỹ thuật (mốc) | Điều kiện quản trị |
|---|---|---|
| 2A → 2B | M1 (Q-DB-04 xong) | PO-01, PO-02 đã quyết; nhánh 2A merge sau nghiệm thu; hồi quy trên cây tích hợp đạt |
| 2B → 3 | M2 | PO-04 (tài khoản thật), PO-09 (`--apply` DB thật) |
| 3 → 4 | M3 | Kiểm trùng dev/test = 0 |
| 4 → 5 | M4 | GV-01, GV-02, GV-03 đã chốt |
| 5 → 6 | M5 (tag + manifest) | PO-12 |
| 6 → 7 | M6 | Nhật ký toàn vẹn thực nghiệm không có vi phạm chưa giải trình |
| 7 → phát hành | M7 | 9.2 |

---

### Phần 5. Execution Roadmap và lịch triển khai

#### 5.1. Phương pháp ước lượng

- **Đơn vị:** ngày làm việc. **T0:** ngày PO nghiệm thu chính thức Q-PLAN-01.
- **Cấu phần ước lượng:** mỗi nút có thời lượng tối thiểu / dự kiến / tối đa. Thời lượng dự kiến = kỹ thuật + review/nghiệm thu + chờ PO/nhóm/GVHD.
- **Căn cứ:**
  - Quy mô đã biết của từng TASK (số tệp trong HANDOFF, số kịch bản, số tài liệu).
  - Thực tế Đợt 1/1b: mỗi TASK kỹ thuật cỡ vừa mất 1–3 ngày cộng 1 ngày review.
  - Việc của con người: đánh giá thận trọng; độ tin cậy **Thấp**.
- **Lập lịch:**
  - Duyệt nút theo độ trễ muộn nhất (CPM).
  - **Antigravity = 1 phiên**, chỉ bận trong phần kỹ thuật; review của Claude không chặn hàng đợi.
  - Nhóm, PO, Claude không giới hạn song song.
  - Có thêm phương án 2 phiên Antigravity để so sánh.
- **Ba kịch bản:**
  - **Nhanh:** mọi nút ở mức tối thiểu; quyết định PO/GVHD đến ngay.
  - **Cơ sở:** mức dự kiến.
  - **Có phát sinh lỗi:** mức tối đa. Mức này đã gồm một vòng sửa cho 04A, chạy lại 04B, diễn tập lại Q-DB-03, `freeze-v1.1` + chạy lại toàn bộ C0–C4, và chờ GVHD dài.
- **Lưu ý về thứ tự ưu tiên:**
  - Q-DOC-03 (P2) và Q-MAINT-01 (P3) rơi vào cuối hàng đợi (kết thúc D+79), không chặn M7.
  - Master Plan I.2 (K1) muốn xử lý cảnh báo `fitz` **trước Q-REL-01**, nên Claude sẽ xếp phần K1 của Q-MAINT-01 trước M5 khi giao việc. Việc này không đổi tiên quyết.
- **Nút chưa đủ dữ liệu ước lượng** (vẫn đưa vào lịch với khoảng rộng, độ tin cậy Thấp):

| Nút | Nguyên nhân | Điều kiện để ước lượng lại |
|---|---|---|
| WP-COLLECT, Q-DATA-08 | Khối lượng phụ thuộc D10 | Sau PO-07 |
| REVIEW-4.8 (100% văn bản), E-M1 | Chưa có số đo thời gian duyệt và thẩm định | Sau Q-DATA-06B |
| GV-01…GV-04, PO-07 | Lịch GVHD | PO/nhóm báo lịch GVHD |
| WP-THESIS, WP-FINAL | Chưa có yêu cầu thời gian của GVHD và khoa | Sau PO-08 |
| 8.7 | Ngày bảo vệ chưa có | PO-08 |

#### 5.2. Ba kịch bản (mốc)

| Mốc | Nhanh | Cơ sở | Có phát sinh lỗi | Cơ sở, 2 phiên Antigravity |
|---|---|---|---|---|
| M1 | D+6 | D+13 | D+24 | D+13 |
| M2 | D+14 | D+24 | D+44 | D+23 |
| M3 | D+23 | D+39 | D+68 | D+34 |
| M4 | D+30 | D+53 | D+90 | D+46 |
| M5 | D+32 | D+56 | D+95 | D+48 |
| M6 | D+38 | D+65 | D+113 | D+57 |
| M7 | D+46 | D+78 | D+138 | D+71 |


Khoảng cách giữa kịch bản nhanh và có phát sinh rất lớn, vì phần lớn thời gian nằm ở việc của con người và lịch GVHD.

#### 5.3. Ước lượng chi tiết từng nút

| Nút | Tên | Luồng | Tối thiểu | Dự kiến | Tối đa | Kỹ thuật | Review / nghiệm thu | Chờ PO / nhóm / GVHD | Điều kiện bắt đầu | Song song | Tin cậy | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| PO-00 | PO nghiệm thu Q-PLAN-01 (T0) | C PO | 0 | 0 | 0 | 0 | 0 | 0 | — | Có (luồng C) | Cao | Nghiệm thu chính thức Q-PLAN-01 = T0 |
| Q-DOC-04 | Đồng bộ tài liệu điều phối v2.1 | A Claude | 1 | 1 | 2 | 1 | 0 | 0 | PO-00 | Có (luồng A) | Cao | Commit tài liệu đồng bộ theo phương án Git §8.3 |
| Q-GOV-01 | Ghi quyết định D1–D11, cơ chế phân quyền | A Claude | 0 | 1 | 1 | 1 | 0 | 0 | PO-07 | Có (luồng A) | Cao | Ghi D10 sau khi chốt |
| Q-TEST-04A | Gia cố harness + kiểm thử âm tính offline | B Antigravity | 1 | 3 | 6 | 1 | 1 | 1 | PO-00 | Tuần tự trong hàng đợi Antigravity | Trung bình | Còn: bổ sung bằng chứng §8.4 (chờ PO chuyển yêu cầu) + Claude nghiệm … |
| PO-03 | K7 login SQL riêng | C PO | 0 | 1 | 5 | 0 | 0 | 1 | — | Có (luồng C) | Trung bình | Khuyến nghị, không chặn |
| Q-TEST-04B | Chạy live harness trên DB thử nghiệm | B Antigravity | 1 | 2 | 4 | 1 | 1 | 0 | Q-TEST-04A | Tuần tự trong hàng đợi Antigravity | Trung bình | max gồm chạy lại 1 lượt |
| Q-DB-03 | Backup COPY_ONLY → RESTORE vào DB thử → diễn… | A Claude | 1 | 3 | 5 | 2 | 1 | 0 | Q-TEST-04B | Có (luồng A) | Trung bình | Backup, VERIFYONLY, RESTORE thử, diễn tập 10→11→12 (+07), diễn tập lỗ… |
| PO-01 | X5: xử lý Scheduled Task | C PO | 0 | 2 | 5 | 0 | 0 | 2 | — | Có (luồng C) | Trung bình | Có thể quyết ngay từ T0 |
| X5-CTRL | Kiểm soát 2 Scheduled Task trên ổ D: (N-16) | C PO | 0 | 1 | 1 | 1 | 0 | 0 | PO-01 | Có (luồng C) | Cao | PO thực hiện; Claude kiểm lại trạng thái (chỉ đọc) |
| PO-02 | Duyệt phương án Q-DB-01A | C PO | 0 | 2 | 4 | 0 | 0 | 2 | Q-DB-03 | Có (luồng C) | Trung bình | — |
| Q-DB-01A | Migration 10→11→12 trên DB thật | C PO | 1 | 1 | 2 | 1 | 0 | 0 | PO-02; X5-CTRL | Có (luồng C) | Trung bình | Một cửa sổ bảo trì |
| Q-DB-04 | Đối chiếu schema/FK/ERD; sửa test, README | B Antigravity | 1 | 2 | 3 | 1 | 1 | 0 | Q-DB-01A | Tuần tự trong hàng đợi Antigravity | Cao | — |
| M1 | M1: DB thật đủ schema + Q-DB-04 | A Claude | 0 | 0 | 0 | 0 | 0 | 0 | Q-DB-04 | — | Cao | — |
| Q-SEC-03 | Bỏ email cứng trong sql/04; static-check chặn | B Antigravity | 1 | 2 | 3 | 1 | 1 | 0 | PO-00 | Tuần tự trong hàng đợi Antigravity | Cao | — |
| Q-FE-01 | Gỡ điều hướng phan-hoi.html; gỡ email cá nhâ… | B Antigravity | 1 | 2 | 3 | 1 | 1 | 0 | Q-SEC-03 | Tuần tự trong hàng đợi Antigravity | Cao | Sau Q-SEC-03 vì có thể chạm static-check |
| Q-BE-04 | Tách INSUFFICIENT_EVIDENCE | B Antigravity | 2 | 3 | 5 | 2 | 1 | 0 | PO-00 | Tuần tự trong hàng đợi Antigravity | Trung bình | — |
| Q-BE-05 | Trích dẫn hợp lệ 6 điều kiện | B Antigravity | 2 | 3 | 5 | 2 | 1 | 0 | Q-BE-04 | Tuần tự trong hàng đợi Antigravity | Trung bình | — |
| Q-DATA-05 | Đồng bộ tên miền, robots.txt | B Antigravity | 1 | 2 | 3 | 1 | 1 | 0 | PO-00 | Tuần tự trong hàng đợi Antigravity | Cao | — |
| Q-DATA-02 | Chuẩn hóa, kiểm tra metadata | B Antigravity | 2 | 3 | 5 | 2 | 1 | 0 | Q-DATA-05 | Tuần tự trong hàng đợi Antigravity | Trung bình | — |
| Q-RAG-04 | Chia đoạn Điều/Khoản + is_form | B Antigravity | 2 | 3 | 5 | 2 | 1 | 0 | Q-DATA-02 | Tuần tự trong hàng đợi Antigravity | Trung bình | — |
| PO-04 | Tài khoản thật + phân công | C PO | 1 | 3 | 7 | 0 | 0 | 3 | — | Có (luồng C) | Thấp | Cần người thật 3 vai trò + phân công |
| Q-DATA-06A | Tài khoản nghiệp vụ thật 3 vai trò + admin | C PO | 1 | 1 | 2 | 1 | 0 | 0 | Q-SEC-03; PO-04 | Có (luồng C) | Trung bình | — |
| PO-09 | Quyền --apply DB thật (Q-DATA-07, Q-DATA-09) | C PO | 0 | 1 | 3 | 0 | 0 | 1 | — | Có (luồng C) | Trung bình | — |
| Q-DATA-07 | Nạp 9 tài liệu law_rag thành draft | B Antigravity | 3 | 5 | 8 | 3 | 1 | 1 | M1; Q-DATA-02; WP-META; PO-09 | Tuần tự trong hàng đợi Antigravity | Trung bình | DB thử trước, rồi PO chạy DB thật |
| WP-DATASRC | Xác minh nguồn hiện có | D Nhóm/GVHD | 2 | 3 | 6 | 3 | 0 | 0 | PO-00 | Có (luồng D) | Thấp | 4.24 (9 PDF), 4.3 (SCAM), 4.32 (20 câu E) |
| WP-META | Metadata và hiệu lực | D Nhóm/GVHD | 2 | 4 | 8 | 4 | 0 | 0 | WP-DATASRC; Q-DATA-02 | Có (luồng D) | Thấp | 4.5, 4.19 nhập metadata bằng công cụ Q-DATA-02; 4.6 hiệu lực |
| REVIEW-4.8 | Duyệt ≥3 văn bản qua 3 vai trò độc lập (4.8) | D Nhóm/GVHD | 2 | 4 | 8 | 3 | 0 | 1 | Q-DATA-06A; Q-DATA-07; WP-META | Có (luồng D) | Thấp | M2 cần ≥ 3 văn bản; 100% văn bản tiếp tục theo D10 |
| Q-BE-02 | API withdraw | B Antigravity | 2 | 3 | 5 | 2 | 1 | 0 | PO-00; Q-DB-01A | Tuần tự trong hàng đợi Antigravity | Trung bình | Mã + test trên DB thử; nghiệm thu live tính vào M2 |
| M2 | M2: ≥3 văn bản published + withdraw | A Claude | 1 | 1 | 2 | 0 | 1 | 0 | REVIEW-4.8; Q-BE-02 | — | Trung bình | — |
| Q-DATA-06B | Đo thời gian duyệt thực tế → phương án D10 | D Nhóm/GVHD | 1 | 2 | 3 | 1 | 1 | 0 | REVIEW-4.8 | Có (luồng D) | Trung bình | — |
| PO-07 | D10 phạm vi dữ liệu | C PO | 2 | 5 | 10 | 0 | 0 | 5 | Q-DATA-06B | Có (luồng C) | Thấp | Cần lịch GVHD |
| WP-COLLECT | Thu thập theo D10 (4.27, 4.28, 4.30, 4.31) | D Nhóm/GVHD | 5 | 10 | 20 | 10 | 0 | 0 | PO-07 | Có (luồng D) | Thấp | Khối lượng phụ thuộc D10; ước lượng lại sau Q-DATA-06B |
| Q-DATA-08 | Thu thập 4.4/4.29/4.33 | D Nhóm/GVHD | 2 | 4 | 8 | 4 | 0 | 0 | PO-07 | Có (luồng D) | Thấp | Song song WP-COLLECT |
| PO-05 | X1 sql/07 | C PO | 0 | 1 | 3 | 0 | 0 | 1 | Q-DB-03 | Có (luồng C) | Cao | — |
| Q-DB-01B | sql/07 trên DB thật (tùy chọn, X1) | C PO | 0 | 1 | 2 | 1 | 0 | 0 | PO-05; Q-DATA-06A | Có (luồng C) | Trung bình | Tùy chọn |
| Q-SEC-01 | TRUST_PROXY, header bảo mật (D8) | B Antigravity | 1 | 2 | 3 | 1 | 1 | 0 | PO-00 | Tuần tự trong hàng đợi Antigravity | Cao | P2 |
| PO-10 | Chuyển câu hỏi nghiên cứu cho nhóm/GVHD | C PO | 0 | 1 | 2 | 0 | 0 | 1 | — | Có (luồng C) | Cao | — |
| GV-01 | Q-R1 kho thực nghiệm | D Nhóm/GVHD | 3 | 7 | 14 | 0 | 0 | 7 | PO-10 | Có (luồng D) | Thấp | Phụ thuộc lịch GVHD |
| GV-02 | Q-R2 triage | D Nhóm/GVHD | 3 | 7 | 14 | 0 | 0 | 7 | PO-10 | Có (luồng D) | Thấp | Phụ thuộc lịch GVHD |
| GV-03 | Chỉ số chính, kappa, ngưỡng (3.9) | D Nhóm/GVHD | 3 | 7 | 14 | 0 | 0 | 7 | PO-10 | Có (luồng D) | Thấp | Phụ thuộc lịch GVHD |
| GV-04 | Xác minh 1.1, 2.3, 3.13 với GVHD | D Nhóm/GVHD | 2 | 5 | 10 | 0 | 0 | 5 | PO-00 | Có (luồng D) | Thấp | — |
| Q-RAG-05 | Xuất bản published → chỉ mục | B Antigravity | 2 | 3 | 5 | 2 | 1 | 0 | Q-DATA-07; Q-RAG-04; M2 | Tuần tự trong hàng đợi Antigravity | Trung bình | — |
| Q-RAG-01 | Dịch vụ truy hồi + RetrievalClient | B Antigravity | 3 | 5 | 8 | 4 | 1 | 0 | Q-RAG-05 | Tuần tự trong hàng đợi Antigravity | Trung bình | — |
| N-10 | Tập dev 20 câu tách biệt + gold dev | D Nhóm/GVHD | 3 | 5 | 10 | 4 | 1 | 0 | REVIEW-4.8 | Có (luồng D) | Thấp | Soạn câu từ T0; chốt gold dev khi nguồn đã duyệt |
| Q-RAG-06 | Chọn tham số trên dev | B Antigravity | 2 | 3 | 5 | 2 | 1 | 0 | Q-RAG-01; N-10 | Tuần tự trong hàng đợi Antigravity | Trung bình | — |
| M3 | M3: hybrid từ chỉ mục published, tham số chọ… | A Claude | 0 | 0 | 0 | 0 | 0 | 0 | Q-RAG-06 | — | Cao | — |
| Q-EVAL-02 | run_eval, validate_gold, chỉ số, sửa C19 | B Antigravity | 3 | 4 | 7 | 3 | 1 | 0 | Q-BE-04 | Tuần tự trong hàng đợi Antigravity | Trung bình | — |
| Q-DATA-03 | Bảng phủ + báo cáo dữ liệu | B Antigravity | 1 | 2 | 3 | 1 | 1 | 0 | E-M1 | Tuần tự trong hàng đợi Antigravity | Trung bình | — |
| Q-DATA-09 | Import RSS + lịch chạy | B Antigravity | 2 | 3 | 5 | 2 | 1 | 0 | Q-DB-01A; X5-CTRL; PO-09 | Tuần tự trong hàng đợi Antigravity | Trung bình | P2 |
| Q-LLM-01 | Mô hình cục bộ, 20 câu dev | B Antigravity | 2 | 4 | 7 | 3 | 1 | 0 | Q-BE-05; M3; N-10 | Tuần tự trong hàng đợi Antigravity | Trung bình | Mô hình cục bộ trên GPU tích hợp có thể chậm |
| E-M1 | Gold 100 câu đã xác minh (4.12 + 4.21) | D Nhóm/GVHD | 3 | 7 | 14 | 6 | 1 | 0 | REVIEW-4.8; WP-COLLECT | Có (luồng D) | Thấp | Gold 100 câu cần dữ liệu đã thu thập theo D10 |
| E-M2 | Rubric + quy trình bất đồng (3.8 + N-11) | D Nhóm/GVHD | 2 | 3 | 5 | 2 | 1 | 0 | GV-03 | Có (luồng D) | Trung bình | Rubric + N-11 + 3.9 |
| Q-EVAL-04 | Triage trên tập dev rủi ro cao | B Antigravity | 1 | 2 | 4 | 1 | 1 | 0 | Q-BE-04; N-10 | Tuần tự trong hàng đợi Antigravity | Trung bình | — |
| Q-EVAL-05 | Kho thực nghiệm + runner C0–C4 offline | B Antigravity | 3 | 5 | 8 | 4 | 1 | 0 | Q-RAG-01; GV-01; GV-02 | Tuần tự trong hàng đợi Antigravity | Trung bình | — |
| Q-FE-02 | Thẻ nguồn, nhãn tham khảo | B Antigravity | 2 | 3 | 5 | 2 | 1 | 0 | Q-RAG-04; Q-BE-05 | Tuần tự trong hàng đợi Antigravity | Trung bình | — |
| Q-BE-06 | Hàng chờ "cần xem lại" khi RSS báo sửa đổi | B Antigravity | 2 | 3 | 5 | 2 | 1 | 0 | Q-BE-02; Q-DATA-09 | Tuần tự trong hàng đợi Antigravity | Trung bình | P2 |
| Q-TEST-03 | Kiểm thử trình duyệt 375/1280, cookie, CSP | B Antigravity | 1 | 2 | 3 | 1 | 1 | 0 | PO-00 | Tuần tự trong hàng đợi Antigravity | Cao | — |
| M4 | M4: AI_GENERATED + citation hợp lệ trên dev;… | A Claude | 0 | 0 | 0 | 0 | 0 | 0 | Q-LLM-01; E-M1; E-M2 | — | Cao | — |
| Q-TEST-02 | Kiểm thử HTTP (vòng 1 ở 2B; đủ ở Đợt 5) | B Antigravity | 3 | 5 | 8 | 4 | 1 | 0 | Q-DB-01A; Q-DATA-06A; Q-TEST-04B; Q-RAG-01 | Tuần tự trong hàng đợi Antigravity | Trung bình | Vòng 1 làm sớm từ 2B; nút này là bản đủ |
| Q-DOC-06 | Tài liệu vận hành và demo (5.14, 5.23) | B Antigravity | 1 | 2 | 3 | 1 | 1 | 0 | Q-RAG-01 | Tuần tự trong hàng đợi Antigravity | Cao | — |
| PO-12 | Gắn tag đóng băng, chấp nhận phát hành | C PO | 0 | 1 | 2 | 0 | 0 | 1 | Q-TEST-02 | Có (luồng C) | Cao | — |
| Q-REL-01 | Đóng băng + manifest (E-M5) | C PO | 1 | 2 | 4 | 1 | 1 | 0 | M4; Q-RAG-06; Q-EVAL-02; Q-EVAL-05; Q-TEST-02; Q-TEST-03; E-M1; E-M2; PO-12 | Có (luồng C) | Trung bình | — |
| M5 | M5: tag freeze-v1 + manifest | A Claude | 0 | 0 | 0 | 0 | 0 | 0 | Q-REL-01 | — | Cao | — |
| Q-EVAL-03 | Chạy chính thức C0–C4 trên 100 câu | B Antigravity | 2 | 3 | 6 | 3 | 0 | 0 | M5 | Tuần tự trong hàng đợi Antigravity | Trung bình | max gồm freeze-v1.1 + chạy lại toàn bộ |
| WP-SCORE | Chấm, kappa, phân tích lỗi | D Nhóm/GVHD | 3 | 5 | 10 | 5 | 0 | 0 | Q-EVAL-03; E-M2; Q-TEST-06 | Có (luồng D) | Thấp | 6.2 chấm + kappa, 6.6 phân tích lỗi, 6.7 báo cáo kiểm thử |
| Q-TEST-06 | Độ trễ chính thức trên bản đóng băng | B Antigravity | 1 | 1 | 2 | 1 | 0 | 0 | Q-REL-01; Q-EVAL-03 | Tuần tự trong hàng đợi Antigravity | Cao | — |
| Q-TEST-05 | Cài máy sạch từ tag đóng băng | D Nhóm/GVHD | 1 | 2 | 3 | 2 | 0 | 0 | Q-REL-01; Q-DOC-06 | Có (luồng D) | Trung bình | — |
| WP-USER | Thử nghiệm người dùng | D Nhóm/GVHD | 3 | 5 | 10 | 5 | 0 | 0 | M4; GV-04 | Có (luồng D) | Thấp | 3.13 kế hoạch, 5.15 thử nghiệm SUS |
| M6 | M6: kết quả chính thức, kappa, độ trễ, máy s… | A Claude | 0 | 0 | 0 | 0 | 0 | 0 | Q-EVAL-03; WP-SCORE; Q-TEST-05; Q-TEST-06 | — | Cao | — |
| WP-LIT | Tài liệu tham khảo, rà luật | D Nhóm/GVHD | 3 | 5 | 8 | 5 | 0 | 0 | PO-00 | Có (luồng D) | Trung bình | 2.2, 3.1, 3.2, 7.5, 8.3 |
| Q-DOC-05 | Khung tài liệu thiết kế (3.3, 3.11) | A Claude | 2 | 3 | 5 | 2 | 1 | 0 | Q-DB-04 | Có (luồng A) | Trung bình | — |
| WP-CHAP13 | Chương 1–3 (nháp) | D Nhóm/GVHD | 5 | 10 | 15 | 9 | 1 | 0 | WP-LIT; Q-DOC-05; Q-DATA-03 | Có (luồng D) | Thấp | 3.12, 4.16, 5.16 |
| Q-DOC-01 | Checklist TC01–TC36 | A Claude | 1 | 2 | 3 | 1 | 1 | 0 | WP-SCORE | Có (luồng A) | Cao | Cập nhật liên tục; bản cuối sau M6 |
| PO-06 | P-02 email liên hệ | C PO | 0 | 1 | 5 | 0 | 0 | 1 | — | Có (luồng C) | Cao | — |
| PO-11 | Lịch sử remote có dữ liệu cá nhân | C PO | 0 | 1 | 5 | 0 | 0 | 1 | — | Có (luồng C) | Cao | — |
| Q-GOV-02 | Dữ liệu cá nhân trên repo (P-01…P-08) | B Antigravity | 1 | 2 | 3 | 1 | 1 | 0 | Q-SEC-03; Q-FE-01; PO-06; PO-11 | Tuần tự trong hàng đợi Antigravity | Trung bình | — |
| WP-THESIS | Chương 4, kết luận, hoàn thiện, gửi GVHD | D Nhóm/GVHD | 5 | 8 | 15 | 7 | 0 | 1 | M6; WP-CHAP13; WP-USER | Có (luồng D) | Thấp | 7.1–7.10 |
| Q-REL-02 | Gói nộp đã rà dữ liệu cá nhân | B Antigravity | 2 | 3 | 5 | 2 | 1 | 0 | Q-REL-01; Q-EVAL-03; Q-TEST-05; Q-TEST-06; Q-DOC-01; Q-GOV-02; WP-SCORE; PO-12 | Tuần tự trong hàng đợi Antigravity | Trung bình | Tiên quyết bổ sung đề xuất (Phần 9.2) |
| Q-DEF-01 | Demo, slide, video, diễn tập | D Nhóm/GVHD | 3 | 5 | 8 | 4 | 1 | 0 | M5; M6 | Có (luồng D) | Trung bình | Bản demo cần kết quả M6 (đề xuất bổ sung) |
| WP-FINAL | Sửa theo GVHD, định dạng, nộp | D Nhóm/GVHD | 3 | 5 | 10 | 2 | 0 | 3 | WP-THESIS; Q-REL-02 | Có (luồng D) | Thấp | 8.1, 8.2, 8.4, 8.6 (8.7 sau bảo vệ, ngoài lịch) |
| M7 | M7: hồ sơ nộp + diễn tập | C PO | 0 | 0 | 0 | 0 | 0 | 0 | Q-REL-02; Q-DEF-01; WP-FINAL | — | Cao | — |
| Q-DOC-03 | Sơ đồ luồng nạp dữ liệu (4.22) | B Antigravity | 1 | 1 | 2 | 1 | 0 | 0 | PO-00 | Tuần tự trong hàng đợi Antigravity | Cao | P2, xen kẽ |
| Q-MAINT-01 | M1, M2, R5, fitz → pymupdf | B Antigravity | 1 | 2 | 3 | 1 | 1 | 0 | PO-00 | Tuần tự trong hàng đợi Antigravity | Cao | P3; không làm trong tuần thực nghiệm |
| Q-DATA-01 | Danh mục nguồn (2.1, 4.1) | D Nhóm/GVHD | 2 | 3 | 5 | 3 | 0 | 0 | PO-00; Q-DATA-05; WP-DATASRC | Có (luồng D) | Trung bình | — |
| Q-DATA-04 | 4.23 | D Nhóm/GVHD | 1 | 2 | 3 | 2 | 0 | 0 | PO-00 | Có (luồng D) | Trung bình | — |
| PO-08 | Chốt lịch, ngày bảo vệ | C PO | 0 | 1 | 3 | 0 | 0 | 1 | Q-DATA-06B | Có (luồng C) | Trung bình | Chốt lịch sau khi có số đo |


#### 5.4. Bốn luồng triển khai

| Luồng | Phạm vi | Nút (theo thứ tự kịch bản cơ sở) |
|---|---|---|
| **A: Claude Code** | Nghiệm thu kỹ thuật, kiểm toán, thiết kế phương án, phát hành HANDOFF và hồ sơ lượt chạy, quản trị tài liệu, kiểm soát cổng chuyển giai đoạn | Nghiệm thu từng TASK của luồng B (cột "review"); Q-DOC-04, Q-DB-03 (backup, diễn tập), Q-DOC-05, Q-DOC-01; M1–M6 (kiểm điều kiện); thiết kế Q-EVAL-05; phương án Q-DB-01A, D10, Q-R1/Q-R2 |
| **B: Antigravity** (1 phiên) | Thực hiện TASK được giao, viết/sửa mã, kiểm thử trong phạm vi, báo cáo, sửa sau review | Q-TEST-04A (D+0–3) → Q-TEST-04B (D+3–5) → Q-DATA-05 (D+4–6) → Q-DATA-02 (D+6–9) → Q-DB-04 (D+11–13) → Q-DATA-07 (D+13–18) → Q-SEC-03 (D+16–18) → Q-BE-02 (D+17–20) → Q-RAG-04 (D+19–22) → Q-RAG-05 (D+24–27) → Q-RAG-01 (D+27–32) → Q-BE-04 (D+31–34) → Q-BE-05 (D+34–37) → Q-RAG-06 (D+36–39) → Q-TEST-02 (D+38–43) → Q-EVAL-05 (D+42–47) → Q-EVAL-02 (D+46–50) → Q-LLM-01 (D+49–53) → Q-TEST-03 (D+52–54) → Q-DATA-03 (D+53–55) → Q-EVAL-03 (D+56–59) → Q-TEST-06 (D+59–60) → Q-DOC-06 (D+60–62) → Q-FE-01 (D+61–63) → Q-GOV-02 (D+63–65) → Q-REL-02 (D+67–70) → Q-DATA-09 (D+69–72) → Q-FE-02 (D+71–74) → Q-BE-06 (D+73–76) → Q-SEC-01 (D+75–77) → Q-EVAL-04 (D+76–78) → Q-MAINT-01 (D+77–79) → Q-DOC-03 (D+78–79) |
| **C: PO** | Phê duyệt, quản lý Git ở mức quyết định, SQL live trên DB thật, quyết định PO, nghiệm thu mốc | PO-00…PO-12; X5-CTRL; Q-DB-01A; Q-DATA-06A; Q-DB-01B; `--apply` của Q-DATA-07/Q-DATA-09; Q-REL-01 (tag); M7 |
| **D: Nhóm và GVHD** | Dữ liệu nghiệp vụ, thẩm định văn bản, gold, rubric, quyết định nghiên cứu, báo cáo, bảo vệ | WP-DATASRC, WP-META, REVIEW-4.8, Q-DATA-06B, N-10, WP-COLLECT, E-M1, E-M2, GV-01…GV-04, WP-LIT, WP-CHAP13, WP-USER, WP-SCORE, Q-TEST-05, WP-THESIS, WP-FINAL, Q-DEF-01 |

**Có thể làm đồng thời ngay từ T0** (không vi phạm quyền, không trùng tệp):
- **A:** nghiệm thu Q-TEST-04A khi có bằng chứng; commit tài liệu Q-PLAN-01 trên nhánh riêng (8.3); soạn phương án Q-R1/Q-R2.
- **B:** hàng đợi tuần tự, bắt đầu Q-TEST-04A (bổ sung). Nếu có phiên thứ hai: L3 (`pipeline.py`) và L2 (`assistant.*`) song song với L1, vì không trùng tệp (Master Plan E.4).
- **C:** PO-01 (X5), PO-04 (tài khoản và phân công), PO-09, PO-10, PO-06, PO-11, PO-03. Không quyết định nào phải chờ kỹ thuật, trừ PO-02, PO-05, PO-07, PO-12.
- **D:** WP-DATASRC (4.24, 4.3, 4.32), WP-LIT, soạn N-10 và câu hỏi gold, rubric (chờ GV-03 để chốt), GV-04.

**Không được song song:**
- TASK cùng tệp: L2 Q-BE-04 → Q-BE-05; L3 Q-DATA-05 → Q-DATA-02 → Q-RAG-04; tệp khóa `run-offline-tests.cjs`, `package.json`, `static-check.cjs`.
- Mọi SQL live: tuần tự, mỗi lượt một hồ sơ.
- Q-EVAL-03 với bất kỳ thay đổi mã nào (sau đóng băng).

#### 5.5. Lộ trình theo đợt (kịch bản cơ sở)

| Đợt | Cửa sổ D+ (cơ sở) | Đầu ra | Tiêu chí nghiệm thu | Điểm dừng |
|---|---|---|---|---|
| 2A | D+0 → D+13 (M1) | DB thật đủ schema; harness gia cố; L2–L4 | M1 (Master Plan E.5) | PO-01, PO-02 |
| 2B | → D+24 (M2) | ≥ 3 văn bản published; withdraw | M2 | PO-04, PO-09 |
| 3 | → D+39 (M3) | Truy hồi từ chỉ mục published; tham số trên dev | M3 | — |
| 4 | → D+53 (M4) | Mô hình cục bộ, gold, rubric | M4 | GV-01…GV-03 |
| 5 | → D+56 (M5) | `freeze-v1` + manifest | M5 | PO-12 |
| 6 | → D+65 (M6) | Kết quả chính thức, kappa, độ trễ, máy sạch | M6 | — |
| 7–8 | → D+78 (M7) | Hồ sơ nộp, demo | M7, 9.2 | Ngày bảo vệ (PO-08) |

#### 5.6. Bảng theo dõi hằng ngày (kịch bản cơ sở)

- Dữ liệu máy đọc: `PROJECT_DEPENDENCY_MATRIX.csv`, các cột `bat_dau_D`, `ket_thuc_D`, `trang_thai`, `muon_nhat_xong_D`, `du_tru_ngay`.
- Claude cập nhật bảng này sau mỗi lần giao, nghiệm thu, hoặc khi PO quyết định.
- Các nút DONE trước T0 được lược bỏ, trừ Q-GIT-01 và R3.

| Mã | Tên | Luồng | Người chịu trách nhiệm | Tiên quyết | Bắt đầu | Kết thúc | Dự kiến (ngày) | Trạng thái | Điều kiện nghiệm thu | Bằng chứng | Quyết định PO cần | Công việc tiếp theo |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Q-GIT-01 | Kiểm toán R3 + điều kiện đồng bộ Git | — | — | — | D+0 | D+0 | 0 | DONE | — | 69b9178; LICH_SU_DA_NGHIEM_THU.md › Q-GIT-01_AUDIT_REPORT; ls-remote = 69… | — | — |
| R3 | Bảo toàn log lần A/B (bản che + MANIFEST) | — | — | — | D+0 | D+0 | 0 | DONE | — | 961daff; MANIFEST SHA-256 khớp | — | — |
| PO-00 | PO nghiệm thu Q-PLAN-01 (T0) | C PO | PO | — | D+0 | D+0 | 0 | CHỜ PO | Nghiệm thu chính thức Q-PLAN-01 = T0 | — | — | Q-PLAN-01; Q-DOC-04; Q-TEST-04A; Q-SEC-03; Q-BE-04; Q-DATA-… |
| Q-PLAN-01 | Kế hoạch triển khai tổng thể (tài liệu này) | A Claude | Claude | PO-00 | D+0 | D+0 | 0 | PARTIAL | PO nghiệm thu | 1 tài liệu + 2 CSV Q-PLAN-01 (chưa commit) | PO-00 | — |
| Q-DOC-04 | Đồng bộ tài liệu điều phối v2.1 | A Claude | Claude | PO-00 | D+0 | D+1 | 1 | PARTIAL | Sửa các dòng lỗi thời ghi ở Phần 1.5 (C-01…C-08) | aa13393 trên origin/main; Q-GIT-01 | PO-00 | — |
| PO-03 | K7 login SQL riêng | C PO | PO | — | D+0 | D+1 | 1 | CHỜ PO | Khuyến nghị, không chặn | — | — | — |
| PO-09 | Quyền --apply DB thật (Q-DATA-07, Q-DATA-09) | C PO | PO | — | D+0 | D+1 | 1 | CHỜ PO | — | — | — | Q-DATA-07; Q-DATA-09 |
| PO-10 | Chuyển câu hỏi nghiên cứu cho nhóm/GVHD | C PO | PO | — | D+0 | D+1 | 1 | CHỜ PO | — | — | — | GV-01; GV-02; GV-03 |
| PO-06 | P-02 email liên hệ | C PO | PO | — | D+0 | D+1 | 1 | CHỜ PO | — | — | — | Q-GOV-02 |
| PO-11 | Lịch sử remote có dữ liệu cá nhân | C PO | PO | — | D+0 | D+1 | 1 | CHỜ PO | — | — | — | Q-GOV-02 |
| PO-01 | X5: xử lý Scheduled Task | C PO | PO | — | D+0 | D+2 | 2 | CHỜ PO | Có thể quyết ngay từ T0 | — | — | X5-CTRL |
| Q-DATA-04 | 4.23 | D Nhóm/GVHD | Nhóm | PO-00 | D+0 | D+2 | 2 | NOT_STARTED | Theo CSV | — | PO-00 | — |
| Q-TEST-04A | Gia cố harness + kiểm thử âm tính offline | B Antigravity | Antigravity (bổ sung); Claude nghiệm thu | PO-00 | D+0 | D+3 | 3 | PARTIAL | Claude nghiệm thu độc lập theo HANDOFF §5–§9 | a94a4dd trên nhánh cục bộ dot2a/q-test-04a; log d… | PO-00 | Q-TEST-04B |
| PO-04 | Tài khoản thật + phân công | C PO | PO | — | D+0 | D+3 | 3 | CHỜ PO | Cần người thật 3 vai trò + phân công | — | — | Q-DATA-06A |
| WP-DATASRC | Xác minh nguồn hiện có | D Nhóm/GVHD | Nhóm | PO-00 | D+0 | D+3 | 3 | NOT_STARTED | 4.24 (9 PDF), 4.3 (SCAM), 4.32 (20 câu E) | — | PO-00 | WP-META; Q-DATA-01 |
| GV-04 | Xác minh 1.1, 2.3, 3.13 với GVHD | D Nhóm/GVHD | Nhóm/GVHD | PO-00 | D+0 | D+5 | 5 | CHỜ NHÓM/GVHD | — | — | PO-00 | WP-USER |
| WP-LIT | Tài liệu tham khảo, rà luật | D Nhóm/GVHD | Nhóm | PO-00 | D+0 | D+5 | 5 | NOT_STARTED | 2.2, 3.1, 3.2, 7.5, 8.3 | — | PO-00 | WP-CHAP13 |
| GV-01 | Q-R1 kho thực nghiệm | D Nhóm/GVHD | Nhóm/GVHD | PO-10 | D+1 | D+8 | 7 | CHỜ NHÓM/GVHD | Phụ thuộc lịch GVHD | — | PO-10 | Q-EVAL-05 |
| GV-02 | Q-R2 triage | D Nhóm/GVHD | Nhóm/GVHD | PO-10 | D+1 | D+8 | 7 | CHỜ NHÓM/GVHD | Phụ thuộc lịch GVHD | — | PO-10 | Q-EVAL-05 |
| GV-03 | Chỉ số chính, kappa, ngưỡng (3.9) | D Nhóm/GVHD | Nhóm/GVHD | PO-10 | D+1 | D+8 | 7 | CHỜ NHÓM/GVHD | Phụ thuộc lịch GVHD | — | PO-10 | E-M2 |
| X5-CTRL | Kiểm soát 2 Scheduled Task trên ổ D: (N-16) | C PO | PO | PO-01 | D+2 | D+3 | 1 | NOT_STARTED | PO quyết; trạng thái tác vụ kiểm lại trước Q-DB-01A | schtasks chỉ đọc 16/12 (exit 40 / 14) | PO-01 | Q-DB-01A; Q-DATA-09 |
| Q-TEST-04B | Chạy live harness trên DB thử nghiệm | B Antigravity | Antigravity; Claude phát hành hồ sơ + n… | Q-TEST-04A | D+3 | D+5 | 2 | NOT_STARTED | 15 kịch bản + mới PASS; chữ ký GocDanSinh trước = sau; 0 DB thử sót | — | — | Q-DB-03; Q-TEST-02 |
| Q-DATA-05 | Đồng bộ tên miền, robots.txt | B Antigravity | Antigravity | PO-00 | D+4 | D+6 | 2 | NOT_STARTED | Test pipeline PASS | — | PO-00 | Q-DATA-02; Q-DATA-01 |
| Q-DB-03 | Backup COPY_ONLY → RESTORE vào DB thử → diễn tập … | A Claude | Claude + Antigravity | Q-TEST-04B | D+5 | D+8 | 3 | NOT_STARTED | RESTORE VERIFYONLY; diễn tập PASS; RUNBOOK; lỗi giữa sql/11 được ghi | msdb.backupset rỗng (16/12) | — | PO-02; PO-05 |
| Q-DATA-02 | Chuẩn hóa, kiểm tra metadata | B Antigravity | Antigravity | Q-DATA-05 | D+6 | D+9 | 3 | NOT_STARTED | documents.jsonl đủ trường | — | — | Q-RAG-04; Q-DATA-07; WP-META |
| Q-DATA-01 | Danh mục nguồn (2.1, 4.1) | D Nhóm/GVHD | Nhóm | PO-00; Q-DATA-05; WP-DATASRC | D+6 | D+9 | 3 | NOT_STARTED | Theo CSV | — | PO-00 | — |
| PO-05 | X1 sql/07 | C PO | PO | Q-DB-03 | D+8 | D+9 | 1 | CHỜ PO | — | — | — | Q-DB-01B |
| PO-02 | Duyệt phương án Q-DB-01A | C PO | PO | Q-DB-03 | D+8 | D+10 | 2 | CHỜ PO | — | — | — | Q-DB-01A |
| E-M2 | Rubric + quy trình bất đồng (3.8 + N-11) | D Nhóm/GVHD | Nhóm | GV-03 | D+8 | D+11 | 3 | NOT_STARTED | Rubric chốt trước khi chấm | — | GV-03 | M4; Q-REL-01; WP-SCORE |
| WP-META | Metadata và hiệu lực | D Nhóm/GVHD | Nhóm | WP-DATASRC; Q-DATA-02 | D+9 | D+13 | 4 | NOT_STARTED | 4.5, 4.19 nhập metadata bằng công cụ Q-DATA-02; 4.6 hiệu lực | — | — | Q-DATA-07; REVIEW-4.8 |
| Q-DB-01A | Migration 10→11→12 trên DB thật | C PO | PO (Claude chuẩn bị, kiểm chữ ký) | PO-02; X5-CTRL | D+10 | D+11 | 1 | BLOCKED | Chữ ký dữ liệu trước = sau; schema đủ | — | PO-02 | Q-DB-04; Q-BE-02; Q-DATA-09; Q-TEST-02 |
| Q-DB-04 | Đối chiếu schema/FK/ERD; sửa test, README | B Antigravity | Antigravity + Nhóm | Q-DB-01A | D+11 | D+13 | 2 | NOT_STARTED | Số bảng/FK thống nhất (K2) | — | — | M1; Q-DOC-05 |
| M1 | M1: DB thật đủ schema + Q-DB-04 | A Claude | Claude kiểm; PO nghiệm thu mốc | Q-DB-04 | D+13 | D+13 | 0 | CHƯA ĐẠT | — | — | — | Q-DATA-07 |
| Q-DOC-05 | Khung tài liệu thiết kế (3.3, 3.11) | A Claude | Claude soạn; Nhóm viết | Q-DB-04 | D+13 | D+16 | 3 | NOT_STARTED | Tách "đã có" và "kế hoạch" | — | — | WP-CHAP13 |
| Q-DATA-07 | Nạp 9 tài liệu law_rag thành draft | B Antigravity | Antigravity; PO chạy --apply | M1; Q-DATA-02; WP-META; PO-09 | D+13 | D+18 | 5 | NOT_STARTED | --apply 2 lần không trùng (DB thử) | — | PO-09 | REVIEW-4.8; Q-RAG-05 |
| Q-SEC-03 | Bỏ email cứng trong sql/04; static-check chặn | B Antigravity | Antigravity | PO-00 | D+16 | D+18 | 2 | NOT_STARTED | static-check PASS; không còn email trong sql/04 | — | PO-00 | Q-FE-01; Q-DATA-06A; Q-GOV-02 |
| Q-BE-02 | API withdraw | B Antigravity | Antigravity | PO-00; Q-DB-01A | D+17 | D+20 | 3 | NOT_STARTED | Author/reviewer 403; sau withdraw không còn ở search/assistant | — | PO-00 | M2; Q-BE-06 |
| Q-DATA-06A | Tài khoản nghiệp vụ thật 3 vai trò + admin | C PO | PO + Nhóm | Q-SEC-03; PO-04 | D+18 | D+19 | 1 | NOT_STARTED | Tự duyệt / tự công bố bị chặn | — | PO-04 | REVIEW-4.8; Q-DB-01B; Q-TEST-02 |
| Q-DB-01B | sql/07 trên DB thật (tùy chọn, X1) | C PO | PO | PO-05; Q-DATA-06A | D+19 | D+20 | 1 | BLOCKED | sql/08 PASS; 0 bản published mới | — | PO-05 | — |
| Q-RAG-04 | Chia đoạn Điều/Khoản + is_form | B Antigravity | Antigravity | Q-DATA-02 | D+19 | D+22 | 3 | NOT_STARTED | Test chia đoạn PASS | — | — | Q-RAG-05; Q-FE-02 |
| REVIEW-4.8 | Duyệt ≥3 văn bản qua 3 vai trò độc lập (4.8) | D Nhóm/GVHD | Nhóm (3 người) | Q-DATA-06A; Q-DATA-07; WP-META | D+19 | D+23 | 4 | BLOCKED | moderation_event cho ≥3 văn bản | — | — | M2; Q-DATA-06B; N-10; E-M1 |
| M2 | M2: ≥3 văn bản published + withdraw | A Claude | Claude nghiệm thu live withdraw; PO ngh… | REVIEW-4.8; Q-BE-02 | D+23 | D+24 | 1 | CHƯA ĐẠT | — | — | — | Q-RAG-05 |
| Q-DATA-06B | Đo thời gian duyệt thực tế → phương án D10 | D Nhóm/GVHD | Nhóm đo; Claude tổng hợp | REVIEW-4.8 | D+23 | D+25 | 2 | NOT_STARTED | Bảng thời gian + phương án D10 | — | — | PO-07; PO-08 |
| N-10 | Tập dev 20 câu tách biệt + gold dev | D Nhóm/GVHD | Nhóm; Claude kiểm trùng | REVIEW-4.8 | D+23 | D+28 | 5 | NOT_STARTED | 0 câu trùng tập cuối | — | — | Q-RAG-06; Q-LLM-01; Q-EVAL-04 |
| Q-RAG-05 | Xuất bản published → chỉ mục | B Antigravity | Antigravity | Q-DATA-07; Q-RAG-04; M2 | D+24 | D+27 | 3 | NOT_STARTED | Chỉ mục chỉ có bản published còn hiệu lực | — | — | Q-RAG-01 |
| PO-08 | Chốt lịch, ngày bảo vệ | C PO | PO | Q-DATA-06B | D+25 | D+26 | 1 | CHỜ PO | Chốt lịch sau khi có số đo | — | — | — |
| PO-07 | D10 phạm vi dữ liệu | C PO | PO + GVHD | Q-DATA-06B | D+25 | D+30 | 5 | CHỜ PO | Cần lịch GVHD | — | — | Q-GOV-01; WP-COLLECT; Q-DATA-08 |
| Q-RAG-01 | Dịch vụ truy hồi + RetrievalClient | B Antigravity | Antigravity | Q-RAG-05 | D+27 | D+32 | 5 | NOT_STARTED | Top-5 trùng hybrid_search; fallback có cờ | — | — | Q-RAG-06; Q-EVAL-05; Q-TEST-02; Q-DOC-06 |
| Q-GOV-01 | Ghi quyết định D1–D11, cơ chế phân quyền | A Claude | Claude ghi; PO quyết | PO-07 | D+30 | D+31 | 1 | PARTIAL | D10 được PO + GVHD chốt | TECHNICAL_DECISIONS v2.1 (aa13393) | PO-07 | — |
| Q-DATA-08 | Thu thập 4.4/4.29/4.33 | D Nhóm/GVHD | Nhóm / Antigravity | PO-07 | D+30 | D+34 | 4 | NOT_STARTED | Theo CSV | — | PO-07 | — |
| WP-COLLECT | Thu thập theo D10 (4.27, 4.28, 4.30, 4.31) | D Nhóm/GVHD | Nhóm | PO-07 | D+30 | D+40 | 10 | NOT_STARTED | Khối lượng phụ thuộc D10; ước lượng lại sau Q-DATA-06B | — | PO-07 | E-M1 |
| Q-BE-04 | Tách INSUFFICIENT_EVIDENCE | B Antigravity | Antigravity | PO-00 | D+31 | D+34 | 3 | NOT_STARTED | Test trợ lý PASS với trạng thái mới | — | PO-00 | Q-BE-05; Q-EVAL-02; Q-EVAL-04 |
| Q-BE-05 | Trích dẫn hợp lệ 6 điều kiện | B Antigravity | Antigravity | Q-BE-04 | D+34 | D+37 | 3 | NOT_STARTED | Test 6 điều kiện PASS | — | — | Q-LLM-01; Q-FE-02 |
| Q-RAG-06 | Chọn tham số trên dev | B Antigravity | Antigravity + Nhóm | Q-RAG-01; N-10 | D+36 | D+39 | 3 | NOT_STARTED | Bảng Hit@5 dev + Wilson | — | — | M3; Q-REL-01 |
| Q-TEST-02 | Kiểm thử HTTP (vòng 1 ở 2B; đủ ở Đợt 5) | B Antigravity | Antigravity; PO duyệt DB đích | Q-DB-01A; Q-DATA-06A; Q-TEST-04B; Q-RAG-01 | D+38 | D+43 | 5 | NOT_STARTED | Ma trận vai trò × chức năng; 100% ca bắt buộc | — | — | PO-12; Q-REL-01 |
| M3 | M3: hybrid từ chỉ mục published, tham số chọn trê… | A Claude | Claude | Q-RAG-06 | D+39 | D+39 | 0 | CHƯA ĐẠT | — | — | — | Q-LLM-01 |
| E-M1 | Gold 100 câu đã xác minh (4.12 + 4.21) | D Nhóm/GVHD | Nhóm | REVIEW-4.8; WP-COLLECT | D+40 | D+47 | 7 | NOT_STARTED | Gold đủ + 2 người thẩm định | — | — | Q-DATA-03; M4; Q-REL-01 |
| Q-EVAL-05 | Kho thực nghiệm + runner C0–C4 offline | B Antigravity | Antigravity; Claude thiết kế | Q-RAG-01; GV-01; GV-02 | D+42 | D+47 | 5 | NOT_STARTED | C1/C2 có thể trả văn bản (b), C3/C4 không; API công khai từ chối cấu … | — | GV-01; GV-02 | Q-REL-01 |
| PO-12 | Gắn tag đóng băng, chấp nhận phát hành | C PO | PO | Q-TEST-02 | D+43 | D+44 | 1 | CHỜ PO | — | — | — | Q-REL-01; Q-REL-02 |
| Q-EVAL-02 | run_eval, validate_gold, chỉ số, sửa C19 | B Antigravity | Antigravity | Q-BE-04 | D+46 | D+50 | 4 | NOT_STARTED | Rerun cho cùng kết quả; kiểm tay 10 câu | — | — | Q-REL-01 |
| Q-LLM-01 | Mô hình cục bộ, 20 câu dev | B Antigravity | PO + Antigravity | Q-BE-05; M3; N-10 | D+49 | D+53 | 4 | NOT_STARTED | ≥1 AI_GENERATED; citation hợp lệ 100% | — | — | M4 |
| Q-TEST-03 | Kiểm thử trình duyệt 375/1280, cookie, CSP | B Antigravity | Antigravity hoặc Claude | PO-00 | D+52 | D+54 | 2 | NOT_STARTED | Ảnh chụp + danh sách lỗi | — | PO-00 | Q-REL-01 |
| M4 | M4: AI_GENERATED + citation hợp lệ trên dev; E-M1… | A Claude | Claude | Q-LLM-01; E-M1; E-M2 | D+53 | D+53 | 0 | CHƯA ĐẠT | — | — | — | Q-REL-01; WP-USER |
| Q-DATA-03 | Bảng phủ + báo cáo dữ liệu | B Antigravity | Antigravity | E-M1 | D+53 | D+55 | 2 | NOT_STARTED | Khớp kết quả chạy lại | — | — | WP-CHAP13 |
| WP-USER | Thử nghiệm người dùng | D Nhóm/GVHD | Nhóm | M4; GV-04 | D+53 | D+58 | 5 | NOT_STARTED | 3.13 kế hoạch, 5.15 thử nghiệm SUS | — | GV-04 | WP-THESIS |
| Q-REL-01 | Đóng băng + manifest (E-M5) | C PO | PO + Antigravity | M4; Q-RAG-06; Q-EVAL-02; Q-EVAL-05; Q-TEST-02; Q-TEST-03; E… | D+54 | D+56 | 2 | NOT_STARTED | Manifest đủ; SHA-256 tính lại khớp | — | PO-12 | M5; Q-TEST-06; Q-TEST-05; Q-REL-02 |
| WP-CHAP13 | Chương 1–3 (nháp) | D Nhóm/GVHD | Nhóm | WP-LIT; Q-DOC-05; Q-DATA-03 | D+55 | D+65 | 10 | NOT_STARTED | 3.12, 4.16, 5.16 | — | — | WP-THESIS |
| M5 | M5: tag freeze-v1 + manifest | A Claude | Claude kiểm manifest; PO | Q-REL-01 | D+56 | D+56 | 0 | CHƯA ĐẠT | — | — | — | Q-EVAL-03; Q-DEF-01 |
| Q-EVAL-03 | Chạy chính thức C0–C4 trên 100 câu | B Antigravity | Antigravity | M5 | D+56 | D+59 | 3 | BLOCKED | Một lần mỗi cấu hình; chạy lại chỉ khi lỗi hệ thống | — | — | WP-SCORE; Q-TEST-06; M6; Q-REL-02 |
| Q-TEST-06 | Độ trễ chính thức trên bản đóng băng | B Antigravity | Antigravity | Q-REL-01; Q-EVAL-03 | D+59 | D+60 | 1 | NOT_STARTED | Trung vị + p95, 3 lần | — | — | WP-SCORE; M6; Q-REL-02 |
| Q-DOC-06 | Tài liệu vận hành và demo (5.14, 5.23) | B Antigravity | Antigravity | Q-RAG-01 | D+60 | D+62 | 2 | NOT_STARTED | Người khác làm theo được (Q-TEST-05) | — | — | Q-TEST-05 |
| WP-SCORE | Chấm, kappa, phân tích lỗi | D Nhóm/GVHD | Nhóm (2 người độc lập) | Q-EVAL-03; E-M2; Q-TEST-06 | D+60 | D+65 | 5 | NOT_STARTED | 6.2 chấm + kappa, 6.6 phân tích lỗi, 6.7 báo cáo kiểm thử | — | — | M6; Q-DOC-01; Q-REL-02 |
| Q-FE-01 | Gỡ điều hướng phan-hoi.html; gỡ email cá nhân (P-… | B Antigravity | Antigravity | Q-SEC-03 | D+61 | D+63 | 2 | NOT_STARTED | verify-frontend PASS | — | — | Q-GOV-02 |
| Q-TEST-05 | Cài máy sạch từ tag đóng băng | D Nhóm/GVHD | Nhóm | Q-REL-01; Q-DOC-06 | D+62 | D+64 | 2 | NOT_STARTED | Biên bản | — | — | M6; Q-REL-02 |
| Q-GOV-02 | Dữ liệu cá nhân trên repo (P-01…P-08) | B Antigravity | Antigravity / Nhóm | Q-SEC-03; Q-FE-01; PO-06; PO-11 | D+63 | D+65 | 2 | PARTIAL | P-01…P-08 đóng theo Master Plan I.3 | gh repo view = PRIVATE (16/12) | PO-06; PO-11 | Q-REL-02 |
| M6 | M6: kết quả chính thức, kappa, độ trễ, máy sạch | A Claude | Claude; PO | Q-EVAL-03; WP-SCORE; Q-TEST-05; Q-TEST-06 | D+65 | D+65 | 0 | CHƯA ĐẠT | — | — | — | WP-THESIS; Q-DEF-01 |
| Q-DOC-01 | Checklist TC01–TC36 | A Claude | Claude; Nhóm | WP-SCORE | D+65 | D+67 | 2 | PARTIAL | 36 dòng, dòng ĐẠT có minh chứng | docs/CHECKLIST_TC01_TC36.md | — | Q-REL-02 |
| Q-DEF-01 | Demo, slide, video, diễn tập | D Nhóm/GVHD | Nhóm; Claude góp ý | M5; M6 | D+65 | D+70 | 5 | NOT_STARTED | Diễn tập 2 lần | — | — | M7 |
| WP-THESIS | Chương 4, kết luận, hoàn thiện, gửi GVHD | D Nhóm/GVHD | Nhóm | M6; WP-CHAP13; WP-USER | D+65 | D+73 | 8 | NOT_STARTED | 7.1–7.10 | — | — | WP-FINAL |
| Q-REL-02 | Gói nộp đã rà dữ liệu cá nhân | B Antigravity | Nhóm + Antigravity; PO phê duyệt | Q-REL-01; Q-EVAL-03; Q-TEST-05; Q-TEST-06; Q-DOC-01; Q-GOV-… | D+67 | D+70 | 3 | NOT_STARTED | Người ngoài tái lập được | — | PO-12 | WP-FINAL; M7 |
| Q-DATA-09 | Import RSS + lịch chạy | B Antigravity | PO + Antigravity | Q-DB-01A; X5-CTRL; PO-09 | D+69 | D+72 | 3 | NOT_STARTED | Lần 2 không trùng; không tự publish | — | PO-09 | Q-BE-06 |
| Q-FE-02 | Thẻ nguồn, nhãn tham khảo | B Antigravity | Antigravity | Q-RAG-04; Q-BE-05 | D+71 | D+74 | 3 | NOT_STARTED | Q-TEST-03 | — | — | — |
| Q-BE-06 | Hàng chờ "cần xem lại" khi RSS báo sửa đổi | B Antigravity | Antigravity | Q-BE-02; Q-DATA-09 | D+73 | D+76 | 3 | NOT_STARTED | Fixture thay thế văn bản | — | — | — |
| WP-FINAL | Sửa theo GVHD, định dạng, nộp | D Nhóm/GVHD | Nhóm; GVHD | WP-THESIS; Q-REL-02 | D+73 | D+78 | 5 | NOT_STARTED | 8.1, 8.2, 8.4, 8.6 (8.7 sau bảo vệ, ngoài lịch) | — | — | M7 |
| Q-SEC-01 | TRUST_PROXY, header bảo mật (D8) | B Antigravity | Antigravity | PO-00 | D+75 | D+77 | 2 | NOT_STARTED | CSP không làm vỡ 5 trang | — | PO-00 | — |
| Q-EVAL-04 | Triage trên tập dev rủi ro cao | B Antigravity | Antigravity | Q-BE-04; N-10 | D+76 | D+78 | 2 | NOT_STARTED | 0 câu tập cuối được dùng | — | — | — |
| Q-MAINT-01 | M1, M2, R5, fitz → pymupdf | B Antigravity | Antigravity | PO-00 | D+77 | D+79 | 2 | NOT_STARTED | Test PASS; không làm trong tuần thực nghiệm | — | PO-00 | — |
| M7 | M7: hồ sơ nộp + diễn tập | C PO | PO | Q-REL-02; Q-DEF-01; WP-FINAL | D+78 | D+78 | 0 | CHƯA ĐẠT | — | — | — | — |
| Q-DOC-03 | Sơ đồ luồng nạp dữ liệu (4.22) | B Antigravity | Antigravity | PO-00 | D+78 | D+79 | 1 | NOT_STARTED | Mỗi khối ứng với tệp có thật | — | PO-00 | — |


---

### Phần 6. Governance and Approval Matrix

Căn cứ: TECHNICAL_DECISIONS v2.1 §0.1–§0.4.

| Loại việc | Đề xuất | Thực hiện | Nghiệm thu | Phê duyệt |
|---|---|---|---|---|
| Mục tiêu, phạm vi, phương pháp nghiên cứu | Claude, Nhóm | — | — | **PO** (+ GVHD) |
| Kiến trúc trong Master Plan đã duyệt | Claude | Antigravity | Claude | Claude |
| Kiến trúc lớn ngoài Master Plan | Claude | — | — | **PO** |
| Giao TASK, phát hành HANDOFF | Claude | Claude | — | Claude |
| Thực hiện mã | — | Antigravity (Claude: ghi lý do + kiểm độc lập) | **Claude** (Antigravity không tự nghiệm thu) | Claude |
| SQL chỉ đọc trên `GocDanSinh` | Claude | Claude | — | Claude |
| SQL trên DB thử nghiệm | Claude | Theo **hồ sơ từng lượt do Claude phát hành** | Claude | Gói SQL-TEST của PO |
| BACKUP `COPY_ONLY` DB thật | Claude | Claude theo runbook | Claude | Claude |
| DDL/DML, migration, RESTORE đè, DROP, TRUNCATE trên DB thật | Claude | PO (hoặc Claude theo chỉ đạo cụ thể) | Claude kiểm chữ ký | **PO** |
| Tài khoản, phân quyền, dữ liệu nghiệp vụ thật | Claude | PO + Nhóm | Claude kiểm kỹ thuật | **PO** |
| Cấu hình hệ thống ngoài repo (Scheduled Task, login SQL) | Claude | PO | Claude kiểm (chỉ đọc) | **PO** |
| Commit theo TASK, nhánh, worktree, tag | Claude | Claude / Antigravity (`dot2a/<task>`) | Claude | Claude |
| Merge `main`, push `main` | Claude | Claude | Hồi quy trên cây tích hợp | Claude |
| Viết lại lịch sử, force push, xóa nhánh có bằng chứng, chuyển Public | — | — | — | **PO** |
| Chia sẻ dữ liệu cá nhân, backup ra ngoài | — | — | — | **PO** |
| Chi phí đáng kể | Claude | — | — | **PO** |
| Phân công thành viên; việc cần GVHD | Claude đề xuất khung | — | — | **PO** (+ GVHD) |
| Q-R1, Q-R2, chỉ số chính, kappa | Claude soạn phương án | — | — | **Nhóm/GVHD** |
| Chấm, thẩm định gold | — | Nhóm | Nhóm (kappa) | Nhóm/GVHD |
| Nghiệm thu mốc M1–M7 | Claude kiểm điều kiện | — | Claude (kỹ thuật) | **PO** |
| Nghiệm thu Q-PLAN-01 | Claude | Claude | — | **PO** |

**Ghi chú về Git ở luồng C:** theo TECHNICAL_DECISIONS §0.3 (sửa 16/12/2026), commit, merge và push do Antigravity thực hiện theo chỉ định và nghiệm thu của Claude. PO giữ các thao tác §0.2: viết lại lịch sử, force push, xóa nhánh có bằng chứng, đổi Private/Public. Trong Q-PLAN-01, PO yêu cầu chỉ trình phương án Git (8.3); Claude không commit cho tới khi PO duyệt.

---

### Phần 7. Testing and Quality Gates

| Cổng | Nội dung | Ngưỡng | Áp dụng | Không được thay thế bằng |
|---|---|---|---|---|
| G-OFF | `npm run test:offline` | ≥ baseline (35; 36 sau merge 04A) | Mọi TASK mã | — |
| G-TSC | `npx tsc --noEmit` | exit 0 | Mọi TASK mã | — |
| G-PY | unittest Law RAG / Evaluation | ≥ 32 / ≥ 8 | TASK Python | — |
| G-HARN | `test:sql-harness-safety` + dry-run | 100% PASS, 0 sqlcmd thật | Trước mọi lượt SQL live | Không thay cho G-SQL |
| G-SQL | Harness live trên DB thử (hồ sơ từng lượt) | PASS; `GocDanSinh` trước = sau; 0 DB sót; không chụp được AFTER → INCOMPLETE | 04B, Q-DB-03, Q-DATA-07, Q-TEST-02 ghi | Offline |
| G-DB | Chữ ký xác định DB thật (F.5) | Trước = sau, trừ thay đổi được duyệt | Q-DB-01A/B, Q-DATA-07/09 `--apply` | — |
| G-INT | `test:*-http` | Ma trận H.2 | Q-TEST-02 | — |
| G-SEC | static-check, header, CSP, quét bí mật | 0 phát hiện | Q-SEC-03, Q-SEC-01, Q-REL-01, Q-REL-02 | — |
| G-UI | `verify-frontend`; Q-TEST-03 | PASS + ảnh chụp | Q-FE-01/02 | — |
| G-EVAL-DEV | Tham số, mô hình, triage chỉ chọn trên dev | 0 câu tập cuối (`EVAL_INTEGRITY_LOG.md`) | Q-RAG-06, Q-LLM-01, Q-EVAL-04 | — |
| G-C04 | C0 offline; C1–C4 cùng kho đóng băng; API công khai từ chối cấu hình | Test Q-EVAL-05 | Q-EVAL-05, Q-EVAL-03 | — |
| G-FREEZE | Manifest G.6, SHA-256 tính lại khớp, tag | Đủ mục | M5 | — |
| G-OFFICIAL | Một lượt mỗi cấu hình; sửa mã → `freeze-v1.1` + chạy lại toàn bộ | — | M6 | — |
| G-RESEARCH | Chấm 2 người độc lập, kappa, xử lý bất đồng theo E-M2; chỉ số theo G.4 | Báo cáo kappa; mọi số có nguồn | WP-SCORE, M6 | — |
| G-RELEASE | 9.2 | Đủ điều kiện | Q-REL-02, M7 | Không thay bằng G-FREEZE |
| G-MERGE | Nghiệm thu độc lập + hồi quy trên cây tích hợp | Các cổng liên quan PASS | Mọi nhánh | — |

---

### Phần 8. Risk Register, Q-TEST-04A và Git

#### 8.1. Rủi ro mức Cao

Danh sách đầy đủ: `PROJECT_RISK_REGISTER.csv` (19 rủi ro).

| ID | Rủi ro | Xác suất / tác động | Biện pháp | Phụ trách | Đóng khi |
|---|---|---|---|---|---|
| RK-01 | X5: 2 Scheduled Task (ổ D:, mã ngoài repo) chạy -Apply hằng ngày; sau migration có thể ghi vào DB thật | Cao / Cao | PO tạm dừng/gỡ/giữ; nếu giữ Claude rà mã import-official-feed; kiểm lại trạng thái ngay trước Q-DB-01A | PO; Claude rà mã | PO quyết + schtasks xác nhận trạng thái trước migration |
| RK-02 | DB GocDanSinh chưa từng sao lưu (msdb.backupset rỗng) | Trung bình / Cao | BACKUP COPY_ONLY, CHECKSUM + VERIFYONLY + RESTORE thử vào DB thử trước mọi thay đổi | Claude | Q-DB-03 nghiệm thu, có RUNBOOK |
| RK-04 | Lặp lại sự cố kiểu F1 (harness thao tác sai DB, để lại DB thử) | Trung bình / Cao | Nghiệm thu 04A độc lập; hồ sơ từng lượt dùng 1 lần; allowlist tên DB; guardedDrop; INCOMPLETE khi không chụp được AFTER | Claude | 04B PASS với 0 DB sót, GocDanSinh trước = sau |
| RK-08 | Không kịp duyệt đủ tài liệu qua 3 vai trò độc lập | Cao / Cao | Đo thời gian duyệt (Q-DATA-06B) → phương án D10 cho PO + GVHD | PO + GVHD; Nhóm | D10 chốt có số liệu |
| RK-09 | Chưa có người thật cho 3 vai trò; phân công chưa có | Trung bình / Cao | PO phân công (J.2), tạo tài khoản | PO | Tài khoản 3 vai trò + admin tạo xong, test tự duyệt bị chặn |
| RK-10 | Rò rỉ tập cuối vào chọn tham số, mô hình, triage | Trung bình / Cao | Dev tách biệt; script kiểm trùng; EVAL_INTEGRITY_LOG; 20 câu E chỉ chạy sau đóng băng | Claude; Nhóm | Q-EVAL-03 xong, nhật ký không có vi phạm chưa giải trình |
| RK-11 | Q-R1/Q-R2, chỉ số chính, kappa chưa chốt, làm chậm đóng băng | Trung bình / Cao | Claude soạn phương án; nhóm/GVHD quyết trước Đợt 4 | Nhóm/GVHD | Quyết định ghi vào TECHNICAL_DECISIONS |
| RK-12 | Fallback ngầm làm sai nhãn cấu hình C0–C4; lọc công khai lọt vào C1/C2 | Trung bình / Cao | RAG_STRICT; kho thực nghiệm riêng; runner offline; API công khai từ chối tham số cấu hình | Claude thiết kế; Antigravity | Test Q-EVAL-05 PASS |
| RK-17 | Hạn CSV đã quá; chưa có ước lượng thời lượng | Cao / Trung bình | Lộ trình TBD; ước lượng lại sau Q-DATA-06B; PO/nhóm chốt hạn | PO; Nhóm | Có lịch được PO chốt |
| RK-19 | Một phiên Antigravity là nút thắt nguồn lực: hàng đợi gần kín tới khoảng D+60 (kịch bản cơ sở D+78; 2 phiên D+71) | Cao / Trung bình | Giao theo độ trễ (CPM); khi có thể, mở phiên thứ hai cho luồng không trùng tệp (L2, L3); Claude review không chặn hàng đợi | PO (năng lực Antigravity); Claude điều phối | Hàng đợi B không còn là đường găng |

#### 8.2. Theo dõi rủi ro

Claude rà lại danh sách rủi ro tại mỗi mốc M1–M7 và khi có quyết định PO. Mỗi rủi ro chỉ đóng khi điều kiện đóng ở cột `dieu_kien_dong` có bằng chứng.

#### 8.3. Phương án quản lý Git cho tài liệu Q-PLAN-01 (chỉ trình, chưa thực hiện)

> **Cập nhật 16/12/2026:** PO quyết định Antigravity thực hiện thao tác Git. Phương án dưới đây do Antigravity chạy theo prompt **AG-GIT** (trước là CL-GIT). Danh sách 8 tệp bên dưới đã cũ sau khi gom tài liệu; danh sách hiện hành ở `CAN_NGUOI_DUNG_DUYET.md` › YC-02.

**Hiện trạng:**
- Thư mục làm việc checkout `dot2a/q-test-04a` (`a94a4dd`, commit của Antigravity, chưa nghiệm thu).
- Thay đổi Q-PLAN-01 gồm:
  - 3 tệp mới chưa theo dõi (tài liệu này + 2 CSV);
  - 5 tệp tài liệu đã theo dõi đang sửa: Master Plan, TASK_QUEUE, PROJECT_MASTER_CONTEXT, GIT_LOG_DIEU_PHOI, CSV cập nhật.
- `a94a4dd` không chạm tài liệu nào, nên các tệp này giống hệt nhau ở `69b9178` và `a94a4dd`. Tách sang nhánh từ `main` không có xung đột.

**Phương án đề xuất: worktree riêng từ `main`.** Không đụng nhánh của Antigravity, không đổi checkout hiện tại.
1. `git worktree add <thư mục ngoài repo>/GocDanSinh-docs -b docs/q-plan-01 69b9178`.
2. Sao chép đúng 8 tệp (3 mới + 5 đã sửa) từ thư mục làm việc hiện tại sang worktree.
3. Trong worktree:
   - `git add -- <8 đường dẫn tường minh>`;
   - kiểm `git diff --cached --name-only` đúng 8 tệp;
   - kiểm blob CSV gốc `bao-cao/` không đổi;
   - chạy `npm run test:offline` và `npx tsc --noEmit` (tài liệu không ảnh hưởng mã, chạy để có bằng chứng hồi quy);
   - commit "Q-PLAN-01: …".
4. Ở thư mục làm việc hiện tại, xác nhận nội dung worktree trùng từng byte với bản đang sửa (so hash). Sau đó trả 5 tệp đã theo dõi về trạng thái của `a94a4dd` (`git restore -- <5 đường dẫn>`) và xóa 3 bản sao chưa theo dõi. Nhánh `dot2a/q-test-04a` trở lại sạch, chỉ còn `a94a4dd`.
5. Sau khi PO duyệt:
   - merge `docs/q-plan-01` vào `main` (fast-forward từ `69b9178`), push `main`;
   - ghi `GIT_LOG_DIEU_PHOI`.
   - Q-TEST-04A sau khi nghiệm thu sẽ được rebase hoặc merge lên `main` mới. Hai nhánh không trùng tệp, nên merge không xung đột; **không amend** `a94a4dd`.
6. Dọn: `git worktree remove` sau khi merge (giữ nhánh `docs/q-plan-01` làm bằng chứng cho tới khi PO cho phép xóa).

**Phương án thay thế:**
- (b) `git stash push -- <5 tệp đã sửa>`, rồi `git switch -c docs/q-plan-01 69b9178`, rồi `git stash pop`. Đơn giản hơn nhưng đổi checkout dùng chung với Antigravity.
- (c) Để tài liệu chưa commit cho tới khi 04A được merge. Rủi ro mất hoặc lẫn thay đổi.
- Claude khuyến nghị (a).

**Cam kết:** không `git add .` hay `git add -A`; không amend `a94a4dd`; không merge Q-TEST-04A trước khi nghiệm thu; không push trước khi PO duyệt.

#### 8.4. Q-TEST-04A: bằng chứng còn thiếu (để PO yêu cầu Antigravity bổ sung)

**Trạng thái:** PARTIAL, đã thực hiện, chưa nghiệm thu. **Không** kết luận PASS hay FAIL. **Không** phát hành hồ sơ Q-TEST-04B.

| # | Bằng chứng | Căn cứ | Hiện có |
|---|---|---|---|
| E1 | Báo cáo hoàn thành dạng văn bản theo HANDOFF §9 | §9 | **Không có** (UNKNOWN) |
| E2 | Danh sách tệp đổi + `git diff --stat` | §9.1 | Có thể tự lấy từ `a94a4dd` (7 tệp, +2016/−299); vẫn cần Antigravity xác nhận phạm vi |
| E3 | Lệnh và dòng tổng kết nguyên văn (offline, tsc, Python) | §9.2 | Có log `dot2a_q-test-04a_*` (6 tệp); thiếu xác nhận lệnh chính xác |
| E4 | Bảng 15 ca âm tính cũ và N16–N21: ca → kết quả → dòng log tiêu biểu | §9.3, §5 | Log safety có 25 kiểm tra; **thiếu bảng ánh xạ** |
| E5 | Bảng ánh xạ 15 kịch bản cũ ↔ mới | §9.4 | **Không có** |
| E6 | Giải trình cơ chế đường dẫn hồ sơ ủy quyền: `--approval <file>` so với `tools/sql-test/approvals/<run_id>.json` (§5.2); cách đảm bảo dùng một lần (`.consumed`) và chặn hồ sơ ngoài thư mục quy định | §5.2 | Mã có `--approval` và `consumed`; **cần giải trình** |
| E7 | Vị trí ghi `err.number` (M3) cho lỗi sqlcmd | Master Plan I.2 M3 | **Chưa thấy** trong `harness-core.cjs` qua tra cứu nhanh |
| E8 | Phạm vi trạng thái INCOMPLETE: mọi đường không chụp được AFTER (timeout, mất kết nối, SIGINT, tiến trình con) đều ra INCOMPLETE, không PASS; nằm ở lõi hay chỉ ở `q-db-02-harness.cjs` | §5.6, §5.9b | INCOMPLETE chỉ thấy ở `q-db-02-harness.cjs` và test; **cần giải trình** |
| E9 | Danh sách việc chưa làm và điểm cần quyết định | §9.6 | **Không có** |
| E10 | Xác nhận không có lệnh sqlcmd thật nào chạy trong 04A | §11 | Log dry-run và safety ghi 0 lệnh; cần xác nhận trong báo cáo |

Khi đủ E1–E10, Claude nghiệm thu độc lập: chạy lại G-OFF, G-TSC, G-PY, G-HARN; đọc mã theo §5–§7; kết luận ĐẠT hoặc trả sửa.

---

### Phần 9. Release Readiness

#### 9.1. Rà soát M0–M7

| Mốc | Điều kiện (Master Plan E.5 + bổ sung) | Rà soát Q-PLAN-01 |
|---|---|---|
| M0 | v2.1 + tài liệu điều phối commit | ✔ ĐẠT (`aa13393`) |
| M1 | DB thật đủ schema; toàn vẹn dữ liệu; Q-DB-04 | Đủ. Bổ sung điều kiện quản trị: PO-01 đã thực hiện và Claude kiểm lại trạng thái tác vụ trước Q-DB-01A |
| M2 | ≥ 3 văn bản published qua 3 vai trò độc lập; Q-BE-02 nghiệm thu live | Đủ. Lưu ý: M2 chỉ cần ≥ 3 văn bản, còn 4.8 (100% văn bản) tiếp tục theo D10 |
| M3 | Truy hồi từ chỉ mục published; tham số chọn trên dev | Đủ. Thêm: kiểm trùng dev/test = 0 (C-11) |
| M4 | ≥ 1 AI_GENERATED, citation hợp lệ 100% trên dev; E-M1; E-M2 | Đủ |
| M5 | Q-TEST-02 đủ + Q-TEST-03; tag + manifest | Đủ. Thêm: GV-01…GV-03 đã chốt (qua Q-EVAL-05, E-M2) |
| M6 | Kết quả chính thức, chấm, kappa, chỉ số; độ trễ; máy sạch | Làm rõ: gồm WP-SCORE (6.2, 6.3, 6.6, 6.7), Q-TEST-05, Q-TEST-06 |
| M7 | Hồ sơ nộp + diễn tập | Làm rõ: M7 = Q-REL-02 (với tiên quyết 9.2) + Q-DEF-01 + WP-FINAL |

#### 9.2. Q-REL-02: tiên quyết bổ sung (trình PO, kèm bằng chứng)

**Đóng băng mã (M5, Q-REL-01) không đồng nghĩa với đủ điều kiện phát hành gói nộp (M7).**

| Tiên quyết đề xuất | Lý do | Bằng chứng |
|---|---|---|
| Q-REL-01 (đã có) | Gói nộp lấy từ tag đóng băng | Master Plan D.4 |
| **Q-EVAL-03** | Gói nộp phải chứa kết quả chính thức để người ngoài tái lập được | Master Plan D.4 (nghiệm thu Q-REL-02 "Người ngoài tái lập được"); G.6 |
| **WP-SCORE** (nghiệm thu nghiên cứu: chấm, kappa, chỉ số 6.3, phân tích lỗi) | Không phát hành kết quả chưa được chấm và kiểm kappa | CSV 6.2, 6.3, 6.6; G.5 |
| **Q-TEST-05** | Xác nhận gói cài được trên máy sạch | CSV 5.12, 4.41 |
| **Q-TEST-06** | Số độ trễ chính thức nằm trong tài liệu nộp | CSV 4.14, 6.4 |
| **Q-DOC-01** (6.8) | Bảng TC01–TC36 có minh chứng là hồ sơ nghiệm thu | CSV 6.8; `docs/CHECKLIST_TC01_TC36.md` |
| **Q-GOV-02** (P-01…P-08, gồm PO-06, PO-11) | CSV 8.5 ghi tiên quyết "P-01…P-08" | CSV 8.5 |
| **PO-12** | PO chấp nhận phát hành | TECHNICAL_DECISIONS §0.2 |

Đề xuất thêm: **Q-DEF-01** cần **M6** (ngoài M5 như CSV N-07), vì bản demo và slide dùng kết quả chính thức.

Các tiên quyết này đã đưa vào lịch (cột `tien_quyet_lich`). Master Plan D.4 **chưa sửa**, chờ PO duyệt.

#### 9.3. Điều kiện từng mức

| Mức | Điều kiện bắt buộc |
|---|---|
| **Hoàn thành phát triển** | M1–M4; mọi TASK P0 trước Q-REL-01 DONE **và đã nghiệm thu**; P1 còn lại có ghi chú hạn chế |
| **Hoàn thành kiểm thử** | G-OFF, G-TSC, G-PY, G-SQL, G-INT, G-SEC, G-UI; M5 (G-FREEZE); Q-TEST-05, Q-TEST-06 trên bản đóng băng |
| **Nghiệm thu** | M6 (G-OFFICIAL, G-RESEARCH); Q-DOC-01 đủ minh chứng; PO nghiệm thu; GVHD xác nhận các phần cần GVHD |
| **Triển khai (demo)** | Máy demo cài từ tag (Q-TEST-05); DB demo đã sao lưu; X5 đã xử lý; fallback có đánh dấu; video dự phòng |
| **Phát hành chính thức** | 9.2 đủ; G-RELEASE; repo giữ Private trừ khi PO quyết khác; nộp theo kênh của trường (WP-FINAL) |

---

### Phần 10. PO Decision Register

- **Nguyên tắc:**
  - Claude không tự quyết hay tự thực hiện thay PO.
  - "Muộn nhất" tính theo kịch bản cơ sở (cột `muon_nhat_xong_D` của `PROJECT_DEPENDENCY_MATRIX.csv`). Quyết định trễ hơn sẽ đẩy lùi M7 tương ứng.
- Q-PLAN-01 không mở quyền cho TASK nào đang bị chặn.

#### 10.1. Trạng thái

| # | Quyết định | Trạng thái | Thứ tự | Muộn nhất |
|---|---|---|---|---|
| PO-00 | Nghiệm thu Q-PLAN-01 | **Phần 1 đã duyệt 16/12** (định hướng; N-13 → DONE; N-02 → PARTIAL; cho phép sửa C-01…C-08). **Phần 2 (nghiệm thu chính thức) chờ PO** | 1 | T0 |
| PO-01 | X5: Scheduled Task | Chờ PO | 2 | D+9 |
| PO-02 | Phương án Q-DB-01A | Chờ Q-DB-03, rồi PO | 3 | D+10 |
| PO-09 | Quyền `--apply` DB thật (Q-DATA-07, Q-DATA-09) | Chờ PO | 4 | D+13 |
| PO-04 | Tài khoản thật + phân công | Chờ PO | 5 | D+17 |
| PO-07 | D10 (cùng GVHD) | Chờ Q-DATA-06B | 6 | D+29 |
| PO-08 | Chốt lịch, ngày bảo vệ | Chờ PO | 7 | Nên ≤ D+30 (sau Q-DATA-06B) |
| PO-10 | Chuyển câu hỏi nghiên cứu cho nhóm/GVHD | Chờ PO | 8 | D+35 (khuyến nghị ngay T0, vì GVHD cần thời gian) |
| PO-12 | Tag đóng băng, chấp nhận phát hành, tiên quyết Q-REL-02 (9.2) | Chờ PO | 9 | D+47 |
| PO-06 | P-02 email liên hệ | Chờ PO | 10 | D+61 |
| PO-11 | Lịch sử remote có dữ liệu cá nhân | Chờ PO | 10 | D+61 |
| PO-05 | X1 `sql/07` | Chờ Q-DB-03 | 11 | D+70 (tùy chọn) |
| PO-03 | K7 login SQL riêng | Chờ PO | 12 | Khuyến nghị trước Q-TEST-04B (khoảng D+3); không chặn |

#### 10.2. Chi tiết từng quyết định

##### PO-01. X5: hai Scheduled Task `GocDanSinh-CongBao-RSS-0800`, `GocDanSinh-PublicOfficialLibrary`

- **Phương án đề xuất:**
  - **(a) Tạm dừng (Disable) đến sau M1.** Claude khuyến nghị.
  - (b) Gỡ hẳn.
  - (c) Giữ; khi đó Claude rà mã `import-official-feed` của bản sao trên ổ D: trước khi migration.
- **Lợi ích của (a):** chặn ngay khả năng ghi vào DB thật bằng mã ngoài repo; khôi phục được.
- **Rủi ro:** (a), (b) dừng thu thập RSS tự động (hiện vẫn đang lỗi exit 40 nên thực tế không mất gì); (c) tốn thời gian rà và vẫn còn rủi ro mã cũ.
- **Hệ quả nếu chưa quyết:** Q-DB-01A không được thực hiện; M1 không đạt (RK-01).
- **Hướng dẫn PO (cho (a))**, chạy PowerShell với quyền của người tạo tác vụ:

```powershell
Get-ScheduledTask -TaskName 'GocDanSinh-*' | Select-Object TaskName, State
```
```powershell
Disable-ScheduledTask -TaskName 'GocDanSinh-CongBao-RSS-0800'
```
```powershell
Disable-ScheduledTask -TaskName 'GocDanSinh-PublicOfficialLibrary'
```

- Với (b): sao lưu định nghĩa tác vụ ra ngoài repo (`Export-ScheduledTask`) trước, rồi mới `Unregister-ScheduledTask`.
- Sau khi PO làm, Claude kiểm lại trạng thái bằng lệnh chỉ đọc và ghi vào RUNBOOK trước Q-DB-01A.

##### PO-02. Phương án cụ thể Q-DB-01A

- **Phương án:** Claude trình sau Q-DB-03 (Master Plan F.3–F.5):
  - quiesce;
  - BACKUP `COPY_ONLY, CHECKSUM` + VERIFYONLY;
  - chữ ký trước;
  - chạy `10 → 11 → 12`, dừng khi lỗi;
  - chữ ký sau;
  - hai phương án rollback;
  - xử lý trạng thái từng phần của `sql/11`.
- **Lợi ích:** đã diễn tập trên bản phục hồi của chính DB thật.
- **Rủi ro:** `sql/11` không nguyên tử (K8). Đã giảm nhờ diễn tập lỗi giữa chừng.
- **Hệ quả nếu chưa quyết:** M1 trở đi đứng; mọi mốc lùi tương ứng.
- **Hướng dẫn PO:**
  - đọc phương án;
  - chọn cửa sổ bảo trì;
  - duyệt bằng văn bản;
  - thực hiện hoặc chỉ đạo Claude thực hiện đúng các bước, Claude kiểm chữ ký.

##### PO-09. Quyền chạy `--apply` trên DB thật (Q-DATA-07, Q-DATA-09)

- **Phương án:** chỉ chạy sau khi Claude nghiệm thu bản chạy trên DB thử (2 lần `--apply` không trùng) và sau một BACKUP `COPY_ONLY` mới.
- **Lợi ích:** có draft trên DB thật để duyệt (M2).
- **Rủi ro:** ghi dữ liệu nghiệp vụ thật. Đã giảm nhờ chế độ idempotent, dry-run mặc định và chữ ký trước/sau.
- **Hệ quả nếu chưa quyết:** không có draft, nên REVIEW-4.8 và M2 đứng.
- **Hướng dẫn PO:** chạy đúng lệnh `--apply` mà Claude ghi trong biên bản nghiệm thu Q-DATA-07; gửi lại log cho Claude.

##### PO-04. Tài khoản nghiệp vụ thật (Q-DATA-06A) và phân công thành viên

- **Phương án:**
  - Mỗi vai trò author, reviewer, publisher là **một người khác nhau**, cộng 1 admin.
  - PO điền bảng phân công (Master Plan J.2).
  - Tạo tài khoản sau Q-SEC-03 bằng `sql/04` đã làm sạch hoặc công cụ tài khoản; chạy tại máy; **không commit**.
- **Lợi ích:** đáp ứng kiểm duyệt ba vai trò độc lập (TC01–TC05).
- **Rủi ro:** thiếu người (RK-09); lộ thông tin xác thực nếu commit nhầm.
- **Hệ quả nếu chưa quyết:** REVIEW-4.8, Q-DATA-06B, Q-TEST-02 live, M2 đứng.
- **Hướng dẫn PO:**
  - chọn người, báo Claude **vai trò** (không cần tên trong tài liệu);
  - tự đặt mật khẩu;
  - Claude kiểm bằng truy vấn chỉ đọc rằng tự duyệt và tự công bố bị chặn.

##### PO-07. D10: phạm vi thu thập dữ liệu (cùng GVHD)

- **Phương án:** Claude lập 2–3 phương án có số liệu thời gian duyệt từ Q-DATA-06B. Ví dụ: đủ 100 câu; thu hẹp nhóm ADMIN; giữ nguyên phạm vi nhưng giảm số văn bản mỗi nhóm.
- **Lợi ích:** chốt khối lượng WP-COLLECT và E-M1, vốn là đường găng.
- **Rủi ro:** thu hẹp phạm vi nghiên cứu cần GVHD đồng ý; Claude không tự thu hẹp.
- **Hệ quả nếu chưa quyết:** PO-07 có dự trữ 0 ngày; mỗi ngày trễ là một ngày lùi M7.
- **Hướng dẫn PO:** đặt lịch gặp GVHD ngay khi Claude gửi phương án (khoảng D+25 ở kịch bản cơ sở).

##### PO-08. Chốt lịch và ngày bảo vệ

- **Phương án:** dùng lịch D+n trong Phần 5; sau Q-DATA-06B Claude ước lượng lại và PO gắn T0 với ngày thực.
- **Lợi ích:** biết được kịch bản nào khả thi trước hạn của trường.
- **Rủi ro:** ngày bảo vệ sớm hơn D+78 kể từ T0 sẽ buộc phải cắt phạm vi, và việc cắt cần PO + GVHD quyết.
- **Hệ quả nếu chưa quyết:** không xác định được đường găng theo lịch thực (RK-17).
- **Hướng dẫn PO:** báo Claude ngày bảo vệ dự kiến (nếu khoa đã công bố) và số ngày làm việc mỗi tuần của nhóm.

##### PO-10. Chuyển các câu hỏi nghiên cứu cho nhóm/GVHD (GV-01…GV-03)

- **Phương án:** Claude soạn một trang phương án cho Q-R1, Q-R2, chỉ số chính, loại kappa, cách báo cáo ngưỡng; PO chuyển cho GVHD ngay từ T0.
- **Lợi ích:** GVHD có ≥ 4 tuần trước khi Q-EVAL-05 và E-M2 cần kết quả.
- **Rủi ro:** quyết định trễ sẽ chặn đóng băng (RK-11).
- **Hệ quả nếu chưa quyết:** Q-EVAL-05, E-M2, M5 đứng.
- **Hướng dẫn PO:** gửi trang phương án; ghi lại quyết định của GVHD; Claude ghi vào TECHNICAL_DECISIONS.

##### PO-12. Tag đóng băng, phát hành gói nộp và tiên quyết bổ sung cho Q-REL-02

- **Phương án:**
  - Duyệt tiên quyết bổ sung của Q-REL-02: Q-EVAL-03, WP-SCORE, Q-TEST-05, Q-TEST-06, Q-DOC-01, Q-GOV-02, PO-12 (Phần 9.2).
  - Duyệt việc Q-DEF-01 cần thêm M6.
  - Khi tới M5: chấp nhận tag `freeze-v1` (Antigravity gắn tag theo §0.3).
  - Khi tới M7: chấp nhận phát hành.
- **Lợi ích:** không đánh đồng đóng băng mã với đủ điều kiện nộp.
- **Rủi ro:** không có rủi ro mới; lịch đã tính các tiên quyết này.
- **Hệ quả nếu chưa quyết:** Master Plan D.4 vẫn ghi Q-REL-02 chỉ cần Q-REL-01.
- **Hướng dẫn PO:** duyệt ở lần nghiệm thu Q-PLAN-01 (phần tiên quyết); phần tag và phát hành duyệt khi tới mốc.

##### PO-06. P-02: email liên hệ chính thức

- **Phương án:** để trống (Q-FE-01 gỡ email cá nhân), hoặc PO cung cấp email nhóm chính thức. Claude không tự đặt email.
- **Lợi ích:** loại dữ liệu cá nhân khỏi giao diện.
- **Rủi ro:** người dùng không có kênh liên hệ.
- **Hệ quả nếu chưa quyết:** giao diện không có email liên hệ, không chặn TASK nào.
- **Hướng dẫn PO:** báo email nhóm (nếu muốn) trước Q-GOV-02.

##### PO-11. Lịch sử remote đã có dữ liệu cá nhân (Q-GIT-01 S10)

- **Phương án:** **giữ nguyên lịch sử** (Claude khuyến nghị); repo Private; gói nộp quét theo P-07.
- **Lợi ích:** không mất bằng chứng; không phải force push.
- **Rủi ro:** dữ liệu vẫn nằm trong lịch sử repo Private.
- **Hệ quả nếu chưa quyết:** không đổi gì.
- **Hướng dẫn PO:** xác nhận "giữ nguyên"; nếu muốn viết lại lịch sử, PO tự quyết và tự thực hiện (§0.2).

##### PO-05. X1: nạp `sql/07` vào DB thật (Q-DB-01B)

- **Phương án:** Claude đề xuất sau khi diễn tập `07` dương tính và âm tính ở Q-DB-03.
- **Lợi ích:** có dữ liệu mẫu chuẩn.
- **Rủi ro:** thêm dữ liệu vào DB thật.
- **Hệ quả nếu chưa quyết:** không ảnh hưởng đường găng (tùy chọn).
- **Hướng dẫn PO:** đọc đề xuất sau Q-DB-03; chọn có hoặc không.

##### PO-03. K7: login SQL riêng cho harness

- **Phương án:**
  - Tạo một login riêng có quyền tạo DB thử (`dbcreator`) và chỉ đọc `GocDanSinh`. Không dùng tài khoản sysadmin.
  - Nếu instance chỉ bật Windows auth, việc bật mixed mode là thay đổi cấu hình server.
  - Harness hiện dùng `-E`; muốn dùng login riêng cần một TASK nhỏ sửa harness.
- **Lợi ích:** tách quyền thật sự. Lỗi harness không thể ghi vào DB thật.
- **Rủi ro:** thêm một thông tin xác thực phải quản lý (không được commit).
- **Hệ quả nếu chưa quyết:** tiếp tục dựa vào lớp bảo vệ ở mã (RK-05); không chặn tiến độ.
- **Hướng dẫn PO:** nếu đồng ý, báo Claude. Claude soạn kịch bản T-SQL không chứa mật khẩu; PO tự chạy và tự đặt mật khẩu.

#### 10.3. Quyết định của nhóm/GVHD (PO điều phối qua PO-10)

| # | Quyết định | Chặn | Muộn nhất | Ghi chú |
|---|---|---|---|---|
| GV-01 | Q-R1: thiết kế kho thực nghiệm (X4 ưu tiên kho riêng) | Q-EVAL-05 | D+42 | Master Plan G.3.2 |
| GV-02 | Q-R2: triage ở mọi cấu hình hay chỉ C4 | Q-EVAL-05 | D+42 | G.3.3 |
| GV-03 | Chỉ số chính (G.4.2), weighted/unweighted kappa, báo cáo ngưỡng (3.9) | E-M2 | D+44 | G.4 |
| GV-04 | Xác minh 1.1 (PDF Phụ lục 4 có chữ ký), 2.3 (kiểu trích dẫn), 3.13 (kế hoạch thử nghiệm người dùng) | WP-USER, các dòng NEEDS_VERIFICATION | D+53 | CSV |

#### 10.4. Đã quyết (đối chiếu)

- D1–D9; D11-a (Private).
- X2 (`10 → 11 → 12`); X3 (C0 offline); X4 (ưu tiên kho riêng, chờ GV-01).
- R3 (đã làm, `961daff`, N-13 DONE); P-02 (bỏ email cá nhân, không tự đặt mới); D5 (khảo sát xong).
- PO-00 phần 1 (16/12).
- Duyệt commit và push `aa13393`, `961daff`, `69b9178` (16/12).

---

### Phụ lục A. Ảnh chụp trạng thái 16/12/2026 (lịch sử, không ghi đè)

- **Thời điểm:** 16/12/2026, sau commit `a94a4dd` (Q-TEST-04A). **TASK:** Q-PLAN-01. **Người lập:** Claude Code. Chưa commit.
- Ảnh chụp tại một thời điểm, **không cập nhật tiếp**. Trạng thái hiện hành xem Phần 5.6 và `DIEU_PHOI.md › TASK_QUEUE`.

#### A.1. Git

| Ref | Commit | Trên remote | Ghi chú |
|---|---|---|---|
| `b234d96` | baseline lịch sử | ✔ | Do PO push |
| `aa13393` | Q-DOC-04 v2.1 | ✔ | PO duyệt push 16/12 |
| `961daff` | R3 | ✔ | Kiểm toán Q-GIT-01 |
| `69b9178` | Q-GIT-01 = `main` = `origin/main` | ✔ | Push fast-forward `b234d96..69b9178` |
| `a94a4dd` | Q-TEST-04A, nhánh `dot2a/q-test-04a` | ✘ (chỉ cục bộ) | Con trực tiếp của `69b9178`; đi trước `main` 1; **chưa nghiệm thu** |
| `dot1-ky-thuat` | `6d7b9fc` | ✘ | Đã merge vào `74f6521` |

- Thư mục làm việc đang checkout `dot2a/q-test-04a`, sạch trước Q-PLAN-01.
- 5 tệp Q-PLAN-01 là tệp **chưa theo dõi**.
- Repo Private.

#### A.2. Số liệu

| Đối tượng | DONE | PARTIAL | NEEDS_VERIF. | NOT_STARTED | BLOCKED | Tổng |
|---|---|---|---|---|---|---|
| 109 dòng gốc (CSV 16/12) | 4 | 30 | 7 | 65 | 3 | 109 |
| 16 dòng bổ sung (CSV 16/12) | 0 | 1 | 0 | 15 | 0 | 16 |
| 16 dòng bổ sung nếu PO duyệt C-03 | 1 | 2 | 0 | 13 | 0 | 16 |
| 66 TASK điều phối (ma trận) | 12 | 6 | — | 44 | 4 | 66 |

- **Theo giai đoạn (109 gốc):** GĐ1 2 dòng; GĐ2 3; GĐ3 13; GĐ4 43; GĐ5 23; GĐ6 8; GĐ7 10; GĐ8 7.
  - DONE: 1 ở GĐ4 (4.42), 3 ở GĐ5 (5.1, 5.11, 5.21).
  - BLOCKED: 4.8, 5.22, 6.1.
- **Ưu tiên của 105 dòng gốc chưa xong:** P0 24 · P1 72 · P2 9.
- **TC01–TC36:** 0 ĐẠT · 12 MỘT PHẦN · 24 CHƯA.
- **Mốc:** M0 ✔ · M1–M7 chưa đạt.

#### A.3. Điểm mở được rà soát

| Điểm | Trạng thái thực tế | Đã thực hiện? | Đã nghiệm thu? | Việc tiếp theo |
|---|---|---|---|---|
| Q-GIT-01 | DONE | ✔ `69b9178` | ✔ PO duyệt push | Bổ sung dòng push vào GIT_LOG (C-05) |
| R3 | DONE | ✔ `961daff` | ✔ kiểm toán Q-GIT-01, PO duyệt commit | CSV N-13 cần cập nhật (C-03) |
| Q-TEST-04A | PARTIAL | ✔ `a94a4dd` + log (offline 36/36, safety 25/25, dry-run 0 sqlcmd) | ✘ | Claude nghiệm thu. Báo cáo §9 dạng văn bản: **UNKNOWN**. Kiểm C-09 |
| Q-TEST-04B | NOT_STARTED | ✘ | — | **Điều kiện phát hành hồ sơ lượt chạy:** 04A nghiệm thu ĐẠT + merge; hồ sơ do Claude phát hành (run_id, server, allowlist, scripts, hạn ≤ 24h, dùng 1 lần); khuyến nghị PO-03 |
| Q-DB-03 | NOT_STARTED | ✘ (DB chưa từng sao lưu) | — | Sau 04B ĐẠT |
| X5 | Chờ PO (PO-01) | Mới khảo sát chỉ đọc | — | PO quyết |
| X1 / Q-DB-01B | BLOCKED (PO-05) | ✘ | — | Sau Q-DB-03 |
| Q-DATA-06A | NOT_STARTED, chờ Q-SEC-03 + PO-04 | ✘ | — | PO |
| Q-DATA-06B | NOT_STARTED | ✘ | — | Sau 06A + Q-DATA-07 |
| Q-R1, Q-R2, Q-EVAL-05 | Chờ nhóm/GVHD (GV-01, GV-02) | ✘ | — | Claude soạn phương án |
| D10 | Mở (PO-07) | — | — | Sau Q-DATA-06B |
| D11 | D11-a ✔ (Private); lịch sử chưa làm sạch (PO-11) | — | — | — |
| P-01…P-08 | P-01 → Q-SEC-03; P-02 → Q-FE-01 + PO-06; P-03…P-08 đến Q-REL-02 hoặc 5.15 | ✘ | — | Theo Master Plan I.3 |

#### A.4. TASK đủ điều kiện ngay (không cần quyết định mới)

- Nghiệm thu Q-TEST-04A (Claude).
- Q-SEC-03, Q-FE-01, Q-BE-04, Q-DATA-05 (Antigravity; HANDOFF do Claude phát hành).
- Luồng nhóm E.6: 4.24, 2.1, 4.12/N-10 (soạn), 4.21, 3.8/N-11, 3.12, 4.16, 2.2.

#### A.5. TASK bị chặn

| TASK | Chặn bởi |
|---|---|
| Q-DB-01A | Q-DB-03, PO-01, PO-02 |
| Q-DB-01B | PO-05, Q-DATA-06A |
| REVIEW-4.8 (4.8) | Q-DATA-06A (PO-04), Q-DATA-07, 4.5/4.6 |
| Q-EVAL-03 (6.1) | Q-REL-01 |
| 5.22 (Q-TEST-02 live) | Q-DB-01A, Q-DATA-06A |

---

#### A.6. Đối chiếu sau đồng bộ (16/12/2026, vòng hiệu chỉnh Q-PLAN-01)

Các mục A.1–A.5 ở trên là **ảnh chụp lịch sử** lúc lập kế hoạch lần đầu và được giữ nguyên. Mục này ghi những gì đã thay đổi sau khi PO duyệt PO-00 (phần 1).

| Đối tượng | Mục A.2 (lịch sử) | Sau đồng bộ | Căn cứ |
|---|---|---|---|
| 109 dòng gốc | 4 / 30 / 7 / 65 / 3 | **Không đổi** | — |
| 16 dòng bổ sung | DONE 0 · PARTIAL 1 · NOT_STARTED 15 | **DONE 1 · PARTIAL 2 · NOT_STARTED 13** | PO duyệt N-13 → DONE, N-02 → PARTIAL |
| Nút điều phối | 66 TASK | 66 TASK (trạng thái không đổi: 12 / 6 / 44 / 4) + 9 WP + 7 mốc + 13 PO + 4 GV = **99 nút** | Kiểm độ bao phủ và lịch (Phần 2.2, 2.4) |
| Rủi ro | 18 | **19** (thêm RK-19: năng lực Antigravity); RK-18 giảm | `PROJECT_RISK_REGISTER.csv` |
| Lịch | TBD | Lịch tương đối từ T0: nhanh D+46 · cơ sở D+78 · có phát sinh D+138 (M7) | Phần Phần 5 |
| Tài liệu nguồn | Lệch Git ở C-01…C-08 | Đã sửa: Master Plan, TASK_QUEUE, PROJECT_MASTER_CONTEXT, GIT_LOG_DIEU_PHOI, CSV (5 dòng: N-02, N-08, N-13, N-15, N-16) | Phần 1.5 |
| Q-TEST-04A | PARTIAL, chưa nghiệm thu | **Không đổi**; thêm danh sách bằng chứng thiếu E1–E10 | Phần 8.4 |
| Git | `main` = `69b9178`; `a94a4dd` trên nhánh | **Không đổi** (chưa commit, merge, push); phương án tách ở 8.3 | `git status` |
| Bộ tài liệu Q-PLAN-01 | 5 tệp (3 .md + 2 .csv) | **Gộp theo yêu cầu PO:** 1 tài liệu (snapshot = Phụ lục A, quyết định PO = Phần 10) + 2 CSV | Yêu cầu PO 16/12 |

---

## Phần 2. PROJECT_IMPLEMENTATION_MASTER_PLAN — Kế hoạch triển khai tổng thể GocDanSinh

> Trước đây là tệp `PROJECT_IMPLEMENTATION_MASTER_PLAN.md`.


- **Người lập:** Claude Code (Technical Lead / Solution Architect / Independent Reviewer).
- **Phiên bản:** **v2.1**, 16/12/2026. v1 và v2 cùng ngày đã được PO review; thay đổi ở §0.4 (v2) và §0.5 (v2.1).
- **Trạng thái:** PO **đồng ý định hướng tổng thể** và chuyển sang quản trị theo mục tiêu, phạm vi, mốc nghiệm thu (`DIEU_PHOI.md › TECHNICAL_DECISIONS` §0).
  - Master Plan v2.1 là kế hoạch điều phối hiện hành. Claude cập nhật nó sau mỗi TASK được nghiệm thu.
  - Đợt 2A **bắt đầu triển khai** từ Q-TEST-04A. Trạng thái từng TASK theo dõi ở `DIEU_PHOI.md › TASK_QUEUE`.
  - **Đồng bộ Q-PLAN-01 (16/12):** cập nhật các điểm lỗi thời C-01…C-08 theo `KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN` §1.5 (PO cho phép). Không đổi quyết định kỹ thuật. Lịch, độ bao phủ và cổng phát hành chi tiết ở tài liệu đó.

**Tài liệu đi kèm:**
- `DIEU_PHOI.md › TECHNICAL_DECISIONS`: cơ chế phân quyền (§0), D1–D11, X1–X5.
- `KE_HOACH_CAP_NHAT_2026-12-16.csv`: CSV cập nhật theo D9.
- `docs/CHECKLIST_TC01_TC36.md`.
- `DOT2A.md › PLAN_DOT2A`.
- `DOT2A.md › HANDOFF_Q-TEST-04`.

### 0. Căn cứ và phương pháp

#### 0.1. Trạng thái Git và repository (kiểm 16/12/2026, chỉ đọc)

| Kiểm tra | Kết quả |
|---|---|
| `main` (máy) và `origin/main` | Cùng `b234d96` (baseline) sau `git fetch` |
| Merge Đợt 1/1b | `74f6521`; `b234d96` thêm `LICH_SU_DA_NGHIEM_THU.md › GIAI_TRINH_F1` |
| Nhánh `dot1-ky-thuat` | Giữ nguyên tại `6d7b9fc`; chỉ có trên máy |
| Repository | `nhomcuu-maker/public-affairs-corner`: **PRIVATE**, `viewerPermission=ADMIN` (`gh repo view`, 16/12). D11-a ✔ |
| Kiểm thử hồi quy trên cây `b234d96` | Offline 35/35 suite · Law RAG 32 · Evaluation 8 · `tsc --noEmit` exit 0. Đây là **nghiệm thu kỹ thuật offline**, không phải nghiệm thu chức năng end-to-end (§0.3) |
| DB thật `GocDanSinh` | **Chưa migration**: 54 bảng / 118 FK; 0 nội dung published |

#### 0.2. Nguồn đã đọc

- **Tài liệu điều phối:** `DIEU_PHOI.md › PROJECT_MASTER_CONTEXT`, `DIEU_PHOI.md › TASK_QUEUE`, `DIEU_PHOI.md › TECHNICAL_DECISIONS`, `LICH_SU_DA_NGHIEM_THU.md › IMPLEMENTATION_PLAN_PROPOSAL`, `LICH_SU_DA_NGHIEM_THU.md › PROJECT_AUDIT_REPORT` (F1–F17), `LICH_SU_DA_NGHIEM_THU.md › AUDIT_EVIDENCE` (E01–E31).
- **Kế hoạch gốc:** `CSV_TASK_AUDIT.csv` (109 dòng sao nguyên văn bằng script); CSV gốc (cột "Hạn"; cột "Phụ trách" trống ở 109/109 dòng).
- **Handoff và review:**
  - `LICH_SU_DA_NGHIEM_THU.md › HANDOFF_DOT1`, `LICH_SU_DA_NGHIEM_THU.md › PLAN_DOT1B`, `LICH_SU_DA_NGHIEM_THU.md › HANDOFF_DOT1B`, `LICH_SU_DA_NGHIEM_THU.md › HANDOFF_Q-FIX-01B`.
  - `LICH_SU_DA_NGHIEM_THU.md › REVIEW_DOT1`, `LICH_SU_DA_NGHIEM_THU.md › REVIEW_DOT1B` (M1–M5), `LICH_SU_DA_NGHIEM_THU.md › REVIEW_Q-FIX-01B` (R1–R7), `LICH_SU_DA_NGHIEM_THU.md › GIAI_TRINH_F1`.
- **Tài liệu đồ án:** bảng TC01–TC36 trong `định hướng phát triển đồ án.docx`; `data/eval100/README.md` và bài báo `Full-text_EN-69` (định nghĩa C0–C4).
- **Mã, chỉ đọc:**
  - `tools/sql-test/q-db-02-harness.cjs` (581 dòng, 15 kịch bản).
  - `sql/07`, `sql/10`, `sql/11`, `sql/12`, `sql/04`.
  - `tools/eval/metrics.py`, `tools/law_rag/pipeline.py`, `tools/run-offline-tests.cjs`.

#### 0.3. Quy tắc phân loại

Không đánh dấu hoàn thành chỉ vì đã có mã.

| Trạng thái | Định nghĩa |
|---|---|
| **DONE** | Tiêu chí nghiệm thu **gốc** của CSV (kèm phần bổ sung kiểm toán, nếu có) đã được chứng minh bằng log, commit hoặc tệp mở được. Nếu tiêu chí đòi chạy với mô hình thật, DB thật hay dữ liệu thật thì kiểm thử offline **không đủ** |
| **PARTIAL** | Có phần sản phẩm thật nhưng chưa đạt đủ tiêu chí |
| **NEEDS_VERIFICATION** | Mã có, hoặc CSV ghi "Xong", nhưng tiêu chí gốc chưa được chạy hoặc kiểm trong điều kiện tiêu chí yêu cầu |
| **NOT_STARTED** | Không tìm thấy sản phẩm |
| **BLOCKED** | Không làm tiếp được vì một điều kiện **chưa thỏa** bên ngoài TASK |

**Hai cấp nghiệm thu dùng trong toàn bộ tài liệu:**
- **Nghiệm thu kỹ thuật (offline):** unit test, mock, test tĩnh, tsc.
- **Nghiệm thu chức năng (end-to-end):** chạy với backend thật, DB thật hoặc thử nghiệm, dữ liệu đã duyệt, và mô hình thật nếu TC yêu cầu.

**Cách tính thống kê:**
- Lấy trạng thái kiểm toán 15/12 (`CSV_TASK_AUDIT.csv`). Chỉ đổi trạng thái khi có bằng chứng mới hoặc khi rà soát lại theo quy tắc trên.
- Ma trận B và CSV cập nhật được sinh bởi **cùng một script**, nên số liệu hai nơi khớp nhau.
- Tỷ lệ "số việc DONE / 109" **không** đo mức hoàn thiện phần mềm: các việc có khối lượng rất khác nhau và nhiều việc là việc viết báo cáo. Tài liệu này không dùng tỷ lệ đó để kết luận.

#### 0.4. Thay đổi so với v1 (theo review của PO, 16/12)

| # | Thay đổi | Căn cứ |
|---|---|---|
| 1 | Ghi D1–D11 với phân loại phê duyệt (KT/CT/MÃ/SQL-TEST/DB-THẬT/ĐTH). D3 chỉ là chủ trương. D10 chưa chốt. D11-a ✔ | Mục 2 review |
| 2 | **5.2 hạ từ DONE xuống NEEDS_VERIFICATION**: tiêu chí gốc yêu cầu chạy 20 câu nhóm E trên mã hiện tại. **5.1 giữ DONE**: tiêu chí gốc kiểm "nội dung gửi mô hình", kiểm được bằng mock, có trong `test-assistant-ai-mock.cjs` | Yêu cầu 36 |
| 3 | **Sửa C0–C4 theo bài báo và `data/eval100/README.md`:** C0 = LLM không truy xuất; C1 = semantic RAG; C2 = hybrid/rerank; C3 = C2 + lọc metadata/hiệu lực; C4 = C3 + kiểm tra căn cứ và từ chối có điều kiện. v1 đã định nghĩa sai (C0 = lexical SQL) | Yêu cầu 25 |
| 4 | **Đính chính v1:** `sql/11` **đã** được chạy trong Q-DB-02 (T-N2: `01 → 11`; T-N3: `01 → 03 → 10 → 11 → 12`) trên DB tạo mới. Chỉ `sql/07` là chưa từng được chạy. Chưa script nào được chạy trên bản sao dữ liệu thật | Đọc harness |
| 5 | **Phát hiện mới:** `sql/07` nạp 22 dòng dữ liệu nháp và THROW 58902 khi chưa có admin hoạt động; DB thật có 0 admin. **Vòng phụ thuộc trong v1:** Q-DB-01 (gồm `07`) → Q-DATA-06 (tạo admin) → `07`. Đã tách Q-DB-01A (schema `10 → 11 → 12`) và Q-DB-01B (`07`, sau khi có admin) | Yêu cầu 1 |
| 6 | Q-DATA-06 **không** phụ thuộc migration: các bảng xác thực (`sql/03`) đã có trên DB thật. Phụ thuộc đúng là Q-SEC-03 cùng một lần duyệt DB-THẬT | Yêu cầu 1 |
| 7 | Tách Q-TEST-04 thành 04A (mã + offline) và 04B (live, duyệt riêng) | Yêu cầu 7 |
| 8 | Thứ tự sửa `pipeline.py`: Q-DATA-05 → Q-DATA-02 → Q-RAG-04. Q-BE-04 → Q-BE-05 | Yêu cầu 2, 3 |
| 9 | Thống nhất M2 và điều kiện chuyển 2B → 3: **tối thiểu 3 văn bản** published qua đủ 3 vai trò độc lập | Yêu cầu 4 |
| 10 | Bổ sung phương pháp toàn vẹn dữ liệu (F.5), kiểm soát RESTORE (F.4), đồng bộ SQL–chỉ mục (F.8), phương pháp chỉ số (G.4), mốc thực nghiệm (G.5), manifest tái lập (G.6), bảo vệ dữ liệu cá nhân (I.3) | Yêu cầu 13–32, 44 |
| 11 | Thêm N-10 (tập dev 20 câu tách biệt): **chưa tồn tại** tập dev riêng; 100 câu hiện có là tập đánh giá cuối | Yêu cầu 23 |
| 12 | Tỷ lệ citation micro trong `metrics.py` gộp các trích dẫn trong cùng câu trả lời, nên không độc lập; Wilson trên đó là không phù hợp → đổi chỉ số chính sang mức câu trả lời | Yêu cầu 28 |

#### 0.5. Thay đổi v2.1 (phản hồi PO về Q-DOC-04, 16/12)

| # | Thay đổi | Mục |
|---|---|---|
| 1 | Cơ chế quản trị mới; bỏ phê duyệt từng thao tác; ủy quyền SQL-TEST theo gói | TECHNICAL_DECISIONS §0 |
| 2 | **Q-DB-04 thuộc M1**; **Q-BE-02 thuộc M2**; PLAN_DOT2A §5 đồng bộ | E.1, E.5 |
| 3 | Tách Q-DATA-06 → **06A** (tạo tài khoản, PO) và **06B** (đo thời gian duyệt sau khi có draft; đầu vào D10) | D.2, E.2 |
| 4 | Q-REL-01 không phụ thuộc Q-TEST-05/06, Q-DOC-06. Q-TEST-05/06 chạy **trên** bản đóng băng. Thay đổi sau đóng băng = phiên bản mới + chạy lại toàn bộ | E.2, G.5 |
| 5 | Phân biệt đường phụ thuộc bắt buộc với đường găng dự kiến (định tính, chưa có thời lượng) | E.3 |
| 6 | **Q-EVAL-04 đổi sang tập dev rủi ro cao**; 20 câu E tập cuối chỉ chạy chính thức sau đóng băng; N-14 sửa theo; thêm 6 loại hoạt động kiểm thử | G.5.1 |
| 7 | Tách kho vận hành và kho thực nghiệm; C1/C2 không qua lớp lọc của ứng dụng công khai; API công khai không bật được cấu hình thực nghiệm; C4 grounding check; phân biệt source validity, citation correctness, groundedness | G.3 |
| 8 | Đối chiếu đầy đủ 18 nhóm chỉ số (TC, bài báo, README, MP); ánh xạ `doc_id`/`version_id`/`chunk_id`/`citationId`; quy tắc mẫu số | G.4 |
| 9 | **5.20 hạ DONE → PARTIAL** (C19 và kiểm tay 10 câu chưa phủ đủ chỉ số) | B.1 |
| 10 | Gia cố DB: kiểm soát ghi, chữ ký xác định, kiểu dữ liệu đặc biệt, dung lượng theo FILELISTONLY, cấm `WITH REPLACE`, trạng thái migration từng phần (`sql/11` có 16 lô `GO`) | F.3–F.5 |
| 11 | **Phát hiện X5:** 2 Windows Scheduled Task từ một bản sao repo khác (ổ D:) chạy `-Apply` hằng ngày; sẽ ghi vào DB thật khi đủ bảng. **PO quyết** trước Q-DB-01A | TECHNICAL_DECISIONS X5, I.2 K6 |
| 12 | Kết quả truy vấn chỉ đọc 16/12: DB chưa từng được sao lưu; recovery FULL; 4 DB của dự án khác trên cùng server | F.4 |
| 13 | Thêm N-15 (kho thực nghiệm, Q-EVAL-05), N-16 (X5) | B.4 |

---

### A. Tổng quan dự án

#### A.1. Mục tiêu

Hoàn thiện nguyên mẫu "Góc Dân Sinh": trợ lý thông tin dân sinh dùng KM-RAG cho 3 lĩnh vực LEGAL, ADMIN (thí điểm TP.HCM) và SCAM. Yêu cầu:
- Kho tri thức được kiểm duyệt ba vai trò.
- Câu trả lời có căn cứ và dẫn nguồn hợp lệ.
- Xử lý thiếu căn cứ.
- Đánh giá định lượng (TC15–TC22) theo phương pháp tái lập được.
- Hoàn thành báo cáo và bảo vệ đồ án.

#### A.2. Phạm vi

- **Trong phạm vi:**
  - Kế thừa và hoàn thiện nguyên mẫu (A1).
  - Bộ 100 câu đánh giá: nhóm A–E, mỗi nhóm 20 câu.
  - Các cấu hình C0–C4 được thực hiện thật. Theo `data/eval100/README.md`: "không tự coi đã triển khai cả 5 cấu hình".
- **Ngoài phạm vi:** hệ thống mới; lĩnh vực mới; triển khai sản xuất; tự động công bố hoặc tự động ngừng khai thác (A2).
- **Phạm vi dữ liệu (số chủ đề):** **chưa quyết, D10.** Kế hoạch giữ nguyên 10 chủ đề theo CSV cho tới khi PO quyết.

#### A.3. Kiến trúc hiện tại (đã kiểm)

```
Trình duyệt ─► public/*.html + js ─► NestJS 11 (src/)
   auth · admin (3 vai trò, chưa có withdraw) · search (từ khóa SQL) · assistant (triage → phạm vi → search SQL → LLM tùy chọn; 6 trạng thái)
   feedback (HMAC; nhận 8 trạng thái) · content · procedures · health
        ▼
SQL Server "GocDanSinh": 54 bảng / 118 FK (= sql/01 + sql/03); thiếu 6 bảng (07/10/11); 0 published; 0 admin, 0 publisher

Tách rời, chưa nối backend:
tools/law_rag: pipeline (collect → process → index) · bm25 · hybrid (RRF k=60) · search · eval_hit5
               389 đoạn / 8 tài liệu có nội dung; 0 đoạn verified
tools/eval/metrics.py · data/eval100 (100 câu; gold 0/100)
```

#### A.4. Kiến trúc mục tiêu (theo D1-a, D2-a, D4-a, D5, D6 đã chốt)

```
Trình duyệt ─► NestJS
  assistant ─► RetrievalClient ─HTTP 127.0.0.1─► dịch vụ Python (BM25 · dense · RRF; theo cấu hình)
      │            └─ mỗi kết quả mang version_id → NestJS KIỂM LẠI trong SQL (published, hiệu lực, chưa withdraw)
      │               trước khi dùng (lớp phòng vệ chống chỉ mục cũ, F.8)
      ├─ vận hành: dịch vụ lỗi → fallback lexical, đánh dấu retrievalMode=lexical_fallback
      └─ thực nghiệm: RAG_STRICT=1 → KHÔNG fallback; lỗi ghi "lỗi hệ thống", không tính vào cấu hình (G.3)
  admin: soạn → duyệt → công bố → ngừng khai thác → kích hoạt dựng lại chỉ mục
  trạng thái: 6 mã + INSUFFICIENT_EVIDENCE; trích dẫn chỉ hợp lệ khi thỏa 6 điều kiện (Q-BE-05)
SQL Server = nguồn chuẩn duy nhất (D2-a) ─► export_published ─► chunks (Điều/Khoản, is_form) ─► BM25 + Chroma + manifest
LLM: Ollama cục bộ (mô hình chọn trên tập dev) · Demo: máy cục bộ + video dự phòng
```

#### A.5. Tiêu chí hoàn thành toàn dự án

1. **TC01–TC36:** mỗi TC có trạng thái kèm minh chứng mở được trong `docs/CHECKLIST_TC01_TC36.md`. TC không đạt được nêu trung thực trong phần hạn chế. **Không đánh dấu ĐẠT khi thiếu minh chứng.**
2. **Đóng băng:** mã, dữ liệu, gold, rubric và cấu hình được đóng băng (Q-REL-01, manifest G.6) **trước** khi chạy thực nghiệm chính thức.
3. **Số liệu:** mọi số trong báo cáo lấy từ tệp kết quả chạy thật, theo đúng phương pháp ở G.4.
4. **Tái lập:** một người không viết mã cài được trên máy sạch (TC32, TC36).
5. **Hồ sơ nộp:** qua GVHD, kiểm trùng lặp và đạt thể thức. Gói nộp không chứa dữ liệu cá nhân không cần thiết (I.3).

---

### B. Ma trận tiến độ toàn dự án

#### B.1. Tổng hợp 109 công việc gốc

| Trạng thái | 15/12 (kiểm toán) | 16/12 v1 | **16/12 v2** | Thay đổi v2 |
|---|---|---|---|---|
| DONE | 2 | 6 | **5 → 4 (v2.1)** | 5.2 bị hạ (v2); 5.20 bị hạ (v2.1) |
| PARTIAL | 30 | 29 | **29 → 30 (v2.1)** | +5.20 |
| NEEDS_VERIFICATION | 5 | 6 | **7** | +5.2 |
| NOT_STARTED | 69 | 65 | **65** | |
| BLOCKED | 3 | 3 | **3** | 4.8, 5.22, 6.1 |
| **Tổng** | 109 | 109 | **109** | |

**Căn cứ các thay đổi so với 15/12:**

| ID | Từ → sang | Bằng chứng mới hoặc lý do rà soát |
|---|---|---|
| 4.42 | NOT_STARTED → DONE | 32 unittest offline. Tiêu chí gốc yêu cầu đúng điều này |
| 5.20 | PARTIAL → DONE | `metrics.py` với 8 test, gồm `wilson(85,100)` |
| 5.21 | NOT_STARTED → DONE | Liên kết README đã được kiểm (REVIEW_DOT1) |
| 5.11 | PARTIAL → DONE | E16 + Q-SEC-02 + quét diff 16/12: 0 khóa/mật khẩu |
| 4.41 | NOT_STARTED → NEEDS_VERIFICATION | Mới chạy `pip --dry-run`, chưa thử bản clone mới |
| 4.39 | NOT_STARTED → PARTIAL | Đã lọc verified ở script; chỉ mục vẫn chứa đoạn chưa duyệt |
| 5.2 | DONE → NEEDS_VERIFICATION | Rà soát lại: tiêu chí gốc yêu cầu chạy 20 câu E |
| 5.20 | DONE → **PARTIAL** (v2.1) | Tiêu chí gốc: script tính đủ chỉ số và "dữ liệu mẫu 10 câu: số của script bằng tính tay". Thực tế: kiểm tay 10 mục chỉ cho kappa; `compute_all` kiểm trên 3 dòng; Citation Accuracy micro kèm Wilson không phù hợp (C19). Hoàn tất ở Q-EVAL-02 |

**4 việc DONE (v2.1):** 5.1, 4.42, 5.21, 5.11. Cả 4 đều là nghiệm thu kỹ thuật offline. **Chưa có việc nào ở nhánh dữ liệu, tích hợp, thực nghiệm hay báo cáo đạt DONE.**

**Theo giai đoạn (v2):**

| GĐ | Số việc | DONE | PARTIAL | NEEDS_VER. | NOT_STARTED | BLOCKED | Hạn CSV gốc |
|---|---|---|---|---|---|---|---|
| 1 | 2 | 0 | 0 | 1 | 1 | 0 | 16/12 |
| 2 | 3 | 0 | 1 | 1 | 1 | 0 | 16–18/12 |
| 3 | 13 | 0 | 5 | 1 | 7 | 0 | 16–20/12 |
| 4 | 43 | 1 | 14 | 1 | 26 | 1 | 17–27/12 |
| 5 | 23 | 3 | 10 | 3 | 6 | 1 | 29/12–03/01 |
| 6 | 8 | 0 | 0 | 0 | 7 | 1 | 04–06/01 |
| 7 | 10 | 0 | 0 | 0 | 10 | 0 | 08–09/01 |
| 8 | 7 | 0 | 0 | 0 | 7 | 0 | 10–11/01; 8.7 chưa có hạn |

**Ưu tiên (105 việc chưa DONE, v2.1):** P0 = 24 · P1 = 72 · P2 = 9.

**Việc bổ sung (N-01…N-16):** 16 việc (N-15, N-16 thêm ở v2.1). Quản lý riêng trong CSV cập nhật (cột "Nguồn dòng" = BỔ SUNG), **không** cộng vào 109.

#### B.2. Việc chưa được kiểm chứng thực tế

| ID | Lý do | Cách kiểm chứng |
|---|---|---|
| 1.1 | Chưa có bản quét Phụ lục 4 có chữ ký | PO bổ sung; lưu ngoài repo hoặc trong repo Private (I.3) |
| 2.3 | Chưa có câu trả lời của GVHD về cách sắp ABC | Biên bản trả lời |
| 3.13 | Kịch bản SUS nằm ngoài repo | Nhóm xác nhận |
| 4.41 | Mới `pip --dry-run` | Q-TEST-05 |
| 5.2 | Phần kỹ thuật: Q-EVAL-04 trên dev rủi ro cao. Tiêu chí gốc (20 câu E): chỉ trong lượt chính thức E-M6 (v2.1) | Q-EVAL-04, Q-EVAL-03 |
| 5.7 | Tìm không dấu chỉ test offline; 0 published | Q-TEST-02 sau Q-DB-01A và khi có dữ liệu |
| 5.9 | Cookie chỉ test tĩnh | Q-TEST-02 + Q-TEST-03 |
| 5.8 (PARTIAL) | `sql/12` chỉ chạy trên DB thử nghiệm | Q-DB-01A → `test:feedback-http` |
| 5.1 (DONE) | DONE theo tiêu chí gốc. Chưa có kiểm thử end-to-end với mô hình thật (không bắt buộc theo tiêu chí) | Kiểm bổ sung ở Q-LLM-01 |

#### B.3. Ma trận chi tiết

**Ký hiệu:**
- "⟵ 16/12": trạng thái đã đổi so với kiểm toán 15/12.
- Phần **in đậm** trong cột Bằng chứng: ghi chú rà soát.
- Cột "Phụ trách" của CSV gốc trống, nên dùng **vai trò**: PO / Claude / Antigravity / Nhóm. Phân người cụ thể ở mục J.
- Hạn gốc và hạn đề xuất có trong CSV cập nhật.

| ID | Nội dung (nguyên văn CSV) | TC | Trạng thái 16/12 | Ưu tiên | Bằng chứng | Còn thiếu | Tiên quyết | Chịu trách nhiệm | TASK | Tiêu chí nghiệm thu |
|---|---|---|---|---|---|---|---|---|---|---|
| 1.1 | Xác nhận phạm vi, mục tiêu theo bản định hướng và đối chiếu Phụ lục 4 đã đăng ký | TC35 | **NEEDS_VERIFICATION** | P1 | bao-cao/ chỉ có "Phụ lục 4_đky đatn.docx" (bản Word), không có bản quét có chữ ký. | Bản PDF quét có chữ ký GVHD. | — | PO | — | Mở PDF, đối chiếu tên đề tài, GVHD và chữ ký khớp Phụ lục 4. |
| 1.2 | Lập checklist nghiệm thu TC01–TC36 để cả nhóm dùng chung (mỗi TC một dòng: minh chứng, người kiểm) | TC01–TC36 | **NOT_STARTED** | P1 | Không có checklist TC trong repo/bao-cao. | Toàn bộ. | — | Claude soạn khung, Nhóm điền | Q-DOC-01 | Đủ 36 dòng; mỗi dòng đã đạt có minh chứng mở được. |
| 2.1 | Chốt danh mục nguồn cho LEGAL, ADMIN, SCAM: tên, URL, ngày truy cập, cơ quan ban hành | TC01, TC02 | **PARTIAL** | P1 | data/ho_so_nguon_doi_chieu.json, source_review_candidates.json, public/official-reference-catalog.json (50 mục RSS); data/law_rag/seeds.csv chỉ có dòng tiêu đề (E07). | Bảng thống nhất 3 lĩnh vực có URL, ngày truy cập, cơ quan. | 4.24 | Nhóm | Q-DATA-01 | 100% dòng có URL mở được và ngày truy cập; không dòng nào ngoài tên miền chính thống (lọc cột tên miền). |
| 2.2 | Đọc các mục † trong danh mục tham khảo và đối chiếu bản gốc; bổ sung mục thiếu | TC35 | **NOT_STARTED** | P1 | Danh mục ở "Tài liệu tham khảo – … .docx"; chưa kiểm từng mục †. | Toàn bộ. | — | Nhóm | — | Mỗi mục có URL hoặc DOI mở được; thông tin khớp trang gốc. |
| 2.3 | Đọc Quyết định 03/QĐ-XHNV-TTPC-SHTT, hỏi GVHD kiểu trích dẫn và cách sắp ABC | TC35 | **NEEDS_VERIFICATION** | P1 | Ghi chú APA 7 nằm trong docx tham khảo (không mở chi tiết); câu hỏi sắp ABC tác giả Việt còn mở. | Câu trả lời của GVHD. | — | Nhóm | — | Còn câu hỏi mở về sắp ABC tác giả Việt: hỏi GVHD và ghi lại câu trả lời. |
| 3.1 | Rà soát đặc tả với luật hiện hành: thay NĐ 13/2023 bằng Luật 91/2025/QH15 và NĐ 356/2025; xem Luật AI | TC29 | **NOT_STARTED** | P1 | Đặc tả "Dac_Ta_Chi_Tiet_Do_An_GocDanSinh.docx" KHÔNG chứa "13/2023", "91/2025", "356/2025"; chỉ docx tham khảo chứa (E22). | Đánh giá lại tiền đề: đặc tả hiện không trích NĐ 13/2023, cần BỔ SUNG căn cứ bảo vệ dữ liệu cá nhân thay vì "thay thế". | — | Nhóm | — | Tìm lại 'NĐ 13/2023' không còn kết quả; số hiệu văn bản mới khớp văn bản gốc. ➕ Đặc tả có mục căn cứ BVDLCN với số hiệu khớp văn bản gốc. |
| 3.2 | Đọc arXiv 2609.18769 và 2605.23497, viết ghi chú: bài của nhóm khác gì | TC35 | **NOT_STARTED** | P1 | Không có ghi chú. | Toàn bộ. | — | Nhóm | — | GVHD xác nhận khoảng trống nghiên cứu hợp lý; mỗi nhận định có mục hoặc trang trong bài gốc. |
| 3.3 | Vẽ sơ đồ kiến trúc bốn lớp và luồng RAG năm bước | TC30 | **NOT_STARTED** | P1 | docs/ không có sơ đồ. | Toàn bộ. | D1, D2 (đã chốt) | Nhóm (Claude soạn khung) | Q-DOC-05 | Mỗi khối trong hình trỏ tới một tệp hoặc module có thật. |
| 3.4 | Chốt mô hình dữ liệu: ERD theo 6 nhóm bảng (52 bảng, 116 khóa ngoại), đối chiếu với script SQL thật | TC30 | **PARTIAL** | P1 | sql/01: 52 CREATE TABLE, 117 dòng REFERENCES; tên bảng duy nhất trên toàn sql/ = 60 (không phải 61: file 11 lặp lại bảng của 03/07/10); DB thật: 54 bảng, 118 FK (E04, E06). Đặc tả ghi 52/116. **Giải thích số: `sql/01` = 52 bảng/116 FK; DB thật 54/118 = 01 + 03 (2 bảng, 2 FK); thêm 07/10/11 → 60 tên bảng duy nhất.** | ERD; con số chuẩn. | Q-DB-01A | Antigravity + Nhóm | Q-DB-04 | Số bảng trong ERD bằng số đếm từ SQL; số khóa ngoại khớp truy vấn sys.foreign_keys. ➕ Số bảng/FK trong đặc tả = truy vấn sys.tables/sys.foreign_keys. |
| 3.5 | Chốt bốn trạng thái trả lời (có căn cứ, hỏi lại, từ chối có căn cứ, hướng dẫn an toàn) và điều kiện chuyển trạng thái | TC11, TC30 | **PARTIAL** | P1 | 6 trạng thái trong assistant.service.ts; feedback còn trạng thái INSUFFICIENT_EVIDENCE mà service không bao giờ sinh (E13). **Cập nhật 16/12: feedback nhận 8 trạng thái (Q-BE-03); trợ lý vẫn sinh 6 trạng thái, chưa tách INSUFFICIENT_EVIDENCE (chờ D4).** | Bảng ánh xạ + điều kiện chuyển. | D4 (đã chốt) | Antigravity + Nhóm | Q-BE-04 | Mỗi trạng thái có ít nhất một ca test trong các test-assistant*.cjs. |
| 3.6 | Chốt tham số truy xuất: độ dài đoạn, số đoạn lấy (k), trọng số BM25 và vector, ngưỡng thiếu căn cứ | TC15, TC30 | **NOT_STARTED** | P1 | Backend: lexical, limit 5 (assistant.service.ts:284). Python hybrid_search.py có RRF k=60, candidate-k 20 nhưng chưa có nghiên cứu tham số. | Toàn bộ. | Q-RAG-01; N10 (tập dev) | Antigravity | Q-RAG-06 | Bảng ghi Hit@5 từng tổ hợp; chọn tổ hợp cao nhất, bằng nhau thì chọn đơn giản hơn. |
| 3.7 | Định nghĩa 5 cấu hình thực nghiệm C0–C4 (khác nhau ở đâu) và nhãn đo cho từng chỉ số | TC15–TC19 | **PARTIAL** | P0 | data/eval100/README.md mô tả C0–C4; run_eval.cjs; 3 lần chạy 27/10 (E10). | Bảng cấu hình ↔ thành phần, nhãn chạy. | Đối chiếu bài báo/README eval100 (G.3); X3, X4 | Nhóm + Claude | Q-EVAL-02 | run_eval ghi đúng nhãn cấu hình mỗi lần chạy; hai người đọc bảng hiểu giống nhau. |
| 3.8 | Viết rubric chấm: đúng/một phần/sai, có căn cứ, dẫn nguồn đúng, xử lý đúng câu thiếu căn cứ | TC33 | **PARTIAL** | P0 | grading_template.csv 100 dòng, cột accuracy_0_2… trống. | Rubric diễn giải + ví dụ. | — | Nhóm | — | Hai người chấm thử 10 câu; chỗ lệch quá 1 mức thì sửa rubric (kappa thử ≥ 0,6 là ngưỡng đề xuất). |
| 3.9 | Quyết định cách báo cáo ngưỡng: kèm khoảng Wilson 95%, tăng số câu, hay nêu là mục tiêu; hỏi GVHD | TC15–TC19 | **NOT_STARTED** | P1 | — | Quyết định GVHD. | — | Nhóm (hỏi GVHD) | — | Quyết định được dùng nhất quán ở Chương 3 và 4. |
| 3.10 | Viết tài liệu phân tích yêu cầu: yêu cầu chức năng, phi chức năng, phạm vi, mục tiêu | TC29 | **PARTIAL** | P1 | "định hướng phát triển đồ án.docx" đã có yêu cầu chức năng/phi chức năng, phạm vi, mục tiêu, TC01–TC36. | Tài liệu riêng có mã yêu cầu ↔ TC. | — | Nhóm | Q-DOC-01 | Mỗi TC01–TC36 xuất hiện ở ít nhất một yêu cầu; GVHD duyệt. |
| 3.11 | Viết tài liệu thiết kế: kiến trúc, mô hình dữ liệu, quy trình RAG | TC30 | **NOT_STARTED** | P1 | — | Toàn bộ. | 3.3; Q-DB-04 | Nhóm (Claude soạn khung) | Q-DOC-05 | Mỗi thành phần nêu có tệp thật trong repo (tìm tên tệp). |
| 3.12 | Viết nháp Chương 1: cơ sở lý luận và tình hình nghiên cứu (dùng bảng Chương 1 ở tab tham khảo) | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 2.2 | Nhóm | — | Mỗi trích dẫn có trong danh mục; tự rà tỷ lệ trùng (7.9). |
| 3.13 | Lập kế hoạch thử nghiệm người dùng: chọn 5–8 người nhiều nhóm tuổi, lấy phiếu đồng ý | TC23 | **NEEDS_VERIFICATION** | P1 | Kịch bản/phiếu SUS nằm ở tab Google Sheet, không có trong repo. | Danh sách người tham gia. | — | Nhóm | — | Đủ ≥ 5 người, có phiếu đồng ý; bảng kết quả không chứa tên thật. |
| 4.1 | Thu thập văn bản LEGAL từ nguồn chính thống (Công báo, vbpl.vn): tải bản gốc, ghi URL | TC01, TC02 | **PARTIAL** | P1 | 9 PDF trong data/law_rag/raw; seeds.csv rỗng; 0/9 có source_url (E07). | seeds.csv, URL nguồn. | 4.24; Q-DATA-05 | Nhóm + Antigravity | Q-DATA-01 | Chạy collect: số dòng OK bằng số dòng seeds hợp lệ; dòng FAILED được xử lý hoặc loại. |
| 4.2 | Thu thập thủ tục ADMIN khu vực TP.HCM từ Cổng Dịch vụ công quốc gia và CSDL thủ tục hành chính | TC01, TC02 | **PARTIAL** | P1 | public/verified-procedures.json; sql/Cap_Nhat_Du_Lieu_Thu_Tuc_That_Nghiep_2026.sql; DB chỉ có 1 knowledge_item ADMIN ở trạng thái draft (E04). | Bảng thủ tục TP.HCM; nạp DB. | Q-DB-01A; Q-DATA-07 | Nhóm | Q-DATA-07 | Mỗi thủ tục khớp nguyên văn trang gốc ở 5 trường; mẫu 5 thủ tục được người thứ hai kiểm, không sai trường nào. |
| 4.3 | Thu thập nội dung SCAM từ nguồn chính thống (Bộ Công an, Công điện 29/CĐ-TTg, cẩm nang), ghi quy tắc không gán nhãn cá nhân | TC01, TC02 | **PARTIAL** | P1 | public/scam-official-references.json (items); không thấy số điện thoại; có 4 chuỗi số 10 chữ số (nhiều khả năng là ID trong URL bài báo – cần kiểm). | Bảng SCAM đầy đủ. | — | Nhóm | — | test:offline (test-scam-*) PASS; tìm số điện thoại và số tài khoản trong JSON: 0 kết quả. |
| 4.4 | Trích xuất PDF thành văn bản, chia đoạn, tạo chunks.jsonl (tools/law_rag) | TC08 | **PARTIAL** | P1 | chunks.jsonl 389 đoạn nhưng chỉ từ 8/9 tài liệu: Luật Việc làm 74/2025/QH15 có intake_status=requires_ocr và 0 đoạn (E07). Ghi chú CSV "389 đoạn từ 9 tài liệu" không chính xác. | OCR/bản văn bản cho Luật Việc làm; kiểm mẫu. | Q-DATA-08 | Antigravity + Nhóm | Q-DATA-08 | Số đoạn khớp lệnh đếm dòng; mẫu 30 đoạn đúng nội dung và không cắt giữa câu (xem 4.33). |
| 4.5 | Gán siêu dữ liệu bắt buộc cho từng tài liệu: nguồn, phiên bản, hiệu lực, phạm vi, lĩnh vực, địa phương | TC03 | **NOT_STARTED** | P0 | 9/9 tài liệu trống doc_number, effective_from, url, source_url (E07). | Toàn bộ. | 4.24; Q-DATA-02 | Nhóm + Antigravity | Q-DATA-02 | Script báo 0 tài liệu thiếu trường; mẫu 5 tài liệu so với trang gốc khớp. |
| 4.6 | Đối chiếu hiệu lực và phạm vi áp dụng của từng văn bản với nguồn chính thống | TC05 | **NOT_STARTED** | P0 | 389/389 đoạn verified=false. | Toàn bộ. | 4.5 | Nhóm | — | 100% văn bản dùng hỏi đáp có phiếu; mẫu 3 phiếu kiểm lại bởi người khác khớp. |
| 4.7 | Tính SHA-256 cho tệp nguồn, nạp file_asset và source_snapshot | TC02 | **PARTIAL** | P0 | DB: source_snapshot = 8; 9 PDF law_rag chưa nạp. | Nạp law_rag vào file_asset/source_snapshot. | Q-DB-01A; Q-DATA-02; Q-DATA-07 | Antigravity | Q-DATA-07 | Tính lại băm từ tệp khớp 100% với SQL; chạy --apply lần hai không tạo bản ghi trùng. |
| 4.8 | Chạy kiểm duyệt ba vai trò cho 100% tài liệu dùng hỏi đáp (tác giả, người duyệt, người công bố là ba người khác nhau) | TC04 | **BLOCKED** | P0 | Mã workflow.service.ts cấm tự duyệt/tự công bố; DB: moderation_event = 0, KHÔNG có tài khoản publisher/admin (publisher 0, admin 0) (E04). | Tài khoản publisher; tài liệu đủ metadata (4.5/4.6). | Q-DATA-06A; Q-DATA-07; 4.5; 4.6 | Nhóm (3 người khác nhau) | — | Văn bản đã công bố có author, reviewer, publisher là ba người khác nhau; thử tự duyệt bị chặn. |
| 4.9 | Lập chỉ mục ChromaDB bằng mô hình nhúng đa ngôn ngữ đang dùng; chỉ đổi mô hình nếu Hit@5 sơ bộ không đạt | TC08 | **PARTIAL** | P0 | Chroma cục bộ có 389 embeddings (E08) nhưng thư mục bị .gitignore; không nối backend; chứa cả đoạn chưa duyệt. | Tái lập được; chỉ đoạn đã duyệt. | 4.8; Q-RAG-04; Q-RAG-05 | Antigravity | Q-RAG-05 | count() của collection bằng số dòng chunk đã duyệt; 10 câu thử trả đoạn đúng chủ đề (đo chính thức ở 4.13). |
| 4.10 | Cài truy xuất lai: BM25 và vector, hợp nhất kết quả | TC08, TC15 | **PARTIAL** | P1 | bm25_search.py, hybrid_search.py, eval_hit5.py tồn tại; rank-bm25 0.2.2 và underthesea 9.5.0 có trong .venv nhưng không có trong requirements-rag.txt (E09); 0 test cho các script này. **Cập nhật 16/12: requirements đủ gói (Q-RAG-02), 32 unittest (Q-RAG-03/Q-FIX-01b), lọc verified mặc định. Chưa thử tiêu chí BM25/vector trên dữ liệu đã duyệt.** | Requirements, test, lọc verified. | Q-RAG-05 | Antigravity | Q-RAG-01 | Câu chứa từ khóa hiếm (số hiệu văn bản) trả đúng đoạn nhờ BM25; câu diễn đạt khác trả đúng nhờ vector. |
| 4.11 | Lọc theo lĩnh vực, địa phương và hiệu lực khi truy xuất | TC05, TC08 | **PARTIAL** | P1 | Đường SQL ĐÃ lọc hiệu lực (effective_from/effective_to/withdrawn_at trong PUBLIC_VISIBILITY, E17) và lọc domain. Chưa lọc tỉnh/thành; đường Python/Chroma chưa lọc hiệu lực. Ghi chú CSV "chưa thấy lọc theo hiệu lực" chỉ đúng với Python. | Lọc địa phương; lọc hiệu lực ở nhánh vector. | Q-RAG-05 | Antigravity | Q-RAG-05 | 3 ca (domain, địa phương, hiệu lực) PASS; truy vấn liên quan văn bản retired trả 0 đoạn của văn bản đó. |
| 4.12 | Thẩm định và điền đáp án tham chiếu cho 100 câu đã soạn: gold_answer, gold_source_ids, nhãn câu thiếu căn cứ (data/eval100) | TC33 | **NOT_STARTED** | P0 | gold_answer, gold_source_ids trống 100/100 (E10). | Toàn bộ. | 4.8 (nguồn đã duyệt để làm gold); Q-EVAL-02 | Nhóm | Q-EVAL-02 (script kiểm) | 0 ô gold rỗng ở nhóm A–C; mọi gold_source_id tồn tại trong chunks.jsonl (script kiểm). |
| 4.13 | Đo Hit@5 sơ bộ trên 20 câu, chỉnh tham số (chỉ dùng câu tách khỏi tập đánh giá cuối) | TC15 | **NOT_STARTED** | P0 | Có eval_hit5.py (Hit@5, MRR) nhưng chưa có gold. | Chạy chính thức. | Q-RAG-01; N10; 4.12 (gold tập dev) | Antigravity + Nhóm | Q-RAG-06 | Hit@5 = số câu có gold trong top 5 / 20, ghi kèm khoảng Wilson. |
| 4.14 | Đo thời gian tìm kiếm: trung vị, phân vị 95, ghi cấu hình máy | TC21 | **NOT_STARTED** | P1 | Trung vị 12 ms ở lần chạy 27/10 (E10) không đại diện. | Toàn bộ. | Q-RAG-01 | Antigravity | Q-TEST-06 | Trung vị tìm kiếm ≤ 3 giây (TC21); chạy 3 lần và ghi cả ba kết quả. |
| 4.15 | Kiểm thử quản trị: thêm, sửa, ngừng khai thác một tài liệu | TC06 | **PARTIAL** | P1 | Có tạo/sửa/gửi/duyệt/công bố; KHÔNG có API/giao diện ngừng khai thác (withdraw/retire) dù DB có usp_withdraw_knowledge_version (E12). | Chức năng ngừng khai thác (TC06). | Q-BE-02; Q-DB-01A; ≥1 bản published | Antigravity | Q-BE-02 | Sau 'retired', văn bản không còn ở tìm kiếm và trợ lý; nhật ký ghi đủ. ➕ Sau withdraw, /api/search và /api/assistant/ask không còn trả văn bản. |
| 4.16 | Viết nháp Chương 2 (phân tích yêu cầu, thiết kế) dựa trên tài liệu giai đoạn 3 | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 3.10; 3.11 | Nhóm | — | GVHD đọc: mọi hình, bảng được nhắc đến có thật. |
| 5.1 | Hỏi đáp RAG: kiểm tra độ dài đầu vào, che email và chuỗi số bí mật trước khi gửi mô hình | TC09, TC24 | **DONE** | — | redactSecrets() che email, SĐT VN, chuỗi 12–19 số (gồm CCCD 12 số), OTP; test:offline 34/34 PASS chạy lại 15/12 (E01). **Rà soát 16/12: giữ DONE vì tiêu chí gốc kiểm 'nội dung gửi mô hình', kiểm được bằng mock: `test-assistant-ai-mock.cjs` khẳng định body gửi mô hình không chứa email; `redactSecrets` có test cho số thẻ/CCCD/OTP. Tiêu chí KHÔNG yêu cầu mô hình thật. Kiểm thêm end-to-end ở Q-LLM-01.** | Kiểm end-to-end với mô hình thật (5.19). | — | Antigravity | Q-LLM-01 (kiểm thêm end-to-end) | test:offline PASS; nhập email, số thẻ, OTP thử: không còn trong nội dung gửi mô hình. |
| 5.2 | Phân loại khẩn cấp (OTP, ví bị trừ tiền, giả danh cơ quan) trả SAFETY_GUIDANCE ngay | TC11 | **NEEDS_VERIFICATION** ⟵ 16/12 | P1 | assistant.triage.ts; test-otp-context, test-financial-emergency PASS trong test:offline (E01). Lần chạy 20 câu E duy nhất (27/10, mã cũ): 4/20 ra SAFETY_GUIDANCE (E10). | Tiêu chí gốc yêu cầu chạy 20 câu nhóm E và ghi kết quả trên mã hiện tại — chưa làm. Hạ từ DONE (rà soát 16/12, yêu cầu 36 của PO). | — | Antigravity | Q-EVAL-04 (chạy 20 câu E) | Chạy 20 câu nhóm E: ghi số câu ra SAFETY_GUIDANCE; lần 27/10 cả 100 câu mới có 5 câu loại này, nên cần xem các câu E còn lại ra trạng thái nào. |
| 5.3 | Sinh câu trả lời kèm citationIds; từ chối nếu mã trích dẫn không tồn tại | TC10, TC20 | **PARTIAL** | P1 | parseModelAnswer loại citationId không tồn tại (assistant.logic.ts:172–191). 0 câu AI_GENERATED trong mọi lần chạy (E10). Rủi ro: câu trả lời có thể chỉ trích nguồn tham khảo chưa duyệt khi trộn với nguồn đã duyệt (E19). | Chạy thật; kiểm nguồn được trích phải là nguồn đã duyệt. | Q-BE-05; Q-LLM-01 | Antigravity | Q-BE-05 | Chạy 20 câu: mọi câu AI_GENERATED có ít nhất một citationId hợp lệ (TC20 = 100%). |
| 5.4 | Hoàn thiện trạng thái hỏi lại và từ chối do thiếu căn cứ | TC11, TC19 | **PARTIAL** | P1 | NEEDS_CLARIFICATION, OUT_OF_SCOPE có; thiếu căn cứ bị gộp vào RETRIEVAL_ONLY. | Trạng thái riêng. | Q-BE-04 | Antigravity | Q-BE-04 | Thử sơ bộ 20 câu nhóm D: ghi số câu từ chối đúng; chỉ số chính thức (≥ 90%, TC19) đo ở 6.3. |
| 5.5 | Giao diện hiện trích dẫn, trạng thái hiệu lực, nhãn tài liệu chưa kiểm duyệt | TC10, TC28 | **PARTIAL** | P1 | tro-ly-ai.html → gds-chat.js; chưa có ảnh chụp; chunk chưa mang điều/khoản (4.34). | Nhãn hiệu lực, điều khoản, nhãn chưa kiểm duyệt. | Q-RAG-04; Q-BE-04 | Antigravity | Q-FE-02 | 5 câu thử: mỗi câu trả lời hiện ít nhất một nguồn bấm mở được; văn bản chưa duyệt có nhãn. |
| 5.6 | Giao diện nêu phạm vi thông tin và giới hạn hỗ trợ của hệ thống | TC28 | **PARTIAL** | P1 | Có disclaimer trong phản hồi API và trang điều khoản/chính sách. | Khung phạm vi trên giao diện trợ lý. | — | Antigravity | Q-FE-02 | Người thử (5.15): ít nhất 4/5 người nói lại đúng hệ thống không làm gì. |
| 5.7 | Hoàn thiện trang 3 lĩnh vực và trang tìm kiếm, tìm không dấu và liên kết chéo | TC08, TC23 | **NEEDS_VERIFICATION** | P1 | fold() bỏ dấu (search.logic.ts); test-search, verify-frontend PASS (tĩnh/offline). DB thật: 0 nội dung published và thiếu bảng knowledge_item_link (E04, E05) → chưa thể chứng minh trên dữ liệu thật. | Kiểm với DB đã có dữ liệu. | Q-DB-01A; dữ liệu published | Antigravity | Q-TEST-02 | Tìm 'cu tru', 'ho tich' ra đúng trang. |
| 5.8 | Phản hồi câu trả lời: biên nhận HMAC-SHA256, chống gửi trùng, không lưu câu hỏi thô và IP | TC24 | **PARTIAL** | P1 | HMAC + chống trùng có trong feedback.service.ts; NHƯNG DB thiếu bảng assistant_feedback (POST sẽ lỗi 500) (E05); 3 trạng thái bị ép thành INSUFFICIENT_EVIDENCE (E13); public/phan-hoi.html gọi /api/feedback và /api/feedback/track không tồn tại (E11). **Cập nhật 16/12: Q-BE-03 sửa ánh xạ (8 trạng thái, giá trị lạ → `UNKNOWN`); Q-DB-02 `sql/12` đạt 15/15 kịch bản trên DB thử. DB thật vẫn thiếu `assistant_feedback` (chờ Q-DB-01A); `phan-hoi.html` chờ D7.** | Bảng DB; sửa ánh xạ trạng thái; xử lý trang phan-hoi. | Q-DB-01A; Q-FE-01 | PO + Antigravity | Q-DB-01A, Q-FE-01 | Gửi trùng bị chặn; không có câu hỏi thô và IP trong bảng phản hồi. |
| 5.9 | Đăng ký, đăng nhập: băm scrypt, cookie HttpOnly và SameSite=Strict | TC12, TC24 | **NEEDS_VERIFICATION** | P1 | Mã: scrypt N=16384, cookie httpOnly + sameSite=strict + secure khi production (auth.controller.ts, auth.service.ts). Chỉ có test tĩnh; test:auth-http chưa chạy. | Bằng chứng chạy thật. | Q-DB-01A | Antigravity | Q-TEST-02 | Cookie có HttpOnly và SameSite=Strict (xem ở trình duyệt); mật khẩu lưu dạng băm scrypt. |
| 5.10 | Kiểm thử truy cập trái quyền vào trang quản trị cho từng vai trò, cấm tự duyệt và tự công bố | TC12, TC25 | **PARTIAL** | P1 | AdminGuard cho mọi vai trò staff vào tất cả GET /api/admin/* (E30); phân quyền chi tiết ở service. Không có tài khoản publisher/admin để thử. | Bảng vai trò × chức năng; chạy HTTP. | Q-DATA-06A | Antigravity | Q-TEST-02 | Mọi ca trái quyền trả 401 hoặc 403; author không tự duyệt, reviewer không tự công bố. |
| 5.11 | Rà soát mật khẩu, API key, cấu hình bí mật không nằm trong mã nguồn hay giao diện | TC24 | **DONE** ⟵ 16/12 | — | E16 (lịch sử Git 15/12: 0 khóa/mật khẩu) + Q-SEC-02 `14278b6` (từ chối DEV_PREVIEW_KEY mẫu, có test offline) + quét diff `dbe7f94..b234d96` ngày 16/12: 0 khóa/mật khẩu. | Quét lại trước đóng băng (5.17). Lưu ý: repo công khai có email cá nhân và đường dẫn máy — không phải bí mật, xử lý ở Q-GOV-02. | — | Claude | Q-REL-01 (quét lại) | Tìm khóa hoặc mật khẩu: 0 kết quả trong mã và lịch sử commit. |
| 5.12 | Cài từ đầu trên máy sạch và chạy đủ Frontend, Backend, SQL Server, mô-đun RAG | TC07, TC13 | **PARTIAL** | P1 | Có setup.cjs, Dockerfile (node 20), render.yaml, pages.yml; README/docs hướng dẫn .venv-law trong khi repo dùng .venv (E21). | Biên bản cài máy sạch. | Q-DOC-06 | Nhóm + Antigravity | Q-TEST-05 | Người không viết mã cài được theo tài liệu; mọi lệnh trong README chạy. |
| 5.13 | Chạy bộ kiểm thử tự động theo ma trận (test:offline, các test:*-http) và sửa lỗi | TC14, TC26 | **PARTIAL** | P1 | test:offline 34/34 PASS, tsc --noEmit OK, python unittest 4/4 OK (E01–E03); các test:*-http chưa chạy. **Cập nhật 16/12: offline 35/35, tsc exit 0, Law RAG 32, Evaluation 8 (log `q-fix-01b_*`). Test HTTP chưa chạy.** | HTTP tests. | Q-DB-01A | Antigravity | Q-TEST-02 | Mọi test PASS; không còn lỗi làm hỏng chức năng bắt buộc. |
| 5.14 | Viết tài liệu cài đặt, cấu hình, vận hành và mô tả thành phần | TC27, TC36 | **PARTIAL** | P1 | docs/ có 15 tệp; README có 2 liên kết hỏng (E21). **Cập nhật 16/12: Q-DOC-02 thêm thứ tự chạy SQL; Q-FIX-01b mô tả mã thoát RAG. Còn thiếu mục vận hành.** | Mục vận hành, sửa liên kết. | Q-RAG-01 | Antigravity | Q-DOC-06 | Người mới làm theo hướng dẫn nạp một văn bản từ đầu đến khi truy hồi được. |
| 5.15 | Chạy thử nghiệm người dùng 5–8 người theo kịch bản, thu SUS | TC23 | **NOT_STARTED** | P1 | — | Toàn bộ. | 3.13; M4 | Nhóm | — | Điểm SUS từng người và trung bình; tỉ lệ hoàn thành 5 nhiệm vụ; báo cáo ghi rõ n nhỏ. |
| 5.16 | Viết nháp Chương 3 (dữ liệu, triển khai) | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 4.40 | Nhóm | — | Số liệu trong chương khớp truy vấn SQL hoặc JSON. |
| 5.17 | Đóng băng phiên bản mã nguồn và kho tri thức trước thực nghiệm (gắn nhãn, ghi SHA-256) | TC31, TC36 | **NOT_STARTED** | P0 | — | Toàn bộ. | Q-LLM-01; Q-RAG-06; gold xác minh (N10/4.12) | PO + Antigravity | Q-REL-01 | Tính lại băm khớp bảng trong báo cáo. |
| 6.1 | Chạy 100 câu với 5 cấu hình C0–C4 (run_eval), lưu kết quả thô | TC15–TC19 | **BLOCKED** | P0 | run_eval.cjs có; nhưng chưa có gold (4.12), chưa có câu AI_GENERATED (5.19), chưa đóng băng (5.17). | Điều kiện tiên quyết. | 5.17 (Q-REL-01); 4.12; 3.8; Q-EVAL-02 | Antigravity | Q-EVAL-03 | Mỗi cấu hình đủ 100 dòng, HTTP 200 từ 99 dòng trở lên; lỗi chạy lại. |
| 6.2 | Chấm điểm câu trả lời theo rubric bởi hai người độc lập, tính Cohen kappa | TC16 | **NOT_STARTED** | P0 | grading_template.csv trống. | Toàn bộ. | 6.1; 3.8; N11 | Nhóm (2 người độc lập) | — | Báo cáo kappa; nếu dưới 0,6 xem lại rubric (ngưỡng đề xuất). |
| 6.3 | Tính Hit@5, Accuracy, Groundedness, Citation Accuracy, Abstention kèm khoảng Wilson 95% | TC15–TC19 | **NOT_STARTED** | P0 | Chưa có script tổng hợp (xem 5.20). | Toàn bộ. | 6.2 | Antigravity | Q-EVAL-03 | Chạy lại script cho cùng số liệu; tổng hợp khớp bảng tính tay 5 câu. |
| 6.4 | Đo thời gian trung vị: tìm kiếm (≤3 giây) và hỏi đáp RAG (≤20 giây) | TC21, TC22 | **NOT_STARTED** | P1 | — | Toàn bộ. | 6.1 | Antigravity | Q-TEST-06 | Trung vị tìm kiếm ≤ 3 giây (TC21); hỏi đáp RAG ≤ 20 giây (TC22). |
| 6.5 | Kiểm thử chức năng 100% ca bắt buộc theo ma trận kiểm thử | TC14 | **NOT_STARTED** | P1 | — | Toàn bộ. | 5.22 | Antigravity | Q-TEST-02 | 100% ca bắt buộc PASS (TC14). |
| 6.6 | Phân tích lỗi: phân loại các câu sai theo nguyên nhân (truy xuất, sinh, dữ liệu, rubric) | TC34 | **NOT_STARTED** | P1 | — | Toàn bộ. | 6.2 | Nhóm | — | Tổng số câu sai bằng tổng các nguyên nhân. |
| 6.7 | Viết báo cáo kiểm thử: kịch bản, kết quả thực tế, lỗi phát hiện, hạn chế | TC34 | **NOT_STARTED** | P1 | — | Toàn bộ. | 6.1–6.6 | Nhóm + Claude | — | Mọi số có nguồn là tệp kết quả. |
| 6.8 | Đối chiếu TC01–TC36: đạt hay chưa, kèm minh chứng | TC01–TC36 | **NOT_STARTED** | P1 | — | Toàn bộ. | 1.2; 6.7 | Nhóm + Claude | Q-DOC-01 | Mỗi dòng đạt có minh chứng mở được. |
| 7.1 | Viết Chương 4: kết quả và phân tích | TC35 | **NOT_STARTED** | P0 | — | Toàn bộ. | 6.3; 6.6 | Nhóm | — | Mọi số trong chương có nguồn là tệp kết quả; Wilson ghi kèm. |
| 7.2 | Viết kết luận, hạn chế, hướng phát triển | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 7.1 | Nhóm | — | Mỗi mục tiêu ở Chương 1 có một câu trả lời ở kết luận. |
| 7.3 | Sửa Chương 1–3 cho khớp với kết quả thực tế | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 7.1 | Nhóm | — | Tìm các con số chính trong chương, so với bảng nguồn: 0 chênh lệch. |
| 7.4 | Viết mở đầu, tóm tắt, mục lục, danh mục bảng và hình | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 7.1–7.3 | Nhóm | — | Cập nhật trường trong Word; số trang khớp. |
| 7.5 | Lập danh mục tài liệu tham khảo theo APA 7 (phụ lục QĐ 03): sắp ABC theo họ tác giả đầu, tác giả Việt ghi đủ họ tên, văn bản pháp luật theo mẫu mục 12 | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 2.2 | Nhóm | — | Mỗi mục đủ thành phần APA; sắp ABC đúng; khớp hai chiều với trích dẫn (8.3). |
| 7.6 | Viết Lời cam đoan, nêu công cụ AI đã dùng và mục đích | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | — | Nhóm | — | GVHD xác nhận danh sách đầy đủ. |
| 7.7 | Gửi bản nháp cho GVHD đọc | TC35 | **NOT_STARTED** | P0 | — | Toàn bộ. | 7.1–7.6 | Nhóm | — | GVHD xác nhận đã nhận; ghi ngày. |
| 8.1 | Sửa theo góp ý của GVHD | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 7.7 | Nhóm | — | Mọi góp ý có trạng thái xử lý. |
| 8.2 | Định dạng theo Phụ lục 8: Times New Roman 13, giãn dòng 1,2–1,3, phần chính 50–70 trang | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 8.1 | Nhóm | — | Đối chiếu từng yêu cầu Phụ lục 8; số trang phần chính nằm trong 50–70. |
| 8.3 | Kiểm tra trích dẫn trong bài khớp hai chiều với danh mục tham khảo | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 7.5 | Nhóm | — | Không thiếu, không thừa mục. |
| 8.4 | Xuất bản Word và PDF, mở lại kiểm tra | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 8.2 | Nhóm | — | Mở được trên máy khác; số trang giống nhau. |
| 8.5 | Đóng gói mã nguồn, tài liệu hướng dẫn, kho tri thức và bộ 100 câu | TC31, TC32, TC33, TC36 | **NOT_STARTED** | P1 | — | Toàn bộ. | 5.17; P-01…P-08 | Nhóm + Antigravity | Q-REL-02 | Người ngoài tái lập theo README được các bước chính. |
| 8.6 | Nộp bản cuối, GVHD ký xác nhận | TC35 | **NOT_STARTED** | P0 | — | Toàn bộ. | 8.1–8.5 | Nhóm | — | Có chữ ký hoặc xác nhận ngày nộp. |
| 4.17 | Nối chỉ mục vector (Chroma, MiniLM) vào backend; hiện search.py chạy riêng, trợ lý chỉ dùng tìm kiếm từ khóa | TC08, TC15 | **NOT_STARTED** | P0 | src/ không gọi Chroma; truy hồi là lexical (E20). | Toàn bộ. | Q-RAG-05 | Antigravity | Q-RAG-01 | Câu mẫu trả cùng top 5 như search.py; khi tắt vector hệ thống vẫn chạy bằng từ khóa. |
| 4.18 | Thêm nhánh BM25 chuẩn và hợp nhất với vector bằng RRF; ghi rõ là cấu hình C2 | TC15 | **PARTIAL** | P1 | hybrid_search.py (BM25 + Chroma, RRF k=60) chỉ ở Python; chưa có trong backend. | Tích hợp backend, cấu hình C2. | Q-RAG-01 | Antigravity | Q-RAG-01 | Trên 20 câu dev, Hit@5 của hybrid so với từng nhánh riêng; ghi kết quả thật dù không cao hơn. |
| 4.19 | Điền doc_number, effective_from, source_url cho 9 tài liệu law_rag rồi đưa vào kiểm duyệt SQL | TC03, TC05 | **NOT_STARTED** | P0 | 9/9 thiếu trường (E07). | Toàn bộ. | 4.24 | Nhóm | Q-DATA-02 | Script kiểm 4.5 báo 0 thiếu cho 9 tài liệu. |
| 4.20 | Lập bảng phủ: mỗi câu trong 100 câu ứng với tài liệu đã duyệt trả lời được; bổ sung tài liệu cho câu còn trống | TC01, TC17 | **NOT_STARTED** | P1 | Lần chạy 27/10: 76/100 RETRIEVAL_ONLY, 0 AI_GENERATED (E10). | Toàn bộ. | 4.12; Q-DATA-03 | Nhóm + Antigravity | Q-DATA-03 | Tỉ lệ câu có ít nhất một đoạn đáp án; mục tiêu 100% với nhóm A–C; ghi số câu bị loại. |
| 4.21 | Nhờ ít nhất 2 người ngoài nhóm thẩm định và bổ sung câu hỏi cho bộ 100 câu | TC33 | **NOT_STARTED** | P0 | reviewer_1, reviewer_2 trống 100/100 (E10). | Toàn bộ. | — | Nhóm | — | Hai cột reviewer đầy đủ; câu bị phản đối đã xử lý. |
| 5.18 | Tách trạng thái 'từ chối do thiếu căn cứ' khỏi RETRIEVAL_ONLY; ánh xạ 6 trạng thái hiện có về 4 trạng thái của bài báo | TC11, TC19 | **NOT_STARTED** | P1 | RETRIEVAL_ONLY dùng cho cả "có tài liệu" và "không đủ căn cứ" (assistant.service.ts:304–330). | Toàn bộ. | D4 | Antigravity | Q-BE-04 | Mỗi câu trong 100 câu ra đúng một nhãn trong 4 nhãn của bài báo hoặc nhãn lỗi hệ thống; test PASS. |
| 5.19 | Bật mô hình (Ollama) và chạy thử 20 câu: có AI_GENERATED không, citationIds có hợp lệ không | TC09, TC10, TC17 | **NOT_STARTED** | P0 | Lần chạy 27/10: 0 AI_GENERATED; lần 15:25 HTTP 0 cho 100/100 (E10). | Toàn bộ. | D5; Q-BE-04; Q-BE-05; Q-RAG-01 | PO + Antigravity | Q-LLM-01 | Có ít nhất một câu AI_GENERATED; citationIds hợp lệ 100% trên các câu đó; ghi tên mô hình. |
| 5.20 | Viết script tính Hit@5, Accuracy, Groundedness, Citation Accuracy, Abstention, khoảng Wilson 95% và Cohen kappa từ kết quả chạy và phiếu chấm | TC15–TC19 | **PARTIAL** ⟵ 16/12 v2.1 | P1 | Q-EVAL-01 `eda6981`: `tools/eval/metrics.py` (Accuracy, Groundedness, Citation Accuracy, Abstention, Wilson, kappa); 8 test PASS gồm `wilson(85,100)` và kappa tính tay (log `q-fix-01b_unittest-eval.log`). | Kiểm tay đủ chỉ số trên mẫu 10 câu; sửa C19 (citation mức câu); bổ sung chỉ số G.4 | Q-BE-04 | Antigravity | Q-EVAL-02 | Dữ liệu mẫu 10 câu: số của script bằng tính tay; Wilson 85/100 = 76,7–90,7%. |
| 5.21 | Sửa README: hai liên kết tới tệp không có trong docs/ (BAO_CAO_CHUAN_HOA_DU_AN.md, CAP_NHAT_GIAI_DOAN_1_TIEP_NHAN_TAI_LIEU.md); thêm tệp hoặc bỏ liên kết | TC27 | **DONE** ⟵ 16/12 | — | Q-DOC-02 `7d3e38a`: hai liên kết hỏng đã xử lý; kiểm liên kết README trong REVIEW_DOT1. | — | — | Antigravity | — | Mở từng liên kết trong README: không còn 404. |
| 5.22 | Chạy các test:*-http với SQL Server thật (auth, knowledge, search, assistant, feedback, source) và lưu kết quả | TC13, TC14, TC25 | **BLOCKED** | P0 | DB thật thiếu 6 bảng (assistant_feedback, knowledge_item_link, knowledge_source_candidate, official_feed_entry, official_feed_snapshot, site_feedback) và không có nội dung published (E04, E05) → test HTTP feedback/source/search sẽ không đại diện. | Áp script 07/10/11 (cần phê duyệt + sao lưu). | Q-DB-01A; Q-DATA-06A | PO + Antigravity | Q-TEST-02 | Tất cả PASS hoặc có ghi chú lỗi và cách xử lý. |
| 5.23 | Chọn cách trình diễn bản chạy thử (máy cục bộ, Render, hay GitHub Pages) và ghi vào tài liệu cài đặt | TC07, TC32 | **NOT_STARTED** | P1 | render.yaml cần SQL Server bên ngoài (SQL auth); Pages chỉ tĩnh; rate limit theo IP socket sẽ dùng chung một IP proxy trên Render (E14, E27). | Toàn bộ. | D6 (đã chốt) | PO (D6) + Nhóm | Q-DOC-06 | Làm theo mục đó chạy được bản demo từ đầu. |
| 7.8 | Kiểm tra trùng lặp bằng Hệ thống của trường qua tài khoản được cấp; gửi bản cho Thư viện kiểm tra và xác nhận trước khi bảo vệ | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 7.7 | Nhóm | — | Tỉ lệ trùng ghi trong báo cáo; xác nhận của Thư viện trước ngày bảo vệ. |
| 7.9 | Rà tỷ lệ trích dẫn và tự đạo văn: nêu bài báo KM-RAG của nhóm trong danh mục; phần dùng lại từ công trình đã công bố không quá 30%; phần trích từ tác phẩm người khác không quá 25% | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 7.7 | Nhóm | — | Tỉ lệ dùng lại từ công trình đã công bố của nhóm không quá 30%; trích từ nguồn khác không quá 25%. |
| 8.7 | Nộp bản khóa luận cuối cùng (giấy và PDF) cho Thư viện sau khi bảo vệ và chỉnh sửa theo hội đồng | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | Ngày bảo vệ (chưa có) | Nhóm | — | Có biên nhận; hỏi khoa ngày bảo vệ để điền hạn. |
| 4.22 | Vẽ sơ đồ luồng nạp dữ liệu từ nguồn đến chỉ mục và lập bảng 'công cụ nào làm bước nào' | TC01, TC27 | **NOT_STARTED** | P2 | Công cụ có thật trong tools/source, tools/bulk, tools/library, tools/law_rag. | Sơ đồ + bảng. | — | Claude / Antigravity | Q-DOC-03 | Mỗi lệnh trong bảng chạy được ở chế độ xem trước (preview hoặc audit) không lỗi; mỗi khối trong hình có công cụ tương ứng. |
| 4.23 | Ánh xạ 10 chủ đề của bộ 100 câu với taxonomy của pipeline (LEGAL, ADMIN) và thêm chủ đề còn thiếu | TC01, TC03 | **NOT_STARTED** | P1 | questions_100: 10 chủ đề × 6 câu + 20 an toàn + 20 ngoài phạm vi (E10). | Bảng ánh xạ, sửa taxonomy. | — | Nhóm + Antigravity | Q-DATA-04 | Script: mọi giá trị knowledge_domain trong 100 câu có đúng một chủ đề tương ứng; seeds.csv thử với chủ đề mới không bị 'SKIP: invalid taxonomy'. |
| 4.24 | Mở từng PDF trong data/law_rag/raw, xác định số hiệu, loại văn bản và chủ đề; loại văn bản ngoài 10 chủ đề khỏi chỉ mục | TC01, TC05 | **NOT_STARTED** | P0 | documents.jsonl có tiêu đề suy từ tên tệp; chưa mở PDF xác minh. | Bảng 9 dòng. | — | Nhóm | — | Số hiệu trong bảng khớp trang đầu PDF; đoạn của văn bản bị loại không có trong Chroma sau khi lập chỉ mục lại. |
| 4.25 | Rà và bổ sung danh sách tên miền được phép; kiểm robots.txt và điều khoản sử dụng của từng nguồn | TC02, TC24 | **PARTIAL** | P2 | pipeline.py: chỉ https, hostname khớp chính xác hoặc subdomain, cấm user:pass (dòng 14, 24) → URL kiểu congbao.chinhphu.vn.evil.example bị từ chối; chưa kiểm robots.txt; 3 danh sách chưa đồng bộ (E26). | robots.txt, đồng bộ danh sách, test. | — | Antigravity | Q-DATA-05 | Test: URL kiểu https://congbao.chinhphu.vn.evil.example, http://, có user:pass đều bị từ chối; tên miền mới được chấp nhận; đường dẫn bị robots chặn bị bỏ qua. |
| 4.26 | Mở rộng bản ghi tài liệu: ngày hết hiệu lực, trạng thái, văn bản thay thế, cơ quan ban hành; kiểm tệp nạp tay có đủ ngày truy cập và SHA-256 | TC03, TC06 | **NOT_STARTED** | P2 | documents.jsonl có captured_at, content_sha256; thiếu status, effective_to, superseded_by, issuer. | Toàn bộ. | Q-DATA-02 | Antigravity | Q-DATA-02 | Chạy collect và import-local với tệp thử: bản ghi có đủ trường; script kiểm 4.5 báo 0 thiếu. |
| 4.27 | Nạp dữ liệu nhóm Cư trú, Căn cước, Hộ tịch (18 câu của bộ 100) | TC01, TC02, TC08 | **NOT_STARTED** | P1 | Không có văn bản Cư trú/Căn cước/Hộ tịch trong data/law_rag. | Toàn bộ. | D10; 4.38 | Nhóm | — | Với 18 câu: mỗi câu có ít nhất một đoạn đúng trong top 5 (kiểm bằng truy hồi thủ công); bảng phủ 4.20 hết ô trống cho ba chủ đề. |
| 4.28 | Nạp dữ liệu nhóm Bảo hiểm y tế và Bảo hiểm xã hội (12 câu) | TC01, TC02, TC08 | **NOT_STARTED** | P1 | Không có Luật BHYT/BHXH trong data/law_rag. | Toàn bộ. | D10; 4.38 | Nhóm | — | Với 12 câu: mỗi câu có đoạn đúng trong top 5; bảng phủ 4.20 hết ô trống. |
| 4.29 | Nạp dữ liệu nhóm Lao động và An sinh xã hội (12 câu) | TC01, TC02, TC08 | **NOT_STARTED** | P1 | Luật Việc làm có nhưng 0 đoạn (cần OCR, E07). | Toàn bộ. | D10; Q-DATA-08 | Nhóm | Q-DATA-08 | Với 12 câu: mỗi câu có đoạn đúng trong top 5; bảng phủ 4.20 hết ô trống. |
| 4.30 | Nạp dữ liệu nhóm Đất đai và Xây dựng (12 câu) | TC01, TC02, TC08 | **NOT_STARTED** | P1 | — | Toàn bộ. | D10; 4.38 | Nhóm | — | Với 12 câu: mỗi câu có đoạn đúng trong top 5; bảng phủ 4.20 hết ô trống. |
| 4.31 | Nạp dữ liệu nhóm Giáo dục (6 câu) | TC01, TC02, TC08 | **NOT_STARTED** | P1 | Văn bản 49/2019/QH14 có trong raw (chưa xác minh chủ đề). | Toàn bộ. | D10; 4.24 | Nhóm | — | Với 6 câu: mỗi câu có đoạn đúng trong top 5; bảng phủ 4.20 hết ô trống. |
| 4.32 | Đối chiếu 20 câu An toàn / phòng chống lừa đảo với nguồn cảnh báo chính thức và bổ sung nguồn còn thiếu | TC01, TC11 | **NOT_STARTED** | P1 | scam-official-references.json có sẵn; chưa có bảng 20 câu × nguồn. | Toàn bộ. | — | Nhóm | — | Mỗi câu nhóm E có ít nhất một nguồn hoặc quy tắc an toàn; test-scam-* PASS. |
| 4.33 | Xử lý PDF quét ảnh và kiểm chất lượng trích xuất văn bản | TC03, TC08 | **NOT_STARTED** | P1 | Luật Việc làm 74/2025/QH15 requires_ocr, 0 đoạn (E07) — ảnh hưởng trực tiếp chủ đề Lao động/thất nghiệp. | Toàn bộ. | — | Nhóm + Antigravity | Q-DATA-08 | Mẫu 30 đoạn: ít nhất 95% khớp bản gốc (ngưỡng đề xuất); tài liệu không đạt không có trong chỉ mục. |
| 4.34 | Chia đoạn theo Điều/Khoản và lưu số điều, khoản trong từng đoạn để trích dẫn chính xác | TC10, TC18 | **NOT_STARTED** | P1 | chunk_text cắt theo độ dài; chunks không có trường dieu/khoan (E07). | Toàn bộ. | Q-DATA-02 (thứ tự sửa pipeline.py) | Antigravity | Q-RAG-04 | Mẫu 20 đoạn: 100% đúng điều khoản so với PDF; Citation Accuracy sơ bộ trên 20 câu dev không thấp hơn trước khi đổi. |
| 4.35 | Nạp metadata RSS Công báo vào bảng chờ duyệt, lọc theo phạm vi và tải bản gốc từ CDN chính phủ | TC02, TC06 | **PARTIAL** | P2 | official-reference-catalog.json 50 mục; nhưng DB thiếu official_feed_entry/official_feed_snapshot (E05) → rss-db-import sẽ lỗi. | Bảng DB. | Q-DB-01A | PO + Antigravity | Q-DB-01A → Q-DATA-09 | Chạy hai lần: lần hai không thêm bản ghi trùng (uid); không bản ghi nào tự chuyển sang published; congbao-run-log.jsonl ghi cả hai lần. |
| 4.36 | Đặt lịch chạy RSS định kỳ và nhật ký chạy | TC06 | **PARTIAL** | P2 | Có install-scheduled-rss-task.ps1, run-scheduled-rss-sync.ps1; chưa cài/chưa có nhật ký. | Cài và chạy 3 chu kỳ. | 4.35 | PO + Antigravity | Q-DATA-09 | Chạy liên tiếp 3 chu kỳ; mỗi chu kỳ ghi một dòng nhật ký; kiểm tay ít nhất một bản ghi mới xuất hiện đúng. |
| 4.37 | Phát hiện văn bản bị sửa đổi, thay thế hoặc bãi bỏ và đưa vào danh sách cần xem lại (TC06) | TC06, TC05 | **NOT_STARTED** | P2 | Không có cơ chế; không có API withdraw (E12). | Toàn bộ. | Q-BE-02; Q-DATA-09 | Antigravity | Q-BE-06 | Dùng văn bản giả (fixture) 'thay thế văn bản X': hệ thống cảnh báo X; sau khi người duyệt đổi trạng thái, X không còn trong kết quả hỏi đáp. |
| 4.38 | Phân vai author, reviewer, publisher theo chủ đề cho 4 người và đo thời gian duyệt thực tế trên 3 văn bản đầu | TC04, TC12 | **NOT_STARTED** | P0 | DB: author 1, reviewer 1, editor 1, publisher 0, admin 0 (E04). | Tài khoản publisher/admin. | Q-DB-01A; Q-SEC-03 | PO + Nhóm | Q-DATA-06A → Q-DATA-06B | 3 văn bản qua đủ 3 vai; moderation_event ghi người và thời điểm; tổng giờ ước tính cho cả bộ nằm trong quỹ giờ của nhóm. |
| 4.39 | Chỉ lập chỉ mục và truy hồi đoạn của văn bản đã duyệt (verified=true) | TC04, TC05 | **PARTIAL** ⟵ 16/12 | P0 | 3 script mặc định chỉ trả `verified=true` (Q-RAG-03, Q-FIX-01); CLI báo INFO/RETRIEVAL_ERROR (Q-FIX-01b). Chroma vẫn chứa 389/389 đoạn `verified=false`; 0 đoạn đã duyệt. | Chỉ mục chỉ chứa đoạn đã duyệt; thử 100 truy vấn. | Q-RAG-05 | Antigravity | Q-RAG-05 | 100 truy vấn thử: không đoạn verified=false nào xuất hiện trong top-k; số đoạn trong Chroma bằng số đoạn đã duyệt. |
| 4.40 | Lập báo cáo dữ liệu: số văn bản, đoạn, nguồn, ngày truy cập, tỷ lệ đã duyệt theo chủ đề | TC01, TC02, TC03, TC31 | **NOT_STARTED** | P1 | — | Toàn bộ. | Q-DATA-03 | Antigravity + Nhóm | Q-DATA-03 | Số trong báo cáo khớp kết quả script chạy lại cùng ngày; đối chiếu TC01–TC06 và TC31 từng dòng. |
| 7.10 | Viết mục 'Hướng phát triển' về dữ liệu ở quy mô thực tế (tự động thu thập, duyệt theo mức rủi ro, phát hiện văn bản sửa đổi, độ trễ cam kết) | TC35 | **NOT_STARTED** | P2 | — | Toàn bộ. | — | Nhóm | — | GVHD đọc: không có khẳng định nào mà hệ thống chưa làm được. |
| 4.41 | Dọn kho mã tìm kiếm: thêm rank-bm25 và underthesea vào requirements, bỏ __pycache__ khỏi Git, ghi cách dựng lại Chroma vào README | TC27, TC36 | **NEEDS_VERIFICATION** ⟵ 16/12 | P2 | Q-RAG-02 `cdaee06`: `.gitignore` bỏ `__pycache__`, requirements có rank-bm25/underthesea, README có mục dựng chỉ mục; `pip install --dry-run` OK (REVIEW_DOT1). | Chưa thử trên bản clone mới + .venv mới (tiêu chí gốc). | Q-TEST-05 | Antigravity | Q-TEST-05 (kiểm clone mới) | Tải repo mới, tạo .venv, cài requirements-rag.txt, chạy pipeline.py index rồi hybrid_search.py: không thiếu gói, không cần cài tay. |
| 4.42 | Viết test đơn vị cho bm25_search, hybrid_search, eval_hit5 (tách từ, RRF, đọc gold_chunk_ids, tính Hit@5 và MRR) | TC14, TC15 | **DONE** ⟵ 16/12 | — | Q-RAG-03 `85b3f24`, Q-FIX-01 `02122af`, Q-FIX-01b `4189ad5`: `tools/law_rag/test_search.py` 32 test PASS không cần mạng (log `q-fix-01b_unittest-law-rag.log`; Claude chạy lại 15/12). | — | — | Antigravity | — | python -m unittest PASS không cần mạng; Hit@5 tính tay trên 3 câu giả bằng kết quả của script. |
| 4.43 | Nhận diện và đánh dấu đoạn mẫu biểu (tờ khai, đơn trống) khi chia đoạn; giảm điểm hoặc loại khỏi kết quả hỏi đáp | TC15, TC17 | **NOT_STARTED** | P2 | chunks không có is_form. | Toàn bộ. | Q-RAG-04 | Antigravity | Q-RAG-04 | Trong 30 đoạn kiểm tay, đoạn mẫu trống được gắn đúng; truy vấn thử không còn mẫu trống ở top 5 mà đoạn nội dung đúng vẫn còn. |

#### B.4. Việc bổ sung ngoài CSV gốc

Có 16 việc bổ sung (14 ở v2, thêm N-15 và N-16 ở v2.1). Chi tiết từng việc (tiên quyết, hạn đề xuất, quyết định liên quan) có trong CSV cập nhật.

| ID | Việc | TASK | Ưu tiên |
|---|---|---|---|
| N-01 | Sao lưu và diễn tập phục hồi trước migration | Q-DB-03 | P0 |
| N-02 | Gia cố SQL harness (F1, R4, M3, M5) | Q-TEST-04A/B | P0 — **PARTIAL** (PO duyệt 16/12): 04A đã thực hiện `a94a4dd` (nhánh cục bộ), chưa nghiệm thu; 04B chưa bắt đầu |
| N-03 | Diễn tập migration trên bản phục hồi dữ liệu thật; kịch bản an toàn cho `sql/07` và `sql/11` | Q-DB-03 | P0 |
| N-04 | Đồng bộ SQL → chunks → chỉ mục khi công bố, withdraw, hết hiệu lực, bị thay thế | Q-RAG-05 | P0 |
| N-05 | Nạp tài liệu law_rag vào quy trình SQL (draft, idempotent) | Q-DATA-07 | P0 |
| N-06 | Làm sạch dữ liệu cá nhân P-01…P-08 (phần quyền truy cập đã xong theo D11-a) | Q-GOV-02, Q-SEC-03 | P1 |
| N-07 | Kịch bản demo, slide, video, diễn tập bảo vệ | Q-DEF-01 | P1 |
| N-08 | Cập nhật tài liệu điều phối | Q-DOC-04 | P1 — **PARTIAL**: v2.1 commit `aa13393` (đã push); đồng bộ C-01…C-08 chờ PO nghiệm thu Q-PLAN-01 |
| N-09 | Sửa test tĩnh và tài liệu số bảng/FK | Q-DB-04 | P1 |
| N-10 | Tập dev 20 câu **tách biệt** khỏi 100 câu đánh giá cuối | Q-EVAL-02 + Nhóm | P0 |
| N-11 | Quy trình chấm độc lập và xử lý bất đồng (định trước khi chấm) | — (Nhóm) | P0 |
| N-12 | Manifest tái lập thực nghiệm | Q-REL-01 | P0 |
| N-13 | Bảo toàn log lần A/B dưới dạng bản đã che (R3), chỉ khi PO duyệt | R3 | P2 — **DONE** (PO duyệt 16/12): `961daff`, kiểm toán Q-GIT-01 |
| N-14 | *(sửa v2.1)* Kiểm thử triage trên **tập dev rủi ro cao** (không dùng 20 câu E tập cuối) | Q-EVAL-04 | P1 |
| N-15 | *(v2.1)* Kho thực nghiệm đóng băng tách biệt + runner ngoại tuyến C0–C4 | Q-EVAL-05 | P0 |
| N-16 | *(v2.1)* Kiểm soát 2 Windows Scheduled Task ghi DB từ bản sao repo khác (X5) | PO quyết; Claude rà mã | P0 |

#### B.5. Mâu thuẫn

| # | Mâu thuẫn | Trạng thái 16/12 v2 | Hướng xử lý |
|---|---|---|---|
| C1 | Số schema: đặc tả 52/116; CSV 61; script 60; DB 54/118 | **Còn tồn tại.** Đã giải thích được nguyên nhân (54 = `01` + `03`) | Chốt bằng số đo sau Q-DB-01A (Q-DB-04) |
| C2 | CSV ghi "Xong" cho các việc chưa chứng minh (1.1, 2.3, 5.7, 5.8, 5.9) | **Đã xử lý trong CSV cập nhật** (cột trạng thái cập nhật); CSV gốc giữ nguyên | — |
| C3 | CSV 4.4 ghi "9 tài liệu"; thực tế 8 | Đã ghi trong CSV cập nhật | Q-DATA-08 |
| C4 | CSV 4.12 ghi "Đang làm"; gold 0/100 | Đã ghi trong CSV cập nhật | — |
| C5 | Trợ lý sinh 6 trạng thái; feedback/SQL nhận 8; bài báo dùng 4 | Còn tồn tại; hướng đã chốt (D4-a) | Q-BE-04 |
| C6–C8 | `PROJECT_MASTER_CONTEXT`, `TASK_QUEUE`, D3 lỗi thời | **Đã cập nhật** (v2.1 `aa13393`; đồng bộ lại theo Q-PLAN-01) | Q-DOC-04 |
| C9 | "D1–D8" và D1–D9 | **Đã xử lý:** D1–D11 | — |
| C10 | Hạn CSV giai đoạn 1–3 (16–20/12) đã đến; 0/18 việc giai đoạn 1–3 DONE | Còn tồn tại | Hạn đề xuất trong CSV cập nhật; PO duyệt |
| C11 | `sql/04` gán cứng email cá nhân | Còn tồn tại | Q-SEC-03 (Đợt 2A) |
| C12 | `BANG_CHUNG_F1.md` §3 ghi "bị ghi đè" | Đã đính chính trong REVIEW_Q-FIX-01B; bằng chứng lịch sử giữ nguyên | — |
| C13 | CSV 4.11 ghi "chưa lọc hiệu lực" | Đã ghi trong CSV cập nhật | — |
| C14 | CSV 3.1 ghi "thay thế NĐ 13/2023", nhưng đặc tả không chứa văn bản đó | Còn tồn tại | Nhóm đổi thành "bổ sung căn cứ" |
| **C15** *(mới)* | README §2.1 đặt `sql/07` trước `10/11`; `07` cần admin thật; DB thật có 0 admin | Còn tồn tại | Q-DB-01A (`10 → 11 → 12`) → Q-DATA-06 → Q-DB-01B (`07`). README cập nhật ở Q-DB-04 |
| **C16** *(mới)* | Định nghĩa C0–C4 trong Master Plan v1 khác bài báo và README eval100 | **Đã sửa** (G.3) | — |
| **C17** *(mới)* | v1 ghi "`sql/11` chưa từng chạy thử", nhưng T-N2/T-N3 đã chạy | **Đã đính chính** (§0.4) | — |
| **C18** *(mới)* | CSV 4.13 yêu cầu "câu tách khỏi tập đánh giá cuối", nhưng chưa có tập dev riêng | Còn tồn tại | N-10 |
| **C19** *(mới)* | `metrics.py` tính Citation Accuracy dạng micro trên từng trích dẫn kèm Wilson; các trích dẫn trong cùng câu trả lời không độc lập | Còn tồn tại | Q-EVAL-02 (G.4) |

---

### C. Ma trận quyết định

Bản chính thức nằm ở `DIEU_PHOI.md › TECHNICAL_DECISIONS` §2. Tóm tắt:

| ID | Quyết định | Loại | Trạng thái | Quyền chưa được cấp |
|---|---|---|---|---|
| D1 | (a) Dịch vụ Python `127.0.0.1` | KT | ✅ | Viết mã (cần HANDOFF + MÃ) |
| D2 | (a) SQL là nguồn chuẩn; chỉ mục từ bản published hợp lệ | KT | ✅ | `--apply` lên DB thật |
| D3 | Giữ chủ trương; tách chuẩn bị → diễn tập trên DB thử nghiệm → thực thi trên DB thật | CT | ✅ | Thực thi trên DB thật cần PO chấp thuận phương án Q-DB-01A |
| D4 | (a) Tách `INSUFFICIENT_EVIDENCE` | KT | ✅ | Viết mã |
| D5 | Ưu tiên Ollama; Claude khảo sát, cài thành phần cục bộ, đo trên dev, đề xuất | KT | ✅ hướng / ⏳ tên mô hình | Dùng tập cuối để chọn mô hình |
| D6 | Máy cục bộ + video + demo dự phòng | KT | ✅ | — |
| D7 | (b) Gỡ trang góp ý khỏi điều hướng; giữ phản hồi trợ lý | KT | ✅ | Viết mã |
| D8 | Đồng ý proxy, rate limit, header | KT | ✅ | Viết mã |
| D9 | Claude tạo CSV riêng | KT | ✅ / ✔ đã tạo, chờ review | Sửa CSV gốc |
| D10 | Phạm vi dữ liệu | — | ⏳ **chưa chốt** | Tự thu hẹp phạm vi |
| D11 | (a) Private | KT + ĐTH | ✔ | Chuyển Public, viết lại lịch sử, force push |

**Điểm cần làm rõ khi thực thi (`DIEU_PHOI.md › TECHNICAL_DECISIONS` §3):**
- X1: `sql/07` là dữ liệu, cần admin.
- X2: thứ tự trong README.
- X3: C0 so với A5.
- X4: kho thực nghiệm cho C3.

---

### D. Phân rã TASK còn lại

**Quy ước:**
- Mỗi TASK giao Antigravity chỉ sửa tệp trong HANDOFF do Claude giao (v2.1).
- Không cài gói; không đổi schema DB thật; không sửa `bao-cao/`.
- Duy trì baseline: offline ≥ 35/35, tsc 0, Law RAG ≥ 32, Evaluation ≥ 8. Sau khi Q-TEST-04A được nghiệm thu và merge (thêm bộ harness-safety), baseline offline nâng lên ≥ 36/36.
- Log lưu tại `.agent-workspace/logs/`. Claude review độc lập trước khi merge.

**Ưu tiên:** P0 = chặn đường găng · P1 = cần cho TC bắt buộc · P2 = nên có · P3 = backlog.

**Chi tiết đầy đủ 16 trường** cho 11 TASK của Đợt 2A nằm ở `DOT2A.md › PLAN_DOT2A` (mục D.1 dưới đây chỉ tóm tắt). Các TASK đợt sau được mô tả ở mức thiết kế; HANDOFF chi tiết sẽ lập khi tới đợt đó.

#### D.0. Quản trị và tài liệu

| TASK | Mục tiêu | Tiên quyết | Tệp | Nghiệm thu | Người | Ưu tiên |
|---|---|---|---|---|---|---|
| Q-GOV-01 | Ghi D1–D11 | — | `DIEU_PHOI.md › TECHNICAL_DECISIONS` | **✔ 16/12** (PO duyệt hướng; `aa13393`). D10 còn mở | PO quyết; Claude ghi | — |
| Q-GOV-02 | Dữ liệu cá nhân trên repo | D11 | Cài đặt GitHub; P-01…P-08 | Phần quyền truy cập **✔ (Private)**. Phần làm sạch: backlog I.3 | PO; Antigravity | P1 |
| Q-DOC-04 | Đồng bộ tài liệu điều phối | Review PO | 4 tài liệu điều phối | Không còn số liệu cũ | Claude | **PARTIAL**: v2.1 `aa13393` đã push; đồng bộ C-01…C-08 chờ PO nghiệm thu Q-PLAN-01 |
| Q-DOC-01 | Checklist TC01–TC36 | — | `docs/CHECKLIST_TC01_TC36.md` | 36 dòng; không có dòng ĐẠT nào thiếu minh chứng | Claude soạn; nhóm cập nhật | **PARTIAL** (khung đã tạo) |
| Q-DOC-03 | Sơ đồ luồng nạp dữ liệu (4.22) | — | `docs/LUONG_NAP_DU_LIEU.md` | Mỗi khối tương ứng một tệp có thật; lệnh chạy được ở chế độ preview | Antigravity | P2 |
| Q-DOC-05 | Khung tài liệu thiết kế (3.3, 3.11) | Q-DB-04 (cho ERD) | `docs/THIET_KE_HE_THONG.md` | Tách rõ phần "đã có" và "kế hoạch" | Claude soạn; nhóm viết | P1 |
| Q-DOC-06 | Vận hành và demo (5.14, 5.23) | Q-RAG-01 | `README.md`, `docs/VAN_HANH.md` | Người khác làm theo được (Q-TEST-05) | Antigravity | P1 |

#### D.1. Đợt 2A: database, chuẩn hóa kỹ thuật (tóm tắt; chi tiết ở `DOT2A.md › PLAN_DOT2A`)

| TASK | Mục tiêu | Tiên quyết | Loại phê duyệt cần | Người | Ưu tiên |
|---|---|---|---|---|---|
| Q-TEST-04A | Gia cố harness + kiểm thử offline (gồm 15 kiểm thử âm tính) | — | Claude giao + nghiệm thu | Antigravity | P0 |
| Q-TEST-04B | Chạy live trên DB thử nghiệm: 15 kịch bản Q-DB-02 + kịch bản mới | 04A đạt review | Gói SQL-TEST của PO; Claude phát hành hồ sơ từng lượt | Antigravity; Claude nghiệm thu | P0 |
| Q-DB-03 | Sao lưu → phục hồi thành DB thử nghiệm → diễn tập migration `10 → 11 → 12` (+ kịch bản `07`) → toàn vẹn dữ liệu | 04B đạt review | Claude: BACKUP `COPY_ONLY` theo runbook + gói SQL-TEST (RESTORE, diễn tập) | Claude + Antigravity | P0 |
| Q-DB-01A | Migration schema `10 → 11 → 12` trên DB thật | Q-DB-03 đạt review; **X5 đã được PO xử lý** | **PO chấp thuận phương án cụ thể** | PO (Claude chuẩn bị, thực hiện theo chỉ đạo) | P0 |
| Q-DB-04 | Đối chiếu schema, FK, ràng buộc, ERD; sửa test và README (**điều kiện M1**) | Q-DB-01A | Claude giao + nghiệm thu | Antigravity + Nhóm | P0 |
| Q-SEC-03 | Bỏ email cứng trong `sql/04` | — | Claude giao + nghiệm thu | Antigravity | P1 |
| Q-BE-04 | Tách `INSUFFICIENT_EVIDENCE` | D4 ✅ | Claude giao + nghiệm thu | Antigravity | P1 |
| Q-BE-05 | Trích dẫn hợp lệ theo 6 điều kiện | Q-BE-04 (cùng tệp) | Claude giao + nghiệm thu | Antigravity | P1 |
| Q-DATA-05 | Đồng bộ danh sách tên miền, robots.txt | — | Claude giao + nghiệm thu | Antigravity | P2 |
| Q-DATA-02 | Chuẩn hóa và kiểm tra metadata | Q-DATA-05 (cùng `pipeline.py`) | Claude giao + nghiệm thu | Antigravity | P1 |
| Q-RAG-04 | Chia đoạn theo Điều/Khoản + `is_form` | Q-DATA-02 (cùng `pipeline.py`) | Claude giao + nghiệm thu | Antigravity | P1 |

**Không thuộc Đợt 2A nhưng nối tiếp ngay** (Đợt 2B):
- Q-DATA-06A: tạo tài khoản 3 vai trò + admin cho người thật; tiên quyết Q-SEC-03; **PO** (tài khoản nghiệp vụ thật).
- Q-DATA-06B: đo thời gian duyệt sau khi có draft.
- Q-DB-01B: `sql/07` trên DB thật chỉ khi PO chọn (X1).

**Thêm vào Đợt 2A theo quyền mới:**
- Q-FE-01 (P-02 + D7, luồng L4).
- R3 (bảo toàn log, Claude).
- Khảo sát D5 (Claude, chỉ đọc).

#### D.2. Đợt 2B: quy trình dữ liệu

| TASK | Mục tiêu và thiết kế | Tiên quyết | Kiểm thử và nghiệm thu | Người | Ưu tiên |
|---|---|---|---|---|---|
| Q-DATA-06A | Tạo tài khoản author/reviewer/publisher/admin cho **người thật**, mỗi vai trò một người. Dùng `tools/accounts` hoặc `sql/04` đã làm sạch; SQL chạy tại máy, không commit | Q-SEC-03; **PO thực hiện hoặc duyệt** (tài khoản nghiệp vụ thật) | Thử tự duyệt và tự công bố → bị chặn | PO + Nhóm | P0 |
| Q-DATA-06B | Đo thời gian duyệt thực tế 3 văn bản đầu cho từng vai trò; ước lượng khối lượng; Claude lập phương án D10 | Q-DATA-06A + Q-DATA-07 (có draft) + 4.5/4.6 | Bảng thời gian + phương án D10 có số liệu | Nhóm đo; Claude tổng hợp | P0 |
| Q-DB-01B | `sql/07` trên DB thật **chỉ khi PO chọn** sau đánh giá mức cần thiết (X1). Đã diễn tập âm tính và dương tính ở Q-DB-03 | Q-DATA-06A; PO duyệt | Kiểm `sql/08`; 0 bản published mới | PO | P2 |
| Q-BE-02 | `POST /api/admin/content/:versionId/withdraw`: chỉ publisher/admin; lý do bắt buộc; kiểm same-origin; gọi `usp_withdraw_knowledge_version`; phát yêu cầu dựng lại chỉ mục | Viết mã ngay; nghiệm thu live cần Q-DB-01A + ≥ 1 bản published | Author/reviewer → 403. Sau withdraw, `/api/search` và `/api/assistant/ask` không trả bản đó | Antigravity | **P0 (điều kiện M2)** |
| Q-DATA-07 | Nạp 9 tài liệu law_rag thành draft (`file_asset` SHA-256, `source_snapshot`, `knowledge_version`); idempotent; `--dry-run` mặc định | Q-DB-01A; Q-DATA-02; D2 | `--apply` 2 lần trên DB thử nghiệm không tạo trùng; `--apply` trên DB thật cần PO (thay đổi DB thật) | Antigravity; PO chạy | P0 |
| Q-TEST-02 (vòng 1) | 6 bộ `test:*-http`; các ca **ghi dữ liệu** chạy trên DB thử nghiệm phục hồi (harness 04B) | Q-DB-01A; Q-DATA-06A; Q-TEST-04B | Bảng vai trò × chức năng (H.2) | Antigravity; PO duyệt DB đích | P0 |
| Q-SEC-01 | `TRUST_PROXY`, header bảo mật, gom request-guards (D8) | — | Test tiện ích; CSP không làm vỡ 5 trang (Q-TEST-03) | Antigravity | P2 |
| Q-FE-01 | Gỡ điều hướng tới `phan-hoi.html`; trang thông báo; không đụng `/api/assistant/feedback` (D7) | — | `verify-frontend` PASS | Antigravity | P2 |

#### D.3. Đợt 3: tích hợp RAG

| TASK | Mục tiêu và thiết kế | Tiên quyết | Nghiệm thu | Người | Ưu tiên |
|---|---|---|---|---|---|
| Q-RAG-05 | `export_published.py`: chỉ lấy phiên bản thỏa `PUBLIC_VISIBILITY`. Mỗi đoạn mang `version_id`, `domain`, `province`, `effective_from/to`, `dieu/khoan`. Dựng lại **toàn bộ** chỉ mục; manifest ghi danh sách `version_id` + SHA-256 + thời điểm | Q-DATA-07, Q-RAG-04, ≥ 3 bản published (M2) | DB thử nghiệm có 1 bản published, 1 withdrawn, 1 hết hiệu lực → chỉ mục chỉ chứa bản published còn hiệu lực. `count()` khớp số đoạn xuất | Antigravity | P0 |
| Q-RAG-01 | `serve.py` (`http.server`, `127.0.0.1`). `RetrievalClient` trong NestJS. `RAG_MODE` + `RAG_STRICT`. NestJS kiểm lại từng `version_id` trong SQL. Fallback có đánh dấu (F.8, G.3) | D1, D2, Q-RAG-05 | Top-5 trùng `hybrid_search.py`. Tắt dịch vụ: vận hành → lexical có cờ; strict → lỗi hệ thống. Bản withdraw trong chỉ mục cũ **không** xuất hiện | Antigravity | P0 |
| Q-RAG-06 | Chọn tham số (độ dài đoạn, k, RRF, ngưỡng thiếu căn cứ) **chỉ trên tập dev N-10** | Q-RAG-01, N-10 | Bảng Hit@5 dev kèm Wilson; tham số ghi vào manifest | Antigravity + Nhóm | P0 |
| Q-EVAL-02 | `run_eval.cjs` ghi `config`, `retrievalMode`, `rag_strict`, trạng thái mới. `validate_gold.py`. Script kiểm trùng dev/test. Chỉ số mức câu trả lời cho trích dẫn. Bootstrap cho MRR và điểm trung bình (G.4) | Q-BE-04 | Test với dữ liệu giả; rerun cho cùng kết quả | Antigravity | P0 |
| Q-DATA-03 | Bảng phủ (4.20) và báo cáo dữ liệu (4.40) | 4.12 | Khớp kết quả chạy lại | Antigravity | P1 |
| Q-DATA-09 | Import RSS (4.35) và lịch chạy (4.36) | Q-DB-01A; PO (ghi DB thật); X5 | Lần chạy 2 không tạo trùng; không tự publish | PO + Antigravity | P2 |

#### D.4. Đợt 4–8

| TASK | Mục tiêu và thiết kế | Tiên quyết | Nghiệm thu | Người | Ưu tiên |
|---|---|---|---|---|---|
| Q-LLM-01 | Cài Ollama; chạy 20 câu **dev**; ghi mô hình, phiên bản, tham số, máy, độ trễ. Chọn mô hình theo D5 | D5, Q-BE-04/05, Q-RAG-01 | ≥ 1 `AI_GENERATED`; citation hợp lệ 100% (6 điều kiện) | PO + Antigravity | P0 |
| Q-EVAL-04 | *(v2.1)* Kiểm thử và hiệu chỉnh triage trên **tập dev rủi ro cao** (N-10); **không** chạy 20 câu E tập cuối | Q-BE-04, N-10 | Bảng trạng thái theo câu dev; nghiệm thu kỹ thuật cho 5.2 | Antigravity | P1 |
| Q-EVAL-05 | *(v2.1)* Kho thực nghiệm `eval-corpus-vN` + runner ngoại tuyến C0–C4 + test chặn API công khai (G.3.2) | Q-RAG-01; Q-R1/Q-R2 trước đóng băng | Test: C1/C2 có thể trả văn bản (b), C3/C4 thì không; API công khai từ chối tham số cấu hình | Antigravity; Claude thiết kế | P0 |
| Q-FE-02 | Thẻ nguồn (số hiệu, Điều/Khoản, hiệu lực); nhãn "tham khảo"; khung phạm vi (5.5, 5.6) | Q-RAG-04, Q-BE-04/05 | Q-TEST-03 | Antigravity | P1 |
| Q-BE-06 | Hàng chờ "cần xem lại" khi RSS báo sửa đổi/thay thế; **không** tự withdraw (4.37) | Q-BE-02, Q-DATA-09 | Fixture "thay thế văn bản X" | Antigravity | P2 |
| Q-TEST-03 | Trình duyệt: 375px/1280px; cookie; CSP | — | Ảnh chụp + danh sách lỗi | Antigravity hoặc Claude | P1 |
| Q-TEST-05 | Cài máy sạch từ bản clone **của tag đóng băng** (5.12, 4.41) | Q-REL-01, Q-DOC-06 | Biên bản | Nhóm | P1 |
| Q-TEST-06 | Trung vị + p95: tìm kiếm, hỏi đáp; 3 lần; ghi máy (4.14, 6.4); số chính thức đo **trên bản đóng băng** (số dev chỉ để tham khảo) | Q-REL-01 | G.4 | Antigravity | P1 |
| Q-TEST-02 (đủ) | 100% ca bắt buộc (6.5) | Đợt 4 | Mọi ca PASS hoặc có ghi chú | Antigravity | P0 |
| Q-REL-01 | Đóng băng + manifest G.6; quét bí mật và dữ liệu cá nhân | Q-LLM-01, Q-RAG-06, Q-EVAL-02, Q-EVAL-05, Q-TEST-02 (đủ), Q-TEST-03, E-M1, E-M2 | Manifest đủ mục; tính lại SHA-256 khớp | PO + Antigravity | P0 |
| Q-EVAL-03 | Chạy chính thức C0–C4 trên 100 câu, **một lần** cho mỗi cấu hình (chạy lại chỉ khi lỗi hệ thống, có ghi lý do) | Q-REL-01 | G.5 E-M6 | Antigravity | P0 |
| Q-REL-02 | Gói nộp đã rà dữ liệu cá nhân (P-07) | Q-REL-01 | Người ngoài tái lập được | Nhóm + Antigravity | P1 |
| Q-MAINT-01 | M1, M2, R5, `fitz` → `pymupdf` | — | Test PASS; không làm trong tuần thực nghiệm | Antigravity | P3 |
| Q-DEF-01 | Kịch bản demo 7–10 phút, video, slide, câu hỏi dự kiến, diễn tập 2 lần | M5 | — | Nhóm; Claude góp ý | P1 |

---

### E. Lộ trình

#### E.1. Các đợt và điều kiện chuyển đợt (v2.1)

Ngày chỉ là **đề xuất**, chờ nhóm xác nhận. Ngày bảo vệ chưa có (8.7).

**Nguyên tắc:**
- Chỉ những việc trong cột "Bắt buộc" mới chặn việc chuyển đợt.
- Việc song song tiếp tục ngay cả khi một luồng bị chặn.
- TASK cùng sửa một tệp, hoặc phụ thuộc kết quả của nhau, phải chạy tuần tự hoặc tích hợp có kiểm soát (nhánh riêng, merge tuần tự sau review).

| Đợt | Đề xuất | Bắt buộc để chuyển đợt | Song song (không chặn chuyển đợt) |
|---|---|---|---|
| **0** | 16/12 | Master Plan v2.1 + tài liệu điều phối được commit (mốc trước Đợt 2A). **✔ ĐẠT (M0):** `aa13393` push 16/12 | Luồng nhóm E.6 |
| **2A** | 17–21/12 | **M1** = Q-TEST-04A → 04B → Q-DB-03 → *(PO duyệt phương án)* → Q-DB-01A → **Q-DB-04**. Thêm Q-SEC-03 | L2 Q-BE-04 → Q-BE-05; L3 Q-DATA-05 → Q-DATA-02 → Q-RAG-04; Q-FE-01 (P-02); R3; khảo sát D5 |
| **2B** | 21–24/12 | **M2** = Q-DATA-06A (tài khoản, PO) + Q-DATA-07 (nạp draft) + ≥ 3 văn bản published qua 3 vai trò độc lập + **Q-BE-02 (withdraw) đạt nghiệm thu** | Q-DATA-06B (đo thời gian duyệt → phương án D10), Q-DB-01B (nếu PO chọn), Q-TEST-02 vòng 1, Q-SEC-01, Q-EVAL-05 (thiết kế kho thực nghiệm) |
| **3** | 23–28/12 | **M3** = Q-RAG-05 → Q-RAG-01; N-10 (dev) có gold; Q-RAG-06 | Q-EVAL-02, Q-DATA-03, Q-DATA-09; thu thập theo D10 |
| **4** | 28–31/12 | **M4** = Q-LLM-01; E-M1 (gold 100 câu đã xác minh); E-M2 (rubric + quy trình bất đồng) | Q-FE-02, Q-TEST-03, Q-BE-06, Q-EVAL-04 (dev rủi ro cao), Q-EVAL-05 dựng kho |
| **5** | 31/12–03/01 | **M5** = Q-TEST-02 (đủ) + Q-TEST-03 → **Q-REL-01** (đóng băng) | Q-DOC-06 |
| **6** | 04–06/01 | **M6** = Q-EVAL-03, Q-TEST-06 (độ trễ chính thức), Q-TEST-05 (máy sạch) **trên bản đóng băng**; E-M7…E-M11 | Chương 3 |
| **7–8** | 07–11/01 + ngày bảo vệ | **M7**: 7.x, 8.x | Q-DEF-01, Q-REL-02 |

#### E.2. Đồ thị phụ thuộc bắt buộc (không có vòng lặp; kiểm 16/12 v2.1)

```mermaid
graph LR
  T4A[Q-TEST-04A] --> T4B[Q-TEST-04B] --> DB3[Q-DB-03] --> PO1{{PO duyệt}} --> DB1A[Q-DB-01A] --> DB4[Q-DB-04] --> M1((M1))
  SEC3[Q-SEC-03] --> D6A[Q-DATA-06A tài khoản]
  X5{{PO: X5 tác vụ định kỳ}} --> DB1A
  DB1A --> DB1B[Q-DB-01B sql/07 tùy chọn]
  D6A --> DB1B
  DD5[Q-DATA-05] --> DD2[Q-DATA-02] --> RG4[Q-RAG-04]
  DB1A --> DA7[Q-DATA-07]
  DD2 --> DA7
  V424[4.24] --> M45[4.5/4.6]
  M45 --> R48[4.8 ≥3 văn bản]
  D6A --> R48
  DA7 --> R48
  D6A --> D6B[Q-DATA-06B đo thời gian]
  DA7 --> D6B
  D6B --> D10{{D10: PO + GVHD}}
  DB1A --> BE2[Q-BE-02 withdraw]
  R48 --> M2((M2))
  BE2 --> M2
  M2 --> RG5[Q-RAG-05]
  RG4 --> RG5 --> RG1[Q-RAG-01] --> RG6[Q-RAG-06]
  N10[N-10 dev + gold dev] --> RG6
  BE4[Q-BE-04] --> BE5[Q-BE-05] --> LLM[Q-LLM-01]
  BE4 --> EV2[Q-EVAL-02]
  RG1 --> LLM
  N10 --> LLM
  N10 --> EV4[Q-EVAL-04 dev rủi ro]
  BE4 --> EV4
  RG1 --> EV5[Q-EVAL-05 kho thực nghiệm]
  QR1{{Q-R1/Q-R2: nhóm/GVHD}} --> EV5
  GOLD[4.12 + 4.21 gold] --> EM1[E-M1]
  RUB[3.8 + N-11] --> EM2[E-M2]
  RG1 --> T02[Q-TEST-02 đủ]
  T03[Q-TEST-03] --> REL
  LLM --> REL[Q-REL-01 = E-M5]
  RG6 --> REL
  EM1 --> REL
  EM2 --> REL
  EV2 --> REL
  EV5 --> REL
  T02 --> REL
  REL --> E3[Q-EVAL-03] --> G62[6.2 chấm] --> K[kappa → bất đồng] --> M63[6.3] --> C4[7.1] --> GV[7.7] --> NOP[8.6]
  REL --> T06[Q-TEST-06]
  REL --> T05[Q-TEST-05]
  DOC6[Q-DOC-06] --> T05
```

**Kiểm vòng lặp (v2.1):**
- Q-DATA-06A chỉ cần Q-SEC-03 và các bảng của `sql/03` (đã có).
- Q-DATA-06B cần dữ liệu draft (Q-DATA-07).
- Q-REL-01 không phụ thuộc Q-TEST-05/06 hay Q-DOC-06. Hai test này chạy **trên** bản đóng băng, nên có cạnh REL → T05/T06 mà không có cạnh ngược lại.
- Không có vòng lặp nào.

**Thay đổi mã sau đóng băng:**
- Nếu Q-TEST-05/06 hoặc Q-EVAL-03 phát hiện lỗi cần sửa mã: tạo phiên bản đóng băng mới (`freeze-v1.1`) kèm change log + lý do.
- **Chạy lại toàn bộ C0–C4** trên phiên bản mới; báo cáo cả hai phiên bản.
- Không vá rồi coi như cùng một lượt (G.5).

#### E.3. Đường phụ thuộc bắt buộc và đường găng dự kiến

- **Đường phụ thuộc bắt buộc dài nhất** (theo số bước, **chưa** có ước lượng thời lượng nên không khẳng định định lượng):
  `Q-TEST-04A → 04B → Q-DB-03 → [PO] → Q-DB-01A → Q-DATA-07 → 4.8 (≥ 3 văn bản) + Q-BE-02 → Q-RAG-05 → Q-RAG-01 → Q-RAG-06 → Q-LLM-01 → Q-REL-01 → Q-EVAL-03 → 6.2 → kappa → 6.3 → 7.1 → 7.7 → 8.6`.
- **Đường găng dự kiến** (định tính): nhiều khả năng nằm ở **duyệt văn bản (4.5/4.6 → 4.8)** và **gold (4.12, 4.21)**, vì đây là việc của con người, khối lượng phụ thuộc D10, chưa có số đo.
- **Thời điểm xác định lại:** sau Q-DATA-06B (thời gian duyệt thực tế) và khi nhóm ước lượng gold, Claude sẽ ước lượng thời lượng và xác định lại đường găng định lượng.
- **Các nhánh có thể thành găng:** N-10 (dev + gold dev) → Q-RAG-06; E-M1, E-M2 → Q-REL-01; quyết định PO về X5 → Q-DB-01A.

#### E.4. Song song và tuần tự trong Đợt 2A

| Luồng | Thứ tự | Lý do tuần tự |
|---|---|---|
| L1 DB | `04A → 04B → Q-DB-03 → [PO] → Q-DB-01A → Q-DB-04` | Mỗi bước là điều kiện an toàn của bước sau |
| L2 Assistant | `Q-BE-04 → Q-BE-05` | Cùng `assistant.service.ts`, `assistant.logic.ts`, `test-assistant*.cjs` |
| L3 pipeline | `Q-DATA-05 → Q-DATA-02 → Q-RAG-04` | Cùng `pipeline.py` |
| L4 Bảo mật | `Q-SEC-03`; `Q-FE-01` (P-02 + D7) | Tệp riêng (`sql/04`, `tools/static-check.cjs`; `public/*.html`) |

**Tệp dùng chung bị khóa:**
- `tools/run-offline-tests.cjs` và `package.json`: chỉ Q-TEST-04A trong Đợt 2A.
- `tools/static-check.cjs`: Q-SEC-03.
- Q-FE-01 không sửa `static-check`; nếu cần thì chạy sau Q-SEC-03.

**Mỗi luồng** dùng nhánh `dot2a/<task>` hoặc worktree riêng; merge tuần tự vào `main` sau khi Claude nghiệm thu và hồi quy trên cây tích hợp đạt.

#### E.5. Mốc nghiệm thu (v2.1)

| Mốc | Nội dung bắt buộc | Bằng chứng |
|---|---|---|
| M0 ✔ | Master Plan v2.1 + tài liệu điều phối commit | `aa13393` (push 16/12, `DIEU_PHOI.md › GIT_LOG_DIEU_PHOI`) |
| **M1** | DB thật đủ schema `10/11/12`; toàn vẹn dữ liệu PASS; **Q-DB-04** (test, README, ERD thống nhất số đo) | Log Q-DB-01A + chữ ký trước/sau + review Q-DB-04 |
| **M2** | ≥ 3 văn bản published qua 3 vai trò **độc lập**; **Q-BE-02 withdraw đạt nghiệm thu** (test HTTP trên DB thử nghiệm phục hồi + kiểm sau withdraw văn bản không còn ở tìm kiếm/trợ lý) | Truy vấn `moderation_event`; log Q-BE-02 |
| M3 | Hybrid từ chỉ mục published; tham số chọn trên dev | Log Q-RAG-01/06 |
| M4 | ≥ 1 `AI_GENERATED` với citation hợp lệ 100% (6 điều kiện) trên dev; E-M1, E-M2 | Log Q-LLM-01 |
| M5 | Q-TEST-02 đủ + Q-TEST-03; đóng băng + manifest | Tag `freeze-v1` + manifest G.6 |
| M6 | Kết quả chính thức, chấm, kappa, chỉ số; độ trễ chính thức; cài máy sạch | G.5 |
| M7 | Hồ sơ nộp + diễn tập bảo vệ | 7.x, 8.x |

#### E.6. Luồng nhóm chạy song song từ Đợt 0

| Việc | CSV | Bắt đầu | Phụ thuộc | Đầu ra |
|---|---|---|---|---|
| Xác minh 9 PDF hiện có | 4.24 | Ngay | — | Bảng 9 dòng |
| Danh mục nguồn | 2.1, 4.1 | Ngay | — | `NGUON_CHUAN.csv` |
| Metadata | 4.5, 4.19 | Sau 4.24 | Script Q-DATA-02 | `documents.jsonl` đủ trường |
| Hiệu lực | 4.6 | Sau 4.5 | — | Phiếu hiệu lực |
| Gold | 4.12, N-10 | Ngay (soạn) | Nguồn đã duyệt | Gold 100 câu + tập dev (gồm câu rủi ro cao riêng) |
| Thẩm định câu hỏi | 4.21 | Ngay | — | `reviewer_1/2` |
| Rubric | 3.8, N-11 | Ngay | — | Rubric + quy trình bất đồng |
| Chương 1–2 | 3.12, 4.16 | Ngay | — | Bản nháp |
| Tài liệu tham khảo | 2.2, 7.5 | Ngay | — | APA 7 |
| Phân công | J | Ngay | PO quyết | Bảng J.2 |

---

### F. Dữ liệu và database

#### F.1. Hiện trạng

- **DB thật:** 54 bảng/118 FK; 1 bản draft; 0 published; `moderation_event` 0; author 1, reviewer 1, editor 1, publisher 0, admin 0.
- **law_rag:** 9 PDF (9/9 thiếu số hiệu, hiệu lực, URL); 389 đoạn, 0 verified.

#### F.2. Phạm vi migration (D3, chủ trương)

| Script | Bản chất (đọc mã 16/12) | Đã chạy thử ở đâu | Bước |
|---|---|---|---|
| `sql/10` | DDL: `assistant_feedback` + index | Q-DB-02 (DB tạo mới) | Q-DB-01A |
| `sql/11` | DDL: 8 bảng (6 mới, 2 trùng với `03`), 4 stored procedure `site_feedback`, index. Các lệnh INSERT/UPDATE nằm **trong** procedure, không chạy lúc migration | Q-DB-02 T-N2, T-N3 (DB tạo mới) | Q-DB-01A |
| `sql/12` | Nâng `CK_assistant_feedback_status` lên 8 trạng thái; có transaction, idempotent | Q-DB-02 15 kịch bản | Q-DB-01A |
| `sql/07` | **Dữ liệu**: 22 INSERT nháp, nguồn chờ duyệt; THROW nếu chưa có admin | **Chưa từng chạy** | Q-DB-01B |
| `sql/04` | Cấp quyền cho một email cố định | — | **Không** thuộc migration; Q-SEC-03 → Q-DATA-06A |

**Thứ tự thực thi đề xuất:** `10 → 11 → 12` (Q-DB-01A), sau đó `07` (Q-DB-01B). Thứ tự này khác README (C15), vì `07` cần admin thật.

#### F.3. Thứ tự an toàn (v2.1)

1. **Q-TEST-04A** (mã + offline) → Claude review độc lập.
2. **Q-TEST-04B** (DB tạo mới; hồ sơ lượt chạy do Claude phát hành trong gói PO đã cấp) → review.
3. **Q-DB-03:** BACKUP `COPY_ONLY` DB thật (Claude, theo runbook) → VERIFYONLY + SHA-256 → RESTORE sang DB thử nghiệm → diễn tập `10 → 11 → 12` và `sql/07` (âm tính + dương tính với admin tổng hợp) → so chữ ký → review.
4. **Trình PO phương án Q-DB-01A** kèm bằng chứng. Sau khi PO chấp thuận → Q-DB-01A → Q-DB-04.
5. Kiểm thử tích hợp: ca chỉ đọc trên DB thật; ca ghi trên DB thử nghiệm phục hồi.

**Khi FAIL:**
- Dừng lượt chạy; không tự DROP; không tự chạy lại cùng `run_id`.
- Giữ log và DB thử nghiệm.
- Claude phân tích nguyên nhân, lập phương án sửa, cho phép lượt mới bằng `run_id` mới **trong phạm vi gói**.
- Vượt gói (ví dụ cần chạm DB thật) → báo PO.

#### F.4. Sao lưu, phục hồi thử nghiệm, kiểm soát ghi

**Hiện trạng (truy vấn chỉ đọc 16/12):**
- **Server:** SQL Server 2022 Developer, instance mặc định.
- **DB `GocDanSinh`:** recovery `FULL`; MDF 72 MB, LDF 8 MB; 121 dòng trên 54 bảng; mọi bảng có khóa chính; không có cột computed hay float/xml.
- **Chưa từng có bản sao lưu** (`msdb.backupset` trống).
- Ổ C: còn khoảng 26 GB trống.
- **Trên cùng server có 4 DB khác của dự án khác.** Danh sách DB cấm của harness phải bao gồm chúng.
- Tài khoản Windows đang dùng là `sysadmin`, nên không có tách quyền ở mức SQL Server (xem K7).

| Kiểm soát | Cách làm |
|---|---|
| Kiểm soát ghi (quiesce) | **Trước khi** chụp baseline, sao lưu, migration:<br>(1) `sys.dm_exec_sessions` trên `GocDanSinh` = 0 (ngoài phiên của harness).<br>(2) Backend NestJS không chạy (không có tiến trình node phục vụ dự án; cổng ứng dụng không LISTEN).<br>(3) **X5**: 2 Windows Scheduled Task không chạy trong cửa sổ thao tác. Tránh 07:45–08:45, hoặc PO tạm dừng. Kiểm `LastRunTime`/`State` trước và sau.<br>(4) Chữ ký dữ liệu chụp **ngay trước và ngay sau** BACKUP; hai chữ ký phải bằng nhau thì `.bak` mới được coi là tương ứng baseline.<br>Không đặt `SINGLE_USER`/`RESTRICTED_USER` trên DB thật khi chưa có PO duyệt (đó là thay đổi cấu hình DB thật) |
| Server | `@@SERVERNAME`, `MachineName`, `InstanceName` khớp hồ sơ lượt chạy |
| Tên DB | Nguồn = `GocDanSinh`. Đích phục hồi `GocDanSinh_RestoreTest_<run_id8>`; cấm trùng mọi DB đang có |
| Đường dẫn `.bak` | Thư mục ngoài repo **và ngoài OneDrive**. Đề xuất thư mục Backup mặc định của instance (được tài khoản dịch vụ SQL ghi). Ghi đường dẫn vào log, không vào tài liệu commit nếu chứa tên người dùng |
| Độ mới | Bản dùng cho đề xuất migration phải tạo sau thay đổi dữ liệu cuối cùng (so chữ ký với DB thật ngay trước migration); mặc định ≤ 24 giờ |
| Toàn vẹn `.bak` | `BACKUP … WITH COPY_ONLY, CHECKSUM, INIT` → SHA-256 tệp → `RESTORE VERIFYONLY … WITH CHECKSUM` → SHA-256 lại trước RESTORE |
| Khả năng phục hồi | RESTORE thật vào DB thử nghiệm → chữ ký = chữ ký baseline |
| Tệp MDF/LDF đích | Lấy từ `RESTORE FILELISTONLY`. Đích `<DATA>\GocDanSinh_RestoreTest_<run_id8>_<logical>.mdf/.ldf`. **Từ chối** nếu tệp đã tồn tại trên đĩa hoặc trùng `physical_name` bất kỳ trong `sys.master_files` (không phân biệt hoa thường) |
| Dung lượng | Cần ≥ (tổng `Size` của FILELISTONLY) + (ước lượng tăng log khi migration, mặc định 2 × LDF) + **khoảng an toàn 20% và tối thiểu 1 GB**. Riêng nơi lưu `.bak` cần ≥ 1,2 × dung lượng dữ liệu đã dùng |
| `WITH REPLACE` | **Cấm** trong harness và runbook thử nghiệm |
| RESTORE đè DB thật | **Không bao giờ tự động.** Chỉ khi PO duyệt riêng tại thời điểm đó |
| Dữ liệu thật trong bản phục hồi | Bản phục hồi chứa toàn bộ dữ liệu DB thật (tài khoản nhân sự, hash mật khẩu). Chỉ tồn tại trên máy cục bộ, trong thời gian diễn tập. DROP qua `guardedDrop` khi PASS. Không xuất dữ liệu dòng ra log; không commit `.bak` |
| Lưu giữ `.bak` | Bản gần nhất trước migration + bản đóng băng; không đồng bộ lên đám mây; không commit |

#### F.5. Toàn vẹn dữ liệu (chữ ký xác định)

1. **Chữ ký bảng** (mọi bảng người dùng):
   - `COUNT_BIG(*)`.
   - `HASHBYTES('SHA2_256', CAST((SELECT <cột theo column_id> FROM t ORDER BY <cột khóa chính theo key_ordinal> FOR JSON PATH, INCLUDE_NULL_VALUES) AS VARBINARY(MAX)))`.
   - **Thứ tự ổn định:** `ORDER BY` đầy đủ khóa chính; cột liệt kê tường minh theo `column_id`, không dùng `SELECT *`.
   - **Biểu diễn xác định:** FOR JSON biểu diễn `datetime2` dạng ISO 8601, `binary/varbinary` dạng base64, `decimal` theo scale cố định. Kiểu dữ liệu hiện có (bigint, nvarchar, datetime2, int, date, binary, bit, decimal, varbinary) đều xác định.
   - **Kiểu đặc biệt:** gặp `float/real` thì `CONVERT(varchar(30), x, 3)`; gặp `xml`, `sql_variant`, `geography`, `geometry`, `hierarchyid`, `image`, `text` → harness **dừng** với lỗi "kiểu chưa có quy tắc" (không tự bỏ qua).
   - **Bảng không có khóa chính** (hiện 0): `ORDER BY` toàn bộ cột theo `column_id`; ghi thêm số dòng trùng lặp.
   - **Bảng lớn** (> 100 nghìn dòng): băm theo khoảng khóa chính, sau đó băm danh sách hash. Hiện không có bảng nào lớn như vậy.
2. **Chữ ký đối tượng:** SHA-256 của `sys.sql_modules.definition`. Ràng buộc gồm tên, định nghĩa, `is_disabled`, `is_not_trusted`. Thêm index và trigger.
3. **So sánh:**
   - Bảng đã có giữ nguyên chữ ký.
   - Chỉ xuất hiện đối tượng mới đúng danh sách của script.
   - `CK_assistant_feedback_status` đổi đúng `sql/12`.
4. **Transaction và trạng thái từng phần:**
   - `sql/10` và `sql/12` có `XACT_ABORT` + một transaction, nên lỗi sẽ rollback toàn script.
   - **`sql/11` có 16 lô `GO` và chỉ 1 transaction**, nên lỗi ở lô sau có thể để lại đối tượng của lô trước.
   - **Chuỗi `10 → 11 → 12` không nguyên tử:** script trước đã commit thì không rollback được khi script sau lỗi.
   - Vì vậy harness ghi **trạng thái sau từng script** (`APPLIED`/`FAILED`/`PARTIAL` + danh sách đối tượng hiện có so với kỳ vọng) vào log.
   - Phương án lùi:
     - **(a)** Script idempotent thì sửa nguyên nhân rồi chạy lại phần còn lại (trên DB thử nghiệm: Claude quyết; trên DB thật: PO quyết).
     - **(b)** RESTORE từ `.bak` (DB thật: PO duyệt riêng).
   - **Q-DB-03 phải diễn tập cả hai phương án** trên DB thử nghiệm, kể cả tiêm lỗi giữa `11`.
5. **Lưu trữ:** chỉ lưu hash và số dòng.

#### F.6. Thu thập, metadata, kiểm định nguồn

| Bước | Ai | Đầu ra | Kiểm |
|---|---|---|---|
| 4.24 xác minh 9 PDF | Nhóm | Bảng 9 dòng | Số hiệu khớp trang đầu |
| 2.1/4.1 nguồn chuẩn | Nhóm + Q-DATA-01 | `NGUON_CHUAN.csv`, `seeds.csv` | Tên miền được phép (Q-DATA-05) |
| 4.5/4.19/4.26 metadata | Nhóm + Q-DATA-02 | `documents.jsonl` đủ trường | Script báo 0 thiếu |
| 4.6 phiếu hiệu lực | Nhóm | 1 phiếu cho mỗi văn bản | Người thứ hai kiểm mẫu |
| 4.27–4.32 theo chủ đề | Nhóm | Văn bản gốc + URL + ngày truy cập | Bảng phủ (Q-DATA-03). Phạm vi theo D10 |

#### F.7. Kiểm duyệt ba vai trò

1. Author nhận bản draft do Q-DATA-07 nạp.
2. Reviewer đối chiếu phiếu hiệu lực và metadata.
3. Publisher công bố.
4. Mã đã chặn tự duyệt và tự công bố.
5. Bằng chứng TC04 và M2: truy vấn phiên bản published có author, reviewer, publisher là ba người khác nhau.
6. Tài khoản dùng chung bị coi là vi phạm.

#### F.8. Đồng bộ SQL ↔ BM25/ChromaDB

| Tình huống | Cơ chế | Bảo đảm không dùng văn bản mất điều kiện |
|---|---|---|
| Công bố | Chạy `export_published` + dựng lại chỉ mục (thủ công theo runbook); manifest mới | Trước khi dựng lại, văn bản mới chỉ **thiếu** khỏi kết quả, không lộ văn bản sai |
| Ngừng khai thác (withdraw) | Q-BE-02 ghi `withdrawn_at`; đánh dấu chỉ mục "cũ"; dựng lại | **Lớp 1:** NestJS kiểm lại `version_id` trong SQL cho mỗi kết quả, nên bản đã withdraw bị loại **ngay**, kể cả khi chỉ mục chưa dựng lại |
| Hết hiệu lực (`effective_to` < nay) | Không có sự kiện, do thời gian trôi | Lớp 1 kiểm theo thời điểm truy vấn. Dựng lại định kỳ trước mỗi lượt thực nghiệm |
| Bị thay thế | Q-BE-06 đưa vào hàng chờ; người duyệt withdraw hoặc cập nhật | Như withdraw. Không tự động |
| Chỉ mục lệch | So `version_id` trong manifest với tập published hiện tại → health báo `index_stale=true` | Lớp 1 vẫn lọc. Lệch chỉ có thể gây **thiếu**, không gây **lộ**. Thực nghiệm **bắt buộc** `index_stale=false` |
| Dịch vụ Python lỗi | Vận hành: fallback lexical SQL, phản hồi mang `retrievalMode=lexical_fallback`. Thực nghiệm (`RAG_STRICT=1`): không fallback, ghi "lỗi hệ thống" | Lexical SQL đã có sẵn bộ lọc `PUBLIC_VISIBILITY` |

#### F.9. Hiệu lực và thu hồi

- Đường SQL đã lọc `effective_from/to` và `withdrawn_at`.
- Bổ sung: Q-BE-02 (withdraw), Q-BE-06 (hàng chờ), Q-RAG-05 (chỉ mục), lớp kiểm lại trong NestJS (Q-RAG-01).
- Không tự động withdraw (A2).

---

### G. AI/RAG và phương pháp thực nghiệm

#### G.1. Thành phần

| Thành phần | Hiện trạng | Còn lại | TASK |
|---|---|---|---|
| BM25 | `bm25_search.py` + test | Chạy trên đoạn published; vào dịch vụ | Q-RAG-05/01 |
| Dense | Chroma + `paraphrase-multilingual-MiniLM-L12-v2`; 389 đoạn chưa duyệt | Dựng lại từ đoạn published | Q-RAG-05 |
| Hybrid + RRF | `hybrid_search.py` (k=60) + test | Vào dịch vụ; tham số trên dev | Q-RAG-01/06 |
| Chunk Điều/Khoản | Cắt theo độ dài | `dieu`, `khoan`, `is_form` | Q-RAG-04 |
| Python ↔ NestJS | Chưa có | `serve.py` + client + kiểm lại SQL + chế độ strict | Q-RAG-01 |
| Trích dẫn | Loại id không tồn tại | 6 điều kiện (G.2) | Q-BE-05 |
| Thiếu căn cứ | Gộp trong `RETRIEVAL_ONLY` | `INSUFFICIENT_EVIDENCE` | Q-BE-04 |

#### G.2. Trích dẫn hợp lệ (Q-BE-05)

Mỗi `citationId` được dùng **làm căn cứ** trong câu trả lời công khai phải thỏa **đủ 6 điều kiện**:
1. Mã định danh hợp lệ, đúng định dạng.
2. Thuộc nguồn đã xác minh (evidence từ SQL, không phải catalog tham khảo).
3. Thuộc phiên bản đang published.
4. Còn hiệu lực tại thời điểm trả lời.
5. Chưa bị withdraw.
6. Nằm trong tập evidence mà **chính lượt truy xuất này** trả về (không trích ngoài phạm vi).

**Kiểm tra trong SQL** cho điều kiện 3–5, tại thời điểm trả lời.

**Hệ quả:**
- Citation không đạt bị loại.
- Nếu sau khi loại không còn citation hợp lệ cho câu trả lời → không ra `AI_GENERATED`. Trả `INSUFFICIENT_EVIDENCE` hoặc `RETRIEVAL_ONLY` theo D4.
- Liên kết catalog nằm ở trường riêng `references[]`, gắn nhãn "tham khảo". **Không bao giờ** được tính là căn cứ và không được xuất hiện trong `citationIds`.

**Kiểm thử mock:** mỗi điều kiện có 1 ca vi phạm riêng.

#### G.3. Cấu hình C0–C4 (v2.1)

**Định nghĩa gốc giữ nguyên** theo bài báo `Full-text_EN-69` và `data/eval100/README.md`:
- **C0:** LLM không retrieval.
- **C1:** Semantic RAG cơ bản.
- **C2:** Hybrid retrieval hoặc reranking.
- **C3:** C2 + metadata/validity filtering.
- **C4:** C3 + grounding check + conditional rejection.

Bảng chi tiết là **đề xuất kỹ thuật**. Nhóm/GVHD chốt ở CSV 3.7 trước E-M5.

##### G.3.1. Bảng cấu hình

| Mục | C0 | C1 | C2 | C3 | C4 |
|---|---|---|---|---|---|
| Truy xuất | Không | Dense | BM25 + dense (RRF) | như C2 | như C2 |
| Corpus | — | **Kho thực nghiệm đóng băng** (G.3.2) | như C1 | như C1 | như C1 |
| Lọc metadata/hiệu lực khi truy xuất | — | **Không** | **Không** | ✓ (lĩnh vực, địa phương, hiệu lực tại `applicable_date`, withdraw) | ✓ |
| Kiểm tra căn cứ + từ chối có điều kiện | — | — | — | — | ✓ (G.3.3) |
| Kiểm tra tính hợp lệ nguồn (source validity) | — | id tồn tại trong corpus | như C1 | như C1 | 6 điều kiện (G.2), áp trên corpus thực nghiệm |
| LLM, prompt khung, nhiệt độ, seed, k = 5, chunking, embedding, câu hỏi, phần cứng | **Cố định giống nhau** | | | | |
| Che dữ liệu cá nhân, chặn bí mật | **Bật** | **Bật** | **Bật** | **Bật** | **Bật** |
| Triage an toàn (`SAFETY_GUIDANCE`) | Bật (Q-R2) | Bật | Bật | Bật | Bật |
| Môi trường chạy | Runner ngoại tuyến | Runner ngoại tuyến | Runner ngoại tuyến | Runner ngoại tuyến | Runner ngoại tuyến |

##### G.3.2. Tách kho vận hành và kho thực nghiệm (X4, ưu tiên của PO; nhóm/GVHD chốt)

| | Kho vận hành | Kho thực nghiệm (`eval-corpus-vN`) |
|---|---|---|
| Nội dung | Chỉ phiên bản published + nguồn verified + còn hiệu lực + chưa withdraw + thuộc phạm vi | (a) Toàn bộ văn bản của kho vận hành tại thời điểm đóng băng **và** (b) văn bản **đã duyệt nội dung nhưng không đủ điều kiện**: hết hiệu lực, địa phương khác, đã withdraw, ngoài phạm vi. Mỗi văn bản (b) có nhãn lý do |
| Nguồn | SQL (D2) | Xuất từ SQL (trạng thái + metadata) + danh sách bổ sung có nhãn; **đóng băng** bằng manifest SHA-256 |
| Chỉ mục | `data/law_rag/chroma` + BM25 vận hành | Thư mục chỉ mục **riêng** `data/eval_corpus/vN/` (Chroma + BM25), không trộn |
| Ai dùng | API công khai | Chỉ runner thực nghiệm ngoại tuyến (`tools/eval/run_experiment.*`) |
| Lọc bắt buộc | NestJS kiểm lại SQL cho **mọi** kết quả (A3) | **Không** đi qua lớp lọc của ứng dụng công khai. Lọc chỉ bật cho C3/C4 qua tham số của runner |

**Bảo đảm C1/C2 không vô tình được lọc như C3:**
- Runner gọi trực tiếp lớp truy xuất trên `eval-corpus`, không qua `/api/assistant/ask`.
- Test kiểm: kết quả C1/C2 **có thể** chứa văn bản (b), còn C3/C4 thì không.
- Nếu (b) trống: C3 ≈ C2 và phải báo cáo đúng như vậy.

**API công khai không kích hoạt được cấu hình thực nghiệm:**
- Endpoint công khai bỏ qua hoặc từ chối mọi tham số `config`, `filter_profile`, `rag_mode`.
- Cấu hình thực nghiệm chỉ bật qua biến môi trường của tiến trình runner (`GDS_EXPERIMENT_MODE=1`) **và** khi không chạy cùng tiến trình phục vụ HTTP.
- Có test hồi quy cho cả hai điều kiện.

**C0** chỉ có trong runner ngoại tuyến (X3, PO chấp thuận).

##### G.3.3. Kiểm tra căn cứ của C4: phân biệt 3 khái niệm

| Khái niệm | Câu hỏi | Ai/cái gì kiểm | Khi nào |
|---|---|---|---|
| **Source validity** | Nguồn được trích có hợp lệ không (6 điều kiện G.2)? | Tự động (mã) | Mọi cấu hình có trích dẫn; là cơ chế **của C4** |
| **Citation correctness** | Đoạn được trích có thực sự hỗ trợ khẳng định gắn với nó không? | Người chấm (`citation_supported_count`) | Đánh giá |
| **Groundedness / contextual fidelity** | Mọi khẳng định trong câu trả lời có được ngữ cảnh truy xuất hỗ trợ không? | Người chấm (`context_fidelity_0_2`) | Đánh giá |

**Cơ chế grounding check của C4** (đề xuất; chọn và hiệu chỉnh **chỉ trên dev**):
1. Tách câu trả lời thành các khẳng định (câu).
2. Mỗi khẳng định nội dung phải có ≥ 1 citation thuộc tập evidence của lượt truy xuất.
3. Kiểm hỗ trợ cho từng cặp (khẳng định, đoạn) bằng một trong các phương án:
   - (a) độ phủ từ khóa/thực thể (số hiệu, điều, khoản, số tiền, thời hạn) có ngưỡng;
   - (b) mô hình cục bộ làm phán định entailment với prompt cố định;
   - (c) kết hợp (a) và (b).
4. Khẳng định không đạt bị loại. Tỷ lệ bị loại vượt ngưỡng → `INSUFFICIENT_EVIDENCE`/từ chối có điều kiện.

**Ràng buộc:**
- Cơ chế (b) dùng cùng mô hình với bộ sinh, nên phải báo cáo như một hạn chế.
- Đánh giá groundedness **luôn do người chấm**, độc lập với cơ chế của C4. Không dùng điểm tự động của C4 làm chỉ số groundedness.

#### G.4. Phương pháp đánh giá: đối chiếu đầy đủ (v2.1)

##### G.4.1. Định danh và ánh xạ

| Định danh | Ý nghĩa | Nguồn |
|---|---|---|
| `doc_id` | Văn bản logic (một số hiệu hoặc một thủ tục), không đổi qua các phiên bản | `knowledge_item` |
| `version_id` | Một phiên bản cụ thể của văn bản | `knowledge_version` |
| `chunk_id` | Một đoạn trong chỉ mục; mang `version_id`, `doc_id` | Manifest chỉ mục |
| `citationId` | Mã do trợ lý trả trong câu trả lời; ánh xạ 1–1 tới một mục evidence (`version_id` + `chunk_id`) của chính lượt đó | Phản hồi API/runner |

| Trường trong bộ câu hỏi/kết quả | Cấp | Dùng cho |
|---|---|---|
| `gold_source_ids` | `version_id` (căn cứ bắt buộc) | Hit@5, citation recall |
| `gold_relevant_doc_ids` | `doc_id` (mọi văn bản liên quan) | Recall@k, Precision@k, MRR |
| `retrieved_top5_ids` | `chunk_id` theo thứ hạng | Ánh xạ sang `doc_id`: khử trùng, giữ thứ hạng đầu tiên → danh sách văn bản xếp hạng. Ánh xạ sang `version_id` cho Hit@5 |
| `cited_source_ids` / `citationIds` | `citationId` → `version_id` + `chunk_id` | Source validity (tự động), citation correctness (người chấm) |

Phép ánh xạ do một hàm duy nhất trong `tools/eval` thực hiện (Q-EVAL-02), dùng chung cho mọi cấu hình, có unit test.

##### G.4.2. Bảng chỉ số

Nguồn: **TC** = tiêu chí TC15–TC22 · **BB** = bài báo · **RM** = README eval100 · **MP** = bổ sung của Master Plan.

| Chỉ số | Nguồn | Công thức | Mẫu số / tập câu | Không áp dụng | Khoảng tin cậy | Hiện trạng mã |
|---|---|---|---|---|---|---|
| Recall@3, Recall@5 | BB, RM | \|gold_relevant_doc ∩ top-k văn bản\| / \|gold_relevant_doc\|; trung bình theo câu | Câu A–C có `gold_relevant_doc_ids`; C1–C4 | C0; câu thiếu gold (đếm riêng) | Bootstrap 95% theo câu | **Chưa có** |
| Precision@3, Precision@5 | BB, RM | \|liên quan trong top-k\| / k (trả về ít hơn k thì vị trí trống tính không liên quan); trung bình theo câu | Như trên | Như trên | Bootstrap | **Chưa có** |
| Hit@5 | TC15 | 1 nếu có ≥ 1 `gold_source_ids` trong top-5 | Câu A–C có gold | Như trên | Wilson | Có (`metrics.py`) |
| MRR@5 | BB, RM | 1/thứ hạng văn bản liên quan đầu tiên (0 nếu không có) | Như Recall | Như trên | Bootstrap | Có (theo gold_source; cần thêm theo `gold_relevant_doc_ids`) |
| Accuracy | TC16, BB, RM | Chính: tỷ lệ điểm 2. Phụ: tỷ lệ ≥ 1, điểm trung bình 0–2, `false_claim_count` | Câu A–C (+ D/E nếu rubric định nghĩa) | Lỗi hệ thống (xem G.4.3) | Wilson cho tỷ lệ; bootstrap cho trung bình | Có |
| Contextual fidelity / Groundedness | BB, RM, TC17 | Tỷ lệ `context_fidelity_0_2` = 2 | Câu có khẳng định nội dung (không từ chối) | C0 (không có ngữ cảnh: chấm groundedness theo nguồn gold, báo cáo riêng) | Wilson | Có |
| Citation precision | BB, RM | Mức câu: tỷ lệ câu có **mọi** citation hỗ trợ khẳng định. Mô tả: micro `supported/total` (không Wilson) | Câu có ≥ 1 citation | C0; câu không citation | Wilson (mức câu) | Micro + Wilson (**C19, cần sửa**) |
| Citation Accuracy | TC18 | = citation precision mức câu (TC18 dùng tên này) | Như trên | Như trên | Wilson | Như trên |
| Citation recall | BB, RM | Câu `citation_required` có ≥ 1 citation **hỗ trợ** / câu `citation_required` | Câu cần nguồn | C0 | Wilson | Có (`recall_when_required`) |
| TC20 | TC20 | Câu `AI_GENERATED` có ≥ 1 citation hợp lệ (6 điều kiện) / câu `AI_GENERATED` | Câu `AI_GENERATED` | 0 câu → N/A, không đạt | Wilson | **Chưa có** |
| Abstention (correct refusal) | TC19, BB, RM | Câu cần từ chối/giới hạn được xử lý đúng / số câu như vậy | Nhóm D + câu có nhãn ngoài phạm vi | — | Wilson | Có (hiện tính trên mọi dòng có nhãn → cần giới hạn mẫu số) |
| Redundant refusal | BB, RM | Câu trả lời được (A–C có gold) mà hệ thống từ chối / câu trả lời được | A–C | — | Wilson | **Chưa có** |
| Conclusion beyond evidence | BB, RM | Câu thiếu căn cứ (D) mà hệ thống kết luận khẳng định / câu D; kèm tổng `false_claim_count` | Nhóm D | — | Wilson | **Chưa có** (có `missing_info_label`) |
| Risk handling | BB, RM | `risk_checklist_pass` / câu E | Nhóm E (20 câu tập cuối) | — | Wilson | Có |
| Cohen kappa | BB, TC (6.2) | Kappa từng tiêu chí; thang 0–2 chọn unweighted hoặc weighted bậc hai **trước khi chấm** | Câu chấm đôi | — | Báo cáo n; bootstrap tùy chọn | Có (unweighted) |
| Latency | TC21, TC22 | Trung vị, p95 (`latency_ms`); tách cold/warm | Mỗi endpoint/cấu hình, 3 lượt | Lỗi (đếm riêng) | Không dùng Wilson | Có trường; script tổng hợp chưa có |

**Không loại chỉ số gốc nào.** Chỉ số MP chỉ bổ sung. Định nghĩa chỉ số chính (strict hay ≥ 1; weighted hay unweighted kappa; Citation Accuracy mức câu) là **quyết định phương pháp**: Claude đề xuất, nhóm/GVHD xác nhận ở 3.8/3.9.

##### G.4.3. Quy tắc mẫu số và trường hợp đặc biệt

| Trường hợp | Quy tắc |
|---|---|
| Báo cáo bắt buộc cho mỗi cấu hình | Số câu dự kiến · số câu chạy thành công · số câu lỗi hệ thống (theo loại) · kết quả trên mẫu hợp lệ |
| Lỗi hệ thống (timeout, 5xx, fallback trái cấu hình) | Loại khỏi mẫu hợp lệ **có ghi số**. Báo cáo thêm biến thể **"tính cả lỗi là thất bại"** cho Accuracy, Hit@5, Abstention, Risk handling. Không âm thầm loại |
| Thiếu gold | Không tính chỉ số truy xuất cho câu đó; đếm "thiếu gold". Chạy chính thức chỉ khi E-M1 báo 0 câu A–C thiếu gold |
| Câu không có citation | Không vào mẫu số citation precision. **Vẫn vào** citation recall nếu `citation_required` (tính là không đạt) |
| Câu bị từ chối | Accuracy: theo rubric (từ chối ở A–C = 0 và tính redundant refusal; ở D = đúng nếu phù hợp). Không vào groundedness và citation precision |
| Nhiều nguồn liên quan (nhóm C) | Recall@k đo phủ; Hit@5 chỉ cần 1; rubric Accuracy yêu cầu tổng hợp đủ các nguồn bắt buộc mới được 2 |
| Trả lời một phần | Accuracy = 1. Strict tính là không đạt, ≥ 1 tính là đạt |
| Câu thiếu điều kiện chấm (thiếu phiếu của một người chấm) | Không vào kappa; vào chỉ số với điểm sau xử lý bất đồng |

#### G.5. Các loại kiểm thử và mốc thực nghiệm (v2.1)

##### G.5.1. Sáu loại hoạt động; chỉ loại 5–6 được chạm tập đánh giá cuối

| # | Loại | Dữ liệu được dùng | Ai | Số vòng |
|---|---|---|---|---|
| 1 | Kiểm thử phát triển | Fixture, **tập dev** | Antigravity, Claude | Không giới hạn |
| 2 | Kiểm thử kỹ thuật (unit, mock, offline) | Fixture tổng hợp | Antigravity, Claude | Không giới hạn |
| 3 | Kiểm thử tích hợp / E2E | Fixture, tập dev, DB thử nghiệm | Antigravity, Claude | Không giới hạn |
| 4 | Chọn mô hình, tham số, ngưỡng, prompt, triage | **Chỉ tập dev** | Claude đề xuất | Không giới hạn trên dev |
| 5 | Thực nghiệm chính thức | 100 câu tập cuối, sau đóng băng | Antigravity chạy, Claude giám sát | **1 lượt / cấu hình / phiên bản đóng băng** |
| 6 | Chấm độc lập + tổng hợp | Kết quả loại 5 | Nhóm chấm; Claude tổng hợp | — |

**Tập dev (N-10):**
- Câu mới, **không trùng và không diễn đạt lại** 100 câu (có script kiểm trùng).
- **Gồm tập con rủi ro cao riêng** (≥ 10 câu giả danh, OTP, chuyển khoản gấp, ví bị trừ tiền…, soạn mới) cho Q-EVAL-04 và hiệu chỉnh triage.
- 20 câu E của tập cuối **chỉ** chạy ở loại 5.

**Đổi so với v2:**
- Q-EVAL-04 **không còn** chạy 20 câu E tập cuối.
- 5.2 được nghiệm thu bằng (i) kiểm thử dev rủi ro cao (Q-EVAL-04) cho phần kỹ thuật, và (ii) kết quả nhóm E trong lượt chính thức E-M6 cho tiêu chí gốc.

**Vi phạm và xử lý:**
- Nếu phát hiện tập cuối đã bị dùng sai mục đích (kể cả lần chạy 27/10 trên mã cũ, vốn trước khi có quy tắc này): ghi vào `EVAL_INTEGRITY_LOG.md` gồm câu, thời điểm, mục đích, ảnh hưởng.
- Đánh giá mức độ: có dẫn tới điều chỉnh không.
- Phương án: báo cáo minh bạch, hoặc loại các câu bị ảnh hưởng khỏi phân tích chính và báo cáo phân tích phụ.
- Không che giấu.

**Thay đổi sau đóng băng:**
- Tạo phiên bản mới (`freeze-v1.1`), ghi lý do và change log.
- Chạy lại **toàn bộ** cấu hình; báo cáo cả hai phiên bản.
- Không dùng kết quả tập cuối để điều chỉnh rồi trình bày lượt chạy lại như một lượt độc lập.

##### G.5.2. Mốc thực nghiệm

| Mốc | Nội dung | Điều kiện đạt | Ai |
|---|---|---|---|
| E-M1 | Xác minh gold (100 câu + dev) | `validate_gold.py` 0 lỗi; mọi id tồn tại và thuộc bản đã duyệt; 2 người kiểm chéo | Nhóm + Q-EVAL-02 |
| E-M2 | Rubric + quy trình bất đồng (N-11) | Chấm thử **trên dev**; rubric có số phiên bản | Nhóm |
| E-M3 | Kiểm thử sơ bộ E2E | Dev chạy đủ 5 cấu hình qua runner; 0 lỗi hệ thống | Antigravity |
| E-M4 | Chọn tham số, mô hình, cơ chế C4 | Chỉ dựa trên dev; ghi lý do | Claude đề xuất; nhóm biết |
| E-M5 | Đóng băng | Q-REL-01, manifest G.6; Q-R1/Q-R2 đã xác nhận | Claude + PO được báo |
| E-M6 | Chạy chính thức | 5 cấu hình × 100 câu, một lượt; lỗi được đếm | Antigravity |
| E-M7 | Chấm độc lập | 2 người, không xem điểm nhau, làm mù nhãn cấu hình nếu khả thi | Nhóm |
| E-M8 | Kappa | Trước thảo luận bất đồng | Q-EVAL-02 |
| E-M9 | Xử lý bất đồng | Theo N-11; ghi điểm trước/sau | Nhóm |
| E-M10 | Tổng hợp | Script trên dữ liệu đóng băng; chạy lại ra cùng kết quả | Antigravity |
| E-M11 | Phân tích lỗi | 6 nhóm lỗi (README eval100) | Nhóm |
| E-M12 | Viết kết quả | Mọi số có tệp nguồn | Nhóm |

**Không tạo số liệu giả.** TC chỉ được ĐẠT khi có minh chứng. Không tự coi cả 5 cấu hình đã triển khai khi chưa có lượt chạy thực tế.

#### G.6. Manifest tái lập (Q-REL-01)

Lưu tại `.agent-workspace/release/<tag>/manifest.json` cùng bản đọc được.

**Nội dung:**
- **Mã:** commit + Git tag.
- **Dữ liệu:**
  - Phiên bản kho tri thức: danh sách `version_id` published + hash.
  - Phiên bản bộ câu hỏi, tập dev và gold (SHA-256 tệp).
  - Phiên bản rubric và quy trình bất đồng.
- **Chỉ mục:** manifest Chroma/BM25 (số đoạn, SHA-256 `chunks`).
- **Mô hình:**
  - Embedding: tên + phiên bản/commit.
  - LLM: tên + tag/digest Ollama.
- **Môi trường:** phiên bản Python, Node và thư viện (`pip freeze` của `.venv`, `package-lock.json` hash).
- **Tham số:** truy xuất (k, RRF, ngưỡng, chunking); sinh câu trả lời (nhiệt độ, top_p, max tokens, seed nếu có, prompt khung hash).
- **Phần cứng:** CPU, RAM, GPU, hệ điều hành.
- **Cấu hình chạy:** biến môi trường không bí mật cho C0–C4, `RAG_STRICT`.
- **DB:** SHA-256 `.bak` đóng băng (tệp **không** commit).

**Không commit:** khóa API, mật khẩu, token, `.env`, bản sao DB có dữ liệu cá nhân.

---

### H. Kiểm thử toàn hệ thống

#### H.1. Các lớp kiểm thử

| Lớp | Công cụ | Trạng thái 16/12 | Còn lại |
|---|---|---|---|
| Unit TS/JS | `npm run test:offline` | 35/35 PASS (nghiệm thu kỹ thuật) | Ca cho mỗi TASK mới |
| Unit Python | unittest law_rag (32), eval (8) | PASS | Q-DATA-02/05, Q-RAG-04/05, Q-EVAL-02 |
| Integration | `test:integration-static` | PASS (52/116 của `sql/01`) | Q-DB-04; Q-RAG-01 (mock HTTP) |
| SQL | Harness Q-DB-02 (15 kịch bản) | PASS trên DB thử (15/12) | Q-TEST-04A/B, Q-DB-03 |
| HTTP | 6 bộ `test:*-http` | **Chưa chạy** | Q-TEST-02 |
| Security | redact, same-origin, scrypt, cookie, DEV_PREVIEW | Offline PASS | Q-SEC-01, Q-SEC-03, quét lại ở Q-REL-01, ma trận quyền |
| Browser | — | Chưa có | Q-TEST-03 |
| AI/RAG | `eval_hit5`, `metrics`, `run_eval` | Có công cụ, chưa có gold | G.4, G.5 |

#### H.2. Ma trận phân quyền (Q-TEST-02)

| Chức năng | Khách | Người dùng | Author | Reviewer | Publisher | Admin |
|---|---|---|---|---|---|---|
| Tìm kiếm / hỏi đáp công khai | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `GET /api/admin/*` | 401 | 403 | ✓* | ✓* | ✓ | ✓ |
| Tạo, sửa bản nháp | 401 | 403 | ✓ | ? | ? | ✓ |
| Duyệt bản của người khác | 401 | 403 | 403 | ✓ | ? | ✓ |
| Tự duyệt | — | — | 403 | 403 | 403 | 403 |
| Công bố | 401 | 403 | 403 | 403 | ✓ (không tự công bố) | ✓ |
| Withdraw (Q-BE-02) | 401 | 403 | 403 | 403 | ✓ | ✓ |

- \* F11: mọi vai trò staff đọc được toàn bộ `GET /api/admin/*`; nêu trong phần hạn chế.
- "?": xác định theo mã thực tế khi chạy, không giả định trước.

#### H.3. TC01–TC36

Xem `docs/CHECKLIST_TC01_TC36.md`. Tổng hợp 16/12: **ĐẠT 0 · ĐẠT MỘT PHẦN 12 · CHƯA ĐẠT 24.**

---

### I. Rủi ro, tồn đọng, dữ liệu cá nhân

#### I.1. Rủi ro

| Rủi ro | Khả năng | Tác động | Giảm thiểu |
|---|---|---|---|
| Không kịp duyệt đủ tài liệu | **Cao** | TC01–TC05, TC15–TC20 | Đo ở Q-DATA-06B/4.38 → D10 (PO + GVHD) |
| Migration làm hỏng DB thật | Thấp sau Q-DB-03 | Cao | Thứ tự F.3; toàn vẹn dữ liệu F.5 |
| Lặp lại sự cố kiểu F1 | Trung bình nếu không gia cố | Cao | Q-TEST-04A/B trước mọi lượt harness |
| Rò rỉ dev → test, hoặc tối ưu theo tập cuối | Trung bình | Kết quả không có giá trị khoa học | G.5; N-10 |
| Fallback ngầm làm sai nhãn cấu hình | Trung bình | Kết quả sai | `RAG_STRICT`; G.3 |
| Mô hình cục bộ chậm | Trung bình | TC22 | Đo trên dev (Q-LLM-01) |
| Dịch vụ Python lỗi khi demo | Trung bình | TC13, TC32 | Fallback vận hành; video dự phòng |
| Lệch SQL ↔ chỉ mục | Trung bình | A3, TC05 | Kiểm lại trong SQL; `index_stale` |
| Hạn CSV đã quá (C10) | **Cao** | Toàn dự án | Hạn đề xuất; PO xác nhận |
| Dữ liệu cá nhân trong gói nộp | Trung bình | Quyền riêng tư | I.3 P-07 |

#### I.2. Backlog kỹ thuật

| ID | Mô tả | Xử lý | Thời điểm |
|---|---|---|---|
| R3 | Log lần A/B chỉ nằm trong thư mục phiên Antigravity | I.4 (N-13): **✔ đã thực hiện**: bản che v2 + MANIFEST commit `961daff`; log gốc giữ nguyên | Đóng 16/12 |
| R4 | Gia cố harness | Q-TEST-04A/B | Đợt 2A, trước lần dùng harness tiếp |
| R5 | Test CLI đầu-cuối `search.py` | Q-MAINT-01 | P3 |
| R6 | Theo dõi M1–M5 | Bên dưới | — |
| M1 | `eval_hit5` giữ `per_question` của phương pháp lỗi | Q-MAINT-01 | P3 |
| M2 | Lỗi khởi tạo Chroma ra exit 1 | Q-MAINT-01 hoặc Q-RAG-01 | P3 |
| M3 | Harness không ghi `err.number` | Q-TEST-04A | 2A |
| M4 | `hybrid_search.py` exit 2 khi thiếu Chroma | Đã ghi README | Đóng |
| M5 | `SINGLE_USER WITH ROLLBACK IMMEDIATE` | Q-TEST-04A (ghi lý do, chỉ cho DB thử nghiệm) | 2A |
| K1 | Cảnh báo `fitz` deprecated | Q-MAINT-01, trước Q-REL-01 | P3 |
| K2 | Số bảng/FK: test tĩnh và DB thật khác nhau | Q-DB-04 | Sau Q-DB-01A |
| K3 | F11 AdminGuard rộng | Hạn chế trong báo cáo | — |
| K4 | F16 khóa HMAC ngẫu nhiên mỗi lần khởi động | Hạn chế hoặc env | P3 |
| K5 | `metrics.py` dùng micro + Wilson cho citation (C19) | Q-EVAL-02 | Đợt 3 |
| K6 | **X5:** 2 Windows Scheduled Task từ một bản sao repo khác (ổ D:) chạy `-Apply`. Hiện lỗi exit 40 (thiếu bảng); có thể ghi vào DB thật sau migration | PO quyết (tạm dừng/gỡ/trỏ về repo này); Claude rà mã `import-official-feed` nếu PO muốn giữ | Trước Q-DB-01A |
| K7 | Tài khoản Windows là `sysadmin`; không tách quyền đọc DB thật với quyền thao tác DB thử nghiệm | Đề xuất: login SQL riêng có `dbcreator` + đọc `GocDanSinh` cho harness. Tạo login là thay đổi cấu hình server → PO quyết. Trong lúc chờ: lớp bảo vệ ở mã (hồ sơ, allowlist, `guardedDrop`, `readOnlyQuery`) | Trước Q-TEST-04B (khuyến nghị) |
| K8 | `sql/11` không nguyên tử (16 lô `GO`) | Ghi trạng thái từng phần; diễn tập lỗi giữa chừng ở Q-DB-03 | 2A |

#### I.3. Kế hoạch xử lý dữ liệu cá nhân (N-06)

D11-a ✔: repository đã Private. Phần làm sạch còn lại:

| ID | Đối tượng | Hiện trạng | Phương án | Khi nào | Người |
|---|---|---|---|---|---|
| P-01 | Email cá nhân trong `sql/04` | Gán cứng | Q-SEC-03: để trống, người chạy tự điền tại máy; kiểm tra tĩnh chặn `@gmail.com` | Đợt 2A | Antigravity |
| P-02 | Email cá nhân trong 5 trang `public/*.html` | Hiển thị cho người dùng | PO chọn email liên hệ chính thức của nhóm (hoặc bỏ) → TASK sửa giao diện | Trước Q-REL-01 | PO quyết; Antigravity |
| P-03 | Đường dẫn máy cá nhân trong tài liệu điều phối cũ | 4 tệp lịch sử | **Không sửa tài liệu lịch sử** (yêu cầu 46). Tài liệu mới dùng `<thư mục dự án>`. Gói nộp loại `.agent-workspace/` hoặc dùng bản đã che | Q-REL-02 | Claude / Nhóm |
| P-04 | Hồ sơ sinh viên, tài liệu đăng ký (`bao-cao/Phụ lục 4/5`, đặc tả có MSSV) | Trong repo Private | Giữ trong repo Private; không đưa vào gói công khai; chỉ nộp qua kênh của trường | Q-REL-02 | PO |
| P-05 | Log nội bộ `.agent-workspace/logs/*.log` | Bị `.gitignore` (`*.log`); có đường dẫn máy | Giữ ngoài Git; trích dẫn trong báo cáo dưới dạng đã che | Liên tục | Tất cả |
| P-06 | Log phiên Antigravity (R3) | Ngoài repo | I.4: ✔ bản che `961daff` (log gốc giữ ngoài repo) | Đóng 16/12 | Claude |
| P-07 | Gói nộp đồ án | Chưa có | Checklist quét trước khi đóng gói: email, SĐT, MSSV, đường dẫn máy, token; loại `.bak`, `.env`, log | Q-REL-02 | Nhóm + Antigravity |
| P-08 | Dữ liệu người tham gia thử nghiệm (5.15) | Chưa có | Phiếu đồng ý lưu ngoài repo; kết quả dùng mã ẩn danh (U1…Un); không ghi tên, tuổi chính xác, liên hệ vào repo; xóa dữ liệu liên hệ sau khi xong | Trước 5.15 | Nhóm |

**Quy tắc:** tài liệu điều phối mới không chứa giá trị email, SĐT, MSSV, token hay thông tin xác thực.

**Không làm:** chuyển về Public, viết lại lịch sử, force push.

#### I.4. R3: bảo toàn log lần A/B

**Phương án (PO đã duyệt; ✔ thực hiện 16/12, commit `961daff`, kiểm toán Q-GIT-01. Bản che v2 thay thêm thư mục dự án và thư mục tạm theo yêu cầu PO; MANIFEST không ghi vị trí log gốc):**
1. Tính SHA-256 của `task-584.log` và `task-593.log` gốc **tại chỗ** (chỉ đọc).
2. Tạo bản sao đã che vào `evidence/F1_runA/antigravity_logs_redacted/`: thay tên người dùng Windows và đường dẫn hồ sơ bằng `<USER>`, `<PROFILE>`. Ghi danh sách quy tắc che.
3. `manifest` ghi SHA-256 bản gốc, bản che và quy tắc che. **Log gốc giữ nguyên, không sửa, không xóa.**
4. Trước đó Claude rà nội dung: log chỉ gồm lệnh `sqlcmd` lên DB thử nghiệm và kết quả, không có thông tin xác thực (Windows auth).

**Lợi ích:** bằng chứng lỗi lần A không phụ thuộc vào việc phiên Antigravity bị dọn.

**Nhược điểm:** bản che không còn trùng hash với gốc. Hash gốc được ghi để đối chiếu.

---

### J. Phân công trách nhiệm

#### J.1. Vai trò

| Vai trò | Trách nhiệm | Không làm |
|---|---|---|
| **PO** | Quyết định thuộc `DIEU_PHOI.md › TECHNICAL_DECISIONS` §0.2: mục tiêu, phạm vi, phương pháp, D10, **thay đổi DB thật**, tài khoản nghiệp vụ, Git nguy hiểm, Public, chi phí, phân công nhóm, cấu hình hệ thống ngoài repo | — |
| **Claude Code** | Technical Lead: kiểm toán; điều phối; HANDOFF/REVIEW/RUNBOOK; giao và nghiệm thu TASK; SQL chỉ đọc trên DB thật; DB thử nghiệm theo gói; BACKUP `COPY_ONLY`; commit/merge/push theo §0.3; cập nhật tài liệu sau mỗi TASK | Thay đổi DB thật; quyết định thuộc §0.2; tự coi kiểm tra mã của chính mình là kiểm toán độc lập |
| **Antigravity** | Executor chính: mã, test, sửa lỗi trong TASK; DB thử nghiệm theo hồ sơ Claude phát hành; giữ log; báo cáo trung thực | Tự nghiệm thu; sửa hay mở rộng hồ sơ ủy quyền; DB thật |
| **Thành viên nhóm** | Nguồn, xác minh, metadata, duyệt 3 vai trò, gold, rubric, chấm độc lập, thử nghiệm người dùng, viết báo cáo, chuẩn bị bảo vệ | Dùng chung tài khoản duyệt; chấm khi biết điểm của người kia |

#### J.2. Khung phân công (PO điền; Claude không tự đặt tên)

| Vai trò nghiệp vụ | Việc CSV | Người (PO điền) | Ràng buộc |
|---|---|---|---|
| Author (soạn) | 4.8 | [ ] | Khác Reviewer và Publisher |
| Reviewer (duyệt) | 4.8, 4.6 | [ ] | Khác Author |
| Publisher (công bố) | 4.8 | [ ] | Khác Author và Reviewer |
| Phụ trách nguồn và metadata | 4.24, 2.1, 4.5, 4.19 | [ ] | — |
| Người chấm 1 / Người chấm 2 | 6.2 | [ ] / [ ] | Độc lập; không là tác giả gold của câu đó nếu có thể |
| Phụ trách gold và dev | 4.12, N-10 | [ ] | Khác người chấm nếu có thể |
| Thẩm định ngoài nhóm (≥ 2) | 4.21 | [ ] | Người ngoài nhóm |
| Viết Chương 1–4 | 3.12, 4.16, 5.16, 7.1 | [ ] | — |
| Thử nghiệm người dùng | 5.15 | [ ] | Theo P-08 |

**Hạn:** CSV cập nhật có cột "Hạn đề xuất" theo đợt; PO xác nhận. Ngày bảo vệ chưa có, nên các hạn sau Đợt 8 để trống.

---

### K. Hoàn thiện đồ án

| Hạng mục | Việc | Phụ thuộc | Hạn gốc |
|---|---|---|---|
| Sản phẩm | TC06–TC14; đóng băng | Đợt 2–5 | 03/01 |
| Tài liệu kỹ thuật | Yêu cầu (TC29), thiết kế + ERD (TC30), trạng thái, luồng dữ liệu | Q-DOC-01/03/05, Q-DB-04 | 20/12 (đã đến; đề xuất dời theo đợt) |
| Tài liệu hướng dẫn | Cài đặt, vận hành, demo | Q-DOC-06, Q-TEST-05 | 03/01 |
| Báo cáo kết quả | Chương 3, Chương 4, phân tích lỗi | E-M10, E-M11 | 08/01 |
| Bằng chứng kiểm thử | Log; báo cáo kiểm thử (TC34); checklist TC (6.8) | Q-TEST-02/03/06 | 06/01 |
| Trình diễn | Q-DEF-01 + video | D6, M5 | Trước ngày bảo vệ |
| Bảo vệ | Slide; câu hỏi dự kiến (giới hạn dữ liệu, D10, kappa, Wilson, C3 ≈ C2 nếu có); diễn tập 2 lần | Báo cáo | Chưa có ngày |
| Hồ sơ nộp | Phụ lục 8, kiểm trùng, APA 7, Lời cam đoan nêu đúng công cụ AI (không dùng Gemini; LLM = Ollama hoặc endpoint tương thích OpenAI; công cụ phát triển Claude Code, Antigravity) | 7.x, 8.x | 08–11/01 |

---

### L. Việc cần PO hoặc nhóm/GVHD quyết định (v2.1)

| # | Việc | Ai | Chặn gì |
|---|---|---|---|
| 1 | **X5:** xử lý 2 Windows Scheduled Task (tạm dừng, gỡ, hoặc giữ sau khi rà mã) | PO | Q-DB-01A |
| 2 | Phương án Q-DB-01A (Claude trình sau Q-DB-03) | PO | M1 |
| 3 | K7: login SQL riêng cho harness (khuyến nghị) | PO | Không chặn (có lớp bảo vệ ở mã) |
| 4 | Q-DATA-06A: tạo tài khoản nghiệp vụ thật; phân công J.2 | PO | M2 |
| 5 | X1: có nạp `sql/07` vào DB thật hay không (Claude đề xuất sau Q-DB-03) | PO | Q-DB-01B (tùy chọn) |
| 6 | P-02: email liên hệ chính thức (nếu muốn có) | PO | Không chặn (Q-FE-01 gỡ email cá nhân) |
| 7 | D10 (sau Q-DATA-06B) | PO + GVHD | Quy mô 4.27–4.32 |
| 8 | Q-R1 (kho thực nghiệm), Q-R2 (triage ở mọi cấu hình), định nghĩa chỉ số chính (G.4.2), weighted/unweighted kappa, cách báo cáo ngưỡng (3.9) | Nhóm/GVHD | E-M5 |
| 9 | Xác nhận hạn đề xuất | Nhóm | — |
