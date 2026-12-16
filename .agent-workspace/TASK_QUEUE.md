# TASK_QUEUE — Hàng đợi TASK

- **Cập nhật:** 16/12/2026 (Q-DOC-04 v2.1), baseline lịch sử `b234d96`.
- **Nguồn chuẩn của danh sách TASK:** `PROJECT_IMPLEMENTATION_MASTER_PLAN.md` mục D. Tệp này theo dõi trạng thái; Claude cập nhật sau mỗi lần giao hoặc nghiệm thu.
- **Cơ chế:** quản trị theo mục tiêu, phạm vi, mốc nghiệm thu (`TECHNICAL_DECISIONS.md` §0). Claude giao, nghiệm thu, quản lý Git; PO giữ quyết định §0.2.
- **Đợt 2A:** **ĐANG TRIỂN KHAI.** Q-TEST-04A đã giao ngày 16/12 (`HANDOFF_Q-TEST-04.md` §11).

**Quy tắc chung:**
- Chỉ sửa tệp trong HANDOFF.
- Không cài gói; không đổi schema DB thật; không sửa `bao-cao/`.
- Duy trì baseline: offline ≥ 35/35 · tsc 0 · Law RAG ≥ 32 · Evaluation ≥ 8.
- Báo cáo gồm: tệp đã đổi · lệnh + dòng tổng kết nguyên văn · việc chưa làm · điểm cần quyết định.
- SQL trên DB thử nghiệm: theo hồ sơ ủy quyền từng lượt do Claude phát hành.
- Thay đổi DB thật: chỉ PO. BACKUP `COPY_ONLY` theo runbook: Claude.
- **Antigravity không tự nghiệm thu.**

## 1. TASK lịch sử (đã hoàn thành, đã merge `74f6521`)

| TASK | Commit | Review | Ghi chú |
|---|---|---|---|
| Q-RAG-02 | `cdaee06` | ĐẠT (REVIEW_DOT1) | |
| Q-DOC-02 | `7d3e38a` | ĐẠT | G3 để sau |
| Q-BE-03 | `2c31cb8` | ĐẠT | Chức năng live chờ Q-DB-01A |
| Q-SEC-02 | `14278b6` | ĐẠT | |
| Q-EVAL-01 | `eda6981` | ĐẠT | G4, G5 ghi nhận; C19 → Q-EVAL-02 |
| Q-RAG-03 | `85b3f24` | ĐẠT | |
| Q-DB-02 | `b71c55f` | ĐẠT (REVIEW_DOT1B) | F1 (quy trình harness) đã giải trình và được chấp nhận |
| Q-FIX-01 | `02122af` | ĐẠT (G1) | |
| Q-FIX-01b | `4189ad5` | ĐẠT 7/7 (REVIEW_Q-FIX-01B) | |

## 2. TASK quản trị (Claude / PO)

| TASK | Trạng thái |
|---|---|
| Q-GOV-01 (D1–D11, cơ chế phân quyền) | ✔ v2.1, 16/12; D10 còn mở |
| Q-GOV-02 | Phần quyền truy cập ✔ (Private). Phần làm sạch: backlog P-01…P-08 |
| Q-DOC-04 | ✔ v2.1 commit làm mốc trước Đợt 2A (xem `GIT_LOG_DIEU_PHOI.md`) |
| Q-DOC-01 | Khung checklist v2.1; cập nhật sau mỗi TASK |
| R3 | Claude thực hiện (bảo toàn log A/B) — xem mục 6 |
| Khảo sát D5 | Claude, chỉ đọc — xem mục 6 |

## 3. Đợt 2A (`PLAN_DOT2A.md`)

