# TECHNICAL_DECISIONS

Cập nhật 15/12/2026. Trạng thái: ✅ đã phê duyệt · ⏳ chờ Project Owner · ❌ bác bỏ.

## Đã xác nhận (từ tài liệu dự án và mã hiện có)

| ID | Quyết định | Nguồn | Ảnh hưởng |
|---|---|---|---|
| A1 ✅ | Kế thừa nguyên mẫu NestJS + SQL Server + HTML tĩnh; không viết lại | Định hướng §2.4–2.5 | Mọi thay đổi là sửa/bổ sung |
| A2 ✅ | Ba vai trò soạn – duyệt – công bố, cấm tự duyệt/tự công bố, con người công bố cuối | Định hướng §1.1.4; `workflow.service.ts` | Không tự động publish dữ liệu AI/RSS |
| A3 ✅ | Công khai chỉ dùng nội dung published + nguồn đã xác minh còn hạn | `PUBLIC_VISIBILITY` | Mọi nhánh truy hồi mới phải tôn trọng điều kiện này |
| A4 ✅ | Phản hồi không lưu câu hỏi thô, câu trả lời, IP | Định hướng; `feedback.*` | Giữ khi sửa Q-BE-03 |
| A6 ✅ | Kế hoạch `IMPLEMENTATION_PLAN_PROPOSAL.md` được duyệt; giao Đợt 1 (6 TASK) cho Antigravity | Project Owner, 15/12/2026 | Đợt 2–3 vẫn chờ D1–D9 |
| A5 ✅ | Không tạo trích dẫn khi thiếu căn cứ; công khai không gọi mô hình khi không có nguồn đã xác minh | Định hướng §1.1.3; `assistant.service.ts:304` | Giữ trong mọi thay đổi |

## Đang chờ Project Owner

| ID | Câu hỏi | Phương án | Đề xuất của Technical Lead | Lý do / ảnh hưởng | Chặn TASK |
|---|---|---|---|---|---|
| D1 ⏳ | Tích hợp truy hồi vector/BM25 vào backend bằng cách nào? | (a) Dịch vụ Python HTTP cục bộ nhỏ (vd. `tools/law_rag/serve.py`, chỉ bind 127.0.0.1), NestJS gọi qua `fetch`, bật/tắt bằng biến môi trường; (b) NestJS gọi tiến trình con Python mỗi truy vấn; (c) bỏ Chroma, dùng SQL Server Full-Text + lưu embedding trong SQL | **(a)** | (a) tách rời, tải mô hình 1 lần, dễ đo C0–C4, không đổi schema; (b) chậm do nạp mô hình mỗi lần; (c) đổi kiến trúc lớn, rủi ro tiến độ. Cần thêm gói Python `fastapi/uvicorn` hoặc dùng `http.server` chuẩn (không gói mới) | Q-RAG-01, 4.17, 4.18, 6.x |
| D2 ⏳ | Nguồn sự thật của kho tri thức | (a) SQL là nguồn chuẩn; chỉ mục Chroma/BM25 được dựng lại từ phiên bản **published** trong SQL; (b) JSONL là nguồn chuẩn, SQL chỉ để quản trị | **(a)** | Giữ được A2/A3 và hồ sơ kiểm duyệt (TC04); cần script xuất SQL → chunks | Q-RAG-01, 4.7, 4.39 |
| D3 ⏳ | Áp `sql/07`, `sql/10`, `sql/11` vào DB `GocDanSinh` trên máy nhóm | Có / Không | **Có**, sau khi sao lưu `.bak` | Thay đổi schema (thêm 6 bảng, không xóa). Bắt buộc để feedback, RSS, liên kết chéo, test HTTP hoạt động | Q-DB-01, 5.8, 5.22, 4.35 |
| D4 ⏳ | Mô hình trạng thái trả lời | Giữ 6 mã + thêm `INSUFFICIENT_EVIDENCE` tách khỏi `RETRIEVAL_ONLY`; ánh xạ sang 4 trạng thái bài báo + "lỗi hệ thống" trong báo cáo | **Đồng ý phương án này** | Không phá API/test hiện có; đo được TC11/TC19 | Q-BE-04, 5.18, 3.5 |
| D5 ⏳ | Mô hình ngôn ngữ cho thực nghiệm | (a) Ollama cục bộ (tên mô hình cụ thể theo cấu hình máy); (b) nhà cung cấp từ xa tương thích OpenAI (cần API key, có phí, dữ liệu rời máy) | **(a)** cho thực nghiệm chính; ghi rõ tên + phiên bản mô hình | Riêng tư, tái lập, không phí. Lần chạy 27/10 với llama3.2:3b thất bại → cần kiểm cấu hình trước (5.19). Lưu ý: mã **không có** tích hợp Gemini riêng | 5.19, 6.1 |
| D6 ⏳ | Phương án trình diễn | Máy cục bộ / Render + SQL Server ngoài / GitHub Pages (chỉ tĩnh) | **Máy cục bộ** | Render free không có SQL Server; Pages không có backend | 5.23 |
| D7 ⏳ | Trang góp ý chung `phan-hoi.html` | (a) Triển khai `POST /api/feedback` + `/api/feedback/track` dùng bảng `site_feedback`; (b) gỡ trang khỏi điều hướng | **(b)** cho đồ án (ngoài TC; thu thập email/nội dung tự do làm tăng rủi ro dữ liệu cá nhân) | (a) tăng phạm vi + cần chính sách lưu trữ | Q-FE-01 |
| D8 ⏳ | Cấu hình `trust proxy` và cách khóa rate-limit | Thêm cấu hình qua biến môi trường `TRUST_PROXY` (mặc định tắt); không cài gói mới | **Đồng ý** | Sửa F8 không cần `@nestjs/throttler` | Q-SEC-01 |
| D9 ⏳ | Cập nhật CSV kế hoạch theo kết quả kiểm toán | Project Owner tự cập nhật / cho phép Claude tạo bản CSV mới bên cạnh (không ghi đè) | Project Owner quyết | Quy tắc: không sửa CSV gốc | — |
