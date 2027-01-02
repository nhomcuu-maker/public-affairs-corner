# Góc Dân Sinh: bối cảnh và tiến độ cho Claude

> Claude Code tự đọc tệp này khi mở dự án. Trả lời người dùng bằng **tiếng Việt**, dùng từ dễ hiểu.
> **Cập nhật lần cuối: 02/01/2027 (chỉ Quản trị chính được tự duyệt, đổi lĩnh vực, cơ quan tiếp nhận không bắt buộc; mục 4, 6); cùng ngày: nâng cấp chatbot, mục 5; trước đó: 31/12/2026 (đánh giá trợ lý trên web thật, mục 5); trước đó: 29/12/2026 (trợ lý: che thông tin, khuôn JSON, chọn đoạn liên quan, mục 5; danh sách cơ quan tiếp nhận hồ sơ, mục 5); trước đó: 26/12/2026 (đồng bộ web → SQL Server, sửa tệp SQL, mục 5); trước đó: 22/12/2026 khuya (quét lại lần nữa, thêm Q15–Q18 ở mục 5; sửa các lỗi tìm thấy khi quét, chưa commit; viết lại báo cáo theo quy cách Khoa và xuất Word; sửa công cụ chấm; trước đó: quét toàn dự án, thêm danh sách phát hiện mới ở mục 5; chiều: trang kiểm tra 200 câu dễ dùng hơn, sẵn sàng phát cho nhóm; bỏ Phiếu 1, sửa Chương 1 báo cáo; Phiếu 2 đổi thành phiếu tự điền; sao lưu CSDL web thật xong; tệp SQL 17, 18, 19 đã chạy từ 21/12; mã đến commit `91ed49b` đã lên web thật; sửa nhãn "chưa có người đối chiếu"; công cụ đo Context Recall; trước đó 22/12 sáng: ô nhập giấy tờ, lệ phí cho thủ tục; trước đó 21/12: luồng duyệt nhanh, đề xuất gỡ công bố, khôi phục trong 1 phút, bộ 200 câu đánh giá, trang kiểm tra tài liệu).** Đầu mỗi phiên, hệ thống tự liệt kê các commit mà tệp này chưa ghi. Khi hai bên khác nhau, tin mã nguồn và sửa lại tệp này.

