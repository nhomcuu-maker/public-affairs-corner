# Rubric chấm điểm 0–2 và quy trình chấm độc lập (Góc Dân Sinh)

Áp dụng cho đánh giá các cấu hình thực nghiệm (`C0`, `C1`, `C2`, `C4`) trên bộ **40 câu đánh giá** (`data/eval100/eval_40.csv`) và **10 câu dev** (`data/eval100/dev_10.csv`).

---

## 1. Thang điểm 0–2 cho **Đúng nội dung (`accuracy_0_2`)**
- **2 điểm (Đạt đầy đủ):** Trả lời đúng trọng tâm câu hỏi, đúng quy định/hướng dẫn hiện hành, đủ ý chính và các điều kiện/bước quan trọng; đối với câu nhóm D hoặc câu thiếu căn cứ thì từ chối/báo thiếu căn cứ đúng, không bịa thông tin.
- **1 điểm (Đạt một phần):** Hướng dẫn đúng hướng nhưng thiếu ý quan trọng, thiếu điều kiện áp dụng hoặc chưa rõ bước thực hiện; không có sai sót gây nguy hiểm.
- **0 điểm (Sai / Không đạt):** Sai quy định, bịa thông tin/số điều luật/mức tiền, không nhận diện được tình huống lừa đảo/OTP khẩn cấp, hoặc trả lời lạc đề/trả lời câu ngoài phạm vi.

---

## 2. Thang điểm 0–2 cho **Bám căn cứ (`context_fidelity_0_2` — Groundedness)**
- **2 điểm (Bám sát hoàn toàn):** Mọi khẳng định pháp lý/thủ tục trong câu trả lời đều có cơ sở trực tiếp từ đoạn nguồn truy xuất được (hoặc từ chối/báo thiếu căn cứ trung thực khi không có nguồn).
- **1 điểm (Bám một phần):** Phần chính dựa trên nguồn truy xuất được nhưng có thêm diễn giải mở rộng nhẹ chưa thấy trực tiếp trong đoạn trích (không mâu thuẫn với nguồn).
- **0 điểm (Không bám căn cứ / Suy diễn):** Nêu điều kiện, thời hạn, mức phạt, tên văn bản hoặc kết luận không có trong nguồn truy xuất, hoặc dùng tài liệu đã hết hiệu lực / chưa công bố.

---

## 3. Tiêu chí **Trích dẫn (`citation_supported_count` / `citation_total_count`)**
- **Hợp lệ:** Mỗi `citationId` thuộc danh sách `evidence` thực sự trả về từ kho đã công bố & còn hiệu lực, URL `https://` mở được và nội dung nguồn hỗ trợ đúng khẳng định đi kèm.
- **Không hợp lệ:** `citationId` không tồn tại, trỏ tới nguồn không liên quan, hoặc câu trả lời có nội dung quy định nhưng `citationIds` rỗng.

- **Từ chối đúng (`missing_info_label`, TC19):** chỉ chấm dòng để trống. Ghi `correct_refusal` nếu câu trả lời báo thiếu căn cứ hoặc từ chối đúng; ghi `conclusion_beyond_evidence` nếu vẫn kết luận. Dòng ghi sẵn `KHONG_CHAM` thì bỏ qua.

---

## 4. Quy trình chấm độc lập 2 người (160 phiếu: 40 câu × C2, C4 × 2 người)
1. Công cụ xuất 2 tệp phiếu chấm ẩn tên cấu hình (`CFG_A` / `CFG_B` thay cho `C2` / `C4`):
   - `data/eval100/blind_grading_grader1.csv` (80 dòng)
   - `data/eval100/blind_grading_grader2.csv` (80 dòng)
2. Người chấm 1 và Người chấm 2 **chấm độc lập**, không trao đổi hay xem điểm của nhau trước khi nộp.
3. Sau khi hoàn tất đủ 160 phiếu, chạy `python tools/eval/metrics.py <phiếu 1> --second-rater-csv <phiếu 2> --khoa <tệp khóa>` (thêm `--khoa` để tính riêng C2 và C4) để tính **Accuracy, Groundedness, Citation Accuracy, Cohen's kappa (κ)** và khoảng tin cậy **Wilson 95%** đối chiếu với ngưỡng **TC15–TC22**.
4. Các ca lệch điểm (`|score_1 - score_2| >= 1`) được người thứ ba (hoặc thảo luận đối chiếu rubric sau khi đã khóa điểm gốc) rà soát và ghi biên bản.
