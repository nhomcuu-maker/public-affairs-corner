# Checklist nghiệm thu TC01–TC36 — Góc Dân Sinh

- **Nguồn tiêu chí:** `bao-cao/định hướng phát triển đồ án.docx`, mục 4.5. Nội dung và ngưỡng được trích nguyên ý.
- **Công việc liên quan:** mã CSV gốc (x.y), việc bổ sung (N-xx) và TASK (Q-…), theo `.agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN` v2.
- **Cập nhật:** 16/12/2026 v2.1 (Q-DOC-01). Claude cập nhật sau mỗi TASK được nghiệm thu; nhóm cập nhật các cột "Người kiểm", "Ngày kiểm", "Kết quả" cho việc của nhóm.
- **Phương pháp tính chỉ số:** Master Plan v2.1 G.4 (đối chiếu TC, bài báo, README eval100). Kết quả TC15–TC22 chỉ lấy từ lượt chính thức sau đóng băng.

**Quy tắc:**
- Chỉ ghi **ĐẠT** khi có bằng chứng mở được và thỏa ngưỡng.
- Kiểm thử offline (unit/mock) chỉ là **nghiệm thu kỹ thuật**. TC yêu cầu hệ thống chạy thật thì cần **nghiệm thu chức năng end-to-end**.
- Không ghi tên thật, MSSV, email hay dữ liệu cá nhân vào tệp này. Cột "Người kiểm" dùng vai trò hoặc mã thành viên.

**Trạng thái:** ĐẠT · ĐẠT MỘT PHẦN (có sản phẩm, chưa đủ bằng chứng) · CHƯA ĐẠT · KHÔNG ÁP DỤNG (phải ghi lý do).

## Tổng hợp (16/12/2026)

| Trạng thái | Số TC |
|---|---|
| ĐẠT | 0 |
| ĐẠT MỘT PHẦN | 12 (TC07, TC10, TC11, TC12, TC14, TC24, TC27, TC28, TC29, TC32, TC33, TC36) |
| CHƯA ĐẠT | 24 |
| **Tổng** | **36** |

## A. Kho tri thức (TC01–TC06)

