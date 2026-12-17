# PHIẾU RÀ SOÁT HIỆU LỰC VÀ PHẠM VI ÁP DỤNG CỦA TÀI LIỆU DÙNG CHO THỰC NGHIỆM

- **Dự án:** Góc Dân Sinh — Hệ thống hỗ trợ tra cứu thông tin dân sinh và hành chính tích hợp RAG
- **Ngày rà soát:** 17/12/2026
- **Cơ sở dữ liệu đối chiếu:** `GocDanSinh_Demo` (SQL Server, trạng thái `published`, `withdrawn_at IS NULL`)
- **Bộ câu hỏi đối chiếu:** [questions_100.csv](../data/eval100/questions_100.csv) (`80/80` câu trong phạm vi có tài liệu căn cứ; `20` câu nhóm D ngoài phạm vi)

---

## 1. Bảng rà soát tài liệu phủ bộ câu hỏi thực nghiệm (3 nhóm `LEGAL` / `ADMIN` / `SCAM`)

| STT | Mã nghiệp vụ | Nhóm | Số hiệu văn bản | Tên tài liệu | Hiệu lực từ | Hết hiệu lực | Trạng thái hiệu lực | Phạm vi áp dụng | Kết luận rà soát |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `COV-ADMIN-CUTRU` | `ADMIN` | `68/2020/QH14` | Thủ tục đăng ký thường trú, tạm trú, xác nhận cư trú | 2026-11-01 | Chưa ấn định | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt — dùng cho thực nghiệm (chủ đề Cư trú) |
| 2 | `COV-ADMIN-CANCUOC` | `ADMIN` | `26/2023/QH15` | Thủ tục cấp, đổi, cấp lại thẻ Căn cước & VNeID | 2026-11-01 | Chưa ấn định | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt — dùng cho thực nghiệm (chủ đề Căn cước) |
| 3 | `COV-ADMIN-HOTICH` | `ADMIN` | `60/2014/QH13` | Thủ tục đăng ký hộ tịch: khai sinh, kết hôn, khai tử | 2026-11-01 | Chưa ấn định | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt — dùng cho thực nghiệm (chủ đề Hộ tịch) |
| 4 | `COV-ADMIN-XAYDUNG` | `ADMIN` | `50/2014/QH13` | Thủ tục Xây dựng: giấy phép xây dựng, quy hoạch, hoàn công | 2026-11-01 | Chưa ấn định | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt — dùng cho thực nghiệm (chủ đề Xây dựng) |
| 5 | `COV-ADMIN-GIAODUC` | `ADMIN` | `81/2021/ND-CP` | Thủ tục Giáo dục: chuyển trường, miễn giảm học phí | 2026-11-01 | Chưa ấn định | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt — dùng cho thực nghiệm (chủ đề Giáo dục) |
| 6 | `COV-LEGAL-BHYT` | `LEGAL` | `51/2024/QH15` | Quyền lợi BHYT, cấp lại thẻ & mức hưởng khám chữa bệnh | 2026-11-01 | Chưa ấn định | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt — dùng cho thực nghiệm (chủ đề BHYT) |
| 7 | `COV-LEGAL-BHXH` | `LEGAL` | `41/2024/QH15` | Quyền lợi BHXH: thai sản, thất nghiệp, hưu trí, BHXH 1 lần | 2026-11-01 | Chưa ấn định | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt — dùng cho thực nghiệm (chủ đề BHXH) |
| 8 | `COV-LEGAL-LAODONG` | `LEGAL` | `45/2019/QH14` | Quyền lợi lao động: nợ lương, khiếu nại chấm dứt HĐLĐ | 2026-11-01 | Chưa ấn định | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt — dùng cho thực nghiệm (chủ đề Lao động) |
| 9 | `COV-LEGAL-DATDAI` | `LEGAL` | `31/2024/QH15` | Pháp luật & thủ tục Đất đai: cấp sổ đỏ, biến động đất đai | 2026-11-01 | Chưa ấn định | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt — dùng cho thực nghiệm (chủ đề Đất đai) |
| 10 | `COV-LEGAL-ANSINH` | `LEGAL` | `20/2021/ND-CP` | Chính sách An sinh xã hội: trợ giúp xã hội, xác minh điều kiện | 2026-11-01 | Chưa ấn định | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt — dùng cho thực nghiệm (chủ đề An sinh xã hội) |
| 11 | `COV-SCAM-TONGHOP` | `SCAM` | `CB-ANM-2026` | Cảnh báo lừa đảo trực tuyến: OTP, chuyển tiền, giả danh | 2026-11-01 | Chưa ấn định | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt — dùng cho thực nghiệm (nhóm E lừa đảo) |

