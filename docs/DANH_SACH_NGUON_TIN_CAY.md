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

## 3. Nguồn mức "khác" (chỉ tham khảo, rủi ro cao nếu nhập)
- Hiện trong danh sách allowlist kỹ thuật của hệ thống (`evidence-intake.service.ts`, `collect-sources.cjs`, `pipeline.py`) **chưa bổ sung nguồn mức `"khác"`** (báo chí chính thống hoặc nguồn ngoài nhà nước).
- Theo quy trình kiểm duyệt mới: mọi tài liệu từ nguồn mức `"khác"` đều tự động xếp vào **rủi ro cao** và bắt buộc qua Kiểm duyệt viên (TV-B) xác minh độc lập trước khi công bố.
