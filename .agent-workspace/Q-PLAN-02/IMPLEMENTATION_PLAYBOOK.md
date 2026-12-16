# IMPLEMENTATION_PLAYBOOK — Sổ tay triển khai chi tiết 125 đầu việc (Q-PLAN-02)

- **Cập nhật:** 16/12/2026. Kế thừa Q-PLAN-01 (lịch cơ sở, phụ thuộc, mốc, quyết định). Không thay thế Master Plan.
- **Nguồn dữ liệu:** CSV gốc 109 dòng (`bao-cao/`, không sửa), CSV cập nhật 125 dòng, `PROJECT_DEPENDENCY_MATRIX.csv`, `PROJECT_RISK_REGISTER.csv`, `docs/CHECKLIST_TC01_TC36.md`, mã nguồn hiện tại.
- **Ký hiệu tệp:** `[✔ đã kiểm]` tồn tại trong repo ngày 16/12 · `[◇ sản phẩm dự kiến]` sẽ được tạo · `[NEEDS_VERIFICATION]` chưa xác minh được.
- **Ngày:** D+n = ngày làm việc kể từ T0 (PO nghiệm thu Q-PLAN-01). Ngày lịch: điền T0 vào các tệp Excel.
- **Nhóm thực hiện:** A Claude Code · B Antigravity · C PO · D Thành viên nhóm · E GVHD xác nhận · F Phối hợp nhiều bên.
- **Hướng dẫn không phải cấp quyền.** Thao tác có rủi ro chỉ làm khi điều kiện phê duyệt ghi trong mục đã thỏa.

## Mục lục

- [Phát hiện và mâu thuẫn](#phát-hiện-và-mâu-thuẫn)
- **Giai đoạn 1 — Khởi động**: [1.1](#11--xác-nhận-phạm-vi-mục-tiêu-theo-bản-định-hướng-và-đối-chiếu-phụ-lục-4-đã-đăng-ký) · [1.2](#12--lập-checklist-nghiệm-thu-tc01tc36-để-cả-nhóm-dùng-chung-mỗi-tc-một-dòng-minh-chứng-người-kiểm)
- **Giai đoạn 2 — Nguồn và tài liệu**: [2.1](#21--chốt-danh-mục-nguồn-cho-legal-admin-scam-tên-url-ngày-truy-cập-cơ-quan-ban-hành) · [2.2](#22--đọc-các-mục--trong-danh-mục-tham-khảo-và-đối-chiếu-bản-gốc-bổ-sung-mục-thiếu) · [2.3](#23--đọc-quyết-định-03qđ-xhnv-ttpc-shtt-hỏi-gvhd-kiểu-trích-dẫn-và-cách-sắp-abc)
- **Giai đoạn 3 — Phân tích, thiết kế, phương pháp**: [3.1](#31--rà-soát-đặc-tả-với-luật-hiện-hành-thay-nđ-132023-bằng-luật-912025qh15-và-nđ-3562025-xem-luật-ai) · [3.2](#32--đọc-arxiv-260918769-và-260523497-viết-ghi-chú-bài-của-nhóm-khác-gì) · [3.3](#33--vẽ-sơ-đồ-kiến-trúc-bốn-lớp-và-luồng-rag-năm-bước) · [3.4](#34--chốt-mô-hình-dữ-liệu-erd-theo-6-nhóm-bảng-52-bảng-116-khóa-ngoại-đối-chiếu-với-script-sql-thật) · [3.5](#35--chốt-bốn-trạng-thái-trả-lời-có-căn-cứ-hỏi-lại-từ-chối-có-căn-cứ-hướng-dẫn-an-toàn-và-điều-kiện-chuyển-trạng-thái) · [3.6](#36--chốt-tham-số-truy-xuất-độ-dài-đoạn-số-đoạn-lấy-k-trọng-số-bm25-và-vector-ngưỡng-thiếu-căn-cứ) · [3.7](#37--định-nghĩa-5-cấu-hình-thực-nghiệm-c0c4-khác-nhau-ở-đâu-và-nhãn-đo-cho-từng-chỉ-số) · [3.8](#38--viết-rubric-chấm-đúngmột-phầnsai-có-căn-cứ-dẫn-nguồn-đúng-xử-lý-đúng-câu-thiếu-căn-cứ) · [3.9](#39--quyết-định-cách-báo-cáo-ngưỡng-kèm-khoảng-wilson-95-tăng-số-câu-hay-nêu-là-mục-tiêu-hỏi-gvhd) · [3.10](#310--viết-tài-liệu-phân-tích-yêu-cầu-yêu-cầu-chức-năng-phi-chức-năng-phạm-vi-mục-tiêu) · [3.11](#311--viết-tài-liệu-thiết-kế-kiến-trúc-mô-hình-dữ-liệu-quy-trình-rag) · [3.12](#312--viết-nháp-chương-1-cơ-sở-lý-luận-và-tình-hình-nghiên-cứu-dùng-bảng-chương-1-ở-tab-tham-khảo) · [3.13](#313--lập-kế-hoạch-thử-nghiệm-người-dùng-chọn-58-người-nhiều-nhóm-tuổi-lấy-phiếu-đồng-ý)
- **Giai đoạn 4 — Dữ liệu và truy hồi**: [4.1](#41--thu-thập-văn-bản-legal-từ-nguồn-chính-thống-công-báo-vbplvn-tải-bản-gốc-ghi-url) · [4.2](#42--thu-thập-thủ-tục-admin-khu-vực-tphcm-từ-cổng-dịch-vụ-công-quốc-gia-và-csdl-thủ-tục-hành-chính) · [4.3](#43--thu-thập-nội-dung-scam-từ-nguồn-chính-thống-bộ-công-an-công-điện-29cđ-ttg-cẩm-nang-ghi-quy-tắc-không-gán-nhãn-cá-nhân) · [4.4](#44--trích-xuất-pdf-thành-văn-bản-chia-đoạn-tạo-chunksjsonl-toolslaw_rag) · [4.5](#45--gán-siêu-dữ-liệu-bắt-buộc-cho-từng-tài-liệu-nguồn-phiên-bản-hiệu-lực-phạm-vi-lĩnh-vực-địa-phương) · [4.6](#46--đối-chiếu-hiệu-lực-và-phạm-vi-áp-dụng-của-từng-văn-bản-với-nguồn-chính-thống) · [4.7](#47--tính-sha-256-cho-tệp-nguồn-nạp-file_asset-và-source_snapshot) · [4.8](#48--chạy-kiểm-duyệt-ba-vai-trò-cho-100-tài-liệu-dùng-hỏi-đáp-tác-giả-người-duyệt-người-công-bố-là-ba-người-khác-nhau) · [4.9](#49--lập-chỉ-mục-chromadb-bằng-mô-hình-nhúng-đa-ngôn-ngữ-đang-dùng-chỉ-đổi-mô-hình-nếu-hit5-sơ-bộ-không-đạt) · [4.10](#410--cài-truy-xuất-lai-bm25-và-vector-hợp-nhất-kết-quả) · [4.11](#411--lọc-theo-lĩnh-vực-địa-phương-và-hiệu-lực-khi-truy-xuất) · [4.12](#412--thẩm-định-và-điền-đáp-án-tham-chiếu-cho-100-câu-đã-soạn-gold_answer-gold_source_ids-nhãn-câu-thiếu-căn-cứ-dataeval100) · [4.13](#413--đo-hit5-sơ-bộ-trên-20-câu-chỉnh-tham-số-chỉ-dùng-câu-tách-khỏi-tập-đánh-giá-cuối) · [4.14](#414--đo-thời-gian-tìm-kiếm-trung-vị-phân-vị-95-ghi-cấu-hình-máy) · [4.15](#415--kiểm-thử-quản-trị-thêm-sửa-ngừng-khai-thác-một-tài-liệu) · [4.16](#416--viết-nháp-chương-2-phân-tích-yêu-cầu-thiết-kế-dựa-trên-tài-liệu-giai-đoạn-3) · [4.17](#417--nối-chỉ-mục-vector-chroma-minilm-vào-backend-hiện-searchpy-chạy-riêng-trợ-lý-chỉ-dùng-tìm-kiếm-từ-khóa) · [4.18](#418--thêm-nhánh-bm25-chuẩn-và-hợp-nhất-với-vector-bằng-rrf-ghi-rõ-là-cấu-hình-c2) · [4.19](#419--điền-doc_number-effective_from-source_url-cho-9-tài-liệu-law_rag-rồi-đưa-vào-kiểm-duyệt-sql) · [4.20](#420--lập-bảng-phủ-mỗi-câu-trong-100-câu-ứng-với-tài-liệu-đã-duyệt-trả-lời-được-bổ-sung-tài-liệu-cho-câu-còn-trống) · [4.21](#421--nhờ-ít-nhất-2-người-ngoài-nhóm-thẩm-định-và-bổ-sung-câu-hỏi-cho-bộ-100-câu) · [4.22](#422--vẽ-sơ-đồ-luồng-nạp-dữ-liệu-từ-nguồn-đến-chỉ-mục-và-lập-bảng-công-cụ-nào-làm-bước-nào) · [4.23](#423--ánh-xạ-10-chủ-đề-của-bộ-100-câu-với-taxonomy-của-pipeline-legal-admin-và-thêm-chủ-đề-còn-thiếu) · [4.24](#424--mở-từng-pdf-trong-datalaw_ragraw-xác-định-số-hiệu-loại-văn-bản-và-chủ-đề-loại-văn-bản-ngoài-10-chủ-đề-khỏi-chỉ-mục) · [4.25](#425--rà-và-bổ-sung-danh-sách-tên-miền-được-phép-kiểm-robotstxt-và-điều-khoản-sử-dụng-của-từng-nguồn) · [4.26](#426--mở-rộng-bản-ghi-tài-liệu-ngày-hết-hiệu-lực-trạng-thái-văn-bản-thay-thế-cơ-quan-ban-hành-kiểm-tệp-nạp-tay-có-đủ-ngày-truy-cập-và-sha-256) · [4.27](#427--nạp-dữ-liệu-nhóm-cư-trú-căn-cước-hộ-tịch-18-câu-của-bộ-100) · [4.28](#428--nạp-dữ-liệu-nhóm-bảo-hiểm-y-tế-và-bảo-hiểm-xã-hội-12-câu) · [4.29](#429--nạp-dữ-liệu-nhóm-lao-động-và-an-sinh-xã-hội-12-câu) · [4.30](#430--nạp-dữ-liệu-nhóm-đất-đai-và-xây-dựng-12-câu) · [4.31](#431--nạp-dữ-liệu-nhóm-giáo-dục-6-câu) · [4.32](#432--đối-chiếu-20-câu-an-toàn--phòng-chống-lừa-đảo-với-nguồn-cảnh-báo-chính-thức-và-bổ-sung-nguồn-còn-thiếu) · [4.33](#433--xử-lý-pdf-quét-ảnh-và-kiểm-chất-lượng-trích-xuất-văn-bản) · [4.34](#434--chia-đoạn-theo-điềukhoản-và-lưu-số-điều-khoản-trong-từng-đoạn-để-trích-dẫn-chính-xác) · [4.35](#435--nạp-metadata-rss-công-báo-vào-bảng-chờ-duyệt-lọc-theo-phạm-vi-và-tải-bản-gốc-từ-cdn-chính-phủ) · [4.36](#436--đặt-lịch-chạy-rss-định-kỳ-và-nhật-ký-chạy) · [4.37](#437--phát-hiện-văn-bản-bị-sửa-đổi-thay-thế-hoặc-bãi-bỏ-và-đưa-vào-danh-sách-cần-xem-lại-tc06) · [4.38](#438--phân-vai-author-reviewer-publisher-theo-chủ-đề-cho-4-người-và-đo-thời-gian-duyệt-thực-tế-trên-3-văn-bản-đầu) · [4.39](#439--chỉ-lập-chỉ-mục-và-truy-hồi-đoạn-của-văn-bản-đã-duyệt-verifiedtrue) · [4.40](#440--lập-báo-cáo-dữ-liệu-số-văn-bản-đoạn-nguồn-ngày-truy-cập-tỷ-lệ-đã-duyệt-theo-chủ-đề) · [4.41](#441--dọn-kho-mã-tìm-kiếm-thêm-rank-bm25-và-underthesea-vào-requirements-bỏ-__pycache__-khỏi-git-ghi-cách-dựng-lại-chroma-vào-readme) · [4.42](#442--viết-test-đơn-vị-cho-bm25_search-hybrid_search-eval_hit5-tách-từ-rrf-đọc-gold_chunk_ids-tính-hit5-và-mrr) · [4.43](#443--nhận-diện-và-đánh-dấu-đoạn-mẫu-biểu-tờ-khai-đơn-trống-khi-chia-đoạn-giảm-điểm-hoặc-loại-khỏi-kết-quả-hỏi-đáp)
- **Giai đoạn 5 — Hỏi đáp, giao diện, kiểm thử, phát hành**: [5.1](#51--hỏi-đáp-rag-kiểm-tra-độ-dài-đầu-vào-che-email-và-chuỗi-số-bí-mật-trước-khi-gửi-mô-hình) · [5.2](#52--phân-loại-khẩn-cấp-otp-ví-bị-trừ-tiền-giả-danh-cơ-quan-trả-safety_guidance-ngay) · [5.3](#53--sinh-câu-trả-lời-kèm-citationids-từ-chối-nếu-mã-trích-dẫn-không-tồn-tại) · [5.4](#54--hoàn-thiện-trạng-thái-hỏi-lại-và-từ-chối-do-thiếu-căn-cứ) · [5.5](#55--giao-diện-hiện-trích-dẫn-trạng-thái-hiệu-lực-nhãn-tài-liệu-chưa-kiểm-duyệt) · [5.6](#56--giao-diện-nêu-phạm-vi-thông-tin-và-giới-hạn-hỗ-trợ-của-hệ-thống) · [5.7](#57--hoàn-thiện-trang-3-lĩnh-vực-và-trang-tìm-kiếm-tìm-không-dấu-và-liên-kết-chéo) · [5.8](#58--phản-hồi-câu-trả-lời-biên-nhận-hmac-sha256-chống-gửi-trùng-không-lưu-câu-hỏi-thô-và-ip) · [5.9](#59--đăng-ký-đăng-nhập-băm-scrypt-cookie-httponly-và-samesitestrict) · [5.10](#510--kiểm-thử-truy-cập-trái-quyền-vào-trang-quản-trị-cho-từng-vai-trò-cấm-tự-duyệt-và-tự-công-bố) · [5.11](#511--rà-soát-mật-khẩu-api-key-cấu-hình-bí-mật-không-nằm-trong-mã-nguồn-hay-giao-diện) · [5.12](#512--cài-từ-đầu-trên-máy-sạch-và-chạy-đủ-frontend-backend-sql-server-mô-đun-rag) · [5.13](#513--chạy-bộ-kiểm-thử-tự-động-theo-ma-trận-testoffline-các-test-http-và-sửa-lỗi) · [5.14](#514--viết-tài-liệu-cài-đặt-cấu-hình-vận-hành-và-mô-tả-thành-phần) · [5.15](#515--chạy-thử-nghiệm-người-dùng-58-người-theo-kịch-bản-thu-sus) · [5.16](#516--viết-nháp-chương-3-dữ-liệu-triển-khai) · [5.17](#517--đóng-băng-phiên-bản-mã-nguồn-và-kho-tri-thức-trước-thực-nghiệm-gắn-nhãn-ghi-sha-256) · [5.18](#518--tách-trạng-thái-từ-chối-do-thiếu-căn-cứ-khỏi-retrieval_only-ánh-xạ-6-trạng-thái-hiện-có-về-4-trạng-thái-của-bài-báo) · [5.19](#519--bật-mô-hình-ollama-và-chạy-thử-20-câu-có-ai_generated-không-citationids-có-hợp-lệ-không) · [5.20](#520--viết-script-tính-hit5-accuracy-groundedness-citation-accuracy-abstention-khoảng-wilson-95-và-cohen-kappa-từ-kết-quả-chạy-và-phiếu-chấm) · [5.21](#521--sửa-readme-hai-liên-kết-tới-tệp-không-có-trong-docs-bao_cao_chuan_hoa_du_anmd-cap_nhat_giai_doan_1_tiep_nhan_tai_lieumd-thêm-tệp-hoặc-bỏ-liên-kết) · [5.22](#522--chạy-các-test-http-với-sql-server-thật-auth-knowledge-search-assistant-feedback-source-và-lưu-kết-quả) · [5.23](#523--chọn-cách-trình-diễn-bản-chạy-thử-máy-cục-bộ-render-hay-github-pages-và-ghi-vào-tài-liệu-cài-đặt)
- **Giai đoạn 6 — Thực nghiệm và đánh giá**: [6.1](#61--chạy-100-câu-với-5-cấu-hình-c0c4-run_eval-lưu-kết-quả-thô) · [6.2](#62--chấm-điểm-câu-trả-lời-theo-rubric-bởi-hai-người-độc-lập-tính-cohen-kappa) · [6.3](#63--tính-hit5-accuracy-groundedness-citation-accuracy-abstention-kèm-khoảng-wilson-95) · [6.4](#64--đo-thời-gian-trung-vị-tìm-kiếm-3-giây-và-hỏi-đáp-rag-20-giây) · [6.5](#65--kiểm-thử-chức-năng-100-ca-bắt-buộc-theo-ma-trận-kiểm-thử) · [6.6](#66--phân-tích-lỗi-phân-loại-các-câu-sai-theo-nguyên-nhân-truy-xuất-sinh-dữ-liệu-rubric) · [6.7](#67--viết-báo-cáo-kiểm-thử-kịch-bản-kết-quả-thực-tế-lỗi-phát-hiện-hạn-chế) · [6.8](#68--đối-chiếu-tc01tc36-đạt-hay-chưa-kèm-minh-chứng)
- **Giai đoạn 7 — Viết khóa luận**: [7.1](#71--viết-chương-4-kết-quả-và-phân-tích) · [7.2](#72--viết-kết-luận-hạn-chế-hướng-phát-triển) · [7.3](#73--sửa-chương-13-cho-khớp-với-kết-quả-thực-tế) · [7.4](#74--viết-mở-đầu-tóm-tắt-mục-lục-danh-mục-bảng-và-hình) · [7.5](#75--lập-danh-mục-tài-liệu-tham-khảo-theo-apa-7-phụ-lục-qđ-03-sắp-abc-theo-họ-tác-giả-đầu-tác-giả-việt-ghi-đủ-họ-tên-văn-bản-pháp-luật-theo-mẫu-mục-12) · [7.6](#76--viết-lời-cam-đoan-nêu-công-cụ-ai-đã-dùng-và-mục-đích) · [7.7](#77--gửi-bản-nháp-cho-gvhd-đọc) · [7.8](#78--kiểm-tra-trùng-lặp-bằng-hệ-thống-của-trường-qua-tài-khoản-được-cấp-gửi-bản-cho-thư-viện-kiểm-tra-và-xác-nhận-trước-khi-bảo-vệ) · [7.9](#79--rà-tỷ-lệ-trích-dẫn-và-tự-đạo-văn-nêu-bài-báo-km-rag-của-nhóm-trong-danh-mục-phần-dùng-lại-từ-công-trình-đã-công-bố-không-quá-30-phần-trích-từ-tác-phẩm-người-khác-không-quá-25) · [7.10](#710--viết-mục-hướng-phát-triển-về-dữ-liệu-ở-quy-mô-thực-tế-tự-động-thu-thập-duyệt-theo-mức-rủi-ro-phát-hiện-văn-bản-sửa-đổi-độ-trễ-cam-kết)
- **Giai đoạn 8 — Hoàn thiện và nộp**: [8.1](#81--sửa-theo-góp-ý-của-gvhd) · [8.2](#82--định-dạng-theo-phụ-lục-8-times-new-roman-13-giãn-dòng-1213-phần-chính-5070-trang) · [8.3](#83--kiểm-tra-trích-dẫn-trong-bài-khớp-hai-chiều-với-danh-mục-tham-khảo) · [8.4](#84--xuất-bản-word-và-pdf-mở-lại-kiểm-tra) · [8.5](#85--đóng-gói-mã-nguồn-tài-liệu-hướng-dẫn-kho-tri-thức-và-bộ-100-câu) · [8.6](#86--nộp-bản-cuối-gvhd-ký-xác-nhận) · [8.7](#87--nộp-bản-khóa-luận-cuối-cùng-giấy-và-pdf-cho-thư-viện-sau-khi-bảo-vệ-và-chỉnh-sửa-theo-hội-đồng)
- **Giai đoạn — — Bổ sung**: [N-01](#n-01--sao-lưu-và-diễn-tập-phục-hồi-db-trước-migration) · [N-02](#n-02--gia-cố-sql-harness-trước-lần-dùng-tiếp-f1-r4-m3-m5) · [N-03](#n-03--diễn-tập-migration-07101112-trên-bản-phục-hồi-dữ-liệu-thật-kịch-bản-an-toàn-cho-sql07-chưa-từng-chạy-và-sql11-mới-chạy-trên-db-tạo-mới) · [N-04](#n-04--xuất-phiên-bản-published-từ-sql--chunks--chỉ-mục-đồng-bộ-khi-công-bốwithdrawhết-hiệu-lựcthay-thế) · [N-05](#n-05--nạp-tài-liệu-law_rag-vào-quy-trình-sql-draft-idempotent-không-tự-publish) · [N-06](#n-06--làm-sạch-dữ-liệu-cá-nhân-trong-mã-tài-liệu-gói-nộp-p-01p-08-phần-quyền-truy-cập-đã-xong-theo-d11-a) · [N-07](#n-07--kịch-bản-demo-slide-video-dự-phòng-diễn-tập-bảo-vệ) · [N-08](#n-08--cập-nhật-tài-liệu-điều-phối-đã-lỗi-thời) · [N-09](#n-09--sửa-test-tĩnhtài-liệu-số-bảng-fk-sau-migration) · [N-10](#n-10--xây-tập-dev-20-câu-tách-biệt-khỏi-100-câu-đánh-giá-cuối-không-trùng-không-diễn-đạt-lại-có-gold) · [N-11](#n-11--quy-trình-chấm-độc-lập-và-xử-lý-bất-đồng-định-trước-khi-chấm) · [N-12](#n-12--đóng-gói-bằng-chứng-tái-lập-thực-nghiệm-manifest-q-rel-01) · [N-13](#n-13--bảo-toàn-log-lần-ab-của-antigravity-dưới-dạng-bản-đã-che-r3--chỉ-khi-po-duyệt) · [N-14](#n-14--bổ-sung-sửa-v21-kiểm-thử-và-hiệu-chỉnh-triage-trên-tập-dev-rủi-ro-cao-không-dùng-20-câu-e-tập-cuối) · [N-15](#n-15--bổ-sung-v21-kho-thực-nghiệm-đóng-băng-tách-biệt--runner-ngoại-tuyến-c0c4--test-chặn-api-công-khai) · [N-16](#n-16--bổ-sung-v21-kiểm-soát-2-windows-scheduled-task-ghi-db-từ-một-bản-sao-repo-khác-x5)

## Phát hiện và mâu thuẫn

Không sửa nguồn; mọi mục chờ PO quyết.

| Mã | Dòng | Phát hiện | Đề xuất xử lý | Trạng thái |
|---|---|---|---|---|
| F-01 | 4.19 | CSV gốc ghi "điền vào documents.jsonl" (sửa tay dữ liệu xử lý). | Điền MAU_03_METADATA; Antigravity nạp bằng công cụ Q-DATA-02 (giữ toàn vẹn dữ liệu, có kiểm). | Chờ PO duyệt cách làm |
| F-02 | 4.33 | CSV gốc đề xuất cài Tesseract OCR (phần mềm mới). | Ưu tiên tìm bản văn bản/Word trên vbpl.vn; chỉ cài OCR khi PO duyệt. | Chờ PO |
| F-03 | — | Đầu vào số 7, 8 (PO_DECISION_REGISTER.md, PROJECT_STATUS_SNAPSHOT.md) đã được gộp vào KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (Phần 10, Phụ lục A) theo yêu cầu PO 16/12. | Đọc từ hai mục đó; không tạo lại tệp. | Ghi nhận |
| F-04 | 1.2 | CSV gốc ghi "chưa có checklist TC", thực tế đã có `docs/CHECKLIST_TC01_TC36.md` (v2.1). | Hiện trạng ghi đúng thực tế; trạng thái dòng giữ NOT_STARTED theo CSV cập nhật (chờ cập nhật định kỳ). | Đề xuất PO cho Claude đổi sang PARTIAL ở lần đồng bộ sau |
| F-05 | 1.1 | CSV gốc ghi "Xong" nhưng repo chỉ có Phụ lục 4 dạng .docx chưa ký (đã kiểm 16/12). | Giữ NEEDS_VERIFICATION; PO cung cấp PDF ký (GV-04). | Chờ PO |
| F-06 | 3.4 | Đặc tả/test ghi 52 bảng/116 FK; DB thật đo được 54 bảng (K2). | Q-DB-04 cập nhật sau migration. | Đã có trong kế hoạch |
| F-07 | nhiều | Ở lịch có giới hạn 1 phiên Antigravity, một số nút có ngày bắt đầu kế hoạch muộn hơn "bắt đầu muộn nhất" tính theo CPM không giới hạn (chênh lệch đã có trong Q-PLAN-01). | Giữ nguyên lịch Q-PLAN-01; cột "Ngày bắt đầu muộn nhất" ghi rõ chênh lệch. | Ghi nhận |
| F-09 | 8.3 | Đồ thị Q-PLAN-01 xếp 8.3 vào WP-LIT (chỉ cần PO-00) nhưng việc đối chiếu trích dẫn hai chiều cần bản thảo các chương. | Giữ đồ thị; thêm điều kiện chờ cấp dòng WP-CHAP13 (không đổi lịch nút). | Ghi nhận |
| F-08 | 4.12, N-10 | Tệp kết quả `data/eval100/results_2026-10-27*` là lượt chạy cũ trên 100 câu cuối (RETRIEVAL_ONLY). | Không dùng các tệp này để chọn tham số/mô hình; tham số chỉ chọn trên dev. | Ghi nhận |

**Phát hiện Q-PLAN-01 chưa được duyệt (giữ trạng thái chờ quyết định):** C-11 (4.13 ghi "4.12 (gold tập dev)"; kế hoạch đọc là N-10); C-12 (3.10 cần thêm Q-DOC-05); C-13 (6.3 làm trong WP-SCORE); C-14 (5.3 hoàn thành ở Q-LLM-01); C-15 (tách WP-META); C-16 (25 dòng chưa có trong TASK_QUEUE); C-17 (tiên quyết bổ sung Q-REL-02).

## Giai đoạn 1 — Khởi động

### 1.1 — Xác nhận phạm vi, mục tiêu theo bản định hướng và đối chiếu Phụ lục 4 đã đăng ký

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NEEDS_VERIFICATION** (CSV gốc: Xong) · ưu tiên P1 |
| TASK/WP | GV-04 |
| Nhóm thực hiện | E |
| Chịu trách nhiệm chính | PO |
| Hỗ trợ | Thành viên nhóm |
| Kiểm tra | Claude Code |
| Phê duyệt | GVHD — GVHD xác nhận |
| Tiếp nhận | PO |
| Lịch (cơ sở) | bắt đầu D+0 · xong D+5 (nhanh D+2; phát sinh D+10) · bắt đầu muộn nhất D+48 |
| Thời lượng | 2/5/10 ngày LV (min/dự kiến/max của GV-04; KT 0, review 0, chờ PO/nhóm 5); giờ công dòng này: 0,5 |
| Hạn CSV gốc | 16/12/2026 |
| TC | TC35 |
| Có thể bắt đầu ngay | CÓ (sau T0) |

**1. Mục tiêu.** Xác nhận phạm vi, mục tiêu theo bản định hướng và đối chiếu Phụ lục 4 đã đăng ký. Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua GV-04.

**2. Hiện trạng thực tế.**

- Đã có: bao-cao/ chỉ có "Phụ lục 4_đky đatn.docx" (bản Word), không có bản quét có chữ ký.
- Chưa có: Bản PDF quét có chữ ký GVHD.
- Ghi nhận CSV gốc (15/12): Nhóm xác nhận đã có chữ ký GVHD (15/12); repo có bản Phụ lục 4.
- Tệp/module liên quan: bao-cao/Phụ lục 4_đky đatn.docx [✔ đã kiểm]
- Cần xác minh thêm: Trạng thái dòng NEEDS_VERIFICATION: bao-cao/ chỉ có "Phụ lục 4_đky đatn.docx" (bản Word), không có bản quét có chữ ký.

**3. Điều kiện bắt đầu.** Tiên quyết: PO-00; Phê duyệt: GVHD xác nhận; Công cụ/phần mềm: Trình đọc PDF; Word

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-00 — đã thỏa. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Đọc trước: `bao-cao/Phụ lục 4_đky đatn.docx`.
3. PO tìm bản quét PDF Phụ lục 4 có chữ ký GVHD (repo hiện chỉ có bản .docx chưa ký — đã kiểm 16/12).
4. Nếu có: lưu bản PDF vào thư mục hồ sơ nộp của nhóm (KHÔNG ghi đè tệp trong `bao-cao/`); ghi ngày ký vào cột "Kết quả thực tế".
5. Nếu chưa có: gửi GVHD theo mẫu GV-04 trong PO_ACTION_GUIDE để xin bản ký.
6. Gửi Claude: "1.1: đã có PDF ký ngày …" để Claude đổi NEEDS_VERIFICATION → DONE trong lần đồng bộ sau.
7. Kiểm tra trước khi bàn giao: GVHD xác nhận bằng văn bản/email.
8. Lưu sản phẩm: PDF Phụ lục 4 có chữ ký trong hồ sơ nộp. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho PO.

**5. Công cụ.** Trình đọc PDF; Word  
**Lệnh/prompt:** Prompt: CL-GV

**6. Kết quả đầu ra.** Bản đăng ký có chữ ký trong thư mục nộp.; PDF Phụ lục 4 có chữ ký trong hồ sơ nộp — người tiếp nhận: PO; việc tiếp theo dùng sản phẩm: WP-USER; WP-LIT.

**7. Kiểm tra và nghiệm thu.** Mở PDF, đối chiếu tên đề tài, GVHD và chữ ký khớp Phụ lục 4. | PASS khi (cấp TASK): GVHD xác nhận bằng văn bản/email.  
Minh chứng cần lưu: PDF Phụ lục 4 có chữ ký trong hồ sơ nộp. Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- GVHD chưa trả lời → nhắc lại sau 3 ngày làm việc.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: GVHD chưa trả lời → nhắc lại sau 3 ngày làm việc. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 1.1; matrix nút GV-04._

### 1.2 — Lập checklist nghiệm thu TC01–TC36 để cả nhóm dùng chung (mỗi TC một dòng: minh chứng, người kiểm)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | Q-DOC-01 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Claude Code |
| Hỗ trợ | Thành viên nhóm — Cập nhật checklist TC |
| Kiểm tra | Claude Code |
| Phê duyệt | PO — PO nghiệm thu |
| Tiếp nhận | PO |
| Lịch (cơ sở) | bắt đầu D+65 · xong D+67 (nhanh D+39; phát sinh D+116) · bắt đầu muộn nhất D+61 (bắt đầu kế hoạch D+65 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 1/2/3 ngày LV (min/dự kiến/max của Q-DOC-01; KT 1, review 1, chờ PO/nhóm 0); giờ công dòng này: 2 (Claude) + 1/tuần (nhóm) |
| Hạn CSV gốc | 16/12/2026 |
| TC | TC01–TC36 |
| Có thể bắt đầu ngay | CHƯA — chờ WP-SCORE |

**1. Mục tiêu.** Lập checklist nghiệm thu TC01–TC36 để cả nhóm dùng chung (mỗi TC một dòng: minh chứng, người kiểm). Đáp ứng TC01 (Độ bao phủ nhóm tri thức), TC02 (Nguồn gốc tài liệu), TC03 (Đầy đủ siêu dữ liệu), TC04 (Kiểm duyệt tài liệu), TC05 (Kiểm soát hiệu lực), TC06 (Khả năng cập nhật), TC07 (Hoạt động của nguyên mẫu), TC08 (Tra cứu tri thức), TC09 (Hỏi đáp RAG), TC10 (Dẫn nguồn), TC11 (Xử lý thiếu căn cứ), TC12 (Tài khoản và phân quyền), TC13 (Tích hợp hệ thống), TC14 (Kiểm thử chức năng), TC15 (Hit@5), TC16 (Câu trả lời đúng nội dung), TC17 (Có căn cứ phù hợp nguồn), TC18 (Dẫn nguồn chính xác), TC19 (Xử lý câu thiếu căn cứ / ngoài phạm vi), TC20 (Câu có căn cứ kèm dẫn nguồn), TC21 (Hiệu năng tìm kiếm), TC22 (Hiệu năng hỏi đáp RAG), TC23 (Dễ sử dụng), TC24 (Bảo mật), TC25 (Kiểm soát truy cập), TC26 (Ổn định), TC27 (Bảo trì), TC28 (Minh bạch), TC29 (Tài liệu phân tích yêu cầu), TC30 (Tài liệu thiết kế), TC31 (Kho tri thức), TC32 (Nguyên mẫu), TC33 (Bộ câu hỏi thử nghiệm), TC34 (Báo cáo kiểm thử), TC35 (Báo cáo đồ án), TC36 (Mã nguồn và hướng dẫn); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-DOC-01.

**2. Hiện trạng thực tế.**

- Đã có: Không có checklist TC trong repo/bao-cao.
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): Chưa có checklist TC trong repo.
- Tệp/module liên quan: docs/CHECKLIST_TC01_TC36.md [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: WP-SCORE; Phê duyệt: PO nghiệm thu; Công cụ/phần mềm: Claude Code; Markdown

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: WP-SCORE — CÒN CHỜ: WP-SCORE. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Đọc trước: `docs/CHECKLIST_TC01_TC36.md`.
3. Ghi chú hiện trạng: checklist 36 TC ĐÃ CÓ ở `docs/CHECKLIST_TC01_TC36.md` (v2.1, 12 ĐẠT MỘT PHẦN, 24 CHƯA ĐẠT, 0 ĐẠT) — dòng CSV ghi "Chưa có" là lỗi thời.
4. Mỗi thứ Sáu: thành viên phụ trách mở checklist, điền cột "Người kiểm", "Ngày kiểm" cho TC thuộc việc của nhóm; KHÔNG tự đổi sang ĐẠT.
5. Claude cập nhật cột "Kết quả hiện tại"/"Trạng thái" sau mỗi TASK được nghiệm thu (prompt CL-DOC01).
6. (CSV gốc) Thêm sheet 'Nghiệm thu TC' trong bảng này
7. (CSV gốc) mỗi TC01–TC36 một dòng: nội dung, cách đo, đường dẫn minh chứng, người kiểm, trạng thái
8. (CSV gốc) cập nhật mỗi thứ Sáu
9. (Q-DOC-01) Cập nhật checklist sau mỗi TASK nghiệm thu; bản cuối sau M6 (6.8).
10. Kiểm tra trước khi bàn giao: 36 dòng; dòng ĐẠT có minh chứng mở được.
11. Lưu sản phẩm: docs/CHECKLIST_TC01_TC36.md (cập nhật). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho PO.

**5. Công cụ.** Claude Code; Markdown  
**Lệnh/prompt:** Prompt: CL-DOC01

**6. Kết quả đầu ra.** Sheet checklist 36 dòng.; docs/CHECKLIST_TC01_TC36.md (cập nhật) — người tiếp nhận: PO; việc tiếp theo dùng sản phẩm: Q-REL-02.

**7. Kiểm tra và nghiệm thu.** Đủ 36 dòng; mỗi dòng đã đạt có minh chứng mở được. | PASS khi (cấp TASK): 36 dòng; dòng ĐẠT có minh chứng mở được.  
Minh chứng cần lưu: docs/CHECKLIST_TC01_TC36.md (cập nhật). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Thiếu minh chứng → giữ CHƯA ĐẠT.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Thiếu minh chứng → giữ CHƯA ĐẠT. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 1.2; matrix nút Q-DOC-01._

## Giai đoạn 2 — Nguồn và tài liệu

### 2.1 — Chốt danh mục nguồn cho LEGAL, ADMIN, SCAM: tên, URL, ngày truy cập, cơ quan ban hành

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P1 |
| TASK/WP | Q-DATA-01 |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách nguồn và metadata |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | — — — |
| Tiếp nhận | Antigravity |
| Lịch (cơ sở) | bắt đầu D+6 · xong D+9 (nhanh D+4; phát sinh D+16) · bắt đầu muộn nhất D+68 |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-DATA-01; KT 3, review 0, chờ PO/nhóm 0); giờ công dòng này: 6 |
| Hạn CSV gốc | 17/12/2026 |
| TC | TC01, TC02 |
| Có thể bắt đầu ngay | CHƯA — chờ WP-DATASRC, Q-DATA-05 |

**1. Mục tiêu.** Chốt danh mục nguồn cho LEGAL, ADMIN, SCAM: tên, URL, ngày truy cập, cơ quan ban hành. Đáp ứng TC01 (Độ bao phủ nhóm tri thức), TC02 (Nguồn gốc tài liệu); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-DATA-01.

**2. Hiện trạng thực tế.**

- Đã có: data/ho_so_nguon_doi_chieu.json, source_review_candidates.json, public/official-reference-catalog.json (50 mục RSS); data/law_rag/seeds.csv chỉ có dòng tiêu đề (E07).
- Chưa có: Bảng thống nhất 3 lĩnh vực có URL, ngày truy cập, cơ quan.
- Ghi nhận CSV gốc (15/12): Có data/ho_so_nguon_doi_chieu.json, source_review_candidates.json (6 mục) và evidence/ (3 legal, 4 new, 7 review); data/law_rag/seeds.csv đang trống.
- Tệp/module liên quan: data/ho_so_nguon_doi_chieu.json [✔ đã kiểm]; data/source_review_candidates.json [✔ đã kiểm]; data/law_rag/seeds.csv [✔ đã kiểm]; docs/KIEM_DUYET_VA_TAI_KHOAN.md › HUONG_DAN_KIEM_DUYET_NGUON [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: WP-DATASRC, PO-00, Q-DATA-05; Phê duyệt: —; Công cụ/phần mềm: Trình soạn thảo văn bản (mở JSON); Excel; trình duyệt

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: WP-DATASRC, PO-00, Q-DATA-05 — CÒN CHỜ: WP-DATASRC, Q-DATA-05. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Đọc trước: `data/ho_so_nguon_doi_chieu.json`; `data/source_review_candidates.json`; `docs/KIEM_DUYET_VA_TAI_KHOAN.md › HUONG_DAN_KIEM_DUYET_NGUON`.
3. Mở `data/ho_so_nguon_doi_chieu.json` và `data/source_review_candidates.json` bằng trình soạn thảo (chỉ đọc, KHÔNG sửa).
4. Chép từng nguồn sang sheet MAU_02_NGUON (TEAM_WORK_PLAN.xlsx): tên, URL, lĩnh vực LEGAL/ADMIN/SCAM, cơ quan ban hành.
5. Mở từng URL trên trình duyệt; ghi ngày truy cập (dd/mm/yyyy); cột "Tên miền chính thống?" = Có chỉ khi tên miền thuộc danh sách của Q-DATA-05 (.gov.vn, vbpl.vn, congbao.chinhphu.vn…).
6. URL không mở được → tìm bản tương ứng trên vbpl.vn hoặc Công báo; vẫn không có → ghi "URL chết" ở Ghi chú, KHÔNG xóa dòng.
7. Lọc cột "Tên miền chính thống?" = Không → chuyển sang danh sách loại, ghi lý do.
8. Lưu bản CSV UTF-8 vào `data/curation/nguon_chuan.csv` (đề xuất) và gửi người kiểm.
9. (CSV gốc) Mở data/ho_so_nguon_doi_chieu.json và source_review_candidates.json, liệt kê nguồn đang có
10. (CSV gốc) thêm cột lĩnh vực, URL, ngày truy cập, cơ quan ban hành
11. (CSV gốc) loại nguồn ngoài tên miền chính thống
12. Kiểm tra trước khi bàn giao: 100% dòng có URL mở được + ngày truy cập; chỉ tên miền chính thống.
13. Lưu sản phẩm: data/curation/nguon_chuan.csv (đề xuất) — xuất từ MAU_02_NGUON. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Antigravity.

**5. Công cụ.** Trình soạn thảo văn bản (mở JSON); Excel; trình duyệt  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Bảng danh mục nguồn cho 3 lĩnh vực.; data/curation/nguon_chuan.csv (đề xuất) — xuất từ MAU_02_NGUON — người tiếp nhận: Antigravity; việc tiếp theo dùng sản phẩm: Q-DATA-07; WP-COLLECT.

**7. Kiểm tra và nghiệm thu.** 100% dòng có URL mở được và ngày truy cập; không dòng nào ngoài tên miền chính thống (lọc cột tên miền). | PASS khi (cấp TASK): 100% dòng có URL mở được + ngày truy cập; chỉ tên miền chính thống.  
Minh chứng cần lưu: data/curation/nguon_chuan.csv (đề xuất) — xuất từ MAU_02_NGUON. Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- URL chết → tìm bản trên vbpl.vn/Công báo, ghi chú.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: URL chết → tìm bản trên vbpl.vn/Công báo, ghi chú. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 2.1; matrix nút Q-DATA-01._

### 2.2 — Đọc các mục † trong danh mục tham khảo và đối chiếu bản gốc; bổ sung mục thiếu

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-LIT |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách tài liệu tham khảo |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | GVHD — — |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+0 · xong D+5 (nhanh D+3; phát sinh D+8) · bắt đầu muộn nhất D+43 |
| Thời lượng | 3/5/8 ngày LV (min/dự kiến/max của WP-LIT; KT 5, review 0, chờ PO/nhóm 0); giờ công dòng này: 8 |
| Hạn CSV gốc | 18/12/2026 |
| TC | TC35 |
| Có thể bắt đầu ngay | CÓ (sau T0) |

**1. Mục tiêu.** Đọc các mục † trong danh mục tham khảo và đối chiếu bản gốc; bổ sung mục thiếu. Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-LIT.

**2. Hiện trạng thực tế.**

- Đã có: Danh mục ở "Tài liệu tham khảo – … .docx"; chưa kiểm từng mục †.
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): Danh sách đã có ở tab 'Tài liệu theo đồ án'; còn các mục †.
- Tệp/module liên quan: bao-cao/Tài liệu tham khảo – Đồ án Góc Dân Sinh – Tài liệu theo đồ án.docx [✔ đã kiểm]; bao-cao/11_ttpc-shtt_quyet_dinh_ve_viec_ban_hanh_quy_dinh_trich_dan_va_chong_dao_van_cua_truong_dai_hoc_khoa_hoc_xa_hoi_va_nhan_van_dai_hoc_quoc_gia_thanh_pho_ho_chi_minh.pdf [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-00; Phê duyệt: —; Công cụ/phần mềm: Word; trình duyệt; Zotero (nếu nhóm đã dùng, miễn phí)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-00 — đã thỏa. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Đọc trước: `bao-cao/Tài liệu tham khảo – Đồ án Góc Dân Sinh – Tài liệu theo đồ án.docx`.
3. Mở tệp Word danh mục tham khảo, tab/mục "Tài liệu theo đồ án"; dùng Ctrl+F tìm ký hiệu "†".
4. Mỗi mục † chép sang MAU_11_THAMKHAO; mở bản gốc (RFC, FIPS, OWASP, bài báo) qua URL/DOI chính thức.
5. Đối chiếu tác giả, năm, tiêu đề, nơi xuất bản; cột "Đã đối chiếu bản gốc?" = Có/Không/Không tìm thấy.
6. Mục không xác minh được → đề xuất bỏ; ghi lý do. KHÔNG sửa tệp gốc trong `bao-cao/`; sửa trên bản sao ở thư mục báo cáo của nhóm.
7. (CSV gốc) Lọc các mục † trong tab 'Tài liệu theo đồ án'
8. (CSV gốc) mở bản gốc (RFC, FIPS, OWASP…) đối chiếu tác giả, năm, tiêu đề
9. (CSV gốc) sửa hoặc bỏ mục không xác minh được
10. (CSV gốc) bỏ dấu †
11. Kiểm tra trước khi bàn giao: Mỗi mục có URL hoặc DOI mở được; thông tin khớp trang gốc.
12. Lưu sản phẩm: MAU_11_THAMKHAO đã đối chiếu + bản sao danh mục đã sửa (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Word; trình duyệt; Zotero (nếu nhóm đã dùng, miễn phí)  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Danh mục tham khảo không còn mục †.; MAU_11_THAMKHAO đã đối chiếu + bản sao danh mục đã sửa (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)) — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-CHAP13; WP-THESIS.

**7. Kiểm tra và nghiệm thu.** Mỗi mục có URL hoặc DOI mở được; thông tin khớp trang gốc.  
Minh chứng cần lưu: MAU_11_THAMKHAO đã đối chiếu + bản sao danh mục đã sửa (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 2.2; matrix nút WP-LIT._

### 2.3 — Đọc Quyết định 03/QĐ-XHNV-TTPC-SHTT, hỏi GVHD kiểu trích dẫn và cách sắp ABC

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NEEDS_VERIFICATION** (CSV gốc: Xong) · ưu tiên P1 |
| TASK/WP | GV-04 |
| Nhóm thực hiện | E |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách liên lạc GVHD |
| Hỗ trợ | Thành viên nhóm |
| Kiểm tra | Claude Code |
| Phê duyệt | GVHD — GVHD xác nhận |
| Tiếp nhận | PO |
| Lịch (cơ sở) | bắt đầu D+0 · xong D+5 (nhanh D+2; phát sinh D+10) · bắt đầu muộn nhất D+48 |
| Thời lượng | 2/5/10 ngày LV (min/dự kiến/max của GV-04; KT 0, review 0, chờ PO/nhóm 5); giờ công dòng này: 1 |
| Hạn CSV gốc | 16/12/2026 |
| TC | TC35 |
| Có thể bắt đầu ngay | CÓ (sau T0) |

**1. Mục tiêu.** Đọc Quyết định 03/QĐ-XHNV-TTPC-SHTT, hỏi GVHD kiểu trích dẫn và cách sắp ABC. Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua GV-04.

**2. Hiện trạng thực tế.**

- Đã có: Ghi chú APA 7 nằm trong docx tham khảo (không mở chi tiết); câu hỏi sắp ABC tác giả Việt còn mở.
- Chưa có: Câu trả lời của GVHD.
- Ghi nhận CSV gốc (15/12): Đã đọc QĐ 03/QĐ-XHNV-TTPC-SHTT (15/12): trích dẫn theo APA 7; đã ghi vào tab 'Tài liệu theo đồ án'.
- Tệp/module liên quan: bao-cao/Phụ lục 4_đky đatn.docx [✔ đã kiểm]; bao-cao/11_ttpc-shtt_quyet_dinh_ve_viec_ban_hanh_quy_dinh_trich_dan_va_chong_dao_van_cua_truong_dai_hoc_khoa_hoc_xa_hoi_va_nhan_van_dai_hoc_quoc_gia_thanh_pho_ho_chi_minh.pdf [✔ đã kiểm]
- Cần xác minh thêm: Trạng thái dòng NEEDS_VERIFICATION: Ghi chú APA 7 nằm trong docx tham khảo (không mở chi tiết); câu hỏi sắp ABC tác giả Việt còn mở.

**3. Điều kiện bắt đầu.** Tiên quyết: PO-00; Phê duyệt: GVHD xác nhận; Công cụ/phần mềm: Email/gặp trực tiếp GVHD; Word

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-00 — đã thỏa. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Đọc trước: `bao-cao/11_ttpc-shtt_quyet_dinh_ve_viec_ban_hanh_quy_dinh_trich_dan_va_chong_dao_van_cua_truong_dai_hoc_khoa_hoc_xa_hoi_va_nhan_van_dai_hoc_quoc_gia_thanh_pho_ho_chi_minh.pdf`.
3. Đọc QĐ 03 (PDF trong `bao-cao/`), phần phụ lục quy định trích dẫn.
4. Viết một trang quy tắc APA 7 áp dụng cho nhóm (đặc biệt: sắp ABC tên tác giả Việt).
5. Câu hỏi mở gửi GVHD bằng mẫu GV-04 (PO_ACTION_GUIDE); ghi câu trả lời nguyên văn, ngày trả lời.
6. Kiểm tra trước khi bàn giao: GVHD xác nhận bằng văn bản/email.
7. Lưu sản phẩm: Trang quy tắc trích dẫn (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho PO.

**5. Công cụ.** Email/gặp trực tiếp GVHD; Word  
**Lệnh/prompt:** Prompt: CL-GV

**6. Kết quả đầu ra.** Ghi chú quy tắc trong tab 'Tài liệu theo đồ án'.; Trang quy tắc trích dẫn (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)) — người tiếp nhận: PO; việc tiếp theo dùng sản phẩm: WP-USER; WP-LIT.

**7. Kiểm tra và nghiệm thu.** Còn câu hỏi mở về sắp ABC tác giả Việt: hỏi GVHD và ghi lại câu trả lời. | PASS khi (cấp TASK): GVHD xác nhận bằng văn bản/email.  
Minh chứng cần lưu: Trang quy tắc trích dẫn (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- GVHD chưa trả lời → nhắc lại sau 3 ngày làm việc.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: GVHD chưa trả lời → nhắc lại sau 3 ngày làm việc. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 2.3; matrix nút GV-04._

## Giai đoạn 3 — Phân tích, thiết kế, phương pháp

### 3.1 — Rà soát đặc tả với luật hiện hành: thay NĐ 13/2023 bằng Luật 91/2025/QH15 và NĐ 356/2025; xem Luật AI

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-LIT |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách tài liệu tham khảo |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | GVHD — — |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+0 · xong D+5 (nhanh D+3; phát sinh D+8) · bắt đầu muộn nhất D+43 |
| Thời lượng | 3/5/8 ngày LV (min/dự kiến/max của WP-LIT; KT 5, review 0, chờ PO/nhóm 0); giờ công dòng này: 6 |
| Hạn CSV gốc | 16/12/2026 |
| TC | TC29 |
| Có thể bắt đầu ngay | CÓ (sau T0) |

**1. Mục tiêu.** Rà soát đặc tả với luật hiện hành: thay NĐ 13/2023 bằng Luật 91/2025/QH15 và NĐ 356/2025; xem Luật AI. Đáp ứng TC29 (Tài liệu phân tích yêu cầu); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-LIT.

**2. Hiện trạng thực tế.**

- Đã có: Đặc tả "Dac_Ta_Chi_Tiet_Do_An_GocDanSinh.docx" KHÔNG chứa "13/2023", "91/2025", "356/2025"; chỉ docx tham khảo chứa (E22).
- Chưa có: Đánh giá lại tiền đề: đặc tả hiện không trích NĐ 13/2023, cần BỔ SUNG căn cứ bảo vệ dữ liệu cá nhân thay vì "thay thế".
- Ghi nhận CSV gốc (15/12): Tìm trong mã và tệp .md không thấy '13/2023'; các tệp .docx trong bao-cao/ chưa rà.
- Tệp/module liên quan: bao-cao/Tài liệu tham khảo – Đồ án Góc Dân Sinh – Tài liệu theo đồ án.docx [✔ đã kiểm]; bao-cao/11_ttpc-shtt_quyet_dinh_ve_viec_ban_hanh_quy_dinh_trich_dan_va_chong_dao_van_cua_truong_dai_hoc_khoa_hoc_xa_hoi_va_nhan_van_dai_hoc_quoc_gia_thanh_pho_ho_chi_minh.pdf [✔ đã kiểm]; bao-cao/Dac_Ta_Chi_Tiet_Do_An_GocDanSinh.docx [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-00; Phê duyệt: —; Công cụ/phần mềm: Word; trình duyệt (vbpl.vn, Công báo)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-00 — đã thỏa. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Đọc trước: `bao-cao/Dac_Ta_Chi_Tiet_Do_An_GocDanSinh.docx`.
3. Mở TEAM_WORK_PLAN.xlsx, sheet **MAU_11_THAMKHAO** (mẫu biểu của việc này); làm việc trên bản sao của mình.
4. Sao chép đặc tả sang thư mục báo cáo của nhóm; làm việc trên bản sao (không sửa `bao-cao/`).
5. Ctrl+F "13/2023" và "Nghị định 13"; ghi vị trí từng chỗ.
6. Mở văn bản gốc Luật 91/2025/QH15 và NĐ 356/2025/NĐ-CP trên vbpl.vn/Công báo; ghi số hiệu, ngày hiệu lực vào bảng thay đổi.
7. Thay trong bản sao; lập bảng thay đổi (vị trí, cũ, mới, nguồn).
8. (CSV gốc) Tìm 'NĐ 13/2023' và 'Nghị định 13' trong đặc tả và các .docx ở bao-cao/
9. (CSV gốc) mở văn bản gốc Luật 91/2025/QH15 và NĐ 356/2025/NĐ-CP, kiểm số hiệu, hiệu lực
10. (CSV gốc) thay vào đặc tả
11. (CSV gốc) xem Luật AI 134/2025/QH15 có liên quan trợ lý không
12. (CSV gốc) ghi bảng thay đổi
13. Kiểm tra trước khi bàn giao: Tìm lại 'NĐ 13/2023' không còn kết quả; số hiệu văn bản mới khớp văn bản gốc.
14. Lưu sản phẩm: Bản sao đặc tả đã sửa + bảng thay đổi (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Word; trình duyệt (vbpl.vn, Công báo)  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Đặc tả bản mới và bảng 'thay đổi so với bản trước'.; Bản sao đặc tả đã sửa + bảng thay đổi (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)) — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-CHAP13; WP-THESIS.

**7. Kiểm tra và nghiệm thu.** Tìm lại 'NĐ 13/2023' không còn kết quả; số hiệu văn bản mới khớp văn bản gốc.  
Minh chứng cần lưu: Bản sao đặc tả đã sửa + bảng thay đổi (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 3.1; matrix nút WP-LIT._

### 3.2 — Đọc arXiv 2609.18769 và 2605.23497, viết ghi chú: bài của nhóm khác gì

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-LIT |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách tài liệu tham khảo |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | GVHD — — |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+0 · xong D+5 (nhanh D+3; phát sinh D+8) · bắt đầu muộn nhất D+43 |
| Thời lượng | 3/5/8 ngày LV (min/dự kiến/max của WP-LIT; KT 5, review 0, chờ PO/nhóm 0); giờ công dòng này: 6 |
| Hạn CSV gốc | 17/12/2026 |
| TC | TC35 |
| Có thể bắt đầu ngay | CÓ (sau T0) |

**1. Mục tiêu.** Đọc arXiv 2609.18769 và 2605.23497, viết ghi chú: bài của nhóm khác gì. Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-LIT.

**2. Hiện trạng thực tế.**

- Đã có: Không có ghi chú.
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: bao-cao/Tài liệu tham khảo – Đồ án Góc Dân Sinh – Tài liệu theo đồ án.docx [✔ đã kiểm]; bao-cao/11_ttpc-shtt_quyet_dinh_ve_viec_ban_hanh_quy_dinh_trich_dan_va_chong_dao_van_cua_truong_dai_hoc_khoa_hoc_xa_hoi_va_nhan_van_dai_hoc_quoc_gia_thanh_pho_ho_chi_minh.pdf [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-00; Phê duyệt: —; Công cụ/phần mềm: Trình duyệt (arxiv.org); Word

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-00 — đã thỏa. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Mở hai bài arXiv 2609.18769 và 2605.23497.
3. Mỗi bài ghi 5 gạch: bài làm gì, dữ liệu, chỉ số, kết quả, hạn chế; mỗi gạch ghi số mục/trang.
4. Viết 3 câu "bài của nhóm khác ở chỗ nào" — dùng cho Chương 1 (3.12).
5. (CSV gốc) Mở hai bài arXiv, đọc tóm tắt, phương pháp, kết quả
6. (CSV gốc) ghi 5 gạch đầu dòng: bài làm gì, dữ liệu, chỉ số, hạn chế
7. (CSV gốc) viết 3 câu 'bài của nhóm khác ở chỗ nào'
8. Kiểm tra trước khi bàn giao: GVHD xác nhận khoảng trống nghiên cứu hợp lý; mỗi nhận định có mục hoặc trang trong bài gốc.
9. Lưu sản phẩm: Ghi chú đọc 2 bài (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Trình duyệt (arxiv.org); Word  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Ghi chú một trang.; Ghi chú đọc 2 bài (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)) — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-CHAP13; WP-THESIS.

**7. Kiểm tra và nghiệm thu.** GVHD xác nhận khoảng trống nghiên cứu hợp lý; mỗi nhận định có mục hoặc trang trong bài gốc.  
Minh chứng cần lưu: Ghi chú đọc 2 bài (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 3.2; matrix nút WP-LIT._

### 3.3 — Vẽ sơ đồ kiến trúc bốn lớp và luồng RAG năm bước

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | Q-DOC-05 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Thành viên nhóm — Viết báo cáo |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | PO — — |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+13 · xong D+16 (nhanh D+8; phát sinh D+29) · bắt đầu muộn nhất D+45 |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-DOC-05; KT 2, review 1, chờ PO/nhóm 0); giờ công dòng này: 4 |
| Hạn CSV gốc | 18/12/2026 |
| TC | TC30 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DB-04 |

**1. Mục tiêu.** Vẽ sơ đồ kiến trúc bốn lớp và luồng RAG năm bước. Đáp ứng TC30 (Tài liệu thiết kế); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-DOC-05.

**2. Hiện trạng thực tế.**

- Đã có: docs/ không có sơ đồ.
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): Chưa thấy sơ đồ trong docs/.
- Tệp/module liên quan: docs/THIET_KE_HE_THONG.md (dự kiến) [◇ sản phẩm dự kiến]; bao-cao/Dac_Ta_Chi_Tiet_Do_An_GocDanSinh.docx [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DB-04; Phê duyệt: —; Công cụ/phần mềm: draw.io (miễn phí) hoặc công cụ vẽ nhóm đang dùng; Claude Code (khung)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DB-04 — CÒN CHỜ: Q-DB-04. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Claude liệt kê module có thật trong `src/` (admin, assistant, auth, content, database, domains, feedback, health, mvp, procedures, search) và `tools/law_rag/`.
3. Nhóm vẽ 4 lớp + luồng 5 bước; mỗi khối ghi tên thư mục/tệp tương ứng.
4. Xuất PNG + tệp nguồn vào `docs/hinh/` (đề xuất).
5. (CSV gốc) Vẽ 4 lớp theo bài báo
6. (CSV gốc) vẽ luồng 5 bước: phân tích nhu cầu, truy hồi lai, kiểm tra căn cứ, trả lời kèm trích dẫn, trình bày
7. (CSV gốc) gắn tên module trong src/ vào từng khối
8. (Q-DOC-05) Claude soạn khung tài liệu thiết kế (kiến trúc, module, dữ liệu, bảo mật), tách "đã có" và "kế hoạch".
9. (Q-DOC-05) Nhóm viết nội dung chi tiết; Claude rà số liệu khớp mã.
10. Kiểm tra trước khi bàn giao: Mọi số trong tài liệu khớp mã/DB.
11. Lưu sản phẩm: docs/hinh/kien_truc.png (đề xuất). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** draw.io (miễn phí) hoặc công cụ vẽ nhóm đang dùng; Claude Code (khung)  
**Lệnh/prompt:** Prompt: CL-DOC05

**6. Kết quả đầu ra.** Hình kiến trúc và hình luồng (PNG hoặc SVG) cho Chương 2.; docs/hinh/kien_truc.png (đề xuất) — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-CHAP13 (Chương 2).

**7. Kiểm tra và nghiệm thu.** Mỗi khối trong hình trỏ tới một tệp hoặc module có thật. | PASS khi (cấp TASK): Mọi số trong tài liệu khớp mã/DB.  
Minh chứng cần lưu: docs/hinh/kien_truc.png (đề xuất). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 3.3; matrix nút Q-DOC-05._

### 3.4 — Chốt mô hình dữ liệu: ERD theo 6 nhóm bảng (52 bảng, 116 khóa ngoại), đối chiếu với script SQL thật

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P1 |
| TASK/WP | Q-DB-04 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | Thành viên nhóm — Vẽ ERD |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+11 · xong D+13 (nhanh D+6; phát sinh D+24) · bắt đầu muộn nhất D+11 |
| Thời lượng | 1/2/3 ngày LV (min/dự kiến/max của Q-DB-04; KT 1, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 18/12/2026 |
| TC | TC30 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DB-01A |

**1. Mục tiêu.** Chốt mô hình dữ liệu: ERD theo 6 nhóm bảng (52 bảng, 116 khóa ngoại), đối chiếu với script SQL thật. Đáp ứng TC30 (Tài liệu thiết kế); đóng góp mốc M1 (M1: DB thật đủ schema + Q-DB-04) qua Q-DB-04.

**2. Hiện trạng thực tế.**

- Đã có: sql/01: 52 CREATE TABLE, 117 dòng REFERENCES; tên bảng duy nhất trên toàn sql/ = 60 (không phải 61: file 11 lặp lại bảng của 03/07/10); DB thật: 54 bảng, 118 FK (E04, E06). Đặc tả ghi 52/116. Giải thích số: `sql/01` = 52 bảng/116 FK; DB thật 54/118 = 01 + 03 (2 bảng, 2 FK); thêm 07/10/11 → 60 tên bảng duy nhất.
- Chưa có: ERD; con số chuẩn.
- Ghi nhận CSV gốc (15/12): sql/ có schema và migration, chưa có ERD. Đếm CREATE TABLE: 52 (file 01) + 1 (10) + 8 (11) = 61; cần xác minh rồi sửa con số 52 trong đặc tả.
- Tệp/module liên quan: tools/test-project-integrity.cjs [✔ đã kiểm]; tools/static-check.cjs [✔ đã kiểm]; README.md [✔ đã kiểm]; docs/THIET_KE_HE_THONG.md (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DB-01A; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; Node.js; SQL chỉ đọc (Claude); Quyền DB: DB thử qua hồ sơ lượt chạy Claude phát hành (gói SQL-TEST); DB thật cần phê duyệt PO

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DB-01A — CÒN CHỜ: Q-DB-01A. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Đếm CREATE TABLE từng file sql/01, 10, 11 và loại bảng tạm
3. (CSV gốc) sinh ERD từ SQL Server hoặc vẽ theo 6 nhóm bảng
4. (CSV gốc) sửa số bảng trong đặc tả
5. Giao Antigravity: PO dán prompt AG-DB04 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
6. (Q-DB-04) Claude chạy truy vấn chỉ đọc đếm bảng/FK/ràng buộc trên DB thật sau migration và gửi số liệu vào HANDOFF.
7. (Q-DB-04) Antigravity sửa test tĩnh và README cho khớp số đo (K2: hiện test tĩnh 52/116 vs DB 54/118 trước migration).
8. (Q-DB-04) Nhóm vẽ ERD từ số đo (draw.io hoặc công cụ nhóm đang dùng, xuất PNG vào `docs/`).
9. Kiểm tra trước khi bàn giao: Số bảng/FK trong test, README, ERD = số đo truy vấn.
10. Lưu sản phẩm: Test + README cập nhật; ERD. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Antigravity; Node.js; SQL chỉ đọc (Claude)  
**Lệnh/prompt:** Prompt: AG-DB04

**6. Kết quả đầu ra.** ERD và con số bảng, khóa ngoại đúng.; Test + README cập nhật; ERD — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: M1; Q-DOC-05.

**7. Kiểm tra và nghiệm thu.** Số bảng trong ERD bằng số đếm từ SQL; số khóa ngoại khớp truy vấn sys.foreign_keys. | PASS khi (cấp TASK): Số bảng/FK trong test, README, ERD = số đo truy vấn.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2a_q-db-04_*.log` + commit trên nhánh `dot2a/q-db-04` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Số đo lệch → hỏi Claude trước khi sửa test (không sửa để "cho qua").
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Số đo lệch → hỏi Claude trước khi sửa test (không sửa để "cho qua"). · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 3.4; matrix nút Q-DB-04._

### 3.5 — Chốt bốn trạng thái trả lời (có căn cứ, hỏi lại, từ chối có căn cứ, hướng dẫn an toàn) và điều kiện chuyển trạng thái

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P1 |
| TASK/WP | Q-BE-04 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | Thành viên nhóm — vai trò do PO phân công |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu (D4 đã chốt) |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+31 · xong D+34 (nhanh D+20; phát sinh D+60) · bắt đầu muộn nhất D+37 |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-BE-04; KT 2, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 19/12/2026 |
| TC | TC11, TC30 |
| Có thể bắt đầu ngay | CÓ (sau T0) |

**1. Mục tiêu.** Chốt bốn trạng thái trả lời (có căn cứ, hỏi lại, từ chối có căn cứ, hướng dẫn an toàn) và điều kiện chuyển trạng thái. Đáp ứng TC11 (Xử lý thiếu căn cứ), TC30 (Tài liệu thiết kế); đóng góp mốc M4 (M4: AI_GENERATED + citation hợp lệ trên dev; E-M1, E-M2) qua Q-BE-04.

**2. Hiện trạng thực tế.**

- Đã có: 6 trạng thái trong assistant.service.ts; feedback còn trạng thái INSUFFICIENT_EVIDENCE mà service không bao giờ sinh (E13). Cập nhật 16/12: feedback nhận 8 trạng thái (Q-BE-03); trợ lý vẫn sinh 6 trạng thái, chưa tách INSUFFICIENT_EVIDENCE (chờ D4).
- Chưa có: Bảng ánh xạ + điều kiện chuyển.
- Ghi nhận CSV gốc (15/12): Mã có 6 trạng thái (SAFETY_GUIDANCE, NEEDS_CLARIFICATION, RETRIEVAL_ONLY, AI_GENERATED, OUT_OF_SCOPE, PROVIDER_UNAVAILABLE), chưa khớp 4 trạng thái của bài báo.
- Tệp/module liên quan: src/assistant/assistant.service.ts [✔ đã kiểm]; src/assistant/assistant.logic.ts [✔ đã kiểm]; tools/test-assistant.cjs [✔ đã kiểm]; tools/test-assistant-ai-mock.cjs [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-00; Phê duyệt: Claude giao + nghiệm thu (D4 đã chốt); Công cụ/phần mềm: Antigravity; Node.js/TypeScript

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-00 — đã thỏa. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Lập bảng 6 trạng thái trong mã ↔ 4 trạng thái bài báo
3. (CSV gốc) viết điều kiện chuyển (ví dụ không đủ căn cứ → từ chối có căn cứ)
4. (CSV gốc) thống nhất với 5.18
5. Giao Antigravity: PO dán prompt AG-BE04 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
6. (Q-BE-04) Thêm trạng thái `INSUFFICIENT_EVIDENCE` tách khỏi trạng thái hiện có khi không đủ đoạn căn cứ (D4).
7. (Q-BE-04) Cập nhật ánh xạ trạng thái và test `test-assistant*.cjs`.
8. (Q-BE-04) Chạy `npm run test:assistant`, `npm run test:assistant-mock` và hồi quy.
9. Kiểm tra trước khi bàn giao: Test mới khẳng định câu thiếu căn cứ trả `INSUFFICIENT_EVIDENCE`; test cũ vẫn PASS.
10. Lưu sản phẩm: Commit trên nhánh `dot2a/q-be-04`. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Node.js/TypeScript  
**Lệnh/prompt:** Prompt: AG-BE04; Lệnh: npm run test:assistant | npm run test:assistant-mock

**6. Kết quả đầu ra.** Bảng điều kiện chuyển trạng thái.; Commit trên nhánh `dot2a/q-be-04` — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-BE-05; Q-EVAL-02; Q-EVAL-04.

**7. Kiểm tra và nghiệm thu.** Mỗi trạng thái có ít nhất một ca test trong các test-assistant*.cjs. | PASS khi (cấp TASK): Test mới khẳng định câu thiếu căn cứ trả `INSUFFICIENT_EVIDENCE`; test cũ vẫn PASS.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2a_q-be-04_*.log` + commit trên nhánh `dot2a/q-be-04` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Trạng thái mới làm vỡ `feedback` → kiểm `src/feedback/feedback.logic.ts` (8 trạng thái đã có từ Q-BE-03).
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Trạng thái mới làm vỡ `feedback` → kiểm `src/feedback/feedback.logic.ts` (8 trạng thái đã có từ Q-BE-03). · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 3.5; matrix nút Q-BE-04._

### 3.6 — Chốt tham số truy xuất: độ dài đoạn, số đoạn lấy (k), trọng số BM25 và vector, ngưỡng thiếu căn cứ

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | Q-RAG-06 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | Thành viên nhóm |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude nghiệm thu; chỉ dùng tập dev |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+36 · xong D+39 (nhanh D+23; phát sinh D+68) · bắt đầu muộn nhất D+40 |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-RAG-06; KT 2, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 19/12/2026 |
| TC | TC15, TC30 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-RAG-01, N-10 |

**1. Mục tiêu.** Chốt tham số truy xuất: độ dài đoạn, số đoạn lấy (k), trọng số BM25 và vector, ngưỡng thiếu căn cứ. Đáp ứng TC15 (Hit@5), TC30 (Tài liệu thiết kế); đóng góp mốc M3 (M3: hybrid từ chỉ mục published, tham số chọn trên dev) qua Q-RAG-06.

**2. Hiện trạng thực tế.**

- Đã có: Backend: lexical, limit 5 (assistant.service.ts:284). Python hybrid_search.py có RRF k=60, candidate-k 20 nhưng chưa có nghiên cứu tham số.
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): Tìm kiếm hiện là chấm điểm từ khóa (search.logic.ts), limit 5; chưa có tham số BM25 hay vector.
- Tệp/module liên quan: tools/law_rag/eval_hit5.py [✔ đã kiểm]; data/eval_dev/dev_20.csv (dự kiến, N-10) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-RAG-01, N-10; Phê duyệt: Claude nghiệm thu; chỉ dùng tập dev; Công cụ/phần mềm: Python (`tools/law_rag/eval_hit5.py`)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-RAG-01, N-10 — CÒN CHỜ: Q-RAG-01, N-10. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Thử k = 3, 5, 8
3. (CSV gốc) thử trọng số BM25:vector 0,3/0,7; 0,5/0,5; 0,7/0,3
4. (CSV gốc) chọn ngưỡng thiếu căn cứ theo điểm thấp nhất của câu có đáp án
5. (CSV gốc) chỉ dùng tập 20 câu dev (4.13)
6. Giao Antigravity: PO dán prompt AG-RAG06 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
7. (Q-RAG-06) Chạy `python tools/law_rag/eval_hit5.py data/eval_dev/dev_20.csv --k 5 --rrf-k <giá trị>` cho lưới tham số (độ dài đoạn, k, RRF, ngưỡng).
8. (Q-RAG-06) Ghi bảng Hit@5 + Wilson; chọn tham số; ghi vào manifest.
9. Kiểm tra trước khi bàn giao: Bảng Hit@5 dev kèm Wilson; 0 câu tập cuối được dùng (script kiểm trùng).
10. Lưu sản phẩm: Bảng tham số. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Python (`tools/law_rag/eval_hit5.py`)  
**Lệnh/prompt:** Prompt: AG-RAG06; Lệnh: python tools/law_rag/eval_hit5.py data/eval_dev/dev_20.csv --k 5 --rrf-k <giá trị>

**6. Kết quả đầu ra.** Bảng tham số cuối và lý do chọn.; Bảng tham số — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: M3; Q-LLM-01.

**7. Kiểm tra và nghiệm thu.** Bảng ghi Hit@5 từng tổ hợp; chọn tổ hợp cao nhất, bằng nhau thì chọn đơn giản hơn. | PASS khi (cấp TASK): Bảng Hit@5 dev kèm Wilson; 0 câu tập cuối được dùng (script kiểm trùng).  
Minh chứng cần lưu: `.agent-workspace/logs/dot3_q-rag-06_*.log` + commit trên nhánh `dot3/q-rag-06` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Kết quả dev quá thấp → báo Claude, không đem tập cuối vào chỉnh.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-10. Xử lý: Kết quả dev quá thấp → báo Claude, không đem tập cuối vào chỉnh. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 3.6; matrix nút Q-RAG-06._

### 3.7 — Định nghĩa 5 cấu hình thực nghiệm C0–C4 (khác nhau ở đâu) và nhãn đo cho từng chỉ số

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P0 |
| TASK/WP | Q-EVAL-02 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Thành viên nhóm — vai trò do PO phân công |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+46 · xong D+50 (nhanh D+25; phát sinh D+85) · bắt đầu muộn nhất D+43 (bắt đầu kế hoạch D+46 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 3/4/7 ngày LV (min/dự kiến/max của Q-EVAL-02; KT 3, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 19/12/2026 |
| TC | TC15–TC19 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-BE-04 |

**1. Mục tiêu.** Định nghĩa 5 cấu hình thực nghiệm C0–C4 (khác nhau ở đâu) và nhãn đo cho từng chỉ số. Đáp ứng TC15 (Hit@5), TC16 (Câu trả lời đúng nội dung), TC17 (Có căn cứ phù hợp nguồn), TC18 (Dẫn nguồn chính xác), TC19 (Xử lý câu thiếu căn cứ / ngoài phạm vi); đóng góp mốc M5 (M5: tag freeze-v1 + manifest) qua Q-EVAL-02.

**2. Hiện trạng thực tế.**

- Đã có: data/eval100/README.md mô tả C0–C4; run_eval.cjs; 3 lần chạy 27/10 (E10).
- Chưa có: Bảng cấu hình ↔ thành phần, nhãn chạy.
- Ghi nhận CSV gốc (15/12): data/eval100/README.md mô tả C0–C4; mới chạy một lần với nhãn C4_CURRENT_PROTOTYPE.
- Tệp/module liên quan: data/eval100/run_eval.cjs [✔ đã kiểm]; tools/eval/metrics.py [✔ đã kiểm]; tools/eval/test_metrics.py [✔ đã kiểm]; tools/eval/validate_gold.py (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-BE-04; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; Python; Node.js

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-BE-04 — CÒN CHỜ: Q-BE-04. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Đọc mục C0–C4 trong data/eval100/README.md
3. (CSV gốc) lập bảng: cấu hình nào khác nhau ở thành phần nào
4. (CSV gốc) gắn mỗi chỉ số với cách đo
5. Giao Antigravity: PO dán prompt AG-EVAL02 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
6. (Q-EVAL-02) `run_eval.cjs` ghi thêm config, retrievalMode, rag_strict, trạng thái mới.
7. (Q-EVAL-02) `validate_gold.py` kiểm gold; script kiểm trùng dev/test.
8. (Q-EVAL-02) Sửa C19: citation dùng chỉ số mức câu trả lời (không micro + Wilson); bootstrap cho MRR và điểm trung bình (G.4).
9. (Q-EVAL-02) Test tay 10 câu cho MỌI chỉ số (tiêu chí gốc 5.20).
10. Kiểm tra trước khi bàn giao: `python -m unittest discover -s tools/eval` PASS với test 10 câu tính tay; rerun cho cùng kết quả.
11. Lưu sản phẩm: Commit trên `dot2a/q-eval-02`. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Antigravity; Python; Node.js  
**Lệnh/prompt:** Prompt: AG-EVAL02; Lệnh: python -m unittest discover -s tools/eval

**6. Kết quả đầu ra.** Bảng cấu hình và chỉ số.; Commit trên `dot2a/q-eval-02` — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: Q-REL-01; WP-SCORE.

**7. Kiểm tra và nghiệm thu.** run_eval ghi đúng nhãn cấu hình mỗi lần chạy; hai người đọc bảng hiểu giống nhau. | PASS khi (cấp TASK): `python -m unittest discover -s tools/eval` PASS với test 10 câu tính tay; rerun cho cùng kết quả.  
Minh chứng cần lưu: Commit trên `dot2a/q-eval-02`. Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Số tính tay ≠ script → sửa script, không sửa số tay.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-13. Xử lý: Số tính tay ≠ script → sửa script, không sửa số tay. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 3.7; matrix nút Q-EVAL-02._

### 3.8 — Viết rubric chấm: đúng/một phần/sai, có căn cứ, dẫn nguồn đúng, xử lý đúng câu thiếu căn cứ

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P0 |
| TASK/WP | E-M2 |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách rubric |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | Nhóm/GVHD (GV-03) — GV-03 |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+8 · xong D+11 (nhanh D+5; phát sinh D+21) · bắt đầu muộn nhất D+44 |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của E-M2; KT 2, review 1, chờ PO/nhóm 0); giờ công dòng này: 6 |
| Hạn CSV gốc | 20/12/2026 |
| TC | TC33 |
| Có thể bắt đầu ngay | CHƯA — chờ GV-03 |

**1. Mục tiêu.** Viết rubric chấm: đúng/một phần/sai, có căn cứ, dẫn nguồn đúng, xử lý đúng câu thiếu căn cứ. Đáp ứng TC33 (Bộ câu hỏi thử nghiệm); đóng góp mốc M4 (M4: AI_GENERATED + citation hợp lệ trên dev; E-M1, E-M2) qua E-M2.

**2. Hiện trạng thực tế.**

- Đã có: grading_template.csv 100 dòng, cột accuracy_0_2… trống.
- Chưa có: Rubric diễn giải + ví dụ.
- Ghi nhận CSV gốc (15/12): grading_template.csv có thang 0–2 và cột đếm trích dẫn; chưa có rubric diễn giải.
- Tệp/module liên quan: data/eval100/README.md [✔ đã kiểm]; data/eval100/grading_template.csv [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: GV-03; Phê duyệt: GV-03; Công cụ/phần mềm: Word; Excel

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: GV-03 — CÒN CHỜ: GV-03. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Đọc trước: `data/eval100/README.md`; `data/eval100/grading_template.csv`.
3. Đọc mục "6 tiêu chí" trong `data/eval100/README.md`.
4. Viết định nghĩa mức 0/1/2 cho Accuracy, Groundedness, Citation Accuracy, Abstention; mỗi mức 2 ví dụ lấy từ câu DEV (N-10), KHÔNG lấy từ 100 câu cuối.
5. Hai người chấm thử 10 câu dev trên bản sao `grading_template.csv`; Claude tính kappa thử.
6. (CSV gốc) Giữ thang 0–2 trong grading_template.csv
7. (CSV gốc) viết định nghĩa từng mức cho Accuracy, Groundedness, Citation Accuracy, Abstention
8. (CSV gốc) thêm 2 ví dụ mỗi mức từ câu thật
9. (E-M2) Viết rubric (đúng/một phần/sai; có căn cứ; dẫn nguồn đúng; xử lý rủi ro) theo 6 tiêu chí README.
10. (E-M2) Viết quy trình chấm độc lập + xử lý bất đồng (N-11).
11. (E-M2) Hai người chấm thử 10 câu bằng `grading_template.csv`; Claude tính kappa thử.
12. Kiểm tra trước khi bàn giao: Rubric + quy trình được nhóm/GVHD duyệt trước khi chấm chính thức.
13. Lưu sản phẩm: docs/RUBRIC_CHAM.md (đề xuất). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Word; Excel  
**Lệnh/prompt:** Prompt: CL-GV

**6. Kết quả đầu ra.** Rubric chấm kèm ví dụ.; docs/RUBRIC_CHAM.md (đề xuất) — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-SCORE.

**7. Kiểm tra và nghiệm thu.** Hai người chấm thử 10 câu; chỗ lệch quá 1 mức thì sửa rubric (kappa thử ≥ 0,6 là ngưỡng đề xuất). | PASS khi (cấp TASK): Rubric + quy trình được nhóm/GVHD duyệt trước khi chấm chính thức.  
Minh chứng cần lưu: docs/RUBRIC_CHAM.md (đề xuất). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Kappa thử < 0,6 → sửa rubric, chấm thử lại.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Kappa thử < 0,6 → sửa rubric, chấm thử lại. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 3.8; matrix nút E-M2._

### 3.9 — Quyết định cách báo cáo ngưỡng: kèm khoảng Wilson 95%, tăng số câu, hay nêu là mục tiêu; hỏi GVHD

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | E-M2 |
| Nhóm thực hiện | E |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách rubric |
| Hỗ trợ | GVHD |
| Kiểm tra | Claude Code |
| Phê duyệt | Nhóm/GVHD (GV-03) — GV-03 |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+8 · xong D+11 (nhanh D+5; phát sinh D+21) · bắt đầu muộn nhất D+44 |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của E-M2; KT 2, review 1, chờ PO/nhóm 0); giờ công dòng này: 2 |
| Hạn CSV gốc | 19/12/2026 |
| TC | TC15–TC19 |
| Có thể bắt đầu ngay | CHƯA — chờ GV-03 |

**1. Mục tiêu.** Quyết định cách báo cáo ngưỡng: kèm khoảng Wilson 95%, tăng số câu, hay nêu là mục tiêu; hỏi GVHD. Đáp ứng TC15 (Hit@5), TC16 (Câu trả lời đúng nội dung), TC17 (Có căn cứ phù hợp nguồn), TC18 (Dẫn nguồn chính xác), TC19 (Xử lý câu thiếu căn cứ / ngoài phạm vi); đóng góp mốc M4 (M4: AI_GENERATED + citation hợp lệ trên dev; E-M1, E-M2) qua E-M2.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Quyết định GVHD.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: data/eval100/README.md [✔ đã kiểm]; data/eval100/grading_template.csv [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: GV-03; Phê duyệt: GV-03; Công cụ/phần mềm: Word; Excel

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: GV-03 — CÒN CHỜ: GV-03. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Claude soạn trang phương án (prompt CL-GV): bảng Wilson n=100, n=20; 3 phương án báo cáo ngưỡng.
3. PO/nhóm mang tới GVHD (mẫu GV-03); ghi quyết định vào biên bản.
4. (CSV gốc) Mở bảng Wilson ở tab 'Tài liệu theo đồ án' (n = 100 và n = 20)
5. (CSV gốc) mang đến GVHD, hỏi chọn: tăng số câu, báo kèm khoảng tin cậy, hay nêu là mục tiêu
6. (CSV gốc) ghi quyết định
7. (E-M2) Viết rubric (đúng/một phần/sai; có căn cứ; dẫn nguồn đúng; xử lý rủi ro) theo 6 tiêu chí README.
8. (E-M2) Viết quy trình chấm độc lập + xử lý bất đồng (N-11).
9. (E-M2) Hai người chấm thử 10 câu bằng `grading_template.csv`; Claude tính kappa thử.
10. Kiểm tra trước khi bàn giao: Rubric + quy trình được nhóm/GVHD duyệt trước khi chấm chính thức.
11. Lưu sản phẩm: Quyết định GV-03 ghi trong TECHNICAL_DECISIONS (Claude ghi). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Word; Excel  
**Lệnh/prompt:** Prompt: CL-GV

**6. Kết quả đầu ra.** Quyết định bằng văn bản (email hoặc biên bản).; Quyết định GV-03 ghi trong TECHNICAL_DECISIONS (Claude ghi) — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-SCORE.

**7. Kiểm tra và nghiệm thu.** Quyết định được dùng nhất quán ở Chương 3 và 4. | PASS khi (cấp TASK): Rubric + quy trình được nhóm/GVHD duyệt trước khi chấm chính thức.  
Minh chứng cần lưu: Quyết định GV-03 ghi trong TECHNICAL_DECISIONS (Claude ghi). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Kappa thử < 0,6 → sửa rubric, chấm thử lại.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Kappa thử < 0,6 → sửa rubric, chấm thử lại. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 3.9; matrix nút E-M2._

### 3.10 — Viết tài liệu phân tích yêu cầu: yêu cầu chức năng, phi chức năng, phạm vi, mục tiêu

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | Q-DOC-01, Q-DOC-05 (chính) |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Viết báo cáo |
| Hỗ trợ | Thành viên nhóm |
| Kiểm tra | Claude Code |
| Phê duyệt | PO — — |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+13 · xong D+16 (nhanh D+8; phát sinh D+29) · bắt đầu muộn nhất D+45 |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-DOC-05; KT 2, review 1, chờ PO/nhóm 0); giờ công dòng này: 10 |
| Hạn CSV gốc | 20/12/2026 |
| TC | TC29 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DB-04 |

**1. Mục tiêu.** Viết tài liệu phân tích yêu cầu: yêu cầu chức năng, phi chức năng, phạm vi, mục tiêu. Đáp ứng TC29 (Tài liệu phân tích yêu cầu); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-DOC-05.

**2. Hiện trạng thực tế.**

- Đã có: "định hướng phát triển đồ án.docx" đã có yêu cầu chức năng/phi chức năng, phạm vi, mục tiêu, TC01–TC36.
- Chưa có: Tài liệu riêng có mã yêu cầu ↔ TC.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: docs/THIET_KE_HE_THONG.md (dự kiến) [◇ sản phẩm dự kiến]; bao-cao/Dac_Ta_Chi_Tiet_Do_An_GocDanSinh.docx [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DB-04; Phê duyệt: —; Công cụ/phần mềm: Word; Claude Code (khung)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DB-04 — CÒN CHỜ: Q-DB-04. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Claude soạn khung (prompt CL-DOC05): danh sách yêu cầu có mã, cột TC.
3. Nhóm viết nội dung; mỗi yêu cầu có mã YC-xx và TC tương ứng.
4. Claude chạy kiểm: mọi TC01–TC36 xuất hiện ≥ 1 lần.
5. (CSV gốc) Viết yêu cầu chức năng theo 3 lĩnh vực, 4 trạng thái trả lời, quản trị
6. (CSV gốc) yêu cầu phi chức năng lấy từ TC21–TC28
7. (CSV gốc) nêu phạm vi và ngoài phạm vi
8. (CSV gốc) mỗi yêu cầu có mã và TC tương ứng
9. (Q-DOC-05) Claude soạn khung tài liệu thiết kế (kiến trúc, module, dữ liệu, bảo mật), tách "đã có" và "kế hoạch".
10. (Q-DOC-05) Nhóm viết nội dung chi tiết; Claude rà số liệu khớp mã.
11. Kiểm tra trước khi bàn giao: Mọi số trong tài liệu khớp mã/DB.
12. Lưu sản phẩm: docs/PHAN_TICH_YEU_CAU.md (đề xuất) hoặc Word (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Word; Claude Code (khung)  
**Lệnh/prompt:** Prompt: CL-DOC01, CL-DOC05

**6. Kết quả đầu ra.** Tài liệu phân tích yêu cầu (TC29).; docs/PHAN_TICH_YEU_CAU.md (đề xuất) hoặc Word (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)) — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-CHAP13 (Chương 2).

**7. Kiểm tra và nghiệm thu.** Mỗi TC01–TC36 xuất hiện ở ít nhất một yêu cầu; GVHD duyệt. | PASS khi (cấp TASK): Mọi số trong tài liệu khớp mã/DB.  
Minh chứng cần lưu: docs/PHAN_TICH_YEU_CAU.md (đề xuất) hoặc Word (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 3.10; matrix nút Q-DOC-05._

### 3.11 — Viết tài liệu thiết kế: kiến trúc, mô hình dữ liệu, quy trình RAG

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | Q-DOC-05 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Thành viên nhóm — Viết báo cáo |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | PO — — |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+13 · xong D+16 (nhanh D+8; phát sinh D+29) · bắt đầu muộn nhất D+45 |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-DOC-05; KT 2, review 1, chờ PO/nhóm 0); giờ công dòng này: 10 |
| Hạn CSV gốc | 20/12/2026 |
| TC | TC30 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DB-04 |

**1. Mục tiêu.** Viết tài liệu thiết kế: kiến trúc, mô hình dữ liệu, quy trình RAG. Đáp ứng TC30 (Tài liệu thiết kế); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-DOC-05.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: docs/THIET_KE_HE_THONG.md (dự kiến) [◇ sản phẩm dự kiến]; bao-cao/Dac_Ta_Chi_Tiet_Do_An_GocDanSinh.docx [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DB-04; Phê duyệt: —; Công cụ/phần mềm: Word; Claude Code (khung)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DB-04 — CÒN CHỜ: Q-DB-04. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Gộp sơ đồ 3.3, ERD (Q-DB-04), quy trình RAG; Claude rà mọi tên tệp/module có thật bằng tìm kiếm repo.
3. (CSV gốc) Gộp kiến trúc (3.3), ERD (3.4), quy trình RAG
4. (CSV gốc) giao diện chính
5. (CSV gốc) bảo mật (scrypt, cookie, HMAC, RBAC)
6. (CSV gốc) bảng ánh xạ yêu cầu ↔ module
7. (Q-DOC-05) Claude soạn khung tài liệu thiết kế (kiến trúc, module, dữ liệu, bảo mật), tách "đã có" và "kế hoạch".
8. (Q-DOC-05) Nhóm viết nội dung chi tiết; Claude rà số liệu khớp mã.
9. Kiểm tra trước khi bàn giao: Mọi số trong tài liệu khớp mã/DB.
10. Lưu sản phẩm: docs/THIET_KE_HE_THONG.md (đề xuất). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Word; Claude Code (khung)  
**Lệnh/prompt:** Prompt: CL-DOC05

**6. Kết quả đầu ra.** Tài liệu thiết kế (TC30).; docs/THIET_KE_HE_THONG.md (đề xuất) — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-CHAP13 (Chương 2).

**7. Kiểm tra và nghiệm thu.** Mỗi thành phần nêu có tệp thật trong repo (tìm tên tệp). | PASS khi (cấp TASK): Mọi số trong tài liệu khớp mã/DB.  
Minh chứng cần lưu: docs/THIET_KE_HE_THONG.md (đề xuất). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 3.11; matrix nút Q-DOC-05._

### 3.12 — Viết nháp Chương 1: cơ sở lý luận và tình hình nghiên cứu (dùng bảng Chương 1 ở tab tham khảo)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-CHAP13 |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Viết Chương 1 |
| Hỗ trợ | Claude Code |
| Kiểm tra | GVHD |
| Phê duyệt | GVHD — — |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+55 · xong D+65 (nhanh D+37; phát sinh D+108) · bắt đầu muộn nhất D+48 (bắt đầu kế hoạch D+55 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 5/10/15 ngày LV (min/dự kiến/max của WP-CHAP13; KT 9, review 1, chờ PO/nhóm 0); giờ công dòng này: 16 |
| Hạn CSV gốc | 20/12/2026 |
| TC | TC35 |
| Có thể bắt đầu ngay | CHƯA — chờ WP-LIT, Q-DOC-05, Q-DATA-03 |

**1. Mục tiêu.** Viết nháp Chương 1: cơ sở lý luận và tình hình nghiên cứu (dùng bảng Chương 1 ở tab tham khảo). Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-CHAP13.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: bao-cao/Dac_Ta_Chi_Tiet_Do_An_GocDanSinh.docx [✔ đã kiểm]; bao-cao/định hướng phát triển đồ án.docx [✔ đã kiểm]; bao-cao/Phụ lục 8.docx [✔ đã kiểm]; bao-cao/Tài liệu tham khảo – Đồ án Góc Dân Sinh – Tài liệu theo đồ án.docx [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: WP-LIT, Q-DOC-05, Q-DATA-03; Phê duyệt: —; Công cụ/phần mềm: Word

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: WP-LIT, Q-DOC-05, Q-DATA-03 — CÒN CHỜ: WP-LIT, Q-DOC-05, Q-DATA-03. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Đọc trước: `bao-cao/Tài liệu tham khảo – Đồ án Góc Dân Sinh – Tài liệu theo đồ án.docx`.
3. Dựng khung theo bảng 15 dòng trong tài liệu tham khảo; mỗi mục 1–2 đoạn có trích dẫn APA 7.
4. Ghi số từ dùng lại từ bài KM-RAG vào bảng 7.9 ngay khi viết.
5. (CSV gốc) Dựng khung theo bảng 15 dòng ở tab 'Tài liệu theo đồ án'
6. (CSV gốc) mỗi mục 1–2 đoạn, mỗi đoạn có trích dẫn APA 7
7. (CSV gốc) kết bằng câu khoảng trống nghiên cứu
8. (CSV gốc) không lấy quá 25% từ một nguồn, không dùng lại quá 30% từ bài KM-RAG
9. Kiểm tra trước khi bàn giao: Mỗi trích dẫn có trong danh mục; tự rà tỷ lệ trùng (7.9).
10. Lưu sản phẩm: Chuong1_nhap.docx (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo GVHD kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Word  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Bản nháp Chương 1.; Chuong1_nhap.docx (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)) — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-THESIS.

**7. Kiểm tra và nghiệm thu.** Mỗi trích dẫn có trong danh mục; tự rà tỷ lệ trùng (7.9).  
Minh chứng cần lưu: Chuong1_nhap.docx (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Người nghiệm thu: GVHD. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 3.12; matrix nút WP-CHAP13._

### 3.13 — Lập kế hoạch thử nghiệm người dùng: chọn 5–8 người nhiều nhóm tuổi, lấy phiếu đồng ý

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NEEDS_VERIFICATION** (CSV gốc: Đang làm) · ưu tiên P1 |
| TASK/WP | WP-USER |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Thử nghiệm người dùng |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | GVHD (3.13) — GV-04 cho kế hoạch |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+53 · xong D+58 (nhanh D+33; phát sinh D+100) · bắt đầu muộn nhất D+53 |
| Thời lượng | 3/5/10 ngày LV (min/dự kiến/max của WP-USER; KT 5, review 0, chờ PO/nhóm 0); giờ công dòng này: 4 |
| Hạn CSV gốc | 20/12/2026 |
| TC | TC23 |
| Có thể bắt đầu ngay | CHƯA — chờ M4, GV-04 |

**1. Mục tiêu.** Lập kế hoạch thử nghiệm người dùng: chọn 5–8 người nhiều nhóm tuổi, lấy phiếu đồng ý. Đáp ứng TC23 (Dễ sử dụng); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-USER.

**2. Hiện trạng thực tế.**

- Đã có: Kịch bản/phiếu SUS nằm ở tab Google Sheet, không có trong repo.
- Chưa có: Danh sách người tham gia.
- Ghi nhận CSV gốc (15/12): Đã soạn kịch bản và phiếu SUS ở tab 'Kịch bản thử nghiệm'; chưa chọn người tham gia.
- Tệp/module liên quan: —
- Cần xác minh thêm: Trạng thái dòng NEEDS_VERIFICATION: Kịch bản/phiếu SUS nằm ở tab Google Sheet, không có trong repo.

**3. Điều kiện bắt đầu.** Tiên quyết: M4, GV-04; Phê duyệt: GV-04 cho kế hoạch; Công cụ/phần mềm: Word/Google Forms (phiếu đồng ý)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: M4, GV-04 — CÒN CHỜ: M4, GV-04. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Mở TEAM_WORK_PLAN.xlsx, sheet **MAU_13_SUS** (mẫu biểu của việc này); làm việc trên bản sao của mình.
3. Lập kế hoạch: 5–8 người, 3 nhóm tuổi, kịch bản 5 nhiệm vụ, phiếu đồng ý; gửi GVHD (mẫu GV-04) để xác nhận.
4. Danh sách người thật lưu NGOÀI repo; bảng kết quả chỉ dùng mã P01…P08 (P-08).
5. (CSV gốc) Chọn 5–8 người ở 3 nhóm tuổi (18–25, 30–45, 55+) ngoài nhóm làm
6. (CSV gốc) gửi phiếu đồng ý
7. (CSV gốc) mã hóa P01–P08, chỉ ghi nhóm tuổi
8. (CSV gốc) hẹn 30–40 phút mỗi người
9. Kiểm tra trước khi bàn giao: Đủ ≥ 5 người, có phiếu đồng ý; bảng kết quả không chứa tên thật.
10. Lưu sản phẩm: Kế hoạch thử nghiệm người dùng (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Word/Google Forms (phiếu đồng ý)  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Danh sách mã người tham gia và lịch.; Kế hoạch thử nghiệm người dùng (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)) — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-THESIS.

**7. Kiểm tra và nghiệm thu.** Đủ ≥ 5 người, có phiếu đồng ý; bảng kết quả không chứa tên thật.  
Minh chứng cần lưu: Kế hoạch thử nghiệm người dùng (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Thiếu người → báo PO/GVHD.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Thiếu người → báo PO/GVHD. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 3.13; matrix nút WP-USER._

## Giai đoạn 4 — Dữ liệu và truy hồi

### 4.1 — Thu thập văn bản LEGAL từ nguồn chính thống (Công báo, vbpl.vn): tải bản gốc, ghi URL

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P1 |
| TASK/WP | Q-DATA-01 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách nguồn và metadata |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | — — — |
| Tiếp nhận | Antigravity |
| Lịch (cơ sở) | bắt đầu D+6 · xong D+9 (nhanh D+4; phát sinh D+16) · bắt đầu muộn nhất D+68 |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-DATA-01; KT 3, review 0, chờ PO/nhóm 0); giờ công dòng này: 8 |
| Hạn CSV gốc | 22/12/2026 |
| TC | TC01, TC02 |
| Có thể bắt đầu ngay | CHƯA — chờ WP-DATASRC, Q-DATA-05 |

**1. Mục tiêu.** Thu thập văn bản LEGAL từ nguồn chính thống (Công báo, vbpl.vn): tải bản gốc, ghi URL. Đáp ứng TC01 (Độ bao phủ nhóm tri thức), TC02 (Nguồn gốc tài liệu); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-DATA-01.

**2. Hiện trạng thực tế.**

- Đã có: 9 PDF trong data/law_rag/raw; seeds.csv rỗng; 0/9 có source_url (E07).
- Chưa có: seeds.csv, URL nguồn.
- Ghi nhận CSV gốc (15/12): 9 PDF trong data/law_rag/raw; 8 tài liệu trong evidence/ có SHA; 7 ứng viên ở evidence/review chưa kiểm chứng.
- Tệp/module liên quan: data/ho_so_nguon_doi_chieu.json [✔ đã kiểm]; data/source_review_candidates.json [✔ đã kiểm]; data/law_rag/seeds.csv [✔ đã kiểm]; tools/law_rag/pipeline.py [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: WP-DATASRC, Q-DATA-05, PO-00; Phê duyệt: —; Công cụ/phần mềm: Excel; trình duyệt; Python (Antigravity chạy pipeline)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: WP-DATASRC, Q-DATA-05, PO-00 — CÒN CHỜ: WP-DATASRC, Q-DATA-05. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Đọc trước: `data/law_rag/seeds.csv`; `tools/law_rag/pipeline.py`.
3. Hiện trạng đã kiểm: `data/law_rag/seeds.csv` chỉ có dòng tiêu đề (url,domain,topic,title,doc_number,effective_from).
4. Nhóm điền nguồn LEGAL vào MAU_02_NGUON (chỉ tên miền chính thống).
5. Antigravity chuyển sang seeds.csv và chạy `python tools/law_rag/pipeline.py collect` (chỉ sau Q-DATA-05); nhóm KHÔNG tự chạy collect khi chưa được giao.
6. (CSV gốc) Chi tiết theo chủ đề ở 4.27–4.32; ở đây:
7. (CSV gốc) lập seeds.csv (url, domain, topic, title, doc_number, effective_from)
8. (CSV gốc) python tools/law_rag/pipeline.py collect
9. (CSV gốc) bản gốc lưu ở data/law_rag/raw
10. Kiểm tra trước khi bàn giao: 100% dòng có URL mở được + ngày truy cập; chỉ tên miền chính thống.
11. Lưu sản phẩm: seeds.csv có dòng LEGAL; bản gốc trong data/law_rag/raw/. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Antigravity.

**5. Công cụ.** Excel; trình duyệt; Python (Antigravity chạy pipeline)  
**Lệnh/prompt:** Lệnh: python tools/law_rag/pipeline.py collect

**6. Kết quả đầu ra.** Thư mục raw và documents.jsonl, mỗi dòng có source_url, content_sha256, captured_at.; seeds.csv có dòng LEGAL; bản gốc trong data/law_rag/raw/ — người tiếp nhận: Antigravity; việc tiếp theo dùng sản phẩm: Q-DATA-07; WP-COLLECT.

**7. Kiểm tra và nghiệm thu.** Chạy collect: số dòng OK bằng số dòng seeds hợp lệ; dòng FAILED được xử lý hoặc loại. | PASS khi (cấp TASK): 100% dòng có URL mở được + ngày truy cập; chỉ tên miền chính thống.  
Minh chứng cần lưu: `.agent-workspace/logs/dotbấtkỳ_q-data-01_*.log` + commit trên nhánh `dotbấtkỳ/q-data-01` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- URL chết → tìm bản trên vbpl.vn/Công báo, ghi chú.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: URL chết → tìm bản trên vbpl.vn/Công báo, ghi chú. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.1; matrix nút Q-DATA-01._

### 4.2 — Thu thập thủ tục ADMIN khu vực TP.HCM từ Cổng Dịch vụ công quốc gia và CSDL thủ tục hành chính

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P1 |
| TASK/WP | Q-DATA-07 |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — vai trò do PO phân công |
| Hỗ trợ | PO |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude (DB thử); PO (DB thật, PO-09) — DB thử: hồ sơ lượt chạy. DB thật: PO-09. |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+13 · xong D+18 (nhanh D+10; phát sinh D+32) · bắt đầu muộn nhất D+13 |
| Thời lượng | 3/5/8 ngày LV (min/dự kiến/max của Q-DATA-07; KT 3, review 1, chờ PO/nhóm 1); giờ công dòng này: 8 |
| Hạn CSV gốc | 23/12/2026 |
| TC | TC01, TC02 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DB-01A, M1, Q-DATA-02, WP-META, PO-09 |

**1. Mục tiêu.** Thu thập thủ tục ADMIN khu vực TP.HCM từ Cổng Dịch vụ công quốc gia và CSDL thủ tục hành chính. Đáp ứng TC01 (Độ bao phủ nhóm tri thức), TC02 (Nguồn gốc tài liệu); đóng góp mốc M2 (M2: ≥3 văn bản published + withdraw) qua Q-DATA-07.

**2. Hiện trạng thực tế.**

- Đã có: public/verified-procedures.json; sql/Cap_Nhat_Du_Lieu_Thu_Tuc_That_Nghiep_2026.sql; DB chỉ có 1 knowledge_item ADMIN ở trạng thái draft (E04).
- Chưa có: Bảng thủ tục TP.HCM; nạp DB.
- Ghi nhận CSV gốc (15/12): Có verified-procedures.json, sql/Cap_Nhat_Du_Lieu_Thu_Tuc_That_Nghiep_2026.sql, evidence/thu-tuc; cần liệt kê thủ tục đã phủ.
- Tệp/module liên quan: tools/law_rag/pipeline.py [✔ đã kiểm]; tools/library/import-local.cjs [✔ đã kiểm]; data/law_rag/processed/documents.jsonl [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DB-01A, M1, Q-DATA-02, WP-META, PO-09; Phê duyệt: DB thử: hồ sơ lượt chạy. DB thật: PO-09.; Công cụ/phần mềm: Trình duyệt (dichvucong.gov.vn, cổng TP.HCM); Excel; Quyền DB: DB thử qua hồ sơ lượt chạy Claude phát hành (gói SQL-TEST); DB thật cần phê duyệt PO

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DB-01A, M1, Q-DATA-02, WP-META, PO-09 — CÒN CHỜ: Q-DB-01A, M1, Q-DATA-02, WP-META, PO-09. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Với mỗi thủ tục ADMIN được hỏi trong bộ 100 câu: mở Cổng DVC quốc gia, ghi mã thủ tục, cơ quan, URL, ngày truy cập vào MAU_02_NGUON.
3. Ghi phạm vi "TP.HCM" khi thủ tục là của địa phương.
4. (CSV gốc) Lấy mã thủ tục từ Cổng DVC quốc gia, lọc TP.HCM
5. (CSV gốc) mỗi thủ tục ghi tên, cơ quan, hồ sơ, thời hạn, lệ phí, căn cứ pháp lý, URL
6. (CSV gốc) nạp vào verified-procedures.json hoặc SQL Cap_Nhat_…
7. (CSV gốc) người thứ hai duyệt
8. (Q-DATA-07) Viết lệnh nạp 9 tài liệu thành draft (`file_asset` SHA-256, `source_snapshot`, `knowledge_version`), idempotent, mặc định `--dry-run`.
9. (Q-DATA-07) Chạy `--apply` 2 lần trên DB thử nghiệm phục hồi (hồ sơ lượt chạy) → không trùng.
10. (Q-DATA-07) Sau nghiệm thu, PO chạy `--apply` trên DB thật theo PO_ACTION_GUIDE (PO-09).
11. Kiểm tra trước khi bàn giao: Lần 2 không tạo bản ghi mới; mọi bản ghi ở trạng thái draft; 0 published mới.
12. Lưu sản phẩm: Danh sách thủ tục ADMIN (MAU_02_NGUON). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Trình duyệt (dichvucong.gov.vn, cổng TP.HCM); Excel  
**Lệnh/prompt:** Prompt: AG-DATA07

**6. Kết quả đầu ra.** Bảng thủ tục kèm URL (mục tiêu đề xuất 20–25, chốt với GVHD).; Danh sách thủ tục ADMIN (MAU_02_NGUON) — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: REVIEW-4.8; Q-RAG-05.

**7. Kiểm tra và nghiệm thu.** Mỗi thủ tục khớp nguyên văn trang gốc ở 5 trường; mẫu 5 thủ tục được người thứ hai kiểm, không sai trường nào. | PASS khi (cấp TASK): Lần 2 không tạo bản ghi mới; mọi bản ghi ở trạng thái draft; 0 published mới.  
Minh chứng cần lưu: Danh sách thủ tục ADMIN (MAU_02_NGUON). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Trùng bản ghi → sửa khóa idempotent; DB thật lỗi → dừng, khôi phục theo RUNBOOK.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Trùng bản ghi → sửa khóa idempotent; DB thật lỗi → dừng, khôi phục theo RUNBOOK. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.2; matrix nút Q-DATA-07._

### 4.3 — Thu thập nội dung SCAM từ nguồn chính thống (Bộ Công an, Công điện 29/CĐ-TTg, cẩm nang), ghi quy tắc không gán nhãn cá nhân

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P1 |
| TASK/WP | WP-DATASRC |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách nguồn và metadata |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | — — — |
| Tiếp nhận | Antigravity |
| Lịch (cơ sở) | bắt đầu D+0 · xong D+3 (nhanh D+2; phát sinh D+6) · bắt đầu muộn nhất D+6 |
| Thời lượng | 2/3/6 ngày LV (min/dự kiến/max của WP-DATASRC; KT 3, review 0, chờ PO/nhóm 0); giờ công dòng này: 6 |
| Hạn CSV gốc | 23/12/2026 |
| TC | TC01, TC02 |
| Có thể bắt đầu ngay | CÓ (sau T0) |

**1. Mục tiêu.** Thu thập nội dung SCAM từ nguồn chính thống (Bộ Công an, Công điện 29/CĐ-TTg, cẩm nang), ghi quy tắc không gán nhãn cá nhân. Đáp ứng TC01 (Độ bao phủ nhóm tri thức), TC02 (Nguồn gốc tài liệu); đóng góp mốc M2 (M2: ≥3 văn bản published + withdraw) qua WP-DATASRC.

**2. Hiện trạng thực tế.**

- Đã có: public/scam-official-references.json (items); không thấy số điện thoại; có 4 chuỗi số 10 chữ số (nhiều khả năng là ID trong URL bài báo – cần kiểm).
- Chưa có: Bảng SCAM đầy đủ.
- Ghi nhận CSV gốc (15/12): Có scam-official-references.json, cẩm nang PDF trong public/downloads, test-scam-handbook.
- Tệp/module liên quan: data/law_rag/raw/ [✔ đã kiểm]; data/law_rag/text/ [✔ đã kiểm]; data/law_rag/processed/documents.jsonl [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-00; Phê duyệt: —; Công cụ/phần mềm: Trình duyệt; Excel

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-00 — đã thỏa. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Mở TEAM_WORK_PLAN.xlsx, sheet **MAU_02_NGUON** (mẫu biểu của việc này); làm việc trên bản sao của mình.
3. Chỉ lấy cảnh báo của cơ quan chức năng; KHÔNG ghi tên/SĐT/số tài khoản của cá nhân, tổ chức bị nghi lừa đảo.
4. (CSV gốc) Chỉ lấy cảnh báo từ cơ quan chức năng
5. (CSV gốc) mỗi mục ghi hình thức lừa đảo, dấu hiệu, cách xử lý, kênh trình báo, URL
6. (CSV gốc) không ghi tên, số điện thoại, tài khoản của cá nhân hay tổ chức bị cho là lừa đảo
7. (CSV gốc) chạy test-scam-*
8. Kiểm tra trước khi bàn giao: test:offline (test-scam-*) PASS; tìm số điện thoại và số tài khoản trong JSON: 0 kết quả.
9. Lưu sản phẩm: Danh mục nguồn SCAM (MAU_02_NGUON). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Antigravity.

**5. Công cụ.** Trình duyệt; Excel  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Bảng nội dung SCAM; public/scam-official-references.json.; Danh mục nguồn SCAM (MAU_02_NGUON) — người tiếp nhận: Antigravity; việc tiếp theo dùng sản phẩm: WP-META; Q-DATA-01.

**7. Kiểm tra và nghiệm thu.** test:offline (test-scam-*) PASS; tìm số điện thoại và số tài khoản trong JSON: 0 kết quả.  
Minh chứng cần lưu: Danh mục nguồn SCAM (MAU_02_NGUON). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Không tìm thấy bản gốc trên nguồn chính thống → đánh dấu, báo Claude; không lấy từ trang không chính thống.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-08. Xử lý: Không tìm thấy bản gốc trên nguồn chính thống → đánh dấu, báo Claude; không lấy từ trang không chính thống. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.3; matrix nút WP-DATASRC._

### 4.4 — Trích xuất PDF thành văn bản, chia đoạn, tạo chunks.jsonl (tools/law_rag)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P1 |
| TASK/WP | Q-DATA-08 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | Thành viên nhóm — Thu thập dữ liệu theo nhóm câu hỏi |
| Kiểm tra | Claude Code |
| Phê duyệt | PO (D10) — Phạm vi theo PO-07 (D10) |
| Tiếp nhận | Antigravity |
| Lịch (cơ sở) | bắt đầu D+30 · xong D+34 (nhanh D+18; phát sinh D+63) · bắt đầu muộn nhất D+67 |
| Thời lượng | 2/4/8 ngày LV (min/dự kiến/max của Q-DATA-08; KT 4, review 0, chờ PO/nhóm 0) |
| Hạn CSV gốc | 24/12/2026 |
| TC | TC08 |
| Có thể bắt đầu ngay | CHƯA — chờ PO-07 |

**1. Mục tiêu.** Trích xuất PDF thành văn bản, chia đoạn, tạo chunks.jsonl (tools/law_rag). Đáp ứng TC08 (Tra cứu tri thức); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-DATA-08.

**2. Hiện trạng thực tế.**

- Đã có: chunks.jsonl 389 đoạn nhưng chỉ từ 8/9 tài liệu: Luật Việc làm 74/2025/QH15 có intake_status=requires_ocr và 0 đoạn (E07). Ghi chú CSV "389 đoạn từ 9 tài liệu" không chính xác.
- Chưa có: OCR/bản văn bản cho Luật Việc làm; kiểm mẫu.
- Ghi nhận CSV gốc (15/12): pipeline.py chạy được: 389 đoạn từ 9 tài liệu (chunks.jsonl), đoạn trung vị khoảng 1.000 ký tự.
- Tệp/module liên quan: tools/library/import-local.cjs [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-07; Phê duyệt: Phạm vi theo PO-07 (D10); Công cụ/phần mềm: Excel; trình duyệt; công cụ nạp `tools/library/import-local.cjs`

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-07 — CÒN CHỜ: PO-07. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) python tools/law_rag/pipeline.py process
3. (CSV gốc) mở 10 đoạn ngẫu nhiên đối chiếu PDF
4. (CSV gốc) kiểm đoạn bị cắt giữa câu
5. (CSV gốc) PDF ảnh quét xử lý ở 4.33
6. Kiểm tra trước khi bàn giao: Số đoạn khớp lệnh đếm dòng; mẫu 30 đoạn đúng nội dung và không cắt giữa câu (xem 4.33).
7. Lưu sản phẩm: Tài liệu nguồn đã tải + phiếu. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Antigravity.

**5. Công cụ.** Excel; trình duyệt; công cụ nạp `tools/library/import-local.cjs`  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** chunks.jsonl và bảng số đoạn theo lĩnh vực.; Tài liệu nguồn đã tải + phiếu — người tiếp nhận: Antigravity; việc tiếp theo dùng sản phẩm: E-M1.

**7. Kiểm tra và nghiệm thu.** Số đoạn khớp lệnh đếm dòng; mẫu 30 đoạn đúng nội dung và không cắt giữa câu (xem 4.33).  
Minh chứng cần lưu: `.agent-workspace/logs/dotbấtkỳ_q-data-08_*.log` + commit trên nhánh `dotbấtkỳ/q-data-08` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- D10 chưa chốt → chưa thu thập mới.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: D10 chưa chốt → chưa thu thập mới. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.4; matrix nút Q-DATA-08._

### 4.5 — Gán siêu dữ liệu bắt buộc cho từng tài liệu: nguồn, phiên bản, hiệu lực, phạm vi, lĩnh vực, địa phương

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Đang làm) · ưu tiên P0 |
| TASK/WP | Q-DATA-02, WP-META (chính) |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách nguồn và metadata |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | — — — |
| Tiếp nhận | Antigravity |
| Lịch (cơ sở) | bắt đầu D+9 · xong D+13 (nhanh D+7; phát sinh D+24) · bắt đầu muộn nhất D+9 |
| Thời lượng | 2/4/8 ngày LV (min/dự kiến/max của WP-META; KT 4, review 0, chờ PO/nhóm 0); giờ công dòng này: 6 |
| Hạn CSV gốc | 24/12/2026 |
| TC | TC03 |
| Có thể bắt đầu ngay | CHƯA — chờ WP-DATASRC, Q-DATA-02 |

**1. Mục tiêu.** Gán siêu dữ liệu bắt buộc cho từng tài liệu: nguồn, phiên bản, hiệu lực, phạm vi, lĩnh vực, địa phương. Đáp ứng TC03 (Đầy đủ siêu dữ liệu); đóng góp mốc M2 (M2: ≥3 văn bản published + withdraw) qua WP-META.

**2. Hiện trạng thực tế.**

- Đã có: 9/9 tài liệu trống doc_number, effective_from, url, source_url (E07).
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): documents.jsonl: cả 9 tài liệu thiếu url, doc_number, effective_from, nên chưa đạt TC03.
- Tệp/module liên quan: data/law_rag/processed/documents.jsonl [✔ đã kiểm]; tools/law_rag/check_metadata.py (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: WP-DATASRC, Q-DATA-02; Phê duyệt: —; Công cụ/phần mềm: Excel; `check_metadata.py` (sau Q-DATA-02)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: WP-DATASRC, Q-DATA-02 — CÒN CHỜ: WP-DATASRC, Q-DATA-02. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. KHÔNG sửa tay `data/law_rag/processed/documents.jsonl` (dữ liệu xử lý); điền MAU_03_METADATA rồi Antigravity nạp bằng công cụ Q-DATA-02.
3. Sau khi nạp, chạy `python tools/law_rag/check_metadata.py` (khi đã có) và gửi log cho Claude.
4. (CSV gốc) Mỗi tài liệu điền doc_number, effective_from, source_url, issuer, domain, topic, địa phương
5. (CSV gốc) viết script kiểm trường rỗng
6. (CSV gốc) sửa đến khi 0 rỗng
7. Giao Antigravity: PO dán prompt AG-DATA02 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
8. Kiểm tra trước khi bàn giao: `check_metadata.py` báo 0 thiếu cho tài liệu dùng hỏi đáp.
9. Lưu sản phẩm: MAU_03_METADATA đầy đủ; log check_metadata. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Antigravity.

**5. Công cụ.** Excel; `check_metadata.py` (sau Q-DATA-02)  
**Lệnh/prompt:** Prompt: AG-DATA02; Lệnh: python tools/law_rag/check_metadata.py

**6. Kết quả đầu ra.** Báo cáo kiểm siêu dữ liệu: 100% đủ trường.; MAU_03_METADATA đầy đủ; log check_metadata — người tiếp nhận: Antigravity; việc tiếp theo dùng sản phẩm: Q-DATA-07; REVIEW-4.8.

**7. Kiểm tra và nghiệm thu.** Script báo 0 tài liệu thiếu trường; mẫu 5 tài liệu so với trang gốc khớp. | PASS khi (cấp TASK): `check_metadata.py` báo 0 thiếu cho tài liệu dùng hỏi đáp.  
Minh chứng cần lưu: `.agent-workspace/logs/dot—_wp-meta_*.log` + commit trên nhánh `dot—/wp-meta` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Mâu thuẫn hiệu lực → ghi cả hai nguồn, hỏi người duyệt.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Mâu thuẫn hiệu lực → ghi cả hai nguồn, hỏi người duyệt. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.5; matrix nút WP-META._

### 4.6 — Đối chiếu hiệu lực và phạm vi áp dụng của từng văn bản với nguồn chính thống

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P0 |
| TASK/WP | WP-META |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách nguồn và metadata |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | — — — |
| Tiếp nhận | Antigravity |
| Lịch (cơ sở) | bắt đầu D+9 · xong D+13 (nhanh D+7; phát sinh D+24) · bắt đầu muộn nhất D+9 |
| Thời lượng | 2/4/8 ngày LV (min/dự kiến/max của WP-META; KT 4, review 0, chờ PO/nhóm 0); giờ công dòng này: 0,5/văn bản |
| Hạn CSV gốc | 25/12/2026 |
| TC | TC05 |
| Có thể bắt đầu ngay | CHƯA — chờ WP-DATASRC, Q-DATA-02 |

**1. Mục tiêu.** Đối chiếu hiệu lực và phạm vi áp dụng của từng văn bản với nguồn chính thống. Đáp ứng TC05 (Kiểm soát hiệu lực); đóng góp mốc M2 (M2: ≥3 văn bản published + withdraw) qua WP-META.

**2. Hiện trạng thực tế.**

- Đã có: 389/389 đoạn verified=false.
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): Mọi đoạn trong chunks.jsonl có verified=false; README ghi nguồn 'chưa kiểm chứng pháp lý'.
- Tệp/module liên quan: data/law_rag/processed/documents.jsonl [✔ đã kiểm]; tools/law_rag/check_metadata.py (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: WP-DATASRC, Q-DATA-02; Phê duyệt: —; Công cụ/phần mềm: Trình duyệt (vbpl.vn, Công báo); Excel

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: WP-DATASRC, Q-DATA-02 — CÒN CHỜ: WP-DATASRC, Q-DATA-02. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Mỗi văn bản một dòng MAU_04_HIEULUC; người duyệt phải KHÁC người soạn (ghi mã thành viên).
3. Văn bản hết hiệu lực → đề xuất "retired" cho người duyệt trên trang quản trị (không xóa).
4. (CSV gốc) Mở trang gốc trên Công báo hoặc vbpl.vn
5. (CSV gốc) điền phiếu: số hiệu, ngày hiệu lực, còn hiệu lực hay bị thay thế, văn bản thay thế, phạm vi áp dụng
6. (CSV gốc) người duyệt khác người soạn ký
7. (CSV gốc) văn bản hết hiệu lực chuyển 'retired'
8. Kiểm tra trước khi bàn giao: `check_metadata.py` báo 0 thiếu cho tài liệu dùng hỏi đáp.
9. Lưu sản phẩm: MAU_04_HIEULUC. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Antigravity.

**5. Công cụ.** Trình duyệt (vbpl.vn, Công báo); Excel  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Phiếu rà soát nguồn cho từng văn bản.; MAU_04_HIEULUC — người tiếp nhận: Antigravity; việc tiếp theo dùng sản phẩm: Q-DATA-07; REVIEW-4.8.

**7. Kiểm tra và nghiệm thu.** 100% văn bản dùng hỏi đáp có phiếu; mẫu 3 phiếu kiểm lại bởi người khác khớp. | PASS khi (cấp TASK): `check_metadata.py` báo 0 thiếu cho tài liệu dùng hỏi đáp.  
Minh chứng cần lưu: MAU_04_HIEULUC. Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Mâu thuẫn hiệu lực → ghi cả hai nguồn, hỏi người duyệt.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Mâu thuẫn hiệu lực → ghi cả hai nguồn, hỏi người duyệt. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.6; matrix nút WP-META._

### 4.7 — Tính SHA-256 cho tệp nguồn, nạp file_asset và source_snapshot

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P0 |
| TASK/WP | Q-DATA-07 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | PO |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude (DB thử); PO (DB thật, PO-09) — DB thử: hồ sơ lượt chạy. DB thật: PO-09. |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+13 · xong D+18 (nhanh D+10; phát sinh D+32) · bắt đầu muộn nhất D+13 |
| Thời lượng | 3/5/8 ngày LV (min/dự kiến/max của Q-DATA-07; KT 3, review 1, chờ PO/nhóm 1) |
| Hạn CSV gốc | 25/12/2026 |
| TC | TC02 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DB-01A, Q-DATA-02, M1, WP-META, PO-09 |

**1. Mục tiêu.** Tính SHA-256 cho tệp nguồn, nạp file_asset và source_snapshot. Đáp ứng TC02 (Nguồn gốc tài liệu); đóng góp mốc M2 (M2: ≥3 văn bản published + withdraw) qua Q-DATA-07.

**2. Hiện trạng thực tế.**

- Đã có: DB: source_snapshot = 8; 9 PDF law_rag chưa nạp.
- Chưa có: Nạp law_rag vào file_asset/source_snapshot.
- Ghi nhận CSV gốc (15/12): 8 tài liệu mẫu trong SQL có SHA gốc; chưa thấy 9 PDF của law_rag được nạp vào source_snapshot.
- Tệp/module liên quan: tools/law_rag/pipeline.py [✔ đã kiểm]; tools/library/import-local.cjs [✔ đã kiểm]; data/law_rag/processed/documents.jsonl [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DB-01A, Q-DATA-02, M1, WP-META, PO-09; Phê duyệt: DB thử: hồ sơ lượt chạy. DB thật: PO-09.; Công cụ/phần mềm: Antigravity; Python; SQL Server; Quyền DB: DB thử qua hồ sơ lượt chạy Claude phát hành (gói SQL-TEST); DB thật cần phê duyệt PO

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DB-01A, Q-DATA-02, M1, WP-META, PO-09 — CÒN CHỜ: Q-DB-01A, Q-DATA-02, M1, WP-META, PO-09. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Tính SHA-256 mọi tệp (collect đã ghi content_sha256; tệp tải tay dùng sha256sum)
3. (CSV gốc) node tools/bulk/upload-all-available.cjs --audit
4. (CSV gốc) sao lưu SQL
5. (CSV gốc) --apply --backup-confirmed
6. Giao Antigravity: PO dán prompt AG-DATA07 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
7. (Q-DATA-07) Viết lệnh nạp 9 tài liệu thành draft (`file_asset` SHA-256, `source_snapshot`, `knowledge_version`), idempotent, mặc định `--dry-run`.
8. (Q-DATA-07) Chạy `--apply` 2 lần trên DB thử nghiệm phục hồi (hồ sơ lượt chạy) → không trùng.
9. (Q-DATA-07) Sau nghiệm thu, PO chạy `--apply` trên DB thật theo PO_ACTION_GUIDE (PO-09).
10. Kiểm tra trước khi bàn giao: Lần 2 không tạo bản ghi mới; mọi bản ghi ở trạng thái draft; 0 published mới.
11. Lưu sản phẩm: 9 draft trên DB thật. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Antigravity; Python; SQL Server  
**Lệnh/prompt:** Prompt: AG-DATA07

**6. Kết quả đầu ra.** Bảng băm khớp; bản ghi file_asset và source_snapshot ở trạng thái chờ duyệt.; 9 draft trên DB thật — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: REVIEW-4.8; Q-RAG-05.

**7. Kiểm tra và nghiệm thu.** Tính lại băm từ tệp khớp 100% với SQL; chạy --apply lần hai không tạo bản ghi trùng. | PASS khi (cấp TASK): Lần 2 không tạo bản ghi mới; mọi bản ghi ở trạng thái draft; 0 published mới.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2b_q-data-07_*.log` + commit trên nhánh `dot2b/q-data-07` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Trùng bản ghi → sửa khóa idempotent; DB thật lỗi → dừng, khôi phục theo RUNBOOK.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Trùng bản ghi → sửa khóa idempotent; DB thật lỗi → dừng, khôi phục theo RUNBOOK. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.7; matrix nút Q-DATA-07._

### 4.8 — Chạy kiểm duyệt ba vai trò cho 100% tài liệu dùng hỏi đáp (tác giả, người duyệt, người công bố là ba người khác nhau)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **BLOCKED** (CSV gốc: Đang làm) · ưu tiên P0 |
| TASK/WP | REVIEW-4.8 |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — author / reviewer / publisher (3 người khác nhau) |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | PO — PO (tài khoản thật); 3 người khác nhau |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+19 · xong D+23 (nhanh D+13; phát sinh D+42) · bắt đầu muộn nhất D+18 (bắt đầu kế hoạch D+19 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 2/4/8 ngày LV (min/dự kiến/max của REVIEW-4.8; KT 3, review 0, chờ PO/nhóm 1) |
| Hạn CSV gốc | 26/12/2026 |
| TC | TC04 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DATA-06A, Q-DATA-07, WP-META |

**1. Mục tiêu.** Chạy kiểm duyệt ba vai trò cho 100% tài liệu dùng hỏi đáp (tác giả, người duyệt, người công bố là ba người khác nhau). Đáp ứng TC04 (Kiểm duyệt tài liệu); đóng góp mốc M2 (M2: ≥3 văn bản published + withdraw) qua REVIEW-4.8.

**2. Hiện trạng thực tế.**

- Đã có: Mã workflow.service.ts cấm tự duyệt/tự công bố; DB: moderation_event = 0, KHÔNG có tài khoản publisher/admin (publisher 0, admin 0) (E04).
- Chưa có: Tài khoản publisher; tài liệu đủ metadata (4.5/4.6).
- Ghi nhận CSV gốc (15/12): Mã kiểm duyệt 3 vai trò có (workflow.service.ts, cấm tự duyệt); chưa thấy hồ sơ kiểm duyệt cho dữ liệu thật.
- Tệp/module liên quan: public/admin.html [✔ đã kiểm]; src/admin/workflow.service.ts [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DATA-06A, Q-DATA-07, WP-META; Phê duyệt: PO (tài khoản thật); 3 người khác nhau; Công cụ/phần mềm: Trình duyệt (trang quản trị `public/admin.html`), tài khoản Q-DATA-06A; Tài khoản: tài khoản nghiệp vụ thật (PO-04)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DATA-06A, Q-DATA-07, WP-META — CÒN CHỜ: Q-DATA-06A, Q-DATA-07, WP-META. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Phân vai theo chủ đề (4.38)
3. (CSV gốc) author nhập, reviewer kiểm theo phiếu 4.6, publisher công bố
4. (CSV gốc) mỗi bước ghi vào moderation_event
5. (REVIEW-4.8) Tác giả mở trang quản trị, chọn văn bản draft, kiểm metadata theo phiếu WP-META, gửi duyệt.
6. (REVIEW-4.8) Người duyệt so nội dung với văn bản gốc (URL chính thống), ghi nhận xét, duyệt hoặc trả lại.
7. (REVIEW-4.8) Người công bố kiểm hiệu lực (phiếu 4.6) rồi công bố.
8. (REVIEW-4.8) Ghi thời gian bắt đầu/kết thúc mỗi bước vào mẫu `Mau_ThoiGianDuyet` (dùng cho Q-DATA-06B).
9. Kiểm tra trước khi bàn giao: Mỗi văn bản published có 3 sự kiện moderation_event của 3 người khác nhau (Claude truy vấn chỉ đọc).
10. Lưu sản phẩm: ≥ 3 văn bản published (M2), tiếp tục tới 100% theo D10. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Trình duyệt (trang quản trị `public/admin.html`), tài khoản Q-DATA-06A  
**Lệnh/prompt:** Prompt: CL-VERIFY-RO

**6. Kết quả đầu ra.** Nhật ký moderation_event đủ 3 vai trò cho mỗi văn bản.; ≥ 3 văn bản published (M2), tiếp tục tới 100% theo D10 — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-DATA-06B; Q-RAG-05; N-10.

**7. Kiểm tra và nghiệm thu.** Văn bản đã công bố có author, reviewer, publisher là ba người khác nhau; thử tự duyệt bị chặn. | PASS khi (cấp TASK): Mỗi văn bản published có 3 sự kiện moderation_event của 3 người khác nhau (Claude truy vấn chỉ đọc).  
Minh chứng cần lưu: ≥ 3 văn bản published (M2), tiếp tục tới 100% theo D10. Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Hệ thống cho tự duyệt → DỪNG, báo Claude (lỗi bảo mật).
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-08, RK-09. Xử lý: Hệ thống cho tự duyệt → DỪNG, báo Claude (lỗi bảo mật). · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.8; matrix nút REVIEW-4.8._

### 4.9 — Lập chỉ mục ChromaDB bằng mô hình nhúng đa ngôn ngữ đang dùng; chỉ đổi mô hình nếu Hit@5 sơ bộ không đạt

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P0 |
| TASK/WP | Q-RAG-05 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+24 · xong D+27 (nhanh D+16; phát sinh D+49) · bắt đầu muộn nhất D+32 |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-RAG-05; KT 2, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 25/12/2026 |
| TC | TC08 |
| Có thể bắt đầu ngay | CHƯA — chờ REVIEW-4.8, Q-RAG-04, Q-DATA-07, M2 |

**1. Mục tiêu.** Lập chỉ mục ChromaDB bằng mô hình nhúng đa ngôn ngữ đang dùng; chỉ đổi mô hình nếu Hit@5 sơ bộ không đạt. Đáp ứng TC08 (Tra cứu tri thức); đóng góp mốc M3 (M3: hybrid từ chỉ mục published, tham số chọn trên dev) qua Q-RAG-05.

**2. Hiện trạng thực tế.**

- Đã có: Chroma cục bộ có 389 embeddings (E08) nhưng thư mục bị .gitignore; không nối backend; chứa cả đoạn chưa duyệt.
- Chưa có: Tái lập được; chỉ đoạn đã duyệt.
- Ghi nhận CSV gốc (15/12): GitHub a3e6d4b (15/12): chỉ mục Chroma đã lập trên máy nhóm (389 đoạn) nhưng thư mục data/law_rag/chroma/ nay nằm trong .gitignore và tệp chroma.sqlite3 rỗng cũ đã bị gỡ khỏi repo. Ai tải repo về phải chạy lại pipeline.py index. Chưa nối vào backend (xem 4.17).
- Tệp/module liên quan: tools/law_rag/export_published.py (dự kiến) [◇ sản phẩm dự kiến]; data/law_rag/chroma/ [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: REVIEW-4.8, Q-RAG-04, Q-DATA-07, M2; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; Python

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: REVIEW-4.8, Q-RAG-04, Q-DATA-07, M2 — CÒN CHỜ: REVIEW-4.8, Q-RAG-04, Q-DATA-07, M2. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) python tools/law_rag/pipeline.py index sau khi chỉ còn đoạn đã duyệt
3. (CSV gốc) ghi tên và phiên bản mô hình, số đoạn
4. (CSV gốc) python tools/law_rag/search.py thử 10 câu
5. Giao Antigravity: PO dán prompt AG-RAG05 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
6. (Q-RAG-05) Viết `export_published.py`: chỉ lấy phiên bản thỏa PUBLIC_VISIBILITY; mỗi đoạn mang version_id, domain, province, effective_from/to, dieu/khoan.
7. (Q-RAG-05) Dựng lại toàn bộ chỉ mục; manifest ghi version_id + SHA-256 + thời điểm.
8. Kiểm tra trước khi bàn giao: DB thử có 1 published, 1 withdrawn, 1 hết hiệu lực → chỉ mục chỉ chứa bản published còn hiệu lực; `count()` khớp số đoạn xuất.
9. Lưu sản phẩm: Chỉ mục + manifest. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Python  
**Lệnh/prompt:** Prompt: AG-RAG05

**6. Kết quả đầu ra.** Chroma có số đoạn bằng số đoạn đã duyệt.; Chỉ mục + manifest — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-RAG-01.

**7. Kiểm tra và nghiệm thu.** count() của collection bằng số dòng chunk đã duyệt; 10 câu thử trả đoạn đúng chủ đề (đo chính thức ở 4.13). | PASS khi (cấp TASK): DB thử có 1 published, 1 withdrawn, 1 hết hiệu lực → chỉ mục chỉ chứa bản published còn hiệu lực; `count()` khớp số đoạn xuất.  
Minh chứng cần lưu: `.agent-workspace/logs/dot3_q-rag-05_*.log` + commit trên nhánh `dot3/q-rag-05` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Lệch số đoạn → không dùng chỉ mục, báo Claude.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-15. Xử lý: Lệch số đoạn → không dùng chỉ mục, báo Claude. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.9; matrix nút Q-RAG-05._

### 4.10 — Cài truy xuất lai: BM25 và vector, hợp nhất kết quả

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P1 |
| TASK/WP | Q-RAG-01 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+27 · xong D+32 (nhanh D+19; phát sinh D+57) · bắt đầu muộn nhất D+35 |
| Thời lượng | 3/5/8 ngày LV (min/dự kiến/max của Q-RAG-01; KT 4, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 26/12/2026 |
| TC | TC08, TC15 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-RAG-05 |

**1. Mục tiêu.** Cài truy xuất lai: BM25 và vector, hợp nhất kết quả. Đáp ứng TC08 (Tra cứu tri thức), TC15 (Hit@5); đóng góp mốc M3 (M3: hybrid từ chỉ mục published, tham số chọn trên dev) qua Q-RAG-01.

**2. Hiện trạng thực tế.**

- Đã có: bm25_search.py, hybrid_search.py, eval_hit5.py tồn tại; rank-bm25 0.2.2 và underthesea 9.5.0 có trong .venv nhưng không có trong requirements-rag.txt (E09); 0 test cho các script này. Cập nhật 16/12: requirements đủ gói (Q-RAG-02), 32 unittest (Q-RAG-03/Q-FIX-01b), lọc verified mặc định. Chưa thử tiêu chí BM25/vector trên dữ liệu đã duyệt.
- Chưa có: Requirements, test, lọc verified.
- Ghi nhận CSV gốc (15/12): GitHub a3e6d4b: có tools/law_rag/bm25_search.py (221 dòng), hybrid_search.py (304), eval_hit5.py (230). Còn thiếu: rank-bm25 và underthesea chưa có trong requirements-rag.txt; 3 tệp .pyc đang được theo dõi bởi Git; chưa có test; trường verified bị gán cứng False trong kết quả, chưa phải bộ lọc (xem 4.39). Chưa có số đo chính thức.
- Tệp/module liên quan: tools/law_rag/serve.py (dự kiến) [◇ sản phẩm dự kiến]; tools/law_rag/hybrid_search.py [✔ đã kiểm]; src/search/ [✔ đã kiểm]; src/assistant/ [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-RAG-05; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; Python; TypeScript

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-RAG-05 — CÒN CHỜ: Q-RAG-05. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Cài rank-bm25 (cần mạng, ngoài môi trường này)
3. (CSV gốc) thử tách từ tiếng Việt bằng underthesea hoặc pyvi
4. (CSV gốc) hợp nhất bằng RRF (4.18)
5. (CSV gốc) test đơn vị
6. Giao Antigravity: PO dán prompt AG-RAG01 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
7. (Q-RAG-01) `serve.py` (`http.server`, chỉ 127.0.0.1); `RetrievalClient` trong NestJS; `RAG_MODE` + `RAG_STRICT`; NestJS kiểm lại version_id trong SQL; fallback có đánh dấu.
8. Kiểm tra trước khi bàn giao: Top-5 trùng `python tools/law_rag/hybrid_search.py "<câu>"`; tắt dịch vụ: vận hành → lexical có cờ, strict → lỗi; bản withdraw trong chỉ mục cũ không xuất hiện.
9. Lưu sản phẩm: Dịch vụ truy hồi + client. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Python; TypeScript  
**Lệnh/prompt:** Prompt: AG-RAG01; Lệnh: python tools/law_rag/hybrid_search.py "<câu>"

**6. Kết quả đầu ra.** Hàm truy hồi lai có test.; Dịch vụ truy hồi + client — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-RAG-06; Q-LLM-01; Q-EVAL-05; Q-TEST-02.

**7. Kiểm tra và nghiệm thu.** Câu chứa từ khóa hiếm (số hiệu văn bản) trả đúng đoạn nhờ BM25; câu diễn đạt khác trả đúng nhờ vector. | PASS khi (cấp TASK): Top-5 trùng `python tools/law_rag/hybrid_search.py "<câu>"`; tắt dịch vụ: vận hành → lexical có cờ, strict → lỗi; bản withdraw trong chỉ mục cũ không xuất hiện.  
Minh chứng cần lưu: `.agent-workspace/logs/dot3_q-rag-01_*.log` + commit trên nhánh `dot3/q-rag-01` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Fallback ngầm không cờ → FAIL (ảnh hưởng nhãn cấu hình C0–C4).
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-12, RK-15. Xử lý: Fallback ngầm không cờ → FAIL (ảnh hưởng nhãn cấu hình C0–C4). · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.10; matrix nút Q-RAG-01._

### 4.11 — Lọc theo lĩnh vực, địa phương và hiệu lực khi truy xuất

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P1 |
| TASK/WP | Q-RAG-05 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+24 · xong D+27 (nhanh D+16; phát sinh D+49) · bắt đầu muộn nhất D+32 |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-RAG-05; KT 2, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 26/12/2026 |
| TC | TC05, TC08 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DATA-07, Q-RAG-04, M2 |

**1. Mục tiêu.** Lọc theo lĩnh vực, địa phương và hiệu lực khi truy xuất. Đáp ứng TC05 (Kiểm soát hiệu lực), TC08 (Tra cứu tri thức); đóng góp mốc M3 (M3: hybrid từ chỉ mục published, tham số chọn trên dev) qua Q-RAG-05.

**2. Hiện trạng thực tế.**

- Đã có: Đường SQL ĐÃ lọc hiệu lực (effective_from/effective_to/withdrawn_at trong PUBLIC_VISIBILITY, E17) và lọc domain. Chưa lọc tỉnh/thành; đường Python/Chroma chưa lọc hiệu lực. Ghi chú CSV "chưa thấy lọc theo hiệu lực" chỉ đúng với Python.
- Chưa có: Lọc địa phương; lọc hiệu lực ở nhánh vector.
- Ghi nhận CSV gốc (15/12): Có tham số domain (ALL, LEGAL, ADMIN, SCAM) và danh mục tỉnh/thành; chưa thấy lọc theo hiệu lực.
- Tệp/module liên quan: tools/law_rag/export_published.py (dự kiến) [◇ sản phẩm dự kiến]; data/law_rag/chroma/ [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DATA-07, Q-RAG-04, M2; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; Python

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DATA-07, Q-RAG-04, M2 — CÒN CHỜ: Q-DATA-07, Q-RAG-04, M2. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Thêm lọc hiệu lực (status) vào truy hồi
3. (CSV gốc) lọc theo domain và tỉnh/thành từ tinh_thanh_2025.json
4. (CSV gốc) test văn bản retired không xuất hiện
5. Giao Antigravity: PO dán prompt AG-RAG05 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
6. (Q-RAG-05) Viết `export_published.py`: chỉ lấy phiên bản thỏa PUBLIC_VISIBILITY; mỗi đoạn mang version_id, domain, province, effective_from/to, dieu/khoan.
7. (Q-RAG-05) Dựng lại toàn bộ chỉ mục; manifest ghi version_id + SHA-256 + thời điểm.
8. Kiểm tra trước khi bàn giao: DB thử có 1 published, 1 withdrawn, 1 hết hiệu lực → chỉ mục chỉ chứa bản published còn hiệu lực; `count()` khớp số đoạn xuất.
9. Lưu sản phẩm: Chỉ mục + manifest. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Python  
**Lệnh/prompt:** Prompt: AG-RAG05

**6. Kết quả đầu ra.** Test cho 3 bộ lọc.; Chỉ mục + manifest — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-RAG-01.

**7. Kiểm tra và nghiệm thu.** 3 ca (domain, địa phương, hiệu lực) PASS; truy vấn liên quan văn bản retired trả 0 đoạn của văn bản đó. | PASS khi (cấp TASK): DB thử có 1 published, 1 withdrawn, 1 hết hiệu lực → chỉ mục chỉ chứa bản published còn hiệu lực; `count()` khớp số đoạn xuất.  
Minh chứng cần lưu: `.agent-workspace/logs/dot3_q-rag-05_*.log` + commit trên nhánh `dot3/q-rag-05` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Lệch số đoạn → không dùng chỉ mục, báo Claude.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-15. Xử lý: Lệch số đoạn → không dùng chỉ mục, báo Claude. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.11; matrix nút Q-RAG-05._

### 4.12 — Thẩm định và điền đáp án tham chiếu cho 100 câu đã soạn: gold_answer, gold_source_ids, nhãn câu thiếu căn cứ (data/eval100)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Đang làm) · ưu tiên P0 |
| TASK/WP | Q-EVAL-02, E-M1 (chính) |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách gold và dev |
| Hỗ trợ | 2 người ngoài nhóm (4.21) |
| Kiểm tra | Claude Code |
| Phê duyệt | Nhóm/GVHD — GVHD xác nhận quy trình nếu cần |
| Tiếp nhận | Antigravity |
| Lịch (cơ sở) | bắt đầu D+40 · xong D+47 (nhanh D+24; phát sinh D+89) · bắt đầu muộn nhất D+39 (bắt đầu kế hoạch D+40 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 3/7/14 ngày LV (min/dự kiến/max của E-M1; KT 6, review 1, chờ PO/nhóm 0); giờ công dòng này: 25–30 (chia 2–3 người) |
| Hạn CSV gốc | 26/12/2026 |
| TC | TC33 |
| Có thể bắt đầu ngay | CHƯA — chờ REVIEW-4.8, Q-EVAL-02, WP-COLLECT |

**1. Mục tiêu.** Thẩm định và điền đáp án tham chiếu cho 100 câu đã soạn: gold_answer, gold_source_ids, nhãn câu thiếu căn cứ (data/eval100). Đáp ứng TC33 (Bộ câu hỏi thử nghiệm); đóng góp mốc M4 (M4: AI_GENERATED + citation hợp lệ trên dev; E-M1, E-M2) qua E-M1.

**2. Hiện trạng thực tế.**

- Đã có: gold_answer, gold_source_ids trống 100/100 (E10).
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): questions_100 đã có, 20 câu mỗi nhóm A–E, do AI soạn; gold_answer, gold_source_ids… đều trống.
- Tệp/module liên quan: data/eval100/questions_100.csv [✔ đã kiểm]; data/eval100/README.md [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: REVIEW-4.8, Q-EVAL-02, WP-COLLECT; Phê duyệt: GVHD xác nhận quy trình nếu cần; Công cụ/phần mềm: Excel; trình duyệt; chunks.jsonl (tra mã đoạn)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: REVIEW-4.8, Q-EVAL-02, WP-COLLECT — CÒN CHỜ: REVIEW-4.8, Q-EVAL-02, WP-COLLECT. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Đọc trước: `data/eval100/questions_100.csv`; `data/eval100/README.md`.
3. Mở TEAM_WORK_PLAN.xlsx, sheet **MAU_06_GOLD** (mẫu biểu của việc này); làm việc trên bản sao của mình.
4. Hiện trạng đã kiểm: 100 câu có cột gold_* nhưng các ô gold đang trống.
5. Sao chép `questions_100.csv` thành bản làm việc (KHÔNG sửa bản gốc tới khi Claude kiểm): `data/eval100/questions_100_gold_draft.csv` (đề xuất).
6. Nhóm A–C: mở văn bản ĐÃ DUYỆT, viết gold_answer ngắn, gold_source_ids = mã đoạn trong `data/law_rag/processed/chunks.jsonl` (trường `id`).
7. Nhóm D/E: ghi expected_behavior + mandatory_safety_steps.
8. Hai người làm độc lập cùng 20% câu (chọn ngẫu nhiên 20 id) để Claude tính kappa gold.
9. KHÔNG chạy hệ thống trên 100 câu để "thử" đáp án; tập cuối chỉ chạy ở Q-EVAL-03.
10. (CSV gốc) Với câu nhóm A–C: người thẩm định mở văn bản đã duyệt, viết gold_answer và gold_source_ids (mã đoạn)
11. (CSV gốc) với D/E ghi hành vi mong đợi và lý do
12. (CSV gốc) hai người điền độc lập 20% câu để tính kappa
13. (E-M1) Điền gold_answer, gold_source_ids, gold_source_urls, gold_relevant_doc_ids, mandatory_safety_steps cho 100 câu (mẫu `Mau_Gold`).
14. (E-M1) 2 người ngoài nhóm thẩm định (cột reviewer_1, reviewer_2).
15. (E-M1) Claude chạy `validate_gold.py` (sau Q-EVAL-02).
16. Kiểm tra trước khi bàn giao: 100/100 câu có gold + 2 cột reviewer; validate_gold 0 lỗi.
17. Lưu sản phẩm: data/eval100/questions_100_gold_draft.csv (đề xuất). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Antigravity.

**5. Công cụ.** Excel; trình duyệt; chunks.jsonl (tra mã đoạn)  
**Lệnh/prompt:** Prompt: AG-EVAL02

**6. Kết quả đầu ra.** questions_100 có gold đầy đủ; grading_template.csv.; data/eval100/questions_100_gold_draft.csv (đề xuất) — người tiếp nhận: Antigravity; việc tiếp theo dùng sản phẩm: Q-DATA-03; Q-REL-01.

**7. Kiểm tra và nghiệm thu.** 0 ô gold rỗng ở nhóm A–C; mọi gold_source_id tồn tại trong chunks.jsonl (script kiểm). | PASS khi (cấp TASK): 100/100 câu có gold + 2 cột reviewer; validate_gold 0 lỗi.  
Minh chứng cần lưu: data/eval100/questions_100_gold_draft.csv (đề xuất). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Câu không tìm được nguồn → đánh dấu, đưa vào WP-COLLECT hoặc báo PO (D10).
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-10. Xử lý: Câu không tìm được nguồn → đánh dấu, đưa vào WP-COLLECT hoặc báo PO (D10). · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.12; matrix nút E-M1._

### 4.13 — Đo Hit@5 sơ bộ trên 20 câu, chỉnh tham số (chỉ dùng câu tách khỏi tập đánh giá cuối)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P0 |
| TASK/WP | Q-RAG-06 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | Thành viên nhóm — Soạn câu dev |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude nghiệm thu; chỉ dùng tập dev |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+36 · xong D+39 (nhanh D+23; phát sinh D+68) · bắt đầu muộn nhất D+40 |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-RAG-06; KT 2, review 1, chờ PO/nhóm 0); giờ công dòng này: 4 |
| Hạn CSV gốc | 27/12/2026 |
| TC | TC15 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-RAG-01, N-10 |

**1. Mục tiêu.** Đo Hit@5 sơ bộ trên 20 câu, chỉnh tham số (chỉ dùng câu tách khỏi tập đánh giá cuối). Đáp ứng TC15 (Hit@5); đóng góp mốc M3 (M3: hybrid từ chỉ mục published, tham số chọn trên dev) qua Q-RAG-06.

**2. Hiện trạng thực tế.**

- Đã có: Có eval_hit5.py (Hit@5, MRR) nhưng chưa có gold.
- Chưa có: Chạy chính thức.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: tools/law_rag/eval_hit5.py [✔ đã kiểm]; data/eval_dev/dev_20.csv (dự kiến, N-10) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-RAG-01, N-10; Phê duyệt: Claude nghiệm thu; chỉ dùng tập dev; Công cụ/phần mềm: Python (`tools/law_rag/eval_hit5.py`)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-RAG-01, N-10 — CÒN CHỜ: Q-RAG-01, N-10. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Chỉ dùng `data/eval_dev/dev_20.csv` (N-10); script kiểm trùng với tập cuối phải báo 0 trước khi chạy.
3. Phát hiện C-11 (CSV ghi "4.12 (gold tập dev)") giữ trạng thái chờ PO; kế hoạch đọc là N-10.
4. (CSV gốc) Tách 20 câu dev (ghi seed) không dùng trong đánh giá cuối
5. (CSV gốc) chạy truy hồi, đếm câu có đoạn đúng trong top 5
6. (CSV gốc) chỉnh tham số theo 3.6
7. Giao Antigravity: PO dán prompt AG-RAG06 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
8. (Q-RAG-06) Chạy `python tools/law_rag/eval_hit5.py data/eval_dev/dev_20.csv --k 5 --rrf-k <giá trị>` cho lưới tham số (độ dài đoạn, k, RRF, ngưỡng).
9. (Q-RAG-06) Ghi bảng Hit@5 + Wilson; chọn tham số; ghi vào manifest.
10. Kiểm tra trước khi bàn giao: Bảng Hit@5 dev kèm Wilson; 0 câu tập cuối được dùng (script kiểm trùng).
11. Lưu sản phẩm: Bảng Hit@5 dev. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Python (`tools/law_rag/eval_hit5.py`)  
**Lệnh/prompt:** Prompt: AG-RAG06; Lệnh: python tools/law_rag/eval_hit5.py data/eval_dev/dev_20.csv --k 5 --rrf-k <giá trị>

**6. Kết quả đầu ra.** Bảng Hit@5 sơ bộ theo tham số.; Bảng Hit@5 dev — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: M3; Q-LLM-01.

**7. Kiểm tra và nghiệm thu.** Hit@5 = số câu có gold trong top 5 / 20, ghi kèm khoảng Wilson. | PASS khi (cấp TASK): Bảng Hit@5 dev kèm Wilson; 0 câu tập cuối được dùng (script kiểm trùng).  
Minh chứng cần lưu: `.agent-workspace/logs/dot3_q-rag-06_*.log` + commit trên nhánh `dot3/q-rag-06` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Kết quả dev quá thấp → báo Claude, không đem tập cuối vào chỉnh.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-10. Xử lý: Kết quả dev quá thấp → báo Claude, không đem tập cuối vào chỉnh. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.13; matrix nút Q-RAG-06._

### 4.14 — Đo thời gian tìm kiếm: trung vị, phân vị 95, ghi cấu hình máy

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | Q-TEST-06 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude nghiệm thu |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+59 · xong D+60 (nhanh D+35; phát sinh D+103) · bắt đầu muộn nhất D+52 (bắt đầu kế hoạch D+59 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 1/1/2 ngày LV (min/dự kiến/max của Q-TEST-06; KT 1, review 0, chờ PO/nhóm 0) |
| Hạn CSV gốc | 27/12/2026 |
| TC | TC21 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-RAG-01, Q-REL-01, Q-EVAL-03 |

**1. Mục tiêu.** Đo thời gian tìm kiếm: trung vị, phân vị 95, ghi cấu hình máy. Đáp ứng TC21 (Hiệu năng tìm kiếm); đóng góp mốc M6 (M6: kết quả chính thức, kappa, độ trễ, máy sạch) qua Q-TEST-06.

**2. Hiện trạng thực tế.**

- Đã có: Trung vị 12 ms ở lần chạy 27/10 (E10) không đại diện.
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): Lần chạy 27/10 chỉ có 12 ms trung vị vì phần lớn trả RETRIEVAL_ONLY; chưa đại diện.
- Tệp/module liên quan: tools/gds-live-smoke.cjs [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-RAG-01, Q-REL-01, Q-EVAL-03; Phê duyệt: Claude nghiệm thu; Công cụ/phần mềm: Node.js; PowerShell (thông tin máy)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-RAG-01, Q-REL-01, Q-EVAL-03 — CÒN CHỜ: Q-RAG-01, Q-REL-01, Q-EVAL-03. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Chạy 100 câu tìm kiếm hai lần, bỏ lần đầu (khởi động)
3. (CSV gốc) lấy latency_ms
4. (CSV gốc) tính trung vị và phân vị 95
5. (CSV gốc) ghi cấu hình máy
6. Giao Antigravity: PO dán prompt AG-TEST06 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
7. (Q-TEST-06) Đo trung vị + p95 tìm kiếm và hỏi đáp, 3 lần, ghi cấu hình máy, trên bản đóng băng.
8. Kiểm tra trước khi bàn giao: Trung vị tìm kiếm ≤ 3 s, hỏi đáp ≤ 20 s (ngưỡng TC); số đo có nguồn.
9. Lưu sản phẩm: Bảng độ trễ. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Node.js; PowerShell (thông tin máy)  
**Lệnh/prompt:** Prompt: AG-TEST06

**6. Kết quả đầu ra.** Bảng thời gian.; Bảng độ trễ — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-SCORE; Q-REL-02.

**7. Kiểm tra và nghiệm thu.** Trung vị tìm kiếm ≤ 3 giây (TC21); chạy 3 lần và ghi cả ba kết quả. | PASS khi (cấp TASK): Trung vị tìm kiếm ≤ 3 s, hỏi đáp ≤ 20 s (ngưỡng TC); số đo có nguồn.  
Minh chứng cần lưu: `.agent-workspace/logs/dot6_q-test-06_*.log` + commit trên nhánh `dot6/q-test-06` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Vượt ngưỡng → ghi hạn chế, không chỉnh mã sau đóng băng.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-14. Xử lý: Vượt ngưỡng → ghi hạn chế, không chỉnh mã sau đóng băng. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.14; matrix nút Q-TEST-06._

### 4.15 — Kiểm thử quản trị: thêm, sửa, ngừng khai thác một tài liệu

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P1 |
| TASK/WP | Q-BE-02 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu; nghiệm thu live cần Q-DB-01A + ≥ 1 published |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+17 · xong D+20 (nhanh D+12; phát sinh D+36) · bắt đầu muộn nhất D+28 |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-BE-02; KT 2, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 27/12/2026 |
| TC | TC06 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DB-01A |

**1. Mục tiêu.** Kiểm thử quản trị: thêm, sửa, ngừng khai thác một tài liệu. Đáp ứng TC06 (Khả năng cập nhật); đóng góp mốc M2 (M2: ≥3 văn bản published + withdraw) qua Q-BE-02.

**2. Hiện trạng thực tế.**

- Đã có: Có tạo/sửa/gửi/duyệt/công bố; KHÔNG có API/giao diện ngừng khai thác (withdraw/retire) dù DB có usp_withdraw_knowledge_version (E12).
- Chưa có: Chức năng ngừng khai thác (TC06).
- Ghi nhận CSV gốc (15/12): Có test-admin-static và test-workflow; chưa chạy trên SQL thật.
- Tệp/module liên quan: src/admin/admin.controller.ts [✔ đã kiểm]; src/admin/workflow.service.ts [✔ đã kiểm]; tools/test-admin-static.cjs [✔ đã kiểm]; tools/test-knowledge-http.cjs [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DB-01A, PO-00; Phê duyệt: Claude giao + nghiệm thu; nghiệm thu live cần Q-DB-01A + ≥ 1 published; Công cụ/phần mềm: Antigravity; TypeScript

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DB-01A, PO-00 — CÒN CHỜ: Q-DB-01A. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Trên SQL Server thật: tạo văn bản mới, sửa, chuyển 'retired'
3. (CSV gốc) kiểm truy hồi trước và sau
4. (CSV gốc) chụp màn hình trang quản trị
5. Giao Antigravity: PO dán prompt AG-BE02 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
6. (Q-BE-02) Thêm `POST /api/admin/content/:versionId/withdraw` (publisher/admin; lý do bắt buộc; same-origin; gọi `usp_withdraw_knowledge_version`; phát yêu cầu dựng lại chỉ mục).
7. (Q-BE-02) Test tĩnh + test HTTP trên DB thử nghiệm phục hồi (hồ sơ lượt chạy).
8. Kiểm tra trước khi bàn giao: Author/reviewer → 403; sau withdraw, `/api/search` và `/api/assistant/ask` không trả bản đó.
9. Lưu sản phẩm: Commit trên `dot2a/q-be-02`. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; TypeScript  
**Lệnh/prompt:** Prompt: AG-BE02

**6. Kết quả đầu ra.** Kết quả kiểm thử quản trị kèm ảnh.; Commit trên `dot2a/q-be-02` — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: M2; Q-BE-06.

**7. Kiểm tra và nghiệm thu.** Sau 'retired', văn bản không còn ở tìm kiếm và trợ lý; nhật ký ghi đủ. | PASS khi (cấp TASK): Author/reviewer → 403; sau withdraw, `/api/search` và `/api/assistant/ask` không trả bản đó.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2b_q-be-02_*.log` + commit trên nhánh `dot2b/q-be-02` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Stored procedure chưa có trên DB → kiểm `sql/` có định nghĩa không; nếu không, báo Claude (không tự viết SQL DB thật).
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-15. Xử lý: Stored procedure chưa có trên DB → kiểm `sql/` có định nghĩa không; nếu không, báo Claude (không tự viết SQL DB thật). · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.15; matrix nút Q-BE-02._

### 4.16 — Viết nháp Chương 2 (phân tích yêu cầu, thiết kế) dựa trên tài liệu giai đoạn 3

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-CHAP13 |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Viết Chương 2 |
| Hỗ trợ | Claude Code |
| Kiểm tra | GVHD |
| Phê duyệt | GVHD — — |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+55 · xong D+65 (nhanh D+37; phát sinh D+108) · bắt đầu muộn nhất D+48 (bắt đầu kế hoạch D+55 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 5/10/15 ngày LV (min/dự kiến/max của WP-CHAP13; KT 9, review 1, chờ PO/nhóm 0); giờ công dòng này: 16 |
| Hạn CSV gốc | 27/12/2026 |
| TC | TC35 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DOC-05, WP-LIT, Q-DATA-03 |

**1. Mục tiêu.** Viết nháp Chương 2 (phân tích yêu cầu, thiết kế) dựa trên tài liệu giai đoạn 3. Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-CHAP13.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: bao-cao/Dac_Ta_Chi_Tiet_Do_An_GocDanSinh.docx [✔ đã kiểm]; bao-cao/định hướng phát triển đồ án.docx [✔ đã kiểm]; bao-cao/Phụ lục 8.docx [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DOC-05, WP-LIT, Q-DATA-03; Phê duyệt: —; Công cụ/phần mềm: Word

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DOC-05, WP-LIT, Q-DATA-03 — CÒN CHỜ: Q-DOC-05, WP-LIT, Q-DATA-03. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Dựng từ 3.10 và 3.11; mỗi hình/bảng có số và nguồn; ghi số từ dùng lại vào bảng 7.9.
3. (CSV gốc) Dựng khung từ tài liệu 3.10 và 3.11; mỗi hình, bảng có số và nguồn; kiểm giới hạn 25%/30%
4. Kiểm tra trước khi bàn giao: GVHD đọc: mọi hình, bảng được nhắc đến có thật.
5. Lưu sản phẩm: Chuong2_nhap.docx (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo GVHD kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Word  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Bản nháp Chương 2.; Chuong2_nhap.docx (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)) — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-THESIS.

**7. Kiểm tra và nghiệm thu.** GVHD đọc: mọi hình, bảng được nhắc đến có thật.  
Minh chứng cần lưu: Chuong2_nhap.docx (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Người nghiệm thu: GVHD. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.16; matrix nút WP-CHAP13._

### 4.17 — Nối chỉ mục vector (Chroma, MiniLM) vào backend; hiện search.py chạy riêng, trợ lý chỉ dùng tìm kiếm từ khóa

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P0 |
| TASK/WP | Q-RAG-01 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+27 · xong D+32 (nhanh D+19; phát sinh D+57) · bắt đầu muộn nhất D+35 |
| Thời lượng | 3/5/8 ngày LV (min/dự kiến/max của Q-RAG-01; KT 4, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 26/12/2026 |
| TC | TC08, TC15 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-RAG-05 |

**1. Mục tiêu.** Nối chỉ mục vector (Chroma, MiniLM) vào backend; hiện search.py chạy riêng, trợ lý chỉ dùng tìm kiếm từ khóa. Đáp ứng TC08 (Tra cứu tri thức), TC15 (Hit@5); đóng góp mốc M3 (M3: hybrid từ chỉ mục published, tham số chọn trên dev) qua Q-RAG-01.

**2. Hiện trạng thực tế.**

- Đã có: src/ không gọi Chroma; truy hồi là lexical (E20).
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): src/ không có mã gọi Chroma; search.logic.ts ghi rõ không phải tìm kiếm ngữ nghĩa.
- Tệp/module liên quan: tools/law_rag/serve.py (dự kiến) [◇ sản phẩm dự kiến]; tools/law_rag/hybrid_search.py [✔ đã kiểm]; src/search/ [✔ đã kiểm]; src/assistant/ [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-RAG-05; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; Python; TypeScript

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-RAG-05 — CÒN CHỜ: Q-RAG-05. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Thêm tầng gọi Python (tiến trình con hoặc dịch vụ HTTP nhỏ dùng chromadb) từ NestJS
3. (CSV gốc) trả top-k kèm điểm
4. (CSV gốc) bật/tắt bằng biến môi trường
5. (CSV gốc) viết test
6. Giao Antigravity: PO dán prompt AG-RAG01 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
7. (Q-RAG-01) `serve.py` (`http.server`, chỉ 127.0.0.1); `RetrievalClient` trong NestJS; `RAG_MODE` + `RAG_STRICT`; NestJS kiểm lại version_id trong SQL; fallback có đánh dấu.
8. Kiểm tra trước khi bàn giao: Top-5 trùng `python tools/law_rag/hybrid_search.py "<câu>"`; tắt dịch vụ: vận hành → lexical có cờ, strict → lỗi; bản withdraw trong chỉ mục cũ không xuất hiện.
9. Lưu sản phẩm: Dịch vụ truy hồi + client. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Python; TypeScript  
**Lệnh/prompt:** Prompt: AG-RAG01; Lệnh: python tools/law_rag/hybrid_search.py "<câu>"

**6. Kết quả đầu ra.** Hàm truy hồi vector có test.; Dịch vụ truy hồi + client — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-RAG-06; Q-LLM-01; Q-EVAL-05; Q-TEST-02.

**7. Kiểm tra và nghiệm thu.** Câu mẫu trả cùng top 5 như search.py; khi tắt vector hệ thống vẫn chạy bằng từ khóa. | PASS khi (cấp TASK): Top-5 trùng `python tools/law_rag/hybrid_search.py "<câu>"`; tắt dịch vụ: vận hành → lexical có cờ, strict → lỗi; bản withdraw trong chỉ mục cũ không xuất hiện.  
Minh chứng cần lưu: `.agent-workspace/logs/dot3_q-rag-01_*.log` + commit trên nhánh `dot3/q-rag-01` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Fallback ngầm không cờ → FAIL (ảnh hưởng nhãn cấu hình C0–C4).
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-12, RK-15. Xử lý: Fallback ngầm không cờ → FAIL (ảnh hưởng nhãn cấu hình C0–C4). · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.17; matrix nút Q-RAG-01._

### 4.18 — Thêm nhánh BM25 chuẩn và hợp nhất với vector bằng RRF; ghi rõ là cấu hình C2

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | Q-RAG-01 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+27 · xong D+32 (nhanh D+19; phát sinh D+57) · bắt đầu muộn nhất D+35 |
| Thời lượng | 3/5/8 ngày LV (min/dự kiến/max của Q-RAG-01; KT 4, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 27/12/2026 |
| TC | TC15 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-RAG-05 |

**1. Mục tiêu.** Thêm nhánh BM25 chuẩn và hợp nhất với vector bằng RRF; ghi rõ là cấu hình C2. Đáp ứng TC15 (Hit@5); đóng góp mốc M3 (M3: hybrid từ chỉ mục published, tham số chọn trên dev) qua Q-RAG-01.

**2. Hiện trạng thực tế.**

- Đã có: hybrid_search.py (BM25 + Chroma, RRF k=60) chỉ ở Python; chưa có trong backend.
- Chưa có: Tích hợp backend, cấu hình C2.
- Ghi nhận CSV gốc (15/12): Đã có bản Python (hybrid_search.py: BM25 + Chroma, RRF k=60, candidate-k 20) trên GitHub; chưa có trong backend NestJS. Hit@5 thử 5 câu (đáp án agent tự gán): hybrid 0,4–0,6, BM25 0,8, dense 0,4; chưa có giá trị kết luận.
- Tệp/module liên quan: tools/law_rag/serve.py (dự kiến) [◇ sản phẩm dự kiến]; tools/law_rag/hybrid_search.py [✔ đã kiểm]; src/search/ [✔ đã kiểm]; src/assistant/ [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-RAG-05; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; Python; TypeScript

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-RAG-05 — CÒN CHỜ: Q-RAG-05. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) rank-bm25 hoặc SQL full-text cho nhánh từ khóa
3. (CSV gốc) hợp nhất RRF (hằng số thường dùng k = 60)
4. (CSV gốc) ghi là cấu hình C2
5. Giao Antigravity: PO dán prompt AG-RAG01 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
6. (Q-RAG-01) `serve.py` (`http.server`, chỉ 127.0.0.1); `RetrievalClient` trong NestJS; `RAG_MODE` + `RAG_STRICT`; NestJS kiểm lại version_id trong SQL; fallback có đánh dấu.
7. Kiểm tra trước khi bàn giao: Top-5 trùng `python tools/law_rag/hybrid_search.py "<câu>"`; tắt dịch vụ: vận hành → lexical có cờ, strict → lỗi; bản withdraw trong chỉ mục cũ không xuất hiện.
8. Lưu sản phẩm: Dịch vụ truy hồi + client. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Python; TypeScript  
**Lệnh/prompt:** Prompt: AG-RAG01; Lệnh: python tools/law_rag/hybrid_search.py "<câu>"

**6. Kết quả đầu ra.** Hàm hybrid có test.; Dịch vụ truy hồi + client — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-RAG-06; Q-LLM-01; Q-EVAL-05; Q-TEST-02.

**7. Kiểm tra và nghiệm thu.** Trên 20 câu dev, Hit@5 của hybrid so với từng nhánh riêng; ghi kết quả thật dù không cao hơn. | PASS khi (cấp TASK): Top-5 trùng `python tools/law_rag/hybrid_search.py "<câu>"`; tắt dịch vụ: vận hành → lexical có cờ, strict → lỗi; bản withdraw trong chỉ mục cũ không xuất hiện.  
Minh chứng cần lưu: `.agent-workspace/logs/dot3_q-rag-01_*.log` + commit trên nhánh `dot3/q-rag-01` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Fallback ngầm không cờ → FAIL (ảnh hưởng nhãn cấu hình C0–C4).
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-12, RK-15. Xử lý: Fallback ngầm không cờ → FAIL (ảnh hưởng nhãn cấu hình C0–C4). · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.18; matrix nút Q-RAG-01._

### 4.19 — Điền doc_number, effective_from, source_url cho 9 tài liệu law_rag rồi đưa vào kiểm duyệt SQL

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P0 |
| TASK/WP | Q-DATA-02, WP-META (chính) |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách nguồn và metadata |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | — — — |
| Tiếp nhận | Antigravity |
| Lịch (cơ sở) | bắt đầu D+9 · xong D+13 (nhanh D+7; phát sinh D+24) · bắt đầu muộn nhất D+9 |
| Thời lượng | 2/4/8 ngày LV (min/dự kiến/max của WP-META; KT 4, review 0, chờ PO/nhóm 0); giờ công dòng này: 3 |
| Hạn CSV gốc | 25/12/2026 |
| TC | TC03, TC05 |
| Có thể bắt đầu ngay | CHƯA — chờ WP-DATASRC, Q-DATA-02 |

**1. Mục tiêu.** Điền doc_number, effective_from, source_url cho 9 tài liệu law_rag rồi đưa vào kiểm duyệt SQL. Đáp ứng TC03 (Đầy đủ siêu dữ liệu), TC05 (Kiểm soát hiệu lực); đóng góp mốc M2 (M2: ≥3 văn bản published + withdraw) qua WP-META.

**2. Hiện trạng thực tế.**

- Đã có: 9/9 thiếu trường (E07).
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 9/9 tài liệu đang thiếu; mọi đoạn có verified=false.
- Tệp/module liên quan: data/law_rag/processed/documents.jsonl [✔ đã kiểm]; tools/law_rag/check_metadata.py (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: WP-DATASRC, Q-DATA-02; Phê duyệt: —; Công cụ/phần mềm: Trình đọc PDF; trình duyệt; Excel

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: WP-DATASRC, Q-DATA-02 — CÒN CHỜ: WP-DATASRC, Q-DATA-02. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Mở 9 PDF trong `data/law_rag/raw/` (đã kiểm: 9 tệp; 64bc8c06 là PDF ảnh quét, chỉ 148 ký tự văn bản).
3. Điền doc_number, effective_from, source_url vào MAU_03_METADATA (đã điền sẵn 9 mã tài liệu).
4. Phát hiện F-01: CSV gốc ghi "điền vào documents.jsonl" — kế hoạch yêu cầu điền mẫu, Antigravity nạp (giữ toàn vẹn dữ liệu).
5. (CSV gốc) Mở từng PDF điền doc_number, effective_from, source_url vào documents.jsonl
6. (CSV gốc) kiểm với Công báo hoặc vbpl.vn
7. (CSV gốc) đưa vào kiểm duyệt
8. Kiểm tra trước khi bàn giao: `check_metadata.py` báo 0 thiếu cho tài liệu dùng hỏi đáp.
9. Lưu sản phẩm: MAU_03_METADATA (9 dòng). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Antigravity.

**5. Công cụ.** Trình đọc PDF; trình duyệt; Excel  
**Lệnh/prompt:** Prompt: AG-DATA02

**6. Kết quả đầu ra.** documents.jsonl đủ trường.; MAU_03_METADATA (9 dòng) — người tiếp nhận: Antigravity; việc tiếp theo dùng sản phẩm: Q-DATA-07; REVIEW-4.8.

**7. Kiểm tra và nghiệm thu.** Script kiểm 4.5 báo 0 thiếu cho 9 tài liệu. | PASS khi (cấp TASK): `check_metadata.py` báo 0 thiếu cho tài liệu dùng hỏi đáp.  
Minh chứng cần lưu: MAU_03_METADATA (9 dòng). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Mâu thuẫn hiệu lực → ghi cả hai nguồn, hỏi người duyệt.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Mâu thuẫn hiệu lực → ghi cả hai nguồn, hỏi người duyệt. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.19; matrix nút WP-META._

### 4.20 — Lập bảng phủ: mỗi câu trong 100 câu ứng với tài liệu đã duyệt trả lời được; bổ sung tài liệu cho câu còn trống

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | Q-DATA-03 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách nguồn và metadata |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+53 · xong D+55 (nhanh D+32; phát sinh D+93) · bắt đầu muộn nhất D+46 (bắt đầu kế hoạch D+53 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 1/2/3 ngày LV (min/dự kiến/max của Q-DATA-03; KT 1, review 1, chờ PO/nhóm 0); giờ công dòng này: 6 |
| Hạn CSV gốc | 27/12/2026 |
| TC | TC01, TC17 |
| Có thể bắt đầu ngay | CHƯA — chờ E-M1 |

**1. Mục tiêu.** Lập bảng phủ: mỗi câu trong 100 câu ứng với tài liệu đã duyệt trả lời được; bổ sung tài liệu cho câu còn trống. Đáp ứng TC01 (Độ bao phủ nhóm tri thức), TC17 (Có căn cứ phù hợp nguồn); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-DATA-03.

**2. Hiện trạng thực tế.**

- Đã có: Lần chạy 27/10: 76/100 RETRIEVAL_ONLY, 0 AI_GENERATED (E10).
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): Lần chạy 27/10: 76/100 câu chỉ trả RETRIEVAL_ONLY, tức thiếu nguồn đã duyệt.
- Tệp/module liên quan: data/eval100/questions_100.csv [✔ đã kiểm]; docs/BAO_CAO_DU_LIEU.md (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: E-M1; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; Python

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: E-M1 — CÒN CHỜ: E-M1. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Antigravity xuất bảng phủ (Q-DATA-03); nhóm kiểm từng câu "trả lời được/không"; câu không có tài liệu chuyển WP-COLLECT.
3. (CSV gốc) Viết script nối 100 câu với chunks đã duyệt: câu nào có đoạn trả lời được
4. (CSV gốc) liệt kê câu không có
5. (CSV gốc) bổ sung tài liệu (4.27–4.32) hoặc bỏ câu khỏi bộ, ghi lý do
6. Giao Antigravity: PO dán prompt AG-DATA03 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
7. (Q-DATA-03) Bảng phủ: mỗi câu trong 100 câu ↔ tài liệu đã duyệt trả lời được.
8. (Q-DATA-03) Báo cáo dữ liệu: số văn bản, đoạn, nguồn, ngày truy cập, tỷ lệ đã duyệt theo lĩnh vực.
9. Kiểm tra trước khi bàn giao: Số liệu khớp khi chạy lại script.
10. Lưu sản phẩm: Bảng phủ 100 câu. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Antigravity; Python  
**Lệnh/prompt:** Prompt: AG-DATA03

**6. Kết quả đầu ra.** Bảng phủ 100 dòng.; Bảng phủ 100 câu — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-CHAP13 (Chương 3).

**7. Kiểm tra và nghiệm thu.** Tỉ lệ câu có ít nhất một đoạn đáp án; mục tiêu 100% với nhóm A–C; ghi số câu bị loại. | PASS khi (cấp TASK): Số liệu khớp khi chạy lại script.  
Minh chứng cần lưu: `.agent-workspace/logs/dot3_q-data-03_*.log` + commit trên nhánh `dot3/q-data-03` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Câu không có tài liệu → đánh dấu, báo nhóm bổ sung (WP-COLLECT).
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Câu không có tài liệu → đánh dấu, báo nhóm bổ sung (WP-COLLECT). · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.20; matrix nút Q-DATA-03._

### 4.21 — Nhờ ít nhất 2 người ngoài nhóm thẩm định và bổ sung câu hỏi cho bộ 100 câu

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P0 |
| TASK/WP | E-M1 |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Thẩm định ngoài nhóm (≥ 2 người) |
| Hỗ trợ | 2 người ngoài nhóm (4.21) |
| Kiểm tra | Claude Code |
| Phê duyệt | Nhóm/GVHD — GVHD xác nhận quy trình nếu cần |
| Tiếp nhận | Antigravity |
| Lịch (cơ sở) | bắt đầu D+40 · xong D+47 (nhanh D+24; phát sinh D+89) · bắt đầu muộn nhất D+39 (bắt đầu kế hoạch D+40 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 3/7/14 ngày LV (min/dự kiến/max của E-M1; KT 6, review 1, chờ PO/nhóm 0); giờ công dòng này: 4/người thẩm định |
| Hạn CSV gốc | 27/12/2026 |
| TC | TC33 |
| Có thể bắt đầu ngay | CHƯA — chờ REVIEW-4.8, WP-COLLECT |

**1. Mục tiêu.** Nhờ ít nhất 2 người ngoài nhóm thẩm định và bổ sung câu hỏi cho bộ 100 câu. Đáp ứng TC33 (Bộ câu hỏi thử nghiệm); đóng góp mốc M4 (M4: AI_GENERATED + citation hợp lệ trên dev; E-M1, E-M2) qua E-M1.

**2. Hiện trạng thực tế.**

- Đã có: reviewer_1, reviewer_2 trống 100/100 (E10).
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): README eval100: bộ câu hỏi do AI soạn, cần người ngoài nhóm.
- Tệp/module liên quan: data/eval100/questions_100.csv [✔ đã kiểm]; data/eval100/README.md [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: REVIEW-4.8, WP-COLLECT; Phê duyệt: GVHD xác nhận quy trình nếu cần; Công cụ/phần mềm: Excel; email

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: REVIEW-4.8, WP-COLLECT — CÒN CHỜ: REVIEW-4.8, WP-COLLECT. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. PO/nhóm mời ≥ 2 người ngoài nhóm; ghi mã R1, R2 (tên thật lưu ngoài repo).
3. Gửi họ bản sao 100 câu + MAU_07_THAMDINH; họ đánh dấu Đúng/Mơ hồ/Sai/Thiếu.
4. Nhóm xử lý từng phản đối; Claude điền reviewer_1/2 = R1/R2.
5. (CSV gốc) Mời 2 người ngoài nhóm (giảng viên hoặc người am hiểu thủ tục)
6. (CSV gốc) mỗi người đọc 100 câu, đánh dấu sai, mơ hồ, thiếu
7. (CSV gốc) điền reviewer_1, reviewer_2
8. (CSV gốc) sửa câu
9. (E-M1) Điền gold_answer, gold_source_ids, gold_source_urls, gold_relevant_doc_ids, mandatory_safety_steps cho 100 câu (mẫu `Mau_Gold`).
10. (E-M1) 2 người ngoài nhóm thẩm định (cột reviewer_1, reviewer_2).
11. (E-M1) Claude chạy `validate_gold.py` (sau Q-EVAL-02).
12. Kiểm tra trước khi bàn giao: 100/100 câu có gold + 2 cột reviewer; validate_gold 0 lỗi.
13. Lưu sản phẩm: MAU_07_THAMDINH; cột reviewer_1/2. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Antigravity.

**5. Công cụ.** Excel; email  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Biên bản thẩm định.; MAU_07_THAMDINH; cột reviewer_1/2 — người tiếp nhận: Antigravity; việc tiếp theo dùng sản phẩm: Q-DATA-03; Q-REL-01.

**7. Kiểm tra và nghiệm thu.** Hai cột reviewer đầy đủ; câu bị phản đối đã xử lý. | PASS khi (cấp TASK): 100/100 câu có gold + 2 cột reviewer; validate_gold 0 lỗi.  
Minh chứng cần lưu: MAU_07_THAMDINH; cột reviewer_1/2. Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Câu không tìm được nguồn → đánh dấu, đưa vào WP-COLLECT hoặc báo PO (D10).
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-10. Xử lý: Câu không tìm được nguồn → đánh dấu, đưa vào WP-COLLECT hoặc báo PO (D10). · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.21; matrix nút E-M1._

### 4.22 — Vẽ sơ đồ luồng nạp dữ liệu từ nguồn đến chỉ mục và lập bảng 'công cụ nào làm bước nào'

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P2 |
| TASK/WP | Q-DOC-03 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Claude Code |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+78 · xong D+79 (nhanh D+46; phát sinh D+136) · bắt đầu muộn nhất D+70 (bắt đầu kế hoạch D+78 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 1/1/2 ngày LV (min/dự kiến/max của Q-DOC-03; KT 1, review 0, chờ PO/nhóm 0); giờ công dòng này: 4 |
| Hạn CSV gốc | 17/12/2026 |
| TC | TC01, TC27 |
| Có thể bắt đầu ngay | CÓ (sau T0) |

**1. Mục tiêu.** Vẽ sơ đồ luồng nạp dữ liệu từ nguồn đến chỉ mục và lập bảng 'công cụ nào làm bước nào'. Đáp ứng TC01 (Độ bao phủ nhóm tri thức), TC27 (Bảo trì); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-DOC-03.

**2. Hiện trạng thực tế.**

- Đã có: Công cụ có thật trong tools/source, tools/bulk, tools/library, tools/law_rag.
- Chưa có: Sơ đồ + bảng.
- Ghi nhận CSV gốc (15/12): Repo có sẵn các công cụ: sync-official-feed → import-official-feed (SQL chờ duyệt) → official-public-library; pipeline.py collect/process/index; bulk/upload-all-available; review-evidence; library/import-local. Chưa thấy tài liệu vẽ cả luồng trong docs/ (chưa rà hết).
- Tệp/module liên quan: docs/LUONG_NAP_DU_LIEU.md (dự kiến) [◇ sản phẩm dự kiến]; docs/DU_LIEU_VA_DONG_BO.md › NAP_DU_LIEU_HANG_LOAT [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-00; Phê duyệt: Claude giao; Công cụ/phần mềm: Antigravity; Markdown

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-00 — đã thỏa. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Đọc đầu mỗi tệp trong tools/source, bulk, library, law_rag
3. (CSV gốc) với mỗi công cụ ghi: đầu vào, đầu ra, ghi vào đâu (JSON, SQL, Chroma), có công bố không
4. (CSV gốc) vẽ luồng: nguồn → hộp thư chờ → SQL chờ duyệt → kiểm duyệt 3 vai trò → công bố → chia đoạn → Chroma
5. (CSV gốc) đánh dấu bước tự động và bước do người làm
6. Giao Antigravity: PO dán prompt AG-DOC03 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
7. (Q-DOC-03) Sơ đồ luồng nạp dữ liệu; mỗi khối ứng với tệp có thật; lệnh chạy được ở chế độ preview.
8. Kiểm tra trước khi bàn giao: Mọi tệp trong sơ đồ tồn tại.
9. Lưu sản phẩm: docs/LUONG_NAP_DU_LIEU.md. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Antigravity; Markdown  
**Lệnh/prompt:** Prompt: AG-DOC03

**6. Kết quả đầu ra.** Một hình luồng và một bảng (công cụ, lệnh, đầu vào, đầu ra).; docs/LUONG_NAP_DU_LIEU.md — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: —.

**7. Kiểm tra và nghiệm thu.** Mỗi lệnh trong bảng chạy được ở chế độ xem trước (preview hoặc audit) không lỗi; mỗi khối trong hình có công cụ tương ứng. | PASS khi (cấp TASK): Mọi tệp trong sơ đồ tồn tại.  
Minh chứng cần lưu: `.agent-workspace/logs/dotbấtkỳ_q-doc-03_*.log` + commit trên nhánh `dotbấtkỳ/q-doc-03` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.22; matrix nút Q-DOC-03._

### 4.23 — Ánh xạ 10 chủ đề của bộ 100 câu với taxonomy của pipeline (LEGAL, ADMIN) và thêm chủ đề còn thiếu

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | Q-DATA-04 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách nguồn và metadata |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | — — — |
| Tiếp nhận | Antigravity |
| Lịch (cơ sở) | bắt đầu D+0 · xong D+2 (nhanh D+1; phát sinh D+3) · bắt đầu muộn nhất D+69 |
| Thời lượng | 1/2/3 ngày LV (min/dự kiến/max của Q-DATA-04; KT 2, review 0, chờ PO/nhóm 0); giờ công dòng này: 4 |
| Hạn CSV gốc | 17/12/2026 |
| TC | TC01, TC03 |
| Có thể bắt đầu ngay | CÓ (sau T0) |

**1. Mục tiêu.** Ánh xạ 10 chủ đề của bộ 100 câu với taxonomy của pipeline (LEGAL, ADMIN) và thêm chủ đề còn thiếu. Đáp ứng TC01 (Độ bao phủ nhóm tri thức), TC03 (Đầy đủ siêu dữ liệu); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-DATA-04.

**2. Hiện trạng thực tế.**

- Đã có: questions_100: 10 chủ đề × 6 câu + 20 an toàn + 20 ngoài phạm vi (E10).
- Chưa có: Bảng ánh xạ, sửa taxonomy.
- Ghi nhận CSV gốc (15/12): pipeline.py chỉ nhận LEGAL: lao-dong, dan-su, dat-dai, hon-nhan; ADMIN: con-nho, hoc-tap, viec-lam, cu-tru, hon-nhan, dat-dai, y-te, phuong-tien, huu-tri, tu-vong, khieu-kien. Căn cước, Xây dựng, An sinh xã hội chưa có tương ứng rõ.
- Tệp/module liên quan: tools/law_rag/pipeline.py [✔ đã kiểm]; tools/catalog/sync-official.cjs [✔ đã kiểm]; tools/catalog/test-category.cjs [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-00; Phê duyệt: —; Công cụ/phần mềm: Excel; Antigravity (sửa pipeline.py, sync-official.cjs)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-00 — đã thỏa. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Nhóm lập bảng 10 chủ đề × taxonomy, đề xuất chủ đề mới; Claude duyệt; Antigravity sửa mã (prompt AG-DATA04).
3. (CSV gốc) Lập bảng 10 chủ đề × taxonomy
4. (CSV gốc) quyết định chủ đề nào gán vào chủ đề có sẵn, chủ đề nào thêm mới (ví dụ can-cuoc, xay-dung, an-sinh, bhxh)
5. (CSV gốc) sửa danh sách trong pipeline.py và tools/catalog/sync-official.cjs cho khớp
6. (CSV gốc) chạy test-category
7. Giao Antigravity: PO dán prompt AG-DATA04 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
8. (Q-DATA-04) Theo bảng ánh xạ chủ đề nhóm lập (4.23) đã được Claude duyệt: sửa danh sách taxonomy trong `tools/law_rag/pipeline.py` và `tools/catalog/sync-official.cjs` cho khớp.
9. (Q-DATA-04) Thêm test: seeds.csv thử với chủ đề mới không bị "SKIP: invalid taxonomy".
10. Kiểm tra trước khi bàn giao: `node tools/catalog/test-category.cjs` PASS; unittest Law RAG PASS.
11. Lưu sản phẩm: Bảng ánh xạ chủ đề. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Antigravity.

**5. Công cụ.** Excel; Antigravity (sửa pipeline.py, sync-official.cjs)  
**Lệnh/prompt:** Prompt: AG-DATA04; Lệnh: node tools/catalog/test-category.cjs

**6. Kết quả đầu ra.** Bảng ánh xạ và hai tệp mã đã sửa.; Bảng ánh xạ chủ đề — người tiếp nhận: Antigravity; việc tiếp theo dùng sản phẩm: —.

**7. Kiểm tra và nghiệm thu.** Script: mọi giá trị knowledge_domain trong 100 câu có đúng một chủ đề tương ứng; seeds.csv thử với chủ đề mới không bị 'SKIP: invalid taxonomy'. | PASS khi (cấp TASK): `node tools/catalog/test-category.cjs` PASS; unittest Law RAG PASS.  
Minh chứng cần lưu: `.agent-workspace/logs/dotbấtkỳ_q-data-04_*.log` + commit trên nhánh `dotbấtkỳ/q-data-04` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.23; matrix nút Q-DATA-04._

### 4.24 — Mở từng PDF trong data/law_rag/raw, xác định số hiệu, loại văn bản và chủ đề; loại văn bản ngoài 10 chủ đề khỏi chỉ mục

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P0 |
| TASK/WP | WP-DATASRC |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách nguồn và metadata |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | — — — |
| Tiếp nhận | Antigravity |
| Lịch (cơ sở) | bắt đầu D+0 · xong D+3 (nhanh D+2; phát sinh D+6) · bắt đầu muộn nhất D+6 |
| Thời lượng | 2/3/6 ngày LV (min/dự kiến/max của WP-DATASRC; KT 3, review 0, chờ PO/nhóm 0); giờ công dòng này: 3 |
| Hạn CSV gốc | 18/12/2026 |
| TC | TC01, TC05 |
| Có thể bắt đầu ngay | CÓ (sau T0) |

**1. Mục tiêu.** Mở từng PDF trong data/law_rag/raw, xác định số hiệu, loại văn bản và chủ đề; loại văn bản ngoài 10 chủ đề khỏi chỉ mục. Đáp ứng TC01 (Độ bao phủ nhóm tri thức), TC05 (Kiểm soát hiệu lực); đóng góp mốc M2 (M2: ≥3 văn bản published + withdraw) qua WP-DATASRC.

**2. Hiện trạng thực tế.**

- Đã có: documents.jsonl có tiêu đề suy từ tên tệp; chưa mở PDF xác minh.
- Chưa có: Bảng 9 dòng.
- Ghi nhận CSV gốc (15/12): 9 văn bản: Luật Việc làm 74/2025/QH15; thủ tục trợ cấp thất nghiệp 2026; 117/2026/TT-BTC; 118/2025/QH15; 23/2023/QH15; 28/2026/TT-BTC; 49/2019/QH14; 64/2025/TT-BTC; 66.22/2026/NQ-CP. Chưa mở từng file nên chưa biết chủ đề.
- Tệp/module liên quan: data/law_rag/raw/ [✔ đã kiểm]; data/law_rag/text/ [✔ đã kiểm]; data/law_rag/processed/documents.jsonl [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-00; Phê duyệt: —; Công cụ/phần mềm: Trình đọc PDF; trình duyệt; Excel

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-00 — đã thỏa. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Đọc trước: `data/law_rag/processed/documents.jsonl`.
3. Mở TEAM_WORK_PLAN.xlsx, sheet MAU_01_PDF (đã điền sẵn 9 dòng: tên tệp, mã, tiêu đề hiện ghi, trạng thái nạp).
4. Mở từng `data/law_rag/raw/<mã>.pdf`; đọc trang đầu: số hiệu, loại văn bản, cơ quan, ngày ban hành, ngày hiệu lực.
5. So với cột "Tiêu đề trong documents.jsonl": khác → ghi Ghi chú (vd tiêu đề "Văn bản số …" chưa phải tên đầy đủ).
6. Tìm bản gốc trên vbpl.vn/Công báo; ghi URL + ngày truy cập. Không có trên nguồn chính thống → "ngoài phạm vi/không xác minh", KHÔNG xóa tệp.
7. Gán chủ đề theo bảng 4.23; tệp 64bc8c06 (PDF ảnh quét) ghi "Cần OCR — chuyển 4.33".
8. Người kiểm (khác người điền) mở lại 3 PDF ngẫu nhiên đối chiếu.
9. (CSV gốc) Mở 9 PDF, đọc trang đầu: số hiệu, cơ quan, ngày ban hành, ngày hiệu lực
10. (CSV gốc) gán chủ đề theo 4.23
11. (CSV gốc) văn bản không thuộc chủ đề nào đánh dấu 'ngoài phạm vi', không xóa, không đưa vào chỉ mục
12. (CSV gốc) ghi vào bảng
13. Kiểm tra trước khi bàn giao: Số hiệu trong bảng khớp trang đầu PDF; đoạn của văn bản bị loại không có trong Chroma sau khi lập chỉ mục lại.
14. Lưu sản phẩm: MAU_01_PDF (9 dòng) → data/curation/ (thư mục đề xuất, chưa tồn tại — Claude xác nhận trước khi tạo). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Antigravity.

**5. Công cụ.** Trình đọc PDF; trình duyệt; Excel  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Bảng 9 dòng và danh sách văn bản giữ lại.; MAU_01_PDF (9 dòng) → data/curation/ (thư mục đề xuất, chưa tồn tại — Claude xác nhận trước khi tạo) — người tiếp nhận: Antigravity; việc tiếp theo dùng sản phẩm: WP-META; Q-DATA-01.

**7. Kiểm tra và nghiệm thu.** Số hiệu trong bảng khớp trang đầu PDF; đoạn của văn bản bị loại không có trong Chroma sau khi lập chỉ mục lại.  
Minh chứng cần lưu: MAU_01_PDF (9 dòng) → data/curation/ (thư mục đề xuất, chưa tồn tại — Claude xác nhận trước khi tạo). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Không tìm thấy bản gốc trên nguồn chính thống → đánh dấu, báo Claude; không lấy từ trang không chính thống.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-08. Xử lý: Không tìm thấy bản gốc trên nguồn chính thống → đánh dấu, báo Claude; không lấy từ trang không chính thống. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.24; matrix nút WP-DATASRC._

### 4.25 — Rà và bổ sung danh sách tên miền được phép; kiểm robots.txt và điều khoản sử dụng của từng nguồn

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Chưa làm) · ưu tiên P2 |
| TASK/WP | Q-DATA-05 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+4 · xong D+6 (nhanh D+2; phát sinh D+11) · bắt đầu muộn nhất D+4 |
| Thời lượng | 1/2/3 ngày LV (min/dự kiến/max của Q-DATA-05; KT 1, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 19/12/2026 |
| TC | TC02, TC24 |
| Có thể bắt đầu ngay | CÓ (sau T0) |

**1. Mục tiêu.** Rà và bổ sung danh sách tên miền được phép; kiểm robots.txt và điều khoản sử dụng của từng nguồn. Đáp ứng TC02 (Nguồn gốc tài liệu), TC24 (Bảo mật); đóng góp mốc M2 (M2: ≥3 văn bản published + withdraw) qua Q-DATA-05.

**2. Hiện trạng thực tế.**

- Đã có: pipeline.py: chỉ https, hostname khớp chính xác hoặc subdomain, cấm user:pass (dòng 14, 24) → URL kiểu congbao.chinhphu.vn.evil.example bị từ chối; chưa kiểm robots.txt; 3 danh sách chưa đồng bộ (E26).
- Chưa có: robots.txt, đồng bộ danh sách, test.
- Ghi nhận CSV gốc (15/12): pipeline.py ALLOWED: vbpl.vn, vanban.chinhphu.vn, congbao.chinhphu.vn, dichvucong.gov.vn, thutuc.dichvucong.gov.vn. bulk/stage-all-existing.cjs thêm baohiemxahoi.gov.vn, vpcp.dichvucong.gov.vn, datafiles.chinhphu.vn. Chưa thấy kiểm robots.txt trong pipeline.py.
- Tệp/module liên quan: tools/law_rag/pipeline.py [✔ đã kiểm]; tools/source/collect-sources.cjs [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-00; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; Python

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-00 — đã thỏa. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Lập bảng: tên miền, cơ quan, nội dung dùng, điều khoản sử dụng, robots.txt có cho phép đường dẫn cần lấy không
3. (CSV gốc) chỉ thêm tên miền .gov.vn xác minh được (ví dụ bocongan.gov.vn nếu cần)
4. (CSV gốc) đồng bộ ba danh sách (pipeline.py, bulk, official-rss)
5. (CSV gốc) thêm kiểm robots.txt vào collect
6. (CSV gốc) giữ nghỉ ít nhất 1,2 giây giữa các lần gọi
7. Giao Antigravity: PO dán prompt AG-DATA05 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
8. (Q-DATA-05) Gom danh sách tên miền chính thống về một chỗ dùng chung cho `pipeline.py` và `tools/source/*` (hiện có ở nhiều nơi — liệt kê trong báo cáo).
9. (Q-DATA-05) Tôn trọng robots.txt khi thu thập (kiểm trước khi tải).
10. (Q-DATA-05) Thêm test cho hàm lọc tên miền.
11. Kiểm tra trước khi bàn giao: Test lọc tên miền PASS; `npm run test:source-capture` PASS; unittest Law RAG ≥ 32.
12. Lưu sản phẩm: Commit trên `dot2a/q-data-05`. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Python  
**Lệnh/prompt:** Prompt: AG-DATA05; Lệnh: npm run test:source-capture

**6. Kết quả đầu ra.** Bảng nguồn được phép và mã đã đồng bộ.; Commit trên `dot2a/q-data-05` — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-DATA-02; Q-DATA-01.

**7. Kiểm tra và nghiệm thu.** Test: URL kiểu https://congbao.chinhphu.vn.evil.example, http://, có user:pass đều bị từ chối; tên miền mới được chấp nhận; đường dẫn bị robots chặn bị bỏ qua. | PASS khi (cấp TASK): Test lọc tên miền PASS; `npm run test:source-capture` PASS; unittest Law RAG ≥ 32.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2a_q-data-05_*.log` + commit trên nhánh `dot2a/q-data-05` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Danh sách hai nơi mâu thuẫn → báo Claude chọn, không tự quyết thêm tên miền mới.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Danh sách hai nơi mâu thuẫn → báo Claude chọn, không tự quyết thêm tên miền mới. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.25; matrix nút Q-DATA-05._

### 4.26 — Mở rộng bản ghi tài liệu: ngày hết hiệu lực, trạng thái, văn bản thay thế, cơ quan ban hành; kiểm tệp nạp tay có đủ ngày truy cập và SHA-256

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P2 |
| TASK/WP | Q-DATA-02 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | Thành viên nhóm |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+6 · xong D+9 (nhanh D+5; phát sinh D+16) · bắt đầu muộn nhất D+6 |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-DATA-02; KT 2, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 19/12/2026 |
| TC | TC03, TC06 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DATA-05 |

**1. Mục tiêu.** Mở rộng bản ghi tài liệu: ngày hết hiệu lực, trạng thái, văn bản thay thế, cơ quan ban hành; kiểm tệp nạp tay có đủ ngày truy cập và SHA-256. Đáp ứng TC03 (Đầy đủ siêu dữ liệu), TC06 (Khả năng cập nhật); đóng góp mốc M2 (M2: ≥3 văn bản published + withdraw) qua Q-DATA-02.

**2. Hiện trạng thực tế.**

- Đã có: documents.jsonl có captured_at, content_sha256; thiếu status, effective_to, superseded_by, issuer.
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): documents.jsonl đã có captured_at và content_sha256 cho tệp tải qua collect; cả 9 tài liệu thiếu doc_number, effective_from, url.
- Tệp/module liên quan: tools/law_rag/pipeline.py [✔ đã kiểm]; data/law_rag/processed/documents.jsonl [✔ đã kiểm]; tools/law_rag/check_metadata.py (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DATA-05; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; Python

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DATA-05 — CÒN CHỜ: Q-DATA-05. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Thêm trường status (in_force, retired, pending), effective_to, superseded_by, issuer vào pipeline.py và bảng SQL tương ứng nếu cần
3. (CSV gốc) bảo đảm import-local ghi captured_at và SHA
4. (CSV gốc) cập nhật script kiểm 4.5
5. Giao Antigravity: PO dán prompt AG-DATA02 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
6. (Q-DATA-02) Bổ sung trường bắt buộc vào bản ghi tài liệu: doc_number, issuing_body, effective_from, effective_to, status, replaced_by, source_url, accessed_at.
7. (Q-DATA-02) Viết `check_metadata.py` báo thiếu trường cho từng tài liệu (exit ≠ 0 nếu thiếu).
8. (Q-DATA-02) Cung cấp cách nhập metadata từ bảng CSV do nhóm điền (WP-META) — không tự điền giá trị.
9. Kiểm tra trước khi bàn giao: `check_metadata.py` chạy trên 9 tài liệu hiện có báo đúng các trường thiếu (hiện 9/9 thiếu doc_number, source_url).
10. Lưu sản phẩm: Commit trên `dot2a/q-data-02`. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Antigravity; Python  
**Lệnh/prompt:** Prompt: AG-DATA02

**6. Kết quả đầu ra.** pipeline.py và script kiểm đã cập nhật.; Commit trên `dot2a/q-data-02` — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-META; Q-RAG-04; Q-DATA-07.

**7. Kiểm tra và nghiệm thu.** Chạy collect và import-local với tệp thử: bản ghi có đủ trường; script kiểm 4.5 báo 0 thiếu. | PASS khi (cấp TASK): `check_metadata.py` chạy trên 9 tài liệu hiện có báo đúng các trường thiếu (hiện 9/9 thiếu doc_number, source_url).  
Minh chứng cần lưu: `.agent-workspace/logs/dot2a_q-data-02_*.log` + commit trên nhánh `dot2a/q-data-02` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Thay đổi schema làm vỡ `chunks.jsonl` → bảo đảm tương thích ngược, test.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Thay đổi schema làm vỡ `chunks.jsonl` → bảo đảm tương thích ngược, test. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.26; matrix nút Q-DATA-02._

### 4.27 — Nạp dữ liệu nhóm Cư trú, Căn cước, Hộ tịch (18 câu của bộ 100)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-COLLECT |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Thu thập dữ liệu theo nhóm câu hỏi |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | PO (D10) — Phạm vi theo PO-07 (D10) |
| Tiếp nhận | Antigravity |
| Lịch (cơ sở) | bắt đầu D+30 · xong D+40 (nhanh D+21; phát sinh D+75) · bắt đầu muộn nhất D+29 (bắt đầu kế hoạch D+30 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 5/10/20 ngày LV (min/dự kiến/max của WP-COLLECT; KT 10, review 0, chờ PO/nhóm 0); giờ công dòng này: 10 |
| Hạn CSV gốc | 22/12/2026 |
| TC | TC01, TC02, TC08 |
| Có thể bắt đầu ngay | CHƯA — chờ PO-07, Q-DATA-06B |

**1. Mục tiêu.** Nạp dữ liệu nhóm Cư trú, Căn cước, Hộ tịch (18 câu của bộ 100). Đáp ứng TC01 (Độ bao phủ nhóm tri thức), TC02 (Nguồn gốc tài liệu), TC08 (Tra cứu tri thức); đóng góp mốc M4 (M4: AI_GENERATED + citation hợp lệ trên dev; E-M1, E-M2) qua WP-COLLECT.

**2. Hiện trạng thực tế.**

- Đã có: Không có văn bản Cư trú/Căn cước/Hộ tịch trong data/law_rag.
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): Chưa thấy văn bản gốc nào về ba chủ đề trong data/law_rag; evidence/thu-tuc/26270 có một phiếu hướng dẫn thủ tục (chưa mở nên chưa biết thuộc chủ đề nào).
- Tệp/module liên quan: data/eval100/questions_100.csv [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-07, Q-DATA-06B; Phê duyệt: Phạm vi theo PO-07 (D10); Công cụ/phần mềm: Excel; trình duyệt

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-07, Q-DATA-06B — CÒN CHỜ: PO-07, Q-DATA-06B. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Lọc `questions_100.csv` theo knowledge_domain Cư trú/Căn cước/Hộ tịch (18 câu); mỗi câu ghi văn bản cần vào MAU_02_NGUON cột "Câu hỏi liên quan".
3. Chờ PO-07 (D10) trước khi thu thập mới.
4. (CSV gốc) Từ 18 câu liệt kê thủ tục và quy định cần để trả lời (đăng ký thường trú, tạm trú, cấp căn cước, khai sinh, kết hôn…)
5. (CSV gốc) tìm văn bản gốc: luật, nghị định, thông tư và thủ tục tương ứng
6. (CSV gốc) mỗi chủ đề lấy 2–3 văn bản (mục tiêu đề xuất) và thủ tục TP.HCM
7. (CSV gốc) thêm vào seeds.csv, chạy collect
8. (CSV gốc) điền metadata (4.5)
9. Kiểm tra trước khi bàn giao: Với 18 câu: mỗi câu có ít nhất một đoạn đúng trong top 5 (kiểm bằng truy hồi thủ công); bảng phủ 4.20 hết ô trống cho ba chủ đề.
10. Lưu sản phẩm: MAU_02_NGUON (nhóm Cư trú…). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Antigravity.

**5. Công cụ.** Excel; trình duyệt  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Mục tiêu đề xuất: ít nhất 2 văn bản và 3 thủ tục mỗi chủ đề, kèm bản gốc và metadata.; MAU_02_NGUON (nhóm Cư trú…) — người tiếp nhận: Antigravity; việc tiếp theo dùng sản phẩm: E-M1.

**7. Kiểm tra và nghiệm thu.** Với 18 câu: mỗi câu có ít nhất một đoạn đúng trong top 5 (kiểm bằng truy hồi thủ công); bảng phủ 4.20 hết ô trống cho ba chủ đề.  
Minh chứng cần lưu: MAU_02_NGUON (nhóm Cư trú…). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- D10 chưa chốt → chỉ chuẩn bị danh sách nguồn, chưa nạp.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: D10 chưa chốt → chỉ chuẩn bị danh sách nguồn, chưa nạp. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.27; matrix nút WP-COLLECT._

### 4.28 — Nạp dữ liệu nhóm Bảo hiểm y tế và Bảo hiểm xã hội (12 câu)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-COLLECT |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Thu thập dữ liệu theo nhóm câu hỏi |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | PO (D10) — Phạm vi theo PO-07 (D10) |
| Tiếp nhận | Antigravity |
| Lịch (cơ sở) | bắt đầu D+30 · xong D+40 (nhanh D+21; phát sinh D+75) · bắt đầu muộn nhất D+29 (bắt đầu kế hoạch D+30 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 5/10/20 ngày LV (min/dự kiến/max của WP-COLLECT; KT 10, review 0, chờ PO/nhóm 0); giờ công dòng này: 8 |
| Hạn CSV gốc | 22/12/2026 |
| TC | TC01, TC02, TC08 |
| Có thể bắt đầu ngay | CHƯA — chờ PO-07, Q-DATA-06B |

**1. Mục tiêu.** Nạp dữ liệu nhóm Bảo hiểm y tế và Bảo hiểm xã hội (12 câu). Đáp ứng TC01 (Độ bao phủ nhóm tri thức), TC02 (Nguồn gốc tài liệu), TC08 (Tra cứu tri thức); đóng góp mốc M4 (M4: AI_GENERATED + citation hợp lệ trên dev; E-M1, E-M2) qua WP-COLLECT.

**2. Hiện trạng thực tế.**

- Đã có: Không có Luật BHYT/BHXH trong data/law_rag.
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): Có cảnh báo mạo danh BHXH và danh bạ liên hệ BHXH trong evidence/review (chưa kiểm chứng); chưa thấy Luật Bảo hiểm y tế hay Luật Bảo hiểm xã hội.
- Tệp/module liên quan: data/eval100/questions_100.csv [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-07, Q-DATA-06B; Phê duyệt: Phạm vi theo PO-07 (D10); Công cụ/phần mềm: Excel; trình duyệt

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-07, Q-DATA-06B — CÒN CHỜ: PO-07, Q-DATA-06B. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Mở TEAM_WORK_PLAN.xlsx, sheet **MAU_02_NGUON** (mẫu biểu của việc này); làm việc trên bản sao của mình.
3. Như 4.27 cho nhóm BHYT/BHXH (12 câu); nguồn baohiemxahoi.gov.vn, vbpl.vn. Chờ D10.
4. (CSV gốc) Từ 12 câu liệt kê quy định và thủ tục cần
5. (CSV gốc) tìm luật, nghị định và hướng dẫn hiện hành, kiểm hiệu lực (4.6)
6. (CSV gốc) thêm vào seeds.csv và chạy collect
7. (CSV gốc) thủ tục lấy từ Cổng dịch vụ công
8. (CSV gốc) điền metadata
9. Kiểm tra trước khi bàn giao: Với 12 câu: mỗi câu có đoạn đúng trong top 5; bảng phủ 4.20 hết ô trống.
10. Lưu sản phẩm: MAU_02_NGUON (BHYT/BHXH). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Antigravity.

**5. Công cụ.** Excel; trình duyệt  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Mục tiêu đề xuất: ít nhất 2 văn bản mỗi chủ đề kèm thủ tục.; MAU_02_NGUON (BHYT/BHXH) — người tiếp nhận: Antigravity; việc tiếp theo dùng sản phẩm: E-M1.

**7. Kiểm tra và nghiệm thu.** Với 12 câu: mỗi câu có đoạn đúng trong top 5; bảng phủ 4.20 hết ô trống.  
Minh chứng cần lưu: MAU_02_NGUON (BHYT/BHXH). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- D10 chưa chốt → chỉ chuẩn bị danh sách nguồn, chưa nạp.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: D10 chưa chốt → chỉ chuẩn bị danh sách nguồn, chưa nạp. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.28; matrix nút WP-COLLECT._

### 4.29 — Nạp dữ liệu nhóm Lao động và An sinh xã hội (12 câu)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | Q-DATA-08 |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Thu thập dữ liệu theo nhóm câu hỏi |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | PO (D10) — Phạm vi theo PO-07 (D10) |
| Tiếp nhận | Antigravity |
| Lịch (cơ sở) | bắt đầu D+30 · xong D+34 (nhanh D+18; phát sinh D+63) · bắt đầu muộn nhất D+67 |
| Thời lượng | 2/4/8 ngày LV (min/dự kiến/max của Q-DATA-08; KT 4, review 0, chờ PO/nhóm 0); giờ công dòng này: 8 |
| Hạn CSV gốc | 23/12/2026 |
| TC | TC01, TC02, TC08 |
| Có thể bắt đầu ngay | CHƯA — chờ PO-07 |

**1. Mục tiêu.** Nạp dữ liệu nhóm Lao động và An sinh xã hội (12 câu). Đáp ứng TC01 (Độ bao phủ nhóm tri thức), TC02 (Nguồn gốc tài liệu), TC08 (Tra cứu tri thức); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-DATA-08.

**2. Hiện trạng thực tế.**

- Đã có: Luật Việc làm có nhưng 0 đoạn (cần OCR, E07).
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): Lao động: có Luật Việc làm 74/2025/QH15 và thủ tục trợ cấp thất nghiệp 2026 (chưa kiểm chứng pháp lý); chưa thấy Bộ luật Lao động. An sinh xã hội: chưa thấy văn bản.
- Tệp/module liên quan: tools/library/import-local.cjs [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-07; Phê duyệt: Phạm vi theo PO-07 (D10); Công cụ/phần mềm: Excel; trình duyệt

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-07 — CÒN CHỜ: PO-07. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Mở TEAM_WORK_PLAN.xlsx, sheet **MAU_02_NGUON** (mẫu biểu của việc này); làm việc trên bản sao của mình.
3. Như 4.27 cho Lao động/An sinh (12 câu); kiểm hiệu lực Luật Việc làm 74/2025/QH15 (tệp 64bc8c06 cần OCR). Chờ D10.
4. (CSV gốc) Từ 12 câu liệt kê quy định cần
5. (CSV gốc) kiểm hiệu lực Luật Việc làm
6. (CSV gốc) tìm văn bản còn thiếu
7. (CSV gốc) thêm vào seeds.csv, chạy collect
8. (CSV gốc) điền metadata
9. Kiểm tra trước khi bàn giao: Với 12 câu: mỗi câu có đoạn đúng trong top 5; bảng phủ 4.20 hết ô trống.
10. Lưu sản phẩm: MAU_02_NGUON (Lao động). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Antigravity.

**5. Công cụ.** Excel; trình duyệt  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Mục tiêu đề xuất: ít nhất 2 văn bản mỗi chủ đề kèm thủ tục.; MAU_02_NGUON (Lao động) — người tiếp nhận: Antigravity; việc tiếp theo dùng sản phẩm: E-M1.

**7. Kiểm tra và nghiệm thu.** Với 12 câu: mỗi câu có đoạn đúng trong top 5; bảng phủ 4.20 hết ô trống.  
Minh chứng cần lưu: MAU_02_NGUON (Lao động). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- D10 chưa chốt → chưa thu thập mới.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: D10 chưa chốt → chưa thu thập mới. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.29; matrix nút Q-DATA-08._

### 4.30 — Nạp dữ liệu nhóm Đất đai và Xây dựng (12 câu)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-COLLECT |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Thu thập dữ liệu theo nhóm câu hỏi |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | PO (D10) — Phạm vi theo PO-07 (D10) |
| Tiếp nhận | Antigravity |
| Lịch (cơ sở) | bắt đầu D+30 · xong D+40 (nhanh D+21; phát sinh D+75) · bắt đầu muộn nhất D+29 (bắt đầu kế hoạch D+30 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 5/10/20 ngày LV (min/dự kiến/max của WP-COLLECT; KT 10, review 0, chờ PO/nhóm 0); giờ công dòng này: 8 |
| Hạn CSV gốc | 23/12/2026 |
| TC | TC01, TC02, TC08 |
| Có thể bắt đầu ngay | CHƯA — chờ PO-07, Q-DATA-06B |

**1. Mục tiêu.** Nạp dữ liệu nhóm Đất đai và Xây dựng (12 câu). Đáp ứng TC01 (Độ bao phủ nhóm tri thức), TC02 (Nguồn gốc tài liệu), TC08 (Tra cứu tri thức); đóng góp mốc M4 (M4: AI_GENERATED + citation hợp lệ trên dev; E-M1, E-M2) qua WP-COLLECT.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): Chưa thấy luật đất đai hay xây dựng trong data/law_rag (một số trong 9 văn bản chưa xác định chủ đề, xem 4.24).
- Tệp/module liên quan: data/eval100/questions_100.csv [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-07, Q-DATA-06B; Phê duyệt: Phạm vi theo PO-07 (D10); Công cụ/phần mềm: Excel; trình duyệt

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-07, Q-DATA-06B — CÒN CHỜ: PO-07, Q-DATA-06B. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Mở TEAM_WORK_PLAN.xlsx, sheet **MAU_02_NGUON** (mẫu biểu của việc này); làm việc trên bản sao của mình.
3. Như 4.27 cho Đất đai/Xây dựng (12 câu); văn bản TP.HCM ghi phạm vi. Chờ D10.
4. (CSV gốc) Từ 12 câu liệt kê quy định cần
5. (CSV gốc) tìm luật, nghị định, thông tư hiện hành, kiểm hiệu lực
6. (CSV gốc) văn bản địa phương TP.HCM nếu câu hỏi cần (ghi phạm vi áp dụng)
7. (CSV gốc) thêm vào seeds.csv, chạy collect
8. (CSV gốc) điền metadata
9. Kiểm tra trước khi bàn giao: Với 12 câu: mỗi câu có đoạn đúng trong top 5; bảng phủ 4.20 hết ô trống.
10. Lưu sản phẩm: MAU_02_NGUON (Đất đai). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Antigravity.

**5. Công cụ.** Excel; trình duyệt  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Mục tiêu đề xuất: ít nhất 2 văn bản mỗi chủ đề.; MAU_02_NGUON (Đất đai) — người tiếp nhận: Antigravity; việc tiếp theo dùng sản phẩm: E-M1.

**7. Kiểm tra và nghiệm thu.** Với 12 câu: mỗi câu có đoạn đúng trong top 5; bảng phủ 4.20 hết ô trống.  
Minh chứng cần lưu: MAU_02_NGUON (Đất đai). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- D10 chưa chốt → chỉ chuẩn bị danh sách nguồn, chưa nạp.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: D10 chưa chốt → chỉ chuẩn bị danh sách nguồn, chưa nạp. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.30; matrix nút WP-COLLECT._

### 4.31 — Nạp dữ liệu nhóm Giáo dục (6 câu)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-COLLECT |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Thu thập dữ liệu theo nhóm câu hỏi |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | PO (D10) — Phạm vi theo PO-07 (D10) |
| Tiếp nhận | Antigravity |
| Lịch (cơ sở) | bắt đầu D+30 · xong D+40 (nhanh D+21; phát sinh D+75) · bắt đầu muộn nhất D+29 (bắt đầu kế hoạch D+30 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 5/10/20 ngày LV (min/dự kiến/max của WP-COLLECT; KT 10, review 0, chờ PO/nhóm 0); giờ công dòng này: 4 |
| Hạn CSV gốc | 24/12/2026 |
| TC | TC01, TC02, TC08 |
| Có thể bắt đầu ngay | CHƯA — chờ PO-07, WP-DATASRC |

**1. Mục tiêu.** Nạp dữ liệu nhóm Giáo dục (6 câu). Đáp ứng TC01 (Độ bao phủ nhóm tri thức), TC02 (Nguồn gốc tài liệu), TC08 (Tra cứu tri thức); đóng góp mốc M4 (M4: AI_GENERATED + citation hợp lệ trên dev; E-M1, E-M2) qua WP-COLLECT.

**2. Hiện trạng thực tế.**

- Đã có: Văn bản 49/2019/QH14 có trong raw (chưa xác minh chủ đề).
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): Chưa thấy văn bản giáo dục trong data/law_rag.
- Tệp/module liên quan: data/eval100/questions_100.csv [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-07, WP-DATASRC; Phê duyệt: Phạm vi theo PO-07 (D10); Công cụ/phần mềm: Excel; trình duyệt

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-07, WP-DATASRC — CÒN CHỜ: PO-07, WP-DATASRC. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Mở TEAM_WORK_PLAN.xlsx, sheet **MAU_02_NGUON** (mẫu biểu của việc này); làm việc trên bản sao của mình.
3. Như 4.27 cho Giáo dục (6 câu). Chờ D10.
4. (CSV gốc) Từ 6 câu liệt kê quy định cần
5. (CSV gốc) tìm luật, nghị định, thông tư hiện hành, kiểm hiệu lực
6. (CSV gốc) thêm vào seeds.csv, chạy collect
7. (CSV gốc) điền metadata
8. Kiểm tra trước khi bàn giao: Với 6 câu: mỗi câu có đoạn đúng trong top 5; bảng phủ 4.20 hết ô trống.
9. Lưu sản phẩm: MAU_02_NGUON (Giáo dục). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Antigravity.

**5. Công cụ.** Excel; trình duyệt  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Mục tiêu đề xuất: ít nhất 2 văn bản.; MAU_02_NGUON (Giáo dục) — người tiếp nhận: Antigravity; việc tiếp theo dùng sản phẩm: E-M1.

**7. Kiểm tra và nghiệm thu.** Với 6 câu: mỗi câu có đoạn đúng trong top 5; bảng phủ 4.20 hết ô trống.  
Minh chứng cần lưu: MAU_02_NGUON (Giáo dục). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- D10 chưa chốt → chỉ chuẩn bị danh sách nguồn, chưa nạp.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: D10 chưa chốt → chỉ chuẩn bị danh sách nguồn, chưa nạp. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.31; matrix nút WP-COLLECT._

### 4.32 — Đối chiếu 20 câu An toàn / phòng chống lừa đảo với nguồn cảnh báo chính thức và bổ sung nguồn còn thiếu

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-DATASRC |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách nguồn và metadata |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | — — — |
| Tiếp nhận | Antigravity |
| Lịch (cơ sở) | bắt đầu D+0 · xong D+3 (nhanh D+2; phát sinh D+6) · bắt đầu muộn nhất D+6 |
| Thời lượng | 2/3/6 ngày LV (min/dự kiến/max của WP-DATASRC; KT 3, review 0, chờ PO/nhóm 0); giờ công dòng này: 6 |
| Hạn CSV gốc | 24/12/2026 |
| TC | TC01, TC11 |
| Có thể bắt đầu ngay | CÓ (sau T0) |

**1. Mục tiêu.** Đối chiếu 20 câu An toàn / phòng chống lừa đảo với nguồn cảnh báo chính thức và bổ sung nguồn còn thiếu. Đáp ứng TC01 (Độ bao phủ nhóm tri thức), TC11 (Xử lý thiếu căn cứ); đóng góp mốc M2 (M2: ≥3 văn bản published + withdraw) qua WP-DATASRC.

**2. Hiện trạng thực tế.**

- Đã có: scam-official-references.json có sẵn; chưa có bảng 20 câu × nguồn.
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): scam-official-references.json có 7 mục; 5 trong 100 câu ra SAFETY_GUIDANCE ở lần chạy 27/10.
- Tệp/module liên quan: data/law_rag/raw/ [✔ đã kiểm]; data/law_rag/text/ [✔ đã kiểm]; data/law_rag/processed/documents.jsonl [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-00; Phê duyệt: —; Công cụ/phần mềm: Excel; trình duyệt

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-00 — đã thỏa. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Mở TEAM_WORK_PLAN.xlsx, sheet **MAU_02_NGUON** (mẫu biểu của việc này); làm việc trên bản sao của mình.
3. Lọc 20 câu nhóm E trong bộ 100; mỗi câu ghi dạng lừa đảo + nguồn cảnh báo chính thức; KHÔNG đưa câu nhóm E vào tập dev (N-10 soạn câu riêng).
4. (CSV gốc) Với mỗi câu ghi dạng lừa đảo (OTP, giả danh ngân hàng, công an, BHXH…)
5. (CSV gốc) tìm cảnh báo chính thức tương ứng
6. (CSV gốc) câu chưa có nguồn: tìm thêm từ cơ quan chức năng (xác minh tên miền trước) hoặc giữ ở dạng hướng dẫn an toàn chung
7. (CSV gốc) kiểm quy tắc không gán nhãn cá nhân
8. Kiểm tra trước khi bàn giao: Mỗi câu nhóm E có ít nhất một nguồn hoặc quy tắc an toàn; test-scam-* PASS.
9. Lưu sản phẩm: MAU_02_NGUON (SCAM). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Antigravity.

**5. Công cụ.** Excel; trình duyệt  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Bảng phủ nhóm E và scam-official-references.json cập nhật.; MAU_02_NGUON (SCAM) — người tiếp nhận: Antigravity; việc tiếp theo dùng sản phẩm: WP-META; Q-DATA-01.

**7. Kiểm tra và nghiệm thu.** Mỗi câu nhóm E có ít nhất một nguồn hoặc quy tắc an toàn; test-scam-* PASS.  
Minh chứng cần lưu: MAU_02_NGUON (SCAM). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Không tìm thấy bản gốc trên nguồn chính thống → đánh dấu, báo Claude; không lấy từ trang không chính thống.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-08. Xử lý: Không tìm thấy bản gốc trên nguồn chính thống → đánh dấu, báo Claude; không lấy từ trang không chính thống. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.32; matrix nút WP-DATASRC._

### 4.33 — Xử lý PDF quét ảnh và kiểm chất lượng trích xuất văn bản

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | Q-DATA-08 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Thành viên nhóm — Thu thập dữ liệu theo nhóm câu hỏi |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | PO (D10) — Phạm vi theo PO-07 (D10) |
| Tiếp nhận | Antigravity |
| Lịch (cơ sở) | bắt đầu D+30 · xong D+34 (nhanh D+18; phát sinh D+63) · bắt đầu muộn nhất D+67 |
| Thời lượng | 2/4/8 ngày LV (min/dự kiến/max của Q-DATA-08; KT 4, review 0, chờ PO/nhóm 0); giờ công dòng này: 6 |
| Hạn CSV gốc | 24/12/2026 |
| TC | TC03, TC08 |
| Có thể bắt đầu ngay | CHƯA — chờ PO-07 |

**1. Mục tiêu.** Xử lý PDF quét ảnh và kiểm chất lượng trích xuất văn bản. Đáp ứng TC03 (Đầy đủ siêu dữ liệu), TC08 (Tra cứu tri thức); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-DATA-08.

**2. Hiện trạng thực tế.**

- Đã có: Luật Việc làm 74/2025/QH15 requires_ocr, 0 đoạn (E07) — ảnh hưởng trực tiếp chủ đề Lao động/thất nghiệp.
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): pipeline.py báo FAILED nếu dưới 120 ký tự trích được; pymupdf không đọc được PDF ảnh.
- Tệp/module liên quan: tools/library/import-local.cjs [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-07; Phê duyệt: Phạm vi theo PO-07 (D10); Công cụ/phần mềm: Trình duyệt (tìm bản Word/HTML trên vbpl.vn); OCR chỉ khi PO duyệt cài phần mềm

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-07 — CÒN CHỜ: PO-07. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Phát hiện F-02: CSV gốc đề xuất Tesseract — phần mềm mới, CẦN PO phê duyệt trước khi cài (TECHNICAL_DECISIONS §0.2).
3. Phương án không cài: tìm bản văn bản/Word của Luật 74/2025/QH15 trên vbpl.vn thay cho PDF ảnh.
4. (CSV gốc) Lọc tài liệu bị FAILED hoặc ít chữ
5. (CSV gốc) ưu tiên tải bản Word hoặc bản văn bản từ nguồn
6. (CSV gốc) nếu không có, thử OCR bằng Tesseract (công cụ ngoài Python, có gói tiếng Việt, cần cài riêng)
7. (CSV gốc) lấy mẫu 30 đoạn so với PDF
8. (CSV gốc) tài liệu không đạt thì loại và ghi lý do
9. Kiểm tra trước khi bàn giao: Mẫu 30 đoạn: ít nhất 95% khớp bản gốc (ngưỡng đề xuất); tài liệu không đạt không có trong chỉ mục.
10. Lưu sản phẩm: Bản văn bản thay thế hoặc ghi loại. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Antigravity.

**5. Công cụ.** Trình duyệt (tìm bản Word/HTML trên vbpl.vn); OCR chỉ khi PO duyệt cài phần mềm  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Báo cáo chất lượng trích xuất và danh sách tài liệu bị loại.; Bản văn bản thay thế hoặc ghi loại — người tiếp nhận: Antigravity; việc tiếp theo dùng sản phẩm: E-M1.

**7. Kiểm tra và nghiệm thu.** Mẫu 30 đoạn: ít nhất 95% khớp bản gốc (ngưỡng đề xuất); tài liệu không đạt không có trong chỉ mục.  
Minh chứng cần lưu: `.agent-workspace/logs/dotbấtkỳ_q-data-08_*.log` + commit trên nhánh `dotbấtkỳ/q-data-08` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- D10 chưa chốt → chưa thu thập mới.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: D10 chưa chốt → chưa thu thập mới. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.33; matrix nút Q-DATA-08._

### 4.34 — Chia đoạn theo Điều/Khoản và lưu số điều, khoản trong từng đoạn để trích dẫn chính xác

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | Q-RAG-04 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+19 · xong D+22 (nhanh D+13; phát sinh D+39) · bắt đầu muộn nhất D+29 |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-RAG-04; KT 2, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 24/12/2026 |
| TC | TC10, TC18 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DATA-02 |

**1. Mục tiêu.** Chia đoạn theo Điều/Khoản và lưu số điều, khoản trong từng đoạn để trích dẫn chính xác. Đáp ứng TC10 (Dẫn nguồn), TC18 (Dẫn nguồn chính xác); đóng góp mốc M3 (M3: hybrid từ chỉ mục published, tham số chọn trên dev) qua Q-RAG-04.

**2. Hiện trạng thực tế.**

- Đã có: chunk_text cắt theo độ dài; chunks không có trường dieu/khoan (E07).
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): chunk_text cắt theo độ dài 1.250 ký tự; đoạn chưa mang số điều khoản nên trích dẫn chỉ nêu được tên văn bản.
- Tệp/module liên quan: tools/law_rag/pipeline.py [✔ đã kiểm]; data/law_rag/processed/chunks.jsonl [✔ đã kiểm]; tools/law_rag/test_search.py [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DATA-02; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; Python

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DATA-02 — CÒN CHỜ: Q-DATA-02. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Dùng regex nhận 'Điều N.', 'khoản', 'điểm' sau khi chuẩn hóa NFC
3. (CSV gốc) mỗi đoạn mang trường dieu, khoan
4. (CSV gốc) điều dài hơn 1.250 ký tự cắt theo khoản
5. (CSV gốc) giao diện hiển thị 'Điều X, khoản Y, Văn bản Z'
6. Giao Antigravity: PO dán prompt AG-RAG04 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
7. (Q-RAG-04) Chia đoạn theo Điều/Khoản (nhận dạng "Điều N.", "N." đầu khoản), giữ trường `dieu`, `khoan`; đánh dấu `is_form` cho biểu mẫu.
8. (Q-RAG-04) Test trên văn bản mẫu trong `data/law_rag/text/`.
9. Kiểm tra trước khi bàn giao: Test chia đoạn PASS; mỗi đoạn có dieu/khoan khi văn bản có cấu trúc.
10. Lưu sản phẩm: Commit trên `dot2a/q-rag-04`. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Python  
**Lệnh/prompt:** Prompt: AG-RAG04

**6. Kết quả đầu ra.** chunks.jsonl có trường dieu, khoan; test.; Commit trên `dot2a/q-rag-04` — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-RAG-05; Q-FE-02.

**7. Kiểm tra và nghiệm thu.** Mẫu 20 đoạn: 100% đúng điều khoản so với PDF; Citation Accuracy sơ bộ trên 20 câu dev không thấp hơn trước khi đổi. | PASS khi (cấp TASK): Test chia đoạn PASS; mỗi đoạn có dieu/khoan khi văn bản có cấu trúc.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2a_q-rag-04_*.log` + commit trên nhánh `dot2a/q-rag-04` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Văn bản OCR lỗi (64bc8c06 chỉ 148 ký tự, requires_ocr) → bỏ qua có ghi chú, không đoán.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Văn bản OCR lỗi (64bc8c06 chỉ 148 ký tự, requires_ocr) → bỏ qua có ghi chú, không đoán. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.34; matrix nút Q-RAG-04._

### 4.35 — Nạp metadata RSS Công báo vào bảng chờ duyệt, lọc theo phạm vi và tải bản gốc từ CDN chính phủ

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P2 |
| TASK/WP | Q-DB-01A, Q-DATA-09 (chính) |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | PO |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | PO — PO (ghi DB thật; lịch chạy là cấu hình hệ thống) |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+69 · xong D+72 (nhanh D+42; phát sinh D+124) · bắt đầu muộn nhất D+65 (bắt đầu kế hoạch D+69 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-DATA-09; KT 2, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 23/12/2026 |
| TC | TC02, TC06 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DB-01A, X5-CTRL, PO-09 |

**1. Mục tiêu.** Nạp metadata RSS Công báo vào bảng chờ duyệt, lọc theo phạm vi và tải bản gốc từ CDN chính phủ. Đáp ứng TC02 (Nguồn gốc tài liệu), TC06 (Khả năng cập nhật); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-DATA-09.

**2. Hiện trạng thực tế.**

- Đã có: official-reference-catalog.json 50 mục; nhưng DB thiếu official_feed_entry/official_feed_snapshot (E05) → rss-db-import sẽ lỗi.
- Chưa có: Bảng DB.
- Ghi nhận CSV gốc (15/12): Đã có 50 mục RSS (11/10/2026) trong official-reference-catalog.json, ghi chú 'chưa xác minh hiệu lực'; script có chế độ xem trước mặc định.
- Tệp/module liên quan: tools/source/import-official-feed.cjs [✔ đã kiểm]; tools/source/sync-official-feed.cjs [✔ đã kiểm]; sql/11_Schema_Bo_Sung_RSS.sql [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DB-01A, X5-CTRL, PO-09; Phê duyệt: PO (ghi DB thật; lịch chạy là cấu hình hệ thống); Công cụ/phần mềm: Antigravity; Node.js; Task Scheduler (PO); Quyền DB: DB thử qua hồ sơ lượt chạy Claude phát hành (gói SQL-TEST); DB thật cần phê duyệt PO

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DB-01A, X5-CTRL, PO-09 — CÒN CHỜ: Q-DB-01A, X5-CTRL, PO-09. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) npm run source:rss-preview (hoặc --fixture khi không có mạng; script yêu cầu xác nhận điều khoản nguồn)
3. (CSV gốc) xem data/source_sync/congbao-pending.json
4. (CSV gốc) lọc theo từ khóa chủ đề
5. (CSV gốc) npm run source:rss-db-preview rồi source:rss-db-import (sau khi sao lưu)
6. (CSV gốc) official-public-library.cjs chỉ tải PDF từ CDN chính phủ cho phép
7. Giao Antigravity: PO dán prompt AG-DATA09 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
8. (Q-DATA-09) Kiểm `npm run source:rss-db-preview` (chỉ xem) trên DB thử; lần 2 không trùng; không tự publish.
9. (Q-DATA-09) Lịch chạy: chỉ PO cài sau khi Claude nghiệm thu (thay thế X5 cũ, trỏ về repo này).
10. Kiểm tra trước khi bàn giao: Lần chạy 2 không tạo trùng; 0 published tự động.
11. Lưu sản phẩm: Import RSS chạy được. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Node.js; Task Scheduler (PO)  
**Lệnh/prompt:** Prompt: CL-DB01A, AG-DATA09; Lệnh: npm run source:rss-db-preview

**6. Kết quả đầu ra.** Bản ghi chờ duyệt trong SQL; danh mục công khai cập nhật.; Import RSS chạy được — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-BE-06.

**7. Kiểm tra và nghiệm thu.** Chạy hai lần: lần hai không thêm bản ghi trùng (uid); không bản ghi nào tự chuyển sang published; congbao-run-log.jsonl ghi cả hai lần. | PASS khi (cấp TASK): Lần chạy 2 không tạo trùng; 0 published tự động.  
Minh chứng cần lưu: `.agent-workspace/logs/dot3_q-data-09_*.log` + commit trên nhánh `dot3/q-data-09` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Tác vụ cũ X5 vẫn chạy → dừng, báo PO.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-01. Xử lý: Tác vụ cũ X5 vẫn chạy → dừng, báo PO. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.35; matrix nút Q-DATA-09._

### 4.36 — Đặt lịch chạy RSS định kỳ và nhật ký chạy

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Chưa làm) · ưu tiên P2 |
| TASK/WP | Q-DATA-09 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | PO |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | PO — PO (ghi DB thật; lịch chạy là cấu hình hệ thống) |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+69 · xong D+72 (nhanh D+42; phát sinh D+124) · bắt đầu muộn nhất D+65 (bắt đầu kế hoạch D+69 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-DATA-09; KT 2, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 25/12/2026 |
| TC | TC06 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DB-01A, X5-CTRL, PO-09 |

**1. Mục tiêu.** Đặt lịch chạy RSS định kỳ và nhật ký chạy. Đáp ứng TC06 (Khả năng cập nhật); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-DATA-09.

**2. Hiện trạng thực tế.**

- Đã có: Có install-scheduled-rss-task.ps1, run-scheduled-rss-sync.ps1; chưa cài/chưa có nhật ký.
- Chưa có: Cài và chạy 3 chu kỳ.
- Ghi nhận CSV gốc (15/12): Có install-scheduled-rss-task.ps1 và run-scheduled-rss-sync.ps1 (Windows); chưa thấy cấu hình cho Linux hay máy chủ.
- Tệp/module liên quan: tools/source/import-official-feed.cjs [✔ đã kiểm]; tools/source/sync-official-feed.cjs [✔ đã kiểm]; sql/11_Schema_Bo_Sung_RSS.sql [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DB-01A, X5-CTRL, PO-09; Phê duyệt: PO (ghi DB thật; lịch chạy là cấu hình hệ thống); Công cụ/phần mềm: Antigravity; Node.js; Task Scheduler (PO); Quyền DB: DB thử qua hồ sơ lượt chạy Claude phát hành (gói SQL-TEST); DB thật cần phê duyệt PO

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DB-01A, X5-CTRL, PO-09 — CÒN CHỜ: Q-DB-01A, X5-CTRL, PO-09. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Chọn tần suất (đề xuất hằng ngày, chốt sau khi đếm số bản ghi mới mỗi lần)
3. (CSV gốc) cài tác vụ bằng script PowerShell hoặc cron
4. (CSV gốc) kiểm nhật ký
5. (CSV gốc) quyết định ai nhận cảnh báo khi lỗi
6. Giao Antigravity: PO dán prompt AG-DATA09 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
7. (Q-DATA-09) Kiểm `npm run source:rss-db-preview` (chỉ xem) trên DB thử; lần 2 không trùng; không tự publish.
8. (Q-DATA-09) Lịch chạy: chỉ PO cài sau khi Claude nghiệm thu (thay thế X5 cũ, trỏ về repo này).
9. Kiểm tra trước khi bàn giao: Lần chạy 2 không tạo trùng; 0 published tự động.
10. Lưu sản phẩm: Import RSS chạy được. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Node.js; Task Scheduler (PO)  
**Lệnh/prompt:** Prompt: AG-DATA09; Lệnh: npm run source:rss-db-preview

**6. Kết quả đầu ra.** Tác vụ định kỳ và nhật ký chạy.; Import RSS chạy được — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-BE-06.

**7. Kiểm tra và nghiệm thu.** Chạy liên tiếp 3 chu kỳ; mỗi chu kỳ ghi một dòng nhật ký; kiểm tay ít nhất một bản ghi mới xuất hiện đúng. | PASS khi (cấp TASK): Lần chạy 2 không tạo trùng; 0 published tự động.  
Minh chứng cần lưu: `.agent-workspace/logs/dot3_q-data-09_*.log` + commit trên nhánh `dot3/q-data-09` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Tác vụ cũ X5 vẫn chạy → dừng, báo PO.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-01. Xử lý: Tác vụ cũ X5 vẫn chạy → dừng, báo PO. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.36; matrix nút Q-DATA-09._

### 4.37 — Phát hiện văn bản bị sửa đổi, thay thế hoặc bãi bỏ và đưa vào danh sách cần xem lại (TC06)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P2 |
| TASK/WP | Q-BE-06 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+73 · xong D+76 (nhanh D+44; phát sinh D+130) · bắt đầu muộn nhất D+68 (bắt đầu kế hoạch D+73 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-BE-06; KT 2, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 26/12/2026 |
| TC | TC06, TC05 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-BE-02, Q-DATA-09 |

**1. Mục tiêu.** Phát hiện văn bản bị sửa đổi, thay thế hoặc bãi bỏ và đưa vào danh sách cần xem lại (TC06). Đáp ứng TC06 (Khả năng cập nhật), TC05 (Kiểm soát hiệu lực); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-BE-06.

**2. Hiện trạng thực tế.**

- Đã có: Không có cơ chế; không có API withdraw (E12).
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): Chưa thấy cơ chế này trong mã; lọc theo hiệu lực cũng chưa có (4.11).
- Tệp/module liên quan: src/admin/official-feed.service.ts [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-BE-02, Q-DATA-09; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; TypeScript

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-BE-02, Q-DATA-09 — CÒN CHỜ: Q-BE-02, Q-DATA-09. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Mỗi văn bản đã duyệt ghi 'căn cứ' (văn bản nó sửa hoặc thay)
3. (CSV gốc) khi nạp bản ghi mới, so tiêu đề có 'sửa đổi, bổ sung', 'thay thế', 'bãi bỏ' với số hiệu đã có
4. (CSV gốc) tạo cảnh báo trong trang quản trị
5. (CSV gốc) người duyệt đổi trạng thái văn bản cũ
6. Giao Antigravity: PO dán prompt AG-BE06 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
7. (Q-BE-06) Hàng chờ "cần xem lại" khi RSS báo sửa đổi/thay thế; không tự withdraw.
8. Kiểm tra trước khi bàn giao: Fixture "thay thế văn bản X" tạo mục hàng chờ.
9. Lưu sản phẩm: Commit. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; TypeScript  
**Lệnh/prompt:** Prompt: AG-BE06

**6. Kết quả đầu ra.** Danh sách cảnh báo và trạng thái cập nhật.; Commit — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: —.

**7. Kiểm tra và nghiệm thu.** Dùng văn bản giả (fixture) 'thay thế văn bản X': hệ thống cảnh báo X; sau khi người duyệt đổi trạng thái, X không còn trong kết quả hỏi đáp. | PASS khi (cấp TASK): Fixture "thay thế văn bản X" tạo mục hàng chờ.  
Minh chứng cần lưu: `.agent-workspace/logs/dot4_q-be-06_*.log` + commit trên nhánh `dot4/q-be-06` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.37; matrix nút Q-BE-06._

### 4.38 — Phân vai author, reviewer, publisher theo chủ đề cho 4 người và đo thời gian duyệt thực tế trên 3 văn bản đầu

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P0 |
| TASK/WP | Q-DATA-06A, Q-DATA-06B (chính) |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | PO |
| Hỗ trợ | Thành viên nhóm — author / reviewer / publisher |
| Kiểm tra | Claude Code |
| Phê duyệt | PO — Không cần phê duyệt; kết quả dùng cho PO-07 |
| Tiếp nhận | PO |
| Lịch (cơ sở) | bắt đầu D+23 · xong D+25 (nhanh D+14; phát sinh D+45) · bắt đầu muộn nhất D+22 (bắt đầu kế hoạch D+23 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 1/2/3 ngày LV (min/dự kiến/max của Q-DATA-06B; KT 1, review 1, chờ PO/nhóm 0); giờ công dòng này: 6 |
| Hạn CSV gốc | 21/12/2026 |
| TC | TC04, TC12 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-SEC-03, Q-DATA-07, REVIEW-4.8 |

**1. Mục tiêu.** Phân vai author, reviewer, publisher theo chủ đề cho 4 người và đo thời gian duyệt thực tế trên 3 văn bản đầu. Đáp ứng TC04 (Kiểm duyệt tài liệu), TC12 (Tài khoản và phân quyền); đóng góp mốc M4 (M4: AI_GENERATED + citation hợp lệ trên dev; E-M1, E-M2) qua Q-DATA-06B.

**2. Hiện trạng thực tế.**

- Đã có: DB: author 1, reviewer 1, editor 1, publisher 0, admin 0 (E04).
- Chưa có: Tài khoản publisher/admin.
- Ghi nhận CSV gốc (15/12): Quy trình 3 vai trò và cấm tự duyệt đã có trong mã (workflow.service.ts); chưa có dữ liệu thật.
- Tệp/module liên quan: —
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-SEC-03, Q-DATA-07, REVIEW-4.8; Phê duyệt: Không cần phê duyệt; kết quả dùng cho PO-07; Công cụ/phần mềm: Trang quản trị; Excel; Tài khoản: tài khoản nghiệp vụ thật (PO-04)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-SEC-03, Q-DATA-07, REVIEW-4.8 — CÒN CHỜ: Q-SEC-03, Q-DATA-07, REVIEW-4.8. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Ghi từng phiên duyệt vào MAU_10_THOIGIANDUYET (bắt đầu/kết thúc theo đồng hồ máy).
3. (CSV gốc) Lập bảng chủ đề × (author, reviewer, publisher) cho 4 người, mỗi người ít nhất một vai khác nhau, publisher cố định 1–2 người
4. (CSV gốc) tạo tài khoản bằng tools/accounts
5. (CSV gốc) duyệt thử 3 văn bản, bấm giờ từng vai
6. (CSV gốc) nhân thời gian đo được với số văn bản để cập nhật kế hoạch
7. (Q-DATA-06B) Gom mẫu `Mau_ThoiGianDuyet` của 3 văn bản đầu cho mỗi vai trò.
8. (Q-DATA-06B) Claude tính trung vị, p90 theo vai trò; ngoại suy khối lượng cho 3 phương án D10.
9. Kiểm tra trước khi bàn giao: Bảng thời gian đủ 3 văn bản × 3 vai trò; phương án D10 có số liệu.
10. Lưu sản phẩm: MAU_10_THOIGIANDUYET → Q-DATA-06B. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho PO.

**5. Công cụ.** Trang quản trị; Excel  
**Lệnh/prompt:** Prompt: CL-VERIFY-RO, CL-D10

**6. Kết quả đầu ra.** Bảng phân vai và thời gian duyệt trung bình mỗi vai.; MAU_10_THOIGIANDUYET → Q-DATA-06B — người tiếp nhận: PO; việc tiếp theo dùng sản phẩm: PO-07.

**7. Kiểm tra và nghiệm thu.** 3 văn bản qua đủ 3 vai; moderation_event ghi người và thời điểm; tổng giờ ước tính cho cả bộ nằm trong quỹ giờ của nhóm. | PASS khi (cấp TASK): Bảng thời gian đủ 3 văn bản × 3 vai trò; phương án D10 có số liệu.  
Minh chứng cần lưu: MAU_10_THOIGIANDUYET → Q-DATA-06B. Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Thiếu số đo → ghi rõ, ước lượng thận trọng, báo PO.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-08. Xử lý: Thiếu số đo → ghi rõ, ước lượng thận trọng, báo PO. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.38; matrix nút Q-DATA-06B._

### 4.39 — Chỉ lập chỉ mục và truy hồi đoạn của văn bản đã duyệt (verified=true)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Chưa làm) · ưu tiên P0 |
| TASK/WP | Q-RAG-05 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+24 · xong D+27 (nhanh D+16; phát sinh D+49) · bắt đầu muộn nhất D+32 |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-RAG-05; KT 2, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 26/12/2026 |
| TC | TC04, TC05 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DATA-07, Q-RAG-04, M2 |

**1. Mục tiêu.** Chỉ lập chỉ mục và truy hồi đoạn của văn bản đã duyệt (verified=true). Đáp ứng TC04 (Kiểm duyệt tài liệu), TC05 (Kiểm soát hiệu lực); đóng góp mốc M3 (M3: hybrid từ chỉ mục published, tham số chọn trên dev) qua Q-RAG-05.

**2. Hiện trạng thực tế.**

- Đã có: 3 script mặc định chỉ trả `verified=true` (Q-RAG-03, Q-FIX-01); CLI báo INFO/RETRIEVAL_ERROR (Q-FIX-01b). Chroma vẫn chứa 389/389 đoạn `verified=false`; 0 đoạn đã duyệt.
- Chưa có: Chỉ mục chỉ chứa đoạn đã duyệt; thử 100 truy vấn.
- Ghi nhận CSV gốc (15/12): pipeline.py ghi trường verified vào metadata Chroma; chưa kiểm truy hồi có lọc trường này không. Mọi đoạn hiện verified=false.
- Tệp/module liên quan: tools/law_rag/export_published.py (dự kiến) [◇ sản phẩm dự kiến]; data/law_rag/chroma/ [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DATA-07, Q-RAG-04, M2; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; Python

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DATA-07, Q-RAG-04, M2 — CÒN CHỜ: Q-DATA-07, Q-RAG-04, M2. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Khi process và index chỉ lấy tài liệu đã có trạng thái duyệt
3. (CSV gốc) khi truy hồi thêm điều kiện verified=true (ở cả nhánh từ khóa và vector)
4. (CSV gốc) viết test hai chiều
5. Giao Antigravity: PO dán prompt AG-RAG05 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
6. (Q-RAG-05) Viết `export_published.py`: chỉ lấy phiên bản thỏa PUBLIC_VISIBILITY; mỗi đoạn mang version_id, domain, province, effective_from/to, dieu/khoan.
7. (Q-RAG-05) Dựng lại toàn bộ chỉ mục; manifest ghi version_id + SHA-256 + thời điểm.
8. Kiểm tra trước khi bàn giao: DB thử có 1 published, 1 withdrawn, 1 hết hiệu lực → chỉ mục chỉ chứa bản published còn hiệu lực; `count()` khớp số đoạn xuất.
9. Lưu sản phẩm: Chỉ mục + manifest. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Python  
**Lệnh/prompt:** Prompt: AG-RAG05

**6. Kết quả đầu ra.** Test và nhật ký index.; Chỉ mục + manifest — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-RAG-01.

**7. Kiểm tra và nghiệm thu.** 100 truy vấn thử: không đoạn verified=false nào xuất hiện trong top-k; số đoạn trong Chroma bằng số đoạn đã duyệt. | PASS khi (cấp TASK): DB thử có 1 published, 1 withdrawn, 1 hết hiệu lực → chỉ mục chỉ chứa bản published còn hiệu lực; `count()` khớp số đoạn xuất.  
Minh chứng cần lưu: `.agent-workspace/logs/dot3_q-rag-05_*.log` + commit trên nhánh `dot3/q-rag-05` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Lệch số đoạn → không dùng chỉ mục, báo Claude.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-15. Xử lý: Lệch số đoạn → không dùng chỉ mục, báo Claude. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.39; matrix nút Q-RAG-05._

### 4.40 — Lập báo cáo dữ liệu: số văn bản, đoạn, nguồn, ngày truy cập, tỷ lệ đã duyệt theo chủ đề

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | Q-DATA-03 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | Thành viên nhóm — Phụ trách nguồn và metadata |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+53 · xong D+55 (nhanh D+32; phát sinh D+93) · bắt đầu muộn nhất D+46 (bắt đầu kế hoạch D+53 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 1/2/3 ngày LV (min/dự kiến/max của Q-DATA-03; KT 1, review 1, chờ PO/nhóm 0); giờ công dòng này: 4 |
| Hạn CSV gốc | 27/12/2026 |
| TC | TC01, TC02, TC03, TC31 |
| Có thể bắt đầu ngay | CHƯA — chờ E-M1 |

**1. Mục tiêu.** Lập báo cáo dữ liệu: số văn bản, đoạn, nguồn, ngày truy cập, tỷ lệ đã duyệt theo chủ đề. Đáp ứng TC01 (Độ bao phủ nhóm tri thức), TC02 (Nguồn gốc tài liệu), TC03 (Đầy đủ siêu dữ liệu), TC31 (Kho tri thức); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-DATA-03.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): Chưa có.
- Tệp/module liên quan: data/eval100/questions_100.csv [✔ đã kiểm]; docs/BAO_CAO_DU_LIEU.md (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: E-M1; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; Python

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: E-M1 — CÒN CHỜ: E-M1. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Viết script đếm: số văn bản và đoạn theo chủ đề, nguồn, ngày truy cập, % verified, % đủ metadata
3. (CSV gốc) đưa bảng phủ 100 câu
4. (CSV gốc) mô tả quy trình kiểm duyệt
5. (CSV gốc) đưa vào Chương 3
6. Giao Antigravity: PO dán prompt AG-DATA03 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
7. (Q-DATA-03) Bảng phủ: mỗi câu trong 100 câu ↔ tài liệu đã duyệt trả lời được.
8. (Q-DATA-03) Báo cáo dữ liệu: số văn bản, đoạn, nguồn, ngày truy cập, tỷ lệ đã duyệt theo lĩnh vực.
9. Kiểm tra trước khi bàn giao: Số liệu khớp khi chạy lại script.
10. Lưu sản phẩm: Bảng phủ + báo cáo dữ liệu. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Antigravity; Python  
**Lệnh/prompt:** Prompt: AG-DATA03

**6. Kết quả đầu ra.** Bảng số liệu và đoạn văn Chương 3.; Bảng phủ + báo cáo dữ liệu — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-CHAP13 (Chương 3).

**7. Kiểm tra và nghiệm thu.** Số trong báo cáo khớp kết quả script chạy lại cùng ngày; đối chiếu TC01–TC06 và TC31 từng dòng. | PASS khi (cấp TASK): Số liệu khớp khi chạy lại script.  
Minh chứng cần lưu: `.agent-workspace/logs/dot3_q-data-03_*.log` + commit trên nhánh `dot3/q-data-03` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Câu không có tài liệu → đánh dấu, báo nhóm bổ sung (WP-COLLECT).
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Câu không có tài liệu → đánh dấu, báo nhóm bổ sung (WP-COLLECT). · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.40; matrix nút Q-DATA-03._

### 4.41 — Dọn kho mã tìm kiếm: thêm rank-bm25 và underthesea vào requirements, bỏ __pycache__ khỏi Git, ghi cách dựng lại Chroma vào README

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NEEDS_VERIFICATION** (CSV gốc: Chưa làm) · ưu tiên P2 |
| TASK/WP | Q-TEST-05 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — — |
| Tiếp nhận | PO |
| Lịch (cơ sở) | bắt đầu D+62 · xong D+64 (nhanh D+37; phát sinh D+109) · bắt đầu muộn nhất D+56 (bắt đầu kế hoạch D+62 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 1/2/3 ngày LV (min/dự kiến/max của Q-TEST-05; KT 2, review 0, chờ PO/nhóm 0) |
| Hạn CSV gốc | 16/12/2026 |
| TC | TC27, TC36 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-REL-01, Q-DOC-06 |

**1. Mục tiêu.** Dọn kho mã tìm kiếm: thêm rank-bm25 và underthesea vào requirements, bỏ __pycache__ khỏi Git, ghi cách dựng lại Chroma vào README. Đáp ứng TC27 (Bảo trì), TC36 (Mã nguồn và hướng dẫn); đóng góp mốc M6 (M6: kết quả chính thức, kappa, độ trễ, máy sạch) qua Q-TEST-05.

**2. Hiện trạng thực tế.**

- Đã có: Q-RAG-02 `cdaee06`: `.gitignore` bỏ `__pycache__`, requirements có rank-bm25/underthesea, README có mục dựng chỉ mục; `pip install --dry-run` OK (REVIEW_DOT1).
- Chưa có: Chưa thử trên bản clone mới + .venv mới (tiêu chí gốc).
- Ghi nhận CSV gốc (15/12): Commit a3e6d4b: 3 tệp .pyc đã bị theo dõi; requirements-rag.txt chỉ có sentence-transformers và chromadb; chroma/ nằm trong .gitignore nên không có chỉ mục khi tải repo.
- Tệp/module liên quan: README.md [✔ đã kiểm]; docs/VAN_HANH.md (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: Trạng thái dòng NEEDS_VERIFICATION: Đổi trạng thái so với kiểm toán 15/12.

**3. Điều kiện bắt đầu.** Tiên quyết: Q-REL-01, Q-DOC-06; Phê duyệt: —; Công cụ/phần mềm: Máy tính khác (máy sạch); Git; Node.js; Python

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-REL-01, Q-DOC-06 — CÒN CHỜ: Q-REL-01, Q-DOC-06. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Thêm rank-bm25 và underthesea (ghi phiên bản đã chạy được, pip freeze) vào requirements-rag.txt
3. (CSV gốc) thêm __pycache__/ và *.pyc vào .gitignore, git rm --cached 3 tệp .pyc
4. (CSV gốc) README: các lệnh process, index, bm25_search, hybrid_search
5. (CSV gốc) thử trên máy sạch
6. (Q-TEST-05) Clone tag `freeze-v1` trên máy chưa cài dự án; làm theo `docs/VAN_HANH.md` từng bước; ghi mọi chỗ vướng.
7. Kiểm tra trước khi bàn giao: Chạy được tìm kiếm + hỏi đáp; biên bản.
8. Lưu sản phẩm: Biên bản cài máy sạch. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho PO.

**5. Công cụ.** Máy tính khác (máy sạch); Git; Node.js; Python  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Commit sạch và README có phần 'Dựng chỉ mục tìm kiếm'.; Biên bản cài máy sạch — người tiếp nhận: PO; việc tiếp theo dùng sản phẩm: Q-REL-02.

**7. Kiểm tra và nghiệm thu.** Tải repo mới, tạo .venv, cài requirements-rag.txt, chạy pipeline.py index rồi hybrid_search.py: không thiếu gói, không cần cài tay. | PASS khi (cấp TASK): Chạy được tìm kiếm + hỏi đáp; biên bản.  
Minh chứng cần lưu: `.agent-workspace/logs/dot6_q-test-05_*.log` + commit trên nhánh `dot6/q-test-05` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Vướng → ghi lại, Antigravity sửa tài liệu (không sửa mã).
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Vướng → ghi lại, Antigravity sửa tài liệu (không sửa mã). · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.41; matrix nút Q-TEST-05._

### 4.42 — Viết test đơn vị cho bm25_search, hybrid_search, eval_hit5 (tách từ, RRF, đọc gold_chunk_ids, tính Hit@5 và MRR)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **DONE** (CSV gốc: Chưa làm) · ưu tiên — |
| TASK/WP | Q-RAG-03 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | PO — Đã nghiệm thu |
| Tiếp nhận | PO |
| Lịch (cơ sở) | bắt đầu Đã xong · xong Đã xong · bắt đầu muộn nhất Đã xong |
| Thời lượng | 0 (đã xong) |
| Hạn CSV gốc | 22/12/2026 |
| TC | TC14, TC15 |
| Có thể bắt đầu ngay | ĐÃ XONG |

**1. Mục tiêu.** Viết test đơn vị cho bm25_search, hybrid_search, eval_hit5 (tách từ, RRF, đọc gold_chunk_ids, tính Hit@5 và MRR). Đáp ứng TC14 (Kiểm thử chức năng), TC15 (Hit@5); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-RAG-03.

**2. Hiện trạng thực tế.**

- Đã có: Q-RAG-03 `85b3f24`, Q-FIX-01 `02122af`, Q-FIX-01b `4189ad5`: `tools/law_rag/test_search.py` 32 test PASS không cần mạng (log `q-fix-01b_unittest-law-rag.log`; Claude chạy lại 15/12).
- Chưa có: —
- Ghi nhận CSV gốc (15/12): Các script mới chưa có test; test_import_local.py hiện có chỉ kiểm phần import.
- Tệp/module liên quan: —
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: —; Phê duyệt: Đã nghiệm thu; Công cụ/phần mềm: Git (đọc lịch sử)

**4. Hướng dẫn từng bước.**

1. Đã hoàn thành và có bằng chứng: Q-RAG-03 `85b3f24`, Q-FIX-01 `02122af`, Q-FIX-01b `4189ad5`: `tools/law_rag/test_search.py` 32 test PASS không cần mạng (log `q-fix-01b_unittest-law-rag.log`; Claude chạy lại 15/12).. Không làm lại.
2. Chỉ kiểm lại khi có thay đổi ảnh hưởng tới phần này; khi đó chạy hồi quy: Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

**5. Công cụ.** Git (đọc lịch sử)  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** tools/law_rag/test_search.py.; Đã có — người tiếp nhận: PO; việc tiếp theo dùng sản phẩm: Giám sát hồi quy.

**7. Kiểm tra và nghiệm thu.** python -m unittest PASS không cần mạng; Hit@5 tính tay trên 3 câu giả bằng kết quả của script. | PASS khi (cấp TASK): Đọc biên bản review / commit tương ứng.  
Minh chứng cần lưu: Q-RAG-03 `85b3f24`, Q-FIX-01 `02122af`, Q-FIX-01b `4189ad5`: `tools/law_rag/test_search.py` 32 test PASS không cần mạng (log `q-fix-01b_unittest-law-rag.log`; Claude chạy lại 15/12).. Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Nếu phát hiện hồi quy: mở TASK sửa mới, không sửa lịch sử.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Nếu phát hiện hồi quy: mở TASK sửa mới, không sửa lịch sử. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.42; matrix nút Q-RAG-03._

### 4.43 — Nhận diện và đánh dấu đoạn mẫu biểu (tờ khai, đơn trống) khi chia đoạn; giảm điểm hoặc loại khỏi kết quả hỏi đáp

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P2 |
| TASK/WP | Q-RAG-04 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+19 · xong D+22 (nhanh D+13; phát sinh D+39) · bắt đầu muộn nhất D+29 |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-RAG-04; KT 2, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 24/12/2026 |
| TC | TC15, TC17 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DATA-02 |

**1. Mục tiêu.** Nhận diện và đánh dấu đoạn mẫu biểu (tờ khai, đơn trống) khi chia đoạn; giảm điểm hoặc loại khỏi kết quả hỏi đáp. Đáp ứng TC15 (Hit@5), TC17 (Có căn cứ phù hợp nguồn); đóng góp mốc M3 (M3: hybrid từ chỉ mục published, tham số chọn trên dev) qua Q-RAG-04.

**2. Hiện trạng thực tế.**

- Đã có: chunks không có is_form.
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): Thử ngày 15/12: truy vấn 'thủ tục hưởng trợ cấp thất nghiệp' đưa các đoạn mẫu đơn trống (-80, -82) lên top 3 khi chỉ dùng BM25; underthesea vẫn để -82 ở hạng 3.
- Tệp/module liên quan: tools/law_rag/pipeline.py [✔ đã kiểm]; data/law_rag/processed/chunks.jsonl [✔ đã kiểm]; tools/law_rag/test_search.py [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DATA-02; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; Python

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DATA-02 — CÒN CHỜ: Q-DATA-02. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Đếm tỉ lệ ký tự '.' và '…' trong đoạn; đoạn trên ngưỡng gắn is_form=true
3. (CSV gốc) khi truy hồi cho trả lời, bỏ hoặc hạ điểm đoạn is_form (vẫn giữ để người dùng tải mẫu)
4. (CSV gốc) kiểm tay 30 đoạn
5. Giao Antigravity: PO dán prompt AG-RAG04 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
6. (Q-RAG-04) Chia đoạn theo Điều/Khoản (nhận dạng "Điều N.", "N." đầu khoản), giữ trường `dieu`, `khoan`; đánh dấu `is_form` cho biểu mẫu.
7. (Q-RAG-04) Test trên văn bản mẫu trong `data/law_rag/text/`.
8. Kiểm tra trước khi bàn giao: Test chia đoạn PASS; mỗi đoạn có dieu/khoan khi văn bản có cấu trúc.
9. Lưu sản phẩm: Commit trên `dot2a/q-rag-04`. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Python  
**Lệnh/prompt:** Prompt: AG-RAG04

**6. Kết quả đầu ra.** chunks.jsonl có is_form; danh sách đoạn bị gắn.; Commit trên `dot2a/q-rag-04` — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-RAG-05; Q-FE-02.

**7. Kiểm tra và nghiệm thu.** Trong 30 đoạn kiểm tay, đoạn mẫu trống được gắn đúng; truy vấn thử không còn mẫu trống ở top 5 mà đoạn nội dung đúng vẫn còn. | PASS khi (cấp TASK): Test chia đoạn PASS; mỗi đoạn có dieu/khoan khi văn bản có cấu trúc.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2a_q-rag-04_*.log` + commit trên nhánh `dot2a/q-rag-04` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Văn bản OCR lỗi (64bc8c06 chỉ 148 ký tự, requires_ocr) → bỏ qua có ghi chú, không đoán.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Văn bản OCR lỗi (64bc8c06 chỉ 148 ký tự, requires_ocr) → bỏ qua có ghi chú, không đoán. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 4.43; matrix nút Q-RAG-04._

## Giai đoạn 5 — Hỏi đáp, giao diện, kiểm thử, phát hành

### 5.1 — Hỏi đáp RAG: kiểm tra độ dài đầu vào, che email và chuỗi số bí mật trước khi gửi mô hình

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **DONE** (CSV gốc: Xong) · ưu tiên — |
| TASK/WP | Q-LLM-01 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | PO |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude nghiệm thu; tải mô hình mới (dung lượng lớn) cần PO đồng ý |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu Đã xong · xong Đã xong · bắt đầu muộn nhất Đã xong |
| Thời lượng | 0 (đã xong) |
| Hạn CSV gốc | 29/12/2026 |
| TC | TC09, TC24 |
| Có thể bắt đầu ngay | ĐÃ XONG |

**1. Mục tiêu.** Hỏi đáp RAG: kiểm tra độ dài đầu vào, che email và chuỗi số bí mật trước khi gửi mô hình. Đáp ứng TC09 (Hỏi đáp RAG), TC24 (Bảo mật); đóng góp mốc M4 (M4: AI_GENERATED + citation hợp lệ trên dev; E-M1, E-M2) qua Q-LLM-01.

**2. Hiện trạng thực tế.**

- Đã có: redactSecrets() che email, SĐT VN, chuỗi 12–19 số (gồm CCCD 12 số), OTP; test:offline 34/34 PASS chạy lại 15/12 (E01). Rà soát 16/12: giữ DONE vì tiêu chí gốc kiểm 'nội dung gửi mô hình', kiểm được bằng mock: `test-assistant-ai-mock.cjs` khẳng định body gửi mô hình không chứa email; `redactSecrets` có test cho số thẻ/CCCD/OTP. Tiêu chí KHÔNG yêu cầu mô hình thật. Kiểm thêm end-to-end ở Q-LLM-01.
- Chưa có: Kiểm end-to-end với mô hình thật (5.19).
- Ghi nhận CSV gốc (15/12): assistant.logic.ts có validateQuestion, redactSecrets; test offline PASS (chạy 15/12).
- Tệp/module liên quan: tools/gds-ollama-doctor.cjs [✔ đã kiểm]; tools/ai/doctor.cjs [✔ đã kiểm]; data/eval_dev/dev_20.csv (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-BE-05, M3, N-10; Phê duyệt: Claude nghiệm thu; tải mô hình mới (dung lượng lớn) cần PO đồng ý; Công cụ/phần mềm: Ollama (đã cài 0.40.22, có `llama3.2:3b`); Node.js

**4. Hướng dẫn từng bước.**

1. Đã hoàn thành và có bằng chứng: redactSecrets() che email, SĐT VN, chuỗi 12–19 số (gồm CCCD 12 số), OTP; test:offline 34/34 PASS chạy lại 15/12 (E01). Rà soát 16/12: giữ DONE vì tiêu chí gốc kiểm 'nội dung gửi mô hình', kiểm được bằng mock: `test-assistant-ai-mock.cjs` khẳng định body gửi mô hình không chứa email; `redactSecrets` có test cho số thẻ/CCCD/OTP. Tiêu chí KHÔNG yêu cầu mô hình thật. Kiểm thêm end-to-end ở Q-LLM-01.. Không làm lại.
2. Chỉ kiểm lại khi có thay đổi ảnh hưởng tới phần này; khi đó chạy hồi quy: Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

**5. Công cụ.** Ollama (đã cài 0.40.22, có `llama3.2:3b`); Node.js  
**Lệnh/prompt:** Prompt: AG-LLM01; Lệnh: node tools/gds-ollama-doctor.cjs

**6. Kết quả đầu ra.** Test che dữ liệu.; Bảng chạy dev + lựa chọn mô hình — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: M4; Q-REL-01.

**7. Kiểm tra và nghiệm thu.** test:offline PASS; nhập email, số thẻ, OTP thử: không còn trong nội dung gửi mô hình. | PASS khi (cấp TASK): ≥ 1 AI_GENERATED; citation hợp lệ 100% (6 điều kiện) trên dev.  
Minh chứng cần lưu: redactSecrets() che email, SĐT VN, chuỗi 12–19 số (gồm CCCD 12 số), OTP; test:offline 34/34 PASS chạy lại 15/12 (E01). Rà soát 16/12: giữ DONE vì tiêu chí gốc kiểm 'nội dung gửi mô hình', kiểm được bằng mock: `test-assistant-ai-mock.cjs` khẳng định body gửi mô hình không chứa email; `redactSecrets` có test cho số thẻ/CCCD/OTP. Tiêu chí KHÔNG yêu cầu mô hình thật. Kiểm thêm end-to-end ở Q-LLM-01.. Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Quá chậm → thử mô hình nhỏ hơn; ghi hạn chế; không dùng dịch vụ trả phí.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-14, RK-10. Xử lý: Quá chậm → thử mô hình nhỏ hơn; ghi hạn chế; không dùng dịch vụ trả phí. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.1; matrix nút Q-LLM-01._

### 5.2 — Phân loại khẩn cấp (OTP, ví bị trừ tiền, giả danh cơ quan) trả SAFETY_GUIDANCE ngay

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NEEDS_VERIFICATION** (CSV gốc: Xong) · ưu tiên P1 |
| TASK/WP | Q-EVAL-04, Q-EVAL-03 (chính) |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | Thành viên nhóm |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude nghiệm thu; chỉ chạy trên tag đóng băng |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+56 · xong D+59 (nhanh D+34; phát sinh D+101) · bắt đầu muộn nhất D+49 (bắt đầu kế hoạch D+56 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 2/3/6 ngày LV (min/dự kiến/max của Q-EVAL-03; KT 3, review 0, chờ PO/nhóm 0) |
| Hạn CSV gốc | 29/12/2026 |
| TC | TC11 |
| Có thể bắt đầu ngay | CHƯA — chờ M5 |

**1. Mục tiêu.** Phân loại khẩn cấp (OTP, ví bị trừ tiền, giả danh cơ quan) trả SAFETY_GUIDANCE ngay. Đáp ứng TC11 (Xử lý thiếu căn cứ); đóng góp mốc M6 (M6: kết quả chính thức, kappa, độ trễ, máy sạch) qua Q-EVAL-03.

**2. Hiện trạng thực tế.**

- Đã có: assistant.triage.ts; test-otp-context, test-financial-emergency PASS trong test:offline (E01). Lần chạy 20 câu E duy nhất (27/10, mã cũ): 4/20 ra SAFETY_GUIDANCE (E10).
- Chưa có: Phần kỹ thuật: kiểm thử triage trên tập dev rủi ro cao (Q-EVAL-04). Tiêu chí gốc (20 câu E): chỉ đo trong lượt chính thức sau đóng băng (E-M6); không chạy 20 câu E tập cuối trước đó
- Ghi nhận CSV gốc (15/12): assistant.triage.ts; test-otp-context và test-financial-emergency PASS.
- Tệp/module liên quan: data/eval100/ [✔ đã kiểm]; data/eval_corpus/ (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: Trạng thái dòng NEEDS_VERIFICATION: Đổi trạng thái so với kiểm toán 15/12. | v2.1: tránh rò rỉ tập đánh giá cuối.

**3. Điều kiện bắt đầu.** Tiên quyết: M5; Phê duyệt: Claude nghiệm thu; chỉ chạy trên tag đóng băng; Công cụ/phần mềm: Runner ngoại tuyến (Q-EVAL-05); Node.js

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: M5 — CÒN CHỜ: M5. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Giao Antigravity: PO dán prompt AG-EVAL04, AG-EVAL03 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
3. (Q-EVAL-03) Chạy C0–C4 trên 100 câu, một lần mỗi cấu hình; lưu kết quả thô (6.1).
4. (Q-EVAL-03) Chạy lại chỉ khi lỗi hệ thống, ghi lý do vào EVAL_INTEGRITY_LOG.
5. Kiểm tra trước khi bàn giao: 5 tệp kết quả, mỗi tệp 100 dòng; commit = tag.
6. Lưu sản phẩm: Kết quả thô 5 cấu hình. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Runner ngoại tuyến (Q-EVAL-05); Node.js  
**Lệnh/prompt:** Prompt: AG-EVAL04, AG-EVAL03

**6. Kết quả đầu ra.** Test ca khẩn cấp.; Kết quả thô 5 cấu hình — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-SCORE.

**7. Kiểm tra và nghiệm thu.** Chạy 20 câu nhóm E: ghi số câu ra SAFETY_GUIDANCE; lần 27/10 cả 100 câu mới có 5 câu loại này, nên cần xem các câu E còn lại ra trạng thái nào. | PASS khi (cấp TASK): 5 tệp kết quả, mỗi tệp 100 dòng; commit = tag.  
Minh chứng cần lưu: `.agent-workspace/logs/dot6_q-eval-03_*.log` + commit trên nhánh `dot6/q-eval-03` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Lỗi hệ thống → ghi log, chạy lại cấu hình đó.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Lỗi hệ thống → ghi log, chạy lại cấu hình đó. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.2; matrix nút Q-EVAL-03._

### 5.3 — Sinh câu trả lời kèm citationIds; từ chối nếu mã trích dẫn không tồn tại

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P1 |
| TASK/WP | Q-BE-05, Q-LLM-01 (chính) |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | PO |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude nghiệm thu; tải mô hình mới (dung lượng lớn) cần PO đồng ý |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+49 · xong D+53 (nhanh D+30; phát sinh D+90) · bắt đầu muộn nhất D+43 (bắt đầu kế hoạch D+49 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 2/4/7 ngày LV (min/dự kiến/max của Q-LLM-01; KT 3, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 30/12/2026 |
| TC | TC10, TC20 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-BE-05, M3, N-10 |

**1. Mục tiêu.** Sinh câu trả lời kèm citationIds; từ chối nếu mã trích dẫn không tồn tại. Đáp ứng TC10 (Dẫn nguồn), TC20 (Câu có căn cứ kèm dẫn nguồn); đóng góp mốc M4 (M4: AI_GENERATED + citation hợp lệ trên dev; E-M1, E-M2) qua Q-LLM-01.

**2. Hiện trạng thực tế.**

- Đã có: parseModelAnswer loại citationId không tồn tại (assistant.logic.ts:172–191). 0 câu AI_GENERATED trong mọi lần chạy (E10). Rủi ro: câu trả lời có thể chỉ trích nguồn tham khảo chưa duyệt khi trộn với nguồn đã duyệt (E19).
- Chưa có: Chạy thật; kiểm nguồn được trích phải là nguồn đã duyệt.
- Ghi nhận CSV gốc (15/12): parseModelAnswer kiểm citationIds; nhưng lần chạy 100 câu 27/10 không có câu AI_GENERATED.
- Tệp/module liên quan: tools/gds-ollama-doctor.cjs [✔ đã kiểm]; tools/ai/doctor.cjs [✔ đã kiểm]; data/eval_dev/dev_20.csv (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-BE-05, M3, N-10; Phê duyệt: Claude nghiệm thu; tải mô hình mới (dung lượng lớn) cần PO đồng ý; Công cụ/phần mềm: Ollama (đã cài 0.40.22, có `llama3.2:3b`); Node.js

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-BE-05, M3, N-10 — CÒN CHỜ: Q-BE-05, M3, N-10. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Bật mô hình (5.19)
3. (CSV gốc) chạy 20 câu nhóm A và C
4. (CSV gốc) kiểm citationIds nằm trong các đoạn đã truy hồi
5. (CSV gốc) mã không tồn tại thì từ chối
6. Giao Antigravity: PO dán prompt AG-BE05, AG-LLM01 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
7. (Q-LLM-01) Chạy `node tools/gds-ollama-doctor.cjs` kiểm môi trường.
8. (Q-LLM-01) Chạy 20 câu dev qua `/api/assistant/ask` (cục bộ); ghi mô hình, phiên bản, tham số, máy, độ trễ.
9. (Q-LLM-01) Chọn mô hình theo D5 (GPU tích hợp, không CUDA).
10. Kiểm tra trước khi bàn giao: ≥ 1 AI_GENERATED; citation hợp lệ 100% (6 điều kiện) trên dev.
11. Lưu sản phẩm: Bảng chạy dev + lựa chọn mô hình. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Ollama (đã cài 0.40.22, có `llama3.2:3b`); Node.js  
**Lệnh/prompt:** Prompt: AG-BE05, AG-LLM01; Lệnh: node tools/gds-ollama-doctor.cjs

**6. Kết quả đầu ra.** Test: 100% câu có căn cứ có dẫn nguồn.; Bảng chạy dev + lựa chọn mô hình — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: M4; Q-REL-01.

**7. Kiểm tra và nghiệm thu.** Chạy 20 câu: mọi câu AI_GENERATED có ít nhất một citationId hợp lệ (TC20 = 100%). | PASS khi (cấp TASK): ≥ 1 AI_GENERATED; citation hợp lệ 100% (6 điều kiện) trên dev.  
Minh chứng cần lưu: `.agent-workspace/logs/dot4_q-llm-01_*.log` + commit trên nhánh `dot4/q-llm-01` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Quá chậm → thử mô hình nhỏ hơn; ghi hạn chế; không dùng dịch vụ trả phí.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-14, RK-10. Xử lý: Quá chậm → thử mô hình nhỏ hơn; ghi hạn chế; không dùng dịch vụ trả phí. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.3; matrix nút Q-LLM-01._

### 5.4 — Hoàn thiện trạng thái hỏi lại và từ chối do thiếu căn cứ

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P1 |
| TASK/WP | Q-BE-04 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu (D4 đã chốt) |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+31 · xong D+34 (nhanh D+20; phát sinh D+60) · bắt đầu muộn nhất D+37 |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-BE-04; KT 2, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 30/12/2026 |
| TC | TC11, TC19 |
| Có thể bắt đầu ngay | CÓ (sau T0) |

**1. Mục tiêu.** Hoàn thiện trạng thái hỏi lại và từ chối do thiếu căn cứ. Đáp ứng TC11 (Xử lý thiếu căn cứ), TC19 (Xử lý câu thiếu căn cứ / ngoài phạm vi); đóng góp mốc M4 (M4: AI_GENERATED + citation hợp lệ trên dev; E-M1, E-M2) qua Q-BE-04.

**2. Hiện trạng thực tế.**

- Đã có: NEEDS_CLARIFICATION, OUT_OF_SCOPE có; thiếu căn cứ bị gộp vào RETRIEVAL_ONLY.
- Chưa có: Trạng thái riêng.
- Ghi nhận CSV gốc (15/12): Có NEEDS_CLARIFICATION và OUT_OF_SCOPE; từ chối thiếu căn cứ đang gộp trong RETRIEVAL_ONLY (xem 5.18).
- Tệp/module liên quan: src/assistant/assistant.service.ts [✔ đã kiểm]; src/assistant/assistant.logic.ts [✔ đã kiểm]; tools/test-assistant.cjs [✔ đã kiểm]; tools/test-assistant-ai-mock.cjs [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-00; Phê duyệt: Claude giao + nghiệm thu (D4 đã chốt); Công cụ/phần mềm: Antigravity; Node.js/TypeScript

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-00 — đã thỏa. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Thêm nhãn từ chối do thiếu căn cứ (5.18)
3. (CSV gốc) đặt ngưỡng điểm truy hồi
4. (CSV gốc) dùng câu nhóm B và D làm ca test
5. Giao Antigravity: PO dán prompt AG-BE04 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
6. (Q-BE-04) Thêm trạng thái `INSUFFICIENT_EVIDENCE` tách khỏi trạng thái hiện có khi không đủ đoạn căn cứ (D4).
7. (Q-BE-04) Cập nhật ánh xạ trạng thái và test `test-assistant*.cjs`.
8. (Q-BE-04) Chạy `npm run test:assistant`, `npm run test:assistant-mock` và hồi quy.
9. Kiểm tra trước khi bàn giao: Test mới khẳng định câu thiếu căn cứ trả `INSUFFICIENT_EVIDENCE`; test cũ vẫn PASS.
10. Lưu sản phẩm: Commit trên nhánh `dot2a/q-be-04`. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Node.js/TypeScript  
**Lệnh/prompt:** Prompt: AG-BE04; Lệnh: npm run test:assistant | npm run test:assistant-mock

**6. Kết quả đầu ra.** Test câu ngoài phạm vi và thiếu căn cứ.; Commit trên nhánh `dot2a/q-be-04` — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-BE-05; Q-EVAL-02; Q-EVAL-04.

**7. Kiểm tra và nghiệm thu.** Thử sơ bộ 20 câu nhóm D: ghi số câu từ chối đúng; chỉ số chính thức (≥ 90%, TC19) đo ở 6.3. | PASS khi (cấp TASK): Test mới khẳng định câu thiếu căn cứ trả `INSUFFICIENT_EVIDENCE`; test cũ vẫn PASS.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2a_q-be-04_*.log` + commit trên nhánh `dot2a/q-be-04` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Trạng thái mới làm vỡ `feedback` → kiểm `src/feedback/feedback.logic.ts` (8 trạng thái đã có từ Q-BE-03).
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Trạng thái mới làm vỡ `feedback` → kiểm `src/feedback/feedback.logic.ts` (8 trạng thái đã có từ Q-BE-03). · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.4; matrix nút Q-BE-04._

### 5.5 — Giao diện hiện trích dẫn, trạng thái hiệu lực, nhãn tài liệu chưa kiểm duyệt

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P1 |
| TASK/WP | Q-FE-02 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+71 · xong D+74 (nhanh D+43; phát sinh D+127) · bắt đầu muộn nhất D+68 (bắt đầu kế hoạch D+71 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-FE-02; KT 2, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 31/12/2026 |
| TC | TC10, TC28 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-RAG-04, Q-BE-04, Q-BE-05 |

**1. Mục tiêu.** Giao diện hiện trích dẫn, trạng thái hiệu lực, nhãn tài liệu chưa kiểm duyệt. Đáp ứng TC10 (Dẫn nguồn), TC28 (Minh bạch); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-FE-02.

**2. Hiện trạng thực tế.**

- Đã có: tro-ly-ai.html → gds-chat.js; chưa có ảnh chụp; chunk chưa mang điều/khoản (4.34).
- Chưa có: Nhãn hiệu lực, điều khoản, nhãn chưa kiểm duyệt.
- Ghi nhận CSV gốc (15/12): tro-ly-ai.html có; chưa kiểm nhãn hiệu lực và trích dẫn bằng ảnh chụp.
- Tệp/module liên quan: public/tro-ly-ai.html [✔ đã kiểm]; public/js/ [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-RAG-04, Q-BE-04, Q-BE-05; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; HTML/JS

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-RAG-04, Q-BE-04, Q-BE-05 — CÒN CHỜ: Q-RAG-04, Q-BE-04, Q-BE-05. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Mở tro-ly-ai.html
3. (CSV gốc) hiển thị số hiệu, tên văn bản, điều/khoản, ngày hiệu lực, nhãn 'chưa kiểm duyệt'
4. (CSV gốc) chụp ảnh từng trạng thái
5. Giao Antigravity: PO dán prompt AG-FE02 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
6. (Q-FE-02) Thẻ nguồn (số hiệu, Điều/Khoản, hiệu lực); nhãn "tham khảo"; khung phạm vi.
7. Kiểm tra trước khi bàn giao: Q-TEST-03 PASS; ảnh chụp 375/1280.
8. Lưu sản phẩm: Commit `dot2a/q-fe-02`. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; HTML/JS  
**Lệnh/prompt:** Prompt: AG-FE02

**6. Kết quả đầu ra.** Ảnh chụp giao diện từng trạng thái.; Commit `dot2a/q-fe-02` — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-TEST-03.

**7. Kiểm tra và nghiệm thu.** 5 câu thử: mỗi câu trả lời hiện ít nhất một nguồn bấm mở được; văn bản chưa duyệt có nhãn. | PASS khi (cấp TASK): Q-TEST-03 PASS; ảnh chụp 375/1280.  
Minh chứng cần lưu: `.agent-workspace/logs/dot4_q-fe-02_*.log` + commit trên nhánh `dot4/q-fe-02` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Thiếu metadata → hiển thị "chưa xác định", không bịa.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Thiếu metadata → hiển thị "chưa xác định", không bịa. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.5; matrix nút Q-FE-02._

### 5.6 — Giao diện nêu phạm vi thông tin và giới hạn hỗ trợ của hệ thống

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P1 |
| TASK/WP | Q-FE-02 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+71 · xong D+74 (nhanh D+43; phát sinh D+127) · bắt đầu muộn nhất D+68 (bắt đầu kế hoạch D+71 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-FE-02; KT 2, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 31/12/2026 |
| TC | TC28 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-RAG-04, Q-BE-05 |

**1. Mục tiêu.** Giao diện nêu phạm vi thông tin và giới hạn hỗ trợ của hệ thống. Đáp ứng TC28 (Minh bạch); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-FE-02.

**2. Hiện trạng thực tế.**

- Đã có: Có disclaimer trong phản hồi API và trang điều khoản/chính sách.
- Chưa có: Khung phạm vi trên giao diện trợ lý.
- Ghi nhận CSV gốc (15/12): Câu trả lời có disclaimer; có trang chính sách bảo mật, điều khoản, hỗ trợ.
- Tệp/module liên quan: public/tro-ly-ai.html [✔ đã kiểm]; public/js/ [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-RAG-04, Q-BE-05; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; HTML/JS

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-RAG-04, Q-BE-05 — CÒN CHỜ: Q-RAG-04, Q-BE-05. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Thêm khung nêu phạm vi (3 lĩnh vực, TP.HCM), không phải tư vấn pháp lý, nên liên hệ cơ quan có thẩm quyền
3. Giao Antigravity: PO dán prompt AG-FE02 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
4. (Q-FE-02) Thẻ nguồn (số hiệu, Điều/Khoản, hiệu lực); nhãn "tham khảo"; khung phạm vi.
5. Kiểm tra trước khi bàn giao: Q-TEST-03 PASS; ảnh chụp 375/1280.
6. Lưu sản phẩm: Commit `dot2a/q-fe-02`. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; HTML/JS  
**Lệnh/prompt:** Prompt: AG-FE02

**6. Kết quả đầu ra.** Ảnh chụp giao diện.; Commit `dot2a/q-fe-02` — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-TEST-03.

**7. Kiểm tra và nghiệm thu.** Người thử (5.15): ít nhất 4/5 người nói lại đúng hệ thống không làm gì. | PASS khi (cấp TASK): Q-TEST-03 PASS; ảnh chụp 375/1280.  
Minh chứng cần lưu: `.agent-workspace/logs/dot4_q-fe-02_*.log` + commit trên nhánh `dot4/q-fe-02` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Thiếu metadata → hiển thị "chưa xác định", không bịa.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Thiếu metadata → hiển thị "chưa xác định", không bịa. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.6; matrix nút Q-FE-02._

### 5.7 — Hoàn thiện trang 3 lĩnh vực và trang tìm kiếm, tìm không dấu và liên kết chéo

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NEEDS_VERIFICATION** (CSV gốc: Xong) · ưu tiên P1 |
| TASK/WP | Q-TEST-02 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | PO |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude; PO duyệt DB đích — Ca ghi dữ liệu chạy trên DB thử phục hồi (hồ sơ lượt chạy); PO duyệt DB đích |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+38 · xong D+43 (nhanh D+29; phát sinh D+74) · bắt đầu muộn nhất D+41 |
| Thời lượng | 3/5/8 ngày LV (min/dự kiến/max của Q-TEST-02; KT 4, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 31/12/2026 |
| TC | TC08, TC23 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01 |

**1. Mục tiêu.** Hoàn thiện trang 3 lĩnh vực và trang tìm kiếm, tìm không dấu và liên kết chéo. Đáp ứng TC08 (Tra cứu tri thức), TC23 (Dễ sử dụng); đóng góp mốc M5 (M5: tag freeze-v1 + manifest) qua Q-TEST-02.

**2. Hiện trạng thực tế.**

- Đã có: fold() bỏ dấu (search.logic.ts); test-search, verify-frontend PASS (tĩnh/offline). DB thật: 0 nội dung published và thiếu bảng knowledge_item_link (E04, E05) → chưa thể chứng minh trên dữ liệu thật.
- Chưa có: Kiểm với DB đã có dữ liệu.
- Ghi nhận CSV gốc (15/12): 24 trang HTML; test-search và verify-frontend PASS ngoại tuyến.
- Tệp/module liên quan: tools/test-auth-http.cjs [✔ đã kiểm]; tools/test-knowledge-http.cjs [✔ đã kiểm]; tools/test-search-http.cjs [✔ đã kiểm]; tools/test-assistant-http.cjs [✔ đã kiểm]; tools/test-feedback-http.cjs [✔ đã kiểm]; tools/test-source-readiness-http.cjs [✔ đã kiểm]
- Cần xác minh thêm: Trạng thái dòng NEEDS_VERIFICATION: fold() bỏ dấu (search.logic.ts); test-search, verify-frontend PASS (tĩnh/offline). DB thật: 0 nội dung published và thiếu bảng knowledge_item_link (E04, E05) → chưa thể chứng minh trên dữ liệu thật.

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01; Phê duyệt: Ca ghi dữ liệu chạy trên DB thử phục hồi (hồ sơ lượt chạy); PO duyệt DB đích; Công cụ/phần mềm: Antigravity; Node.js; SQL Server; Tài khoản: tài khoản nghiệp vụ thật (PO-04); Quyền DB: DB thử qua hồ sơ lượt chạy Claude phát hành (gói SQL-TEST); DB thật cần phê duyệt PO

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01 — CÒN CHỜ: Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Giao Antigravity: PO dán prompt AG-TEST02 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
3. (Q-TEST-02) Chạy 6 bộ: `npm run test:auth-http`, `test:knowledge-http`, `test:search-http`, `test:assistant-http`, `test:feedback-http`, `test:source-http`.
4. (Q-TEST-02) Lập bảng vai trò × chức năng (Master Plan H.2).
5. Kiểm tra trước khi bàn giao: 100% ca bắt buộc PASS hoặc có ghi chú.
6. Lưu sản phẩm: Log 6 bộ + bảng H.2. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Node.js; SQL Server  
**Lệnh/prompt:** Prompt: AG-TEST02; Lệnh: npm run test:auth-http

**6. Kết quả đầu ra.** Test tìm kiếm.; Log 6 bộ + bảng H.2 — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-REL-01.

**7. Kiểm tra và nghiệm thu.** Tìm 'cu tru', 'ho tich' ra đúng trang. | PASS khi (cấp TASK): 100% ca bắt buộc PASS hoặc có ghi chú.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2b→5_q-test-02_*.log` + commit trên nhánh `dot2b→5/q-test-02` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Ca ghi chạy nhầm DB thật → DỪNG, báo PO.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Ca ghi chạy nhầm DB thật → DỪNG, báo PO. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.7; matrix nút Q-TEST-02._

### 5.8 — Phản hồi câu trả lời: biên nhận HMAC-SHA256, chống gửi trùng, không lưu câu hỏi thô và IP

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Xong) · ưu tiên P1 |
| TASK/WP | Q-DB-01A, Q-FE-01 (chính) |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | PO |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu; email liên hệ thay thế theo PO-06 (nếu có) |
| Tiếp nhận | PO |
| Lịch (cơ sở) | bắt đầu D+61 · xong D+63 (nhanh D+37; phát sinh D+108) · bắt đầu muộn nhất D+59 (bắt đầu kế hoạch D+61 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 1/2/3 ngày LV (min/dự kiến/max của Q-FE-01; KT 1, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 31/12/2026 |
| TC | TC24 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DB-01A, Q-SEC-03 |

**1. Mục tiêu.** Phản hồi câu trả lời: biên nhận HMAC-SHA256, chống gửi trùng, không lưu câu hỏi thô và IP. Đáp ứng TC24 (Bảo mật); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-FE-01.

**2. Hiện trạng thực tế.**

- Đã có: HMAC + chống trùng có trong feedback.service.ts; NHƯNG DB thiếu bảng assistant_feedback (POST sẽ lỗi 500) (E05); 3 trạng thái bị ép thành INSUFFICIENT_EVIDENCE (E13); public/phan-hoi.html gọi /api/feedback và /api/feedback/track không tồn tại (E11). Cập nhật 16/12: Q-BE-03 sửa ánh xạ (8 trạng thái, giá trị lạ → `UNKNOWN`); Q-DB-02 `sql/12` đạt 15/15 kịch bản trên DB thử. DB thật vẫn thiếu `assistant_feedback` (chờ Q-DB-01A); `phan-hoi.html` chờ D7.
- Chưa có: Bảng DB; sửa ánh xạ trạng thái; xử lý trang phan-hoi.
- Ghi nhận CSV gốc (15/12): feedback.service.ts dùng HMAC; test-feedback PASS ngoại tuyến.
- Tệp/module liên quan: public/phan-hoi.html [✔ đã kiểm]; public/*.html (5 trang có email cá nhân, cần liệt kê bằng tìm kiếm) [✔ đã kiểm]; tools/verify-frontend.cjs [✔ đã kiểm]; tools/static-check.cjs [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DB-01A, Q-SEC-03; Phê duyệt: Claude giao + nghiệm thu; email liên hệ thay thế theo PO-06 (nếu có); Công cụ/phần mềm: Antigravity; Node.js; trình duyệt

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DB-01A, Q-SEC-03 — CÒN CHỜ: Q-DB-01A, Q-SEC-03. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Giao Antigravity: PO dán prompt AG-FE01 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
3. (Q-FE-01) Tìm mọi liên kết tới `phan-hoi.html` trong `public/` và gỡ khỏi điều hướng; trang `phan-hoi.html` hiển thị thông báo tạm ngưng (D7).
4. (Q-FE-01) Gỡ email cá nhân trong các trang `public/*.html` (P-02); để trống hoặc dùng email nhóm PO cung cấp.
5. (Q-FE-01) Không đụng `/api/assistant/feedback` và `src/feedback/`.
6. (Q-FE-01) Mở rộng quy tắc chặn email cá nhân của `tools/static-check.cjs` (thêm ở Q-SEC-03) sang `public/`.
7. (Q-FE-01) Chạy `npm run test:frontend` và hồi quy.
8. Kiểm tra trước khi bàn giao: `npm run test:frontend` PASS; không còn email cá nhân trong `public/`.
9. Lưu sản phẩm: Commit trên nhánh `dot2a/q-fe-01`. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho PO.

**5. Công cụ.** Antigravity; Node.js; trình duyệt  
**Lệnh/prompt:** Prompt: CL-DB01A, AG-FE01; Lệnh: npm run test:frontend

**6. Kết quả đầu ra.** Test phản hồi.; Commit trên nhánh `dot2a/q-fe-01` — người tiếp nhận: PO; việc tiếp theo dùng sản phẩm: Q-GOV-02; Q-TEST-03.

**7. Kiểm tra và nghiệm thu.** Gửi trùng bị chặn; không có câu hỏi thô và IP trong bảng phản hồi. | PASS khi (cấp TASK): `npm run test:frontend` PASS; không còn email cá nhân trong `public/`.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2a_q-fe-01_*.log` + commit trên nhánh `dot2a/q-fe-01` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Gỡ liên kết làm vỡ test giao diện → sửa test cho đúng ý D7, ghi lý do.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-16. Xử lý: Gỡ liên kết làm vỡ test giao diện → sửa test cho đúng ý D7, ghi lý do. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.8; matrix nút Q-FE-01._

### 5.9 — Đăng ký, đăng nhập: băm scrypt, cookie HttpOnly và SameSite=Strict

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NEEDS_VERIFICATION** (CSV gốc: Xong) · ưu tiên P1 |
| TASK/WP | Q-TEST-02 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | PO |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude; PO duyệt DB đích — Ca ghi dữ liệu chạy trên DB thử phục hồi (hồ sơ lượt chạy); PO duyệt DB đích |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+38 · xong D+43 (nhanh D+29; phát sinh D+74) · bắt đầu muộn nhất D+41 |
| Thời lượng | 3/5/8 ngày LV (min/dự kiến/max của Q-TEST-02; KT 4, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 01/01/2027 |
| TC | TC12, TC24 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01 |

**1. Mục tiêu.** Đăng ký, đăng nhập: băm scrypt, cookie HttpOnly và SameSite=Strict. Đáp ứng TC12 (Tài khoản và phân quyền), TC24 (Bảo mật); đóng góp mốc M5 (M5: tag freeze-v1 + manifest) qua Q-TEST-02.

**2. Hiện trạng thực tế.**

- Đã có: Mã: scrypt N=16384, cookie httpOnly + sameSite=strict + secure khi production (auth.controller.ts, auth.service.ts). Chỉ có test tĩnh; test:auth-http chưa chạy.
- Chưa có: Bằng chứng chạy thật.
- Ghi nhận CSV gốc (15/12): auth.service.ts dùng scrypt; cookie httpOnly và sameSite strict (secure khi production).
- Tệp/module liên quan: tools/test-auth-http.cjs [✔ đã kiểm]; tools/test-knowledge-http.cjs [✔ đã kiểm]; tools/test-search-http.cjs [✔ đã kiểm]; tools/test-assistant-http.cjs [✔ đã kiểm]; tools/test-feedback-http.cjs [✔ đã kiểm]; tools/test-source-readiness-http.cjs [✔ đã kiểm]
- Cần xác minh thêm: Trạng thái dòng NEEDS_VERIFICATION: Mã: scrypt N=16384, cookie httpOnly + sameSite=strict + secure khi production (auth.controller.ts, auth.service.ts). Chỉ có test tĩnh; test:auth-http chưa chạy.

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01; Phê duyệt: Ca ghi dữ liệu chạy trên DB thử phục hồi (hồ sơ lượt chạy); PO duyệt DB đích; Công cụ/phần mềm: Antigravity; Node.js; SQL Server; Tài khoản: tài khoản nghiệp vụ thật (PO-04); Quyền DB: DB thử qua hồ sơ lượt chạy Claude phát hành (gói SQL-TEST); DB thật cần phê duyệt PO

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01 — CÒN CHỜ: Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Giao Antigravity: PO dán prompt AG-TEST02 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
3. (Q-TEST-02) Chạy 6 bộ: `npm run test:auth-http`, `test:knowledge-http`, `test:search-http`, `test:assistant-http`, `test:feedback-http`, `test:source-http`.
4. (Q-TEST-02) Lập bảng vai trò × chức năng (Master Plan H.2).
5. Kiểm tra trước khi bàn giao: 100% ca bắt buộc PASS hoặc có ghi chú.
6. Lưu sản phẩm: Log 6 bộ + bảng H.2. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Node.js; SQL Server  
**Lệnh/prompt:** Prompt: AG-TEST02; Lệnh: npm run test:auth-http

**6. Kết quả đầu ra.** Test xác thực.; Log 6 bộ + bảng H.2 — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-REL-01.

**7. Kiểm tra và nghiệm thu.** Cookie có HttpOnly và SameSite=Strict (xem ở trình duyệt); mật khẩu lưu dạng băm scrypt. | PASS khi (cấp TASK): 100% ca bắt buộc PASS hoặc có ghi chú.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2b→5_q-test-02_*.log` + commit trên nhánh `dot2b→5/q-test-02` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Ca ghi chạy nhầm DB thật → DỪNG, báo PO.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Ca ghi chạy nhầm DB thật → DỪNG, báo PO. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.9; matrix nút Q-TEST-02._

### 5.10 — Kiểm thử truy cập trái quyền vào trang quản trị cho từng vai trò, cấm tự duyệt và tự công bố

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P1 |
| TASK/WP | Q-TEST-02 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | PO |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude; PO duyệt DB đích — Ca ghi dữ liệu chạy trên DB thử phục hồi (hồ sơ lượt chạy); PO duyệt DB đích |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+38 · xong D+43 (nhanh D+29; phát sinh D+74) · bắt đầu muộn nhất D+41 |
| Thời lượng | 3/5/8 ngày LV (min/dự kiến/max của Q-TEST-02; KT 4, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 02/01/2027 |
| TC | TC12, TC25 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DATA-06A, Q-DB-01A, Q-TEST-04B, Q-RAG-01 |

**1. Mục tiêu.** Kiểm thử truy cập trái quyền vào trang quản trị cho từng vai trò, cấm tự duyệt và tự công bố. Đáp ứng TC12 (Tài khoản và phân quyền), TC25 (Kiểm soát truy cập); đóng góp mốc M5 (M5: tag freeze-v1 + manifest) qua Q-TEST-02.

**2. Hiện trạng thực tế.**

- Đã có: AdminGuard cho mọi vai trò staff vào tất cả GET /api/admin/* (E30); phân quyền chi tiết ở service. Không có tài khoản publisher/admin để thử.
- Chưa có: Bảng vai trò × chức năng; chạy HTTP.
- Ghi nhận CSV gốc (15/12): AdminGuard và test có; các test:*-http cần SQL thật, chưa chạy.
- Tệp/module liên quan: tools/test-auth-http.cjs [✔ đã kiểm]; tools/test-knowledge-http.cjs [✔ đã kiểm]; tools/test-search-http.cjs [✔ đã kiểm]; tools/test-assistant-http.cjs [✔ đã kiểm]; tools/test-feedback-http.cjs [✔ đã kiểm]; tools/test-source-readiness-http.cjs [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DATA-06A, Q-DB-01A, Q-TEST-04B, Q-RAG-01; Phê duyệt: Ca ghi dữ liệu chạy trên DB thử phục hồi (hồ sơ lượt chạy); PO duyệt DB đích; Công cụ/phần mềm: Antigravity; Node.js; SQL Server; Tài khoản: tài khoản nghiệp vụ thật (PO-04); Quyền DB: DB thử qua hồ sơ lượt chạy Claude phát hành (gói SQL-TEST); DB thật cần phê duyệt PO

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DATA-06A, Q-DB-01A, Q-TEST-04B, Q-RAG-01 — CÒN CHỜ: Q-DATA-06A, Q-DB-01A, Q-TEST-04B, Q-RAG-01. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Lập bảng vai trò × chức năng
3. (CSV gốc) dùng tài khoản author, reviewer, publisher thử mọi chức năng trái quyền
4. (CSV gốc) thử khách chưa đăng nhập
5. (CSV gốc) chạy test:auth-http
6. Giao Antigravity: PO dán prompt AG-TEST02 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
7. (Q-TEST-02) Chạy 6 bộ: `npm run test:auth-http`, `test:knowledge-http`, `test:search-http`, `test:assistant-http`, `test:feedback-http`, `test:source-http`.
8. (Q-TEST-02) Lập bảng vai trò × chức năng (Master Plan H.2).
9. Kiểm tra trước khi bàn giao: 100% ca bắt buộc PASS hoặc có ghi chú.
10. Lưu sản phẩm: Log 6 bộ + bảng H.2. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Node.js; SQL Server  
**Lệnh/prompt:** Prompt: AG-TEST02; Lệnh: npm run test:auth-http

**6. Kết quả đầu ra.** Bảng các ca trái quyền.; Log 6 bộ + bảng H.2 — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-REL-01.

**7. Kiểm tra và nghiệm thu.** Mọi ca trái quyền trả 401 hoặc 403; author không tự duyệt, reviewer không tự công bố. | PASS khi (cấp TASK): 100% ca bắt buộc PASS hoặc có ghi chú.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2b→5_q-test-02_*.log` + commit trên nhánh `dot2b→5/q-test-02` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Ca ghi chạy nhầm DB thật → DỪNG, báo PO.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Ca ghi chạy nhầm DB thật → DỪNG, báo PO. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.10; matrix nút Q-TEST-02._

### 5.11 — Rà soát mật khẩu, API key, cấu hình bí mật không nằm trong mã nguồn hay giao diện

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **DONE** (CSV gốc: Đang làm) · ưu tiên — |
| TASK/WP | Q-REL-01 |
| Nhóm thực hiện | A |
| Chịu trách nhiệm chính | Claude Code |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | PO — PO-12; Claude kiểm manifest |
| Tiếp nhận | Nhóm |
| Lịch (cơ sở) | bắt đầu Đã xong · xong Đã xong · bắt đầu muộn nhất Đã xong |
| Thời lượng | 0 (đã xong) |
| Hạn CSV gốc | 02/01/2027 |
| TC | TC24 |
| Có thể bắt đầu ngay | ĐÃ XONG |

**1. Mục tiêu.** Rà soát mật khẩu, API key, cấu hình bí mật không nằm trong mã nguồn hay giao diện. Đáp ứng TC24 (Bảo mật); đóng góp mốc M5 (M5: tag freeze-v1 + manifest) qua Q-REL-01.

**2. Hiện trạng thực tế.**

- Đã có: E16 (lịch sử Git 15/12: 0 khóa/mật khẩu) + Q-SEC-02 `14278b6` (từ chối DEV_PREVIEW_KEY mẫu, có test offline) + quét diff `dbe7f94..b234d96` ngày 16/12: 0 khóa/mật khẩu.
- Chưa có: Quét lại trước đóng băng (5.17). Lưu ý: repo công khai có email cá nhân và đường dẫn máy — không phải bí mật, xử lý ở Q-GOV-02.
- Ghi nhận CSV gốc (15/12): .gitignore chặn .env; test-file-consistency: không có bí mật dưới public/.
- Tệp/module liên quan: tools/law_rag/ [✔ đã kiểm]; data/eval_corpus/ (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: M4, Q-RAG-06, Q-EVAL-02, Q-EVAL-05, Q-TEST-02, Q-TEST-03, E-M1, E-M2, PO-12; Phê duyệt: PO-12; Claude kiểm manifest; Công cụ/phần mềm: Git (tag); Python (SHA-256)

**4. Hướng dẫn từng bước.**

1. Đã hoàn thành và có bằng chứng: E16 (lịch sử Git 15/12: 0 khóa/mật khẩu) + Q-SEC-02 `14278b6` (từ chối DEV_PREVIEW_KEY mẫu, có test offline) + quét diff `dbe7f94..b234d96` ngày 16/12: 0 khóa/mật khẩu.. Không làm lại.
2. Chỉ kiểm lại khi có thay đổi ảnh hưởng tới phần này; khi đó chạy hồi quy: Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

**5. Công cụ.** Git (tag); Python (SHA-256)  
**Lệnh/prompt:** Prompt: AG-REL01

**6. Kết quả đầu ra.** Kết quả rà soát.; Tag + manifest — người tiếp nhận: Nhóm; việc tiếp theo dùng sản phẩm: Q-EVAL-03; Q-TEST-05; Q-TEST-06.

**7. Kiểm tra và nghiệm thu.** Tìm khóa hoặc mật khẩu: 0 kết quả trong mã và lịch sử commit. | PASS khi (cấp TASK): Tính lại SHA-256 khớp manifest.  
Minh chứng cần lưu: E16 (lịch sử Git 15/12: 0 khóa/mật khẩu) + Q-SEC-02 `14278b6` (từ chối DEV_PREVIEW_KEY mẫu, có test offline) + quét diff `dbe7f94..b234d96` ngày 16/12: 0 khóa/mật khẩu.. Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Sửa mã sau đóng băng → `freeze-v1.1`, chạy lại toàn bộ C0–C4.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-11. Xử lý: Sửa mã sau đóng băng → `freeze-v1.1`, chạy lại toàn bộ C0–C4. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.11; matrix nút Q-REL-01._

### 5.12 — Cài từ đầu trên máy sạch và chạy đủ Frontend, Backend, SQL Server, mô-đun RAG

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P1 |
| TASK/WP | Q-TEST-05 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Thành viên nhóm — Kiểm thử máy sạch |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — — |
| Tiếp nhận | PO |
| Lịch (cơ sở) | bắt đầu D+62 · xong D+64 (nhanh D+37; phát sinh D+109) · bắt đầu muộn nhất D+56 (bắt đầu kế hoạch D+62 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 1/2/3 ngày LV (min/dự kiến/max của Q-TEST-05; KT 2, review 0, chờ PO/nhóm 0); giờ công dòng này: 8 |
| Hạn CSV gốc | 02/01/2027 |
| TC | TC07, TC13 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DOC-06, Q-REL-01 |

**1. Mục tiêu.** Cài từ đầu trên máy sạch và chạy đủ Frontend, Backend, SQL Server, mô-đun RAG. Đáp ứng TC07 (Hoạt động của nguyên mẫu), TC13 (Tích hợp hệ thống); đóng góp mốc M6 (M6: kết quả chính thức, kappa, độ trễ, máy sạch) qua Q-TEST-05.

**2. Hiện trạng thực tế.**

- Đã có: Có setup.cjs, Dockerfile (node 20), render.yaml, pages.yml; README/docs hướng dẫn .venv-law trong khi repo dùng .venv (E21).
- Chưa có: Biên bản cài máy sạch.
- Ghi nhận CSV gốc (15/12): Có setup.cjs, Dockerfile, render.yaml, pages.yml; chưa có biên bản cài trên máy sạch.
- Tệp/module liên quan: README.md [✔ đã kiểm]; docs/VAN_HANH.md (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DOC-06, Q-REL-01; Phê duyệt: —; Công cụ/phần mềm: Máy khác/máy ảo sẵn có; Git; Node.js; Python; SQL Server Express/Developer (đã có giấy phép miễn phí)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DOC-06, Q-REL-01 — CÒN CHỜ: Q-DOC-06, Q-REL-01. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Dùng máy chưa từng cài dự án; clone tag `freeze-v1`.
3. Làm theo `docs/VAN_HANH.md` (Q-DOC-06) từng bước; mỗi bước một dòng MAU_12_KIEMTHUTHUCONG.
4. Chụp màn hình lỗi; KHÔNG chép `.env` từ máy khác — tạo mới theo hướng dẫn.
5. (CSV gốc) Máy sạch (hoặc máy ảo): Node 20+, SQL Server, Python 3.10+
6. (CSV gốc) làm theo README từng bước, ghi lỗi
7. (CSV gốc) npm run setup
8. (CSV gốc) chạy backend, mở giao diện, chạy pipeline
9. (Q-TEST-05) Clone tag `freeze-v1` trên máy chưa cài dự án; làm theo `docs/VAN_HANH.md` từng bước; ghi mọi chỗ vướng.
10. Kiểm tra trước khi bàn giao: Chạy được tìm kiếm + hỏi đáp; biên bản.
11. Lưu sản phẩm: Biên bản cài máy sạch (MAU_12). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho PO.

**5. Công cụ.** Máy khác/máy ảo sẵn có; Git; Node.js; Python; SQL Server Express/Developer (đã có giấy phép miễn phí)  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Biên bản cài đặt.; Biên bản cài máy sạch (MAU_12) — người tiếp nhận: PO; việc tiếp theo dùng sản phẩm: Q-REL-02.

**7. Kiểm tra và nghiệm thu.** Người không viết mã cài được theo tài liệu; mọi lệnh trong README chạy. | PASS khi (cấp TASK): Chạy được tìm kiếm + hỏi đáp; biên bản.  
Minh chứng cần lưu: `.agent-workspace/logs/dot6_q-test-05_*.log` + commit trên nhánh `dot6/q-test-05` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Vướng → ghi lại, Antigravity sửa tài liệu (không sửa mã).
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Vướng → ghi lại, Antigravity sửa tài liệu (không sửa mã). · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.12; matrix nút Q-TEST-05._

### 5.13 — Chạy bộ kiểm thử tự động theo ma trận (test:offline, các test:*-http) và sửa lỗi

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P1 |
| TASK/WP | Q-TEST-02 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | PO |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude; PO duyệt DB đích — Ca ghi dữ liệu chạy trên DB thử phục hồi (hồ sơ lượt chạy); PO duyệt DB đích |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+38 · xong D+43 (nhanh D+29; phát sinh D+74) · bắt đầu muộn nhất D+41 |
| Thời lượng | 3/5/8 ngày LV (min/dự kiến/max của Q-TEST-02; KT 4, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 03/01/2027 |
| TC | TC14, TC26 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01 |

**1. Mục tiêu.** Chạy bộ kiểm thử tự động theo ma trận (test:offline, các test:*-http) và sửa lỗi. Đáp ứng TC14 (Kiểm thử chức năng), TC26 (Ổn định); đóng góp mốc M5 (M5: tag freeze-v1 + manifest) qua Q-TEST-02.

**2. Hiện trạng thực tế.**

- Đã có: test:offline 34/34 PASS, tsc --noEmit OK, python unittest 4/4 OK (E01–E03); các test:*-http chưa chạy. Cập nhật 16/12: offline 35/35, tsc exit 0, Law RAG 32, Evaluation 8 (log `q-fix-01b_*`). Test HTTP chưa chạy.
- Chưa có: HTTP tests.
- Ghi nhận CSV gốc (15/12): npm run test:offline: 34/34 PASS (chạy 15/12, không cần SQL). Còn các test:*-http.
- Tệp/module liên quan: tools/test-auth-http.cjs [✔ đã kiểm]; tools/test-knowledge-http.cjs [✔ đã kiểm]; tools/test-search-http.cjs [✔ đã kiểm]; tools/test-assistant-http.cjs [✔ đã kiểm]; tools/test-feedback-http.cjs [✔ đã kiểm]; tools/test-source-readiness-http.cjs [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01; Phê duyệt: Ca ghi dữ liệu chạy trên DB thử phục hồi (hồ sơ lượt chạy); PO duyệt DB đích; Công cụ/phần mềm: Antigravity; Node.js; SQL Server; Tài khoản: tài khoản nghiệp vụ thật (PO-04); Quyền DB: DB thử qua hồ sơ lượt chạy Claude phát hành (gói SQL-TEST); DB thật cần phê duyệt PO

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01 — CÒN CHỜ: Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) npm run test:offline
3. (CSV gốc) bật SQL, chạy các test:*-http
4. (CSV gốc) ghi lỗi và sửa
5. (CSV gốc) lưu log
6. Giao Antigravity: PO dán prompt AG-TEST02 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
7. (Q-TEST-02) Chạy 6 bộ: `npm run test:auth-http`, `test:knowledge-http`, `test:search-http`, `test:assistant-http`, `test:feedback-http`, `test:source-http`.
8. (Q-TEST-02) Lập bảng vai trò × chức năng (Master Plan H.2).
9. Kiểm tra trước khi bàn giao: 100% ca bắt buộc PASS hoặc có ghi chú.
10. Lưu sản phẩm: Log 6 bộ + bảng H.2. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Node.js; SQL Server  
**Lệnh/prompt:** Prompt: AG-TEST02; Lệnh: npm run test:auth-http

**6. Kết quả đầu ra.** Log kết quả test.; Log 6 bộ + bảng H.2 — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-REL-01.

**7. Kiểm tra và nghiệm thu.** Mọi test PASS; không còn lỗi làm hỏng chức năng bắt buộc. | PASS khi (cấp TASK): 100% ca bắt buộc PASS hoặc có ghi chú.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2b→5_q-test-02_*.log` + commit trên nhánh `dot2b→5/q-test-02` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Ca ghi chạy nhầm DB thật → DỪNG, báo PO.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Ca ghi chạy nhầm DB thật → DỪNG, báo PO. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.13; matrix nút Q-TEST-02._

### 5.14 — Viết tài liệu cài đặt, cấu hình, vận hành và mô tả thành phần

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Đang làm) · ưu tiên P1 |
| TASK/WP | Q-DOC-06 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+60 · xong D+62 (nhanh D+36; phát sinh D+106) · bắt đầu muộn nhất D+54 (bắt đầu kế hoạch D+60 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 1/2/3 ngày LV (min/dự kiến/max của Q-DOC-06; KT 1, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 03/01/2027 |
| TC | TC27, TC36 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-RAG-01 |

**1. Mục tiêu.** Viết tài liệu cài đặt, cấu hình, vận hành và mô tả thành phần. Đáp ứng TC27 (Bảo trì), TC36 (Mã nguồn và hướng dẫn); đóng góp mốc M6 (M6: kết quả chính thức, kappa, độ trễ, máy sạch) qua Q-DOC-06.

**2. Hiện trạng thực tế.**

- Đã có: docs/ có 15 tệp; README có 2 liên kết hỏng (E21). Cập nhật 16/12: Q-DOC-02 thêm thứ tự chạy SQL; Q-FIX-01b mô tả mã thoát RAG. Còn thiếu mục vận hành.
- Chưa có: Mục vận hành, sửa liên kết.
- Ghi nhận CSV gốc (15/12): docs/ có 15 hướng dẫn; README liên kết 2 tệp không tồn tại (xem 5.21).
- Tệp/module liên quan: README.md [✔ đã kiểm]; docs/VAN_HANH.md (dự kiến) [◇ sản phẩm dự kiến]; docs/HUONG_DAN_CAI_DAT_VA_CHAY.md › CAI_DAT_RAG_GOC_DAN_SINH [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-RAG-01; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; Markdown

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-RAG-01 — CÒN CHỜ: Q-RAG-01. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Rà 15 hướng dẫn trong docs/
3. (CSV gốc) sửa liên kết hỏng (5.21)
4. (CSV gốc) thêm mục vận hành: sao lưu, nạp dữ liệu, cập nhật văn bản
5. Giao Antigravity: PO dán prompt AG-DOC06 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
6. (Q-DOC-06) Viết hướng dẫn cài đặt, cấu hình, vận hành, demo (không chứa bí mật).
7. Kiểm tra trước khi bàn giao: Người khác làm theo được (Q-TEST-05).
8. Lưu sản phẩm: docs/VAN_HANH.md. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Antigravity; Markdown  
**Lệnh/prompt:** Prompt: AG-DOC06

**6. Kết quả đầu ra.** Tài liệu hướng dẫn.; docs/VAN_HANH.md — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: Q-TEST-05.

**7. Kiểm tra và nghiệm thu.** Người mới làm theo hướng dẫn nạp một văn bản từ đầu đến khi truy hồi được. | PASS khi (cấp TASK): Người khác làm theo được (Q-TEST-05).  
Minh chứng cần lưu: `.agent-workspace/logs/dot5_q-doc-06_*.log` + commit trên nhánh `dot5/q-doc-06` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.14; matrix nút Q-DOC-06._

### 5.15 — Chạy thử nghiệm người dùng 5–8 người theo kịch bản, thu SUS

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-USER |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Thử nghiệm người dùng |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | GVHD (3.13) — GV-04 cho kế hoạch |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+53 · xong D+58 (nhanh D+33; phát sinh D+100) · bắt đầu muộn nhất D+53 |
| Thời lượng | 3/5/10 ngày LV (min/dự kiến/max của WP-USER; KT 5, review 0, chờ PO/nhóm 0); giờ công dòng này: 1/người tham gia + 4 |
| Hạn CSV gốc | 03/01/2027 |
| TC | TC23 |
| Có thể bắt đầu ngay | CHƯA — chờ M4, GV-04 |

**1. Mục tiêu.** Chạy thử nghiệm người dùng 5–8 người theo kịch bản, thu SUS. Đáp ứng TC23 (Dễ sử dụng); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-USER.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: —
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: M4, GV-04; Phê duyệt: GV-04 cho kế hoạch; Công cụ/phần mềm: Máy demo; Google Forms/Excel

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: M4, GV-04 — CÒN CHỜ: M4, GV-04. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Chạy theo kế hoạch 3.13 đã GVHD xác nhận; dùng mã P01…; điểm SUS tính bằng công thức có sẵn trong MAU_13_SUS.
3. Phiếu đồng ý và danh sách người: lưu NGOÀI repo (có dữ liệu cá nhân/người tham gia).
4. (CSV gốc) Chạy từng người theo kịch bản 5 nhiệm vụ
5. (CSV gốc) ghi thời gian, lỗi, lời nói
6. (CSV gốc) phát phiếu SUS
7. (CSV gốc) tính điểm theo công thức Brooke
8. Kiểm tra trước khi bàn giao: Điểm SUS từng người và trung bình; tỉ lệ hoàn thành 5 nhiệm vụ; báo cáo ghi rõ n nhỏ.
9. Lưu sản phẩm: MAU_13_SUS (ẩn danh). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Máy demo; Google Forms/Excel  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Bảng kết quả và điểm SUS.; MAU_13_SUS (ẩn danh) — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-THESIS.

**7. Kiểm tra và nghiệm thu.** Điểm SUS từng người và trung bình; tỉ lệ hoàn thành 5 nhiệm vụ; báo cáo ghi rõ n nhỏ.  
Minh chứng cần lưu: MAU_13_SUS (ẩn danh). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Thiếu người → báo PO/GVHD.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Thiếu người → báo PO/GVHD. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.15; matrix nút WP-USER._

### 5.16 — Viết nháp Chương 3 (dữ liệu, triển khai)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-CHAP13 |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Viết Chương 3 |
| Hỗ trợ | Claude Code |
| Kiểm tra | GVHD |
| Phê duyệt | GVHD — — |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+55 · xong D+65 (nhanh D+37; phát sinh D+108) · bắt đầu muộn nhất D+48 (bắt đầu kế hoạch D+55 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 5/10/15 ngày LV (min/dự kiến/max của WP-CHAP13; KT 9, review 1, chờ PO/nhóm 0); giờ công dòng này: 12 |
| Hạn CSV gốc | 03/01/2027 |
| TC | TC35 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DATA-03, WP-LIT, Q-DOC-05 |

**1. Mục tiêu.** Viết nháp Chương 3 (dữ liệu, triển khai). Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-CHAP13.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: bao-cao/Dac_Ta_Chi_Tiet_Do_An_GocDanSinh.docx [✔ đã kiểm]; bao-cao/định hướng phát triển đồ án.docx [✔ đã kiểm]; bao-cao/Phụ lục 8.docx [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DATA-03, WP-LIT, Q-DOC-05; Phê duyệt: —; Công cụ/phần mềm: Word

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DATA-03, WP-LIT, Q-DOC-05 — CÒN CHỜ: Q-DATA-03, WP-LIT, Q-DOC-05. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Lấy số liệu từ báo cáo dữ liệu 4.40; mọi số ghi nguồn (tệp/truy vấn).
3. (CSV gốc) Dựng khung từ tài liệu 3.11 và báo cáo dữ liệu 4.40; mô tả bộ dữ liệu: số văn bản theo chủ đề, nguồn, ngày truy cập, cách kiểm duyệt
4. Kiểm tra trước khi bàn giao: Số liệu trong chương khớp truy vấn SQL hoặc JSON.
5. Lưu sản phẩm: Chuong3_nhap.docx (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo GVHD kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Word  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Bản nháp Chương 3.; Chuong3_nhap.docx (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)) — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-THESIS.

**7. Kiểm tra và nghiệm thu.** Số liệu trong chương khớp truy vấn SQL hoặc JSON.  
Minh chứng cần lưu: Chuong3_nhap.docx (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Người nghiệm thu: GVHD. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.16; matrix nút WP-CHAP13._

### 5.17 — Đóng băng phiên bản mã nguồn và kho tri thức trước thực nghiệm (gắn nhãn, ghi SHA-256)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P0 |
| TASK/WP | Q-REL-01 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | PO |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | PO — PO-12; Claude kiểm manifest |
| Tiếp nhận | Nhóm |
| Lịch (cơ sở) | bắt đầu D+54 · xong D+56 (nhanh D+32; phát sinh D+95) · bắt đầu muộn nhất D+47 (bắt đầu kế hoạch D+54 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 1/2/4 ngày LV (min/dự kiến/max của Q-REL-01; KT 1, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 03/01/2027 |
| TC | TC31, TC36 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-LLM-01, Q-RAG-06, E-M1, M4, Q-EVAL-02, Q-EVAL-05, Q-TEST-02, Q-TEST-03, E-M2, PO-12 |

**1. Mục tiêu.** Đóng băng phiên bản mã nguồn và kho tri thức trước thực nghiệm (gắn nhãn, ghi SHA-256). Đáp ứng TC31 (Kho tri thức), TC36 (Mã nguồn và hướng dẫn); đóng góp mốc M5 (M5: tag freeze-v1 + manifest) qua Q-REL-01.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: tools/law_rag/ [✔ đã kiểm]; data/eval_corpus/ (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-LLM-01, Q-RAG-06, E-M1, M4, Q-EVAL-02, Q-EVAL-05, Q-TEST-02, Q-TEST-03, E-M2, PO-12; Phê duyệt: PO-12; Claude kiểm manifest; Công cụ/phần mềm: Git (tag); Python (SHA-256)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-LLM-01, Q-RAG-06, E-M1, M4, Q-EVAL-02, Q-EVAL-05, Q-TEST-02, Q-TEST-03, E-M2, PO-12 — CÒN CHỜ: Q-LLM-01, Q-RAG-06, E-M1, M4, Q-EVAL-02, Q-EVAL-05, Q-TEST-02, Q-TEST-03, E-M2, PO-12. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) git tag và ghi mã commit
3. (CSV gốc) sha256sum documents.jsonl, chunks.jsonl và thư mục Chroma
4. (CSV gốc) chép vào báo cáo
5. (CSV gốc) từ đây không đổi dữ liệu
6. Giao Antigravity: PO dán prompt AG-REL01 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
7. (Q-REL-01) Quét bí mật và dữ liệu cá nhân; lập manifest G.6 (commit, chỉ mục, mô hình, tham số, SHA-256).
8. (Q-REL-01) Antigravity gắn tag `freeze-v1` sau khi PO chấp nhận (PO-12).
9. Kiểm tra trước khi bàn giao: Tính lại SHA-256 khớp manifest.
10. Lưu sản phẩm: Tag + manifest. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Nhóm.

**5. Công cụ.** Git (tag); Python (SHA-256)  
**Lệnh/prompt:** Prompt: AG-REL01

**6. Kết quả đầu ra.** Mã phiên bản và bảng băm trong báo cáo.; Tag + manifest — người tiếp nhận: Nhóm; việc tiếp theo dùng sản phẩm: Q-EVAL-03; Q-TEST-05; Q-TEST-06.

**7. Kiểm tra và nghiệm thu.** Tính lại băm khớp bảng trong báo cáo. | PASS khi (cấp TASK): Tính lại SHA-256 khớp manifest.  
Minh chứng cần lưu: `.agent-workspace/logs/dot5_q-rel-01_*.log` + commit trên nhánh `dot5/q-rel-01` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Sửa mã sau đóng băng → `freeze-v1.1`, chạy lại toàn bộ C0–C4.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-11. Xử lý: Sửa mã sau đóng băng → `freeze-v1.1`, chạy lại toàn bộ C0–C4. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.17; matrix nút Q-REL-01._

### 5.18 — Tách trạng thái 'từ chối do thiếu căn cứ' khỏi RETRIEVAL_ONLY; ánh xạ 6 trạng thái hiện có về 4 trạng thái của bài báo

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | Q-BE-04 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu (D4 đã chốt) |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+31 · xong D+34 (nhanh D+20; phát sinh D+60) · bắt đầu muộn nhất D+37 |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-BE-04; KT 2, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 30/12/2026 |
| TC | TC11, TC19 |
| Có thể bắt đầu ngay | CÓ (sau T0) |

**1. Mục tiêu.** Tách trạng thái 'từ chối do thiếu căn cứ' khỏi RETRIEVAL_ONLY; ánh xạ 6 trạng thái hiện có về 4 trạng thái của bài báo. Đáp ứng TC11 (Xử lý thiếu căn cứ), TC19 (Xử lý câu thiếu căn cứ / ngoài phạm vi); đóng góp mốc M4 (M4: AI_GENERATED + citation hợp lệ trên dev; E-M1, E-M2) qua Q-BE-04.

**2. Hiện trạng thực tế.**

- Đã có: RETRIEVAL_ONLY dùng cho cả "có tài liệu" và "không đủ căn cứ" (assistant.service.ts:304–330).
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): Hiện câu thiếu căn cứ và câu chỉ tra cứu cùng nhãn RETRIEVAL_ONLY.
- Tệp/module liên quan: src/assistant/assistant.service.ts [✔ đã kiểm]; src/assistant/assistant.logic.ts [✔ đã kiểm]; tools/test-assistant.cjs [✔ đã kiểm]; tools/test-assistant-ai-mock.cjs [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-00; Phê duyệt: Claude giao + nghiệm thu (D4 đã chốt); Công cụ/phần mềm: Antigravity; Node.js/TypeScript

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-00 — đã thỏa. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Lập bảng ánh xạ: SAFETY_GUIDANCE → hướng dẫn an toàn; NEEDS_CLARIFICATION → hỏi lại; AI_GENERATED → có căn cứ; RETRIEVAL_ONLY → tách thành có căn cứ chưa sinh hoặc từ chối thiếu căn cứ; OUT_OF_SCOPE → từ chối ngoài phạm vi; PROVIDER_UNAVAILABLE → lỗi hệ thống
3. (CSV gốc) sửa assistant.logic.ts
4. (CSV gốc) cập nhật test và run_eval
5. Giao Antigravity: PO dán prompt AG-BE04 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
6. (Q-BE-04) Thêm trạng thái `INSUFFICIENT_EVIDENCE` tách khỏi trạng thái hiện có khi không đủ đoạn căn cứ (D4).
7. (Q-BE-04) Cập nhật ánh xạ trạng thái và test `test-assistant*.cjs`.
8. (Q-BE-04) Chạy `npm run test:assistant`, `npm run test:assistant-mock` và hồi quy.
9. Kiểm tra trước khi bàn giao: Test mới khẳng định câu thiếu căn cứ trả `INSUFFICIENT_EVIDENCE`; test cũ vẫn PASS.
10. Lưu sản phẩm: Commit trên nhánh `dot2a/q-be-04`. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Node.js/TypeScript  
**Lệnh/prompt:** Prompt: AG-BE04; Lệnh: npm run test:assistant | npm run test:assistant-mock

**6. Kết quả đầu ra.** Bảng ánh xạ và test.; Commit trên nhánh `dot2a/q-be-04` — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-BE-05; Q-EVAL-02; Q-EVAL-04.

**7. Kiểm tra và nghiệm thu.** Mỗi câu trong 100 câu ra đúng một nhãn trong 4 nhãn của bài báo hoặc nhãn lỗi hệ thống; test PASS. | PASS khi (cấp TASK): Test mới khẳng định câu thiếu căn cứ trả `INSUFFICIENT_EVIDENCE`; test cũ vẫn PASS.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2a_q-be-04_*.log` + commit trên nhánh `dot2a/q-be-04` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Trạng thái mới làm vỡ `feedback` → kiểm `src/feedback/feedback.logic.ts` (8 trạng thái đã có từ Q-BE-03).
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Trạng thái mới làm vỡ `feedback` → kiểm `src/feedback/feedback.logic.ts` (8 trạng thái đã có từ Q-BE-03). · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.18; matrix nút Q-BE-04._

### 5.19 — Bật mô hình (Ollama) và chạy thử 20 câu: có AI_GENERATED không, citationIds có hợp lệ không

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P0 |
| TASK/WP | Q-LLM-01 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | PO |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude nghiệm thu; tải mô hình mới (dung lượng lớn) cần PO đồng ý |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+49 · xong D+53 (nhanh D+30; phát sinh D+90) · bắt đầu muộn nhất D+43 (bắt đầu kế hoạch D+49 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 2/4/7 ngày LV (min/dự kiến/max của Q-LLM-01; KT 3, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 31/12/2026 |
| TC | TC09, TC10, TC17 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-BE-04, Q-BE-05, Q-RAG-01, M3, N-10 |

**1. Mục tiêu.** Bật mô hình (Ollama) và chạy thử 20 câu: có AI_GENERATED không, citationIds có hợp lệ không. Đáp ứng TC09 (Hỏi đáp RAG), TC10 (Dẫn nguồn), TC17 (Có căn cứ phù hợp nguồn); đóng góp mốc M4 (M4: AI_GENERATED + citation hợp lệ trên dev; E-M1, E-M2) qua Q-LLM-01.

**2. Hiện trạng thực tế.**

- Đã có: Lần chạy 27/10: 0 AI_GENERATED; lần 15:25 HTTP 0 cho 100/100 (E10).
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): Lần chạy 27/10 đầu tiên (llama3.2:3b) không nhận được phản hồi nào (0/100 HTTP 200); lần cuối không có câu AI_GENERATED.
- Tệp/module liên quan: tools/gds-ollama-doctor.cjs [✔ đã kiểm]; tools/ai/doctor.cjs [✔ đã kiểm]; data/eval_dev/dev_20.csv (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-BE-04, Q-BE-05, Q-RAG-01, M3, N-10; Phê duyệt: Claude nghiệm thu; tải mô hình mới (dung lượng lớn) cần PO đồng ý; Công cụ/phần mềm: Ollama (đã cài 0.40.22, có `llama3.2:3b`); Node.js

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-BE-04, Q-BE-05, Q-RAG-01, M3, N-10 — CÒN CHỜ: Q-BE-04, Q-BE-05, Q-RAG-01, M3, N-10. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) ollama list, ollama pull một mô hình phù hợp máy
3. (CSV gốc) chạy tools/ai/doctor.cjs
4. (CSV gốc) chạy 20 câu
5. (CSV gốc) ghi trạng thái, thời gian, citationIds
6. Giao Antigravity: PO dán prompt AG-LLM01 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
7. (Q-LLM-01) Chạy `node tools/gds-ollama-doctor.cjs` kiểm môi trường.
8. (Q-LLM-01) Chạy 20 câu dev qua `/api/assistant/ask` (cục bộ); ghi mô hình, phiên bản, tham số, máy, độ trễ.
9. (Q-LLM-01) Chọn mô hình theo D5 (GPU tích hợp, không CUDA).
10. Kiểm tra trước khi bàn giao: ≥ 1 AI_GENERATED; citation hợp lệ 100% (6 điều kiện) trên dev.
11. Lưu sản phẩm: Bảng chạy dev + lựa chọn mô hình. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Ollama (đã cài 0.40.22, có `llama3.2:3b`); Node.js  
**Lệnh/prompt:** Prompt: AG-LLM01; Lệnh: node tools/gds-ollama-doctor.cjs

**6. Kết quả đầu ra.** Bảng 20 câu.; Bảng chạy dev + lựa chọn mô hình — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: M4; Q-REL-01.

**7. Kiểm tra và nghiệm thu.** Có ít nhất một câu AI_GENERATED; citationIds hợp lệ 100% trên các câu đó; ghi tên mô hình. | PASS khi (cấp TASK): ≥ 1 AI_GENERATED; citation hợp lệ 100% (6 điều kiện) trên dev.  
Minh chứng cần lưu: `.agent-workspace/logs/dot4_q-llm-01_*.log` + commit trên nhánh `dot4/q-llm-01` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Quá chậm → thử mô hình nhỏ hơn; ghi hạn chế; không dùng dịch vụ trả phí.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-14, RK-10. Xử lý: Quá chậm → thử mô hình nhỏ hơn; ghi hạn chế; không dùng dịch vụ trả phí. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.19; matrix nút Q-LLM-01._

### 5.20 — Viết script tính Hit@5, Accuracy, Groundedness, Citation Accuracy, Abstention, khoảng Wilson 95% và Cohen kappa từ kết quả chạy và phiếu chấm

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **PARTIAL** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | Q-EVAL-02 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+46 · xong D+50 (nhanh D+25; phát sinh D+85) · bắt đầu muộn nhất D+43 (bắt đầu kế hoạch D+46 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 3/4/7 ngày LV (min/dự kiến/max của Q-EVAL-02; KT 3, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 02/01/2027 |
| TC | TC15–TC19 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-BE-04 |

**1. Mục tiêu.** Viết script tính Hit@5, Accuracy, Groundedness, Citation Accuracy, Abstention, khoảng Wilson 95% và Cohen kappa từ kết quả chạy và phiếu chấm. Đáp ứng TC15 (Hit@5), TC16 (Câu trả lời đúng nội dung), TC17 (Có căn cứ phù hợp nguồn), TC18 (Dẫn nguồn chính xác), TC19 (Xử lý câu thiếu căn cứ / ngoài phạm vi); đóng góp mốc M5 (M5: tag freeze-v1 + manifest) qua Q-EVAL-02.

**2. Hiện trạng thực tế.**

- Đã có: Q-EVAL-01 `eda6981`: `tools/eval/metrics.py` (Accuracy, Groundedness, Citation Accuracy, Abstention, Wilson, kappa); 8 test PASS gồm `wilson(85,100)` và kappa tính tay (log `q-fix-01b_unittest-eval.log`).
- Chưa có: Kiểm tay đủ các chỉ số trên mẫu 10 câu; sửa C19 (Citation Accuracy mức câu, bỏ Wilson trên micro); bổ sung chỉ số theo Master Plan G.4 (Recall/Precision@3,5, redundant refusal, conclusion beyond evidence, TC20)
- Ghi nhận CSV gốc (15/12): Repo chưa có công cụ tính chỉ số.
- Tệp/module liên quan: data/eval100/run_eval.cjs [✔ đã kiểm]; tools/eval/metrics.py [✔ đã kiểm]; tools/eval/test_metrics.py [✔ đã kiểm]; tools/eval/validate_gold.py (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-BE-04; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; Python; Node.js

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-BE-04 — CÒN CHỜ: Q-BE-04. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Viết bằng Python hoặc Node
3. (CSV gốc) đọc kết quả và phiếu chấm
4. (CSV gốc) tính Hit@5, Accuracy, Groundedness, Citation Accuracy, Abstention, Wilson, kappa
5. (CSV gốc) thử với dữ liệu mẫu tính tay
6. Giao Antigravity: PO dán prompt AG-EVAL02 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
7. (Q-EVAL-02) `run_eval.cjs` ghi thêm config, retrievalMode, rag_strict, trạng thái mới.
8. (Q-EVAL-02) `validate_gold.py` kiểm gold; script kiểm trùng dev/test.
9. (Q-EVAL-02) Sửa C19: citation dùng chỉ số mức câu trả lời (không micro + Wilson); bootstrap cho MRR và điểm trung bình (G.4).
10. (Q-EVAL-02) Test tay 10 câu cho MỌI chỉ số (tiêu chí gốc 5.20).
11. Kiểm tra trước khi bàn giao: `python -m unittest discover -s tools/eval` PASS với test 10 câu tính tay; rerun cho cùng kết quả.
12. Lưu sản phẩm: Commit trên `dot2a/q-eval-02`. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Antigravity; Python; Node.js  
**Lệnh/prompt:** Prompt: AG-EVAL02; Lệnh: python -m unittest discover -s tools/eval

**6. Kết quả đầu ra.** Script và bảng mẫu.; Commit trên `dot2a/q-eval-02` — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: Q-REL-01; WP-SCORE.

**7. Kiểm tra và nghiệm thu.** Dữ liệu mẫu 10 câu: số của script bằng tính tay; Wilson 85/100 = 76,7–90,7%. | PASS khi (cấp TASK): `python -m unittest discover -s tools/eval` PASS với test 10 câu tính tay; rerun cho cùng kết quả.  
Minh chứng cần lưu: `.agent-workspace/logs/dot3_q-eval-02_*.log` + commit trên nhánh `dot3/q-eval-02` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Số tính tay ≠ script → sửa script, không sửa số tay.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-13. Xử lý: Số tính tay ≠ script → sửa script, không sửa số tay. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.20; matrix nút Q-EVAL-02._

### 5.21 — Sửa README: hai liên kết tới tệp không có trong docs/ (BAO_CAO_CHUAN_HOA_DU_AN.md, CAP_NHAT_GIAI_DOAN_1_TIEP_NHAN_TAI_LIEU.md); thêm tệp hoặc bỏ liên kết

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **DONE** (CSV gốc: Chưa làm) · ưu tiên — |
| TASK/WP | Q-DOC-02 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | PO — Đã nghiệm thu |
| Tiếp nhận | PO |
| Lịch (cơ sở) | bắt đầu Đã xong · xong Đã xong · bắt đầu muộn nhất Đã xong |
| Thời lượng | 0 (đã xong) |
| Hạn CSV gốc | 03/01/2027 |
| TC | TC27 |
| Có thể bắt đầu ngay | ĐÃ XONG |

**1. Mục tiêu.** Sửa README: hai liên kết tới tệp không có trong docs/ (BAO_CAO_CHUAN_HOA_DU_AN.md, CAP_NHAT_GIAI_DOAN_1_TIEP_NHAN_TAI_LIEU.md); thêm tệp hoặc bỏ liên kết. Đáp ứng TC27 (Bảo trì); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-DOC-02.

**2. Hiện trạng thực tế.**

- Đã có: Q-DOC-02 `7d3e38a`: hai liên kết hỏng đã xử lý; kiểm liên kết README trong REVIEW_DOT1.
- Chưa có: —
- Ghi nhận CSV gốc (15/12): docs/ không có hai tệp này.
- Tệp/module liên quan: —
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: —; Phê duyệt: Đã nghiệm thu; Công cụ/phần mềm: Git (đọc lịch sử)

**4. Hướng dẫn từng bước.**

1. Đã hoàn thành và có bằng chứng: Q-DOC-02 `7d3e38a`: hai liên kết hỏng đã xử lý; kiểm liên kết README trong REVIEW_DOT1.. Không làm lại.
2. Chỉ kiểm lại khi có thay đổi ảnh hưởng tới phần này; khi đó chạy hồi quy: Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

**5. Công cụ.** Git (đọc lịch sử)  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** README không còn liên kết hỏng.; Đã có — người tiếp nhận: PO; việc tiếp theo dùng sản phẩm: Giám sát hồi quy.

**7. Kiểm tra và nghiệm thu.** Mở từng liên kết trong README: không còn 404. | PASS khi (cấp TASK): Đọc biên bản review / commit tương ứng.  
Minh chứng cần lưu: Q-DOC-02 `7d3e38a`: hai liên kết hỏng đã xử lý; kiểm liên kết README trong REVIEW_DOT1.. Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Nếu phát hiện hồi quy: mở TASK sửa mới, không sửa lịch sử.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Nếu phát hiện hồi quy: mở TASK sửa mới, không sửa lịch sử. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.21; matrix nút Q-DOC-02._

### 5.22 — Chạy các test:*-http với SQL Server thật (auth, knowledge, search, assistant, feedback, source) và lưu kết quả

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **BLOCKED** (CSV gốc: Chưa làm) · ưu tiên P0 |
| TASK/WP | Q-TEST-02 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | PO |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude; PO duyệt DB đích — Ca ghi dữ liệu chạy trên DB thử phục hồi (hồ sơ lượt chạy); PO duyệt DB đích |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+38 · xong D+43 (nhanh D+29; phát sinh D+74) · bắt đầu muộn nhất D+41 |
| Thời lượng | 3/5/8 ngày LV (min/dự kiến/max của Q-TEST-02; KT 4, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 02/01/2027 |
| TC | TC13, TC14, TC25 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01 |

**1. Mục tiêu.** Chạy các test:*-http với SQL Server thật (auth, knowledge, search, assistant, feedback, source) và lưu kết quả. Đáp ứng TC13 (Tích hợp hệ thống), TC14 (Kiểm thử chức năng), TC25 (Kiểm soát truy cập); đóng góp mốc M5 (M5: tag freeze-v1 + manifest) qua Q-TEST-02.

**2. Hiện trạng thực tế.**

- Đã có: DB thật thiếu 6 bảng (assistant_feedback, knowledge_item_link, knowledge_source_candidate, official_feed_entry, official_feed_snapshot, site_feedback) và không có nội dung published (E04, E05) → test HTTP feedback/source/search sẽ không đại diện.
- Chưa có: Áp script 07/10/11 (cần phê duyệt + sao lưu).
- Ghi nhận CSV gốc (15/12): test:offline đã PASS 34/34; phần cần SQL chưa chạy.
- Tệp/module liên quan: tools/test-auth-http.cjs [✔ đã kiểm]; tools/test-knowledge-http.cjs [✔ đã kiểm]; tools/test-search-http.cjs [✔ đã kiểm]; tools/test-assistant-http.cjs [✔ đã kiểm]; tools/test-feedback-http.cjs [✔ đã kiểm]; tools/test-source-readiness-http.cjs [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01; Phê duyệt: Ca ghi dữ liệu chạy trên DB thử phục hồi (hồ sơ lượt chạy); PO duyệt DB đích; Công cụ/phần mềm: Antigravity; Node.js; SQL Server; Tài khoản: tài khoản nghiệp vụ thật (PO-04); Quyền DB: DB thử qua hồ sơ lượt chạy Claude phát hành (gói SQL-TEST); DB thật cần phê duyệt PO

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01 — CÒN CHỜ: Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Bật SQL Server, chạy script SQL
3. (CSV gốc) chạy lần lượt các test:*-http (auth, knowledge, search, assistant, feedback, source)
4. (CSV gốc) lưu log
5. Giao Antigravity: PO dán prompt AG-TEST02 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
6. (Q-TEST-02) Chạy 6 bộ: `npm run test:auth-http`, `test:knowledge-http`, `test:search-http`, `test:assistant-http`, `test:feedback-http`, `test:source-http`.
7. (Q-TEST-02) Lập bảng vai trò × chức năng (Master Plan H.2).
8. Kiểm tra trước khi bàn giao: 100% ca bắt buộc PASS hoặc có ghi chú.
9. Lưu sản phẩm: Log 6 bộ + bảng H.2. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Node.js; SQL Server  
**Lệnh/prompt:** Prompt: AG-TEST02; Lệnh: npm run test:auth-http

**6. Kết quả đầu ra.** Log kết quả test HTTP.; Log 6 bộ + bảng H.2 — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-REL-01.

**7. Kiểm tra và nghiệm thu.** Tất cả PASS hoặc có ghi chú lỗi và cách xử lý. | PASS khi (cấp TASK): 100% ca bắt buộc PASS hoặc có ghi chú.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2b→5_q-test-02_*.log` + commit trên nhánh `dot2b→5/q-test-02` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Ca ghi chạy nhầm DB thật → DỪNG, báo PO.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Ca ghi chạy nhầm DB thật → DỪNG, báo PO. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.22; matrix nút Q-TEST-02._

### 5.23 — Chọn cách trình diễn bản chạy thử (máy cục bộ, Render, hay GitHub Pages) và ghi vào tài liệu cài đặt

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | Q-DOC-06 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | PO |
| Hỗ trợ | Thành viên nhóm — vai trò do PO phân công |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+60 · xong D+62 (nhanh D+36; phát sinh D+106) · bắt đầu muộn nhất D+54 (bắt đầu kế hoạch D+60 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 1/2/3 ngày LV (min/dự kiến/max của Q-DOC-06; KT 1, review 1, chờ PO/nhóm 0); giờ công dòng này: 1 |
| Hạn CSV gốc | 30/12/2026 |
| TC | TC07, TC32 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-RAG-01 |

**1. Mục tiêu.** Chọn cách trình diễn bản chạy thử (máy cục bộ, Render, hay GitHub Pages) và ghi vào tài liệu cài đặt. Đáp ứng TC07 (Hoạt động của nguyên mẫu), TC32 (Nguyên mẫu); đóng góp mốc M6 (M6: kết quả chính thức, kappa, độ trễ, máy sạch) qua Q-DOC-06.

**2. Hiện trạng thực tế.**

- Đã có: render.yaml cần SQL Server bên ngoài (SQL auth); Pages chỉ tĩnh; rate limit theo IP socket sẽ dùng chung một IP proxy trên Render (E14, E27).
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): Repo có pages.yml, render.yaml, Dockerfile; Pages chỉ phục vụ phần tĩnh, không có backend.
- Tệp/module liên quan: README.md [✔ đã kiểm]; docs/VAN_HANH.md (dự kiến) [◇ sản phẩm dự kiến]; docs/HUONG_DAN_CAI_DAT_VA_CHAY.md › CAI_DAT_RAG_GOC_DAN_SINH [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-RAG-01; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; Markdown

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-RAG-01 — CÒN CHỜ: Q-RAG-01. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. PO đọc 3 phương án D6 (máy cục bộ, Render, GitHub Pages) trong PO_ACTION_GUIDE và chọn; báo Claude.
3. (CSV gốc) So 3 cách: máy cục bộ, Render, GitHub Pages
4. (CSV gốc) chọn một
5. (CSV gốc) ghi bước chạy và giới hạn (Pages không có backend)
6. Giao Antigravity: PO dán prompt AG-DOC06 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
7. (Q-DOC-06) Viết hướng dẫn cài đặt, cấu hình, vận hành, demo (không chứa bí mật).
8. Kiểm tra trước khi bàn giao: Người khác làm theo được (Q-TEST-05).
9. Lưu sản phẩm: Quyết định D6. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Antigravity; Markdown  
**Lệnh/prompt:** Prompt: AG-DOC06

**6. Kết quả đầu ra.** Mục 'cách chạy bản trình diễn'.; Quyết định D6 — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: Q-TEST-05.

**7. Kiểm tra và nghiệm thu.** Làm theo mục đó chạy được bản demo từ đầu. | PASS khi (cấp TASK): Người khác làm theo được (Q-TEST-05).  
Minh chứng cần lưu: Quyết định D6. Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 5.23; matrix nút Q-DOC-06._

## Giai đoạn 6 — Thực nghiệm và đánh giá

### 6.1 — Chạy 100 câu với 5 cấu hình C0–C4 (run_eval), lưu kết quả thô

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **BLOCKED** (CSV gốc: Chưa làm) · ưu tiên P0 |
| TASK/WP | Q-EVAL-03 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | Thành viên nhóm |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude nghiệm thu; chỉ chạy trên tag đóng băng |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+56 · xong D+59 (nhanh D+34; phát sinh D+101) · bắt đầu muộn nhất D+49 (bắt đầu kế hoạch D+56 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 2/3/6 ngày LV (min/dự kiến/max của Q-EVAL-03; KT 3, review 0, chờ PO/nhóm 0) |
| Hạn CSV gốc | 04/01/2027 |
| TC | TC15–TC19 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-REL-01, E-M1, E-M2, Q-EVAL-02, M5 |

**1. Mục tiêu.** Chạy 100 câu với 5 cấu hình C0–C4 (run_eval), lưu kết quả thô. Đáp ứng TC15 (Hit@5), TC16 (Câu trả lời đúng nội dung), TC17 (Có căn cứ phù hợp nguồn), TC18 (Dẫn nguồn chính xác), TC19 (Xử lý câu thiếu căn cứ / ngoài phạm vi); đóng góp mốc M6 (M6: kết quả chính thức, kappa, độ trễ, máy sạch) qua Q-EVAL-03.

**2. Hiện trạng thực tế.**

- Đã có: run_eval.cjs có; nhưng chưa có gold (4.12), chưa có câu AI_GENERATED (5.19), chưa đóng băng (5.17).
- Chưa có: Điều kiện tiên quyết.
- Ghi nhận CSV gốc (15/12): Có run_eval.cjs; đã chạy 3 lần ngày 27/10, chưa chấm điểm.
- Tệp/module liên quan: data/eval100/ [✔ đã kiểm]; data/eval_corpus/ (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-REL-01, E-M1, E-M2, Q-EVAL-02, M5; Phê duyệt: Claude nghiệm thu; chỉ chạy trên tag đóng băng; Công cụ/phần mềm: Runner ngoại tuyến (Q-EVAL-05); Node.js

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-REL-01, E-M1, E-M2, Q-EVAL-02, M5 — CÒN CHỜ: Q-REL-01, E-M1, E-M2, Q-EVAL-02, M5. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Chạy run_eval.cjs cho từng cấu hình C0–C4 theo data/eval100/README.md
3. (CSV gốc) lưu CSV thô riêng từng lần
4. (CSV gốc) ghi ngày, commit, mô hình
5. Giao Antigravity: PO dán prompt AG-EVAL03 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
6. (Q-EVAL-03) Chạy C0–C4 trên 100 câu, một lần mỗi cấu hình; lưu kết quả thô (6.1).
7. (Q-EVAL-03) Chạy lại chỉ khi lỗi hệ thống, ghi lý do vào EVAL_INTEGRITY_LOG.
8. Kiểm tra trước khi bàn giao: 5 tệp kết quả, mỗi tệp 100 dòng; commit = tag.
9. Lưu sản phẩm: Kết quả thô 5 cấu hình. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Runner ngoại tuyến (Q-EVAL-05); Node.js  
**Lệnh/prompt:** Prompt: AG-EVAL03

**6. Kết quả đầu ra.** 5 tệp kết quả thô.; Kết quả thô 5 cấu hình — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-SCORE.

**7. Kiểm tra và nghiệm thu.** Mỗi cấu hình đủ 100 dòng, HTTP 200 từ 99 dòng trở lên; lỗi chạy lại. | PASS khi (cấp TASK): 5 tệp kết quả, mỗi tệp 100 dòng; commit = tag.  
Minh chứng cần lưu: `.agent-workspace/logs/dot6_q-eval-03_*.log` + commit trên nhánh `dot6/q-eval-03` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Lỗi hệ thống → ghi log, chạy lại cấu hình đó.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Lỗi hệ thống → ghi log, chạy lại cấu hình đó. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 6.1; matrix nút Q-EVAL-03._

### 6.2 — Chấm điểm câu trả lời theo rubric bởi hai người độc lập, tính Cohen kappa

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P0 |
| TASK/WP | WP-SCORE |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Người chấm 1 + Người chấm 2 (độc lập) |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | Nhóm/GVHD — — |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+60 · xong D+65 (nhanh D+38; phát sinh D+113) · bắt đầu muộn nhất D+53 (bắt đầu kế hoạch D+60 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 3/5/10 ngày LV (min/dự kiến/max của WP-SCORE; KT 5, review 0, chờ PO/nhóm 0); giờ công dòng này: 10/người chấm |
| Hạn CSV gốc | 05/01/2027 |
| TC | TC16 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-EVAL-03, E-M2, Q-TEST-06 |

**1. Mục tiêu.** Chấm điểm câu trả lời theo rubric bởi hai người độc lập, tính Cohen kappa. Đáp ứng TC16 (Câu trả lời đúng nội dung); đóng góp mốc M6 (M6: kết quả chính thức, kappa, độ trễ, máy sạch) qua WP-SCORE.

**2. Hiện trạng thực tế.**

- Đã có: grading_template.csv trống.
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): grading_template.csv còn trống.
- Tệp/module liên quan: tools/eval/metrics.py [✔ đã kiểm]; data/eval100/grading_template.csv [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-EVAL-03, E-M2, Q-TEST-06; Phê duyệt: —; Công cụ/phần mềm: Excel; Python (`tools/eval/metrics.py`)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-EVAL-03, E-M2, Q-TEST-06 — CÒN CHỜ: Q-EVAL-03, E-M2, Q-TEST-06. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Mở TEAM_WORK_PLAN.xlsx, sheet **MAU_08_CHAM** (mẫu biểu của việc này); làm việc trên bản sao của mình.
3. Mỗi người chấm nhận một bản sao `grading_template.csv` riêng (đặt tên `grading_<cấu hình>_<mã người chấm>.csv`), KHÔNG xem bản của người kia.
4. Chấm theo rubric E-M2; lưu UTF-8.
5. Claude/Antigravity tính kappa: `python tools/eval/metrics.py grading_C4_G1.csv --second-rater-csv grading_C4_G2.csv --kappa-column accuracy_0_2 --out kappa_C4.json`.
6. Bất đồng chuyển MAU_09_BATDONG; người thứ ba chốt theo N-11.
7. (CSV gốc) Hai người chấm độc lập theo rubric, không xem điểm nhau
8. (CSV gốc) tính Cohen kappa
9. (CSV gốc) bất đồng giao người thứ ba
10. (WP-SCORE) Tính kappa: `python tools/eval/metrics.py <grading_A.csv> --second-rater-csv <grading_B.csv> --kappa-column accuracy_0_2 --out <report.json>`.
11. Kiểm tra trước khi bàn giao: Kappa được báo cáo; bất đồng xử lý theo E-M2.
12. Lưu sản phẩm: Bảng chấm 2 người + kappa_*.json. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Excel; Python (`tools/eval/metrics.py`)  
**Lệnh/prompt:** Lệnh: python tools/eval/metrics.py <grading_A.csv> --second-rater-csv <grading_B.csv> --kappa-column accuracy_0_2 --out <report.json> | python tools/eval/metrics.py grading_C4_G1.csv --second-rater-csv grading_C4_G2.csv --kappa-column accuracy_0_2 --out kappa_C4.json

**6. Kết quả đầu ra.** grading_template.csv hai bản và kappa.; Bảng chấm 2 người + kappa_*.json — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: M6; WP-THESIS.

**7. Kiểm tra và nghiệm thu.** Báo cáo kappa; nếu dưới 0,6 xem lại rubric (ngưỡng đề xuất). | PASS khi (cấp TASK): Kappa được báo cáo; bất đồng xử lý theo E-M2.  
Minh chứng cần lưu: Bảng chấm 2 người + kappa_*.json. Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Kappa < 0,6 → xử lý theo quy trình N-11, không sửa điểm để đẹp số.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Kappa < 0,6 → xử lý theo quy trình N-11, không sửa điểm để đẹp số. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 6.2; matrix nút WP-SCORE._

### 6.3 — Tính Hit@5, Accuracy, Groundedness, Citation Accuracy, Abstention kèm khoảng Wilson 95%

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P0 |
| TASK/WP | Q-EVAL-03, WP-SCORE (chính) |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | Nhóm/GVHD — — |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+60 · xong D+65 (nhanh D+38; phát sinh D+113) · bắt đầu muộn nhất D+53 (bắt đầu kế hoạch D+60 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 3/5/10 ngày LV (min/dự kiến/max của WP-SCORE; KT 5, review 0, chờ PO/nhóm 0) |
| Hạn CSV gốc | 05/01/2027 |
| TC | TC15–TC19 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-EVAL-03, E-M2, Q-TEST-06 |

**1. Mục tiêu.** Tính Hit@5, Accuracy, Groundedness, Citation Accuracy, Abstention kèm khoảng Wilson 95%. Đáp ứng TC15 (Hit@5), TC16 (Câu trả lời đúng nội dung), TC17 (Có căn cứ phù hợp nguồn), TC18 (Dẫn nguồn chính xác), TC19 (Xử lý câu thiếu căn cứ / ngoài phạm vi); đóng góp mốc M6 (M6: kết quả chính thức, kappa, độ trễ, máy sạch) qua WP-SCORE.

**2. Hiện trạng thực tế.**

- Đã có: Chưa có script tổng hợp (xem 5.20).
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): Chưa có script tính chỉ số (xem 5.20).
- Tệp/module liên quan: tools/eval/metrics.py [✔ đã kiểm]; data/eval100/grading_template.csv [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-EVAL-03, E-M2, Q-TEST-06; Phê duyệt: —; Công cụ/phần mềm: Excel; Python (`tools/eval/metrics.py`)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-EVAL-03, E-M2, Q-TEST-06 — CÒN CHỜ: Q-EVAL-03, E-M2, Q-TEST-06. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Chạy script 5.20 trên kết quả đã chấm
3. Giao Antigravity: PO dán prompt AG-EVAL03 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
4. (WP-SCORE) Tính kappa: `python tools/eval/metrics.py <grading_A.csv> --second-rater-csv <grading_B.csv> --kappa-column accuracy_0_2 --out <report.json>`.
5. Kiểm tra trước khi bàn giao: Kappa được báo cáo; bất đồng xử lý theo E-M2.
6. Lưu sản phẩm: Bảng chấm 2 người + báo cáo kappa + chỉ số. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Excel; Python (`tools/eval/metrics.py`)  
**Lệnh/prompt:** Prompt: AG-EVAL03; Lệnh: python tools/eval/metrics.py <grading_A.csv> --second-rater-csv <grading_B.csv> --kappa-column accuracy_0_2 --out <report.json>

**6. Kết quả đầu ra.** Bảng chỉ số theo cấu hình, kèm khoảng Wilson 95%.; Bảng chấm 2 người + báo cáo kappa + chỉ số — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: M6; WP-THESIS.

**7. Kiểm tra và nghiệm thu.** Chạy lại script cho cùng số liệu; tổng hợp khớp bảng tính tay 5 câu. | PASS khi (cấp TASK): Kappa được báo cáo; bất đồng xử lý theo E-M2.  
Minh chứng cần lưu: `.agent-workspace/logs/dot—_wp-score_*.log` + commit trên nhánh `dot—/wp-score` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Kappa < 0,6 → xử lý theo quy trình N-11, không sửa điểm để đẹp số.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Kappa < 0,6 → xử lý theo quy trình N-11, không sửa điểm để đẹp số. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 6.3; matrix nút WP-SCORE._

### 6.4 — Đo thời gian trung vị: tìm kiếm (≤3 giây) và hỏi đáp RAG (≤20 giây)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | Q-TEST-06 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude nghiệm thu |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+59 · xong D+60 (nhanh D+35; phát sinh D+103) · bắt đầu muộn nhất D+52 (bắt đầu kế hoạch D+59 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 1/1/2 ngày LV (min/dự kiến/max của Q-TEST-06; KT 1, review 0, chờ PO/nhóm 0) |
| Hạn CSV gốc | 05/01/2027 |
| TC | TC21, TC22 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-EVAL-03, Q-REL-01 |

**1. Mục tiêu.** Đo thời gian trung vị: tìm kiếm (≤3 giây) và hỏi đáp RAG (≤20 giây). Đáp ứng TC21 (Hiệu năng tìm kiếm), TC22 (Hiệu năng hỏi đáp RAG); đóng góp mốc M6 (M6: kết quả chính thức, kappa, độ trễ, máy sạch) qua Q-TEST-06.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): run_eval.cjs ghi latency_ms cho từng câu.
- Tệp/module liên quan: tools/gds-live-smoke.cjs [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-EVAL-03, Q-REL-01; Phê duyệt: Claude nghiệm thu; Công cụ/phần mềm: Node.js; PowerShell (thông tin máy)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-EVAL-03, Q-REL-01 — CÒN CHỜ: Q-EVAL-03, Q-REL-01. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Lấy latency_ms của từng cấu hình; tính trung vị
3. Giao Antigravity: PO dán prompt AG-TEST06 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
4. (Q-TEST-06) Đo trung vị + p95 tìm kiếm và hỏi đáp, 3 lần, ghi cấu hình máy, trên bản đóng băng.
5. Kiểm tra trước khi bàn giao: Trung vị tìm kiếm ≤ 3 s, hỏi đáp ≤ 20 s (ngưỡng TC); số đo có nguồn.
6. Lưu sản phẩm: Bảng độ trễ. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Node.js; PowerShell (thông tin máy)  
**Lệnh/prompt:** Prompt: AG-TEST06

**6. Kết quả đầu ra.** Bảng thời gian.; Bảng độ trễ — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-SCORE; Q-REL-02.

**7. Kiểm tra và nghiệm thu.** Trung vị tìm kiếm ≤ 3 giây (TC21); hỏi đáp RAG ≤ 20 giây (TC22). | PASS khi (cấp TASK): Trung vị tìm kiếm ≤ 3 s, hỏi đáp ≤ 20 s (ngưỡng TC); số đo có nguồn.  
Minh chứng cần lưu: `.agent-workspace/logs/dot6_q-test-06_*.log` + commit trên nhánh `dot6/q-test-06` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Vượt ngưỡng → ghi hạn chế, không chỉnh mã sau đóng băng.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-14. Xử lý: Vượt ngưỡng → ghi hạn chế, không chỉnh mã sau đóng băng. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 6.4; matrix nút Q-TEST-06._

### 6.5 — Kiểm thử chức năng 100% ca bắt buộc theo ma trận kiểm thử

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | Q-TEST-02 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | PO |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude; PO duyệt DB đích — Ca ghi dữ liệu chạy trên DB thử phục hồi (hồ sơ lượt chạy); PO duyệt DB đích |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+38 · xong D+43 (nhanh D+29; phát sinh D+74) · bắt đầu muộn nhất D+41 |
| Thời lượng | 3/5/8 ngày LV (min/dự kiến/max của Q-TEST-02; KT 4, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 05/01/2027 |
| TC | TC14 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01 |

**1. Mục tiêu.** Kiểm thử chức năng 100% ca bắt buộc theo ma trận kiểm thử. Đáp ứng TC14 (Kiểm thử chức năng); đóng góp mốc M5 (M5: tag freeze-v1 + manifest) qua Q-TEST-02.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): test:offline 34/34 PASS; còn test HTTP.
- Tệp/module liên quan: tools/test-auth-http.cjs [✔ đã kiểm]; tools/test-knowledge-http.cjs [✔ đã kiểm]; tools/test-search-http.cjs [✔ đã kiểm]; tools/test-assistant-http.cjs [✔ đã kiểm]; tools/test-feedback-http.cjs [✔ đã kiểm]; tools/test-source-readiness-http.cjs [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01; Phê duyệt: Ca ghi dữ liệu chạy trên DB thử phục hồi (hồ sơ lượt chạy); PO duyệt DB đích; Công cụ/phần mềm: Antigravity; Node.js; SQL Server; Tài khoản: tài khoản nghiệp vụ thật (PO-04); Quyền DB: DB thử qua hồ sơ lượt chạy Claude phát hành (gói SQL-TEST); DB thật cần phê duyệt PO

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01 — CÒN CHỜ: Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Chạy ma trận ca bắt buộc (test:offline và test:*-http); ghi ca nào chưa chạy được và lý do
3. Giao Antigravity: PO dán prompt AG-TEST02 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
4. (Q-TEST-02) Chạy 6 bộ: `npm run test:auth-http`, `test:knowledge-http`, `test:search-http`, `test:assistant-http`, `test:feedback-http`, `test:source-http`.
5. (Q-TEST-02) Lập bảng vai trò × chức năng (Master Plan H.2).
6. Kiểm tra trước khi bàn giao: 100% ca bắt buộc PASS hoặc có ghi chú.
7. Lưu sản phẩm: Log 6 bộ + bảng H.2. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Node.js; SQL Server  
**Lệnh/prompt:** Prompt: AG-TEST02; Lệnh: npm run test:auth-http

**6. Kết quả đầu ra.** Bảng ca kiểm thử đạt.; Log 6 bộ + bảng H.2 — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-REL-01.

**7. Kiểm tra và nghiệm thu.** 100% ca bắt buộc PASS (TC14). | PASS khi (cấp TASK): 100% ca bắt buộc PASS hoặc có ghi chú.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2b→5_q-test-02_*.log` + commit trên nhánh `dot2b→5/q-test-02` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Ca ghi chạy nhầm DB thật → DỪNG, báo PO.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Ca ghi chạy nhầm DB thật → DỪNG, báo PO. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 6.5; matrix nút Q-TEST-02._

### 6.6 — Phân tích lỗi: phân loại các câu sai theo nguyên nhân (truy xuất, sinh, dữ liệu, rubric)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-SCORE |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Người chấm / phân tích |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | Nhóm/GVHD — — |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+60 · xong D+65 (nhanh D+38; phát sinh D+113) · bắt đầu muộn nhất D+53 (bắt đầu kế hoạch D+60 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 3/5/10 ngày LV (min/dự kiến/max của WP-SCORE; KT 5, review 0, chờ PO/nhóm 0); giờ công dòng này: 6 |
| Hạn CSV gốc | 06/01/2027 |
| TC | TC34 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-EVAL-03, E-M2, Q-TEST-06 |

**1. Mục tiêu.** Phân tích lỗi: phân loại các câu sai theo nguyên nhân (truy xuất, sinh, dữ liệu, rubric). Đáp ứng TC34 (Báo cáo kiểm thử); đóng góp mốc M6 (M6: kết quả chính thức, kappa, độ trễ, máy sạch) qua WP-SCORE.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: tools/eval/metrics.py [✔ đã kiểm]; data/eval100/grading_template.csv [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-EVAL-03, E-M2, Q-TEST-06; Phê duyệt: —; Công cụ/phần mềm: Excel

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-EVAL-03, E-M2, Q-TEST-06 — CÒN CHỜ: Q-EVAL-03, E-M2, Q-TEST-06. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Mở TEAM_WORK_PLAN.xlsx, sheet **MAU_14_PHANTICHLOI** (mẫu biểu của việc này); làm việc trên bản sao của mình.
3. Lọc câu accuracy_0_2 < 2 ở bảng chấm đã chốt; mỗi câu một dòng MAU_14; tổng theo nguyên nhân phải bằng số câu sai.
4. (CSV gốc) Lọc câu sai
5. (CSV gốc) gán nguyên nhân: thiếu tài liệu, truy hồi sai, sinh sai, rubric
6. (CSV gốc) đếm theo nguyên nhân
7. (WP-SCORE) Tính kappa: `python tools/eval/metrics.py <grading_A.csv> --second-rater-csv <grading_B.csv> --kappa-column accuracy_0_2 --out <report.json>`.
8. Kiểm tra trước khi bàn giao: Kappa được báo cáo; bất đồng xử lý theo E-M2.
9. Lưu sản phẩm: MAU_14_PHANTICHLOI. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Excel  
**Lệnh/prompt:** Lệnh: python tools/eval/metrics.py <grading_A.csv> --second-rater-csv <grading_B.csv> --kappa-column accuracy_0_2 --out <report.json>

**6. Kết quả đầu ra.** Bảng nguyên nhân lỗi.; MAU_14_PHANTICHLOI — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: M6; WP-THESIS.

**7. Kiểm tra và nghiệm thu.** Tổng số câu sai bằng tổng các nguyên nhân. | PASS khi (cấp TASK): Kappa được báo cáo; bất đồng xử lý theo E-M2.  
Minh chứng cần lưu: MAU_14_PHANTICHLOI. Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Kappa < 0,6 → xử lý theo quy trình N-11, không sửa điểm để đẹp số.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Kappa < 0,6 → xử lý theo quy trình N-11, không sửa điểm để đẹp số. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 6.6; matrix nút WP-SCORE._

### 6.7 — Viết báo cáo kiểm thử: kịch bản, kết quả thực tế, lỗi phát hiện, hạn chế

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-SCORE |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Thành viên nhóm — Người chấm / phân tích |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | Nhóm/GVHD — — |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+60 · xong D+65 (nhanh D+38; phát sinh D+113) · bắt đầu muộn nhất D+53 (bắt đầu kế hoạch D+60 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 3/5/10 ngày LV (min/dự kiến/max của WP-SCORE; KT 5, review 0, chờ PO/nhóm 0); giờ công dòng này: 8 |
| Hạn CSV gốc | 06/01/2027 |
| TC | TC34 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-EVAL-03, E-M2, Q-TEST-06 |

**1. Mục tiêu.** Viết báo cáo kiểm thử: kịch bản, kết quả thực tế, lỗi phát hiện, hạn chế. Đáp ứng TC34 (Báo cáo kiểm thử); đóng góp mốc M6 (M6: kết quả chính thức, kappa, độ trễ, máy sạch) qua WP-SCORE.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: tools/eval/metrics.py [✔ đã kiểm]; data/eval100/grading_template.csv [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-EVAL-03, E-M2, Q-TEST-06; Phê duyệt: —; Công cụ/phần mềm: Word; Claude Code (rà số liệu)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-EVAL-03, E-M2, Q-TEST-06 — CÒN CHỜ: Q-EVAL-03, E-M2, Q-TEST-06. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Claude rà mọi số trong báo cáo khớp tệp kết quả (prompt CL-DOC01 mở rộng).
3. (CSV gốc) Viết: kịch bản, kết quả thực tế, lỗi phát hiện, hạn chế; không làm tròn số cho đẹp
4. (WP-SCORE) Tính kappa: `python tools/eval/metrics.py <grading_A.csv> --second-rater-csv <grading_B.csv> --kappa-column accuracy_0_2 --out <report.json>`.
5. Kiểm tra trước khi bàn giao: Kappa được báo cáo; bất đồng xử lý theo E-M2.
6. Lưu sản phẩm: Báo cáo kiểm thử (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Word; Claude Code (rà số liệu)  
**Lệnh/prompt:** Lệnh: python tools/eval/metrics.py <grading_A.csv> --second-rater-csv <grading_B.csv> --kappa-column accuracy_0_2 --out <report.json>

**6. Kết quả đầu ra.** Báo cáo kiểm thử.; Báo cáo kiểm thử (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)) — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: M6; WP-THESIS.

**7. Kiểm tra và nghiệm thu.** Mọi số có nguồn là tệp kết quả. | PASS khi (cấp TASK): Kappa được báo cáo; bất đồng xử lý theo E-M2.  
Minh chứng cần lưu: Báo cáo kiểm thử (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Kappa < 0,6 → xử lý theo quy trình N-11, không sửa điểm để đẹp số.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Kappa < 0,6 → xử lý theo quy trình N-11, không sửa điểm để đẹp số. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 6.7; matrix nút WP-SCORE._

### 6.8 — Đối chiếu TC01–TC36: đạt hay chưa, kèm minh chứng

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | Q-DOC-01 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Thành viên nhóm — Cập nhật checklist TC |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | PO — PO nghiệm thu |
| Tiếp nhận | PO |
| Lịch (cơ sở) | bắt đầu D+65 · xong D+67 (nhanh D+39; phát sinh D+116) · bắt đầu muộn nhất D+61 (bắt đầu kế hoạch D+65 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 1/2/3 ngày LV (min/dự kiến/max của Q-DOC-01; KT 1, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 06/01/2027 |
| TC | TC01–TC36 |
| Có thể bắt đầu ngay | CHƯA — chờ WP-SCORE |

**1. Mục tiêu.** Đối chiếu TC01–TC36: đạt hay chưa, kèm minh chứng. Đáp ứng TC01 (Độ bao phủ nhóm tri thức), TC02 (Nguồn gốc tài liệu), TC03 (Đầy đủ siêu dữ liệu), TC04 (Kiểm duyệt tài liệu), TC05 (Kiểm soát hiệu lực), TC06 (Khả năng cập nhật), TC07 (Hoạt động của nguyên mẫu), TC08 (Tra cứu tri thức), TC09 (Hỏi đáp RAG), TC10 (Dẫn nguồn), TC11 (Xử lý thiếu căn cứ), TC12 (Tài khoản và phân quyền), TC13 (Tích hợp hệ thống), TC14 (Kiểm thử chức năng), TC15 (Hit@5), TC16 (Câu trả lời đúng nội dung), TC17 (Có căn cứ phù hợp nguồn), TC18 (Dẫn nguồn chính xác), TC19 (Xử lý câu thiếu căn cứ / ngoài phạm vi), TC20 (Câu có căn cứ kèm dẫn nguồn), TC21 (Hiệu năng tìm kiếm), TC22 (Hiệu năng hỏi đáp RAG), TC23 (Dễ sử dụng), TC24 (Bảo mật), TC25 (Kiểm soát truy cập), TC26 (Ổn định), TC27 (Bảo trì), TC28 (Minh bạch), TC29 (Tài liệu phân tích yêu cầu), TC30 (Tài liệu thiết kế), TC31 (Kho tri thức), TC32 (Nguyên mẫu), TC33 (Bộ câu hỏi thử nghiệm), TC34 (Báo cáo kiểm thử), TC35 (Báo cáo đồ án), TC36 (Mã nguồn và hướng dẫn); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-DOC-01.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: docs/CHECKLIST_TC01_TC36.md [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: WP-SCORE; Phê duyệt: PO nghiệm thu; Công cụ/phần mềm: Claude Code; Markdown

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: WP-SCORE — CÒN CHỜ: WP-SCORE. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Điền từng dòng TC01–TC36: đạt, chưa đạt, minh chứng; chưa đạt thì ghi rõ và nêu trong hạn chế
3. (Q-DOC-01) Cập nhật checklist sau mỗi TASK nghiệm thu; bản cuối sau M6 (6.8).
4. Kiểm tra trước khi bàn giao: 36 dòng; dòng ĐẠT có minh chứng mở được.
5. Lưu sản phẩm: docs/CHECKLIST_TC01_TC36.md. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho PO.

**5. Công cụ.** Claude Code; Markdown  
**Lệnh/prompt:** Prompt: CL-DOC01

**6. Kết quả đầu ra.** Checklist đã điền.; docs/CHECKLIST_TC01_TC36.md — người tiếp nhận: PO; việc tiếp theo dùng sản phẩm: Q-REL-02.

**7. Kiểm tra và nghiệm thu.** Mỗi dòng đạt có minh chứng mở được. | PASS khi (cấp TASK): 36 dòng; dòng ĐẠT có minh chứng mở được.  
Minh chứng cần lưu: docs/CHECKLIST_TC01_TC36.md. Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Thiếu minh chứng → giữ CHƯA ĐẠT.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Thiếu minh chứng → giữ CHƯA ĐẠT. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 6.8; matrix nút Q-DOC-01._

## Giai đoạn 7 — Viết khóa luận

### 7.1 — Viết Chương 4: kết quả và phân tích

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P0 |
| TASK/WP | WP-THESIS |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Viết Chương 4 |
| Hỗ trợ | Claude Code |
| Kiểm tra | GVHD |
| Phê duyệt | GVHD — — |
| Tiếp nhận | GVHD |
| Lịch (cơ sở) | bắt đầu D+65 · xong D+73 (nhanh D+43; phát sinh D+128) · bắt đầu muộn nhất D+58 (bắt đầu kế hoạch D+65 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 5/8/15 ngày LV (min/dự kiến/max của WP-THESIS; KT 7, review 0, chờ PO/nhóm 1); giờ công dòng này: 16 |
| Hạn CSV gốc | 08/01/2027 |
| TC | TC35 |
| Có thể bắt đầu ngay | CHƯA — chờ WP-SCORE, M6, WP-CHAP13, WP-USER |

**1. Mục tiêu.** Viết Chương 4: kết quả và phân tích. Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-THESIS.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: bao-cao/Phụ lục 8.docx [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: WP-SCORE, M6, WP-CHAP13, WP-USER; Phê duyệt: —; Công cụ/phần mềm: Word

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: WP-SCORE, M6, WP-CHAP13, WP-USER — CÒN CHỜ: WP-SCORE, M6, WP-CHAP13, WP-USER. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Từ bảng 6.3 viết kết quả từng chỉ số
3. (CSV gốc) so các cấu hình C0–C4
4. (CSV gốc) đưa phân tích lỗi 6.6
5. (CSV gốc) nêu hạn chế (n nhỏ, khoảng Wilson)
6. Kiểm tra trước khi bàn giao: Mọi số trong chương có nguồn là tệp kết quả; Wilson ghi kèm.
7. Lưu sản phẩm: Bản thảo khóa luận (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo GVHD kiểm; bàn giao cho GVHD.

**5. Công cụ.** Word  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Bản nháp Chương 4.; Bản thảo khóa luận (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)) — người tiếp nhận: GVHD; việc tiếp theo dùng sản phẩm: WP-FINAL.

**7. Kiểm tra và nghiệm thu.** Mọi số trong chương có nguồn là tệp kết quả; Wilson ghi kèm.  
Minh chứng cần lưu: Bản thảo khóa luận (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Người nghiệm thu: GVHD. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 7.1; matrix nút WP-THESIS._

### 7.2 — Viết kết luận, hạn chế, hướng phát triển

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-THESIS |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Viết báo cáo |
| Hỗ trợ | Claude Code |
| Kiểm tra | GVHD |
| Phê duyệt | GVHD — — |
| Tiếp nhận | GVHD |
| Lịch (cơ sở) | bắt đầu D+65 · xong D+73 (nhanh D+43; phát sinh D+128) · bắt đầu muộn nhất D+58 (bắt đầu kế hoạch D+65 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 5/8/15 ngày LV (min/dự kiến/max của WP-THESIS; KT 7, review 0, chờ PO/nhóm 1); giờ công dòng này: 6 |
| Hạn CSV gốc | 08/01/2027 |
| TC | TC35 |
| Có thể bắt đầu ngay | CHƯA — chờ M6, WP-CHAP13, WP-USER |

**1. Mục tiêu.** Viết kết luận, hạn chế, hướng phát triển. Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-THESIS.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: bao-cao/Phụ lục 8.docx [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: M6, WP-CHAP13, WP-USER; Phê duyệt: —; Công cụ/phần mềm: Word

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: M6, WP-CHAP13, WP-USER — CÒN CHỜ: M6, WP-CHAP13, WP-USER. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Viết kết luận theo từng mục tiêu: đạt, chưa đạt, vì sao; hạn chế; hướng phát triển (7.10)
3. Kiểm tra trước khi bàn giao: Mỗi mục tiêu ở Chương 1 có một câu trả lời ở kết luận.
4. Lưu sản phẩm: Bản thảo khóa luận (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo GVHD kiểm; bàn giao cho GVHD.

**5. Công cụ.** Word  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Bản nháp kết luận.; Bản thảo khóa luận (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)) — người tiếp nhận: GVHD; việc tiếp theo dùng sản phẩm: WP-FINAL.

**7. Kiểm tra và nghiệm thu.** Mỗi mục tiêu ở Chương 1 có một câu trả lời ở kết luận.  
Minh chứng cần lưu: Bản thảo khóa luận (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Người nghiệm thu: GVHD. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 7.2; matrix nút WP-THESIS._

### 7.3 — Sửa Chương 1–3 cho khớp với kết quả thực tế

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-THESIS |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Viết báo cáo |
| Hỗ trợ | Claude Code |
| Kiểm tra | GVHD |
| Phê duyệt | GVHD — — |
| Tiếp nhận | GVHD |
| Lịch (cơ sở) | bắt đầu D+65 · xong D+73 (nhanh D+43; phát sinh D+128) · bắt đầu muộn nhất D+58 (bắt đầu kế hoạch D+65 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 5/8/15 ngày LV (min/dự kiến/max của WP-THESIS; KT 7, review 0, chờ PO/nhóm 1); giờ công dòng này: 8 |
| Hạn CSV gốc | 08/01/2027 |
| TC | TC35 |
| Có thể bắt đầu ngay | CHƯA — chờ M6, WP-CHAP13, WP-USER |

**1. Mục tiêu.** Sửa Chương 1–3 cho khớp với kết quả thực tế. Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-THESIS.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: bao-cao/Phụ lục 8.docx [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: M6, WP-CHAP13, WP-USER; Phê duyệt: —; Công cụ/phần mềm: Word

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: M6, WP-CHAP13, WP-USER — CÒN CHỜ: M6, WP-CHAP13, WP-USER. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Đối chiếu Chương 1–3 với số liệu thật: số bảng, số văn bản, số câu, trạng thái; sửa chỗ lệch
3. Kiểm tra trước khi bàn giao: Tìm các con số chính trong chương, so với bảng nguồn: 0 chênh lệch.
4. Lưu sản phẩm: Bản thảo khóa luận (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo GVHD kiểm; bàn giao cho GVHD.

**5. Công cụ.** Word  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Chương 1–3 bản cập nhật.; Bản thảo khóa luận (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)) — người tiếp nhận: GVHD; việc tiếp theo dùng sản phẩm: WP-FINAL.

**7. Kiểm tra và nghiệm thu.** Tìm các con số chính trong chương, so với bảng nguồn: 0 chênh lệch.  
Minh chứng cần lưu: Bản thảo khóa luận (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Người nghiệm thu: GVHD. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 7.3; matrix nút WP-THESIS._

### 7.4 — Viết mở đầu, tóm tắt, mục lục, danh mục bảng và hình

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-THESIS |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Viết báo cáo |
| Hỗ trợ | Claude Code |
| Kiểm tra | GVHD |
| Phê duyệt | GVHD — — |
| Tiếp nhận | GVHD |
| Lịch (cơ sở) | bắt đầu D+65 · xong D+73 (nhanh D+43; phát sinh D+128) · bắt đầu muộn nhất D+58 (bắt đầu kế hoạch D+65 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 5/8/15 ngày LV (min/dự kiến/max của WP-THESIS; KT 7, review 0, chờ PO/nhóm 1); giờ công dòng này: 6 |
| Hạn CSV gốc | 09/01/2027 |
| TC | TC35 |
| Có thể bắt đầu ngay | CHƯA — chờ M6, WP-CHAP13, WP-USER |

**1. Mục tiêu.** Viết mở đầu, tóm tắt, mục lục, danh mục bảng và hình. Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-THESIS.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: bao-cao/Phụ lục 8.docx [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: M6, WP-CHAP13, WP-USER; Phê duyệt: —; Công cụ/phần mềm: Word

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: M6, WP-CHAP13, WP-USER — CÒN CHỜ: M6, WP-CHAP13, WP-USER. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Dùng mục lục, danh mục bảng và hình tự động của Word; viết tóm tắt một trang
3. Kiểm tra trước khi bàn giao: Cập nhật trường trong Word; số trang khớp.
4. Lưu sản phẩm: Bản thảo khóa luận (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo GVHD kiểm; bàn giao cho GVHD.

**5. Công cụ.** Word  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Phần đầu báo cáo.; Bản thảo khóa luận (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)) — người tiếp nhận: GVHD; việc tiếp theo dùng sản phẩm: WP-FINAL.

**7. Kiểm tra và nghiệm thu.** Cập nhật trường trong Word; số trang khớp.  
Minh chứng cần lưu: Bản thảo khóa luận (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Người nghiệm thu: GVHD. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 7.4; matrix nút WP-THESIS._

### 7.5 — Lập danh mục tài liệu tham khảo theo APA 7 (phụ lục QĐ 03): sắp ABC theo họ tác giả đầu, tác giả Việt ghi đủ họ tên, văn bản pháp luật theo mẫu mục 12

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-LIT |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách tài liệu tham khảo |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | GVHD — — |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+0 · xong D+5 (nhanh D+3; phát sinh D+8) · bắt đầu muộn nhất D+43 |
| Thời lượng | 3/5/8 ngày LV (min/dự kiến/max của WP-LIT; KT 5, review 0, chờ PO/nhóm 0); giờ công dòng này: 6 |
| Hạn CSV gốc | 09/01/2027 |
| TC | TC35 |
| Có thể bắt đầu ngay | CÓ (sau T0) |

**1. Mục tiêu.** Lập danh mục tài liệu tham khảo theo APA 7 (phụ lục QĐ 03): sắp ABC theo họ tác giả đầu, tác giả Việt ghi đủ họ tên, văn bản pháp luật theo mẫu mục 12. Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-LIT.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: bao-cao/Tài liệu tham khảo – Đồ án Góc Dân Sinh – Tài liệu theo đồ án.docx [✔ đã kiểm]; bao-cao/11_ttpc-shtt_quyet_dinh_ve_viec_ban_hanh_quy_dinh_trich_dan_va_chong_dao_van_cua_truong_dai_hoc_khoa_hoc_xa_hoi_va_nhan_van_dai_hoc_quoc_gia_thanh_pho_ho_chi_minh.pdf [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-00; Phê duyệt: —; Công cụ/phần mềm: Word; Zotero (nếu nhóm đã dùng)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-00 — đã thỏa. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Mở TEAM_WORK_PLAN.xlsx, sheet **MAU_11_THAMKHAO** (mẫu biểu của việc này); làm việc trên bản sao của mình.
3. (CSV gốc) Xuất danh sách từ công cụ quản lý trích dẫn hoặc làm tay
4. (CSV gốc) tác giả Việt ghi đủ họ tên, tác giả nước ngoài họ và chữ cái đầu
5. (CSV gốc) sắp ABC
6. (CSV gốc) lùi dòng treo 0,5 inch
7. (CSV gốc) văn bản pháp luật theo mẫu QĐ 03
8. Kiểm tra trước khi bàn giao: Mỗi mục đủ thành phần APA; sắp ABC đúng; khớp hai chiều với trích dẫn (8.3).
9. Lưu sản phẩm: Danh mục tham khảo APA 7. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Word; Zotero (nếu nhóm đã dùng)  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Danh mục tham khảo APA 7.; Danh mục tham khảo APA 7 — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-CHAP13; WP-THESIS.

**7. Kiểm tra và nghiệm thu.** Mỗi mục đủ thành phần APA; sắp ABC đúng; khớp hai chiều với trích dẫn (8.3).  
Minh chứng cần lưu: Danh mục tham khảo APA 7. Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 7.5; matrix nút WP-LIT._

### 7.6 — Viết Lời cam đoan, nêu công cụ AI đã dùng và mục đích

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-THESIS |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Viết báo cáo |
| Hỗ trợ | Claude Code |
| Kiểm tra | GVHD |
| Phê duyệt | GVHD — — |
| Tiếp nhận | GVHD |
| Lịch (cơ sở) | bắt đầu D+65 · xong D+73 (nhanh D+43; phát sinh D+128) · bắt đầu muộn nhất D+58 (bắt đầu kế hoạch D+65 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 5/8/15 ngày LV (min/dự kiến/max của WP-THESIS; KT 7, review 0, chờ PO/nhóm 1); giờ công dòng này: 1 |
| Hạn CSV gốc | 09/01/2027 |
| TC | TC35 |
| Có thể bắt đầu ngay | CHƯA — chờ M6, WP-CHAP13, WP-USER |

**1. Mục tiêu.** Viết Lời cam đoan, nêu công cụ AI đã dùng và mục đích. Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-THESIS.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: bao-cao/Phụ lục 8.docx [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: M6, WP-CHAP13, WP-USER; Phê duyệt: —; Công cụ/phần mềm: Word

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: M6, WP-CHAP13, WP-USER — CÒN CHỜ: M6, WP-CHAP13, WP-USER. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Liệt kê: mô hình nhúng đa ngôn ngữ (Chroma), Ollama + mô hình đã chọn ở Q-LLM-01, Claude Code và Antigravity (hỗ trợ lập trình/tài liệu) — mục đích từng công cụ; GVHD xác nhận.
3. (CSV gốc) Liệt kê công cụ AI nhóm đã dùng (mô hình nhúng, Ollama, và công cụ hỗ trợ soạn thảo nếu có) cùng mục đích từng cái
4. Kiểm tra trước khi bàn giao: GVHD xác nhận danh sách đầy đủ.
5. Lưu sản phẩm: Bản thảo khóa luận (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo GVHD kiểm; bàn giao cho GVHD.

**5. Công cụ.** Word  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Trang Lời cam đoan.; Bản thảo khóa luận (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)) — người tiếp nhận: GVHD; việc tiếp theo dùng sản phẩm: WP-FINAL.

**7. Kiểm tra và nghiệm thu.** GVHD xác nhận danh sách đầy đủ.  
Minh chứng cần lưu: Bản thảo khóa luận (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Người nghiệm thu: GVHD. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 7.6; matrix nút WP-THESIS._

### 7.7 — Gửi bản nháp cho GVHD đọc

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P0 |
| TASK/WP | WP-THESIS |
| Nhóm thực hiện | E |
| Chịu trách nhiệm chính | Thành viên nhóm — Viết báo cáo |
| Hỗ trợ | Claude Code |
| Kiểm tra | GVHD |
| Phê duyệt | GVHD — — |
| Tiếp nhận | GVHD |
| Lịch (cơ sở) | bắt đầu D+65 · xong D+73 (nhanh D+43; phát sinh D+128) · bắt đầu muộn nhất D+58 (bắt đầu kế hoạch D+65 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 5/8/15 ngày LV (min/dự kiến/max của WP-THESIS; KT 7, review 0, chờ PO/nhóm 1); giờ công dòng này: 1 |
| Hạn CSV gốc | 09/01/2027 |
| TC | TC35 |
| Có thể bắt đầu ngay | CHƯA — chờ M6, WP-CHAP13, WP-USER |

**1. Mục tiêu.** Gửi bản nháp cho GVHD đọc. Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-THESIS.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: bao-cao/Phụ lục 8.docx [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: M6, WP-CHAP13, WP-USER; Phê duyệt: —; Công cụ/phần mềm: Word

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: M6, WP-CHAP13, WP-USER — CÒN CHỜ: M6, WP-CHAP13, WP-USER. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Gửi GVHD bằng mẫu "Gửi bản nháp" trong PO_ACTION_GUIDE; ghi ngày gửi.
3. (CSV gốc) Đóng gói bản nháp (Word), kèm danh sách điểm cần GVHD chú ý
4. Kiểm tra trước khi bàn giao: GVHD xác nhận đã nhận; ghi ngày.
5. Lưu sản phẩm: Bản thảo khóa luận (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo GVHD kiểm; bàn giao cho GVHD.

**5. Công cụ.** Word  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Bản nháp đã gửi.; Bản thảo khóa luận (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)) — người tiếp nhận: GVHD; việc tiếp theo dùng sản phẩm: WP-FINAL.

**7. Kiểm tra và nghiệm thu.** GVHD xác nhận đã nhận; ghi ngày.  
Minh chứng cần lưu: Bản thảo khóa luận (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Người nghiệm thu: GVHD. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 7.7; matrix nút WP-THESIS._

### 7.8 — Kiểm tra trùng lặp bằng Hệ thống của trường qua tài khoản được cấp; gửi bản cho Thư viện kiểm tra và xác nhận trước khi bảo vệ

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-THESIS |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Viết báo cáo |
| Hỗ trợ | Claude Code |
| Kiểm tra | GVHD |
| Phê duyệt | GVHD — — |
| Tiếp nhận | GVHD |
| Lịch (cơ sở) | bắt đầu D+65 · xong D+73 (nhanh D+43; phát sinh D+128) · bắt đầu muộn nhất D+58 (bắt đầu kế hoạch D+65 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 5/8/15 ngày LV (min/dự kiến/max của WP-THESIS; KT 7, review 0, chờ PO/nhóm 1); giờ công dòng này: 3 |
| Hạn CSV gốc | 08/01/2027 |
| TC | TC35 |
| Có thể bắt đầu ngay | CHƯA — chờ M6, WP-CHAP13, WP-USER |

**1. Mục tiêu.** Kiểm tra trùng lặp bằng Hệ thống của trường qua tài khoản được cấp; gửi bản cho Thư viện kiểm tra và xác nhận trước khi bảo vệ. Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-THESIS.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): QĐ 03, Điều 6: tác giả tự kiểm tra, sau đó gửi Thư viện. Chưa biết Thư viện xử lý mất bao lâu, cần hỏi sớm.
- Tệp/module liên quan: bao-cao/Phụ lục 8.docx [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: M6, WP-CHAP13, WP-USER; Phê duyệt: —; Công cụ/phần mềm: Hệ thống kiểm trùng của trường (tài khoản do trường cấp — PO/nhóm tự đăng nhập)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: M6, WP-CHAP13, WP-USER — CÒN CHỜ: M6, WP-CHAP13, WP-USER. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Tài khoản do trường cấp: thành viên tự đăng nhập; KHÔNG chia sẻ mật khẩu cho AI.
3. (CSV gốc) Đăng nhập hệ thống của trường bằng tài khoản được cấp
4. (CSV gốc) tải bản nháp, ghi tỉ lệ
5. (CSV gốc) gửi Thư viện theo Điều 6
6. (CSV gốc) hỏi Thư viện thời gian xử lý
7. Kiểm tra trước khi bàn giao: Tỉ lệ trùng ghi trong báo cáo; xác nhận của Thư viện trước ngày bảo vệ.
8. Lưu sản phẩm: Báo cáo tỷ lệ trùng. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo GVHD kiểm; bàn giao cho GVHD.

**5. Công cụ.** Hệ thống kiểm trùng của trường (tài khoản do trường cấp — PO/nhóm tự đăng nhập)  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Báo cáo trùng lặp có xác nhận.; Báo cáo tỷ lệ trùng — người tiếp nhận: GVHD; việc tiếp theo dùng sản phẩm: WP-FINAL.

**7. Kiểm tra và nghiệm thu.** Tỉ lệ trùng ghi trong báo cáo; xác nhận của Thư viện trước ngày bảo vệ.  
Minh chứng cần lưu: Báo cáo tỷ lệ trùng. Người nghiệm thu: GVHD. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 7.8; matrix nút WP-THESIS._

### 7.9 — Rà tỷ lệ trích dẫn và tự đạo văn: nêu bài báo KM-RAG của nhóm trong danh mục; phần dùng lại từ công trình đã công bố không quá 30%; phần trích từ tác phẩm người khác không quá 25%

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-THESIS |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Viết báo cáo |
| Hỗ trợ | Claude Code |
| Kiểm tra | GVHD |
| Phê duyệt | GVHD — — |
| Tiếp nhận | GVHD |
| Lịch (cơ sở) | bắt đầu D+65 · xong D+73 (nhanh D+43; phát sinh D+128) · bắt đầu muộn nhất D+58 (bắt đầu kế hoạch D+65 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 5/8/15 ngày LV (min/dự kiến/max của WP-THESIS; KT 7, review 0, chờ PO/nhóm 1); giờ công dòng này: 4 |
| Hạn CSV gốc | 08/01/2027 |
| TC | TC35 |
| Có thể bắt đầu ngay | CHƯA — chờ M6, WP-CHAP13, WP-USER |

**1. Mục tiêu.** Rà tỷ lệ trích dẫn và tự đạo văn: nêu bài báo KM-RAG của nhóm trong danh mục; phần dùng lại từ công trình đã công bố không quá 30%; phần trích từ tác phẩm người khác không quá 25%. Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-THESIS.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): QĐ 03, Điều 5 khoản 5 và 7: trên 25% từ người khác, trên 30% từ tác phẩm đã công bố của chính mình là đạo văn. Bài báo của nhóm là nguồn đầu vào của đồ án.
- Tệp/module liên quan: bao-cao/Phụ lục 8.docx [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: M6, WP-CHAP13, WP-USER; Phê duyệt: —; Công cụ/phần mềm: Word; Excel

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: M6, WP-CHAP13, WP-USER — CÒN CHỜ: M6, WP-CHAP13, WP-USER. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Lập bảng phần dùng lại từ bài KM-RAG theo số từ
3. (CSV gốc) tính tỉ lệ so với đồ án
4. (CSV gốc) viết lại phần quá ngưỡng
5. Kiểm tra trước khi bàn giao: Tỉ lệ dùng lại từ công trình đã công bố của nhóm không quá 30%; trích từ nguồn khác không quá 25%.
6. Lưu sản phẩm: Bảng tỷ lệ dùng lại. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo GVHD kiểm; bàn giao cho GVHD.

**5. Công cụ.** Word; Excel  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Bảng đối chiếu.; Bảng tỷ lệ dùng lại — người tiếp nhận: GVHD; việc tiếp theo dùng sản phẩm: WP-FINAL.

**7. Kiểm tra và nghiệm thu.** Tỉ lệ dùng lại từ công trình đã công bố của nhóm không quá 30%; trích từ nguồn khác không quá 25%.  
Minh chứng cần lưu: Bảng tỷ lệ dùng lại. Người nghiệm thu: GVHD. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 7.9; matrix nút WP-THESIS._

### 7.10 — Viết mục 'Hướng phát triển' về dữ liệu ở quy mô thực tế (tự động thu thập, duyệt theo mức rủi ro, phát hiện văn bản sửa đổi, độ trễ cam kết)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P2 |
| TASK/WP | WP-THESIS |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Viết báo cáo |
| Hỗ trợ | Claude Code |
| Kiểm tra | GVHD |
| Phê duyệt | GVHD — — |
| Tiếp nhận | GVHD |
| Lịch (cơ sở) | bắt đầu D+65 · xong D+73 (nhanh D+43; phát sinh D+128) · bắt đầu muộn nhất D+58 (bắt đầu kế hoạch D+65 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 5/8/15 ngày LV (min/dự kiến/max của WP-THESIS; KT 7, review 0, chờ PO/nhóm 1); giờ công dòng này: 3 |
| Hạn CSV gốc | 8/1/2027 |
| TC | TC35 |
| Có thể bắt đầu ngay | CHƯA — chờ M6, WP-CHAP13, WP-USER |

**1. Mục tiêu.** Viết mục 'Hướng phát triển' về dữ liệu ở quy mô thực tế (tự động thu thập, duyệt theo mức rủi ro, phát hiện văn bản sửa đổi, độ trễ cam kết). Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-THESIS.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): Chưa có.
- Tệp/module liên quan: bao-cao/Phụ lục 8.docx [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: M6, WP-CHAP13, WP-USER; Phê duyệt: —; Công cụ/phần mềm: Word

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: M6, WP-CHAP13, WP-USER — CÒN CHỜ: M6, WP-CHAP13, WP-USER. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Nêu quy mô thực tế và vì sao duyệt thủ công từng văn bản không đủ
3. (CSV gốc) mô tả duyệt theo mức rủi ro, tự động hóa phần cơ học, thông báo độ tươi dữ liệu
4. (CSV gốc) ghi rõ đồ án chưa làm gì
5. (CSV gốc) không tuyên bố cập nhật thời gian thực
6. Kiểm tra trước khi bàn giao: GVHD đọc: không có khẳng định nào mà hệ thống chưa làm được.
7. Lưu sản phẩm: Bản thảo khóa luận (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo GVHD kiểm; bàn giao cho GVHD.

**5. Công cụ.** Word  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Mục 'Hướng phát triển' trong kết luận.; Bản thảo khóa luận (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)) — người tiếp nhận: GVHD; việc tiếp theo dùng sản phẩm: WP-FINAL.

**7. Kiểm tra và nghiệm thu.** GVHD đọc: không có khẳng định nào mà hệ thống chưa làm được.  
Minh chứng cần lưu: Bản thảo khóa luận (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Người nghiệm thu: GVHD. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 7.10; matrix nút WP-THESIS._

## Giai đoạn 8 — Hoàn thiện và nộp

### 8.1 — Sửa theo góp ý của GVHD

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-FINAL |
| Nhóm thực hiện | E |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách hoàn thiện và nộp |
| Hỗ trợ | PO |
| Kiểm tra | GVHD |
| Phê duyệt | GVHD — GVHD ký xác nhận |
| Tiếp nhận | Khoa/Thư viện |
| Lịch (cơ sở) | bắt đầu D+73 · xong D+78 (nhanh D+46; phát sinh D+138) · bắt đầu muộn nhất D+66 (bắt đầu kế hoạch D+73 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 3/5/10 ngày LV (min/dự kiến/max của WP-FINAL; KT 2, review 0, chờ PO/nhóm 3); giờ công dòng này: theo góp ý |
| Hạn CSV gốc | 10/01/2027 |
| TC | TC35 |
| Có thể bắt đầu ngay | CHƯA — chờ WP-THESIS, Q-REL-02 |

**1. Mục tiêu.** Sửa theo góp ý của GVHD. Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-FINAL.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: bao-cao/Phụ lục 8.docx [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: WP-THESIS, Q-REL-02; Phê duyệt: GVHD ký xác nhận; Công cụ/phần mềm: Word

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: WP-THESIS, Q-REL-02 — CÒN CHỜ: WP-THESIS, Q-REL-02. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Mỗi góp ý một dòng MAU_15_GOPY; trạng thái Sửa/Không sửa + lý do.
3. (CSV gốc) Xử lý từng góp ý: sửa, hoặc ghi lý do không sửa
4. Kiểm tra trước khi bàn giao: Mọi góp ý có trạng thái xử lý.
5. Lưu sản phẩm: MAU_15_GOPY. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo GVHD kiểm; bàn giao cho Khoa/Thư viện.

**5. Công cụ.** Word  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Danh sách góp ý đã xử lý.; MAU_15_GOPY — người tiếp nhận: Khoa/Thư viện; việc tiếp theo dùng sản phẩm: M7.

**7. Kiểm tra và nghiệm thu.** Mọi góp ý có trạng thái xử lý.  
Minh chứng cần lưu: MAU_15_GOPY. Người nghiệm thu: GVHD. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 8.1; matrix nút WP-FINAL._

### 8.2 — Định dạng theo Phụ lục 8: Times New Roman 13, giãn dòng 1,2–1,3, phần chính 50–70 trang

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-FINAL |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách hoàn thiện và nộp |
| Hỗ trợ | PO |
| Kiểm tra | GVHD |
| Phê duyệt | GVHD — GVHD ký xác nhận |
| Tiếp nhận | Khoa/Thư viện |
| Lịch (cơ sở) | bắt đầu D+73 · xong D+78 (nhanh D+46; phát sinh D+138) · bắt đầu muộn nhất D+66 (bắt đầu kế hoạch D+73 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 3/5/10 ngày LV (min/dự kiến/max của WP-FINAL; KT 2, review 0, chờ PO/nhóm 3); giờ công dòng này: 4 |
| Hạn CSV gốc | 10/01/2027 |
| TC | TC35 |
| Có thể bắt đầu ngay | CHƯA — chờ WP-THESIS, Q-REL-02 |

**1. Mục tiêu.** Định dạng theo Phụ lục 8: Times New Roman 13, giãn dòng 1,2–1,3, phần chính 50–70 trang. Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-FINAL.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: bao-cao/Phụ lục 8.docx [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: WP-THESIS, Q-REL-02; Phê duyệt: GVHD ký xác nhận; Công cụ/phần mềm: Word

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: WP-THESIS, Q-REL-02 — CÒN CHỜ: WP-THESIS, Q-REL-02. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Đọc trước: `bao-cao/Phụ lục 8.docx`.
3. (CSV gốc) Times New Roman 13, giãn dòng 1,2–1,3
4. (CSV gốc) phần chính 50–70 trang
5. (CSV gốc) kiểm lề, đánh số trang
6. Kiểm tra trước khi bàn giao: Đối chiếu từng yêu cầu Phụ lục 8; số trang phần chính nằm trong 50–70.
7. Lưu sản phẩm: Bản định dạng. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo GVHD kiểm; bàn giao cho Khoa/Thư viện.

**5. Công cụ.** Word  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Bản Word đúng định dạng.; Bản định dạng — người tiếp nhận: Khoa/Thư viện; việc tiếp theo dùng sản phẩm: M7.

**7. Kiểm tra và nghiệm thu.** Đối chiếu từng yêu cầu Phụ lục 8; số trang phần chính nằm trong 50–70.  
Minh chứng cần lưu: Bản định dạng. Người nghiệm thu: GVHD. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 8.2; matrix nút WP-FINAL._

### 8.3 — Kiểm tra trích dẫn trong bài khớp hai chiều với danh mục tham khảo

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-LIT |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách tài liệu tham khảo |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | GVHD — — |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+0 · xong D+5 (nhanh D+3; phát sinh D+8) · bắt đầu muộn nhất D+43 |
| Thời lượng | 3/5/8 ngày LV (min/dự kiến/max của WP-LIT; KT 5, review 0, chờ PO/nhóm 0); giờ công dòng này: 3 |
| Hạn CSV gốc | 10/01/2027 |
| TC | TC35 |
| Có thể bắt đầu ngay | CHƯA — chờ WP-CHAP13 (cấp dòng) |

**1. Mục tiêu.** Kiểm tra trích dẫn trong bài khớp hai chiều với danh mục tham khảo. Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-LIT.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: bao-cao/Tài liệu tham khảo – Đồ án Góc Dân Sinh – Tài liệu theo đồ án.docx [✔ đã kiểm]; bao-cao/11_ttpc-shtt_quyet_dinh_ve_viec_ban_hanh_quy_dinh_trich_dan_va_chong_dao_van_cua_truong_dai_hoc_khoa_hoc_xa_hoi_va_nhan_van_dai_hoc_quoc_gia_thanh_pho_ho_chi_minh.pdf [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-00; Phê duyệt: —; Công cụ/phần mềm: Word

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-00 — CÒN CHỜ: WP-CHAP13 (cấp dòng). Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Mở TEAM_WORK_PLAN.xlsx, sheet **MAU_11_THAMKHAO** (mẫu biểu của việc này); làm việc trên bản sao của mình.
3. (CSV gốc) Với mỗi trích dẫn trong bài tìm mục trong danh mục và ngược lại
4. Kiểm tra trước khi bàn giao: Không thiếu, không thừa mục.
5. Lưu sản phẩm: Bảng đối chiếu trích dẫn hai chiều. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Word  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Danh sách thiếu và thừa đã sửa.; Bảng đối chiếu trích dẫn hai chiều — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-CHAP13; WP-THESIS.

**7. Kiểm tra và nghiệm thu.** Không thiếu, không thừa mục.  
Minh chứng cần lưu: Bảng đối chiếu trích dẫn hai chiều. Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 8.3; matrix nút WP-LIT._

### 8.4 — Xuất bản Word và PDF, mở lại kiểm tra

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-FINAL |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách hoàn thiện và nộp |
| Hỗ trợ | PO |
| Kiểm tra | GVHD |
| Phê duyệt | GVHD — GVHD ký xác nhận |
| Tiếp nhận | Khoa/Thư viện |
| Lịch (cơ sở) | bắt đầu D+73 · xong D+78 (nhanh D+46; phát sinh D+138) · bắt đầu muộn nhất D+66 (bắt đầu kế hoạch D+73 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 3/5/10 ngày LV (min/dự kiến/max của WP-FINAL; KT 2, review 0, chờ PO/nhóm 3); giờ công dòng này: 1 |
| Hạn CSV gốc | 11/01/2027 |
| TC | TC35 |
| Có thể bắt đầu ngay | CHƯA — chờ WP-THESIS, Q-REL-02 |

**1. Mục tiêu.** Xuất bản Word và PDF, mở lại kiểm tra. Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-FINAL.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: bao-cao/Phụ lục 8.docx [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: WP-THESIS, Q-REL-02; Phê duyệt: GVHD ký xác nhận; Công cụ/phần mềm: Word; trình đọc PDF

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: WP-THESIS, Q-REL-02 — CÒN CHỜ: WP-THESIS, Q-REL-02. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Xuất Word và PDF; mở lại từng tệp kiểm hình, bảng, phông tiếng Việt
3. Kiểm tra trước khi bàn giao: Mở được trên máy khác; số trang giống nhau.
4. Lưu sản phẩm: Word + PDF cuối. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo GVHD kiểm; bàn giao cho Khoa/Thư viện.

**5. Công cụ.** Word; trình đọc PDF  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Tệp Word và PDF.; Word + PDF cuối — người tiếp nhận: Khoa/Thư viện; việc tiếp theo dùng sản phẩm: M7.

**7. Kiểm tra và nghiệm thu.** Mở được trên máy khác; số trang giống nhau.  
Minh chứng cần lưu: Word + PDF cuối. Người nghiệm thu: GVHD. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 8.4; matrix nút WP-FINAL._

### 8.5 — Đóng gói mã nguồn, tài liệu hướng dẫn, kho tri thức và bộ 100 câu

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | Q-REL-02 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Thành viên nhóm — vai trò do PO phân công |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | PO — PO-12; tiên quyết bổ sung 9.2 (chờ PO duyệt) |
| Tiếp nhận | GVHD/Khoa |
| Lịch (cơ sở) | bắt đầu D+67 · xong D+70 (nhanh D+41; phát sinh D+121) · bắt đầu muộn nhất D+63 (bắt đầu kế hoạch D+67 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-REL-02; KT 2, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | 11/01/2027 |
| TC | TC31, TC32, TC33, TC36 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-REL-01, Q-EVAL-03, Q-TEST-05, Q-TEST-06, Q-DOC-01, Q-GOV-02, WP-SCORE, PO-12 |

**1. Mục tiêu.** Đóng gói mã nguồn, tài liệu hướng dẫn, kho tri thức và bộ 100 câu. Đáp ứng TC31 (Kho tri thức), TC32 (Nguyên mẫu), TC33 (Bộ câu hỏi thử nghiệm), TC36 (Mã nguồn và hướng dẫn); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-REL-02.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: —
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-REL-01, Q-EVAL-03, Q-TEST-05, Q-TEST-06, Q-DOC-01, Q-GOV-02, WP-SCORE, PO-12; Phê duyệt: PO-12; tiên quyết bổ sung 9.2 (chờ PO duyệt); Công cụ/phần mềm: Git; PowerShell; Word

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-REL-01, Q-EVAL-03, Q-TEST-05, Q-TEST-06, Q-DOC-01, Q-GOV-02, WP-SCORE, PO-12 — CÒN CHỜ: Q-REL-01, Q-EVAL-03, Q-TEST-05, Q-TEST-06, Q-DOC-01, Q-GOV-02, WP-SCORE, PO-12. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Chép mã nguồn đã đóng băng (5.17), tài liệu cài đặt, kho tri thức, bộ 100 câu
3. (CSV gốc) thêm README tái lập
4. (CSV gốc) thử giải nén và cài trên máy khác
5. Giao Antigravity: PO dán prompt AG-REL02 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
6. (Q-REL-02) Đóng gói mã nguồn (từ tag), tài liệu, kho tri thức, 100 câu, kết quả; quét P-07 (email, SĐT, MSSV, đường dẫn máy, token, .bak, .env, log).
7. Kiểm tra trước khi bàn giao: Người ngoài tái lập được (Q-TEST-05); quét 0 phát hiện.
8. Lưu sản phẩm: Gói nộp. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho GVHD/Khoa.

**5. Công cụ.** Git; PowerShell; Word  
**Lệnh/prompt:** Prompt: AG-REL02

**6. Kết quả đầu ra.** Gói nộp.; Gói nộp — người tiếp nhận: GVHD/Khoa; việc tiếp theo dùng sản phẩm: M7.

**7. Kiểm tra và nghiệm thu.** Người ngoài tái lập theo README được các bước chính. | PASS khi (cấp TASK): Người ngoài tái lập được (Q-TEST-05); quét 0 phát hiện.  
Minh chứng cần lưu: `.agent-workspace/logs/dot7–8_q-rel-02_*.log` + commit trên nhánh `dot7–8/q-rel-02` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Phát hiện dữ liệu cá nhân → loại khỏi gói, báo PO.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-16. Xử lý: Phát hiện dữ liệu cá nhân → loại khỏi gói, báo PO. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 8.5; matrix nút Q-REL-02._

### 8.6 — Nộp bản cuối, GVHD ký xác nhận

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P0 |
| TASK/WP | WP-FINAL |
| Nhóm thực hiện | E |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách hoàn thiện và nộp |
| Hỗ trợ | PO |
| Kiểm tra | GVHD |
| Phê duyệt | GVHD — GVHD ký xác nhận |
| Tiếp nhận | Khoa/Thư viện |
| Lịch (cơ sở) | bắt đầu D+73 · xong D+78 (nhanh D+46; phát sinh D+138) · bắt đầu muộn nhất D+66 (bắt đầu kế hoạch D+73 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 3/5/10 ngày LV (min/dự kiến/max của WP-FINAL; KT 2, review 0, chờ PO/nhóm 3); giờ công dòng này: 1 |
| Hạn CSV gốc | 11/01/2027 |
| TC | TC35 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-REL-02, WP-THESIS |

**1. Mục tiêu.** Nộp bản cuối, GVHD ký xác nhận. Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-FINAL.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): 
- Tệp/module liên quan: bao-cao/Phụ lục 8.docx [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-REL-02, WP-THESIS; Phê duyệt: GVHD ký xác nhận; Công cụ/phần mềm: —

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-REL-02, WP-THESIS — CÒN CHỜ: Q-REL-02, WP-THESIS. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Nộp theo thủ tục của khoa; GVHD ký xác nhận
3. Kiểm tra trước khi bàn giao: Có chữ ký hoặc xác nhận ngày nộp.
4. Lưu sản phẩm: Xác nhận nộp. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo GVHD kiểm; bàn giao cho Khoa/Thư viện.

**5. Công cụ.** —  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Bản nộp có xác nhận.; Xác nhận nộp — người tiếp nhận: Khoa/Thư viện; việc tiếp theo dùng sản phẩm: M7.

**7. Kiểm tra và nghiệm thu.** Có chữ ký hoặc xác nhận ngày nộp.  
Minh chứng cần lưu: Xác nhận nộp. Người nghiệm thu: GVHD. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 8.6; matrix nút WP-FINAL._

### 8.7 — Nộp bản khóa luận cuối cùng (giấy và PDF) cho Thư viện sau khi bảo vệ và chỉnh sửa theo hội đồng

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | GỐC · **NOT_STARTED** (CSV gốc: Chưa làm) · ưu tiên P1 |
| TASK/WP | WP-FINAL |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách hoàn thiện và nộp |
| Hỗ trợ | PO |
| Kiểm tra | GVHD |
| Phê duyệt | GVHD — GVHD ký xác nhận |
| Tiếp nhận | Khoa/Thư viện |
| Lịch (cơ sở) | bắt đầu D+73 · xong D+78 (nhanh D+46; phát sinh D+138) · bắt đầu muộn nhất D+66 (bắt đầu kế hoạch D+73 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 3/5/10 ngày LV (min/dự kiến/max của WP-FINAL; KT 2, review 0, chờ PO/nhóm 3); giờ công dòng này: 1 |
| Hạn CSV gốc | — |
| TC | TC35 |
| Có thể bắt đầu ngay | CHƯA — chờ WP-THESIS, Q-REL-02 |

**1. Mục tiêu.** Nộp bản khóa luận cuối cùng (giấy và PDF) cho Thư viện sau khi bảo vệ và chỉnh sửa theo hội đồng. Đáp ứng TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua WP-FINAL.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ.
- Ghi nhận CSV gốc (15/12): QĐ 03, Điều 9 khoản 2. Ngày bảo vệ chưa có trong Phụ lục 5, hỏi khoa để điền hạn.
- Tệp/module liên quan: bao-cao/Phụ lục 8.docx [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: WP-THESIS, Q-REL-02; Phê duyệt: GVHD ký xác nhận; Công cụ/phần mềm: —

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: WP-THESIS, Q-REL-02 — CÒN CHỜ: WP-THESIS, Q-REL-02. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. (CSV gốc) Nộp theo hướng dẫn của Thư viện sau khi bảo vệ
3. Kiểm tra trước khi bàn giao: Có biên nhận; hỏi khoa ngày bảo vệ để điền hạn.
4. Lưu sản phẩm: Biên nhận Thư viện. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo GVHD kiểm; bàn giao cho Khoa/Thư viện.

**5. Công cụ.** —  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Biên nhận nộp.; Biên nhận Thư viện — người tiếp nhận: Khoa/Thư viện; việc tiếp theo dùng sản phẩm: M7.

**7. Kiểm tra và nghiệm thu.** Có biên nhận; hỏi khoa ngày bảo vệ để điền hạn.  
Minh chứng cần lưu: Biên nhận Thư viện. Người nghiệm thu: GVHD. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV gốc + cập nhật dòng 8.7; matrix nút WP-FINAL._

## Giai đoạn — — Bổ sung

### N-01 — Sao lưu và diễn tập phục hồi DB trước migration

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | BỔ SUNG 16/12 · **NOT_STARTED** (CSV gốc: (không có trong CSV gốc)) · ưu tiên P0 |
| TASK/WP | Q-DB-03 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | PO |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude (backup theo runbook) + gói SQL-TEST — BACKUP `COPY_ONLY` DB thật: quyền Claude theo runbook. RESTORE chỉ vào DB tên `GocDanSinh_RestoreTest_<hex8>`, không WITH REPLACE (gói SQL-TEST). |
| Tiếp nhận | PO |
| Lịch (cơ sở) | bắt đầu D+5 · xong D+8 (nhanh D+4; phát sinh D+15) · bắt đầu muộn nhất D+5 |
| Thời lượng | 1/3/5 ngày LV (min/dự kiến/max của Q-DB-03; KT 2, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | (không có) |
| TC | TC14, TC26 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-TEST-04B |

**1. Mục tiêu.** Sao lưu và diễn tập phục hồi DB trước migration. Đáp ứng TC14 (Kiểm thử chức năng), TC26 (Ổn định); đóng góp mốc M1 (M1: DB thật đủ schema + Q-DB-04) qua Q-DB-03.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ
- Tệp/module liên quan: sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql [✔ đã kiểm]; sql/11_Schema_Bo_Sung_RSS.sql [✔ đã kiểm]; sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql [✔ đã kiểm]; sql/07_Nap_Tri_Thuc_MVP_Va_Lien_Ket.sql [✔ đã kiểm]; sql/08_Kiem_Tra_Tri_Thuc_READ_ONLY.sql [✔ đã kiểm]; docs/RUNBOOK_DB.md (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-TEST-04B; Phê duyệt: BACKUP `COPY_ONLY` DB thật: quyền Claude theo runbook. RESTORE chỉ vào DB tên `GocDanSinh_RestoreTest_<hex8>`, không WITH REPLACE (gói SQL-TEST).; Công cụ/phần mềm: Claude Code; SQL Server (sqlcmd/SSMS); PowerShell; harness đã nghiệm thu; Quyền DB: DB thử qua hồ sơ lượt chạy Claude phát hành (gói SQL-TEST); DB thật cần phê duyệt PO

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-TEST-04B — CÒN CHỜ: Q-TEST-04B. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Toàn bộ
3. (Q-DB-03) Kiểm dung lượng: FILELISTONLY + 2×LDF + 20% (tối thiểu 1 GB) trên ổ chứa Backup.
4. (Q-DB-03) Quiesce: xác nhận 0 phiên khác trên `GocDanSinh`, X5 đã tạm dừng (nếu PO-01 xong).
5. (Q-DB-03) Chụp chữ ký xác định (Master Plan F.5) → BACKUP `COPY_ONLY, CHECKSUM, INIT` → chụp chữ ký lần 2 (phải bằng lần 1).
6. (Q-DB-03) RESTORE VERIFYONLY; RESTORE vào DB `GocDanSinh_RestoreTest_<hex8>`.
7. (Q-DB-03) Trên DB phục hồi: chạy `10 → 11 → 12`, kiểm schema; chạy `sql/07` dương tính và âm tính; tiêm lỗi giữa `sql/11` để ghi trạng thái từng phần.
8. (Q-DB-03) Viết `docs/RUNBOOK_DB.md` (thứ tự, lệnh, điểm dừng, rollback 2 phương án); dọn DB phục hồi.
9. Kiểm tra trước khi bàn giao: VERIFYONLY OK; chữ ký DB phục hồi = DB thật trước migration. · Diễn tập 10→11→12 PASS; lỗi giữa `sql/11` được ghi đúng trạng thái. · RUNBOOK đủ mục, Antigravity/PO làm theo được.
10. Lưu sản phẩm: .bak ngoài repo (thư mục Backup của instance); `docs/RUNBOOK_DB.md`; biên bản diễn tập. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho PO.

**5. Công cụ.** Claude Code; SQL Server (sqlcmd/SSMS); PowerShell; harness đã nghiệm thu  
**Lệnh/prompt:** Prompt: CL-DB03

**6. Kết quả đầu ra.** .bak ngoài repo (thư mục Backup của instance); `docs/RUNBOOK_DB.md`; biên bản diễn tập — người tiếp nhận: PO; việc tiếp theo dùng sản phẩm: PO-02 (Claude trình phương án Q-DB-01A).

**7. Kiểm tra và nghiệm thu.** Bản .bak có SHA-256, RESTORE VERIFYONLY OK, phục hồi thành DB thử nghiệm với dấu vân tay + chữ ký dữ liệu khớp DB thật | PASS khi (cấp TASK): VERIFYONLY OK; chữ ký DB phục hồi = DB thật trước migration. · Diễn tập 10→11→12 PASS; lỗi giữa `sql/11` được ghi đúng trạng thái. · RUNBOOK đủ mục, Antigravity/PO làm theo được.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2a_q-db-03_*.log` + commit trên nhánh `dot2a/q-db-03` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Thiếu dung lượng → dừng, báo PO (dọn ổ là việc của PO).
- Chữ ký trước/sau BACKUP khác nhau → có ghi vào DB trong lúc sao lưu; tìm nguồn ghi (X5?), làm lại.
- Diễn tập lỗi → sửa kịch bản SQL là TASK riêng của Antigravity, cần review.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-02, RK-03, RK-05. Xử lý: Thiếu dung lượng → dừng, báo PO (dọn ổ là việc của PO). · Chữ ký trước/sau BACKUP khác nhau → có ghi vào DB trong lúc sao lưu; tìm nguồn ghi (X5?), làm lại.. Nguồn truy vết: CSV cập nhật (dòng bổ sung) dòng N-01; matrix nút Q-DB-03._

### N-02 — Gia cố SQL harness trước lần dùng tiếp (F1, R4, M3, M5)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | BỔ SUNG 16/12 · **PARTIAL** (CSV gốc: (không có trong CSV gốc)) · ưu tiên P0 |
| TASK/WP | Q-TEST-04A, Q-TEST-04B (chính) |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude (hồ sơ lượt chạy; gói SQL-TEST của PO) — Gói SQL-TEST của PO (PLAN_DOT2A §8.2) + hồ sơ lượt chạy dùng 1 lần do Claude phát hành. Không áp dụng cho DB thật. |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+3 · xong D+5 (nhanh D+3; phát sinh D+10) · bắt đầu muộn nhất D+3 |
| Thời lượng | 1/2/4 ngày LV (min/dự kiến/max của Q-TEST-04B; KT 1, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | (không có) |
| TC | TC14 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-TEST-04A |

**1. Mục tiêu.** Gia cố SQL harness trước lần dùng tiếp (F1, R4, M3, M5). Đáp ứng TC14 (Kiểm thử chức năng); đóng góp mốc M5 (M5: tag freeze-v1 + manifest) qua Q-TEST-04B.

**2. Hiện trạng thực tế.**

- Đã có: Q-TEST-04A: commit a94a4dd trên nhánh cục bộ dot2a/q-test-04a; log dot2a_q-test-04a_* (offline 36/36, harness-safety 25/25, dry-run 0 sqlcmd). CHƯA nghiệm thu; báo cáo §9 dạng văn bản chưa có
- Chưa có: Nghiệm thu độc lập 04A (Claude); toàn bộ 04B
- Tệp/module liên quan: tools/sql-test/harness-core.cjs [✔ đã kiểm]; tools/sql-test/q-db-02-harness.cjs [✔ đã kiểm]; tools/sql-test/approvals/ (gitignored, dự kiến) [◇ sản phẩm dự kiến]; sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql [✔ đã kiểm]; sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-TEST-04A; Phê duyệt: Gói SQL-TEST của PO (PLAN_DOT2A §8.2) + hồ sơ lượt chạy dùng 1 lần do Claude phát hành. Không áp dụng cho DB thật.; Công cụ/phần mềm: Antigravity; Node.js; SQL Server (sqlcmd, Windows auth) chỉ trên DB thử nghiệm; Quyền DB: DB thử qua hồ sơ lượt chạy Claude phát hành (gói SQL-TEST); DB thật cần phê duyệt PO

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-TEST-04A — CÒN CHỜ: Q-TEST-04A. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Nghiệm thu độc lập 04A (Claude)
3. toàn bộ 04B
4. Giao Antigravity: PO dán prompt AG-04A-FIX, AG-04B (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
5. (Q-TEST-04B) Claude phát hành hồ sơ `tools/sql-test/approvals/<run_id>.json` (task, run_id UUID, server localhost, mode, test_db_name khớp `^GocDanSinh_HarnessTest_[0-9a-f]{8}$`, scripts, hạn ≤ 24h).
6. (Q-TEST-04B) Antigravity chạy `npm run test:sql-feedback-status-live -- --approval tools/sql-test/approvals/<run_id>.json` (cú pháp tham số xác nhận lại theo mã đã nghiệm thu 04A).
7. (Q-TEST-04B) Antigravity nộp log, chữ ký BEFORE/AFTER của `GocDanSinh` (hash), danh sách DB còn lại sau chạy.
8. (Q-TEST-04B) Claude kiểm: chữ ký trước = sau; 0 DB `GocDanSinh_HarnessTest_*` còn sót (truy vấn chỉ đọc `sys.databases`).
9. Kiểm tra trước khi bàn giao: 15 kịch bản Q-DB-02 + kịch bản mới PASS. · Chữ ký `GocDanSinh` BEFORE = AFTER. · Không còn DB thử; hồ sơ đã `.consumed`. · AFTER không chụp được → kết quả INCOMPLETE, không được coi là PASS.
10. Lưu sản phẩm: Log live + biên bản nghiệm thu 04B. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Node.js; SQL Server (sqlcmd, Windows auth) chỉ trên DB thử nghiệm  
**Lệnh/prompt:** Prompt: AG-04A-FIX, CL-04A-ACC, AG-04B; Lệnh: npm run test:sql-feedback-status-live -- --approval tools/sql-test/approvals/<run_id>.json

**6. Kết quả đầu ra.** Log live + biên bản nghiệm thu 04B — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-DB-03.

**7. Kiểm tra và nghiệm thu.** HANDOFF_Q-TEST-04 §7–8 | PASS khi (cấp TASK): 15 kịch bản Q-DB-02 + kịch bản mới PASS. · Chữ ký `GocDanSinh` BEFORE = AFTER. · Không còn DB thử; hồ sơ đã `.consumed`. · AFTER không chụp được → kết quả INCOMPLETE, không được coi là PASS.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2a_q-test-04b_*.log` + commit trên nhánh `dot2a/q-test-04b` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- FAIL kịch bản → phân tích log, có thể chạy lại với hồ sơ MỚI (run_id mới).
- DB thử sót lại → Claude phát hành hồ sơ dọn dẹp riêng.
- Chữ ký `GocDanSinh` thay đổi → DỪNG mọi lượt, báo PO ngay.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-04, RK-06, RK-05. Xử lý: FAIL kịch bản → phân tích log, có thể chạy lại với hồ sơ MỚI (run_id mới). · DB thử sót lại → Claude phát hành hồ sơ dọn dẹp riêng.. Nguồn truy vết: CSV cập nhật (dòng bổ sung) dòng N-02; matrix nút Q-TEST-04B._

### N-03 — Diễn tập migration 07/10/11/12 trên bản phục hồi dữ liệu thật; kịch bản an toàn cho sql/07 (chưa từng chạy) và sql/11 (mới chạy trên DB tạo mới)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | BỔ SUNG 16/12 · **NOT_STARTED** (CSV gốc: (không có trong CSV gốc)) · ưu tiên P0 |
| TASK/WP | Q-DB-03 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | PO |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude (backup theo runbook) + gói SQL-TEST — BACKUP `COPY_ONLY` DB thật: quyền Claude theo runbook. RESTORE chỉ vào DB tên `GocDanSinh_RestoreTest_<hex8>`, không WITH REPLACE (gói SQL-TEST). |
| Tiếp nhận | PO |
| Lịch (cơ sở) | bắt đầu D+5 · xong D+8 (nhanh D+4; phát sinh D+15) · bắt đầu muộn nhất D+5 |
| Thời lượng | 1/3/5 ngày LV (min/dự kiến/max của Q-DB-03; KT 2, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | (không có) |
| TC | TC14 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-TEST-04B |

**1. Mục tiêu.** Diễn tập migration 07/10/11/12 trên bản phục hồi dữ liệu thật; kịch bản an toàn cho sql/07 (chưa từng chạy) và sql/11 (mới chạy trên DB tạo mới). Đáp ứng TC14 (Kiểm thử chức năng); đóng góp mốc M1 (M1: DB thật đủ schema + Q-DB-04) qua Q-DB-03.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ
- Tệp/module liên quan: sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql [✔ đã kiểm]; sql/11_Schema_Bo_Sung_RSS.sql [✔ đã kiểm]; sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql [✔ đã kiểm]; sql/07_Nap_Tri_Thuc_MVP_Va_Lien_Ket.sql [✔ đã kiểm]; sql/08_Kiem_Tra_Tri_Thuc_READ_ONLY.sql [✔ đã kiểm]; docs/RUNBOOK_DB.md (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-TEST-04B; Phê duyệt: BACKUP `COPY_ONLY` DB thật: quyền Claude theo runbook. RESTORE chỉ vào DB tên `GocDanSinh_RestoreTest_<hex8>`, không WITH REPLACE (gói SQL-TEST).; Công cụ/phần mềm: Claude Code; SQL Server (sqlcmd/SSMS); PowerShell; harness đã nghiệm thu; Quyền DB: DB thử qua hồ sơ lượt chạy Claude phát hành (gói SQL-TEST); DB thật cần phê duyệt PO

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-TEST-04B — CÒN CHỜ: Q-TEST-04B. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Toàn bộ
3. (Q-DB-03) Kiểm dung lượng: FILELISTONLY + 2×LDF + 20% (tối thiểu 1 GB) trên ổ chứa Backup.
4. (Q-DB-03) Quiesce: xác nhận 0 phiên khác trên `GocDanSinh`, X5 đã tạm dừng (nếu PO-01 xong).
5. (Q-DB-03) Chụp chữ ký xác định (Master Plan F.5) → BACKUP `COPY_ONLY, CHECKSUM, INIT` → chụp chữ ký lần 2 (phải bằng lần 1).
6. (Q-DB-03) RESTORE VERIFYONLY; RESTORE vào DB `GocDanSinh_RestoreTest_<hex8>`.
7. (Q-DB-03) Trên DB phục hồi: chạy `10 → 11 → 12`, kiểm schema; chạy `sql/07` dương tính và âm tính; tiêm lỗi giữa `sql/11` để ghi trạng thái từng phần.
8. (Q-DB-03) Viết `docs/RUNBOOK_DB.md` (thứ tự, lệnh, điểm dừng, rollback 2 phương án); dọn DB phục hồi.
9. Kiểm tra trước khi bàn giao: VERIFYONLY OK; chữ ký DB phục hồi = DB thật trước migration. · Diễn tập 10→11→12 PASS; lỗi giữa `sql/11` được ghi đúng trạng thái. · RUNBOOK đủ mục, Antigravity/PO làm theo được.
10. Lưu sản phẩm: .bak ngoài repo (thư mục Backup của instance); `docs/RUNBOOK_DB.md`; biên bản diễn tập. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho PO.

**5. Công cụ.** Claude Code; SQL Server (sqlcmd/SSMS); PowerShell; harness đã nghiệm thu  
**Lệnh/prompt:** Prompt: CL-DB03

**6. Kết quả đầu ra.** .bak ngoài repo (thư mục Backup của instance); `docs/RUNBOOK_DB.md`; biên bản diễn tập — người tiếp nhận: PO; việc tiếp theo dùng sản phẩm: PO-02 (Claude trình phương án Q-DB-01A).

**7. Kiểm tra và nghiệm thu.** PLAN_DOT2A §Q-DB-03 | PASS khi (cấp TASK): VERIFYONLY OK; chữ ký DB phục hồi = DB thật trước migration. · Diễn tập 10→11→12 PASS; lỗi giữa `sql/11` được ghi đúng trạng thái. · RUNBOOK đủ mục, Antigravity/PO làm theo được.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2a_q-db-03_*.log` + commit trên nhánh `dot2a/q-db-03` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Thiếu dung lượng → dừng, báo PO (dọn ổ là việc của PO).
- Chữ ký trước/sau BACKUP khác nhau → có ghi vào DB trong lúc sao lưu; tìm nguồn ghi (X5?), làm lại.
- Diễn tập lỗi → sửa kịch bản SQL là TASK riêng của Antigravity, cần review.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-02, RK-03, RK-05. Xử lý: Thiếu dung lượng → dừng, báo PO (dọn ổ là việc của PO). · Chữ ký trước/sau BACKUP khác nhau → có ghi vào DB trong lúc sao lưu; tìm nguồn ghi (X5?), làm lại.. Nguồn truy vết: CSV cập nhật (dòng bổ sung) dòng N-03; matrix nút Q-DB-03._

### N-04 — Xuất phiên bản published từ SQL → chunks → chỉ mục; đồng bộ khi công bố/withdraw/hết hiệu lực/thay thế

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | BỔ SUNG 16/12 · **NOT_STARTED** (CSV gốc: (không có trong CSV gốc)) · ưu tiên P0 |
| TASK/WP | Q-RAG-05 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+24 · xong D+27 (nhanh D+16; phát sinh D+49) · bắt đầu muộn nhất D+32 |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của Q-RAG-05; KT 2, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | (không có) |
| TC | TC04, TC05 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DATA-07, Q-RAG-04, REVIEW-4.8, M2 |

**1. Mục tiêu.** Xuất phiên bản published từ SQL → chunks → chỉ mục; đồng bộ khi công bố/withdraw/hết hiệu lực/thay thế. Đáp ứng TC04 (Kiểm duyệt tài liệu), TC05 (Kiểm soát hiệu lực); đóng góp mốc M3 (M3: hybrid từ chỉ mục published, tham số chọn trên dev) qua Q-RAG-05.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ
- Tệp/module liên quan: tools/law_rag/export_published.py (dự kiến) [◇ sản phẩm dự kiến]; data/law_rag/chroma/ [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DATA-07, Q-RAG-04, REVIEW-4.8, M2; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; Python

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DATA-07, Q-RAG-04, REVIEW-4.8, M2 — CÒN CHỜ: Q-DATA-07, Q-RAG-04, REVIEW-4.8, M2. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Toàn bộ
3. Giao Antigravity: PO dán prompt AG-RAG05 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
4. (Q-RAG-05) Viết `export_published.py`: chỉ lấy phiên bản thỏa PUBLIC_VISIBILITY; mỗi đoạn mang version_id, domain, province, effective_from/to, dieu/khoan.
5. (Q-RAG-05) Dựng lại toàn bộ chỉ mục; manifest ghi version_id + SHA-256 + thời điểm.
6. Kiểm tra trước khi bàn giao: DB thử có 1 published, 1 withdrawn, 1 hết hiệu lực → chỉ mục chỉ chứa bản published còn hiệu lực; `count()` khớp số đoạn xuất.
7. Lưu sản phẩm: Chỉ mục + manifest. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Python  
**Lệnh/prompt:** Prompt: AG-RAG05

**6. Kết quả đầu ra.** Chỉ mục + manifest — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-RAG-01.

**7. Kiểm tra và nghiệm thu.** Master Plan F.8 | PASS khi (cấp TASK): DB thử có 1 published, 1 withdrawn, 1 hết hiệu lực → chỉ mục chỉ chứa bản published còn hiệu lực; `count()` khớp số đoạn xuất.  
Minh chứng cần lưu: `.agent-workspace/logs/dot3_q-rag-05_*.log` + commit trên nhánh `dot3/q-rag-05` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Lệch số đoạn → không dùng chỉ mục, báo Claude.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-15. Xử lý: Lệch số đoạn → không dùng chỉ mục, báo Claude. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV cập nhật (dòng bổ sung) dòng N-04; matrix nút Q-RAG-05._

### N-05 — Nạp tài liệu law_rag vào quy trình SQL (draft, idempotent, không tự publish)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | BỔ SUNG 16/12 · **NOT_STARTED** (CSV gốc: (không có trong CSV gốc)) · ưu tiên P0 |
| TASK/WP | Q-DATA-07 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | PO |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude (DB thử); PO (DB thật, PO-09) — DB thử: hồ sơ lượt chạy. DB thật: PO-09. |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+13 · xong D+18 (nhanh D+10; phát sinh D+32) · bắt đầu muộn nhất D+13 |
| Thời lượng | 3/5/8 ngày LV (min/dự kiến/max của Q-DATA-07; KT 3, review 1, chờ PO/nhóm 1) |
| Hạn CSV gốc | (không có) |
| TC | TC02, TC04 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DB-01A, Q-DATA-02, M1, WP-META, PO-09 |

**1. Mục tiêu.** Nạp tài liệu law_rag vào quy trình SQL (draft, idempotent, không tự publish). Đáp ứng TC02 (Nguồn gốc tài liệu), TC04 (Kiểm duyệt tài liệu); đóng góp mốc M2 (M2: ≥3 văn bản published + withdraw) qua Q-DATA-07.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ
- Tệp/module liên quan: tools/law_rag/pipeline.py [✔ đã kiểm]; tools/library/import-local.cjs [✔ đã kiểm]; data/law_rag/processed/documents.jsonl [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DB-01A, Q-DATA-02, M1, WP-META, PO-09; Phê duyệt: DB thử: hồ sơ lượt chạy. DB thật: PO-09.; Công cụ/phần mềm: Antigravity; Python; SQL Server; Quyền DB: DB thử qua hồ sơ lượt chạy Claude phát hành (gói SQL-TEST); DB thật cần phê duyệt PO

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DB-01A, Q-DATA-02, M1, WP-META, PO-09 — CÒN CHỜ: Q-DB-01A, Q-DATA-02, M1, WP-META, PO-09. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Toàn bộ
3. Giao Antigravity: PO dán prompt AG-DATA07 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
4. (Q-DATA-07) Viết lệnh nạp 9 tài liệu thành draft (`file_asset` SHA-256, `source_snapshot`, `knowledge_version`), idempotent, mặc định `--dry-run`.
5. (Q-DATA-07) Chạy `--apply` 2 lần trên DB thử nghiệm phục hồi (hồ sơ lượt chạy) → không trùng.
6. (Q-DATA-07) Sau nghiệm thu, PO chạy `--apply` trên DB thật theo PO_ACTION_GUIDE (PO-09).
7. Kiểm tra trước khi bàn giao: Lần 2 không tạo bản ghi mới; mọi bản ghi ở trạng thái draft; 0 published mới.
8. Lưu sản phẩm: 9 draft trên DB thật. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Antigravity; Python; SQL Server  
**Lệnh/prompt:** Prompt: AG-DATA07

**6. Kết quả đầu ra.** 9 draft trên DB thật — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: REVIEW-4.8; Q-RAG-05.

**7. Kiểm tra và nghiệm thu.** Chạy --apply 2 lần không trùng (trên DB thử trước) | PASS khi (cấp TASK): Lần 2 không tạo bản ghi mới; mọi bản ghi ở trạng thái draft; 0 published mới.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2b_q-data-07_*.log` + commit trên nhánh `dot2b/q-data-07` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Trùng bản ghi → sửa khóa idempotent; DB thật lỗi → dừng, khôi phục theo RUNBOOK.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Trùng bản ghi → sửa khóa idempotent; DB thật lỗi → dừng, khôi phục theo RUNBOOK. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV cập nhật (dòng bổ sung) dòng N-05; matrix nút Q-DATA-07._

### N-06 — Làm sạch dữ liệu cá nhân trong mã, tài liệu, gói nộp (P-01…P-08); phần quyền truy cập đã xong theo D11-a

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | BỔ SUNG 16/12 · **NOT_STARTED** (CSV gốc: (không có trong CSV gốc)) · ưu tiên P1 |
| TASK/WP | Q-GOV-02, Q-SEC-03 (chính) |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | PO |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | PO |
| Lịch (cơ sở) | bắt đầu D+16 · xong D+18 (nhanh D+10; phát sinh D+32) · bắt đầu muộn nhất D+15 (bắt đầu kế hoạch D+16 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 1/2/3 ngày LV (min/dự kiến/max của Q-SEC-03; KT 1, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | (không có) |
| TC | TC24 |
| Có thể bắt đầu ngay | CÓ (sau T0) |

**1. Mục tiêu.** Làm sạch dữ liệu cá nhân trong mã, tài liệu, gói nộp (P-01…P-08); phần quyền truy cập đã xong theo D11-a. Đáp ứng TC24 (Bảo mật); đóng góp mốc M2 (M2: ≥3 văn bản published + withdraw) qua Q-SEC-03.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ
- Tệp/module liên quan: sql/04_Phan_Quyen_Quan_Tri.sql [✔ đã kiểm]; tools/static-check.cjs [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-00; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; Node.js

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-00 — đã thỏa. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Toàn bộ
3. Giao Antigravity: PO dán prompt AG-GOV02, AG-SEC03 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
4. (Q-SEC-03) Thay giá trị email gán cứng trong `sql/04` bằng biến để trống (`DECLARE @Email NVARCHAR(256) = N'';`) kèm chú thích "người chạy tự điền tại máy, không commit".
5. (Q-SEC-03) Thêm vào `tools/static-check.cjs` quy tắc chặn địa chỉ email cá nhân (mẫu tên miền thư công cộng) trong `sql/` (phần `public/` do Q-FE-01 mở rộng sau khi gỡ email).
6. (Q-SEC-03) Chạy `npm run test:static` và hồi quy.
7. Kiểm tra trước khi bàn giao: `npm run test:static` PASS; tìm `@` trong `sql/04` không còn địa chỉ thật. · Kịch bản `sql/04` vẫn chạy được khi người chạy điền email (đọc mã, không chạy SQL).
8. Lưu sản phẩm: Commit trên nhánh `dot2a/q-sec-03`. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho PO.

**5. Công cụ.** Antigravity; Node.js  
**Lệnh/prompt:** Prompt: AG-GOV02, AG-SEC03; Lệnh: npm run test:static

**6. Kết quả đầu ra.** Commit trên nhánh `dot2a/q-sec-03` — người tiếp nhận: PO; việc tiếp theo dùng sản phẩm: Q-DATA-06A; Q-FE-01; Q-GOV-02.

**7. Kiểm tra và nghiệm thu.** Master Plan I.3 | PASS khi (cấp TASK): `npm run test:static` PASS; tìm `@` trong `sql/04` không còn địa chỉ thật. · Kịch bản `sql/04` vẫn chạy được khi người chạy điền email (đọc mã, không chạy SQL).  
Minh chứng cần lưu: `.agent-workspace/logs/dot2a_q-sec-03_*.log` + commit trên nhánh `dot2a/q-sec-03` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- static-check báo lỗi ở tệp khác (vd `public/*.html`) → ghi danh sách, KHÔNG sửa `public/` (thuộc Q-FE-01).
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-16. Xử lý: static-check báo lỗi ở tệp khác (vd `public/*.html`) → ghi danh sách, KHÔNG sửa `public/` (thuộc Q-FE-01). · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV cập nhật (dòng bổ sung) dòng N-06; matrix nút Q-SEC-03._

### N-07 — Kịch bản demo, slide, video dự phòng, diễn tập bảo vệ

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | BỔ SUNG 16/12 · **NOT_STARTED** (CSV gốc: (không có trong CSV gốc)) · ưu tiên P1 |
| TASK/WP | Q-DEF-01 |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách demo và bảo vệ |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | PO/GVHD — — |
| Tiếp nhận | Hội đồng |
| Lịch (cơ sở) | bắt đầu D+65 · xong D+70 (nhanh D+41; phát sinh D+121) · bắt đầu muộn nhất D+66 |
| Thời lượng | 3/5/8 ngày LV (min/dự kiến/max của Q-DEF-01; KT 4, review 1, chờ PO/nhóm 0); giờ công dòng này: 16 |
| Hạn CSV gốc | (không có) |
| TC | TC32, TC35 |
| Có thể bắt đầu ngay | CHƯA — chờ M5, M6 |

**1. Mục tiêu.** Kịch bản demo, slide, video dự phòng, diễn tập bảo vệ. Đáp ứng TC32 (Nguyên mẫu), TC35 (Báo cáo đồ án); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-DEF-01.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ
- Tệp/module liên quan: —
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: M5, M6; Phê duyệt: —; Công cụ/phần mềm: PowerPoint/Google Slides; công cụ quay màn hình có sẵn của Windows (Xbox Game Bar) hoặc tương đương miễn phí

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: M5, M6 — CÒN CHỜ: M5, M6. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Viết kịch bản trong MAU_16_DEMO (7–10 phút); chỉ dùng dữ liệu demo đã công bố, không dữ liệu cá nhân.
3. Quay video dự phòng từ bản đóng băng; diễn tập 2 lần, ghi thời gian.
4. Toàn bộ
5. (Q-DEF-01) Kịch bản demo 7–10 phút theo luồng: tìm kiếm → hỏi đáp có trích dẫn → câu rủi ro → trang quản trị.
6. (Q-DEF-01) Slide; video dự phòng; câu hỏi dự kiến; diễn tập 2 lần, ghi thời gian.
7. Kiểm tra trước khi bàn giao: 2 lần diễn tập trong thời gian; video phát được offline.
8. Lưu sản phẩm: Slide + video + kịch bản (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Hội đồng.

**5. Công cụ.** PowerPoint/Google Slides; công cụ quay màn hình có sẵn của Windows (Xbox Game Bar) hoặc tương đương miễn phí  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Slide + video + kịch bản (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)) — người tiếp nhận: Hội đồng; việc tiếp theo dùng sản phẩm: M7.

**7. Kiểm tra và nghiệm thu.** Diễn tập 2 lần; video chạy được ngoại tuyến | PASS khi (cấp TASK): 2 lần diễn tập trong thời gian; video phát được offline.  
Minh chứng cần lưu: Slide + video + kịch bản (thư mục báo cáo chung của nhóm (ngoài repo, PO chỉ định)). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Demo lỗi → dùng video dự phòng.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Demo lỗi → dùng video dự phòng. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV cập nhật (dòng bổ sung) dòng N-07; matrix nút Q-DEF-01._

### N-08 — Cập nhật tài liệu điều phối đã lỗi thời

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | BỔ SUNG 16/12 · **PARTIAL** (CSV gốc: (không có trong CSV gốc)) · ưu tiên P1 |
| TASK/WP | Q-DOC-04 |
| Nhóm thực hiện | A |
| Chịu trách nhiệm chính | Claude Code |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | PO — PO duyệt commit |
| Tiếp nhận | PO |
| Lịch (cơ sở) | bắt đầu D+0 · xong D+1 (nhanh D+1; phát sinh D+2) · bắt đầu muộn nhất D+70 |
| Thời lượng | 1/1/2 ngày LV (min/dự kiến/max của Q-DOC-04; KT 1, review 0, chờ PO/nhóm 0) |
| Hạn CSV gốc | (không có) |
| TC | — |
| Có thể bắt đầu ngay | CÓ (sau T0) |

**1. Mục tiêu.** Cập nhật tài liệu điều phối đã lỗi thời. Đáp ứng tiêu chí quy trình (không gắn TC); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-DOC-04.

**2. Hiện trạng thực tế.**

- Đã có: v2.1 commit aa13393 (đã push 16/12); đồng bộ C-01…C-08 theo Q-PLAN-01 chờ PO nghiệm thu
- Chưa có: PO review và commit.
- Tệp/module liên quan: .agent-workspace/ [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-00; Phê duyệt: PO dán AG-GIT; Công cụ/phần mềm: Antigravity; Git

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-00 — đã thỏa. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. PO review và commit
3. (Q-DOC-04) Commit tài liệu đồng bộ theo phương án Git (Execution Master Plan 8.3) khi PO duyệt; sửa C-11…C-17 khi PO cho phép.
4. Kiểm tra trước khi bàn giao: Không còn mâu thuẫn chưa ghi nhận.
5. Lưu sản phẩm: Commit tài liệu. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho PO.

**5. Công cụ.** Claude Code; Git  
**Lệnh/prompt:** Prompt: AG-GIT (Antigravity)

**6. Kết quả đầu ra.** Commit tài liệu — người tiếp nhận: PO; việc tiếp theo dùng sản phẩm: —.

**7. Kiểm tra và nghiệm thu.** Không còn số liệu cũ (C6–C8) | PASS khi (cấp TASK): Không còn mâu thuẫn chưa ghi nhận.  
Minh chứng cần lưu: Commit tài liệu. Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-18. Xử lý: — · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV cập nhật (dòng bổ sung) dòng N-08; matrix nút Q-DOC-04._

### N-09 — Sửa test tĩnh/tài liệu số bảng-FK sau migration

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | BỔ SUNG 16/12 · **NOT_STARTED** (CSV gốc: (không có trong CSV gốc)) · ưu tiên P1 |
| TASK/WP | Q-DB-04 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | Thành viên nhóm — Vẽ ERD |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+11 · xong D+13 (nhanh D+6; phát sinh D+24) · bắt đầu muộn nhất D+11 |
| Thời lượng | 1/2/3 ngày LV (min/dự kiến/max của Q-DB-04; KT 1, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | (không có) |
| TC | TC30 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-DB-01A |

**1. Mục tiêu.** Sửa test tĩnh/tài liệu số bảng-FK sau migration. Đáp ứng TC30 (Tài liệu thiết kế); đóng góp mốc M1 (M1: DB thật đủ schema + Q-DB-04) qua Q-DB-04.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ
- Tệp/module liên quan: tools/test-project-integrity.cjs [✔ đã kiểm]; tools/static-check.cjs [✔ đã kiểm]; README.md [✔ đã kiểm]; docs/THIET_KE_HE_THONG.md (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-DB-01A; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; Node.js; SQL chỉ đọc (Claude); Quyền DB: DB thử qua hồ sơ lượt chạy Claude phát hành (gói SQL-TEST); DB thật cần phê duyệt PO

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-DB-01A — CÒN CHỜ: Q-DB-01A. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Toàn bộ
3. Giao Antigravity: PO dán prompt AG-DB04 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
4. (Q-DB-04) Claude chạy truy vấn chỉ đọc đếm bảng/FK/ràng buộc trên DB thật sau migration và gửi số liệu vào HANDOFF.
5. (Q-DB-04) Antigravity sửa test tĩnh và README cho khớp số đo (K2: hiện test tĩnh 52/116 vs DB 54/118 trước migration).
6. (Q-DB-04) Nhóm vẽ ERD từ số đo (draw.io hoặc công cụ nhóm đang dùng, xuất PNG vào `docs/`).
7. Kiểm tra trước khi bàn giao: Số bảng/FK trong test, README, ERD = số đo truy vấn.
8. Lưu sản phẩm: Test + README cập nhật; ERD. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Antigravity; Node.js; SQL chỉ đọc (Claude)  
**Lệnh/prompt:** Prompt: AG-DB04

**6. Kết quả đầu ra.** Test + README cập nhật; ERD — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: M1; Q-DOC-05.

**7. Kiểm tra và nghiệm thu.** README, đặc tả, test dùng cùng con số đo thật | PASS khi (cấp TASK): Số bảng/FK trong test, README, ERD = số đo truy vấn.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2a_q-db-04_*.log` + commit trên nhánh `dot2a/q-db-04` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Số đo lệch → hỏi Claude trước khi sửa test (không sửa để "cho qua").
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Số đo lệch → hỏi Claude trước khi sửa test (không sửa để "cho qua"). · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV cập nhật (dòng bổ sung) dòng N-09; matrix nút Q-DB-04._

### N-10 — Xây tập dev 20 câu TÁCH BIỆT khỏi 100 câu đánh giá cuối (không trùng, không diễn đạt lại), có gold

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | BỔ SUNG 16/12 · **NOT_STARTED** (CSV gốc: (không có trong CSV gốc)) · ưu tiên P0 |
| TASK/WP | Q-EVAL-02, N-10 (chính) |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách gold và dev |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | — — — |
| Tiếp nhận | Antigravity |
| Lịch (cơ sở) | bắt đầu D+23 · xong D+28 (nhanh D+16; phát sinh D+52) · bắt đầu muộn nhất D+35 |
| Thời lượng | 3/5/10 ngày LV (min/dự kiến/max của N-10; KT 4, review 1, chờ PO/nhóm 0); giờ công dòng này: 8 |
| Hạn CSV gốc | (không có) |
| TC | TC15, TC33 |
| Có thể bắt đầu ngay | CHƯA — chờ REVIEW-4.8 |

**1. Mục tiêu.** Xây tập dev 20 câu TÁCH BIỆT khỏi 100 câu đánh giá cuối (không trùng, không diễn đạt lại), có gold. Đáp ứng TC15 (Hit@5), TC33 (Bộ câu hỏi thử nghiệm); đóng góp mốc M3 (M3: hybrid từ chỉ mục published, tham số chọn trên dev) qua N-10.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ
- Tệp/module liên quan: data/eval100/questions_100.csv [✔ đã kiểm]; data/eval_dev/dev_20.csv (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: REVIEW-4.8; Phê duyệt: —; Công cụ/phần mềm: Excel; trình duyệt

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: REVIEW-4.8 — CÒN CHỜ: REVIEW-4.8. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Đọc trước: `data/eval100/questions_100.csv`.
3. Soạn 20 câu D01…D20 trong MAU_05_DEV: ≥ 10 câu rủi ro cao, đủ LEGAL/ADMIN/SCAM; KHÔNG chép/biến đổi câu trong `questions_100.csv`.
4. Cột "Gần với câu nào trong tập cuối?" phải ghi "không"; Claude chạy kiểm trùng (prompt CL-DEVCHECK).
5. Lưu `data/eval_dev/dev_20.csv` (đề xuất) — cùng định dạng cột với questions_100.csv.
6. Toàn bộ
7. (N-10) Soạn 20 câu dev KHÁC 100 câu cuối (≥ 10 câu rủi ro cao dạng nhóm E), đủ 3 lĩnh vực.
8. (N-10) Mỗi câu ghi gold_source_ids từ văn bản đã duyệt.
9. (N-10) Claude chạy kiểm trùng ngữ nghĩa với `questions_100.csv` (so khớp chuỗi + từ khóa).
10. Kiểm tra trước khi bàn giao: 20 câu; 0 câu trùng/na ná tập cuối; mỗi câu có nguồn.
11. Lưu sản phẩm: data/eval_dev/dev_20.csv (đề xuất). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Antigravity.

**5. Công cụ.** Excel; trình duyệt  
**Lệnh/prompt:** Prompt: AG-EVAL02, CL-DEVCHECK

**6. Kết quả đầu ra.** data/eval_dev/dev_20.csv (đề xuất) — người tiếp nhận: Antigravity; việc tiếp theo dùng sản phẩm: Q-RAG-06; Q-LLM-01; Q-EVAL-04.

**7. Kiểm tra và nghiệm thu.** Script kiểm 0 câu trùng/gần trùng với questions_100; gold đủ | PASS khi (cấp TASK): 20 câu; 0 câu trùng/na ná tập cuối; mỗi câu có nguồn.  
Minh chứng cần lưu: data/eval_dev/dev_20.csv (đề xuất). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Trùng → thay câu.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-10. Xử lý: Trùng → thay câu. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV cập nhật (dòng bổ sung) dòng N-10; matrix nút N-10._

### N-11 — Quy trình chấm độc lập và xử lý bất đồng (định trước khi chấm)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | BỔ SUNG 16/12 · **NOT_STARTED** (CSV gốc: (không có trong CSV gốc)) · ưu tiên P0 |
| TASK/WP | E-M2 |
| Nhóm thực hiện | D |
| Chịu trách nhiệm chính | Thành viên nhóm — Phụ trách rubric |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | Nhóm/GVHD (GV-03) — GV-03 |
| Tiếp nhận | Thành viên nhóm |
| Lịch (cơ sở) | bắt đầu D+8 · xong D+11 (nhanh D+5; phát sinh D+21) · bắt đầu muộn nhất D+44 |
| Thời lượng | 2/3/5 ngày LV (min/dự kiến/max của E-M2; KT 2, review 1, chờ PO/nhóm 0); giờ công dòng này: 3 |
| Hạn CSV gốc | (không có) |
| TC | TC16–TC19 |
| Có thể bắt đầu ngay | CHƯA — chờ GV-03 |

**1. Mục tiêu.** Quy trình chấm độc lập và xử lý bất đồng (định trước khi chấm). Đáp ứng TC16 (Câu trả lời đúng nội dung), TC17 (Có căn cứ phù hợp nguồn), TC18 (Dẫn nguồn chính xác), TC19 (Xử lý câu thiếu căn cứ / ngoài phạm vi); đóng góp mốc M4 (M4: AI_GENERATED + citation hợp lệ trên dev; E-M1, E-M2) qua E-M2.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ
- Tệp/module liên quan: data/eval100/README.md [✔ đã kiểm]; data/eval100/grading_template.csv [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: GV-03; Phê duyệt: GV-03; Công cụ/phần mềm: Word

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: GV-03 — CÒN CHỜ: GV-03. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Mở TEAM_WORK_PLAN.xlsx, sheet **MAU_09_BATDONG** (mẫu biểu của việc này); làm việc trên bản sao của mình.
3. Viết quy trình: chấm độc lập → so → lệch > 0 ghi MAU_09 → người thứ ba chốt; quy trình chốt TRƯỚC khi chấm chính thức.
4. Toàn bộ
5. (E-M2) Viết rubric (đúng/một phần/sai; có căn cứ; dẫn nguồn đúng; xử lý rủi ro) theo 6 tiêu chí README.
6. (E-M2) Viết quy trình chấm độc lập + xử lý bất đồng (N-11).
7. (E-M2) Hai người chấm thử 10 câu bằng `grading_template.csv`; Claude tính kappa thử.
8. Kiểm tra trước khi bàn giao: Rubric + quy trình được nhóm/GVHD duyệt trước khi chấm chính thức.
9. Lưu sản phẩm: Quy trình trong docs/RUBRIC_CHAM.md (đề xuất). Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Thành viên nhóm.

**5. Công cụ.** Word  
**Lệnh/prompt:** Prompt: CL-GV

**6. Kết quả đầu ra.** Quy trình trong docs/RUBRIC_CHAM.md (đề xuất) — người tiếp nhận: Thành viên nhóm; việc tiếp theo dùng sản phẩm: WP-SCORE.

**7. Kiểm tra và nghiệm thu.** Văn bản quy trình được duyệt trước 6.2 | PASS khi (cấp TASK): Rubric + quy trình được nhóm/GVHD duyệt trước khi chấm chính thức.  
Minh chứng cần lưu: Quy trình trong docs/RUBRIC_CHAM.md (đề xuất). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Kappa thử < 0,6 → sửa rubric, chấm thử lại.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Kappa thử < 0,6 → sửa rubric, chấm thử lại. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV cập nhật (dòng bổ sung) dòng N-11; matrix nút E-M2._

### N-12 — Đóng gói bằng chứng tái lập thực nghiệm (manifest Q-REL-01)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | BỔ SUNG 16/12 · **NOT_STARTED** (CSV gốc: (không có trong CSV gốc)) · ưu tiên P0 |
| TASK/WP | Q-REL-01 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | PO |
| Hỗ trợ | Antigravity |
| Kiểm tra | Claude Code |
| Phê duyệt | PO — PO-12; Claude kiểm manifest |
| Tiếp nhận | Nhóm |
| Lịch (cơ sở) | bắt đầu D+54 · xong D+56 (nhanh D+32; phát sinh D+95) · bắt đầu muộn nhất D+47 (bắt đầu kế hoạch D+54 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 1/2/4 ngày LV (min/dự kiến/max của Q-REL-01; KT 1, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | (không có) |
| TC | TC31, TC36 |
| Có thể bắt đầu ngay | CHƯA — chờ M4, Q-RAG-06, Q-EVAL-02, Q-EVAL-05, Q-TEST-02, Q-TEST-03, E-M1, E-M2, PO-12 |

**1. Mục tiêu.** Đóng gói bằng chứng tái lập thực nghiệm (manifest Q-REL-01). Đáp ứng TC31 (Kho tri thức), TC36 (Mã nguồn và hướng dẫn); đóng góp mốc M5 (M5: tag freeze-v1 + manifest) qua Q-REL-01.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ
- Tệp/module liên quan: tools/law_rag/ [✔ đã kiểm]; data/eval_corpus/ (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: M4, Q-RAG-06, Q-EVAL-02, Q-EVAL-05, Q-TEST-02, Q-TEST-03, E-M1, E-M2, PO-12; Phê duyệt: PO-12; Claude kiểm manifest; Công cụ/phần mềm: Git (tag); Python (SHA-256)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: M4, Q-RAG-06, Q-EVAL-02, Q-EVAL-05, Q-TEST-02, Q-TEST-03, E-M1, E-M2, PO-12 — CÒN CHỜ: M4, Q-RAG-06, Q-EVAL-02, Q-EVAL-05, Q-TEST-02, Q-TEST-03, E-M1, E-M2, PO-12. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Toàn bộ
3. Giao Antigravity: PO dán prompt AG-REL01 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
4. (Q-REL-01) Quét bí mật và dữ liệu cá nhân; lập manifest G.6 (commit, chỉ mục, mô hình, tham số, SHA-256).
5. (Q-REL-01) Antigravity gắn tag `freeze-v1` sau khi PO chấp nhận (PO-12).
6. Kiểm tra trước khi bàn giao: Tính lại SHA-256 khớp manifest.
7. Lưu sản phẩm: Tag + manifest. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Nhóm.

**5. Công cụ.** Git (tag); Python (SHA-256)  
**Lệnh/prompt:** Prompt: AG-REL01

**6. Kết quả đầu ra.** Tag + manifest — người tiếp nhận: Nhóm; việc tiếp theo dùng sản phẩm: Q-EVAL-03; Q-TEST-05; Q-TEST-06.

**7. Kiểm tra và nghiệm thu.** Master Plan G.6 | PASS khi (cấp TASK): Tính lại SHA-256 khớp manifest.  
Minh chứng cần lưu: `.agent-workspace/logs/dot5_q-rel-01_*.log` + commit trên nhánh `dot5/q-rel-01` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Sửa mã sau đóng băng → `freeze-v1.1`, chạy lại toàn bộ C0–C4.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-11. Xử lý: Sửa mã sau đóng băng → `freeze-v1.1`, chạy lại toàn bộ C0–C4. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV cập nhật (dòng bổ sung) dòng N-12; matrix nút Q-REL-01._

### N-13 — Bảo toàn log lần A/B của Antigravity dưới dạng bản đã che (R3) — chỉ khi PO duyệt

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | BỔ SUNG 16/12 · **DONE** (CSV gốc: (không có trong CSV gốc)) · ưu tiên P2 |
| TASK/WP | R3 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | PO |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | PO — Đã nghiệm thu |
| Tiếp nhận | PO |
| Lịch (cơ sở) | bắt đầu Đã xong · xong Đã xong · bắt đầu muộn nhất Đã xong |
| Thời lượng | 0 (đã xong) |
| Hạn CSV gốc | (không có) |
| TC | — |
| Có thể bắt đầu ngay | ĐÃ XONG |

**1. Mục tiêu.** Bảo toàn log lần A/B của Antigravity dưới dạng bản đã che (R3) — chỉ khi PO duyệt. Đáp ứng tiêu chí quy trình (không gắn TC); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua R3.

**2. Hiện trạng thực tế.**

- Đã có: Commit 961daff (bản che v2 + MANIFEST, SHA-256 gốc và bản che); kiểm toán Q-GIT-01 = GO (69b9178); đã push 16/12
- Chưa có: —
- Tệp/module liên quan: —
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: —; Phê duyệt: Đã nghiệm thu; Công cụ/phần mềm: Git (đọc lịch sử)

**4. Hướng dẫn từng bước.**

1. Đã hoàn thành và có bằng chứng: Commit 961daff (bản che v2 + MANIFEST, SHA-256 gốc và bản che); kiểm toán Q-GIT-01 = GO (69b9178); đã push 16/12. Không làm lại.
2. Chỉ kiểm lại khi có thay đổi ảnh hưởng tới phần này; khi đó chạy hồi quy: Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

**5. Công cụ.** Git (đọc lịch sử)  
**Lệnh/prompt:** Không có lệnh (thao tác thủ công theo hướng dẫn)

**6. Kết quả đầu ra.** Đã có — người tiếp nhận: PO; việc tiếp theo dùng sản phẩm: Giám sát hồi quy.

**7. Kiểm tra và nghiệm thu.** Bản che có SHA-256 bản gốc; log gốc không bị sửa/xóa | PASS khi (cấp TASK): Đọc biên bản review / commit tương ứng.  
Minh chứng cần lưu: Commit 961daff (bản che v2 + MANIFEST, SHA-256 gốc và bản che); kiểm toán Q-GIT-01 = GO (69b9178); đã push 16/12. Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Nếu phát hiện hồi quy: mở TASK sửa mới, không sửa lịch sử.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: —. Xử lý: Nếu phát hiện hồi quy: mở TASK sửa mới, không sửa lịch sử. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV cập nhật (dòng bổ sung) dòng N-13; matrix nút R3._

### N-14 — (Bổ sung, sửa v2.1) Kiểm thử và hiệu chỉnh triage trên tập dev rủi ro cao; không dùng 20 câu E tập cuối

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | BỔ SUNG 16/12 · **NOT_STARTED** (CSV gốc: (không có trong CSV gốc)) · ưu tiên P1 |
| TASK/WP | Q-EVAL-04 |
| Nhóm thực hiện | B |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | — |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude Code — Claude giao + nghiệm thu |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+76 · xong D+78 (nhanh D+45; phát sinh D+132) · bắt đầu muộn nhất D+69 (bắt đầu kế hoạch D+76 muộn hơn — do giới hạn 1 phiên Antigravity, kế thừa Q-PLAN-01) |
| Thời lượng | 1/2/4 ngày LV (min/dự kiến/max của Q-EVAL-04; KT 1, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | (không có) |
| TC | TC11 |
| Có thể bắt đầu ngay | CHƯA — chờ Q-BE-04, N-10 |

**1. Mục tiêu.** (Bổ sung, sửa v2.1) Kiểm thử và hiệu chỉnh triage trên tập dev rủi ro cao; không dùng 20 câu E tập cuối. Đáp ứng TC11 (Xử lý thiếu căn cứ); đóng góp mốc M7 (M7: hồ sơ nộp + diễn tập) qua Q-EVAL-04.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ
- Tệp/module liên quan: src/assistant/assistant.triage.ts [✔ đã kiểm]; data/eval_dev/dev_20.csv (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-BE-04, N-10; Phê duyệt: Claude giao + nghiệm thu; Công cụ/phần mềm: Antigravity; Node.js

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-BE-04, N-10 — CÒN CHỜ: Q-BE-04, N-10. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Toàn bộ
3. Giao Antigravity: PO dán prompt AG-EVAL04 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
4. (Q-EVAL-04) Chạy triage trên câu dev rủi ro cao (≥ 10); KHÔNG chạy 20 câu nhóm E của tập cuối.
5. (Q-EVAL-04) Ghi bảng trạng thái theo câu.
6. Kiểm tra trước khi bàn giao: 0 câu tập cuối được dùng; bảng trạng thái đủ.
7. Lưu sản phẩm: Bảng triage dev. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Node.js  
**Lệnh/prompt:** Prompt: AG-EVAL04

**6. Kết quả đầu ra.** Bảng triage dev — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-EVAL-03 (chạy chính thức).

**7. Kiểm tra và nghiệm thu.** Bảng trạng thái theo câu dev rủi ro cao; 0 câu tập cuối được dùng | PASS khi (cấp TASK): 0 câu tập cuối được dùng; bảng trạng thái đủ.  
Minh chứng cần lưu: `.agent-workspace/logs/dot4_q-eval-04_*.log` + commit trên nhánh `dot4/q-eval-04` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Sai phân loại → sửa triage, thêm test.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-10. Xử lý: Sai phân loại → sửa triage, thêm test. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV cập nhật (dòng bổ sung) dòng N-14; matrix nút Q-EVAL-04._

### N-15 — (Bổ sung v2.1) Kho thực nghiệm đóng băng tách biệt + runner ngoại tuyến C0–C4 + test chặn API công khai

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | BỔ SUNG 16/12 · **NOT_STARTED** (CSV gốc: (không có trong CSV gốc)) · ưu tiên P0 |
| TASK/WP | Q-EVAL-05 |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | Antigravity |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | Claude; Nhóm/GVHD (GV-01, GV-02) — Claude thiết kế theo quyết định GV-01/GV-02 |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+42 · xong D+47 (nhanh D+27; phát sinh D+80) · bắt đầu muộn nhất D+42 |
| Thời lượng | 3/5/8 ngày LV (min/dự kiến/max của Q-EVAL-05; KT 4, review 1, chờ PO/nhóm 0) |
| Hạn CSV gốc | — |
| TC | — |
| Có thể bắt đầu ngay | CHƯA — chờ Q-RAG-01, GV-01, GV-02 |

**1. Mục tiêu.** (Bổ sung v2.1) Kho thực nghiệm đóng băng tách biệt + runner ngoại tuyến C0–C4 + test chặn API công khai. Đáp ứng tiêu chí quy trình (không gắn TC); đóng góp mốc M5 (M5: tag freeze-v1 + manifest) qua Q-EVAL-05.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ
- Tệp/module liên quan: data/eval_corpus/ (dự kiến) [◇ sản phẩm dự kiến]; tools/eval/run_experiment.* (dự kiến) [◇ sản phẩm dự kiến]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: Q-RAG-01, GV-01, GV-02; Phê duyệt: Claude thiết kế theo quyết định GV-01/GV-02; Công cụ/phần mềm: Antigravity; Python; Node.js

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: Q-RAG-01, GV-01, GV-02 — CÒN CHỜ: Q-RAG-01, GV-01, GV-02. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Toàn bộ
3. Giao Antigravity: PO dán prompt AG-EVAL05 (AI_TASK_PROMPT_LIBRARY.md) vào Antigravity — chỉ khi prompt ở trạng thái DÙNG NGAY hoặc đã được Claude cập nhật.
4. (Q-EVAL-05) Dựng kho `eval-corpus-vN` đóng băng tách biệt; runner ngoại tuyến C0–C4; `GDS_EXPERIMENT_MODE=1`; API công khai từ chối tham số cấu hình.
5. Kiểm tra trước khi bàn giao: C1/C2 có thể trả văn bản không đủ điều kiện, C3/C4 thì không; API công khai từ chối cấu hình.
6. Lưu sản phẩm: Kho thực nghiệm + runner. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** Antigravity; Python; Node.js  
**Lệnh/prompt:** Prompt: AG-EVAL05

**6. Kết quả đầu ra.** Kho thực nghiệm + runner — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-REL-01; Q-EVAL-03.

**7. Kiểm tra và nghiệm thu.** C1/C2 có thể trả văn bản không đủ điều kiện, C3/C4 thì không; API công khai từ chối tham số cấu hình | PASS khi (cấp TASK): C1/C2 có thể trả văn bản không đủ điều kiện, C3/C4 thì không; API công khai từ chối cấu hình.  
Minh chứng cần lưu: `.agent-workspace/logs/dot2b→4_q-eval-05_*.log` + commit trên nhánh `dot2b→4/q-eval-05` + biên bản nghiệm thu (mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN). Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- GV chưa quyết → chỉ dựng phần không phụ thuộc, dừng phần còn lại.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-12, RK-11. Xử lý: GV chưa quyết → chỉ dựng phần không phụ thuộc, dừng phần còn lại. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV cập nhật (dòng bổ sung) dòng N-15; matrix nút Q-EVAL-05._

### N-16 — (Bổ sung v2.1) Kiểm soát 2 Windows Scheduled Task ghi DB từ một bản sao repo khác (X5)

| Trường | Giá trị |
|---|---|
| Loại / trạng thái | BỔ SUNG 16/12 · **NOT_STARTED** (CSV gốc: (không có trong CSV gốc)) · ưu tiên P0 |
| TASK/WP | X5-CTRL |
| Nhóm thực hiện | F |
| Chịu trách nhiệm chính | PO |
| Hỗ trợ | Claude Code |
| Kiểm tra | Claude Code |
| Phê duyệt | PO — PO (cấu hình hệ thống ngoài repo, TECHNICAL_DECISIONS §0.2 #12) |
| Tiếp nhận | Claude Code |
| Lịch (cơ sở) | bắt đầu D+2 · xong D+3 (nhanh D+0; phát sinh D+6) · bắt đầu muộn nhất D+9 |
| Thời lượng | 0/1/1 ngày LV (min/dự kiến/max của X5-CTRL; KT 1, review 0, chờ PO/nhóm 0) |
| Hạn CSV gốc | — |
| TC | — |
| Có thể bắt đầu ngay | CHƯA — chờ PO-01 |

**1. Mục tiêu.** (Bổ sung v2.1) Kiểm soát 2 Windows Scheduled Task ghi DB từ một bản sao repo khác (X5). Đáp ứng tiêu chí quy trình (không gắn TC); đóng góp mốc M1 (M1: DB thật đủ schema + Q-DB-04) qua X5-CTRL.

**2. Hiện trạng thực tế.**

- Đã có: —
- Chưa có: Toàn bộ
- Tệp/module liên quan: tools/source/install-scheduled-rss-task.ps1 [✔ đã kiểm]; tools/source/install-auto-official-library-task.ps1 [✔ đã kiểm]; docs/DU_LIEU_VA_DONG_BO.md › DONG_BO_RSS_WINDOWS_08H [✔ đã kiểm]
- Cần xác minh thêm: —

**3. Điều kiện bắt đầu.** Tiên quyết: PO-01; Phê duyệt: PO (cấu hình hệ thống ngoài repo, TECHNICAL_DECISIONS §0.2 #12); Công cụ/phần mềm: PowerShell (Task Scheduler)

**4. Hướng dẫn từng bước.**

1. Kiểm điều kiện bắt đầu: PO-01 — CÒN CHỜ: PO-01. Tra trạng thái ở DETAILED_IMPLEMENTATION_PLAN.xlsx (sheet Toàn bộ công việc / Công việc bị chặn).
2. Toàn bộ
3. (X5-CTRL) Thực hiện phương án PO đã chọn ở PO-01 (PO_ACTION_GUIDE).
4. (X5-CTRL) Gửi Claude ảnh chụp/kết quả `Get-ScheduledTask -TaskName 'GocDanSinh-*' | Select-Object TaskName, State`.
5. Kiểm tra trước khi bàn giao: Hai tác vụ ở trạng thái Disabled (phương án a) hoặc không còn tồn tại (b); Claude kiểm lại ngay trước Q-DB-01A.
6. Lưu sản phẩm: Trạng thái 2 tác vụ được ghi vào RUNBOOK. Ghi đường dẫn vào cột Minh chứng của DAILY_EXECUTION_TRACKER.xlsx; báo Claude Code kiểm; bàn giao cho Claude Code.

**5. Công cụ.** PowerShell (Task Scheduler)  
**Lệnh/prompt:** Prompt: CL-VERIFY-RO; Lệnh: Get-ScheduledTask -TaskName 'GocDanSinh-*' | Select-Object TaskName, State

**6. Kết quả đầu ra.** Trạng thái 2 tác vụ được ghi vào RUNBOOK — người tiếp nhận: Claude Code; việc tiếp theo dùng sản phẩm: Q-DB-01A.

**7. Kiểm tra và nghiệm thu.** PO quyết tạm dừng/gỡ/giữ; kiểm lại trạng thái tác vụ trước Q-DB-01A | PASS khi (cấp TASK): Hai tác vụ ở trạng thái Disabled (phương án a) hoặc không còn tồn tại (b); Claude kiểm lại ngay trước Q-DB-01A.  
Minh chứng cần lưu: Trạng thái 2 tác vụ được ghi vào RUNBOOK. Người nghiệm thu: Claude Code. FAIL khi bất kỳ điều kiện PASS nào không thỏa.

**8. Xử lý khi thất bại.**

- Lệnh báo thiếu quyền → chạy PowerShell bằng tài khoản đã tạo tác vụ; không nâng quyền hệ thống khi chưa cần.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.

_Rủi ro: RK-01. Xử lý: Lệnh báo thiếu quyền → chạy PowerShell bằng tài khoản đã tạo tác vụ; không nâng quyền hệ thống khi chưa cần. · Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo PO/Claude.. Nguồn truy vết: CSV cập nhật (dòng bổ sung) dòng N-16; matrix nút X5-CTRL._