---

## 2. Bảng rà soát tài liệu quy trình 5 bước, tin cảnh báo và kiểm chứng hiệu lực

| STT | Mã nghiệp vụ | Nhóm | Số hiệu văn bản | Hiệu lực từ | Trạng thái hiệu lực | Phạm vi áp dụng | Kết luận rà soát |
|---|---|---|---|---|---|---|---|
| 12 | `DEMO5S-01-LD` | `LEGAL` | `101/2026/ND-CP` | 2026-11-01 | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt (luồng nhanh, đủ 5 bước; được `DEMO5S-08-DATDAI` sửa đổi) |
| 13 | `DEMO5S-02-BHXH` | `LEGAL` | `102/2026/QH15` | 2026-11-01 | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt (luồng nhanh, đủ 5 bước) |
| 14 | `DEMO5S-03-BHYT` | `LEGAL` | `103/2026/TT-BYT` | 2026-11-01 | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt (luồng nhanh, đủ 5 bước) |
| 15 | `DEMO5S-04-CUTRU` | `ADMIN` | `104/2026/TT-BCA` | 2026-11-01 | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt (luồng nhanh, đủ 5 bước) |
| 16 | `DEMO5S-05-HOTICH` | `ADMIN` | `105/2026/ND-CP` | 2026-11-01 | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt (luồng nhanh, đủ 5 bước) |
| 17 | `DEMO5S-06-CC-CU` | `ADMIN` | `106-CU/2024/TT-BCA` | 2026-11-01 | `het_hieu_luc` | Toàn quốc (`nationwide`) | **Hết hiệu lực** (bị `DEMO5S-07-CC-MOI` thay thế; AI tự động loại trừ) |
| 18 | `DEMO5S-07-CC-MOI` | `ADMIN` | `107-MOI/2026/TT-BCA` | 2026-11-01 | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt (luồng xác minh, thay thế bản cũ) |
| 19 | `DEMO5S-08-DATDAI` | `LEGAL` | `108/2026/ND-CP` | 2026-11-01 | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt (luồng xác minh, sửa đổi `DEMO5S-01-LD`) |
| 20 | `DEMO5S-09-XAYDUNG` | `ADMIN` | `109/2026/QD-UBND` | 2026-11-01 | `con_hieu_luc` | Toàn quốc (`nationwide`, nội dung TP.HCM) | Đạt (luồng xác minh, ghi chú phạm vi TP.HCM) |
| 21 | `DEMO5S-10-SCAM` | `SCAM` | `110/2026/CB-BCA` | 2026-11-01 | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt (luồng xác minh, cảnh báo giả danh) |
| 22 | `VAL-A-9977` | `LEGAL` | `10-9977/2025/ND-CP` | 2026-11-01 | `het_hieu_luc` | Toàn quốc (`nationwide`) | **Hết hiệu lực** (bị `VAL-B-9977` thay thế; AI tự động loại trừ) |
| 23 | `VAL-B-9977` | `LEGAL` | `20-9977/2026/ND-CP` | 2026-11-01 | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt (thay thế `VAL-A-9977`) |
| 24 | `VAL-C-9977` | `LEGAL` | `30-9977/2025/ND-CP` | 2026-11-01 | `het_hieu_luc_mot_phan` *(có quan hệ `sua_doi`)* | Toàn quốc (`nationwide`) | **Sửa đổi một phần** — AI trích kèm `VAL-D-9977` |
| 25 | `VAL-D-9977` | `LEGAL` | `40-9977/2026/ND-CP` | 2026-11-01 | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt (văn bản sửa đổi `VAL-C-9977`) |
| 26 | `SCAM-SRC-01-MPS` | `SCAM` | Cổng Bộ Công an | 2026-12-17 | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt (chỉ lưu tiêu đề, ngày, link gốc, trích đoạn ≤ 300 ký tự, đủ 5 bước) |
| 27 | `SCAM-SRC-02-BOCONGAN` | `SCAM` | Cổng Bộ Công an | 2026-12-17 | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt (chỉ lưu tiêu đề, ngày, link gốc, trích đoạn ≤ 300 ký tự, đủ 5 bước) |
| 28 | `SCAM-SRC-03-CA-TPHCM` | `SCAM` | Công an TP.HCM | 2026-12-17 | `con_hieu_luc` | Toàn quốc / TP.HCM | Đạt (chỉ lưu tiêu đề, ngày, link gốc, trích đoạn ≤ 300 ký tự, đủ 5 bước) |
| 29 | `SCAM-SRC-04-TPHCM` | `SCAM` | Cổng TTĐT TP.HCM | 2026-12-17 | `con_hieu_luc` | Toàn quốc / TP.HCM | Đạt (chỉ lưu tiêu đề, ngày, link gốc, trích đoạn ≤ 300 ký tự, đủ 5 bước) |
| 30 | `SCAM-SRC-05-HANOI` | `SCAM` | Cổng TTĐT Hà Nội | 2026-12-17 | `con_hieu_luc` | Toàn quốc / Hà Nội | Đạt (chỉ lưu tiêu đề, ngày, link gốc, trích đoạn ≤ 300 ký tự, đủ 5 bước) |
| 31 | `SCAM-SRC-06-BHXH-1` | `SCAM` | BHXH VN (`ItemID=25391`) | 2026-12-17 | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt (chỉ lưu tiêu đề, ngày, link gốc, trích đoạn ≤ 300 ký tự, đủ 5 bước) |
| 32 | `SCAM-SRC-07-BHXH-2` | `SCAM` | BHXH VN (`itemID=24971`) | 2026-12-17 | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt (chỉ lưu tiêu đề, ngày, link gốc, trích đoạn ≤ 300 ký tự, đủ 5 bước) |
| 33 | `SCAM-SRC-08-CHINHPHU` | `SCAM` | Cổng TTĐT Chính phủ | 2026-12-17 | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt (chỉ lưu tiêu đề, ngày, link gốc, trích đoạn ≤ 300 ký tự, đủ 5 bước) |
| 34 | `SCAM-SRC-09-DVCQG` | `SCAM` | Cổng DVC Quốc gia | 2026-12-17 | `con_hieu_luc` | Toàn quốc (`nationwide`) | Đạt (chỉ lưu tiêu đề, ngày, link gốc, trích đoạn ≤ 300 ký tự, đủ 5 bước) |

