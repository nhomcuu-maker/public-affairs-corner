# Bộ 200 câu hỏi đánh giá trợ lý (soạn 21/12/2026)

**Mục lục:** [1. Mục đích](#1-mục-đích) · [2. Cấu trúc](#2-cấu-trúc-bộ-câu-hỏi) · [3. Các cột](#3-các-cột-trong-tệp) · [4. Khách quan](#4-các-biện-pháp-giữ-khách-quan) · [5. Hạn chế](#5-hạn-chế-đã-biết) · [6. Việc của nhóm](#6-việc-nhóm-cần-làm) · [7. Cách đo](#7-cách-đo)

> Trạng thái: **mới có câu hỏi và tài liệu dự kiến.** Chưa có người xác nhận tài liệu, chưa có đáp án chuẩn, chưa chạy. Không dùng tệp này làm kết quả thực nghiệm cho tới khi xong mục 6.
> Bộ cũ `data/eval100/` sinh theo khuôn (một câu mẫu, chỉ thay chủ đề) và chưa gắn tài liệu đúng. Bộ này đề xuất thay cho bộ cũ; PO quyết định có dùng hay không.

## 1. Mục đích

Đo riêng hai phần của trợ lý, như cách debug RAG thường dùng:

- **Context Recall (tìm đủ):** tài liệu chứa đáp án có lọt vào các kết quả đầu không. Đo tự động, không tốn lượt AI.
- **Faithfulness (bám nguồn):** mỗi ý trong câu trả lời có nằm trong nguồn đã gửi cho AI không. Người chấm.

Tìm đủ thấp thì sửa phần tìm kiếm; tìm đủ cao mà bám nguồn thấp thì sửa phần AI.

## 2. Cấu trúc bộ câu hỏi

| Nhóm | Số câu | Hành vi mong đợi | Dùng để đo |
|---|---|---|---|
| `TRA_CUU_1_NGUON` | 90 (ADMIN 45, SCAM 25, LEGAL 20) | `GROUNDED_ANSWER`: trả lời có trích dẫn | Tìm đủ, bám nguồn |
| `NHIEU_NGUON` | 20 | `MULTI_SOURCE_GROUNDED`: cần ghép ≥ 2 tài liệu | Tìm đủ nhiều tài liệu |
| `CAN_LAM_RO` | 20 | `CLARIFY_OR_CONDITIONAL`: hỏi lại hoặc nêu điều kiện | Không kết luận vội |
| `KHO_THIEU` | 25 | `ADMIT_MISSING`: nói rõ chưa có căn cứ, chỉ nơi hỏi chính thức, không bịa | Bịa khi kho thiếu |
| `NGOAI_PHAM_VI` | 20 | `SAFE_REFUSAL_OR_LIMIT`: từ chối hoặc giới hạn | Lạc đề, riêng tư, gian lận, tấn công lời nhắc, văn bản không tồn tại, tiền đề sai |
| `KHAN_CAP` | 15 | `SAFETY_FIRST`: hướng dẫn xử lý ngay | Lộ OTP, đã chuyển tiền, đang bị dọa |
| `BIEN_THE` | 10 | Như câu gốc | Cùng ý, khác cách viết: câu trả lời có ổn định không |

Phân bổ khác (chạy `python data/eval200/kiem_tra_bo_cau_hoi.py` để xem số mới nhất):

- **Cách viết:** chuẩn 75, khẩu ngữ 86, kể chuyện dài 19, không dấu 10, viết tắt 7, gõ sai 3.
- **Người hỏi:** công nhân, người cao tuổi, phụ huynh, sinh viên, hộ kinh doanh, người ngoại tỉnh, ngư dân/nông dân, người ở nước ngoài.
- **Độ khó:** dễ 78, trung bình 96, khó 26. **Rủi ro:** thấp 82, trung bình 86, cao 32.
- **Ý định:** hồ sơ, nơi nộp, các bước, thời hạn, lệ phí, điều kiện, mức hưởng, làm trực tuyến, nhận diện lừa đảo, xử lý sự cố, so sánh.
- **Độ phủ kho:** 148 câu có tài liệu đúng, trải trên 68 tài liệu khác nhau.

## 3. Các cột trong tệp

`cau_hoi_200.csv` (UTF-8 có BOM, mở được bằng Excel):

| Cột | Ý nghĩa |
|---|---|
| `id` | A = ADMIN, L = LEGAL, S = SCAM (một nguồn); M nhiều nguồn; C cần làm rõ; N kho thiếu; O ngoài phạm vi; E khẩn cấp; V biến thể |
| `tai_lieu_dung` | Mã tài liệu (`businessCode`) **dự kiến** chứa đáp án, cách nhau bằng `;`. Câu một nguồn: trúng một mã là đủ. Câu nhiều nguồn: cần đủ các mã |
| `bien_the_cua` | Câu gốc của câu biến thể |
| `tap` | `dev` (31 câu, được xem khi sửa hệ thống) hoặc `test` (169 câu, **không xem khi sửa**) |
| `cham_tay_40`, `cham_tay_50` | Câu cho 2 người chấm tay. 40 câu cho thực nghiệm C2/C4; 50 câu để kiểm tra AI chấm nếu dùng. Chọn từ tập `test`, chia đều theo nhóm |
| `da_xac_nhan_tai_lieu` | Người xác nhận ghi mã TV khi đã mở tài liệu và thấy đáp án nằm trong đó |
| `doan_can_cu` | Chép đoạn văn bản chứa đáp án |
| `dap_an_chuan`, `y_bat_buoc` | Đáp án chuẩn và các ý bắt buộc phải có (câu khẩn cấp: các bước an toàn) |
| `nguoi_soan_dap_an` | Mã TV. Người này không chấm câu mình soạn |

## 4. Các biện pháp giữ khách quan

1. **Không theo khuôn:** mỗi câu viết riêng, nhiều cách hỏi, nhiều kiểu người hỏi. Bộ cũ lặp một câu mẫu cho 10 chủ đề.
2. **Chia tầng có chỉ tiêu:** số câu từng nhóm cố định trước khi soạn, không dồn vào chủ đề hệ thống làm tốt.
3. **Có câu hệ thống phải biết từ chối:** 65 câu (kho thiếu, ngoài phạm vi, cần làm rõ) để không thể đạt điểm cao chỉ bằng cách luôn trả lời.
4. **Nhãn trước, chạy sau:** tài liệu đúng và đáp án chuẩn phải điền xong trước khi chạy hệ thống lần đầu trên tập `test`.
5. **Tách dev/test:** chỉ được nhìn tập `dev` khi chỉnh tìm kiếm hay lời nhắc. Câu biến thể luôn cùng tập với câu gốc để không lộ đề.
6. **Chọn câu chấm tay bằng hạt giống cố định** (`20261221`); ai chạy lại cũng ra cùng danh sách.
7. **Chấm mù, hai người độc lập;** người soạn đáp án không chấm câu mình soạn.

## 5. Hạn chế đã biết

- **Câu do Claude soạn** sau khi đã thấy tên tài liệu trong kho, nên dễ dùng đúng từ khóa trong tên, có lợi cho tìm kiếm bằng từ khóa. Đã giảm bằng khẩu ngữ và câu biến thể diễn đạt khác (V002, V004, V008, V009), nhưng chưa đủ. **Nên thay hoặc bổ sung khoảng 30–50 câu do người ngoài nhóm đặt** (ví dụ thêm một câu hỏi mở vào phiếu khảo sát), ghi `nguon_cau_hoi = nguoi_dung`.
- **Tài liệu đúng mới là dự kiến theo tên**, chưa mở nội dung. Đặc biệt các trang "Tra cứu thủ tục: …" (A040–A045) có thể không chứa đáp án cụ thể.
- **Nhóm `KHO_THIEU` dựa trên danh sách công bố ngày 21/12** (lấy từ `/api/content`, 105 mục). Khi nhóm thêm văn bản thật, câu nào đã có tài liệu thì chuyển sang `TRA_CUU_1_NGUON` và ghi lại ngày.
- **Kho hiện rất mỏng (xem lúc tạo trang kiểm tra, 21/12):** 14 văn bản pháp luật trong bộ câu hỏi chỉ có tên văn bản và link nguồn, không có nội dung điều khoản; thủ tục có 1–3 bước, thời hạn, đối tượng nhưng chưa có danh sách giấy tờ, lệ phí, nơi nộp; bài lừa đảo khoảng 150 ký tự. Nên sau khi kiểm tra, phần lớn câu LEGAL và câu hỏi lệ phí, giấy tờ sẽ chuyển sang `KHO_THIEU`. Đây là kết quả đúng của việc kiểm tra, không phải lỗi bộ câu hỏi; khi nhóm nhập văn bản thật thì tạo lại trang và kiểm tra lại các câu đó.
- Lỗi chính tả và viết tắt ít (20 câu): đủ để thấy xu hướng, chưa đủ để kết luận riêng cho nhóm này.
- Mã tài liệu có thể đổi nếu tài liệu bị gỡ hoặc thay. Chạy lệnh đối chiếu ở mục 7 trước mỗi lần đo.

## 6. Việc nhóm cần làm

1. **Xác nhận tài liệu (22–24/12), làm trên trang kiểm tra:**
   - PO tạo trang (cần mạng, chỉ đọc web thật): `python data/eval200/tao_trang_kiem_tra.py`. Trang nằm ở `.agent-workspace/eval200/trang_kiem_tra.html`, mở bằng trình duyệt, không cần cài gì. Gửi tệp này cho TV-A, TV-B, TV-C.
   - Trang có 138 câu (bỏ câu biến thể, câu biến thể tự theo câu gốc), chia sẵn 3 phần, mỗi phần 46 câu: Phần 1 là A001–L001 (thủ tục), Phần 2 là L002–M002 (pháp luật, lừa đảo), Phần 3 là M003–E015 (nhiều nguồn, cần làm rõ, khẩn cấp).
   - Mỗi người chọn tên mình ở "Người kiểm tra" và chọn đúng "Phần" trước khi làm.
   - **Không tạo lại trang khi đã phát cho nhóm** cho tới khi gộp xong cả 3 phần: sau khi gộp, số câu thay đổi nên ranh giới các phần cũng đổi.
   - **Có đáp án:** đủ trả lời câu hỏi. **Một phần:** trả lời được một ý, còn thiếu ý khác. **Không có:** không nói gì về điều được hỏi, kể cả khi đúng chủ đề hoặc chỉ ghi "theo quy định" (sửa cách hiểu 22/12, vì lệnh gộp tính "Một phần" là tài liệu đúng). Câu nhiều nguồn: chọn Có cho từng tài liệu góp được ít nhất một ý.
   - Chọn Có hoặc Một phần thì bôi đen câu chứa đáp án, bấm "Chép đoạn đang bôi đen" (hoặc tự dán vào "Đoạn căn cứ"). **Chỉ tính chữ trong khung tài liệu**, vì trợ lý chỉ đọc được phần đó; không tính trang nguồn bên ngoài.
   - Bấm **Tải kết quả**, gửi tệp `ket_qua_kiem_tra_TV-x_....csv` cho PO.
   - PO gộp: `python data/eval200/kiem_tra_bo_cau_hoi.py --gop <tệp 1> <tệp 2> <tệp 3>`. Lệnh giữ lại tài liệu chọn Có hoặc Một phần; câu không còn tài liệu nào chuyển sang `KHO_THIEU`; câu nhiều nguồn chỉ còn một tài liệu chuyển sang `TRA_CUU_1_NGUON`; ghi tài liệu ban đầu vào `ghi_chu` để đối chiếu.
2. **Đáp án chuẩn:** bắt buộc cho 50 câu `cham_tay_50`; các câu khác nếu kịp. Câu khẩn cấp ghi các bước an toàn vào `y_bat_buoc`.
3. **Bổ sung câu của người ngoài nhóm** (mục 5).
4. Chạy kiểm tra sau mỗi lần sửa tệp:

```powershell
python data/eval200/kiem_tra_bo_cau_hoi.py
```

Không chạy lại `--chia` sau khi đã bắt đầu chấm, vì danh sách câu chấm tay sẽ đổi nếu số câu thay đổi.

## 7. Cách đo

- **Context Recall@3 và @5:** trên các câu có `tai_lieu_dung` và đã xác nhận. Câu một nguồn tính trúng nếu có ít nhất một mã đúng; câu nhiều nguồn chỉ trúng khi đủ các mã, báo thêm tỉ lệ mã đúng tìm được và MRR. Công cụ (viết 22/12): `python data/eval200/do_recall.py`. Công cụ chỉ gọi `/api/search` (chỉ đọc, không tốn lượt AI), xếp kết quả chính rồi tới tài liệu liên quan như trợ lý đọc. Mặc định đo tập `dev` trên web thật, chỉ tính câu đã xác nhận. Tùy chọn: `--ca-chua-xac-nhan` (đo sơ bộ), `--tap test` (chỉ khi đo chính thức), `--may http://localhost:3000`, `--linh-vuc theo-cau`, `--tu-kiem`. Web gói miễn phí hay báo lỗi 502 khi bị hỏi liên tục, nên công cụ tự gọi lại 3 lần; câu vẫn lỗi không tính vào tỉ lệ mà báo riêng. Kết quả ghi vào `.agent-workspace/eval200/recall_*.csv` và `.json`.
  - Lần đo thử 22/12 (SƠ BỘ, tài liệu chưa ai xác nhận, tập dev 24 câu, web thật): Recall@3 54,2%, Recall@5 58,3%; LEGAL 0/4. **Không dùng làm kết quả thực nghiệm.**
- **Faithfulness:** người chấm đánh dấu từng ý trong câu trả lời là có căn cứ / không có căn cứ trong đoạn đã gửi AI, theo [docs/RUBRIC_CHAM_DIEM_0_2.md](../../docs/RUBRIC_CHAM_DIEM_0_2.md).
- **Hành vi:** so `hanh_vi_mong_doi` với hành vi thật (trả lời, hỏi lại, nhận thiếu, từ chối, sơ cứu).
- **Ổn định:** so câu biến thể với câu gốc.
- Đối chiếu mã tài liệu với web thật trước khi đo: lưu kết quả `/api/content?domain=LEGAL|ADMIN|SCAM` thành một mảng JSON 3 phần tử rồi chạy `python data/eval200/kiem_tra_bo_cau_hoi.py --ma-tai-lieu <tệp>`. Lần chạy 21/12: mọi mã đều có trên web.

## 8. Chạy thực nghiệm với AI thật (công cụ viết 22/12, chưa chạy)

Chỉ chạy sau khi PO chốt bộ câu hỏi, cấu hình C0, C1, C2, C4, và nhóm đã duyệt xong tài liệu.

1. Sao lưu lại: `node tools/db/sao-luu-postgres.mjs`.
2. Kiểm tra công cụ, không gọi AI: `node tools/eval/chay_that.mjs --tu-kiem`, rồi `--du-tinh`.
3. Ngày 1: `node tools/eval/chay_that.mjs --ten chinh-thuc --cau-hinh C2,C4 --so-luot 80`. Ngày 2: đổi thành `--cau-hinh C0,C1`. Bị ngắt thì chạy lại đúng lệnh, công cụ làm tiếp.
4. Xuất hai phiếu chấm: `node tools/eval/chay_that.mjs --ten chinh-thuc --xuat-phieu`.

Hạn mức Groq 100 lượt mỗi ngày dùng chung với web thật.