| Luồng | TASK | Tiên quyết | Ai quyết | Trạng thái |
|---|---|---|---|---|
| L1 DB | Q-TEST-04A | — | Claude giao + nghiệm thu | **ĐÃ GIAO 16/12**, chờ Antigravity báo cáo |
| L1 DB | Q-TEST-04B | 04A nghiệm thu | Claude (hồ sơ lượt chạy, gói PO) | Chờ 04A |
| L1 DB | Q-DB-03 | 04B nghiệm thu | Claude (BACKUP COPY_ONLY + hồ sơ) | Chờ 04B |
| L1 DB | Q-DB-01A | Q-DB-03 + **X5 (PO)** | **PO** chấp thuận phương án | Chờ |
| L1 DB | Q-DB-04 (M1) | Q-DB-01A | Claude | Chờ |
| L2 | Q-BE-04 → Q-BE-05 | D4 ✅ | Claude | Đủ điều kiện; HANDOFF sẽ phát hành tiếp theo |
| L3 | Q-DATA-05 → Q-DATA-02 → Q-RAG-04 | — | Claude | Đủ điều kiện; HANDOFF sẽ phát hành tiếp theo |
| L4 | Q-SEC-03; Q-FE-01 | — | Claude | Đủ điều kiện; HANDOFF sẽ phát hành tiếp theo |

**Quy tắc giao song song:**
- Mỗi luồng một nhánh `dot2a/<task>`; merge tuần tự sau nghiệm thu.
- Claude phát hành HANDOFF cho L2–L4 khi người vận hành Antigravity sẵn sàng nhận thêm việc. Với một phiên Antigravity, giao tuần tự theo ưu tiên: 04A → Q-SEC-03 → Q-BE-04 → Q-DATA-05.

## 4. Đợt 2B và sau (chi tiết ở Master Plan D.2–D.4)

| Đợt | TASK |
|---|---|
| 2B | Q-DATA-06A (PO), Q-DATA-06B, Q-DB-01B `sql/07` (PO, X1, tùy chọn), **Q-BE-02 (M2)**, Q-DATA-07, Q-TEST-02 vòng 1, Q-SEC-01, Q-EVAL-05 (thiết kế) |
| 3 | Q-RAG-05, Q-RAG-01, Q-RAG-06, Q-EVAL-02, Q-DATA-03, Q-DATA-09 |
| 4 | Q-LLM-01, Q-EVAL-04 (**tập dev** rủi ro cao), Q-EVAL-05, Q-FE-02, Q-BE-06, Q-TEST-03 |
| 5 | Q-TEST-02 (đủ), Q-TEST-03 → Q-REL-01 (đóng băng); Q-DOC-06 |
| 6–8 | Trên bản đóng băng: Q-EVAL-03, Q-TEST-06, Q-TEST-05; sau đó Q-REL-02, Q-DEF-01 |
| Bất kỳ lúc nào (P2–P3) | Q-DOC-03, Q-DOC-05, Q-DATA-01, Q-DATA-04, Q-DATA-08, Q-MAINT-01 |

## 5. Việc của nhóm (không giao Antigravity)

Danh sách đầy đủ ở Master Plan E.6 và J.2:
- 4.24, 2.1, 4.5/4.19, 4.6, 4.12 + N-10, 4.21, 3.8 + N-11, 3.12, 4.16, 2.2, 4.38.
- Thu thập 4.27–4.32 theo D10.
- Toàn bộ giai đoạn 7–8.
- 1.1, 2.3, 3.1, 3.2, 3.9, 3.13, 5.15.

## 6. Việc Claude tự thực hiện trong quyền

| Việc | Trạng thái |
|---|---|
| Truy vấn SQL chỉ đọc xác minh môi trường | ✔ 16/12 (kết quả ở Master Plan F.4, X5) |
| R3: SHA-256 + bản che log A/B | Xem `evidence/F1_runA/antigravity_logs_redacted/MANIFEST.md` nếu đã tạo |
| Khảo sát D5 (phần cứng, Ollama) | ✔ 16/12: RAM ~24 GB, CPU i5-12500H, GPU tích hợp Iris Xe (không có CUDA); Ollama 0.40.22 với 1 mô hình `llama3.2:3b`. Ứng viên và đo đạc ở Q-LLM-01 trên dev |