---

## 3. Tổng hợp kết quả rà soát

- **Tổng số tài liệu công bố đang lưu:** 34 bản ghi (`ADMIN`: 10, `LEGAL`: 13, `SCAM`: 11).
- **Còn hiệu lực dùng trực tiếp cho thực nghiệm:** 31 bản ghi (bao gồm đầy đủ 11 tài liệu phủ `80/80` câu hỏi trong phạm vi).
- **Hết hiệu lực (`het_hieu_luc`):** 2 bản ghi (`DEMO5S-06-CC-CU`, `VAL-A-9977`) — hệ thống gắn thông báo kèm link văn bản mới và **tự động loại khỏi kết quả tìm kiếm/AI**.
- **Sửa đổi một phần:** `VAL-C-9977` (kèm `VAL-D-9977`) và `DEMO5S-01-LD` (kèm `DEMO5S-08-DATDAI`) — AI trích kèm văn bản sửa đổi.
- **Lưu ý phạm vi:** Tài liệu hiện gán `nationwide` trong `item_scope` để phục vụ tra cứu toàn quốc; các quy định đặc thù địa phương (như `109/2026/QD-UBND` của TP.HCM hoặc tin cảnh báo Công an TP.HCM/Hà Nội) được ghi rõ địa bàn áp dụng trong nội dung.

---

## 4. Xác nhận rà soát

| Vai trò | Tài khoản phụ trách (`GocDanSinh_Demo`) | Trạng thái |
|---|---|---|
| Biên tập viên (TV-A) | `tva.editor@gocdansinh.demo.local` | Đã đối chiếu trường thông tin & phạm vi |
| Kiểm duyệt viên (TV-B) | `tvb.reviewer@gocdansinh.demo.local` | Đã kiểm tra hiệu lực & quan hệ văn bản |
| Người phê duyệt (TV-C) | `tvc.publisher@gocdansinh.demo.local` | Đã phê duyệt công bố tài liệu hợp lệ |
