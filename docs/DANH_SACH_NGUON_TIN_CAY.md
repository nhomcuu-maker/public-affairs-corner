# Danh sách nguồn tin cậy — Góc Dân Sinh

Bảng tổng hợp các nguồn tin cậy đang được cấu hình và sử dụng trong hệ thống (`tools/source/collect-sources.cjs`, `tools/law_rag/pipeline.py`, `src/admin/evidence-intake.service.ts`, `public/curated-official-catalog.json`).

## 1. Bảng nguồn tin cậy (kiểm tra thực tế ngày 17/12/2026)

| STT | Tên cơ quan | Tên miền | Loại nguồn | URL đã kiểm tra mở được | Kết quả HTTP | Mức | Ngày kiểm tra |
|---|---|---|---|---|---|---|---|
| 1 | Văn phòng Chính phủ (Công báo điện tử) | `congbao.chinhphu.vn` | Văn bản pháp luật / Công báo | https://congbao.chinhphu.vn/van-ban/luat-so-74-2025-qh15-45562.htm | HTTP 200 (Mở được) | nhà nước | 17/12/2026 |
| 2 | Văn phòng Chính phủ (Kho tệp văn bản) | `datafiles.chinhphu.vn` | Tệp PDF văn bản gốc có ký số | https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/74qh15.signed.pdf | HTTP 200 (Mở được) | nhà nước | 17/12/2026 |
| 3 | Cổng Thông tin điện tử Chính phủ (Hệ thống văn bản) | `vanban.chinhphu.vn` | Văn bản quy phạm pháp luật | https://vanban.chinhphu.vn/ | HTTP 200 (Mở được) | nhà nước | 17/12/2026 |
| 4 | Cổng Thông tin điện tử Chính phủ | `chinhphu.vn` | Văn bản & chỉ đạo điều hành | https://chinhphu.vn/?docid=198540&pageid=27160 | HTTP 200 (Mở được) | nhà nước | 17/12/2026 |
| 5 | Bộ Tư pháp (CSDL Quốc gia về VBPL) | `vbpl.vn` | Văn bản quy phạm pháp luật | https://vbpl.vn/ | HTTP 200 (Mở được) | nhà nước | 17/12/2026 |
| 6 | Văn phòng Chính phủ (Cổng Dịch vụ công Quốc gia) | `dichvucong.gov.vn` | Thủ tục hành chính | https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html | HTTP 200 (Mở được) | nhà nước | 17/12/2026 |
| 7 | Văn phòng Chính phủ (CSDL Thủ tục hành chính) | `vpcp.dichvucong.gov.vn` | Chi tiết thủ tục hành chính | https://vpcp.dichvucong.gov.vn/p/home/dvc-chi-tiet-thu-tuc-hanh-chinh.html?ma_thu_tuc=1.014748 | HTTP 200 (Mở được) | nhà nước | 17/12/2026 |
| 8 | Bảo hiểm xã hội Việt Nam | `baohiemxahoi.gov.vn` | Cảnh báo lừa đảo & chính sách BHXH | https://baohiemxahoi.gov.vn/tintuc/Pages/hoat-dong-he-thong-bao-hiem-xa-hoi.aspx?CateID=52&ItemID=25391 | HTTP 200 (Mở được) | nhà nước | 17/12/2026 |
| 9 | Bảo hiểm xã hội Việt Nam | `baohiemxahoi.gov.vn` | Cảnh báo lừa đảo mạo danh BHXH | https://baohiemxahoi.gov.vn/tintuc/Pages/hoat-dong-he-thong-bao-hiem-xa-hoi.aspx?CateID=52&itemID=24971 | HTTP 200 (Mở được) | nhà nước | 17/12/2026 |

## 2. Tên miền có trong cấu hình nhưng tạm thời lỗi khi kiểm tra

| Tên cơ quan | Tên miền | Loại nguồn | URL kiểm tra | Kết quả HTTP | Mức | Ngày kiểm tra | Ghi chú |
|---|---|---|---|---|---|---|---|
| Văn phòng Chính phủ (Cổng DVC - nhánh thủ tục) | `thutuc.dichvucong.gov.vn` | Thủ tục hành chính | https://thutuc.dichvucong.gov.vn/ | HTTP 503 | nhà nước | 17/12/2026 | Trả về 503 ở đường dẫn gốc; cần kiểm lại URL chi tiết hoặc dùng `vpcp.dichvucong.gov.vn` |

## 3. Đề xuất mở rộng danh mục theo 8 nhóm nội dung (chưa đưa vào allowlist kỹ thuật)

