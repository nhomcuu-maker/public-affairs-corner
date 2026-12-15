# HANDOFF — Đợt 1 cho Antigravity

Người giao: Claude Code (Technical Lead) · Phê duyệt: Project Owner, 15/12/2026 · Commit gốc: `d66288f`

> Dán toàn bộ phần "PROMPT" bên dưới vào Antigravity. Khi Antigravity báo xong, gửi báo cáo của nó cho Claude để review diff.

---

## PROMPT

Bạn là Engineering Executor của dự án GocDanSinh (`C:\Users\vothi\OneDrive\Desktop\GocDanSinh`). Technical Lead đã kiểm toán dự án; ngữ cảnh dùng chung nằm trong `.agent-workspace/`.

**Đọc trước (bắt buộc, chỉ những tệp này):**
1. `.agent-workspace/PROJECT_MASTER_CONTEXT.md` — kiến trúc thực tế, quy tắc làm việc.
2. `.agent-workspace/TASK_QUEUE.md` — mục "Quy tắc chung" và 6 TASK của **Đợt 1**: Q-RAG-02, Q-BE-03, Q-SEC-02, Q-DOC-02, Q-EVAL-01, Q-RAG-03. Mỗi TASK đã ghi: tệp được đọc, tệp được sửa, việc cần làm, tiêu chí nghiệm thu.
3. `.agent-workspace/AUDIT_EVIDENCE.md` — chỉ khi TASK nhắc tới mã E-xx.

Không đọc lại toàn bộ dự án. Chỉ mở thêm tệp ngoài danh sách khi bắt buộc, và nêu lý do trong báo cáo.

**Thứ tự thực hiện (để tránh hai TASK sửa cùng tệp):**
1. Q-RAG-02 → rồi mới Q-DOC-02 (cả hai sửa `README.md`).
2. Q-RAG-03 → rồi mới Q-EVAL-01 (Q-EVAL-01 dùng lại logic `eval_hit5.py` mà Q-RAG-03 sửa).
3. Q-BE-03 và Q-SEC-02 độc lập, làm lúc nào cũng được.

**Git:**
- Tạo nhánh `dot1-ky-thuat` từ `main`. Mỗi TASK một commit, message bắt đầu bằng mã TASK (ví dụ `Q-RAG-02: ...`).
- Không push, không merge, không sửa lịch sử.
- Không commit `.env`, `data/law_rag/chroma/`, `.venv/`, `dist/`.

**Cấm trong Đợt 1:**
- Không đọc, sửa hoặc in nội dung `.env`.
- Không cài gói npm/pip mới. Q-RAG-02 chỉ ghi vào requirements các gói **đã có sẵn** trong `.venv`.
- Không chạy script SQL, không kết nối ghi vào DB, không chạy `test:*-http`.
- Không sửa `bao-cao/`, `.agent-workspace/` (trừ thư mục `logs/`), `sql/`.
- Không chạy lại `pipeline.py collect/process/index` trên dữ liệu thật.
- Không mở rộng phạm vi. Gặp điểm cần quyết định thì dừng TASK đó, ghi vào báo cáo, làm TASK khác.

**Kiểm tra trước khi báo cáo (chạy sau TASK cuối cùng, và sau mỗi TASK chạm vào `src/`):**
```
npm run test:offline
npx tsc --noEmit -p tsconfig.json
.venv\Scripts\python -m unittest discover -s tools/law_rag -p "test_*.py"
.venv\Scripts\python -m unittest discover -s tools/eval -p "test_*.py"
```
Lưu log đầy đủ vào `.agent-workspace/logs/dot1_<tên-lệnh>.log`.

**Mẫu báo cáo (mỗi TASK một mục):**
```
### <Mã TASK> — XONG | MỘT PHẦN | DỪNG
- Commit: <hash>
- Tệp đã đổi: <danh sách>
- Tiêu chí nghiệm thu: <từng tiêu chí → ĐẠT/CHƯA, kèm lệnh + dòng kết quả nguyên văn>
- Chưa làm / lỗi còn lại:
- Cần quyết định:
```
Cuối báo cáo: dòng tổng kết nguyên văn của 4 lệnh kiểm tra, cùng `git log --oneline main..dot1-ky-thuat`.

Không ghi "đạt" nếu chưa chạy lệnh chứng minh.

---

## Ghi chú cho Technical Lead (review)

- Q-RAG-02: kiểm `git rm --cached` không xóa tệp trên đĩa; phiên bản ghi vào requirements phải đúng `rank-bm25==0.2.2`, `underthesea==9.5.0`.
- Q-BE-03: kiểm độ dài `answer_status` (NVARCHAR(32)) đủ cho mọi nhãn; không lưu thêm dữ liệu người dùng.
- Q-SEC-02: không được đụng `.env`; guard vẫn dùng `timingSafeEqual`.
- Q-EVAL-01: đối chiếu Wilson(85,100) ≈ 76,7–90,7% và ví dụ kappa tính tay.
- Q-RAG-03: `--only-verified` bật mặc định cho chế độ trả lời; với dữ liệu thật hiện tại (100% `verified=false`) kết quả sẽ rỗng. Đây là hành vi đúng. Cần ghi rõ trong `--help` và docstring của script (Q-RAG-03 không được sửa README).
