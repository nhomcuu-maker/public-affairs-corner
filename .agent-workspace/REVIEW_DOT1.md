# REVIEW_DOT1 — Technical Lead review nhánh `dot1-ky-thuat`

Ngày 15/12/2026 · Phạm vi: `main` (`58a372d`) .. `dot1-ky-thuat` (`eda6981`), 6 commit, 27 tệp.

## Kiểm chứng độc lập (Claude chạy lại trên nhánh)

| Lệnh | Kết quả |
|---|---|
| `npm run test:offline` | 34/34 suites PASSED |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `unittest discover -s tools/law_rag` | Ran 14 tests, OK |
| `unittest discover -s tools/eval` | Ran 8 tests, OK |
| `git ls-files \| grep .pyc` | 0 tệp; 9 tệp vẫn còn trên đĩa |
| `wilson_ci(85,100)` | (0.7672, 0.9069) |

Báo cáo của Antigravity khớp với kết quả chạy lại. Có 8 tệp `.pyc` thay vì 3 như lúc kiểm toán, vì commit `dbe7f94` ("1") của Project Owner đã thêm 5 tệp. Antigravity xử lý đúng.

## Kết luận từng TASK

| TASK | Kết luận | Ghi chú |
|---|---|---|
| Q-RAG-02 | **ĐẠT** | |
| Q-DOC-02 | **ĐẠT, có góp ý nhỏ** | G3 |
| Q-BE-03 | **ĐẠT về mã, CHƯA ĐƯỢC MERGE** | B1 |
| Q-SEC-02 | **ĐẠT** | Test thật sự khởi tạo guard, không chỉ kiểm tĩnh |
| Q-RAG-03 | **ĐẠT, cần sửa 1 điểm** | G1 |
| Q-EVAL-01 | **ĐẠT** | G4, G5 ghi nhận, chưa cần sửa |

## Vấn đề chặn merge

**B1 — Q-BE-03 sẽ gây lỗi ghi DB.** Antigravity đã phát hiện và báo đúng. `sql/10` dòng 27 và `sql/11` dòng 145 có ràng buộc `CK_assistant_feedback_status`, chỉ cho phép 4 trạng thái. Trước Q-BE-03, mọi trạng thái lạ bị ép về `INSUFFICIENT_EVIDENCE` nên INSERT luôn hợp lệ. Sau Q-BE-03, phản hồi cho câu trả lời `SAFETY_GUIDANCE`, `NEEDS_CLARIFICATION`, `OUT_OF_SCOPE` hoặc `UNKNOWN` sẽ vi phạm CHECK, dẫn đến **lỗi 500 trên mọi DB đã có bảng này**. Đây là lỗi mới do thay đổi gây ra.
→ Xử lý bằng **Q-DB-02** (bên dưới). Merge cả nhánh sau khi Q-DB-02 đạt.

## Góp ý cần sửa trước khi merge

**G1 — Nuốt lỗi Chroma** (`hybrid_search.py` `DenseChromaRetriever.search`, `search.py`): khối `except Exception: return []` / `return` biến mọi lỗi (sai tên collection, chỉ mục hỏng, lỗi phiên bản chromadb) thành "không có kết quả". Khi đo Hit@5, lỗi này cho ra 0% mà không có thông báo gì, làm sai số liệu Chương 4. Chroma không ném lỗi khi bộ lọc `where` không khớp đoạn nào, nên khối try/except này không cần thiết.
→ Bỏ try/except, hoặc in loại lỗi ra stderr rồi ném lại. Thêm 1 test: retriever giả ném lỗi thì lỗi phải lan ra ngoài.

**G2 — Hướng dẫn dựng chỉ mục cho kết quả rỗng mà không giải thích.** Ví dụ `bm25_search.py` / `hybrid_search.py` trong `README.md` và `docs/CAI_DAT_RAG_GOC_DAN_SINH.md` mặc định `--only-verified`. Với dữ liệu hiện tại, người làm theo sẽ nhận kết quả rỗng và tưởng hệ thống hỏng.
→ Thêm một câu giải thích, kèm ví dụ `--no-only-verified` để xem đoạn chưa duyệt (ghi rõ "chỉ để kiểm tra, không dùng trả lời").

## Góp ý không chặn

- **G3**: README ghi "52 bảng, 116 khóa ngoại" theo đặc tả. Số thực tế cần chốt ở Q-DB-01 (DB thật 54 bảng/118 FK; script có 60 bảng). Sửa sau Q-DB-01.
- **G4**: `metrics.py` đọc gold từ `gold_chunk_ids` hoặc `gold_relevant_doc_ids`, trong khi `questions_100` dùng cột `gold_source_ids`. Khi nhóm làm 4.12 cần chốt gold ở **cấp đoạn hay cấp văn bản**, để cùng cấp với `retrieved_top5_ids`. Nếu lệch cấp, Hit@5 sẽ sai.
- **G5**: Mẫu số của Abstention là mọi dòng có `missing_info_label`. Định nghĩa chuẩn phụ thuộc rubric 3.8 (chỉ tính câu nhóm D, hay cả B?). Chỉnh khi rubric xong.

## TASK bổ sung giao Antigravity (Đợt 1b, trên cùng nhánh `dot1-ky-thuat`)

### Q-DB-02 · Mở rộng ràng buộc trạng thái phản hồi (chỉ tạo script, KHÔNG chạy)
- Được sửa: tạo `sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql`; sửa định nghĩa CHECK trong `sql/10` dòng 27 và `sql/11` dòng 145 (cho cài mới); thêm bước 7 vào mục thứ tự SQL trong `README.md` và `docs/README_BAT_DAU.md`.
- Việc: script 12 chạy lại nhiều lần được. Nếu bảng chưa tồn tại thì in thông báo và thoát. Nếu đã tồn tại thì DROP rồi ADD lại `CK_assistant_feedback_status` với đủ 8 giá trị, lấy đúng danh sách `ALLOWED_ANSWER_STATUSES`, bọc trong transaction. Không xóa hay sửa dữ liệu.
- Nghiệm thu: test offline đối chiếu danh sách trong CHECK của cả 3 tệp SQL với `ALLOWED_ANSWER_STATUSES` (đọc tĩnh); test:offline vẫn PASS. **Không kết nối DB.**

### Q-FIX-01 · Sửa G1 và G2
- Được sửa: `tools/law_rag/hybrid_search.py`, `tools/law_rag/search.py`, `tools/law_rag/test_search.py`, `README.md`, `docs/CAI_DAT_RAG_GOC_DAN_SINH.md`.
- Nghiệm thu: test mới cho G1 PASS; 4 lệnh kiểm tra vẫn PASS.

## Sau khi Đợt 1b đạt

Merge `dot1-ky-thuat` vào `main` (Project Owner quyết). Q-DB-01 (Đợt 2) sẽ chạy thêm `sql/12` sau `sql/11`, với điều kiện D3 được duyệt.