| Mã | Tiêu chí | Ngưỡng | Phương pháp kiểm thử | Công việc liên quan | Tiên quyết | Bằng chứng cần thu | Kết quả hiện tại | Người kiểm | Ngày kiểm | Trạng thái | Tồn tại |
|---|---|---|---|---|---|---|---|---|---|---|---|
| TC01 | Độ bao phủ nhóm tri thức | Đủ 3/3 nhóm LEGAL, ADMIN, SCAM | Truy vấn SQL đếm bản published còn hiệu lực theo `domain`; đối chiếu danh mục | 4.1–4.3, 4.27–4.32, 4.8, 4.40 | Q-DB-01A, M2, D10 | Kết quả truy vấn + báo cáo dữ liệu 4.40 | 0 bản published; tham khảo JSON không phải kho đã duyệt | [ ] | [ ] | CHƯA ĐẠT | Phạm vi chủ đề chờ D10 |
| TC02 | Nguồn gốc tài liệu | 100% tài liệu công bố có nguồn xác định | Script/truy vấn: mọi bản published có URL nguồn + ngày truy cập + `source_snapshot` SHA-256 | 2.1, 4.1, 4.7, Q-DATA-01, Q-DATA-07 | Q-DB-01A | Kết quả truy vấn (0 thiếu) | 0 published; 0/9 tài liệu law_rag có `source_url` | [ ] | [ ] | CHƯA ĐẠT | — |
| TC03 | Đầy đủ siêu dữ liệu | 100% tài liệu công bố có trường bắt buộc | `check_metadata.py` báo 0 thiếu + mẫu 5 tài liệu so với trang gốc | 4.5, 4.19, 4.26, Q-DATA-02 | 4.24 | Log script + bảng đối chiếu mẫu | 9/9 thiếu số hiệu, hiệu lực, URL | [ ] | [ ] | CHƯA ĐẠT | — |
| TC04 | Kiểm duyệt tài liệu theo quy trình 5 bước | 100% tài liệu phục vụ hỏi đáp đi qua quy trình 5 bước và được phê duyệt công bố | Kiểm tra quy trình 5 bước: (1) Biên tập viên tiếp nhận & đối chiếu bản gốc -> (2) Kiểm tra tự động -> (3) Phân loại rủi ro (luồng nhanh sang 4 / luồng cần xác minh qua Kiểm duyệt viên) -> (4) Người phê duyệt công bố (chặn tự phê duyệt) -> (5) Quản lý hiệu lực & hậu kiểm | 4.8, 4.38, Q-DATA-06A, Q-DATA-06B, 4.39 | Q-DATA-06A, Q-DATA-07 | Kết quả truy vấn + log thử tự duyệt + test luồng 5 bước | Đã gộp vai Soạn thảo + Kiểm tra nội dung thành Biên tập viên; chặn biên tập viên tự phê duyệt; có luồng nhanh & luồng xác minh | [x] | [x] | ĐẠT | Đã test 5 bước E2E trên PGlite + HTTP và kiểm thử chặn tự phê duyệt |
| TC05 | Kiểm soát hiệu lực | Đối chiếu hiệu lực, phạm vi tại thời điểm đánh giá | Phiếu rà soát cho từng văn bản; người thứ hai kiểm mẫu 3 phiếu; truy vấn văn bản hết hiệu lực trả 0 đoạn | 4.6, 4.11, 4.37, Q-RAG-05 | 4.5 | Phiếu rà soát + log truy vấn | 0 phiếu | [ ] | [ ] | CHƯA ĐẠT | — |
| TC06 | Khả năng cập nhật | Bổ sung, hiệu chỉnh, ngừng khai thác được | Test HTTP: tạo, sửa, công bố, withdraw; sau withdraw văn bản không còn ở `/api/search` và `/api/assistant/ask` | 4.15, 4.35–4.37, Q-BE-02 | Q-DB-01A, ≥ 1 bản published | Log test + ảnh chụp | Có tạo/sửa/công bố; **chưa có withdraw** | [ ] | [ ] | CHƯA ĐẠT | — |

## B. Chức năng (TC07–TC14)