> **Lưu ý:** Đây là đề xuất mở rộng danh mục phục vụ phạm vi thông tin dân sinh của Góc Dân Sinh; không phải xác nhận toàn bộ các nguồn dưới đây đã được kiểm tra và đưa vào allowlist kỹ thuật của hệ thống. Mỗi nguồn khi đưa vào vận hành đều phải có: cơ quan chủ quản, nhóm thông tin, loại tài liệu được phép tiếp nhận, mức độ tin cậy, URL kiểm tra và ngày xác minh.

| STT | Nhóm thông tin | Nguồn đề xuất bổ sung | Nội dung khai thác |
|---|---|---|---|
| 1 | Pháp luật, chính sách | Quốc hội, Bộ Tư pháp, Công báo | Luật, nghị định, thông tư, chính sách mới |
| 2 | Thủ tục hành chính | Cổng dịch vụ công, cổng thông tin các địa phương | Hồ sơ, thành phần, lệ phí, thời hạn giải quyết |
| 3 | Lao động, việc làm | Bộ Nội vụ, cơ quan quản lý lao động địa phương | Việc làm, tiền lương, hợp đồng, trợ cấp |
| 4 | Y tế | Bộ Y tế, cơ quan y tế địa phương | Khám chữa bệnh, BHYT, chính sách y tế |
| 5 | Giáo dục | Bộ Giáo dục và Đào tạo, Sở Giáo dục và Đào tạo | Tuyển sinh, học phí, chính sách hỗ trợ học tập |
| 6 | An sinh xã hội | BHXH Việt Nam, cơ quan quản lý trợ giúp xã hội | BHXH, BHYT, BHTN, trợ cấp xã hội |
| 7 | Phòng chống lừa đảo | Bộ Công an, cơ quan chuyên trách an toàn thông tin, BHXH Việt Nam | Cảnh báo giả mạo, lừa đảo, chiếm đoạt tài sản |
| 8 | Bảo vệ quyền lợi người dân | Bộ Công Thương, cơ quan bảo vệ người tiêu dùng | Khiếu nại, hàng giả, gian lận thương mại, quyền lợi người tiêu dùng |

## 4. Nguồn cảnh báo lừa đảo đề xuất bổ sung (kiểm tra HTTP ngày 17/12/2026)

| Tên cơ quan | Tên miền | Loại nguồn | URL kiểm tra | Kết quả HTTP | Mức | Ngày kiểm tra | Trạng thái tích hợp |
|---|---|---|---|---|---|---|---|
| Bộ Công an | `www.mps.gov.vn` | Cảnh báo từ cơ quan công an | https://www.mps.gov.vn/ | HTTP 200 (Mở được) | Mức 1 (nhà nước) | 17/12/2026 | Đề xuất — chưa vào allowlist |
| Bảo hiểm xã hội Việt Nam | `baohiemxahoi.gov.vn` | Cảnh báo giả mạo liên quan BHXH | https://baohiemxahoi.gov.vn/ | HTTP 200 (Mở được) | Mức 1 (nhà nước) | 17/12/2026 | Đã có tên miền; bổ sung bài cảnh báo |
| Cổng cảnh báo an toàn thông tin Việt Nam | `canhbao.ncsc.gov.vn` | Cảnh báo nguy cơ an toàn thông tin | https://canhbao.ncsc.gov.vn/ | HTTP 000 (Không kết nối / timeout) | Mức 1 (nhà nước) | 17/12/2026 | Cần kiểm tra lại kết nối trước khi đưa vào allowlist |

## 5. Phân loại nguồn theo 3 mức & khuyến nghị quy mô

| Mức | Loại nguồn | Cách xử lý |
|---|---|---|
| **Mức 1** | Cơ quan nhà nước, cổng thông tin chính thức, cơ sở dữ liệu chính thức | Ưu tiên tiếp nhận, nhưng vẫn qua Kiểm duyệt viên (TV-B) và Người phê duyệt (TV-C) |
| **Mức 2** | Báo chí chính thống, cơ quan báo chí có nguồn dẫn rõ ràng | TV-B kiểm tra nguồn dẫn và đối chiếu thông tin |
| **Mức 3** | Tổ chức xã hội, đơn vị chuyên môn, nguồn ngoài nhà nước khác | Xếp rủi ro cao, cần xác minh độc lập; quản lý tách nhóm riêng, không xếp ngang nguồn nhà nước |

- **Giai đoạn đầu:** khoảng **20–30 tên miền chính thức**, tập trung vào các lĩnh vực Góc Dân Sinh thực sự hỗ trợ.
- **Giai đoạn tiếp theo:** bổ sung cổng thông tin của tỉnh, thành phố và cơ quan chuyên môn địa phương.