**Mục lục:** [1. Đồ án](#1-đồ-án) · [2. Mốc thời gian](#2-mốc-thời-gian) · [3. Kiến trúc](#3-kiến-trúc) · [4. Quy trình 5 bước](#4-quy-trình-5-bước-và-vai-trò) · [5. Tiến độ](#5-tiến-độ) · [6. Trang quản trị](#6-trang-quản-trị-việc-đang-bàn) · [7. Quy tắc](#7-quy-tắc-làm-việc) · [8. Tài liệu](#8-đọc-thêm-ở-đâu)

## 1. Đồ án

Đồ án tốt nghiệp: cổng tra cứu thông tin dân sinh có trợ lý hỏi đáp dựa trên kho tri thức đã kiểm duyệt. Có 3 lĩnh vực:

- **LEGAL**: pháp luật và quyền lợi.
- **ADMIN**: thủ tục hành chính (thí điểm TP.HCM).
- **SCAM**: cảnh báo lừa đảo.

Phạm vi: hoàn thiện nguyên mẫu đang có, không mở thêm lĩnh vực. Tiêu chí nghiệm thu là TC01–TC36, xem [docs/CHECKLIST_TC01_TC36.md](docs/CHECKLIST_TC01_TC36.md).

Nhóm: **PO** (trưởng nhóm, quản trị) và 3 thành viên gọi bằng mã **TV-A, TV-B, TV-C**. Không ghi tên thật vào kho mã.

Web đang chạy: https://goc-dan-sinh.onrender.com (kiểm tra nhanh: `/api/health`).

## 2. Mốc thời gian

| Hạn | Mốc |
|---|---|
| 24/12 | Đủ tài liệu thật, AI trả lời có trích dẫn |
| 29/12 | Đóng băng mã nguồn, gắn nhãn `freeze-v1` |
| 02/01/2027 | Có kết quả thực nghiệm |
| **05/01/2027** | **Nộp đồ án** |

## 3. Kiến trúc

- **Backend:** NestJS 11, TypeScript, trong `src/`. Một máy chủ phục vụ cả `public/` và `/api`.
- **Giao diện:** HTML/CSS/JavaScript thuần trong `public/`, không dùng framework.
- **CSDL chạy được trên hai hệ:** SQL Server (`sql/`, máy cá nhân) và PostgreSQL/Supabase (`db/postgres/`, web thật). Đổi bảng hay thủ tục ở một bên thì **phải đổi cả bên kia**.
- **Trợ lý:** `src/assistant`. Tìm tài liệu bằng từ khóa trong CSDL (`src/search`), kết hợp bộ phân loại ý định. Nối được mô hình qua Ollama hoặc API tương thích OpenAI. **Web thật dùng Groq `qwen/qwen3.8-27b` từ 21/12** (4 biến `AI_PROVIDER`, `AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY` trên Render).
- **RAG bằng Python** (BM25, Chroma, kết hợp) nằm riêng ở `tools/law_rag`, **chưa nối vào web**. Không mô tả trong báo cáo là web đã dùng phần này.
  - Mô hình nhúng mặc định là MiniLM. Ngày 20/12 đã thêm lựa chọn `--embedding nemotron` (NVIDIA Nemotron-3.5-Embed-1B, mô hình mở, chạy trên máy, không qua NVIDIA NIM), khai báo ở `embedding_models.py`. Đã có mã, đã kiểm thử, đã tải mô hình (3,1 GB) về máy PO; chạy bằng `float32` vì `bfloat16` chậm hơn khoảng 6 lần trên CPU máy này (khoảng 3 giây so với 20 giây mỗi đoạn). Đã lập chỉ mục riêng đủ 389 đoạn trên máy PO (khoảng 20 phút).
  - Đo ngày 21/12 trên 12 câu dev (Hit@5): chỉ BM25 11/12; chỉ vector: MiniLM 7/12, Nemotron 12/12; kết hợp: MiniLM 8–9/12, Nemotron 11–12/12. Nemotron mất khoảng 0,4 giây mỗi câu sau khi nạp, cần khoảng 6 GB RAM. Đây là thử nhanh trên bộ quá nhỏ và nhiều câu có sẵn số hiệu văn bản: không dùng làm kết quả thực nghiệm.
  - Nemotron-3.5-Rerank-1B: để sau. NeMo Guardrails: không thêm, vì phải chạy thêm dịch vụ Python cạnh web.
- **Đưa lên mạng:** Render dùng `Dockerfile` và `render.yaml`. GitHub Pages tự chạy khi push `main` và chỉ triển khai nếu kiểm thử đạt.

## 4. Quy trình 5 bước và vai trò

**PO đã chốt ngày 20/12/2026** theo góp ý của giảng viên hướng dẫn (GVHD). Bản chi tiết: [docs/KIEM_DUYET_VA_TAI_KHOAN.md](docs/KIEM_DUYET_VA_TAI_KHOAN.md#quy-trình-duyệt-tài-liệu-5-bước-bản-chốt-20122026). Phần mềm đã có mã cho cả 5 bước (luồng nhanh và Người phê duyệt trả lại xong 21/12 khuya), mã đã lên web thật 22/12, xem [mục 6](#6-trang-quản-trị-việc-đang-bàn). Bản đặc tả trang quản trị (tệp Word SRS của PO, ngoài kho mã) đã sửa 21/12 cho khớp quy trình này.

1. **Tiếp nhận, đối chiếu** với bản gốc, một người làm cả hai: Biên tập viên.
2. **Kiểm tra tự động**: URL, SHA-256, trùng lặp, trường bắt buộc, ngày tháng.
3. **Phân loại rủi ro**: rủi ro thấp duyệt nhanh, đi thẳng bước 4; rủi ro cao do Kiểm duyệt viên xác minh.
4. **Phê duyệt, công bố**: Người phê duyệt. Không ai được duyệt bài mình nhập hoặc gửi, **trừ tài khoản Quản trị chính** (PO chốt 02/01/2027). Văn bản cũ chỉ đổi trạng thái từ bước này.
5. **Quản lý hiệu lực và hậu kiểm**: Kiểm duyệt viên rà soát, Người phê duyệt gỡ công bố. Văn bản hết hiệu lực bị loại khỏi câu trả lời của AI; giữ mọi phiên bản cũ.

| Vai trò | Mã trong hệ thống | Người |
|---|---|---|
| Biên tập viên | `author`, `editor` | TV-A |
| Kiểm duyệt viên | `reviewer` | TV-B |
| Người phê duyệt | `publisher` | TV-C |
| Quản trị | `admin` | PO |

Mã chính: `src/admin/workflow.service.ts`, `src/admin/auto-check.service.ts`, `db/postgres/05_quy_trinh_5_buoc_va_hieu_luc.sql`, `sql/13_Quy_Trinh_5_Buoc_Va_Hieu_Luc.sql`.

## 5. Tiến độ

**02/01/2027, danh sách thủ tục dạng thẻ (đã có mã, đã xem thử trên máy với dữ liệu web thật, máy tính và điện thoại; **chưa commit, chưa lên web thật**):** trang "Thủ tục hành chính" hiện mỗi thủ tục một thẻ có biểu tượng, màu theo nhóm (đoán theo tên, `TOPICS` trong `public/js/gds-locations.js`), mã thủ tục, tổng số; tóm tắt trùng tên thì ẩn; bấm cả thẻ để mở. Danh sách gập trong một thanh tiêu đề, rê chuột thì mở, bấm thì giữ mở; hai tiêu đề "Nhóm thủ tục phổ biến" và "Danh mục thủ tục hành chính" làm nổi bật (CSS ở `gds-locations.css`). `tsc`, offline 64/64, PostgreSQL 32 đạt.

**02/01/2027, trợ lý trả lời đủ khi đã mất tiền (đã có mã và kiểm thử, **chưa commit, chưa lên web thật**):** câu "bạn tôi bị lừa 100 triệu, làm sao lấy lại", "gọi video rồi điện thoại đơ, mất sạch tiền" và câu nối tiếp "không làm gì hết" trước đây bị hỏi lại; nay trả ngay các bước, bằng chứng, nơi liên hệ (`src/assistant/money-lost.ts`, soạn sẵn, không gọi AI). Câu chung như "tôi bị lừa 2 triệu" vẫn hỏi lại. `tsc`, offline 64/64, PostgreSQL 32 đạt; chưa bấm thử bằng trình duyệt.

**02/01/2027, soạn 8 cảnh báo lừa đảo mới (chưa nhập lên web):** 7 danh mục SCAM chưa có bài (deepfake, lấy lại tiền, vé/tour, từ thiện, SIM, học bổng, phòng trọ) và "bắt cóc online". Nội dung đủ ô form ở `.agent-workspace/CAN_NGUOI_DUNG_DUYET.md`, mục L02-1; nhóm phải đối chiếu nguồn.

**02/01/2027, lỗi "Internal server error" khi công bố thủ tục (tìm ra nguyên nhân):** so CSDL web thật (chỉ đọc) với kho mã: hàm duyệt, công bố trên Supabase vẫn là **bản cũ** (còn đòi "Cơ quan tiếp nhận hồ sơ", quyền tự duyệt theo vai trò `admin`), tức `db/postgres/08` bản mới chưa áp dụng. Bản sao dữ liệu chạy hàm mới thì công bố được. **Cùng ngày PO cho phép, `db/postgres/08` đã chạy trên Supabase** (một giao dịch, báo thành công; bài #186 trước đó có 0 nơi tiếp nhận, đã sao lưu 71 bảng trước khi chạy); chưa xác nhận #186 công bố được trên web. Đã thêm (chưa commit): lỗi quy tắc CSDL hiện lý do; nút "Tôi đã kiểm tra cả N nguồn" ở khung duyệt. `tsc`, offline 63/63, PostgreSQL 32 đạt; chưa bấm thử bằng trình duyệt.

**02/01/2027, nhãn bài luồng nhanh (đã sửa, **chưa bấm thử bằng trình duyệt, chưa commit, chưa lên web thật**):** bài rủi ro thấp đang chờ duyệt nay hiện "Chờ phê duyệt" thay vì "Chờ kiểm duyệt" ở trang quản trị (`docStatusLabel` trong `gds-admin.js` nhận thêm luồng duyệt). Nơi công bố: menu "Kiểm duyệt & công bố", tab "Chờ phê duyệt". `tsc`, offline 63/63, PostgreSQL 32 đạt.

**02/01/2027, ghi nhận "đã kiểm tra link thủ công" (đã có mã và kiểm thử, **chưa bấm thử bằng trình duyệt, chưa commit, chưa lên web thật**):** tab "Đường dẫn & Minh chứng" có nút "Tôi đã mở và kiểm tra" (Biên tập viên, Kiểm duyệt viên, Quản trị); cột "Kiểm tra link" hiện người và giờ kiểm tra. Chỉ là ghi nhận, **không** đổi "Xác minh" và không thay nút "Đối chiếu nguồn này". Lưu ở `moderation_event` (`dismiss_issue`, ghi chú "Đã mở link xem tay: <URL>"), không đổi CSDL. `tsc`, offline 63/63, PostgreSQL 32, e2e 32/32 đạt; SQL Server chưa thử.

**02/01/2027, bổ sung chủ đề còn thiếu (đã có mã và kiểm thử, **chưa commit, chưa lên web thật**):** thêm "Văn bằng, chứng chỉ" và các chủ đề khác vào "Danh mục chủ đề" (18 ADMIN, 13 LEGAL, 7 SCAM) trong khối "cơ quan trung ương, cấp tỉnh, cấp xã" của `db/postgres/02` và `sql/14`; "Loại thủ tục" thêm 18 loại tương ứng. Trang công khai vẫn chỉ có 3 nhóm mỗi lĩnh vực (`gds-taxonomy.js`, cố ý). Danh sách do Claude soạn, chưa đối chiếu đủ với danh mục lĩnh vực chính thức. **PO phải chạy lại khối đó trên Supabase** sau khi sao lưu. `tsc`, offline 63/63, PostgreSQL 32, SQL Server 17 (CSDL tạm) đạt.

**02/01/2027, xóa link nguồn và nhớ chỗ đang xem (đã có mã và kiểm thử, đã bấm thử trên máy bằng máy chủ giả; **chưa commit, chưa lên web thật**):** tab "Đường dẫn & Minh chứng" có nút "Xóa link" (Biên tập viên, Quản trị; bắt nhập lý do). Trang quản trị ghi mục, bài, thẻ đang xem lên địa chỉ (`#knowledge/188/links`) nên tải lại trang không còn về Tổng quan. Không đổi CSDL.

**02/01/2027, "Kiểm tra link" đọc cả nội dung trang (đã có mã và kiểm thử, commit `52dff9e`, đã lên web thật):** nút kiểm tra ở tab "Đường dẫn & Minh chứng" không còn chỉ xem mã HTTP: đi theo chuyển hướng, nhận ra trang "không tìm thấy" trả mã 200, bị đẩy về trang chủ, link chỉ là trang chủ, và so tiêu đề, số hiệu với tài liệu (`src/admin/link-content.ts`). Bị chặn, quá giờ, không đọc được chữ (ví dụ dichvucong.gov.vn) thì báo "xem tay", không kết luận đúng sai. Chỉ kiểm được link thuộc tài liệu; chặn địa chỉ mạng nội bộ. Đã thử trên máy với vài trang nhà nước thật; chưa thử từ máy chủ Render (có thể bị chặn nhiều hơn). Không đổi CSDL. Sau khi lên web, link công an An Giang báo `ETIMEDOUT`: đã nới thời gian chờ mỗi địa chỉ từ 250 ms lên 5 giây ở `src/main.ts` (**chưa commit**, chưa xác nhận trên web thật là đủ). Kiểm tra link không bao giờ tự đổi "Xác minh" thành `accepted`; người có quyền phải bấm đối chiếu nguồn.

**02/01/2027, "Loại thủ tục" đủ lĩnh vực (đã có mã và kiểm thử, **chưa commit, chưa lên web thật**):** thêm Y tế và các lĩnh vực khác theo danh mục chủ đề, chia nhóm "Theo tính chất thủ tục" / "Theo lĩnh vực" (31 loại); nhãn cho trợ lý ở `search.service.ts`. Không đổi CSDL. `tsc`, offline 63/63, PostgreSQL 32 đạt. Kiểm tra web thật cùng ngày: 22 danh mục chủ đề ADMIN đã có (gồm Y tế). Commit `d5aa540` "9", `6f9fe55` "10" (đã có trong `main`): sửa phần kiểm tra liên kết ở trang quản trị, thêm danh mục "Sát hạch, cấp giấy phép lái xe".

**02/01/2027, nút "Xóa bài", Thùng rác, tự xóa vĩnh viễn sau 7 ngày (PO yêu cầu; đã có mã và kiểm thử, phần 7 ngày đã commit, push và lên web thật 02/01; nút bị khuất đã sửa và commit; mục "Thùng rác" ở menu trái **chưa commit**):**
- Nút "🗑 Xóa bài" ở mỗi dòng và trong khung chi tiết; mục "Thùng rác" ở menu trái (bảng bài đã xóa, số ngày còn lại, nút Khôi phục; thay nút nhỏ trên bảng). **Chỉ Quản trị chính.** Đã thử trên máy bằng máy chủ giả: nút hiện với Quản trị chính; nút ở dòng danh sách bị khuất trên màn hình hẹp nên đã xếp dưới nút "Xem". Chưa bấm xóa thử trên web thật.
- Xóa = đánh dấu `knowledge_item.deleted_at`. Quá 7 ngày, máy chủ (khi khởi động và mỗi 6 giờ) xóa hẳn bài, mọi phiên bản và lịch sử duyệt; nguồn và văn bản pháp luật dùng chung được giữ; `audit_log` ghi một dòng. Đây là ngoại lệ của quy tắc "giữ mọi phiên bản cũ".
- **PO phải chạy `db/postgres/09_xoa_vinh_vien.sql` trên Supabase** sau khi sao lưu. Chưa rõ đã chạy hay chưa; chưa chạy thì bài chỉ nằm trong Thùng rác, không bị xóa hẳn.
- e2e 30/30; SQL Server (`sql/17`) thử trên CSDL tạm với 1 thủ tục đạt.

**02/01/2027, bổ sung danh mục cơ quan (đã có mã và kiểm thử, đã commit và push lên `main`, Render tự triển khai; chưa kiểm tra trên web thật; không đổi cấu trúc CSDL):**
- Thêm 33 cơ quan vào `db/postgres/02` và `sql/14` (khối "cơ quan trung ương, cấp tỉnh, cấp xã"): 15 bộ, cơ quan ngang bộ còn thiếu; 7 cục; 7 cơ quan cấp tỉnh (có Công an tỉnh); 4 phòng cấp xã. Danh mục trên PostgreSQL tạm có 70 cơ quan, không trùng tên.
- 5 ô cơ quan của thủ tục có danh sách riêng lấy từ CSDL (`public/js/gds-procedure-editor.js`); 4 ô chữ vẫn gõ được tên khác. Nơi tiếp nhận thêm Công an tỉnh, 4 sở đặc thù, Cục Quản lý xuất nhập cảnh, Cục Lãnh sự.
- Kiểm thử mới `tools/test-organization-catalog.cjs`; `tsc`, offline 63/63, PostgreSQL 32 đạt. SQL Server chưa chạy thử.
- **PO cần chạy khối mới trên Supabase** sau khi sao lưu (mã T02-1 trong tệp duyệt). Chưa chạy thì ô chọn chỉ hiện cơ quan đã có.
- Căn cứ: NĐ 150/2025 (sở, phòng cấp xã) và cơ cấu 14 bộ, 3 cơ quan ngang bộ, tra qua tìm kiếm web, chưa đọc toàn văn. Tên 5 cục (Cảnh sát QLHC, CSGT, Thuế, Việc làm, Lãnh sự) nhóm nên đối chiếu lại.

**02/01/2027, rà lại lần 2 để không thiếu cơ quan khi nhập liệu (đã có mã và kiểm thử, đã commit và push lên `main`; chưa kiểm tra trên web thật):**
- Thêm 42 cơ quan, cùng khối SQL ở trên; danh mục trên PostgreSQL tạm có 112. Nơi tiếp nhận 66 lựa chọn. `tsc`, offline 63/63, PostgreSQL 32 đạt.
- Đợt 1 đã push (`5a2a6ca`). Chạy T02-1 một lần sau khi đợt 2 được push là đủ cả hai đợt.
- Chỉ 2 ô bắt buộc chọn trong danh sách: "Cơ quan tiếp nhận hồ sơ" và "Cơ quan ban hành / nguồn". Nút **"+ Thêm cơ quan còn thiếu"** nằm ngay dưới 2 ô đó, chỉ Quản trị chính thấy (`POST /api/admin/organizations`; mã `GDS_ORG_THEM_N_`/`K_`, không đổi CSDL). Đã bấm thử trên máy bằng máy chủ giả; e2e 28/28.
- Tên nhiều cơ quan đợt 2 chưa đối chiếu văn bản gốc (xem T02-2).

**02/01/2027, ô "Loại thủ tục" (đã có mã và kiểm thử, đã commit; chưa kiểm tra trên web thật):** thêm "thông thường", "được luật giao quy định chi tiết", "không được luật giao…", "đặc thù của địa phương" (tổng 9 loại); trợ lý nhận tên loại thay vì mã (`src/search/search.service.ts`). Không đổi CSDL, không cần chạy SQL. Nhãn "không được luật giao…" chưa tìm được nguồn xác nhận.

**02/01/2027, bộ vào ô tiếp nhận và danh mục chủ đề thủ tục (đã có mã và kiểm thử, đã commit; chưa kiểm tra trên web thật):**
- PO yêu cầu (thay quyết định 29/12): ô "Cơ quan tiếp nhận hồ sơ" có 14 bộ, 3 cơ quan ngang bộ.
- Thêm 17 danh mục chủ đề ADMIN (đất đai, giao thông, y tế, giáo dục…), nằm trong cùng khối SQL. **PO phải chạy lại khối đó trên Supabase**: lần chạy trước chưa có cơ quan đợt 2 và các danh mục này.

**02/01/2027, ô tiếp nhận hiện sẵn "Chính phủ" (đã có mã và kiểm thử; chưa kiểm tra trên web thật):** do dữ liệu mẫu tệp 06 ghi Chính phủ làm nơi nộp (bản sao lưu 30/12: 29 dòng). Giao diện nay để trống và nhắc chọn lại; tệp 06 không còn ghi nữa. Dữ liệu đã có trên web chưa xóa, bài lưu lại mới mất giá trị sai.

**02/01/2027, thử web thật sau khi push:** 4 câu, 1 câu AI trả lời, 3 câu "AI không phản hồi" (chưa rõ mã lỗi). Đã sửa tiếp: câu điều kiện mất phần điều kiện, bước bị lặp chữ, nhật ký ghi mã HTTP của AI (`tsc`, offline, PostgreSQL đạt; **chưa commit**).

**02/01/2027, "chọn lọc để trả lời" theo yêu cầu mới (đã có mã và kiểm thử, đã push, lên web thật 02/01):** `src/assistant/question-focus.ts` nhận ra người dân hỏi phần nào (giấy tờ, lệ phí, thời hạn, nơi nộp, bước, điều kiện, quyền lợi, căn cứ), rồi chỉ gửi AI và chỉ hiện phần đó; giữ điều kiện, ngoại lệ, cảnh báo, căn cứ; câu an toàn không lọc. Lời nhắc AI viết lại gọn hơn; chỉ viết sâu khi xin giải thích; câu một ý giới hạn 600 token. Câu tra cứu không có AI nói rõ khi tài liệu chưa ghi điều được hỏi. Giao diện: phần chép từ tài liệu thu gọn khi AI đã trả lời, bỏ "Mục liên quan" khi đã có câu trả lời theo tài liệu. `tsc`, offline 63/63, PostgreSQL 32 đạt. **Chưa gọi AI thật với lời nhắc mới** (máy không có `.env`), chưa bấm thử trình duyệt. Mã `src/` đổi nên đợt thực nghiệm `dot-3112b` (C0, C1) phải chạy bằng mã cũ.

**02/01/2027, sửa thêm chatbot khi rà lại yêu cầu nâng cấp (đã có mã và kiểm thử, đã push, lên web thật 02/01):** (1) "gia cảnh" gõ đủ dấu bị sửa thành "giả danh" nên câu hỏi thuế bị chèn cảnh báo lừa đảo; (2) khi AI không phản hồi, điều kiện trong tài liệu bị xếp dưới "Thông tin cần làm rõ"; (3) mọi câu về quyền lợi bị hỏi thêm về thất nghiệp; (4) "Tôi muốn hỏi về quyền lợi" trả một bài bất kỳ, nay hỏi lại; (5) phần thân văn bản luật, chính sách bị bỏ khi bài có dữ liệu theo mục; (6) "Điều kiện hưởng..." dùng cấu trúc chính sách. `tsc`, offline 63/63, PostgreSQL 32 đạt; giao diện không đổi, chưa bấm thử bằng trình duyệt. Còn thiếu so với yêu cầu: tìm theo ngữ nghĩa (embedding) chưa có trên web; web thật thỉnh thoảng báo AI không phản hồi (chưa rõ lần này do hạn mức Groq hay lỗi khác).

**02/01/2027, sửa chatbot sau khi công bố thêm bài (đã có mã và kiểm thử, đã commit và push lên `main`, Render tự triển khai):** web thật có 87 bài công bố (7 lừa đảo). Hỏi thử 10 câu: 6 câu AI trả lời; hộ chiếu, bản sao bằng tốt nghiệp chỉ hiện tra cứu vì AI không phản hồi; trúng thưởng không ra bài dù đã công bố; xin sổ đỏ lần đầu chỉ trả hướng dẫn chung. Đã sửa: bài lừa đảo trúng thưởng, tình cảm, ngân hàng, ứng dụng được nhận đúng chủ đề; câu an toàn không kèm thủ tục lạc đề; câu tra cứu trả lời cả thời hạn lẫn lệ phí, không lặp tên bài. `tsc`, offline 63/63, PostgreSQL 32 đạt. Còn thuộc dữ liệu: chưa có bài cấp sổ đỏ lần đầu, nhiều bài thủ tục và văn bản nội dung rất ngắn.

**02/01/2027, nâng cấp chatbot theo yêu cầu mới (đã có mã và kiểm thử, đã gộp vào `main` và push, Render tự triển khai; không đổi CSDL):**
- Nguyên nhân trả lời ngắn: giới hạn 900 token của Groq, giới hạn độ dài từng mục, lời nhắc bảo AI viết gọn, và lớn nhất là kho mỏng (mã không khắc phục được).
- Truy xuất: mở rộng câu hỏi, xếp hạng lại bằng BM25 (`src/search/ranking.ts`), cắt đoạn theo Chương/Điều (`chunking.ts`), chuẩn hóa chữ lúc đọc (`text-normalize.ts`). Vẫn là tìm theo từ khóa, **chưa có tìm theo ngữ nghĩa (embedding)**.
- Lừa đảo: 8 tình huống, mức khẩn cấp, việc cần làm, bằng chứng, nơi liên hệ (`scam-playbook.ts`). Câu trả lời có cấu trúc theo loại, căn cứ pháp lý, câu hỏi gợi ý (`answer-structure.ts`); giao diện có nút sao chép, lưu.
- `tools/test-assistant.cjs`: giới hạn đoạn trích đổi 2200 → 3000 (chủ ý).
- Đo trước/sau trên kho mẫu PGlite, không AI, 40 câu `data/eval_nangcap/` (`node tools/eval/do_nang_cap.mjs`): đúng trong 3 kết quả đầu 20/25 → 25/25; lừa đảo vào hướng dẫn an toàn 4/8 → 7/8; kho thiếu thì không gắn nguồn 0/2 → 1/2. Câu hỏi và từ đồng nghĩa đều do Claude soạn nên số lạc quan, **không dùng làm kết quả thực nghiệm**.
- `tsc`, offline 62/62, PostgreSQL 32 kịch bản, e2e HTTP đạt; đã bấm thử trên máy (máy tính, điện thoại) bằng dữ liệu mẫu. Chưa gọi Groq thật, chưa thử SQL Server.
- **Lỗi dữ liệu mẫu, chưa sửa:** `db/postgres/06` gắn căn cứ "Luật Việc làm 74/2025/QH15" cho mọi bài (kể cả đăng ký thường trú). Chatbot nay chỉ hiện căn cứ khi bài có liên quan; **trang chi tiết vẫn hiện sai**, cần kiểm tra web thật.
- Đợt thực nghiệm `dot-3112b`: C0, C1 phải chạy bằng mã cũ, vì mã trong `src/` đã đổi.

**29/12, trợ lý (đã có mã và kiểm thử, **chưa commit, chưa lên web thật**):** (1) `redactSecrets` che thêm mã OTP/PIN nói bằng lời, mật khẩu sau "là"/":", số thẻ và số định danh viết cách nhau (mật khẩu chỉ gồm chữ cái vẫn chưa che được); (2) gọi Groq thì dùng `json_schema` chế độ chặt (`answerResponseFormat`), nơi khác giữ `json_object`; (3) tài liệu dài hơn giới hạn thì gửi AI đoạn mở đầu và các đoạn khớp câu hỏi (`pickPassages`), thay vì chỉ phần đầu. `tsc`, offline 62/62 bộ, PostgreSQL 32 kịch bản, `npm run build` đạt; phần SQL Server chưa thử. Gọi Groq thật 2 lượt: khuôn chặt được nhận; cấu hình cũ không sinh phần suy luận nên không đổi tham số suy luận. `tools/eval/chay_that.mjs` vẫn dùng `json_object` cho cấu hình gọi trực tiếp: cân nhắc trước khi chạy thực nghiệm.

**29/12, ô "Cơ quan tiếp nhận hồ sơ" (mã đã commit, push và lên web thật):** chỉ còn 32 loại cơ quan nơi người dân nộp hồ sơ, xếp theo cấp; 4 ô cơ quan bên dưới có gợi ý chọn, vẫn gõ được (bỏ Quốc hội, Chính phủ, bộ, BHXH Việt Nam khỏi ô này; không xóa khỏi CSDL). Danh sách ở `NOI_TIEP_NHAN` trong `public/js/gds-procedure-editor.js`, khớp khối "nơi tiếp nhận hồ sơ" trong `db/postgres/02` và `sql/14` (đổi tên 4 cơ quan, thêm 24). Dữ liệu 32 cơ quan đã có trên Supabase (kiểm tra 29/12, sao lưu 71 bảng trước đó). `tsc`, PostgreSQL 32 kịch bản, offline 61/61 đạt. Nơi nộp chưa tra theo văn bản gốc, nhóm đối chiếu khi điền từng thủ tục (nhất là Sở Giáo dục và Đào tạo cho trợ cấp nhà giáo).

**31/12, đánh giá trợ lý (commit `7379238` "6", đã push: thêm chức năng ở trang quản trị tài khoản và nút ẩn lịch sử chat):** `tsc` đạt, offline 62/62 (2 bộ lỗi ngày 23/12 đã đạt), PostgreSQL 32 kịch bản đạt; `gds-chat.js` trên web thật giống bản trong kho; web có 123 tài liệu công bố. Chưa có nhãn `freeze-v1`. Hỏi 12 câu trên web thật (thử nhanh, không phải kết quả thực nghiệm), 1–7 giây mỗi câu: 4 câu AI trả lời, OTP và câu ngoài phạm vi xử lý đúng, 5 câu kho thiếu bài (lương tối thiểu, đèn đỏ, nợ lương, ly hôn, tiền cọc), câu giả danh công an lần đầu AI không phản hồi, lần sau trả lời được. **Lỗi thấy được (đã xử lý phần mã cùng ngày, xem đoạn kế):** (1) trợ cấp thất nghiệp chỉ nêu 1 điều kiện (đóng đủ 12/24 tháng), luật quy định 4; (2) bài "thẻ Căn cước" (`GDS-LEGAL-06-CAN-CUOC`) trỏ link `74qh15.signed.pdf` là Luật Việc làm; (3) câu trả lời AI dùng tài liệu đã công bố vẫn kèm ghi chú "chưa qua quy trình xác minh" (`assistant.service.ts`, `notice`); (4) câu giả danh công an chưa có hướng dẫn sơ cứu soạn sẵn như OTP.

**31/12, sửa 4 lỗi trên (commit `ba68240` "7", đã push, **đã lên web thật**; kiểm tra cùng ngày: câu giả danh công an trả hướng dẫn ngay, link Căn cước đã đúng):** (3) ghi chú câu trả lời AI chỉ nói "chưa qua xác minh" khi có dùng liên kết tham khảo ngoài kho; (4) `policeImpersonationGuidance` trả hướng dẫn giả danh công an ngay, không gọi AI; (2) `db/postgres/07_sua_link_can_cuoc.sql` đổi link sang trang Luật Căn cước 26/2023/QH15, đã có hiệu lực trên web thật 31/12; (1) nội dung đủ 4 điều kiện (đối chiếu Điều 38 trên bản gốc scan) đã sửa trong dữ liệu mẫu tệp 06, còn **trên web thật nhóm phải "Tạo phiên bản cập nhật" và duyệt** (đoạn văn ở mục T31-3, `.agent-workspace/CAN_NGUOI_DUNG_DUYET.md`). Luật 52/2026/QH16 sửa Luật Việc làm, hiệu lực 01/03/2027, chưa đối chiếu toàn văn.

**31/12, câu "nhấp vào link lạ xong mất hết tiền" (đã có mã và kiểm thử, **chưa commit, chưa lên web thật**):** trước đó không vào luồng khẩn cấp vì câu không nhắc ngân hàng, tài khoản; nay trả hướng dẫn ngay, bước đầu là tắt mạng rồi dùng máy khác gọi ngân hàng (`financialEmergencyFirstAid`). `tsc`, offline 62/62, PostgreSQL 32 đạt. **Chạy C0, C1 cho `dot-3112b`:** tạm chép đè `src/assistant/assistant.triage.ts` bằng bản ở `.agent-workspace/thuc-nghiem/ban-goc-dot-3112b/` (nhớ giữ bản mới để trả lại), vì công cụ từ chối khi mã đã đổi. Số liệu C4 của đợt này là của bản trước khi sửa.

**31/12, thực nghiệm (đợt đang chạy: `dot-3112b`; đợt `dot-3112` bỏ, chỉ được 4 câu):** Groq gói miễn phí giới hạn **1.000 token trả lời mỗi phút**, `max_tokens: 1200` bị từ chối 429 "Request too large" (web thật cũng vậy); đã hạ còn 900 ở `assistant.service.ts` và `chay_that.mjs` (đã push trong `ba68240`), chạy giãn 65 giây. Đã thêm kiểm thử chặn `max_tokens` quá 900 (`test-assistant-ai-mock.cjs`), `run_experiment.cjs` cũ cũng đổi 900; `tsc`, offline 62/62, PostgreSQL 32 kịch bản đạt; 3 câu đầu của `dot-3112b` được Groq trả lời. công cụ `tools/eval/chay_that.mjs` từng hỏng vì `nap-lai-sao-luu.mjs` tìm tệp CSDL tên cũ; đã sửa, tự kiểm đạt, sao lưu 71 bảng 3.524 dòng (`.agent-workspace/sao-luu/postgres_20261230_184405`) khớp. C2, C4 trên 40 câu `cham_tay_40`, tối đa 70 lượt; hôm sau chạy lại đúng lệnh cho phần thiếu rồi `--cau-hinh C0,C1`, cùng `--sao-luu` đó, **không sửa `src/` giữa chừng** (công cụ sẽ từ chối). Chạy theo cấu hình đề xuất D22-2, **trước khi nhóm duyệt tài liệu**: PO quyết định có tính là số liệu chính thức. Chưa có đáp án chuẩn; nháp 17 câu xét cách ứng xử ở `.agent-workspace/eval200/dap_an_nhap_17_cau.md`, nhóm chưa kiểm. **C2, C4 đã chạy xong 31/12:** đủ 80 câu (40 mỗi cấu hình), 69 lượt AI, 104.523 token. C2: 40/40 có câu trả lời AI. C4: 9 AI trả lời, 19 chỉ hiện tra cứu (10 không gọi AI, 9 gọi 2 lần vẫn không được nhận), 7 hỏi lại, 3 hướng dẫn an toàn, 2 ngoài phạm vi. Chưa chấm điểm. **Còn C0, C1.**

**26/12, form thủ tục (commit `63`, `64`, đã gộp và push):** ô "Lưu ý cho người dân" chuyển xuống sau bảng giấy tờ, trang xem thủ tục hiện "Lưu ý" trước "Giấy tờ phải xuất trình" (`public/admin.html`, `gds-procedure-editor.js`, `gds-locations.js`). Kiểm thử offline 61/61; chưa xác nhận trên web thật.

**26/12, đồng bộ web → SQL Server (commit `c793d9e`, đã push):** `npm run db:dong-bo [-- --lap 30]` (`tools/db/dong-bo-ve-sqlserver.mjs`) thay toàn bộ dữ liệu CSDL `GocDanSinh` trên máy bằng dữ liệu Supabase (một chiều; đã chạy thật 26/12: 71 bảng, số dòng khớp). Thêm bảng `public_feedback` (sql/15), nới 4 cột chữ (sql/15), `sql/02`, `08`, `09` chạy đúng trên dữ liệu thật. Bản sao lưu CSDL máy trước đó: thư mục Backup của SQL Server, `GocDanSinh_truoc_dong_bo_20261226.bak`. Số liệu "3 tài khoản" ở đoạn dưới là trước khi đồng bộ.

**26/12, rà tệp SQL (cùng commit `c793d9e`):** lần gộp tệp 24/12 (commit `870f9b4`: `db/postgres/` còn 01–06, `sql/` còn 01–15) làm hỏng `sql/13`, `sql/14` (mất khối đóng, mất dòng "nếu chưa có thì tạo", thiếu thao tác nhật ký, trigger chặn công bố). Đã sửa; SQL Server 17 kịch bản, PostgreSQL 32 kịch bản, offline 61/61, `tsc` đạt. Các tên tệp SQL 16–29 nhắc ở dưới không còn. Còn: `workflow.service.ts` vẫn tìm tệp `db/postgres/21–29` đã xóa (bỏ qua, không lỗi). Ứng dụng và web dùng Supabase; CSDL `GocDanSinh` trên SQL Server máy PO là bản riêng, gần như trống (3 tài khoản, 0 quản trị, 1 tài liệu).

**23/12:** chuyển 2 ảnh không được gọi tới vào `public/assets/images/` (chưa commit). `tsc` đạt, PostgreSQL 32 kịch bản đạt, **offline lỗi 2 bộ**: `test-conversation-compliance.cjs`, `test-unified-chat.cjs`, do `public/js/gds-chat.js` ở commit `fea470e` (mất phần hiện giấy tờ, ô đồng ý lưu tự được tick). **Chưa sửa.**

**22/12 khuya:** `tsc` không lỗi, offline **61/61 bộ** (chạy song song), PostgreSQL 32 kịch bản và 9/9 thủ tục. Số cũ: Ngày 20/12: `npx tsc --noEmit` không lỗi, `npm run test:offline` đạt **44/44 bộ** (21/12 tối: **45/45**, thêm `test-admin-permissions.cjs`; 21/12 khuya: **46/46**, thêm `test-admin-workflow-e2e.mjs`, nay 24 bước (22/12 thêm bước giấy tờ, lệ phí); PostgreSQL 32 kịch bản, SQL Server 17 kịch bản trên CSDL tạm). Web thật nối được CSDL, có 126 tài liệu công bố. Các kiểm thử cần máy chủ và CSDL thật không nằm trong con số này. Ngày 21/12 (sau khi nâng thư viện): cả 3 lệnh kiểm tra đạt, `npm run build` chạy được, `npm audit` báo 0 lỗ hổng. Chạy lại tối 21/12 trên commit `30b4ad5`: `tsc` không lỗi, offline 44/44, PostgreSQL 32 kịch bản đạt; web thật `/api/health` nối CSDL, 126 tài liệu công bố, AI Groq đã cấu hình.

### Đã có

- Website công khai, tìm kiếm có dấu/không dấu/viết tắt/gõ sai, trang lừa đảo, lịch sử văn bản.
- Đăng nhập, phân quyền, quy trình 5 bước, phiên bản, hậu kiểm, quản lý hiệu lực.
- Trợ lý: nhớ ngữ cảnh ngắn, sơ cứu khi lộ OTP hoặc đã chuyển tiền, che thông tin nhạy cảm, lưu hội thoại theo đồng ý.
- Thu thập nguồn tự động, OCR, kiểm trùng.
- Trang quản trị 9 mục, sửa tài liệu theo thẻ, kiểm tra liên kết, gợi ý lỗi, gỡ công bố và hoàn tác trong 10 giây (19/12; 21/12 khuya nới thành "Khôi phục công bố" trong vòng 1 phút, đã có mã và kiểm thử, mã đã lên web thật 22/12). Lọc tài khoản theo vai trò `user` tính cả tài khoản chưa gán vai trò (commit `44c12da`, 21/12).
- Thư viện npm (21/12): `npm audit fix`, nâng `mssql` 11→12 (kéo theo `tedious` 20.6), `@nestjs/cli` 11→12, ép `minimatch` ^11.0.20 trong `overrides` của `package.json`. 0 lỗ hổng. Đã thử `mssql` 12 kết nối SQL Server 2022 trên máy PO bằng tài khoản Windows (chỉ đọc). Cả hai bản mới cần Node ≥ 20.11; Dockerfile dùng `node:20`.
- Đã có mã và kiểm thử ngày 19/12, **chưa xác nhận lại trên web thật**: chặn trả lời lạc đề, nhãn "chưa có người đối chiếu" cho tài liệu nạp sẵn, kiểm thử quét khóa và email trong kho mã, sửa 3 bộ kiểm thử từng hỏng.

### Còn phải làm (theo thứ tự ưu tiên)

| Việc | Ai | Hạn |
|---|---|---|
| ~~Sao lưu CSDL web thật~~ **Xong 22/12:** `node tools/db/sao-luu-postgres.mjs` (chỉ đọc, xem [docs/VAN_HANH.md mục 6.1](docs/VAN_HANH.md)), 69 bảng, 2.324 dòng, đếm lại khớp hết, lưu ở `.agent-workspace/sao-luu/`. Còn: gắn nhãn mã nguồn | PO | Quá hạn 19/12 |
| **Ghi chú 22/12:** đã đối chiếu `public/js/gds-admin.js` trên web thật với bản trong kho: giống nhau (có hộp nhập lý do, "Khôi phục công bố", "Đề xuất gỡ công bố", ô giấy tờ, lệ phí). Mọi commit đến `91ed49b` đã push. Bảng `schema_migration` trên web thật (đọc khi sao lưu 22/12) cho thấy tệp 17, 18, 19 **đã chạy chiều 21/12** | — | — |
| ~~Chạy tệp SQL 17, 18, 19~~ **Đã chạy trên web thật 21/12** (ghi trong `schema_migration`: M17, M18, M19). Nội dung cũ để tham khảo: **PO chạy `db/postgres/17_nhat_ky_tai_khoan_va_quan_tri.sql`, `db/postgres/18_sua_quy_trinh_duyet_21122026.sql` rồi `db/postgres/19_luong_duyet_nhanh_va_tra_lai_21122026.sql` trong Supabase SQL Editor** (sau khi sao lưu). Tệp 19: Người phê duyệt duyệt tài liệu rủi ro thấp, trả lại bản đã xác minh; bảng đề xuất gỡ công bố. Chưa chạy thì 3 nút này báo lỗi. Tệp 17: bảng nhật ký tài khoản, gỡ 4 vai trò thừa của `gocdansinh@gmail.com`. Tệp 18: cho ghi "hoàn tác gỡ công bố", bảng quan hệ văn bản chờ công bố. Chưa chạy tệp 18 thì 3 thao tác báo lỗi: tiếp nhận có chọn "Quan hệ văn bản", hoàn tác gỡ công bố, bỏ qua gợi ý lỗi | PO | Sau khi push mã |
| Sửa phần mềm cho khớp quy trình 5 bước: phân quyền và **7 lỗi nút duyệt, CSDL đã có mã và kiểm thử 21/12** ([mục 6](#6-trang-quản-trị-việc-đang-bàn)), mã đã lên web thật 22/12, chưa bấm thử bằng trình duyệt. "Luồng duyệt nhanh", "Người phê duyệt trả lại / chuyển sang xác minh", "Quản trị chỉ gỡ khẩn cấp": **đã có mã và kiểm thử 21/12 khuya**, cùng tình trạng. Nút "Đề xuất gỡ công bố" cho TV-A, TV-B (TV-C gỡ hoặc không gỡ): cũng đã có mã và kiểm thử 21/12 khuya | Claude | Cần xong trước 26/12 |
| Sau khi push và chạy tệp 18: nhóm bấm thử trọn quy trình trên web thật với 1 bài nháp (TV-A nhập, TV-B đối chiếu nguồn và xác minh, TV-C công bố) và 1 bài rủi ro thấp (TV-A nhập, TV-C tự đối chiếu nguồn rồi phê duyệt công bố) | Nhóm | 23/12 |
| Phiếu khảo sát 2: **viết lại 22/12 thành phiếu người dùng tự điền** (bỏ mã U1–U6, bấm giờ, các chỗ nhắc Phiếu 1; 4 việc làm thử, 2 câu kiểm chứng, SUS, 8 câu hài lòng; mục tiêu 15–30 phiếu, phục vụ TC23). Mã `.agent-workspace/TAO_PHIEU_KHAO_SAT_2.gs` đã chạy thử với Form giả lập; **rà lại 22/12 khuya, Form PO đã tạo phải thay bằng Form mới**; phát rộng từ 31/12, sau khi mã lên web; nội dung ở mục 4 của `KHAO_SAT_NGUOI_DUNG.md` | TV-C | 30/12–02/01 |
| ~~Cập nhật [docs/CHECKLIST_TC01_TC36.md](docs/CHECKLIST_TC01_TC36.md)~~ **Claude đối chiếu xong 22/12:** 3 đạt, 25 một phần, 8 chưa. Còn: nhóm điền "Người kiểm", "Ngày kiểm"; đổi trạng thái thì đổi cả Bảng 4.11 của báo cáo | Nhóm | 02/01 |
| ~~Phiếu khảo sát 1~~ **PO chốt bỏ 22/12.** Bảng 1.1 và Chương 1 của báo cáo đã thay bằng số liệu đã công bố (Bộ Công an, NCA, PAPI 2024) có trích dẫn; mục 4.4, 4.5, 5.2, 5.3, phụ lục D đã sửa theo. Không viết là nhóm đã khảo sát nhu cầu | — | — |
| ~~Ô nhập giấy tờ, lệ phí cho thủ tục~~ **Đã có mã và kiểm thử 22/12, mã đã lên web thật 22/12, chưa bấm thử bằng trình duyệt.** Trang quản trị (tiếp nhận và trang sửa, thủ tục ADMIN) có 2 ô: "Giấy tờ cần chuẩn bị" (mỗi dòng `Tên \| bản chính \| bản sao \| trường hợp áp dụng`, "(nếu có)" = không bắt buộc) và "Lệ phí" (`Mô tả \| số tiền`). Không đổi CSDL: ghi vào `procedure_requirement` (số bản và trường hợp trong `condition_note`), `document_type`, `procedure_fee` (`src/admin/procedure-docs.ts`). Trợ lý nhận thêm dòng `[Giấy tờ]`, `[Lệ phí]` (`search.service.ts`), câu trả lời dự phòng liệt kê giấy tờ và lệ phí; trang chi tiết hiện số tiền dạng "20.000 đồng". Bài đã công bố phải "Tạo phiên bản cập nhật" rồi điền, duyệt lại. Nơi nộp đã có ô từ 21/12. Mã máy chủ chỉ thử trên PostgreSQL | Claude | 23/12 |
| Thay tài liệu mẫu bằng văn bản thật, người thật duyệt; tra lại ngày hiệu lực | Nhóm | 26/12 |
| Điền đủ 10 thủ tục phổ biến. **PO chốt 22/12: bổ sung giấy tờ, lệ phí vào kho trước, rồi tạo lại trang kiểm tra và mới xác nhận tài liệu cho các câu hỏi về thủ tục** (TV-B, TV-C làm trước câu lừa đảo, khẩn cấp). Đọc web thật 22/12: cả 10 thủ tục đều có 0 giấy tờ, 0 lệ phí, 0 nơi nộp | Nhóm | 26/12 |
| **Báo cáo viết lại 22/12:** `docs/BAO_CAO_DO_AN.md` là bản nguồn, bố cục theo Phụ lục 8 của Khoa (phần giới thiệu, 4 chương, kết luận), 39 bảng, 12 hình (`docs/hinh/`), 21 tài liệu tham khảo. Xuất Word: `.venv/Scripts/python.exe tools/docs/xuat_bao_cao_word.py` (ghi đè `docs/BAO_CAO_DO_AN.docx`). 65 trang, phần chính 48 trang (Khoa yêu cầu 50–70, sẽ tăng khi thêm kết quả). Chỗ còn trống ghi `[...]`, tô vàng: thực nghiệm, khảo sát, đo web thật, ảnh trang quản trị, thông tin bìa (chỉ điền ở bản Word nộp, lưu ngoài kho mã). PO chưa duyệt bố cục | PO + Claude | 03/01 |
| ~~Nút "Tôi vừa bị lừa" ở trang chủ~~ đã có mã và kiểm thử 22/12, **chưa commit, chưa lên web thật** | Claude | 28/12 |
| Kiểm thử trình duyệt TC01–TC36, đo tốc độ thật | Nhóm + Claude | 28/12 |
| **Bộ 200 câu đánh giá** `data/eval200/` (Claude soạn 21/12, đề xuất thay `eval100` vì bộ cũ sinh theo khuôn): 7 nhóm (một nguồn 90, nhiều nguồn 20, cần làm rõ 20, kho thiếu 25, ngoài phạm vi 20, khẩn cấp 15, biến thể 10), chia dev 31/test 169, chọn sẵn 40 và 50 câu chấm tay. Tài liệu đúng mới là dự kiến theo tên (mã đã khớp web thật 21/12). Nhóm: xác nhận tài liệu và chép đoạn căn cứ trên **trang kiểm tra** (`python data/eval200/tao_trang_kiem_tra.py` tạo `.agent-workspace/eval200/trang_kiem_tra.html`; gộp kết quả bằng `kiem_tra_bo_cau_hoi.py --gop`, đã thử trên bản sao; 22/12 thêm nút "Chép đoạn đang bôi đen", ví dụ mẫu, nhắc khi thiếu, tạo trang còn khoảng 1 phút, làm rõ "đúng chủ đề mà không có điều được hỏi" là **Không có**; đã phát trang thì không tạo lại trước khi gộp đủ 3 phần; chưa ai xác nhận câu nào), soạn đáp án cho 50 câu, thêm 30–50 câu của người ngoài nhóm. PO quyết định có dùng thay bộ cũ không. **Phát hiện 21/12:** kho trên web rất mỏng: 14 văn bản pháp luật được hỏi chỉ có tên và link, không có điều khoản; thủ tục chưa có giấy tờ, lệ phí, nơi nộp (`requirements`, `fees`, `offices` rỗng); nên trợ lý chưa thể trả lời câu hỏi nội dung luật dù tìm đúng tài liệu | Nhóm + PO | 24/12 |
| ~~Công cụ đo Context Recall@3/@5~~ **Đã có mã 22/12, đã push (`8c327ca`):** `python data/eval200/do_recall.py` (chỉ gọi `/api/search`, không tốn lượt AI; mặc định tập dev, chỉ câu đã xác nhận; tự gọi lại khi web báo 502; `--tu-kiem` đạt). Đo thử SƠ BỘ trên web thật (dev 24 câu, tài liệu chưa xác nhận): Recall@3 54,2%, @5 58,3%, LEGAL 0/4. Không dùng làm kết quả | Claude | 24/12 |
| Đáp án chuẩn, chạy thực nghiệm với AI thật. Công cụ `tools/eval/chay_that.mjs` đã viết và tự kiểm bằng AI giả 22/12, **chưa chạy thật**; cách chạy: `data/eval200/README.md` mục 8 | PO + Claude | 31/12 |
| ~~Sửa công cụ chấm~~ **Xong 22/12:** phiếu có đoạn trích đúng như mô hình nhận, có cột từ chối `missing_info_label`; `metrics.py --khoa` tính riêng C2 và C4; kappa ghép theo câu và cấu hình. Đã thử bằng dữ liệu giả | Claude | — |
| Hai người chấm độc lập; thu Phiếu 2 | Nhóm | 02/01 |
| Slide, video, hoàn thiện báo cáo | Nhóm | 04/01 |

**Nếu trễ:** bỏ nút "Tôi vừa bị lừa" trước, rồi giảm còn 5 thủ tục, rồi chấm 30 câu thay vì 40. Không bỏ: văn bản thật, AI thật, đáp án chuẩn, thực nghiệm, sửa báo cáo.

### Quét toàn dự án 22/12 và kết quả sửa

Danh sách đủ Q1–Q14: Phần 0 của `.agent-workspace/CHECKLIST_HOAN_THIEN_DO_AN.md` (trên máy PO). Các mục sau đã có mã và kiểm thử 22/12, **chưa commit, chưa lên web thật**, không cần chạy SQL mới:
- Tìm kiếm chậm (web thật 1–7 giây): lưu sẵn bản chuẩn hóa. Máy PO, 50 câu, 126 tài liệu: trung vị 746,7 → 20,0 ms. Phải đo lại trên web thật.
- `/api/content` trả tối đa 500 mục (trước là 50, thiếu khoảng 21 văn bản LEGAL).
- 9 thủ tục `GDS-DVC-*` mở được; mã nội bộ không còn hiện như "Số hiệu".
- Ô đồng ý lưu hội thoại không tự chọn sẵn; chính sách bảo mật khớp phần mềm.
- `gds-chat.js`: khôi phục số nguồn `[1]` bấm được và mục "Giấy tờ cần chuẩn bị", bị commit `0d56f40` (21/12) chép đè làm mất. **Web thật còn hiện mã thô `[S2]` cho tới khi push.** Đã thêm kiểm thử.
- Trợ lý nhận ra "lỡ đọc mã OTP" là đã lộ mã và hướng dẫn xử lý ngay (trước đó hỏi lại "đã cung cấp chưa?").
- 4 bộ kiểm thử hỏng đã sửa; GitHub chạy thêm `test:db-postgres`.
- Công cụ: `tools/db/sao-luu-postgres.mjs` (sửa lệch múi giờ, **cần sao lưu lại**), `tools/db/nap-lai-sao-luu.mjs` (thử trong RAM khớp 69/69 bảng, chưa thử trên Supabase mới).

Quét lại tối 22/12 (3 lệnh kiểm tra đạt, tự kiểm công cụ thực nghiệm đạt, web thật vẫn là bản `8c327ca`), việc mới, **chưa sửa**:
- Q15: tệp Word báo cáo và tệp khóa `docs/~$O_CAO_DO_AN.docx` chứa tên người dùng máy. Phải gỡ trước khi commit.
- Q16: `/api/search` còn lạc đề ("tiền cọc thuê nhà", "vượt đèn đỏ") và xếp bài liên thông trên bài đăng ký thường trú, khai sinh.
- Q17: 103/105 bài đọc được trên web dưới 600 ký tự; SCAM trung vị 150 ký tự.
- Q18: 3 trang nội bộ còn mở được trên web thật.
- Chưa có nhãn git nào; bộ 200 câu: 0 tài liệu xác nhận, 0 đáp án chuẩn; 4 quyết định D22-1 đến D22-4 chờ PO trong `.agent-workspace/CAN_NGUOI_DUNG_DUYET.md`.

Còn lại, thuộc dữ liệu: văn bản chưa có điều khoản, 118/127 phiên bản ghi hiệu lực 18/12/2026, chưa thủ tục nào có giấy tờ và lệ phí. Thực nghiệm 160 lượt cần ít nhất 2 ngày hạn mức Groq, dùng chung với web.

### Chất lượng trợ lý: đã thử 10 câu trên web thật ngày 20/12, chưa sửa

Cả 10 câu đều `RETRIEVAL_ONLY` (không có AI), mỗi câu mất 5–10 giây. Sáu điểm dưới đây chưa sửa:

1. **Đã sửa mã 22/12, đã lên web thật (commit `8c327ca`, `/api/search` trả `seedApproved`):** `project()` trong `src/search/search.service.ts` nay trả `reviewTrack` và cờ `seedApproved` (hàm `reviewMeta` trong `search.logic.ts`), không trả email người duyệt ra API công khai; trợ lý dùng cờ này để hiện nhãn "chưa có người đối chiếu". `test-review-label.cjs` 9/9, kiểm cả dạng dữ liệu thật của `project()`. (Trước khi sửa: nhãn không bao giờ hiện, kiểm thử vẫn đạt vì dùng dữ liệu giả.)
2. Hỏi đăng ký thường trú hoặc khai sinh thì bài liên thông cho trẻ em đứng đầu; bài đăng ký thường trú chỉ đứng thứ hai.
3. Câu về VNeID giả bị trích kèm thủ tục chứng thực bản sao; câu về lương tối thiểu không có con số và dẫn link Luật Việc làm.
4. `gdsUnsupportedClaim` chỉ so con số và bỏ qua câu hỏi không có từ khóa định sẵn; chưa kiểm từng ý có đúng với đoạn trích hay không.
5. Kho chưa có bài trả lời được câu về nợ lương, mức phạt vượt đèn đỏ, ly hôn thuận tình.
6. `gold_answer` của 50 câu đánh giá chỉ có 5 câu mẫu chung, link chỉ là trang chủ: chưa phải đáp án chuẩn.

**Đã commit, đã lên web thật (21/12):** `selectModelEvidence` trong `assistant.logic.ts` chỉ gửi cho AI tối đa 3 tài liệu có tên sát câu hỏi nhất, mỗi tài liệu một nguồn, luôn giữ kết quả tìm kiếm đứng đầu; AI trích nguồn không được gửi thì câu trả lời bị loại; không gửi mã nội bộ `GDS-...` cho AI; hết hạn mức phút thì chờ tối đa 20 giây rồi gọi lại một lần. Câu trả lời tra cứu (khi không có AI) vẫn theo thứ tự cũ, nên điểm 2 chỉ được khắc phục ở phần AI.

**Thử Groq thật trên máy tối 20/12** (10 câu, mỗi mô hình 2 lượt, chỉ đọc CSDL; đây là thử nhanh, không phải kết quả thực nghiệm). 3 câu không gọi AI vì kho thiếu bài (điểm 5). Với 7 câu còn lại:
- `qwen/qwen3.8-27b`: bám nguồn, thiếu thông tin thì nói thiếu; khoảng 2.200 token mỗi câu. Lỗi nhỏ: nhắc tên cơ quan lao động cũ.
- `openai/gpt-oss-120b`: tự thêm giấy tờ không có trong nguồn (kể cả sổ hộ khẩu) mà vẫn kèm trích dẫn; bộ kiểm tra con số không bắt được.
- Đo thêm Qwen: gói miễn phí chỉ cho **1.000 token viết ra mỗi phút** (trang hạn mức không ghi), tức khoảng 2–3 câu mỗi phút cho toàn web. Hỏi dồn 14 lượt: 11 lượt có AI, 3 lượt hiện kết quả tra cứu, có lượt chờ hơn 20 giây.
- Qwen vẫn có lúc thêm ý ngoài nguồn: 3 lượt hỏi trợ cấp thất nghiệp có thêm phần "trừ trường hợp..." mà tài liệu trong kho không có. Chưa có bước chặn loại lỗi này (điểm 4).
- PO đã chốt Qwen tối 20/12; `.env` trên máy đã đổi, Render đã cấu hình sáng 21/12. Không dùng NVIDIA NIM: gói miễn phí không cho phục vụ người dùng thật và được dùng câu hỏi để cải thiện AI.

### Thử 10 câu trên web thật có AI, sáng 21/12 (chưa sửa)

Mỗi câu 6–12 giây, gửi cách nhau 25 giây, không lưu hội thoại. 5 câu AI trả lời có trích dẫn (thường trú, khai sinh, điều kiện và hồ sơ trợ cấp thất nghiệp, lương tối thiểu); câu lộ OTP vào luồng sơ cứu; 4 câu không có AI vì kho thiếu bài hoặc AI không trích dẫn hợp lệ. Chưa đối chiếu từng ý với văn bản gốc. Lỗi thấy được:
1. Hỏi mức phạt vượt đèn đỏ: AI bị loại, phần dự phòng in nguyên đầu văn bản Thông tư 117/2026/TT-BTC (miễn giảm phí, không liên quan) làm câu trả lời.
2. Hỏi VNeID giả: chỉ trả "chưa đủ căn cứ", không có lời khuyên chống lừa đảo nào, dù đây là lĩnh vực SCAM.
3. Trợ cấp thất nghiệp: vẫn thêm phần "trừ trường hợp..." ngoài nguồn (điểm 4 ở trên).
4. Lương tối thiểu: AI nói đúng là chưa có con số, nhưng khuyên hỏi "Bộ/Phòng Lao động - Thương binh và Xã hội", tên cơ quan cũ.

**Đã có mã và kiểm thử ngày 21/12, đã lên web thật tối 21/12 (kết quả thử lại ở mục kế tiếp)** (`test-assistant-ai-mock.cjs` 17/17, cả 3 lệnh kiểm tra đạt):
- Lỗi 1: thêm chủ đề giao thông vào bộ lọc tài liệu; khi AI trả JSON không trích nguồn nào (sau một lần hỏi lại) thì hiện hướng dẫn an toàn, không đem tài liệu sai chủ đề ra làm câu trả lời. Có hướng dẫn soạn sẵn cho câu hỏi mức phạt giao thông.
- Lỗi 2: `fakeAppScamGuidance` trả hướng dẫn chống lừa cài ứng dụng giả ngay, không gọi AI.
- Trả lời thẳng: lời nhắc AI yêu cầu câu đầu trả lời đúng điều được hỏi, hỏi quy trình thì liệt kê từng bước, hỏi giấy tờ thì điền trường mới `documents`; mỗi ý kết thúc bằng `[S1]`, mã bịa bị bỏ. `gds-chat.js` hiện mục "Giấy tờ cần chuẩn bị", bước đánh số (tối đa 8) và liên kết `[1]` tới nguồn. Lỗi 3, 4 mới chỉ thêm quy tắc vào lời nhắc, chưa có bước kiểm tra.
- Phương án phát triển AI từ nguồn chính thống: [docs/DU_LIEU_VA_DONG_BO.md, Phần 7](docs/DU_LIEU_VA_DONG_BO.md#phần-7-phương-án-phát-triển-ai-từ-nguồn-chính-thống-21122026).

### Thử lại 10 câu trên web thật, tối 21/12 (sau bản sửa)

Cùng 10 câu, cách nhau 25 giây, không lưu hội thoại. 5 câu có AI và trích dẫn (6–11 giây); VNeID giả và lộ OTP trả hướng dẫn an toàn ngay (dưới 0,4 giây); nợ lương, vượt đèn đỏ, ly hôn thuận tình trả hướng dẫn soạn sẵn vì kho thiếu bài. Đã xem giao diện bằng trình duyệt: có mục "Giấy tờ cần chuẩn bị", bước đánh số, số `[1]` bấm được.
- Đã khắc phục: đèn đỏ không còn in Thông tư 117; VNeID giả có 4 bước chống lừa; trợ cấp thất nghiệp lần này không thêm "trừ trường hợp…". Câu thường trú có mẫu CT01, 07 ngày: khớp bảng `procedure_step` trong CSDL, không bịa.
- **Đã sửa mã ngày 21/12 (đã lên web thật 22/12):** `replaceOutdatedAgencies` trong `assistant.logic.ts` tự thay "Bộ/Sở/Phòng Lao động - Thương binh và Xã hội" bằng Bộ Nội vụ, Sở Nội vụ, UBND cấp xã trước khi hiện câu trả lời AI. Hướng dẫn soạn sẵn cho ly hôn thuận tình và cảnh báo chung của `gdsSafeGuidance` không còn tự mâu thuẫn. `test-assistant-ai-mock.cjs` 18/18.
- Lỗi ghi nhận trước khi sửa: lương tối thiểu vẫn khuyên hỏi "Bộ/Phòng Lao động - Thương binh và Xã hội" (lời nhắc không đủ, cần bước lọc tự động). Hướng dẫn soạn sẵn cho ly hôn tự liệt kê giấy tờ, phiên hòa giải trong khi cảnh báo ngay dưới ghi "không tự khẳng định danh mục giấy tờ" (`assistant.triage.ts`). Liên kết nguồn của nhiều thủ tục chỉ là trang chủ dichvucong.gov.vn (lỗi dữ liệu, nhóm sửa khi thay tài liệu thật). Câu khai sinh: kho chưa ghi danh sách giấy tờ.

### Rà link trích dẫn của 105 tài liệu công bố, 21/12 (tệp sửa đã chạy trên web thật)

Mở từng link bằng trình duyệt. 54 văn bản trên Công báo và Bộ luật Lao động trên chinhphu.vn: đúng. Sai:
- 9 thủ tục thêm ở `db/postgres/15_...sql` (lương hưu, kết hôn có yếu tố nước ngoài, người cao tuổi...) mang **tên và link một bài cảnh báo lừa đảo** vì gắn vào "nguồn đầu tiên trong bảng".
- Trang chi tiết đọc link từ `source.canonical_url`, còn tệp 15 chỉ sửa `source_snapshot.captured_url`, nên vẫn hiện link cũ đã chết. Trợ lý AI đọc `captured_url` nên lệch với trang chi tiết.
- 19 tài liệu trỏ trang chủ dichvucong.gov.vn; 1 trỏ trang chủ Công báo; 2 bài lừa đảo trỏ trang 404; trợ cấp thất nghiệp trỏ nhầm "Chi trả trợ cấp thất nghiệp", khiếu nại cấp xã trỏ nhầm khiếu nại cấp Bộ Quốc phòng, sổ đỏ dự án bất động sản trỏ nhầm thủ tục cấp lần đầu cho tổ chức; thẻ BHYT (VssID) trỏ bài cảnh báo giả mạo BHXH.

Đã làm (đã chạy trên web thật): `db/postgres/16_sua_link_nguon_21122026.sql` gắn 47 tài liệu vào nguồn đúng (thêm bản lưu và xác minh mới, giữ bản lưu cũ, chạy lại không sinh thêm dữ liệu); `content.service.ts`, `procedures.service.ts` đọc `COALESCE(captured_url, canonical_url)` giống trợ lý; `kiem-thu-postgres.mjs` chạy thêm tệp 15, 16 và kiểm 4 điều. Chỉ có bản PostgreSQL vì các tài liệu này chỉ có ở web thật (giống tệp 12, 15). **Tối 21/12 kiểm tra `/api/content/...` trên web thật: link và tên nguồn của thường trú, người cao tuổi 70–75, kết hôn có yếu tố nước ngoài, thẻ BHYT đã đúng như tệp 16**, tức tệp 16 đã chạy và mã đọc `COALESCE` đã lên web.

Còn lại cho nhóm: chưa có trang riêng trên Cổng cho khiếu nại lần đầu cấp xã, lương hưu BHXH tự nguyện, sổ đỏ dự án bất động sản (chỉ có bản từng tỉnh), nên tạm trỏ trang tra cứu thủ tục. Thẻ BHYT (VssID) tạm trỏ "Thủ tục cấp thẻ BHYT" của BHXH. Bài lừa đảo trúng thưởng, shipper, lừa tình cảm chưa có bài Bộ Công an sát chủ đề (đang dùng bài "25 kịch bản").

### Số liệu chưa được dùng làm kết quả

- `data/eval100/experiment_*_summary.json` và `results_*` là **chạy mô phỏng** (`SIMULATED_OFFLINE_RUNNER`), không phải kết quả với AI thật.
- Hai phiếu chấm `blind_grading_grader*.csv` sinh từ câu trả lời mô phỏng, phải xuất lại.
- Một số tài liệu demo dùng số hiệu văn bản giả lập và ngày hiệu lực mẫu.

Không tự điền số liệu khảo sát, điểm chấm hay kết quả thực nghiệm. Thiếu thì ghi là thiếu.

## 6. Trang quản trị: việc đang bàn

**PO chốt 02/01/2027:** chỉ **tài khoản Quản trị chính** (`src/auth/super-admin.ts`, hàm CSDL `gds_is_super_admin`) được tự nhập, đối chiếu, duyệt, công bố bài của mình; mọi tài khoản khác làm đúng vai trò được phân. Quản trị, Biên tập viên đổi được lĩnh vực của bản nháp chưa từng công bố (`POST .../change-domain`; dữ liệu riêng của lĩnh vực cũ bị xóa). Cơ quan tiếp nhận hồ sơ không còn bắt buộc. Đã có mã và kiểm thử trên PostgreSQL tạm, **chưa bấm thử bằng trình duyệt**; SQL Server chưa thử (thủ tục công bố trong `sql/01` đã sửa nhưng CSDL đang có dữ liệu chưa nhận). PO còn phải chạy `db/postgres/08_quan_tri_tu_duyet_van_ban.sql` trên Supabase sau khi sao lưu; chưa chạy thì bài thiếu cơ quan tiếp nhận không duyệt được. Báo cáo đồ án còn ghi "không ai được tự duyệt", cần sửa.

PO đã gửi bản mô tả 4 nhóm, 9 mục và ma trận phân quyền. Kết luận ngày 19/12: **cấu trúc menu hợp lý, giữ nguyên**. **Ngày 21/12 PO cho phép sửa mã.** Phân quyền (mục 8 dưới đây và bảng đề xuất) và lỗi 1–7 **đã có mã và kiểm thử 21/12, mã đã lên web thật 22/12, chưa bấm thử bằng trình duyệt**.

**Đã sửa tối 21/12** (chi tiết luồng mới: [docs/KIEM_DUYET_VA_TAI_KHOAN.md](docs/KIEM_DUYET_VA_TAI_KHOAN.md#sửa-nút-duyệt-và-csdl-21122026-tối-đã-kiểm-thử-chưa-lên-web-thật)). `tools/test-admin-workflow-e2e.mjs` chạy trọn quy trình bằng chính mã máy chủ trên PGlite, 15/15 bước đạt; SQL Server chạy tệp 17 hai lần trên CSDL tạm, 13/13 kịch bản đạt (mã máy chủ chỉ thử trên PostgreSQL).
- Lỗi 1: hộp thoại mới `askForm` trong `gds-admin.js` bắt nhập lý do (15/30/30 ký tự), tích ô xác nhận, gõ `CONG_BO`; gửi đúng `reason`, `verifiedLegal`, `verifiedEvidence`.
- Lỗi 2: phiếu rà soát bài đã công bố ghi ngày vào văn bản căn cứ, gọi `usp_refresh_legal_validity` và `usp_record_post_review`; ghi chú bắt buộc ≥ 10 ký tự.
- Lỗi 3: ô Phạm vi, Các bước + Cơ quan tiếp nhận, Điều kiện hưởng, Dấu hiệu nhận biết ở cả form tiếp nhận và trang sửa; URL nguồn tự thành chứng cứ "cần xác minh"; Kiểm duyệt viên có nút "Đối chiếu nguồn này" (`POST .../evidence-verify-link`, chạy được trên web, không cần tệp trên máy).
- Lỗi 4: `runAutoCheck` gọi `usp_run_auto_check`, ghi `classified_by`; gửi duyệt bị chặn nếu chưa kiểm tra, "chưa đạt" hoặc thiếu dữ liệu; sửa nội dung/nguồn thì phải kiểm tra lại.
- Lỗi 5: quan hệ văn bản vào bảng chờ `pending_document_relation`, chỉ ghi thật khi công bố.
- Lỗi 6: tệp 18 (PostgreSQL) / 17 (SQL Server) thêm `undo_withdraw`, `update_link`, `dismiss_issue` vào `CK_gds_moderation_action`.
- Lỗi 7: `validity-refresh.service.ts` tính lại hiệu lực khi máy chủ khởi động (sau 45 giây) và mỗi 6 giờ.
- Lỗi phát hiện thêm khi viết kiểm thử, đã sửa: nút "Lưu bản nháp" gọi `POST .../save-draft` mà máy chủ không có; "Thêm/Thay đường dẫn nguồn" ghi `trust_tier` dạng chữ nên luôn lỗi; tiếp nhận cảnh báo lừa đảo ghi loại văn bản `canh_bao` bị CSDL từ chối; "Tạo phiên bản cập nhật" đọc sai ngày hiệu lực ("Thu Jan 01") và không chép nguồn chứng cứ.

**Lỗi ghi nhận ngày 19–20/12 (để đối chiếu, đã sửa như trên).**
1. Các nút Gửi kiểm duyệt, Phê duyệt, Công bố trong `public/js/gds-admin.js` gửi trường `note`, còn `workflow.service.ts` bắt buộc `reason` (tối thiểu 15, 30, 30 ký tự). Nút Công bố còn thiếu `verifiedLegal` và `verifiedEvidence`. Nên cho người dùng nhập lý do thật, không điền sẵn câu mẫu.
2. Phiếu rà soát hiệu lực: nhập ngày cho bài đã công bố thì bị trigger `53005` chặn; không nhập ngày thì chỉ ghi lịch sử (đọc mã).
3. Tài liệu mới nhập qua web không duyệt được: thiếu `item_scope`, và `procedure_step`/`procedure_office`, `benefit_condition` hoặc `scam_indicator`; trang quản trị chưa có ô nhập.
4. `saveRiskAssessment` không ghi `classified_by`, nên vi phạm ràng buộc `CK_gds_version_classified_pair`. Kết quả kiểm tra tự động cũng không chặn gửi duyệt (đọc mã).
5. Ghi quan hệ `thay_the` khi văn bản mới còn là bản nháp đã làm văn bản cũ thành `het_hieu_luc` ngay. Phải chờ đến khi công bố.
6. Hoàn tác gỡ công bố ghi `undo_withdraw`, nhưng `CK_gds_moderation_action` không cho phép giá trị này. Sửa cần đổi CSDL ở cả hai hệ.
7. Hiệu lực theo ngày chỉ tính lại khi mở trang quản trị hoặc ghi quan hệ văn bản, chưa có tác vụ hằng ngày (đọc mã).

8. **(Đã có mã và kiểm thử 21/12, mã đã lên web thật 22/12.)** Trước khi sửa: `GET /api/admin/users` (`listUsers`) và `GET /api/admin/system/overview` không kiểm tra quyền Quản trị: mọi nhân sự xem được email mọi tài khoản và nhật ký. Quản trị cấp được vai trò `admin` cho người khác; đổi quyền không ghi nhật ký; `gocdansinh@gmail.com` đang giữ đủ 5 vai trò (`db/postgres/13_grant_admin_role.sql`).

**Yêu cầu của PO ngày 21/12:** `gocdansinh@gmail.com` là Quản trị cao nhất, là tài khoản duy nhất được phân quyền; tài khoản khác không xem được trang phân quyền. Thiết kế 9 mục theo vai trò và cách làm: [docs/KIEM_DUYET_VA_TAI_KHOAN.md](docs/KIEM_DUYET_VA_TAI_KHOAN.md#thiết-kế-trang-quản-trị-theo-quy-trình-5-bước-đề-xuất-21122026).

**Đề xuất phân quyền.** Hai dòng "Luồng duyệt nhanh" và "Trả lại chỉnh sửa" đã chốt cùng quy trình ngày 20/12, **đã có mã và kiểm thử 21/12 khuya** ([chi tiết](docs/KIEM_DUYET_VA_TAI_KHOAN.md#luồng-duyệt-nhanh-và-người-phê-duyệt-trả-lại-21122026-khuya-đã-kiểm-thử-chưa-lên-web-thật)), mã đã lên web thật 22/12. Ngày 21/12 PO duyệt thiết kế trang quản trị; đã có mã cho các dòng Xem phản hồi, Đồng bộ RAG, Tài khoản và nhật ký, Admin duyệt/công bố, Menu, và đổi tên mục AI. Gộp `author` và `editor` chưa làm.

| Chức năng | Hiện tại | Đề xuất |
|---|---|---|
| Gỡ công bố, hoàn tác | Người phê duyệt, Admin | Người phê duyệt quyết định; Admin chỉ gỡ khẩn cấp (có mã 21/12 khuya, khớp SRS đã sửa) |
| Luồng duyệt nhanh | Chỉ là nhãn, vẫn qua Kiểm duyệt viên | Rủi ro thấp đi thẳng tới Người phê duyệt |
| Trả lại chỉnh sửa | Kiểm duyệt viên, Admin | Thêm Người phê duyệt |
| Xem phản hồi | Kiểm duyệt viên, Admin | Cả 4 vai trò |
| Đồng bộ RAG | Kiểm duyệt viên, Người phê duyệt, Admin | Chỉ Admin |
| Tài khoản, nhật ký hệ thống | Mọi nhân sự xem được | Chỉ Admin |
| Admin duyệt, công bố | Có sẵn quyền | Phải được cấp thêm vai trò |
| Menu | Vai trò nào cũng thấy đủ 9 mục | Ẩn mục không có quyền |

Tên gọi đề xuất: "RAG & Tương tác" thành "AI & phản hồi"; gộp `author` và `editor` thành "Biên tập viên".

## 7. Quy tắc làm việc

Sau khi sửa mã, chạy đủ 3 lệnh, cả ba phải đạt:

```
npx tsc --noEmit
npm run test:offline
npm run test:db-postgres
```

- **Kho mã này công khai.** Không commit mật khẩu, khóa API, `.env`, email cá nhân, họ tên hay mã số sinh viên.
- Không chạy `npm run dev` khi `.env` trỏ vào CSDL thật: máy chủ tự xóa OTP, phiên và hội thoại quá hạn.
- Không chạy lại `sql/01_...sql` hay `db/postgres/01_schema.sql` trên CSDL đang có dữ liệu.
- Thay đổi CSDL thật, và mọi lựa chọn về nghiên cứu hay nội dung báo cáo, do PO quyết định.
- Push lên `main` sẽ kích hoạt triển khai. Kiểm thử phải đạt trước khi push.
- Gom tài liệu vào ít tệp, có mục lục; không tạo nhiều tệp báo cáo lẻ.
- **Làm từ web:** môi trường đám mây không có `.env`, SQL Server, Ollama hay thư mục `.agent-workspace/`. Chạy `npm ci` trước. Việc cần CSDL thật thì để PO làm trên máy.

### Giữ tệp này luôn đúng (bắt buộc)

- Xong việc nào thì cập nhật mục 5, 6 hoặc 7 **trong cùng lượt đó**, đổi ngày ở đầu tệp và commit chung với mã.
- `.claude/settings.json` gọi `tools/claude/dong-bo-tien-do.cjs`: đầu phiên báo phần chưa ghi, cuối lượt nhắc nếu quên.
- Làm trên web thường nằm ở nhánh riêng. Nhắc PO gộp vào `main`, nếu không phiên khác sẽ không thấy.
- Trên máy PO, cập nhật thêm checklist trong `.agent-workspace/` nếu có.

### Quyết định đã chốt, không hỏi lại

- CSDL là nguồn chuẩn duy nhất; trợ lý chỉ dùng tài liệu đã công bố và còn hiệu lực.
- Mô hình AI: Groq gói miễn phí, `qwen/qwen3.8-27b`, dùng chung cho máy và web thật (PO chốt 20/12/2026, thay cho Ollama). Đặt `AI_PROVIDER=groq`, `AI_BASE_URL=https://api.groq.com/openai/v1`; khóa do PO tự điền vào `.env` và Render. Hạn mức công bố ngày 20/12: 10 lượt/phút, 100 lượt/ngày, 8.000 token/phút, 200.000 token/ngày. Không chạy `start-gds.ps1` vì tệp này đổi về Ollama.
- Quy trình 5 bước thay cho cách cũ (không còn tự động công bố nguồn nhà nước khi chưa có người duyệt).
- Thực nghiệm so sánh các cấu hình C0, C1, C2, C4. Người chấm điểm 40 câu cho C2 và C4, hai người chấm độc lập.
- Người soạn đáp án chuẩn không chấm câu mình soạn.
- Chỉ làm Phiếu khảo sát 2 (sau dùng thử), không làm Phiếu 1 (PO chốt 22/12/2026).
- Dữ liệu cá nhân theo Luật 91/2025/QH15 và Nghị định 356/2025/NĐ-CP, không dùng Nghị định 13/2023.
- Không dùng Antigravity nữa. Tài liệu cũ có nhắc tới thì chỉ để tham khảo.

### Cách PO muốn làm việc

- Chỉ dùng dịch vụ miễn phí (PO chốt 20/12/2026). Không đề xuất phương án trả phí, kể cả trả theo lượng dùng.
- PO không chuyên kỹ thuật: nói kết quả trước, hướng dẫn từng bước, tránh mã nội bộ khó hiểu.
- Trước khi báo việc nào "chưa làm", kiểm tra mã, kiểm thử và web thật. Trước đây từng liệt kê nhầm việc đã xong.
- Phân biệt rõ "đã có mã", "đã kiểm thử" và "đã chạy trên web thật".

## 8. Đọc thêm ở đâu

| Cần gì | Tệp |
|---|---|
| Cài đặt, chạy | [README.md](README.md), [docs/HUONG_DAN_CAI_DAT_VA_CHAY.md](docs/HUONG_DAN_CAI_DAT_VA_CHAY.md) |
| Báo cáo đồ án | [docs/BAO_CAO_DO_AN.md](docs/BAO_CAO_DO_AN.md) |
| Kết quả kiểm thử | [docs/BAO_CAO_KIEM_THU.md](docs/BAO_CAO_KIEM_THU.md) |
| Góp ý giao diện và nội dung | [docs/NHAN_XET_GOC_DAN_SINH.md](docs/NHAN_XET_GOC_DAN_SINH.md) |
| Kiểm duyệt, tài khoản | [docs/KIEM_DUYET_VA_TAI_KHOAN.md](docs/KIEM_DUYET_VA_TAI_KHOAN.md) |
| Dữ liệu, huấn luyện ý định | [docs/DU_LIEU_VA_DONG_BO.md](docs/DU_LIEU_VA_DONG_BO.md) |
| Cách chấm thực nghiệm | [docs/RUBRIC_CHAM_DIEM_0_2.md](docs/RUBRIC_CHAM_DIEM_0_2.md), [data/eval100/README.md](data/eval100/README.md), [data/eval200/README.md](data/eval200/README.md) (bộ 200 câu, 21/12) |
| Vận hành, sao lưu | [docs/VAN_HANH.md](docs/VAN_HANH.md) |

Checklist chi tiết từng việc nằm ở `.agent-workspace/` trên máy PO, không đưa lên GitHub. Khi xong một việc, cập nhật bảng ở mục 5 của tệp này.