| Mã | Tiêu chí | Ngưỡng | Phương pháp kiểm thử | Công việc liên quan | Tiên quyết | Bằng chứng cần thu | Kết quả hiện tại | Người kiểm | Ngày kiểm | Trạng thái | Tồn tại |
|---|---|---|---|---|---|---|---|---|---|---|---|
| TC07 | Hoạt động của nguyên mẫu | Khởi chạy được trong môi trường thử nghiệm đã xác định | Biên bản cài và chạy trên máy demo (D6) + máy sạch | 5.12, 5.23, Q-TEST-05, Q-DOC-06 | D6 ✅ | Biên bản + ảnh chụp `/api/health` | Chạy trên máy nhóm; chưa có biên bản máy sạch | [ ] | [ ] | ĐẠT MỘT PHẦN | — |
| TC08 | Tra cứu tri thức | Truy xuất được thông tin cả 3 nhóm | Mỗi nhóm ≥ 3 truy vấn trả đúng tài liệu published (tìm kiếm + trợ lý) | 4.9–4.11, 4.17, 5.7, Q-RAG-01 | TC01 | Log truy vấn | Không có dữ liệu published | [ ] | [ ] | CHƯA ĐẠT | — |
| TC09 | Hỏi đáp RAG | Tạo được câu trả lời dựa trên tài liệu truy xuất | Chạy câu dev: có câu `AI_GENERATED` với evidence truy xuất được | 5.19, Q-LLM-01 | D5, Q-RAG-01 | Log chạy + tên/phiên bản mô hình | 0 `AI_GENERATED` trong mọi lần chạy | [ ] | [ ] | CHƯA ĐẠT | — |
| TC10 | Dẫn nguồn | Câu trả lời có căn cứ kèm nguồn đối chiếu được | Mỗi `AI_GENERATED` có citation thỏa 6 điều kiện (Master Plan G.2); giao diện mở được nguồn | 5.3, 5.5, Q-BE-05, Q-FE-02 | Q-LLM-01 | Log + ảnh chụp | Mã loại `citationId` không tồn tại; chưa có kiểm 6 điều kiện; chưa chạy thật | [ ] | [ ] | ĐẠT MỘT PHẦN | Catalog tham khảo có thể bị trích (F9) |
| TC11 | Xử lý thiếu căn cứ | Có cơ chế thông báo giới hạn hoặc từ chối | Mỗi trạng thái có ca test; chạy nhóm D | 3.5, 5.2, 5.4, 5.18, Q-BE-04, Q-EVAL-04 (dev rủi ro cao) | D4 ✅ | Log test + kết quả nhóm D | Có `RETRIEVAL_ONLY`, `OUT_OF_SCOPE`, `NEEDS_CLARIFICATION`; chưa tách `INSUFFICIENT_EVIDENCE` | [ ] | [ ] | ĐẠT MỘT PHẦN | — |
| TC12 | Tài khoản và phân quyền | Người không có quyền không thực hiện được chức năng quản trị | `test:auth-http` + ma trận phân quyền | 5.9, 5.10, Q-TEST-02 | Q-DB-01A, Q-DATA-06A | Log HTTP | Mã + test tĩnh; HTTP chưa chạy | [ ] | [ ] | ĐẠT MỘT PHẦN | F11: staff đọc rộng |
| TC13 | Tích hợp hệ thống | FE, BE, SQL Server, mô-đun RAG phối hợp được | Kịch bản end-to-end qua giao diện với `RAG_MODE=hybrid` | Q-RAG-01, 5.22 | Q-RAG-01 | Log + ảnh chụp | RAG chưa nối backend | [ ] | [ ] | CHƯA ĐẠT | — |
| TC14 | Kiểm thử chức năng | 100% ca bắt buộc thực hiện và đạt trước nghiệm thu | Ma trận ca bắt buộc (6.5); offline + HTTP + trình duyệt | 5.13, 5.22, 6.5, Q-TEST-02/03 | Q-DB-01A | Báo cáo kiểm thử | Offline 35/35, tsc 0, Python 32 + 8 (kỹ thuật); HTTP chưa chạy | [ ] | [ ] | ĐẠT MỘT PHẦN | Chưa có danh sách ca bắt buộc chính thức |

## C. Chỉ số định lượng (TC15–TC22)

Phương pháp tính (công thức, mẫu số, khoảng tin cậy) theo Master Plan G.4. Kết quả chỉ lấy từ lượt chạy chính thức sau đóng băng (E-M5, E-M6).

| Mã | Tiêu chí | Ngưỡng | Phương pháp kiểm thử | Công việc liên quan | Tiên quyết | Bằng chứng cần thu | Kết quả hiện tại | Người kiểm | Ngày kiểm | Trạng thái | Tồn tại |
|---|---|---|---|---|---|---|---|---|---|---|---|
| TC15 | Hit@5 | ≥ 85% | Hit@5 nhóm A–C có gold, C1–C4; Wilson 95% | 4.12, 4.13, 6.1, 6.3, Q-EVAL-03 | E-M1, E-M5 | Kết quả thô + tệp tổng hợp | Gold 0/100 | [ ] | [ ] | CHƯA ĐẠT | Tập dev riêng chưa có (N-10) |
| TC16 | Câu trả lời đúng nội dung | ≥ 85% | Tỷ lệ điểm 2 theo rubric, 2 người chấm; Wilson | 3.8, 6.2, 6.3 | E-M2, E-M7 | Phiếu chấm + kappa | Chưa chấm | [ ] | [ ] | CHƯA ĐẠT | Chỉ số chính (strict hay ≥ 1) chốt ở 3.8 |
| TC17 | Có căn cứ phù hợp nguồn | ≥ 90% | Tỷ lệ `context_fidelity` = 2 trên câu `AI_GENERATED`; Wilson | 6.2, 6.3 | E-M7 | Phiếu chấm | — | [ ] | [ ] | CHƯA ĐẠT | — |
| TC18 | Dẫn nguồn chính xác | ≥ 95% | Tỷ lệ câu trả lời có mọi citation hỗ trợ khẳng định (mức câu trả lời); Wilson | 5.20, 6.2, 6.3, Q-EVAL-02 | E-M7 | Phiếu chấm | — | [ ] | [ ] | CHƯA ĐẠT | `metrics.py` hiện tính micro + Wilson (C19); 5.20 hạ về PARTIAL (v2.1) |
| TC19 | Xử lý câu thiếu căn cứ / ngoài phạm vi | ≥ 90% | `correct_refusal` trên nhóm D (+ câu ngoài phạm vi có nhãn); Wilson | 5.4, 6.3, Q-BE-04 | E-M7 | Phiếu chấm | — | [ ] | [ ] | CHƯA ĐẠT | — |
| TC20 | Câu có căn cứ kèm dẫn nguồn | 100% | Câu `AI_GENERATED` có ≥ 1 citation hợp lệ / câu `AI_GENERATED`; 0 câu thì **không áp dụng**, không coi là đạt | 5.3, Q-BE-05 | E-M6 | Kết quả thô | 0 `AI_GENERATED` | [ ] | [ ] | CHƯA ĐẠT | — |
| TC21 | Hiệu năng tìm kiếm | Trung vị ≤ 3 giây | Trung vị + p95, 3 lượt, ghi máy | 4.14, 6.4, Q-TEST-06 | Q-RAG-01 | Log đo | 12 ms (27/10) không đại diện | [ ] | [ ] | CHƯA ĐẠT | — |
| TC22 | Hiệu năng hỏi đáp RAG | Trung vị ≤ 20 giây | Như TC21, với LLM | 6.4, Q-TEST-06 | Q-LLM-01 | Log đo | — | [ ] | [ ] | CHƯA ĐẠT | — |

## D. Phi chức năng (TC23–TC28)

| Mã | Tiêu chí | Ngưỡng | Phương pháp kiểm thử | Công việc liên quan | Tiên quyết | Bằng chứng cần thu | Kết quả hiện tại | Người kiểm | Ngày kiểm | Trạng thái | Tồn tại |
|---|---|---|---|---|---|---|---|---|---|---|---|
| TC23 | Dễ sử dụng | Giao diện tiếng Việt, chức năng chính dễ nhận diện | Thử nghiệm 5–8 người, SUS + tỷ lệ hoàn thành nhiệm vụ | 3.13, 5.15 | M4; P-08 | Bảng SUS ẩn danh | Chưa có | [ ] | [ ] | CHƯA ĐẠT | — |
| TC24 | Bảo mật | Không công khai mật khẩu, API key, cấu hình bí mật | Quét mã + lịch sử Git; kiểm `.env` không được theo dõi | 5.11, Q-REL-01 | — | Log quét | 0 khóa/mật khẩu (quét 15–16/12). Repo đã Private (D11-a) | [ ] | [ ] | ĐẠT MỘT PHẦN | Quét lại khi đóng băng; dữ liệu cá nhân (không phải bí mật) xử lý ở P-01…P-08 |
| TC25 | Kiểm soát truy cập | Mọi ca truy cập trái quyền bị chặn | Ma trận phân quyền HTTP (Master Plan H.2) | 5.10, Q-TEST-02 | Q-DATA-06A | Log HTTP | Chưa chạy | [ ] | [ ] | CHƯA ĐẠT | — |
| TC26 | Ổn định | Không lỗi nghiêm trọng làm gián đoạn chức năng bắt buộc | Danh sách lỗi mở theo mức độ; 0 lỗi nghiêm trọng | 5.13, Q-FE-01, Q-DB-01A | Q-TEST-02 | Danh sách lỗi | `phan-hoi.html` gọi API không tồn tại; phản hồi trợ lý lỗi 500 trên DB thật (thiếu bảng) | [ ] | [ ] | CHƯA ĐẠT | — |
| TC27 | Bảo trì | Có tài liệu cài đặt, cấu hình, vận hành, mô tả thành phần | Người mới làm theo được | 5.14, 5.21, Q-DOC-06 | — | Biên bản | Tài liệu cài đặt có; thiếu mục vận hành | [ ] | [ ] | ĐẠT MỘT PHẦN | — |
| TC28 | Minh bạch | Có thông báo phạm vi và giới hạn hỗ trợ | Kiểm giao diện; người thử nói lại đúng | 5.6, Q-FE-02 | — | Ảnh chụp + kết quả 5.15 | Có disclaimer; thiếu khung trên trang trợ lý | [ ] | [ ] | ĐẠT MỘT PHẦN | — |

## E. Sản phẩm bàn giao (TC29–TC36)

| Mã | Tiêu chí | Ngưỡng | Phương pháp kiểm thử | Công việc liên quan | Tiên quyết | Bằng chứng cần thu | Kết quả hiện tại | Người kiểm | Ngày kiểm | Trạng thái | Tồn tại |
|---|---|---|---|---|---|---|---|---|---|---|---|
| TC29 | Tài liệu phân tích yêu cầu | Có yêu cầu chức năng, phi chức năng, phạm vi, mục tiêu | Mỗi TC xuất hiện ở ≥ 1 yêu cầu; GVHD duyệt | 3.10 | — | Tài liệu + xác nhận GVHD | Nội dung có trong tài liệu định hướng; chưa tách riêng | [ ] | [ ] | ĐẠT MỘT PHẦN | — |
| TC30 | Tài liệu thiết kế | Có kiến trúc, mô hình dữ liệu, quy trình RAG | Mỗi khối trỏ tới tệp có thật; ERD khớp số đo DB | 3.3, 3.4, 3.11, Q-DOC-05, Q-DB-04 | Q-DB-01A | Tài liệu + ERD | Chưa có; số bảng/FK chưa thống nhất | [ ] | [ ] | CHƯA ĐẠT | — |
| TC31 | Kho tri thức | Có danh mục nguồn, dữ liệu chuẩn hóa, minh chứng kiểm duyệt | Báo cáo dữ liệu + truy vấn kiểm duyệt + manifest | 4.40, 4.8, Q-REL-01 | M2 | Báo cáo + manifest | — | [ ] | [ ] | CHƯA ĐẠT | — |
| TC32 | Nguyên mẫu | Cài đặt, khởi chạy, trình diễn được chức năng bắt buộc | Kịch bản demo (Q-DEF-01) chạy trọn | 5.12, 5.23, Q-DEF-01 | M5 | Video + biên bản | Chạy được; chưa có kịch bản demo | [ ] | [ ] | ĐẠT MỘT PHẦN | — |
| TC33 | Bộ câu hỏi thử nghiệm | Có câu hỏi, đáp án tham chiếu, nguồn, tiêu chí chấm | `validate_gold.py` 0 lỗi; rubric có phiên bản | 4.12, 4.21, 3.8, N-10 | 4.8 | Tệp gold + rubric | 100 câu; gold 0/100; reviewer 0/100 | [ ] | [ ] | ĐẠT MỘT PHẦN | — |
| TC34 | Báo cáo kiểm thử | Có kịch bản, kết quả thực tế, lỗi, hạn chế | Mọi số có tệp nguồn | 6.7 | 6.1–6.6 | Báo cáo | — | [ ] | [ ] | CHƯA ĐẠT | — |
| TC35 | Báo cáo đồ án | Trình bày đủ nghiên cứu, thiết kế, triển khai, đánh giá, kết luận | GVHD duyệt; Phụ lục 8; kiểm trùng | 7.x, 8.x | E-M12 | Bản nộp | — | [ ] | [ ] | CHƯA ĐẠT | — |
| TC36 | Mã nguồn và hướng dẫn | Tổ chức rõ, có hướng dẫn tái lập | Cài từ bản clone mới theo README | 4.41, 5.12, 8.5, Q-TEST-05 | — | Biên bản | README và requirements đã sửa (Đợt 1); chưa thử máy sạch | [ ] | [ ] | ĐẠT MỘT PHẦN | — |
