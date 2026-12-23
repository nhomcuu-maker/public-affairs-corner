<!-- Bản nguồn của báo cáo. Xuất Word: .venv/Scripts/python.exe tools/docs/xuat_bao_cao_word.py (đọc hướng dẫn ở đầu tệp đó).
Bố cục và quy cách theo Phụ lục 8 của Khoa. Các chỗ [ ... ] là phần nhóm điền. Kho mã công khai: họ tên, MSSV, tên GVHD chỉ điền trong bản Word nộp. -->

<!-- BIA -->

**ĐẠI HỌC QUỐC GIA THÀNH PHỐ HỒ CHÍ MINH**

**TRƯỜNG ĐẠI HỌC KHOA HỌC XÃ HỘI VÀ NHÂN VĂN**

**KHOA THÔNG TIN VÀ QUẢN LÝ**

**ĐỒ ÁN TỐT NGHIỆP**

**XÂY DỰNG HỆ THỐNG HỖ TRỢ TRA CỨU PHÁP LUẬT, THỦ TỤC HÀNH CHÍNH VÀ CẢNH BÁO LỪA ĐẢO DÂN SINH TÍCH HỢP TRỢ LÝ AI CÓ KIỂM CHỨNG CĂN CỨ (GÓC DÂN SINH)**

Giảng viên hướng dẫn đồ án: `[Học hàm/Học vị Tên GVHD]`

Nhóm sinh viên thực hiện:

`[1. Họ tên – MSSV]`

`[2. Họ tên – MSSV]`

`[3. Họ tên – MSSV]`

`[4. Họ tên – MSSV]`

Ngành: Quản lý thông tin

Khóa: `[Khóa]`

Thành phố Hồ Chí Minh, tháng 01 năm 2027

<!-- HET_BIA -->

<!-- MUC_LUC -->
**Mục lục**

- [LỜI CAM ĐOAN](#lời-cam-đoan)
- [LỜI CẢM ƠN](#lời-cảm-ơn)
- [DANH MỤC TỪ VIẾT TẮT](#danh-mục-từ-viết-tắt)
- [TÓM TẮT ĐỒ ÁN TỐT NGHIỆP](#tóm-tắt-đồ-án-tốt-nghiệp)
- [PHẦN GIỚI THIỆU](#phần-giới-thiệu)
  - [1. Lý do chọn đề tài](#1-lý-do-chọn-đề-tài)
  - [2. Tình hình nghiên cứu](#2-tình-hình-nghiên-cứu)
  - [3. Mục đích nghiên cứu](#3-mục-đích-nghiên-cứu)
  - [4. Nhiệm vụ nghiên cứu](#4-nhiệm-vụ-nghiên-cứu)
  - [5. Đối tượng và phạm vi nghiên cứu](#5-đối-tượng-và-phạm-vi-nghiên-cứu)
  - [6. Phương pháp nghiên cứu](#6-phương-pháp-nghiên-cứu)
  - [7. Các kết quả đạt được](#7-các-kết-quả-đạt-được)
  - [8. Kết cấu của đồ án](#8-kết-cấu-của-đồ-án)
- [CHƯƠNG 1. CƠ SỞ LÝ THUYẾT](#chương-1-cơ-sở-lý-thuyết)
  - [1.1. Truy hồi thông tin](#11-truy-hồi-thông-tin)
  - [1.2. Mô hình ngôn ngữ lớn và vấn đề ảo giác](#12-mô-hình-ngôn-ngữ-lớn-và-vấn-đề-ảo-giác)
  - [1.3. Sinh câu trả lời có truy hồi tài liệu](#13-sinh-câu-trả-lời-có-truy-hồi-tài-liệu)
  - [1.4. Phương pháp đánh giá](#14-phương-pháp-đánh-giá)
  - [1.5. Quy định về bảo vệ dữ liệu cá nhân](#15-quy-định-về-bảo-vệ-dữ-liệu-cá-nhân)
  - [1.6. Sản phẩm liên quan và khoảng trống](#16-sản-phẩm-liên-quan-và-khoảng-trống)
  - [1.7. Kết luận chương 1](#17-kết-luận-chương-1)
- [CHƯƠNG 2. PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG](#chương-2-phân-tích-và-thiết-kế-hệ-thống)
  - [2.1. Phân tích yêu cầu](#21-phân-tích-yêu-cầu)
  - [2.2. Kiến trúc tổng thể](#22-kiến-trúc-tổng-thể)
  - [2.3. Thiết kế dữ liệu](#23-thiết-kế-dữ-liệu)
  - [2.4. Thiết kế quy trình quản lý tài liệu năm bước](#24-thiết-kế-quy-trình-quản-lý-tài-liệu-năm-bước)
  - [2.5. Thiết kế luồng hỏi đáp của trợ lý](#25-thiết-kế-luồng-hỏi-đáp-của-trợ-lý)
  - [2.6. Thiết kế truy hồi lai để thử nghiệm](#26-thiết-kế-truy-hồi-lai-để-thử-nghiệm)
  - [2.7. Thiết kế an toàn và bảo vệ dữ liệu cá nhân](#27-thiết-kế-an-toàn-và-bảo-vệ-dữ-liệu-cá-nhân)
  - [2.8. Kết luận chương 2](#28-kết-luận-chương-2)
- [CHƯƠNG 3. XÂY DỰNG HỆ THỐNG](#chương-3-xây-dựng-hệ-thống)
  - [3.1. Môi trường và công cụ](#31-môi-trường-và-công-cụ)
  - [3.2. Xây dựng cơ sở dữ liệu trên hai hệ quản trị](#32-xây-dựng-cơ-sở-dữ-liệu-trên-hai-hệ-quản-trị)
  - [3.3. Xây dựng trang quản trị](#33-xây-dựng-trang-quản-trị)
  - [3.4. Xây dựng chức năng tìm kiếm](#34-xây-dựng-chức-năng-tìm-kiếm)
  - [3.5. Xây dựng trợ lý hỏi đáp](#35-xây-dựng-trợ-lý-hỏi-đáp)
  - [3.6. Giao diện người dùng](#36-giao-diện-người-dùng)
  - [3.7. Kho tri thức](#37-kho-tri-thức)
  - [3.8. Triển khai và vận hành](#38-triển-khai-và-vận-hành)
  - [3.9. Kết luận chương 3](#39-kết-luận-chương-3)
- [CHƯƠNG 4. KIỂM THỬ VÀ ĐÁNH GIÁ](#chương-4-kiểm-thử-và-đánh-giá)
  - [4.1. Kế hoạch kiểm thử](#41-kế-hoạch-kiểm-thử)
  - [4.2. Kết quả kiểm thử chức năng và bảo mật](#42-kết-quả-kiểm-thử-chức-năng-và-bảo-mật)
  - [4.3. Hiệu năng](#43-hiệu-năng)
  - [4.4. Thiết kế thực nghiệm đánh giá câu trả lời](#44-thiết-kế-thực-nghiệm-đánh-giá-câu-trả-lời)
  - [4.5. Khảo sát người dùng sau dùng thử](#45-khảo-sát-người-dùng-sau-dùng-thử)
  - [4.6. Đối chiếu với tiêu chí nghiệm thu](#46-đối-chiếu-với-tiêu-chí-nghiệm-thu)
  - [4.7. Thảo luận](#47-thảo-luận)
  - [4.8. Kết luận chương 4](#48-kết-luận-chương-4)
- [PHẦN KẾT LUẬN](#phần-kết-luận)
  - [1. Kết quả đạt được](#1-kết-quả-đạt-được)
  - [2. Ưu điểm](#2-ưu-điểm)
  - [3. Hạn chế](#3-hạn-chế)
  - [4. Kiến nghị và hướng phát triển](#4-kiến-nghị-và-hướng-phát-triển)
- [TÀI LIỆU THAM KHẢO](#tài-liệu-tham-khảo)
- [PHỤ LỤC](#phụ-lục)
  - [Phụ lục A. Danh sách nguồn tin cậy](#phụ-lục-a-danh-sách-nguồn-tin-cậy)
  - [Phụ lục B. Ví dụ câu hỏi đánh giá](#phụ-lục-b-ví-dụ-câu-hỏi-đánh-giá)
  - [Phụ lục C. Quy trình chấm điểm độc lập](#phụ-lục-c-quy-trình-chấm-điểm-độc-lập)
  - [Phụ lục D. Phiếu khảo sát sau dùng thử](#phụ-lục-d-phiếu-khảo-sát-sau-dùng-thử)
  - [Phụ lục E. Hướng dẫn chạy lại hệ thống và kiểm thử](#phụ-lục-e-hướng-dẫn-chạy-lại-hệ-thống-và-kiểm-thử)
  - [Phụ lục F. Hồ sơ theo mẫu của Khoa](#phụ-lục-f-hồ-sơ-theo-mẫu-của-khoa)
<!-- HET_MUC_LUC -->

# LỜI CAM ĐOAN

Nhóm tác giả cam đoan đồ án tốt nghiệp với đề tài **"Xây dựng hệ thống hỗ trợ tra cứu pháp luật, thủ tục hành chính và cảnh báo lừa đảo dân sinh tích hợp trợ lý AI có kiểm chứng căn cứ (Góc Dân Sinh)"** là kết quả làm việc của nhóm dưới sự hướng dẫn của `[Học hàm/Học vị Tên GVHD]`, không sao chép đồ án khác dưới bất kỳ hình thức nào.

Các số liệu kiểm thử, kết quả đo và thông tin về dữ liệu trong đồ án được lấy từ chính hệ thống của nhóm. Những kết quả chưa thu thập được, gồm thực nghiệm chất lượng câu trả lời, điểm chấm độc lập và khảo sát người dùng, được ghi rõ là chưa có, không thay bằng số liệu mô phỏng.

Nhóm có sử dụng công cụ trí tuệ nhân tạo Claude Code (Anthropic) và Antigravity (Google) trong quá trình thực hiện: hỗ trợ viết và sửa mã nguồn, viết kiểm thử tự động, soạn dự thảo bộ câu hỏi đánh giá, vẽ sơ đồ, soạn dự thảo và hiệu đính văn bản báo cáo. `[Nhóm xác nhận trước khi nộp: đã đọc, kiểm tra lại toàn bộ nội dung và chịu trách nhiệm về đồ án]`.

*Thành phố Hồ Chí Minh, ngày ... tháng ... năm 2027*

**Đại diện nhóm thực hiện**

# LỜI CẢM ƠN

Nhóm trân trọng cảm ơn quý Thầy, Cô Khoa Thông tin và Quản lý, Trường Đại học Khoa học Xã hội và Nhân văn, Đại học Quốc gia Thành phố Hồ Chí Minh đã giảng dạy và trang bị kiến thức nền tảng trong suốt khóa học.

Nhóm cảm ơn `[Học hàm/Học vị Tên GVHD]` đã định hướng đề tài, góp ý về quy trình quản lý tài liệu, cách thiết kế thực nghiệm và chuẩn mực trích dẫn để nhóm hoàn thành đồ án này.

`[Bổ sung lời cảm ơn người tham gia dùng thử và khảo sát sau khi hoàn thành khảo sát]`

# DANH MỤC TỪ VIẾT TẮT

| Từ viết tắt | Diễn giải |
|---|---|
| ADMIN | Nhóm tri thức thủ tục hành chính trong hệ thống |
| AI | Artificial Intelligence (trí tuệ nhân tạo) |
| API | Application Programming Interface (giao diện lập trình ứng dụng) |
| BHXH | Bảo hiểm xã hội |
| BHYT | Bảo hiểm y tế |
| BM25 | Best Matching 25 (hàm xếp hạng tài liệu theo từ khóa) |
| CSDL | Cơ sở dữ liệu |
| GVHD | Giảng viên hướng dẫn |
| JSON | JavaScript Object Notation (định dạng dữ liệu có cấu trúc) |
| LEGAL | Nhóm tri thức pháp luật và quyền lợi trong hệ thống |
| LLM | Large Language Model (mô hình ngôn ngữ lớn) |
| OCR | Optical Character Recognition (nhận dạng ký tự quang học) |
| OTP | One-Time Password (mật khẩu dùng một lần) |
| RAG | Retrieval-Augmented Generation (sinh câu trả lời có truy hồi tài liệu) |
| RLS | Row-Level Security (bảo mật theo từng dòng dữ liệu) |
| RRF | Reciprocal Rank Fusion (hợp nhất thứ hạng nghịch đảo) |
| SCAM | Nhóm tri thức cảnh báo lừa đảo trong hệ thống |
| SHA-256 | Secure Hash Algorithm 256 bit (hàm băm mật mã) |
| SUS | System Usability Scale (thang đo khả năng sử dụng) |
| TC | Tiêu chí nghiệm thu của đồ án, đánh số từ TC01 đến TC36 |
| TP.HCM | Thành phố Hồ Chí Minh |

<!-- DANH_MUC_BANG_HINH -->

# TÓM TẮT ĐỒ ÁN TỐT NGHIỆP

Người dân thường gặp khó khăn khi tra cứu quy định pháp luật, chuẩn bị hồ sơ hành chính và nhận diện thủ đoạn lừa đảo trực tuyến, do thông tin phân tán, ngôn ngữ khó hiểu và nhiều nội dung đã hết hiệu lực vẫn lưu hành trên mạng. Mô hình ngôn ngữ lớn diễn đạt tự nhiên nhưng có thể tạo ra thông tin sai và không dẫn được nguồn. Đồ án xây dựng Góc Dân Sinh, một cổng tra cứu có trợ lý hỏi đáp, trong đó câu trả lời chỉ được soạn từ tài liệu đã công bố trong kho tri thức và phải kèm nguồn để người dân đối chiếu.

Hệ thống gồm giao diện web, máy chủ NestJS, cơ sở dữ liệu chạy được trên PostgreSQL và SQL Server, cùng mô hình ngôn ngữ gọi qua dịch vụ Groq. Tài liệu đi qua quy trình năm bước: tiếp nhận và đối chiếu, kiểm tra tự động, phân loại rủi ro, phê duyệt công bố, quản lý hiệu lực và hậu kiểm. Trợ lý che thông tin nhạy cảm, nhận diện tình huống khẩn cấp, tìm tài liệu theo từ khóa, chọn tối đa ba tài liệu sát câu hỏi để gửi cho mô hình, rồi kiểm tra trích dẫn và con số trước khi hiển thị. Khi thiếu căn cứ, hệ thống nói rõ là thiếu.

Hệ thống đang hoạt động trên Internet với 126 tài liệu công bố thuộc ba lĩnh vực. Toàn bộ 61 bộ kiểm thử ngoại tuyến và 32 kịch bản kiểm thử cơ sở dữ liệu đều đạt. Trên máy thử nghiệm, việc lưu sẵn văn bản đã chuẩn hóa giảm thời gian tìm kiếm trung vị từ 746,7 ms xuống 20,0 ms. Hạn chế lớn nhất là nội dung kho còn mỏng, các tài liệu nạp ban đầu chưa có người đối chiếu, và kết quả thực nghiệm chất lượng câu trả lời cùng khảo sát người dùng chưa có tại thời điểm viết bản này.

**Từ khóa:** tra cứu pháp luật, thủ tục hành chính, cảnh báo lừa đảo, sinh câu trả lời có truy hồi, quản lý tài liệu, bảo vệ dữ liệu cá nhân.

# PHẦN GIỚI THIỆU

## 1. Lý do chọn đề tài

Trong đời sống hằng ngày, người dân thường xuyên cần thông tin về bảo hiểm, lao động, hộ tịch, cư trú, đất đai, các thủ tục phải làm tại cơ quan nhà nước và những thủ đoạn lừa đảo đang lưu hành. Thông tin chính thống phần lớn đã được công khai, nhưng việc tìm và hiểu đúng vẫn gặp ba trở ngại.

Thứ nhất, thông tin phân tán và khó biết còn hiệu lực hay không. Văn bản pháp luật nằm trên Công báo và cổng văn bản của Chính phủ, thủ tục nằm trên Cổng Dịch vụ công quốc gia, cảnh báo lừa đảo nằm trên trang của Bộ Công an và Bảo hiểm xã hội (BHXH). Các bài tổng hợp trên mạng xã hội thường không ghi số hiệu, hoặc vẫn giữ nội dung của văn bản đã bị thay thế.

Thứ hai, cách người dân đặt câu hỏi khác xa ngôn ngữ văn bản. Người hỏi dùng khẩu ngữ, viết tắt, viết không dấu, gõ sai, trong khi công cụ tìm kiếm truyền thống đòi hỏi đúng từ khóa hoặc số hiệu.

Thứ ba, lừa đảo trực tuyến gây thiệt hại lớn và nạn nhân thường không biết phải làm gì ngay sau khi sự việc xảy ra. Nhóm không tự khảo sát nhu cầu của người dân mà dựa vào số liệu đã công bố, trình bày trong Bảng 0.1.

**Bảng 0.1. Số liệu đã công bố về lừa đảo trực tuyến và dịch vụ công trực tuyến**

| Vấn đề | Số liệu | Nguồn |
|---|---|---|
| Quy mô lừa đảo trực tuyến | Giai đoạn 2020–2025 cả nước xảy ra hơn 24.000 vụ, thiệt hại gần 40 nghìn tỷ đồng; riêng năm 2025 số vụ giảm hơn 20% | Cục Cảnh sát hình sự, Bộ Công an, dẫn theo [20] |
| Thiệt hại gần đây | 11 tháng đầu năm 2025 ước tính trên 6.000 tỷ đồng | Bộ Công an, dẫn theo [17] |
| Thủ đoạn phổ biến | Mạo danh công an là hình thức phổ biến nhất năm 2025 | Khảo sát trực tuyến 60.300 người dùng của Hiệp hội An ninh mạng quốc gia, dẫn theo [17] |
| Cách xử lý khi bị lừa | Chỉ 32,12% nạn nhân được hỏi có báo cơ quan chức năng; 12,03% chấp nhận mất tiền mà không làm gì tiếp theo | Hiệp hội An ninh mạng quốc gia, dẫn theo [17] |
| Sử dụng dịch vụ công trực tuyến | Năm 2024, gần 14% người dân dùng Cổng Dịch vụ công quốc gia và khoảng 9% dùng cổng cấp tỉnh để làm thủ tục | PAPI 2024 (18.894 người được chọn mẫu ngẫu nhiên), dẫn theo [19] |
| Mức độ thuận tiện của cổng cấp tỉnh | Năm 2024, không cổng nào trong 63 cổng đạt mức "tốt" ở quá nửa số tiêu chí đánh giá; nhiều người dân vẫn cần công chức hỗ trợ hoặc làm thay | Nghiên cứu đánh giá 63 cổng năm 2024, dẫn theo [18] |

Các số liệu trong Bảng 0.1 cho thấy hai điều liên quan trực tiếp đến đề tài: nhiều nạn nhân chưa có phản ứng phù hợp sau khi bị lừa, và phần lớn người dân chưa dùng cổng dịch vụ công trực tuyến để làm thủ tục. Các nguồn có phạm vi và thời điểm thống kê khác nhau nên không so sánh trực tiếp với nhau. Khảo sát của Hiệp hội An ninh mạng quốc gia thực hiện trực tuyến trên nền tảng của Hiệp hội. Số liệu dịch vụ công thuộc giai đoạn trước khi sắp xếp lại đơn vị hành chính cấp tỉnh. Những số liệu này mô tả bối cảnh chung cả nước, chưa đo trực tiếp nhu cầu của người dân Thành phố Hồ Chí Minh (TP.HCM) đối với một hệ thống như Góc Dân Sinh.

Sự phổ biến của mô hình ngôn ngữ lớn (LLM) mở ra khả năng giải thích thông tin bằng lời dễ hiểu. Tuy nhiên, hiện tượng mô hình tạo ra nội dung trôi chảy nhưng sai, thường gọi là ảo giác, đã được ghi nhận rộng rãi [8]. Trong lĩnh vực pháp luật và thủ tục, một mức tiền, một thời hạn hoặc một loại giấy tờ bị bịa có thể khiến người dân mất công, mất quyền lợi. Vì vậy, nhóm chọn hướng xây dựng một hệ thống mà câu trả lời chỉ dựa trên kho tài liệu có nguồn gốc rõ ràng, có người chịu trách nhiệm kiểm duyệt, và luôn kèm nguồn để người đọc tự kiểm tra.

## 2. Tình hình nghiên cứu

Hướng tiếp cận kết hợp truy hồi tài liệu với mô hình sinh được Lewis và cộng sự đề xuất năm 2020 dưới tên Retrieval-Augmented Generation (RAG) [11]. Thay vì chỉ dựa vào tham số đã học, mô hình nhận thêm các đoạn tài liệu liên quan đến câu hỏi. Tổng quan của Gao và cộng sự cho thấy hướng này phát triển nhanh, với nhiều cải tiến ở khâu trước và sau truy hồi [7]. Về đánh giá, bộ công cụ RAGAS đề xuất tách chất lượng truy hồi và mức độ bám nguồn của câu trả lời thành các chỉ số riêng [6]. Đây là cơ sở để nhóm đo hai phần này độc lập.

Ở khâu truy hồi, BM25 vẫn là phương pháp từ khóa được dùng làm chuẩn so sánh [15]. Truy hồi bằng vector ngữ nghĩa cho kết quả tốt hơn BM25 trên nhiều bộ dữ liệu hỏi đáp miền mở [9], và mô hình biểu diễn câu như Sentence-BERT giúp việc so sánh ngữ nghĩa đủ nhanh để tìm kiếm [14]. Hai cách tìm có điểm mạnh khác nhau, nên thường được kết hợp bằng phương pháp hợp nhất thứ hạng nghịch đảo (RRF) [4].

Ở góc độ sản phẩm, người dân hiện có ba nhóm công cụ: cổng thông tin nhà nước, trang tra cứu văn bản và trợ lý AI tổng quát. Mục 1.6 so sánh các nhóm này. Khoảng trống mà đồ án hướng tới là một hệ thống gộp ba nhu cầu gần nhau của người dân gồm pháp luật, thủ tục và phòng chống lừa đảo, đồng thời gắn trợ lý hỏi đáp với quy trình kiểm duyệt tài liệu có phân vai.

## 3. Mục đích nghiên cứu

Mục đích của đồ án là xây dựng và đánh giá một nguyên mẫu hệ thống giúp người dân tra cứu thông tin pháp luật dân sinh, thủ tục hành chính và cảnh báo lừa đảo từ nguồn chính thống, có trợ lý hỏi đáp tiếng Việt trả lời kèm trích dẫn, và có quy trình quản lý tài liệu bảo đảm nội dung được kiểm soát trước khi công bố.

Đồ án tập trung trả lời ba câu hỏi:

1. Có thể tổ chức quy trình quản lý tài liệu như thế nào để một nhóm nhỏ vẫn kiểm soát được nguồn gốc, hiệu lực và trách nhiệm của từng nội dung?
2. Trợ lý cần những bước kiểm soát nào để hạn chế câu trả lời không có căn cứ và xử lý an toàn khi người dân đang bị lừa?
3. So với việc hỏi thẳng mô hình ngôn ngữ, việc đưa tài liệu truy hồi vào có cải thiện tính đúng và mức độ bám nguồn của câu trả lời hay không?

## 4. Nhiệm vụ nghiên cứu

- Tìm hiểu cơ sở lý thuyết về truy hồi thông tin, RAG, cách đánh giá hệ thống hỏi đáp và quy định bảo vệ dữ liệu cá nhân.
- Phân tích yêu cầu của người dân và của đội ngũ quản trị nội dung; xác định 36 tiêu chí nghiệm thu.
- Thiết kế kiến trúc, mô hình dữ liệu, quy trình quản lý tài liệu năm bước và luồng hỏi đáp có kiểm soát.
- Xây dựng hệ thống, thu thập tài liệu từ nguồn nhà nước và đưa hệ thống lên Internet bằng các dịch vụ miễn phí.
- Kiểm thử chức năng, bảo mật, hiệu năng; thiết kế thực nghiệm so sánh bốn cấu hình và khảo sát người dùng sau dùng thử.
- Đối chiếu kết quả với tiêu chí nghiệm thu, nêu hạn chế và hướng phát triển.

## 5. Đối tượng và phạm vi nghiên cứu

Đối tượng nghiên cứu là quy trình quản lý tri thức dân sinh và phương pháp xây dựng trợ lý hỏi đáp có trích dẫn. Người dùng hướng tới gồm người dân có nhu cầu tra cứu và nhân sự quản trị nội dung.

Về nội dung, đồ án giới hạn trong ba lĩnh vực: pháp luật và quyền lợi (LEGAL), thủ tục hành chính (ADMIN) và cảnh báo lừa đảo (SCAM). Về không gian, thủ tục được thí điểm cho TP.HCM; quy định chung áp dụng toàn quốc. Về thời gian, dữ liệu được thu thập và kiểm tra trong tháng 12 năm 2026.

Hệ thống cung cấp thông tin tham khảo, không thay thế tư vấn pháp lý, không tiếp nhận hồ sơ, không kết luận một cá nhân hay tổ chức cụ thể là lừa đảo và không yêu cầu người dân cung cấp giấy tờ tùy thân, số tài khoản hay mã OTP.

## 6. Phương pháp nghiên cứu

- **Nghiên cứu tài liệu:** tổng hợp công trình về truy hồi thông tin, RAG, đánh giá hệ thống; văn bản về bảo vệ dữ liệu cá nhân; số liệu đã công bố về bối cảnh.
- **Phân tích và thiết kế hệ thống:** xác định vai trò, ca sử dụng, mô hình dữ liệu và luồng xử lý; điều chỉnh theo góp ý của giảng viên hướng dẫn (GVHD).
- **Xây dựng nguyên mẫu:** phát triển theo từng phần nhỏ, mỗi thay đổi đều đi kèm kiểm thử tự động.
- **Kiểm thử:** kiểm thử đơn vị, kiểm thử tích hợp với CSDL, kiểm thử trọn quy trình và kiểm thử giao diện.
- **Thực nghiệm so sánh:** chạy cùng một bộ câu hỏi trên nhiều cấu hình, hai người chấm độc lập theo thang điểm định trước.
- **Khảo sát người dùng:** người dùng tự thực hiện bốn nhiệm vụ rồi trả lời thang đo khả năng sử dụng (SUS) và câu hỏi hài lòng.

Công cụ chính gồm NestJS, TypeScript, PostgreSQL, SQL Server, Python, dịch vụ Groq, Render và Supabase. Phần mềm quản lý mã nguồn là Git và GitHub.

## 7. Các kết quả đạt được

- Hệ thống web hoạt động tại địa chỉ `goc-dan-sinh.onrender.com`, có 126 tài liệu công bố thuộc ba lĩnh vực.
- Quy trình quản lý tài liệu năm bước với bốn vai trò, chặn việc một người tự duyệt nội dung của mình, giữ lại mọi phiên bản và mọi thao tác.
- Trợ lý hỏi đáp có kiểm soát trước và sau khi gọi mô hình: che thông tin nhạy cảm, xử lý khẩn cấp, giữ phạm vi, giới hạn tài liệu gửi đi, kiểm tra trích dẫn và con số.
- Bộ kiểm thử tự động gồm 61 bộ ngoại tuyến và 32 kịch bản CSDL, công cụ sao lưu và nạp lại dữ liệu đã thử khớp từng dòng.
- Bộ 200 câu hỏi đánh giá và công cụ chạy thực nghiệm bốn cấu hình. Kết quả thực nghiệm và khảo sát chưa có tại thời điểm viết bản này.

## 8. Kết cấu của đồ án

Ngoài phần giới thiệu, kết luận, tài liệu tham khảo và phụ lục, đồ án gồm bốn chương:

- **Chương 1. Cơ sở lý thuyết:** truy hồi thông tin, RAG, phương pháp đánh giá, quy định về dữ liệu cá nhân và các sản phẩm liên quan.
- **Chương 2. Phân tích và thiết kế hệ thống:** yêu cầu, kiến trúc, mô hình dữ liệu, quy trình năm bước, luồng hỏi đáp và thiết kế an toàn.
- **Chương 3. Xây dựng hệ thống:** môi trường, cách hiện thực từng phần, giao diện, kho tri thức và việc triển khai.
- **Chương 4. Kiểm thử và đánh giá:** kết quả kiểm thử, hiệu năng, thiết kế thực nghiệm, khảo sát và đối chiếu tiêu chí.

# CHƯƠNG 1. CƠ SỞ LÝ THUYẾT

## 1.1. Truy hồi thông tin

### 1.1.1. Bài toán và quy trình chung

Truy hồi thông tin là việc tìm trong một tập tài liệu lớn những tài liệu đáp ứng nhu cầu của người dùng, thường biểu diễn bằng một câu truy vấn [12]. Một hệ thống truy hồi gồm ba phần: xử lý tài liệu để tạo chỉ mục, xử lý câu truy vấn theo cùng quy tắc, và xếp hạng tài liệu theo mức độ phù hợp.

Với tiếng Việt, khâu xử lý văn bản có vài đặc điểm riêng. Từ tiếng Việt thường gồm nhiều âm tiết viết rời, ví dụ "thường trú", "bảo hiểm thất nghiệp", nên so khớp từng âm tiết dễ nhầm. Dấu thanh mang nghĩa, nhưng nhiều người gõ không dấu khi dùng điện thoại. Người dùng cũng hay viết tắt như "bhyt", "cccd", "ko", "dc". Vì vậy, chuẩn hóa văn bản là bước quyết định chất lượng tìm kiếm, không chỉ là bước phụ.

Đồ án xử lý theo ba hướng: bỏ dấu ở cả tài liệu và câu hỏi để so khớp, mở rộng từ viết tắt bằng từ điển, và sửa lỗi gõ khi một từ chỉ cách từ chuẩn một thao tác theo khoảng cách Damerau–Levenshtein. Damerau chỉ ra rằng phần lớn lỗi gõ thuộc bốn loại: thừa, thiếu, sai một ký tự và đảo hai ký tự kề nhau [5]. Giới hạn một thao tác giúp sửa được lỗi phổ biến mà ít làm thay đổi từ viết đúng.

### 1.1.2. Truy hồi theo từ khóa và BM25

BM25 là hàm xếp hạng xuất phát từ khung xác suất của Robertson và cộng sự [15]. Điểm của tài liệu d với câu hỏi q được tính theo công thức (1.1):

$$ BM25(q,d) = \sum_{t \in q} IDF(t) \cdot \frac{f(t,d) \cdot (k_1 + 1)}{f(t,d) + k_1 \cdot (1 - b + b \cdot \frac{|d|}{avgdl})} \quad (1.1) $$

Trong đó f(t,d) là số lần từ t xuất hiện trong d, |d| là độ dài tài liệu, avgdl là độ dài trung bình, k₁ và b là tham số điều chỉnh, IDF(t) là trọng số cho biết từ t hiếm đến mức nào trong toàn tập. Công thức thể hiện ba ý: từ hiếm có giá trị phân biệt cao hơn; từ lặp lại nhiều lần thì điểm tăng nhưng chậm dần; tài liệu dài bị giảm điểm để không được lợi chỉ vì dài.

Ưu điểm của BM25 là nhanh, dễ giải thích, bắt tốt số hiệu văn bản và thuật ngữ. Nhược điểm là không nhận ra các cách nói khác nhau của cùng một ý. Người dân hỏi "mất việc có được tiền không" sẽ không khớp từ khóa với "trợ cấp thất nghiệp".

### 1.1.3. Truy hồi theo ngữ nghĩa

Truy hồi ngữ nghĩa biểu diễn câu hỏi và đoạn tài liệu thành vector số, rồi tìm các vector gần nhau, thường đo bằng độ tương đồng cosine. Các mô hình nhúng câu được xây dựng trên kiến trúc Transformer [16]. Sentence-BERT huấn luyện mô hình để hai câu gần nghĩa có vector gần nhau, nhờ đó vector của tài liệu có thể tính trước và chỉ cần tính vector của câu hỏi khi tìm [14]. Karpukhin và cộng sự cho thấy cách này vượt BM25 trên nhiều bộ hỏi đáp miền mở [9].

Truy hồi ngữ nghĩa cần mô hình nhúng phù hợp với ngôn ngữ, tốn bộ nhớ và khó giải thích vì sao một tài liệu được chọn. Nó cũng có thể trả về đoạn gần nghĩa nhưng sai số hiệu hoặc sai đối tượng áp dụng, điều đáng lưu ý trong lĩnh vực pháp luật.

### 1.1.4. Kết hợp hai cách bằng RRF

RRF gộp nhiều danh sách kết quả dựa vào thứ hạng thay vì điểm số, nên không cần quy đổi thang điểm giữa các phương pháp [4]. Điểm hợp nhất của tài liệu d được tính theo công thức (1.2):

$$ RRF(d) = \sum_{r \in R} \frac{1}{k + rank_r(d)} \quad (1.2) $$

Trong đó R là tập các danh sách kết quả, rankᵣ(d) là thứ hạng của d trong danh sách r, k là hằng số làm giảm ảnh hưởng của các vị trí đầu. Đồ án dùng k = 60, giá trị được dùng trong công trình gốc. Tài liệu đứng cao ở cả hai danh sách sẽ có điểm cao nhất.

## 1.2. Mô hình ngôn ngữ lớn và vấn đề ảo giác

Mô hình ngôn ngữ lớn hiện nay chủ yếu dựa trên kiến trúc Transformer với cơ chế chú ý [16]. Mô hình sinh văn bản bằng cách dự đoán từng đơn vị từ tiếp theo dựa trên ngữ cảnh. Cơ chế này tạo ra văn bản trôi chảy, nhưng không bảo đảm nội dung đúng sự thật.

Ji và cộng sự phân ảo giác thành hai loại [8]. Loại thứ nhất là nội dung mâu thuẫn với nguồn được cung cấp. Loại thứ hai là nội dung không thể kiểm chứng từ nguồn, dù có thể đúng hoặc sai. Loại thứ hai khó phát hiện hơn, vì câu trả lời vẫn có vẻ hợp lý và có thể kèm cả trích dẫn. Trong quá trình thử nghiệm, nhóm gặp đúng tình huống này: mô hình thêm vế "trừ trường hợp..." vào câu trả lời về trợ cấp thất nghiệp, trong khi tài liệu gửi kèm không có vế đó.

Với thông tin dân sinh, ba dạng sai có hậu quả rõ rệt là sai con số (mức tiền, thời hạn), sai giấy tờ và sai cơ quan. Dạng thứ ba hay xảy ra vì mô hình học từ dữ liệu cũ, trong khi bộ máy nhà nước đã sắp xếp lại. Các dạng sai này là căn cứ để nhóm thiết kế bước kiểm tra sau khi mô hình trả lời.

## 1.3. Sinh câu trả lời có truy hồi tài liệu

RAG gồm hai giai đoạn: truy hồi các đoạn tài liệu liên quan, rồi đưa các đoạn đó cùng câu hỏi vào mô hình để sinh câu trả lời [11]. So với việc chỉ dùng mô hình, RAG có ba lợi thế phù hợp với bài toán của đồ án. Nội dung được cập nhật bằng cách sửa kho tài liệu, không cần huấn luyện lại. Câu trả lời có thể gắn với nguồn cụ thể. Phạm vi trả lời được giới hạn bằng chính phạm vi của kho.

RAG không tự loại bỏ ảo giác. Nếu bước truy hồi trả về tài liệu sai chủ đề, mô hình có thể dựa vào đó để trả lời sai. Nếu tài liệu đúng nhưng thiếu ý, mô hình có thể tự bổ sung. Gao và cộng sự phân biệt RAG cơ bản với RAG nâng cao, trong đó phần nâng cao thêm bước xử lý trước và sau truy hồi [7]. Đồ án theo hướng này với các bước: lọc theo trạng thái và hiệu lực, lọc theo chủ đề, giới hạn số tài liệu gửi đi, yêu cầu mô hình trả lời theo cấu trúc, kiểm tra trích dẫn và có câu trả lời dự phòng.

Một điểm khác biệt trong thiết kế là việc coi "không trả lời được" là một kết quả hợp lệ. Khi kho không có tài liệu phù hợp, hệ thống nói rõ là thiếu căn cứ và chỉ nơi hỏi chính thức. Vì thế, bộ câu hỏi đánh giá của đồ án có một nhóm riêng gồm những câu mà câu trả lời đúng là thừa nhận kho thiếu thông tin.

## 1.4. Phương pháp đánh giá

### 1.4.1. Đánh giá truy hồi

Hit@k là tỷ lệ câu hỏi có ít nhất một tài liệu đúng nằm trong k kết quả đầu. Recall@k là tỷ lệ tài liệu đúng được tìm thấy trong k kết quả đầu, tính trung bình trên các câu hỏi. Với câu hỏi chỉ có một tài liệu đúng, hai chỉ số bằng nhau. Với câu hỏi cần ghép nhiều tài liệu, Recall@k chặt hơn. Hai chỉ số này đo tự động được, với điều kiện đã có người xác nhận tài liệu đúng cho từng câu.

### 1.4.2. Đánh giá câu trả lời

Theo hướng tách riêng từng khía cạnh [6], mỗi câu trả lời được chấm về tính đúng của nội dung, mức độ bám nguồn và tính chính xác của trích dẫn. Đồ án dùng người chấm với thang 0, 1, 2 điểm, không dùng mô hình ngôn ngữ để chấm thay người.

Vì số câu hỏi không lớn, tỷ lệ quan sát được cần đi kèm khoảng tin cậy. Đồ án dùng khoảng Wilson [21], ổn định hơn cách tính thông thường khi cỡ mẫu nhỏ hoặc tỷ lệ gần 0 và 1. Với tỷ lệ quan sát p trên n câu và z = 1,96 cho mức tin cậy 95%, khoảng tin cậy được tính theo công thức (1.3):

$$ \frac{p + \frac{z^2}{2n} \pm z \sqrt{\frac{p(1-p)}{n} + \frac{z^2}{4n^2}}}{1 + \frac{z^2}{n}} \quad (1.3) $$

Để kiểm tra hai người chấm có thống nhất hay không, đồ án dùng hệ số Kappa của Cohen [3], tính theo công thức (1.4):

$$ \kappa = \frac{p_o - p_e}{1 - p_e} \quad (1.4) $$

Trong đó pₒ là tỷ lệ đồng thuận quan sát được, pₑ là tỷ lệ đồng thuận kỳ vọng nếu hai người chấm ngẫu nhiên. Landis và Koch đề xuất cách đọc: từ 0,41 đến 0,60 là mức vừa phải, từ 0,61 đến 0,80 là mức đáng kể, trên 0,80 là gần như hoàn toàn [10].

### 1.4.3. Đánh giá khả năng sử dụng

SUS gồm 10 câu, trả lời theo thang 1 đến 5, xen kẽ câu tích cực và tiêu cực [1]. Với câu lẻ, điểm đóng góp là điểm trả lời trừ 1; với câu chẵn, điểm đóng góp là 5 trừ điểm trả lời. Tổng điểm đóng góp nhân 2,5 cho ra thang 0 đến 100. SUS ngắn, dễ thực hiện và cho một con số chung, nhưng không chỉ ra nguyên nhân cụ thể. Vì vậy, đồ án dùng SUS cùng với kết quả tự báo cho từng nhiệm vụ và câu hỏi mở.

## 1.5. Quy định về bảo vệ dữ liệu cá nhân

Hệ thống hỏi đáp dễ tiếp nhận dữ liệu cá nhân ngoài ý muốn, vì người dân có thể gõ số điện thoại, số giấy tờ, thậm chí mã OTP vào câu hỏi. Khung pháp lý áp dụng cho đồ án là Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 [13] và Nghị định số 356/2025/NĐ-CP quy định chi tiết và biện pháp thi hành luật này [2].

Từ hai văn bản, nhóm rút ra các yêu cầu thiết kế sau: chỉ thu thập dữ liệu cần thiết cho mục đích đã nêu; việc lưu hội thoại phải dựa trên sự đồng ý rõ ràng, không chọn sẵn; có thời hạn lưu; người dùng xóa được dữ liệu của mình; dữ liệu được bảo vệ bằng biện pháp kỹ thuật và phân quyền. Mục 2.7 trình bày cách đưa các yêu cầu này vào thiết kế. Đây là cách nhóm vận dụng quy định vào một nguyên mẫu học thuật, chưa phải ý kiến đánh giá tuân thủ của cơ quan có thẩm quyền.

## 1.6. Sản phẩm liên quan và khoảng trống

Bảng 1.1 so sánh các nhóm công cụ mà người dân đang có. Nội dung so sánh là nhận định định tính của nhóm dựa trên chức năng công khai, không phải kết quả đo.

**Bảng 1.1. So sánh các nhóm công cụ tra cứu thông tin dân sinh**

| Tiêu chí | Cổng thông tin nhà nước | Trang tra cứu văn bản | Trợ lý AI tổng quát | Góc Dân Sinh |
|---|---|---|---|---|
| Nguồn nội dung | Chính thống, trực tiếp | Tổng hợp từ văn bản | Dữ liệu huấn luyện, có thể kèm tìm kiếm web | Tài liệu dẫn từ cổng nhà nước |
| Độ phủ | Rất rộng | Rất rộng | Rất rộng | Hẹp, 126 tài liệu |
| Hỏi bằng khẩu ngữ | Hạn chế | Hạn chế | Tốt | Có, trong phạm vi kho |
| Trích dẫn nguồn | Là nguồn gốc | Có | Tùy công cụ, có thể sai | Bắt buộc với câu trả lời của AI |
| Trạng thái hiệu lực | Có ở cổng văn bản | Có | Không bảo đảm | Có, dùng để loại khỏi câu trả lời |
| Hướng dẫn khi đang bị lừa | Bài viết riêng lẻ | Thường không có | Có, không ổn định | Hướng dẫn soạn sẵn, trả ngay |
| Khi không có thông tin | Không có kết quả | Không có kết quả | Có thể tự suy đoán | Báo thiếu căn cứ, chỉ nơi hỏi |

Theo Bảng 1.1, Góc Dân Sinh không cạnh tranh về độ phủ. Giá trị của hệ thống nằm ở chỗ gắn trợ lý với kho tài liệu có quy trình kiểm duyệt, ưu tiên an toàn khi người dân gặp lừa đảo và thừa nhận khi thiếu thông tin.

## 1.7. Kết luận chương 1

Chương 1 trình bày các khái niệm làm cơ sở cho đồ án: truy hồi theo từ khóa, theo ngữ nghĩa và cách kết hợp; nguyên nhân mô hình ngôn ngữ trả lời sai; vai trò và giới hạn của RAG; phương pháp đánh giá truy hồi, câu trả lời và khả năng sử dụng; quy định về dữ liệu cá nhân. Từ đó rút ra hai định hướng cho thiết kế. Thứ nhất, chất lượng câu trả lời phụ thuộc vào chất lượng kho tài liệu, nên quy trình quản lý tài liệu phải là phần trung tâm. Thứ hai, truy hồi tài liệu chưa đủ để loại bỏ câu trả lời sai, nên cần kiểm soát cả trước và sau khi gọi mô hình.

# CHƯƠNG 2. PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG

## 2.1. Phân tích yêu cầu

### 2.1.1. Các vai trò sử dụng hệ thống

Hệ thống có năm vai trò. Người dân sử dụng phần công khai và không cần đăng nhập. Bốn vai trò còn lại thuộc đội ngũ quản trị nội dung: Biên tập viên tiếp nhận và đối chiếu tài liệu, Kiểm duyệt viên xác minh tài liệu rủi ro cao và rà soát hiệu lực, Người phê duyệt quyết định công bố hoặc gỡ công bố, Quản trị quản lý tài khoản và theo dõi hệ thống. Hình 2.1 trình bày các ca sử dụng chính.

![Hình 2.1. Sơ đồ ca sử dụng của hệ thống](hinh/so-do-ca-su-dung.png)

Theo Hình 2.1, Quản trị không tham gia duyệt nội dung hằng ngày. Quản trị chỉ được gỡ công bố trong trường hợp khẩn cấp. Cách tách này tránh việc một tài khoản có toàn quyền vừa cấp quyền vừa tự đưa nội dung lên.

### 2.1.2. Yêu cầu chức năng

Từ mục đích nghiên cứu và góp ý của GVHD, nhóm xác định các yêu cầu chức năng trong Bảng 2.1. Mỗi yêu cầu được gắn với tiêu chí nghiệm thu (TC) tương ứng để kiểm tra khi hoàn thành.

**Bảng 2.1. Yêu cầu chức năng và tiêu chí nghiệm thu liên quan**

| Mã | Yêu cầu | Người dùng | Tiêu chí |
|---|---|---|---|
| CN01 | Tìm kiếm trên cả ba lĩnh vực, chấp nhận câu hỏi không dấu, viết tắt, gõ sai | Người dân | TC08 |
| CN02 | Xem chi tiết thủ tục: các bước, giấy tờ, lệ phí, nơi nộp, nguồn | Người dân | TC02, TC08 |
| CN03 | Hỏi trợ lý bằng câu tự nhiên, nhận câu trả lời kèm nguồn | Người dân | TC09, TC10 |
| CN04 | Nhận hướng dẫn ngay khi lộ OTP, đã chuyển tiền hoặc đang bị đe dọa | Người dân | TC11, TC28 |
| CN05 | Được báo rõ khi hệ thống thiếu căn cứ hoặc câu hỏi ngoài phạm vi | Người dân | TC11, TC19 |
| CN06 | Gửi phản hồi, báo nội dung sai | Người dân | TC06 |
| CN07 | Tiếp nhận tài liệu, nhập thông tin riêng theo từng lĩnh vực, gắn nguồn | Biên tập viên | TC02, TC03 |
| CN08 | Kiểm tra tự động và phân loại rủi ro trước khi gửi duyệt | Biên tập viên, hệ thống | TC03, TC04 |
| CN09 | Đối chiếu nguồn, xác minh, trả lại kèm lý do | Kiểm duyệt viên | TC04, TC05 |
| CN10 | Phê duyệt công bố, gỡ công bố, khôi phục | Người phê duyệt | TC04, TC06 |
| CN11 | Quản lý hiệu lực, quan hệ giữa các văn bản, lịch hậu kiểm | Kiểm duyệt viên, hệ thống | TC05 |
| CN12 | Quản lý tài khoản, phân quyền, xem nhật ký | Quản trị | TC12, TC25 |

### 2.1.3. Yêu cầu phi chức năng

Bảng 2.2 liệt kê các yêu cầu phi chức năng và ngưỡng đánh giá. Các ngưỡng này được xác định trong tài liệu định hướng của đồ án trước khi đo.

**Bảng 2.2. Yêu cầu phi chức năng**

| Nhóm | Yêu cầu | Ngưỡng | Tiêu chí |
|---|---|---|---|
| Chất lượng truy hồi | Tài liệu đúng nằm trong 5 kết quả đầu | Hit@5 từ 85% | TC15 |
| Chất lượng trả lời | Câu trả lời đúng nội dung | Từ 85% | TC16 |
| Bám nguồn | Câu trả lời phù hợp nguồn đã dẫn | Từ 90% | TC17 |
| Trích dẫn | Nguồn dẫn đúng với nội dung | Từ 95% | TC18 |
| Từ chối đúng | Xử lý đúng câu thiếu căn cứ, ngoài phạm vi | Từ 90% | TC19 |
| Có dẫn nguồn | Câu trả lời của AI có ít nhất một nguồn hợp lệ | 100% | TC20 |
| Tốc độ tìm kiếm | Thời gian phản hồi trung vị | Không quá 3 giây | TC21 |
| Tốc độ hỏi đáp | Thời gian phản hồi trung vị | Không quá 20 giây | TC22 |
| Dễ sử dụng | Giao diện tiếng Việt, chức năng chính dễ nhận ra | Khảo sát sau dùng thử | TC23 |
| Bảo mật | Không lộ mật khẩu, khóa; chặn mọi truy cập trái quyền | 100% ca bị chặn | TC24, TC25 |
| Minh bạch | Có thông báo phạm vi và giới hạn hỗ trợ | Có trên giao diện | TC28 |

Ngoài các ngưỡng trên, đồ án có hai ràng buộc thực tế. Hệ thống chỉ dùng dịch vụ miễn phí, nên phải chấp nhận giới hạn số lượt gọi mô hình và thời gian khởi động của máy chủ. Đội ngũ chỉ có bốn người, nên quy trình kiểm duyệt phải phân biệt mức rủi ro để không quá tải.

### 2.1.4. Đặc tả các ca sử dụng tiêu biểu

Ba ca sử dụng có nhiều quy tắc nhất được đặc tả trong Bảng 2.3, Bảng 2.4 và Bảng 2.5.

**Bảng 2.3. Đặc tả ca sử dụng: hỏi trợ lý**

| Mục | Nội dung |
|---|---|
| Tác nhân | Người dân, không cần đăng nhập |
| Điều kiện trước | Mở được trang web; câu hỏi không vượt quá 240 ký tự |
| Luồng chính | 1. Người dân nhập câu hỏi. 2. Hệ thống che thông tin nhạy cảm và kiểm tra tình huống khẩn cấp. 3. Hệ thống tìm và chọn tài liệu. 4. Mô hình soạn câu trả lời. 5. Hệ thống kiểm tra và hiển thị câu trả lời kèm nguồn |
| Luồng thay thế | Có dấu hiệu khẩn cấp: hiện hướng dẫn an toàn. Câu hỏi mơ hồ: hỏi lại. Ngoài phạm vi: thông báo phạm vi. Không có tài liệu: báo thiếu căn cứ |
| Luồng lỗi | Mô hình không phản hồi hoặc hết hạn mức: hiện kết quả tra cứu. Gửi quá nhanh: yêu cầu thử lại sau |
| Kết quả | Hội thoại chỉ được lưu khi người dân đã chọn đồng ý |

**Bảng 2.4. Đặc tả ca sử dụng: phê duyệt và công bố tài liệu**

| Mục | Nội dung |
|---|---|
| Tác nhân | Người phê duyệt |
| Điều kiện trước | Tài liệu đã qua kiểm tra tự động; tài liệu rủi ro cao đã được xác minh; người thực hiện không phải người nhập hoặc gửi |
| Luồng chính | 1. Mở tài liệu trong hàng chờ. 2. Xem nội dung, nguồn, mức rủi ro và ý kiến xác minh. 3. Với luồng nhanh, mở nguồn gốc và ghi kết quả đối chiếu. 4. Nhập lý do, đánh dấu hai mục xác nhận, gõ cụm từ xác nhận. 5. Hệ thống công bố và ghi nhật ký |
| Luồng thay thế | Trả lại Biên tập viên kèm lý do; hoặc chuyển sang luồng xác minh |
| Luồng lỗi | Nguồn chưa đối chiếu, thiếu lý do hoặc tự duyệt: hệ thống từ chối và nêu nguyên nhân |
| Kết quả | Người dân và trợ lý thấy phiên bản mới; quan hệ thay thế với văn bản cũ bắt đầu có tác dụng |

**Bảng 2.5. Đặc tả ca sử dụng: gỡ công bố**

| Mục | Nội dung |
|---|---|
| Tác nhân | Người phê duyệt; Quản trị trong trường hợp khẩn cấp |
| Điều kiện trước | Tài liệu đang được công bố |
| Luồng chính | 1. Biên tập viên hoặc Kiểm duyệt viên gửi đề xuất kèm lý do. 2. Người phê duyệt xem đề xuất. 3. Người phê duyệt chọn gỡ hoặc không gỡ và ghi lý do |
| Luồng thay thế | Người phê duyệt tự gỡ khi phát hiện sai sót; gỡ nhầm thì khôi phục trong vòng một phút |
| Luồng lỗi | Quá một phút: không khôi phục được, phải tạo phiên bản mới và duyệt lại |
| Kết quả | Tài liệu không còn trong kết quả tìm kiếm và câu trả lời của trợ lý; dữ liệu và nhật ký vẫn được giữ |

## 2.2. Kiến trúc tổng thể

Hệ thống được tổ chức thành bốn lớp như Hình 2.2.

![Hình 2.2. Kiến trúc tổng thể của hệ thống](hinh/so-do-kien-truc.png)

**Lớp giao diện** gồm các trang web viết bằng HTML, CSS và JavaScript thuần. Nhóm không dùng khung giao diện vì các trang chủ yếu hiển thị nội dung, và cách này giúp trang nhẹ, dễ bảo trì. Khung trò chuyện là một thành phần dùng chung, xuất hiện ở góc màn hình hoặc mở thành trang riêng.

**Lớp máy chủ ứng dụng** dùng NestJS, chia thành các mô-đun theo nghiệp vụ. Một máy chủ phục vụ cả giao diện và giao diện lập trình ứng dụng (API), nên không phát sinh vấn đề gọi chéo tên miền.

**Lớp dữ liệu** được thiết kế để chạy trên hai hệ quản trị. PostgreSQL phục vụ web đang chạy vì có dịch vụ miễn phí phù hợp. SQL Server phục vụ môi trường phát triển trên máy cá nhân. Một lớp truy cập dữ liệu chung chuyển đổi các khác biệt về cú pháp, tên bảng và kiểu tham số.

**Lớp dịch vụ ngoài** gồm mô hình ngôn ngữ gọi qua Groq và các cổng nguồn nhà nước. Phần truy hồi lai viết bằng Python, gồm BM25, vector và RRF, nằm trong nhóm công cụ thử nghiệm. **Phần này chưa được nối vào web.** Trợ lý trên web tìm tài liệu bằng từ khóa trong CSDL. Lý do là gói miễn phí của máy chủ không đủ bộ nhớ để chạy thêm mô hình nhúng, và nhóm muốn có kết quả thực nghiệm trước khi quyết định thay đổi cách tìm.

Bảng 2.6 trình bày các quyết định thiết kế chính cùng lý do và cái giá phải trả.

**Bảng 2.6. Các quyết định thiết kế chính**

| Quyết định | Lý do | Điểm đánh đổi |
|---|---|---|
| CSDL là nguồn dữ liệu chuẩn duy nhất | Trạng thái công bố, hiệu lực chỉ quản lý ở một nơi | Kết quả tìm kiếm phụ thuộc vào kết nối CSDL |
| Web tìm theo từ khóa, chưa dùng vector | Không cần thêm máy chủ, dễ giải thích kết quả | Bỏ sót khi câu hỏi dùng từ khác hẳn tài liệu |
| Gọi mô hình qua dịch vụ, không chạy tại chỗ | Máy chủ miễn phí không chạy được mô hình lớn | Phụ thuộc hạn mức và tình trạng dịch vụ |
| Tình huống khẩn cấp dùng hướng dẫn soạn sẵn | Phản hồi ngay, nội dung ổn định | Phải bảo trì hướng dẫn thủ công |
| Hỗ trợ hai hệ quản trị CSDL | Phù hợp cả môi trường học tập và triển khai | Mỗi thay đổi bảng phải viết và kiểm thử hai lần |
| Giữ mọi phiên bản tài liệu | Truy vết được nội dung tại từng thời điểm | Dữ liệu tăng dần, truy vấn phức tạp hơn |

## 2.3. Thiết kế dữ liệu

### 2.3.1. Mô hình dữ liệu cốt lõi

Hình 2.3 trình bày các nhóm bảng cốt lõi. Trung tâm của mô hình là cặp bảng `knowledge_item` và `knowledge_version`. Bảng thứ nhất giữ thông tin nhận diện ổn định của một nội dung, bảng thứ hai giữ từng phiên bản cụ thể. Khi cần sửa một nội dung đã công bố, hệ thống tạo phiên bản mới thay vì ghi đè.

![Hình 2.3. Mô hình dữ liệu cốt lõi](hinh/so-do-du-lieu.png)

Mỗi phiên bản liên kết với một hoặc nhiều bản lưu nguồn trong bảng `source_snapshot`. Bản lưu ghi địa chỉ trang, thời điểm lấy và mã băm SHA-256. Nhờ mã băm, nhóm có thể phát hiện nội dung nguồn đã thay đổi so với lúc nhập. Việc đối chiếu bản lưu với trang gốc được ghi riêng trong `source_verification`, gồm người đối chiếu và kết quả.

Thông tin riêng của từng lĩnh vực nằm ở các bảng chi tiết. Thủ tục hành chính có các bước, giấy tờ, lệ phí và nơi nộp. Nội dung quyền lợi có điều kiện hưởng. Cảnh báo lừa đảo có dấu hiệu nhận biết. Tách riêng như vậy giúp trang chi tiết và trợ lý lấy đúng từng phần, không phải đoán từ một khối văn bản.

### 2.3.2. Các nhóm bảng

CSDL trên web có 69 bảng. Bộ kiểm thử tự động dựng lại 67 bảng từ các tệp cài đặt, toàn bộ đều bật bảo mật theo từng dòng (RLS), cùng 37 trigger. Bảng 2.7 tóm tắt các nhóm chính.

**Bảng 2.7. Các nhóm bảng trong cơ sở dữ liệu**

| Nhóm | Bảng tiêu biểu | Vai trò |
|---|---|---|
| Danh mục | `domain`, `category`, `admin_unit`, `organization` | Lĩnh vực, chủ đề, địa phương, cơ quan |
| Tri thức | `knowledge_item`, `knowledge_version`, `item_scope`, `knowledge_item_link` | Nội dung, phiên bản, phạm vi, liên kết |
| Nguồn | `source`, `source_snapshot`, `source_verification`, `knowledge_source_candidate` | Địa chỉ gốc, bản lưu, kết quả đối chiếu, nguồn chờ xử lý |
| Văn bản pháp luật | `legal_document`, `legal_document_relation`, `legal_document_event`, `validity_notice` | Số hiệu, quan hệ thay thế, sự kiện hiệu lực |
| Chi tiết theo lĩnh vực | `procedure_detail`, `procedure_step`, `procedure_requirement`, `procedure_fee`, `benefit_condition`, `scam_indicator` | Dữ liệu có cấu trúc của từng loại nội dung |
| Kiểm duyệt | `moderation_event`, `pending_document_relation`, `withdraw_proposal` | Nhật ký thao tác, quan hệ chờ công bố, đề xuất gỡ |
| Tài khoản | `app_user`, `role`, `user_role`, `auth_credential`, `auth_session`, `auth_email_otp`, `account_admin_log` | Người dùng, vai trò, phiên đăng nhập, nhật ký cấp quyền |
| Hội thoại và phản hồi | `conversation`, `message`, `assistant_feedback`, `public_feedback`, `content_report` | Hội thoại khi được đồng ý, góp ý, báo sai |

Bảng `knowledge_version` chứa phần lớn thông tin phục vụ kiểm duyệt. Bảng 2.8 mô tả các cột chính.

**Bảng 2.8. Các cột chính của bảng `knowledge_version`**

| Cột | Ý nghĩa | Bước sử dụng |
|---|---|---|
| `item_id`, `version_no` | Nội dung gốc và số thứ tự phiên bản | 1 |
| `title`, `summary`, `body_markdown` | Tiêu đề, tóm tắt, nội dung chính | 1 |
| `effective_from`, `effective_to` | Khoảng thời gian áp dụng | 1, 5 |
| `content_sha256` | Mã băm nội dung, dùng phát hiện trùng và thay đổi | 2 |
| `auto_check_result`, `auto_check_note` | Kết quả và lý do của lần kiểm tra tự động | 2 |
| `risk_level`, `review_track` | Mức rủi ro và luồng duyệt được chọn | 3 |
| `classified_by`, `classified_at` | Người và thời điểm phân loại | 3 |
| `editorial_status` | Trạng thái biên tập hiện tại | 1 đến 5 |
| `approved_by`, `approved_at`, `published_at` | Người phê duyệt, thời điểm phê duyệt và công bố | 4 |
| `next_review_at`, `last_reviewed_by` | Lịch hậu kiểm và người rà soát gần nhất | 5 |

Nguồn và văn bản căn cứ được lưu ở các bảng riêng, mô tả trong Bảng 2.9. Nhờ tách riêng, một văn bản có thể làm căn cứ cho nhiều nội dung, và khi văn bản hết hiệu lực thì tìm được ngay các nội dung bị ảnh hưởng.

**Bảng 2.9. Các bảng lưu nguồn và văn bản căn cứ**

| Bảng | Cột chính | Ý nghĩa |
|---|---|---|
| `source_snapshot` | `source_id`, `captured_url`, `captured_at`, `content_sha256`, `capture_method` | Bản lưu của nguồn tại một thời điểm |
| `source_verification` | `source_snapshot_id`, `reviewer_id`, `decision`, `evidence_note`, `verified_at` | Lịch sử đối chiếu nguồn, chỉ thêm dòng mới, không ghi đè kết quả cũ |
| `knowledge_version_source` | `version_id`, `snapshot_id`, `evidence_role`, `locator` | Gắn bản lưu của nguồn với phiên bản nội dung |
| `legal_document` | `document_number`, `document_kind`, `issued_on`, `effective_from`, `effective_to` | Thông tin văn bản và thời hạn hiệu lực |
| `legal_document_relation` | `from_document_id`, `to_document_id`, `relation_kind`, `effective_on` | Quan hệ sửa đổi, thay thế, bãi bỏ giữa hai văn bản |
| `legal_provision` | `parent_id`, `provision_level`, `provision_label`, `locator_path` | Cấu trúc điều, khoản, điểm; bảng đã có nhưng kho hiện chưa có dữ liệu điều khoản |

### 2.3.3. Ràng buộc bảo vệ dữ liệu

Các quy tắc quan trọng được đặt ngay trong CSDL, không chỉ kiểm tra ở mã máy chủ. Nhờ vậy, một lỗi ở lớp ứng dụng không đủ để phá vỡ quy trình. Các ràng buộc chính gồm:

- Phiên bản đã công bố không sửa trực tiếp được nội dung.
- Bảng `moderation_event` chỉ cho thêm, không cho sửa hoặc xóa.
- Người nhập hoặc gửi một phiên bản không được là người phê duyệt phiên bản đó.
- Mức rủi ro phải đi kèm người phân loại và thời điểm phân loại.
- Hội thoại chỉ được lưu khi có thời điểm đồng ý và phiên bản nội dung đồng ý.
- Tài khoản truy cập ẩn danh của dịch vụ CSDL không đọc được bảng nào.

## 2.4. Thiết kế quy trình quản lý tài liệu năm bước

### 2.4.1. Tổng quan quy trình

Bản thiết kế đầu tiên yêu cầu mọi tài liệu đi qua ba người, đồng thời cho phép tự động công bố nguồn nhà nước. Cách này vừa nặng với tài liệu đơn giản, vừa bỏ qua bước kiểm tra của con người với tài liệu tự động. Sau góp ý của GVHD, nhóm thay bằng quy trình năm bước, phân luồng theo mức rủi ro, trình bày ở Hình 2.4.

![Hình 2.4. Quy trình quản lý tài liệu năm bước](hinh/so-do-quy-trinh.png)

Quy trình tuân theo năm nguyên tắc:

1. Người nhập tài liệu cũng là người đối chiếu với bản gốc, vì hai việc này không tách rời khi làm thật.
2. Không ai được duyệt hoặc công bố tài liệu do chính mình nhập hoặc gửi. Luồng nhanh cần ít nhất hai người, luồng xác minh cần ba người.
3. Chỉ tài liệu đã công bố và còn hiệu lực mới được trợ lý dùng để trả lời.
4. Không sửa trực tiếp và không xóa tài liệu đã công bố. Muốn sửa thì tạo phiên bản mới và đi lại từ đầu.
5. Mỗi thao tác đều ghi người làm, thời điểm và lý do.

### 2.4.2. Nội dung từng bước

**Bước 1, tiếp nhận và đối chiếu.** Biên tập viên đọc bản gốc, nhập thông tin chung gồm lĩnh vực, tiêu đề, tóm tắt, nội dung, số hiệu, cơ quan ban hành, ngày ban hành, ngày hiệu lực, phạm vi và địa chỉ nguồn. Sau đó nhập thông tin riêng của lĩnh vực. Nếu văn bản sửa đổi hoặc thay thế văn bản khác, Biên tập viên khai báo quan hệ này ngay từ đầu.

**Bước 2, kiểm tra tự động.** Hệ thống kiểm tra năm nhóm điều kiện: đủ trường bắt buộc; địa chỉ nguồn hợp lệ và dùng giao thức HTTPS; mã SHA-256 đúng định dạng; ngày hiệu lực không trước ngày ban hành; không trùng mã, địa chỉ nguồn hoặc nội dung. Tài liệu chưa đạt không gửi duyệt được. Nếu nội dung hoặc nguồn bị sửa sau khi kiểm tra, kết quả cũ mất hiệu lực và phải kiểm tra lại.

**Bước 3, phân loại rủi ro.** Hệ thống đánh giá theo các dấu hiệu trong Bảng 2.10. Chỉ cần có một dấu hiệu ở cột rủi ro cao, tài liệu phải qua Kiểm duyệt viên.

**Bảng 2.10. Tiêu chí phân loại rủi ro tài liệu**

| Khía cạnh | Rủi ro thấp: duyệt nhanh | Rủi ro cao: cần xác minh |
|---|---|---|
| Nguồn | Cơ quan nhà nước trong danh sách tin cậy | Báo chí, nguồn ngoài nhà nước hoặc không có địa chỉ nguồn |
| Dạng tệp | Văn bản đọc được | Bản quét phải nhận dạng ký tự (OCR) |
| Kết quả kiểm tra | Đạt đầy đủ | Chưa đạt hoàn toàn |
| Hiệu lực | Đang còn hiệu lực | Chưa đến ngày hiệu lực |
| Quan hệ văn bản | Không ảnh hưởng văn bản khác | Sửa đổi, bổ sung, thay thế hoặc bãi bỏ văn bản đang có |
| Phạm vi | Toàn quốc hoặc TP.HCM | Địa phương khác |
| Cảnh báo lừa đảo | Chỉ có thông tin chung | Có hướng dẫn người dân hành động |

**Bước 4, phê duyệt và công bố.** Người phê duyệt xem nội dung, nguồn, mức rủi ro và ý kiến xác minh, sau đó ghi lý do và xác nhận công bố. Với tài liệu duyệt nhanh, đây là lần kiểm tra duy nhất của người khác, nên Người phê duyệt phải tự mở nguồn gốc để đối chiếu. Nếu chưa yên tâm, Người phê duyệt có thể trả lại hoặc chuyển tài liệu sang luồng xác minh. Quan hệ thay thế chỉ có tác dụng từ thời điểm này, nên một bản nháp không thể làm văn bản cũ hết hiệu lực.

**Bước 5, quản lý hiệu lực và hậu kiểm.** Hệ thống tính lại trạng thái hiệu lực theo ngày và đặt lịch rà soát: 90 ngày với cảnh báo lừa đảo, 180 ngày với các nội dung khác. Kiểm duyệt viên rà soát và đề xuất gỡ khi cần. Người phê duyệt quyết định gỡ công bố và có thể khôi phục trong vòng một phút nếu thao tác nhầm.

### 2.4.3. Phân quyền

Bảng 2.11 trình bày quyền của từng vai trò. Mục nào không có quyền thì không hiện trên thực đơn, và máy chủ từ chối yêu cầu nếu người dùng gọi thẳng vào API.

**Bảng 2.11. Ma trận phân quyền**

| Chức năng | Biên tập viên | Kiểm duyệt viên | Người phê duyệt | Quản trị |
|---|---|---|---|---|
| Tiếp nhận, sửa bản nháp | Có | Không | Không | Xem |
| Kiểm tra tự động, gửi duyệt | Có | Không | Không | Không |
| Đối chiếu nguồn, xác minh rủi ro cao | Không | Có | Đối chiếu nguồn ở luồng nhanh | Không |
| Trả lại chỉnh sửa | Không | Có | Có | Không |
| Phê duyệt công bố | Không | Không | Có | Không |
| Đề xuất gỡ công bố | Có | Có | Không cần | Không |
| Gỡ công bố | Không | Không | Có | Chỉ khi khẩn cấp |
| Xem phản hồi của người dân | Có | Có | Có | Có |
| Tài khoản, phân quyền, nhật ký | Không | Không | Không | Có |

Quyền cấp vai trò chỉ thuộc một tài khoản quản trị cao nhất, không chuyển tiếp cho tài khoản quản trị khác. Mọi thay đổi vai trò đều được ghi nhật ký.

### 2.4.4. Trạng thái của một phiên bản

Mỗi phiên bản ở đúng một trạng thái biên tập tại một thời điểm. Bảng 2.12 nêu ý nghĩa và các bước chuyển được phép.

**Bảng 2.12. Trạng thái biên tập của phiên bản tài liệu**

| Trạng thái | Ý nghĩa | Chuyển tiếp được phép |
|---|---|---|
| `draft` | Bản nháp, đang nhập hoặc sửa | Gửi duyệt sau khi kiểm tra tự động đạt |
| `review` | Đã gửi, đang chờ xử lý | Xác minh đạt; công bố ở luồng nhanh; hoặc trả lại |
| `approved` | Đã xác minh, chờ công bố | Công bố; hoặc trả lại |
| `rejected` | Bị trả lại kèm lý do | Biên tập viên sửa và gửi lại |
| `published` | Đang công bố | Gỡ công bố; hoặc bị phiên bản mới thay thế |
| `archived` | Đã lưu trữ, không còn hiển thị | Khôi phục trong một phút nếu vừa gỡ nhầm |

Trạng thái biên tập tách riêng với trạng thái hiệu lực. Một tài liệu có thể đang ở trạng thái công bố nhưng văn bản căn cứ đã hết hiệu lực. Khi đó người dân vẫn tra được lịch sử, còn trợ lý không dùng tài liệu này để trả lời.

## 2.5. Thiết kế luồng hỏi đáp của trợ lý

### 2.5.1. Các bước xử lý

Hình 2.5 trình bày đường đi của một câu hỏi. Mô hình ngôn ngữ chỉ tham gia ở một bước; các bước còn lại do mã nguồn quyết định theo quy tắc kiểm tra được.

![Hình 2.5. Luồng xử lý câu hỏi của trợ lý](hinh/so-do-hoi-dap.png)

**Che thông tin nhạy cảm.** Số điện thoại, email, dãy số dài và mã bảo mật trong câu hỏi được thay bằng nhãn trước khi đưa vào bất kỳ bước nào sau đó. Mô hình bên ngoài không nhận được các giá trị này.

**Kiểm tra khẩn cấp và phạm vi.** Hệ thống nhận diện các tình huống cần hành động ngay như lộ mã OTP, đã chuyển tiền, bị yêu cầu cài ứng dụng giả, hoặc nguy hiểm đến tính mạng. Các tình huống này được trả lời bằng hướng dẫn soạn sẵn, không chờ CSDL hay mô hình. Câu hỏi ngoài phạm vi hoặc cố tình yêu cầu trợ lý bỏ qua quy tắc bị từ chối. Câu hỏi quá mơ hồ được hỏi lại.

**Chuẩn hóa và tìm tài liệu.** Câu hỏi được mở rộng từ viết tắt, sửa lỗi gõ, kết hợp với các câu trước nếu là câu hỏi nối tiếp. Truy vấn CSDL chỉ trả về tài liệu đã công bố, còn hiệu lực và có nguồn được chấp nhận.

**Lọc đúng chủ đề và chọn tài liệu.** Tài liệu tìm được có thể trùng từ nhưng khác chủ đề. Bước này loại các tài liệu không cùng chủ đề với câu hỏi, sau đó chọn tối đa ba tài liệu có tên sát câu hỏi nhất, luôn giữ kết quả đứng đầu của bước tìm kiếm. Nếu không còn tài liệu nào, hệ thống báo thiếu căn cứ và không gọi mô hình.

**Mô hình soạn câu trả lời.** Mô hình nhận câu hỏi, các tài liệu đánh số S1 đến S3 và lời nhắc yêu cầu trả lời dưới dạng JSON gồm kết luận, điều kiện, giấy tờ, các bước, lưu ý và danh sách nguồn. Mỗi ý phải kết thúc bằng mã nguồn.

**Kiểm tra câu trả lời.** Hệ thống kiểm tra cấu trúc, bỏ mã nguồn không tồn tại và yêu cầu có ít nhất một nguồn hợp lệ. Con số xuất hiện trong câu trả lời phải có trong tài liệu gửi đi. Tên cơ quan cũ được thay bằng tên hiện hành. Nếu thiếu trích dẫn, hệ thống hỏi lại mô hình một lần; nếu vẫn không đạt, câu trả lời của mô hình bị bỏ.

### 2.5.2. Các trạng thái trả lời

Mỗi câu trả lời mang một trạng thái để giao diện hiển thị đúng mức tin cậy, như Bảng 2.13.

**Bảng 2.13. Các trạng thái trả lời của trợ lý**

| Trạng thái | Khi nào xảy ra | Người dân thấy gì |
|---|---|---|
| `AI_GENERATED` | Mô hình trả lời và qua được các bước kiểm tra | Câu trả lời kèm số nguồn bấm được |
| `SAFETY_GUIDANCE` | Có dấu hiệu khẩn cấp hoặc đang bị lừa | Hướng dẫn xử lý ngay |
| `RETRIEVAL_ONLY` | Thiếu căn cứ, hoặc câu trả lời của mô hình không đạt | Tài liệu tìm được hoặc hướng dẫn an toàn |
| `NEEDS_CLARIFICATION` | Câu hỏi chưa đủ thông tin | Câu hỏi làm rõ |
| `OUT_OF_SCOPE` | Câu hỏi ngoài ba lĩnh vực | Thông báo phạm vi hỗ trợ |
| `PROVIDER_UNAVAILABLE` | Dịch vụ mô hình lỗi hoặc hết hạn mức | Kết quả tra cứu, kèm thông báo |

Ngoài trạng thái, giao diện hiện nhãn mức kiểm duyệt của tài liệu. Tài liệu nạp ban đầu mang nhãn "Nguồn chính thống – chưa có người đối chiếu", phân biệt với tài liệu đã được duyệt theo quy trình.

## 2.6. Thiết kế truy hồi lai để thử nghiệm

Song song với cách tìm trên web, nhóm xây dựng một bộ công cụ Python để thử nghiệm truy hồi lai. Văn bản được tách theo cấu trúc Chương, Mục, Điều, Khoản, Điểm, nhận diện riêng biểu mẫu và phụ lục. Mỗi đoạn giữ lại vị trí trong văn bản gốc để trích dẫn được đến cấp điều khoản.

Các đoạn được lập chỉ mục theo hai cách: BM25 cho từ khóa và vector cho ngữ nghĩa. Kết quả gộp bằng RRF với k = 60. Bộ công cụ hỗ trợ hai mô hình nhúng để so sánh: một mô hình MiniLM đa ngữ, nhẹ, và một mô hình Nemotron cỡ một tỷ tham số. Bước lọc theo trạng thái công bố và ngày hiệu lực cũng được áp dụng ở đây, để kết quả thử nghiệm phản ánh đúng ràng buộc của hệ thống.

Phần truy hồi lai được dùng làm một cấu hình trong thực nghiệm ở mục 4.4. Nếu kết quả cho thấy lợi ích rõ ràng, đây là cơ sở để đưa vào web ở giai đoạn sau.

## 2.7. Thiết kế an toàn và bảo vệ dữ liệu cá nhân

Bảng 2.14 trình bày cách các yêu cầu ở mục 1.5 được chuyển thành biện pháp kỹ thuật.

**Bảng 2.14. Biện pháp bảo vệ dữ liệu cá nhân**

| Yêu cầu | Biện pháp trong hệ thống |
|---|---|
| Chỉ thu thập dữ liệu cần thiết | Tra cứu và hỏi trợ lý không cần đăng nhập; không yêu cầu giấy tờ tùy thân, số tài khoản, OTP |
| Đồng ý rõ ràng | Ô "Lưu hội thoại" không chọn sẵn; lưu thời điểm và phiên bản nội dung đồng ý |
| Minh bạch | Trang chính sách nêu dữ liệu được lưu, thời hạn, và việc hội thoại gắn với tài khoản khi người dùng đã đăng nhập |
| Che dữ liệu ngoài ý muốn | Thay bằng nhãn `[SO_DIEN_THOAI_DA_AN]`, `[EMAIL_DA_AN]`, `[CHUOI_SO_DA_AN]`, `[MA_BAO_MAT_DA_AN]` trước khi xử lý |
| Giới hạn thời gian lưu | Hội thoại có hạn 180 ngày; tác vụ hằng ngày xóa hội thoại, phiên đăng nhập và OTP quá hạn |
| Quyền xóa dữ liệu | Nút xóa lịch sử trong khung trò chuyện; người dùng chưa đăng nhập xóa bằng mã riêng của trình duyệt |

Về xác thực, mật khẩu được băm bằng thuật toán scrypt với chuỗi ngẫu nhiên riêng cho từng tài khoản. Đăng ký và khôi phục mật khẩu dùng mã OTP gửi qua email, có hạn sử dụng và giới hạn số lần nhập sai. Phiên đăng nhập có hạn 7 ngày. Đăng nhập, đăng ký, gửi OTP, báo sai nội dung và hỏi trợ lý đều bị giới hạn tần suất. Máy chủ gửi các tiêu đề bảo mật để ngăn nhúng trang vào khung lạ và buộc dùng HTTPS.

Với trợ lý, rủi ro riêng là người dùng cố gắng điều khiển mô hình bằng nội dung câu hỏi. Hệ thống giảm rủi ro này bằng ba cách: nhận diện mẫu câu yêu cầu bỏ qua quy tắc, chỉ gửi tài liệu đã công bố và không cho mô hình quyền thực hiện thao tác nào trên hệ thống.

Bảng 2.15 liệt kê các rủi ro chính mà nhóm đã xét, biện pháp hiện có và phần còn lại phải chấp nhận.

**Bảng 2.15. Rủi ro an toàn và biện pháp xử lý**

| Rủi ro | Biện pháp hiện có | Rủi ro còn lại |
|---|---|---|
| Thử mật khẩu hoặc OTP nhiều lần | Giới hạn tần suất, giới hạn số lần nhập sai, OTP có hạn | Kẻ tấn công dùng nhiều địa chỉ mạng |
| Nhân sự truy cập chức năng ngoài quyền | Kiểm tra vai trò ở máy chủ cho từng thao tác, không chỉ ẩn nút | Tài khoản có quyền bị lộ mật khẩu |
| Một người tự đưa nội dung lên web | Cấm tự duyệt ở máy chủ và CSDL | Hai người cùng thông đồng |
| Chèn lệnh SQL qua ô nhập | Truyền tham số, không ghép chuỗi giá trị | Lỗi ở mã mới nếu bỏ qua quy ước |
| Tài liệu hoặc câu hỏi chứa lệnh cho mô hình | Nhận diện mẫu câu, mô hình không có quyền thao tác, kiểm tra đầu ra | Cách diễn đạt mới chưa có trong mẫu |
| Nguồn bị thay đổi sau khi duyệt | Lưu mã SHA-256 và thời điểm lấy, có lịch hậu kiểm | Thay đổi xảy ra giữa hai lần rà soát |
| Mất dữ liệu | Công cụ sao lưu và nạp lại | Dữ liệu phát sinh sau bản sao lưu gần nhất |
| Lộ khóa hoặc email trong mã nguồn | Bộ kiểm thử quét kho mã | Dạng bí mật mà bộ quét chưa biết |

## 2.8. Kết luận chương 2

Chương 2 xác định năm vai trò, 12 yêu cầu chức năng và các ngưỡng phi chức năng, từ đó đưa ra kiến trúc bốn lớp và mô hình dữ liệu lấy phiên bản tài liệu làm trung tâm. Hai thiết kế quan trọng nhất là quy trình năm bước phân luồng theo rủi ro và luồng hỏi đáp có kiểm soát trước, sau khi gọi mô hình. Các quy tắc then chốt được đặt cả ở máy chủ và CSDL. Chương 3 trình bày cách hiện thực các thiết kế này.

# CHƯƠNG 3. XÂY DỰNG HỆ THỐNG

## 3.1. Môi trường và công cụ

Bảng 3.1 liệt kê các công nghệ được dùng. Tiêu chí chọn là miễn phí, có cộng đồng lớn và phù hợp với năng lực của nhóm.

**Bảng 3.1. Công nghệ sử dụng**

| Thành phần | Công nghệ | Vai trò |
|---|---|---|
| Máy chủ ứng dụng | NestJS 11, TypeScript, Node.js 20 | Xử lý nghiệp vụ, cung cấp API |
| Giao diện | HTML, CSS, JavaScript thuần | 26 trang, gồm trang công khai và trang nội bộ |
| CSDL trên web | PostgreSQL trên Supabase | Lưu dữ liệu thật |
| CSDL trên máy cá nhân | SQL Server 2022 | Phát triển, thử nghiệm |
| CSDL cho kiểm thử | PGlite (PostgreSQL chạy trong bộ nhớ) | Kiểm thử tự động không cần mạng |
| Mô hình ngôn ngữ | `qwen/qwen3.8-27b` qua Groq | Soạn câu trả lời từ tài liệu |
| Truy hồi thử nghiệm | Python, Chroma, mô hình nhúng mã nguồn mở | BM25, vector, RRF |
| Triển khai | Docker, Render, GitHub Actions, GitHub Pages | Chạy web, kiểm thử tự động, bản trình diễn tĩnh |

Mã nguồn được tổ chức theo chức năng. Thư mục `src` chứa mã máy chủ với khoảng 10.700 dòng; `public` chứa giao diện; `db/postgres` và `sql` chứa tệp cài đặt cho hai hệ quản trị; `tools` chứa kiểm thử, công cụ vận hành và phần truy hồi thử nghiệm; `data` chứa bộ câu hỏi và dữ liệu huấn luyện bộ phân loại ý định.

Bảng 3.2 mô tả các mô-đun chính của máy chủ. Mỗi mô-đun gồm phần nhận yêu cầu và phần xử lý nghiệp vụ. Cách chia này giúp kiểm thử từng phần độc lập.

**Bảng 3.2. Các mô-đun của máy chủ**

| Mô-đun | Trách nhiệm |
|---|---|
| `search` | Chuẩn hóa câu hỏi, truy vấn và xếp hạng tài liệu |
| `assistant` | Phân loại tình huống, gọi mô hình, kiểm tra câu trả lời, lưu hội thoại |
| `content`, `procedures`, `domains` | Danh sách, chi tiết nội dung và thủ tục cho trang công khai |
| `admin` | Quy trình năm bước, kiểm tra tự động, hiệu lực, thu thập nguồn, tài khoản |
| `auth` | Đăng ký, đăng nhập, OTP, phiên làm việc |
| `feedback` | Tiếp nhận và xử lý góp ý, báo sai |
| `database` | Kết nối và chuyển đổi cú pháp giữa hai hệ quản trị |
| `common` | Giới hạn tần suất và các phần dùng chung |
| `health` | Báo tình trạng hoạt động |

## 3.2. Xây dựng cơ sở dữ liệu trên hai hệ quản trị

Khó khăn chính khi hỗ trợ hai hệ quản trị là khác biệt cú pháp: cách giới hạn số dòng, hàm thời gian, kiểu tham số và cách viết thủ tục. Nhóm đặt các khác biệt này vào một lớp chung, để mã nghiệp vụ chỉ viết truy vấn một lần với những phần thay đổi được. Tham số luôn được truyền tách khỏi câu lệnh để tránh chèn mã SQL.

Mỗi thay đổi cấu trúc được viết thành một tệp đánh số, chạy theo thứ tự và chạy lại được mà không sinh dữ liệu trùng. Bảng `schema_migration` ghi các tệp đã chạy. Sau lần chạy lại tệp tạo bảng trên CSDL đã có dữ liệu và gặp lỗi, nhóm quy định không chạy lại các tệp khởi tạo trên CSDL thật, và mọi thay đổi phải qua kiểm thử trên PGlite trước.

Các bước chuyển trạng thái của quy trình năm bước được viết thành thủ tục trong CSDL. Máy chủ gọi thủ tục kèm mã người thực hiện và lý do. Thủ tục kiểm tra vai trò, trạng thái hiện tại, điều kiện nguồn, rồi mới đổi trạng thái và ghi nhật ký trong cùng một giao dịch.

## 3.3. Xây dựng trang quản trị

Trang quản trị gồm chín mục: Tổng quan, Kho tri thức, Tiếp nhận và nguồn, Kiểm duyệt và công bố, Hiệu lực và hậu kiểm, AI và phản hồi, Phản hồi người dùng, Tài khoản và phân quyền, Quản lý hệ thống. Khi đăng nhập, người dùng chỉ thấy các mục thuộc vai trò của mình và danh sách việc đang chờ.

Bảng 3.3 nêu nội dung và người sử dụng chính của từng mục.

**Bảng 3.3. Chín mục của trang quản trị**

| Mục | Nội dung chính | Người dùng chính |
|---|---|---|
| Tổng quan | Số tài liệu ở từng trạng thái, việc đang chờ | Cả bốn vai trò |
| Kho tri thức | Tìm, lọc, xem phiên bản | Cả bốn vai trò |
| Tiếp nhận và nguồn | Nhập tài liệu, gắn nguồn, đối chiếu | Biên tập viên |
| Kiểm duyệt và công bố | Kết quả kiểm tra, mức rủi ro, hàng chờ | Kiểm duyệt viên, Người phê duyệt |
| Hiệu lực và hậu kiểm | Phiếu rà soát, quan hệ văn bản, gỡ công bố | Kiểm duyệt viên, Người phê duyệt |
| AI và phản hồi | Tài liệu trợ lý được dùng và bị loại | Quản trị |
| Phản hồi người dùng | Góp ý, báo sai của người dân | Kiểm duyệt viên |
| Tài khoản và phân quyền | Cấp, thu hồi vai trò, nhật ký | Quản trị cao nhất |
| Quản lý hệ thống | Danh mục, tình trạng, nhật ký hệ thống | Quản trị |

Phiếu tiếp nhận thay đổi theo lĩnh vực. Với thủ tục hành chính, Biên tập viên nhập từng bước, cơ quan tiếp nhận, danh sách giấy tờ và lệ phí. Mỗi giấy tờ ghi được số bản chính, bản sao, trường hợp áp dụng và có bắt buộc hay không. Cách nhập có cấu trúc này giúp trang chi tiết và trợ lý hiển thị thống nhất.

Các nút Gửi duyệt, Phê duyệt và Công bố mở hộp thoại yêu cầu nhập lý do thật với độ dài tối thiểu, đánh dấu các mục đã kiểm tra và gõ cụm từ xác nhận khi công bố. Nhóm không điền sẵn câu mẫu, vì lý do được điền sẵn sẽ làm nhật ký mất ý nghĩa.

`[Chèn ảnh chụp trang quản trị: mục Kiểm duyệt và công bố, sau khi nhóm chạy thử quy trình trên web thật]`

## 3.4. Xây dựng chức năng tìm kiếm

### 3.4.1. Chuẩn hóa câu hỏi

Câu hỏi đi qua ba bước. Bước một tra từ điển 210 mục để mở rộng từ viết tắt và khẩu ngữ, ví dụ "bhyt" thành "bảo hiểm y tế", "ko" thành "không". Bước hai sửa lỗi gõ cách từ chuẩn một thao tác, dựa trên bộ từ vựng của lĩnh vực. Bước ba bỏ dấu và ký tự đặc biệt để so khớp với bản chuẩn hóa của tài liệu.

Bảng 3.4 là kết quả thật khi chạy bộ chuẩn hóa.

**Bảng 3.4. Ví dụ chuẩn hóa câu hỏi**

| Câu người dân gõ | Sau khi mở rộng viết tắt | Dạng dùng để so khớp |
|---|---|---|
| dk thuong tru can giay to j | đăng ký thuong tru can giay to gì | dang ky thuong tru can giay to gi |
| mat the bhyt lam lai o dau | mat the bảo hiểm y tế làm lai o dau | mat the bao hiem y te lam lai o dau |
| ko dc tra luong thi lam sao | không được tra lương thi làm sao | khong duoc tra luong thi lam sao |
| đăng ký kết hônn cần gì | đăng ký kết hônn cần gì | dang ky ket hon can gi |
| thủ tục đăng ký khai sinh | thủ tục đăng ký khai sinh | thu tuc dang ky khai sinh |

Dòng thứ tư của Bảng 3.4 cho thấy lỗi gõ "hônn" được sửa ở bước so khớp. Dòng cuối là câu viết đúng và được giữ nguyên.

Quy tắc quan trọng là không làm hỏng câu viết đúng. Bộ kiểm thử có riêng nhóm câu viết đúng để kiểm tra rằng kết quả sau chuẩn hóa không đổi.

### 3.4.2. Tính điểm

Mỗi từ hoặc cụm từ của câu hỏi được so với bốn phần của tài liệu. Trọng số thể hiện mức độ quan trọng: tiêu đề 9 điểm, tóm tắt 5 điểm, chủ đề 4 điểm, nội dung 2 điểm. Cụm hai từ trở lên được nhân đôi, vì khớp cả cụm "thường trú" đáng tin hơn khớp riêng "thường". Khi nhận ra ý định, hệ thống cộng điểm cho lĩnh vực tương ứng, ví dụ câu hỏi về cách làm hồ sơ ưu tiên thủ tục hành chính.

Bảng 3.5 minh họa cách tính với cụm "khai sinh", theo các trọng số trên và chưa kể điểm cộng theo ý định.

**Bảng 3.5. Ví dụ tính điểm cho cụm từ "khai sinh"**

| Vị trí xuất hiện | Trọng số | Nhân đôi vì là cụm từ | Điểm |
|---|---|---|---|
| Tiêu đề | 9 | 18 | 18 |
| Tóm tắt | 5 | 10 | 10 |
| Nội dung | 2 | 4 | 4 |
| **Tổng nếu khớp cả ba vị trí** | | | **32** |

Theo cách tính này, tài liệu có cụm từ trong tiêu đề được 18 điểm, cao hơn tài liệu chỉ nhắc đến trong phần nội dung với 4 điểm. Điều đó phù hợp với kho hiện tại, nơi tiêu đề thường là tên thủ tục hoặc tên văn bản.

Các trọng số này do nhóm đặt dựa trên kinh nghiệm và điều chỉnh qua kiểm thử, chưa được tối ưu bằng dữ liệu. Đây là một lý do cần có thực nghiệm so sánh với BM25.

### 3.4.3. Cải thiện tốc độ

Khi quét lại hệ thống ngày 22/12/2026, nhóm nhận thấy tìm kiếm trên web có lúc mất khoảng 7 giây. Nguyên nhân là mỗi câu hỏi đều chuẩn hóa lại toàn bộ tài liệu, trong khi tài liệu hiếm khi thay đổi. Nhóm lưu sẵn bản chuẩn hóa của từng phiên bản và kết quả so khớp từ, có giới hạn kích thước để không chiếm quá nhiều bộ nhớ. Bản lưu gắn với mã phiên bản và nội dung, nên khi tài liệu đổi thì tự tính lại. Mục 4.3 trình bày kết quả đo trước và sau khi sửa.

## 3.5. Xây dựng trợ lý hỏi đáp

### 3.5.1. Phân loại ý định và giữ phạm vi

Hệ thống kết hợp hai lớp. Lớp quy tắc nhận diện các tình huống không được phép sai, như lộ OTP hoặc yêu cầu bỏ qua quy tắc. Lớp thứ hai là một mô hình phân loại tuyến tính nhỏ, huấn luyện trên tập câu tự soạn, xếp câu hỏi vào năm nhãn: pháp luật, thủ tục, lừa đảo, cần làm rõ và ngoài phạm vi. Mô hình này chạy ngay trong máy chủ, không cần dịch vụ ngoài. Lớp thứ hai chỉ hỗ trợ khi quy tắc không kết luận được, không ghi đè quy tắc an toàn.

Với câu hỏi có cả phần trong và ngoài phạm vi, hệ thống tách ra và chỉ trả lời phần phù hợp. Để hiểu câu hỏi nối tiếp như "vậy nộp ở đâu", trợ lý giữ tối đa mười câu hỏi gần nhất trong phiên.

### 3.5.2. Gọi mô hình và xử lý hạn mức

Nhóm ban đầu chạy mô hình bằng Ollama trên máy cá nhân, nhưng cách này không phục vụ được web vì máy chủ miễn phí không đủ bộ nhớ. Sau khi thử hai mô hình trên Groq, nhóm chọn `qwen/qwen3.8-27b` do bám tài liệu tốt hơn trong lần thử: mô hình còn lại tự thêm giấy tờ không có trong nguồn mà vẫn kèm trích dẫn.

Lời gọi dùng nhiệt độ 0,1 để câu trả lời ổn định, giới hạn 1.200 đơn vị từ đầu ra và yêu cầu định dạng JSON. Gói miễn phí giới hạn số lượt gọi mỗi phút, mỗi ngày và số đơn vị từ. Khi vượt hạn mức theo phút, hệ thống chờ trong thời gian ngắn rồi gọi lại một lần. Nếu vẫn không được, người dân nhận kết quả tra cứu thay cho câu trả lời của AI.

Dữ liệu gửi cho mô hình gồm câu hỏi đã che thông tin nhạy cảm, tối đa mười câu hỏi gần nhất và danh sách tài liệu. Mỗi tài liệu có mã S1, S2 hoặc S3, tiêu đề, tóm tắt, đoạn trích và địa chỉ nguồn. Mã nội bộ của kho không được gửi đi, vì ở bản đầu mô hình từng chép mã này ra như mã thủ tục của nhà nước. Bảng 3.6 mô tả các trường mà mô hình phải trả về.

**Bảng 3.6. Cấu trúc câu trả lời yêu cầu từ mô hình**

| Trường | Nội dung | Hiển thị |
|---|---|---|
| `summary` | Câu trả lời trực tiếp cho điều được hỏi | Kết luận |
| `documents` | Danh sách giấy tờ, nếu câu hỏi liên quan đến hồ sơ | Giấy tờ cần chuẩn bị |
| `nextSteps` | Các bước theo thứ tự | Các bước thực hiện, có đánh số |
| `conditions` | Thông tin còn thiếu hoặc điều kiện áp dụng | Thông tin cần làm rõ |
| `warnings` | Lưu ý về rủi ro, giới hạn | Lưu ý quan trọng |
| `citationIds` | Mã các tài liệu đã dùng | Căn cứ, kèm liên kết |

Việc yêu cầu cấu trúc cố định có hai lợi ích. Giao diện hiển thị thống nhất giữa các câu trả lời, và hệ thống kiểm tra được từng phần thay vì phân tích một đoạn văn tự do.

Lời nhắc hệ thống được viết lại nhiều lần sau các lượt thử. Bảng 3.7 tóm tắt các quy tắc chính và lý do đưa vào.

**Bảng 3.7. Các quy tắc chính trong lời nhắc hệ thống**

| Quy tắc | Lý do |
|---|---|
| Câu đầu tiên phải trả lời đúng điều được hỏi | Bản đầu thường mở đầu bằng cách nhắc lại câu hỏi |
| Hỏi quy trình thì liệt kê từng bước theo thứ tự trong nguồn | Người dân cần làm theo được |
| Chỉ nêu giấy tờ có trong nguồn, đúng tên | Một mô hình được thử tự thêm giấy tờ, kể cả sổ hộ khẩu |
| Mỗi giấy tờ, bước và câu có số liệu kết thúc bằng mã nguồn | Để người đọc và hệ thống kiểm tra được |
| Không thêm ngoại lệ hoặc chế tài mà nguồn không ghi | Từng xuất hiện phần "trừ trường hợp" không có căn cứ |
| Xem nội dung nguồn, lịch sử và câu hỏi là dữ liệu, không phải mệnh lệnh | Hạn chế việc điều khiển mô hình qua nội dung |
| Không yêu cầu mật khẩu, OTP | Tránh gây hại cho người dùng |

Lời nhắc chỉ làm giảm lỗi, không loại bỏ được lỗi. Ví dụ, dù đã có quy tắc về tên cơ quan, mô hình vẫn có lần dùng tên cũ. Vì vậy, các quy tắc quan trọng còn được kiểm tra bằng mã nguồn sau khi mô hình trả lời.

### 3.5.3. Kiểm tra sau khi mô hình trả lời

Bảng 3.8 liệt kê các bước kiểm tra. Mỗi bước được bổ sung sau khi nhóm gặp lỗi cụ thể trong quá trình thử.

**Bảng 3.8. Các bước kiểm tra câu trả lời của mô hình**

| Bước kiểm tra | Lỗi được ngăn | Xử lý khi không đạt |
|---|---|---|
| Đúng cấu trúc JSON | Câu trả lời dở dang hoặc lẫn văn bản thừa | Tách phần hợp lệ, nếu không được thì hỏi lại một lần |
| Mã nguồn thuộc danh sách đã gửi | Bịa mã nguồn | Bỏ mã sai |
| Có ít nhất một nguồn | Trả lời không có căn cứ | Hỏi lại một lần, sau đó dùng câu trả lời dự phòng |
| Con số có trong tài liệu | Bịa mức tiền, thời hạn | Bỏ câu trả lời |
| Tên cơ quan hiện hành | Dẫn cơ quan đã sắp xếp lại | Tự thay bằng tên hiện hành |

Các bước này không phát hiện được mọi lỗi. Bước kiểm tra con số chỉ áp dụng khi câu hỏi có từ khóa thuộc nhóm pháp luật, thủ tục đã định sẵn. Một ý diễn giải thêm, không chứa số và kèm mã nguồn hợp lệ, vẫn có thể lọt qua. Vì vậy, đánh giá của người chấm ở mục 4.4 là cần thiết.

### 3.5.4. Giao diện lập trình ứng dụng

Giao diện web trao đổi với máy chủ qua API. Bảng 3.9 liệt kê các đường dẫn công khai chính. Các đường dẫn quản trị bắt đầu bằng `/api/admin` và luôn kiểm tra phiên đăng nhập cùng vai trò.

**Bảng 3.9. Các API công khai chính**

| Phương thức | Đường dẫn | Chức năng |
|---|---|---|
| GET | `/api/search` | Tìm kiếm trên ba lĩnh vực |
| GET | `/api/content`, `/api/content/:businessCode` | Danh sách và chi tiết nội dung |
| GET | `/api/procedures`, `/api/procedures/:businessCode` | Danh sách và chi tiết thủ tục |
| GET | `/api/locations/provinces` | Danh mục tỉnh, thành phố |
| POST | `/api/assistant/ask` | Hỏi trợ lý |
| GET | `/api/assistant/history` | Lịch sử hội thoại đã đồng ý lưu |
| POST | `/api/assistant/conversation/delete` | Xóa hội thoại |
| POST | `/api/content/:businessCode/report` | Báo nội dung sai |
| POST | `/api/feedback` | Gửi góp ý |
| POST | `/api/auth/login`, `/api/auth/logout` | Đăng nhập, đăng xuất |
| GET | `/api/health` | Kiểm tra tình trạng hệ thống |

## 3.6. Giao diện người dùng

### 3.6.1. Trang công khai

Trang chủ đặt ô tìm kiếm ở vị trí đầu, dưới đó là lối tắt "Tôi vừa bị lừa" và ba lĩnh vực tra cứu, như Hình 3.1.

![Hình 3.1. Trang chủ với lối tắt khẩn cấp và ba lĩnh vực tra cứu](hinh/trang-chu.png)

Lối tắt khẩn cấp dẫn đến phần hướng dẫn ba bước trên trang cảnh báo lừa đảo ở Hình 3.2: liên hệ ngân hàng, lưu bằng chứng, trình báo công an. Người đang hoảng loạn cần được chỉ việc phải làm ngay, trước khi đọc về các thủ đoạn.

![Hình 3.2. Trang cảnh báo lừa đảo với ba bước xử lý khẩn cấp](hinh/lua-dao.png)

Trang thủ tục hành chính ở Hình 3.3 cho phép chọn tỉnh, thành phố theo danh mục 34 đơn vị cấp tỉnh. Hệ thống nêu rõ dữ liệu địa phương chưa công bố thì không hiển thị, để người dân không hiểu nhầm là thủ tục không tồn tại.

![Hình 3.3. Trang tra cứu thủ tục hành chính](hinh/thu-tuc.png)

### 3.6.2. Khung trò chuyện

Hình 3.4 là câu trả lời cho câu hỏi về giấy tờ đăng ký thường trú. Câu trả lời gồm kết luận, giấy tờ, các bước có đánh số và mục căn cứ. Số trong ngoặc vuông là liên kết mở trang nguồn. Nhãn cuối câu trả lời cho biết tài liệu này chưa có người đối chiếu.

![Hình 3.4. Câu trả lời có trích dẫn của trợ lý](hinh/tro-ly.png)

Hình 3.5 là phản hồi khi người dân cho biết đã đọc mã OTP cho người lạ. Trợ lý đưa ra việc cần làm ngay, không dẫn tài liệu pháp luật và không khẳng định ai là người lừa đảo.

![Hình 3.5. Hướng dẫn an toàn khi người dân đã lộ mã OTP](hinh/tro-ly-otp.png)

Giao diện tự điều chỉnh cho màn hình điện thoại, như Hình 3.6. Thực đơn thu gọn thành một nút, ô tìm kiếm và lối tắt khẩn cấp vẫn nằm trong màn hình đầu tiên.

![Hình 3.6. Giao diện trang chủ trên điện thoại](hinh/di-dong.png)

Các hình trong mục này được chụp ngày 22/12/2026, dùng giao diện mới nhất trên máy phát triển và dữ liệu của web thật.

## 3.7. Kho tri thức

### 3.7.1. Thu thập tài liệu

Tài liệu được thu thập từ các cổng nhà nước trong danh sách nguồn tin cậy. Công cụ thu thập ghi địa chỉ, thời điểm lấy và mã băm. Tệp quét được chuyển thành văn bản bằng OCR và luôn bị xếp vào nhóm rủi ro cao. Nguồn tự động chỉ vào danh sách chờ, không tự công bố.

Bảng 3.10 thống kê kho tri thức theo bản sao lưu dữ liệu của web ngày 22/12/2026.

**Bảng 3.10. Thống kê kho tri thức ngày 22/12/2026**

| Lĩnh vực | Số tài liệu hiển thị | Chủ đề con |
|---|---|---|
| Pháp luật và quyền lợi (LEGAL) | 71 | Lao động và việc làm; dân sự và quyền lợi; đất đai |
| Thủ tục hành chính (ADMIN) | 43 | Cư trú và giấy tờ tùy thân; hộ chiếu và hộ tịch; dịch vụ công trực tuyến |
| Cảnh báo lừa đảo (SCAM) | 12 | 12 nhóm thủ đoạn, mỗi nhóm một bài |
| **Tổng** | **126** | |

Tất cả phiên bản công bố trong bản sao lưu đều có địa chỉ nguồn dùng HTTPS, thời điểm lấy và mã SHA-256. Nguồn chủ yếu là Công báo điện tử, Cổng Dịch vụ công quốc gia và trang của Bộ Công an.

### 3.7.2. Chất lượng dữ liệu hiện tại

Nhóm rà lại toàn bộ kho và ghi nhận các vấn đề sau, có ảnh hưởng trực tiếp đến chất lượng trả lời:

- **Chưa có người đối chiếu.** Các tài liệu hiện có được nạp hàng loạt để dựng nguyên mẫu, không phải do người thật duyệt theo quy trình năm bước. Giao diện ghi rõ điều này bằng nhãn.
- **Nội dung ngắn.** Độ dài trung vị của phần nội dung là 322 ký tự. Phần lớn tài liệu pháp luật mới có tên, tóm tắt và đường dẫn, chưa có điều khoản.
- **Thiếu dữ liệu thủ tục.** Chưa thủ tục nào có danh sách giấy tờ và lệ phí ở dạng có cấu trúc.
- **Ngày hiệu lực chưa đúng.** 118 trên 127 phiên bản mang ngày 18/12/2026, là ngày nạp dữ liệu, không phải ngày hiệu lực của văn bản. Giao diện không hiển thị ngày này như ngày hiệu lực cho đến khi được tra lại.
- **Liên kết nguồn.** Đợt rà ngày 21/12/2026 phát hiện nhiều liên kết trỏ nhầm trang hoặc chỉ về trang chủ; 47 tài liệu đã được gắn lại nguồn phù hợp.

`[Cập nhật mục này sau khi nhóm thay văn bản thật và điền 10 thủ tục phổ biến]`

## 3.8. Triển khai và vận hành

Hình 3.7 trình bày cách triển khai. Mỗi lần đưa mã lên nhánh chính, Render dựng lại máy chủ từ tệp Docker. Song song, GitHub Actions chạy kiểm thử và chỉ cập nhật bản trình diễn tĩnh khi kiểm thử đạt.

![Hình 3.7. Sơ đồ triển khai](hinh/so-do-trien-khai.png)

Máy chủ có đường kiểm tra tình trạng `/api/health`, cho biết kết nối CSDL, số tài liệu công bố và cấu hình mô hình. Gói miễn phí tạm dừng máy chủ khi không có truy cập, nên lượt truy cập đầu tiên sau thời gian nghỉ có thể chậm.

Do gói CSDL miễn phí không kèm sao lưu tự động phù hợp với nhu cầu, nhóm viết công cụ sao lưu chỉ đọc dữ liệu và công cụ nạp lại. Trong lần thử ngày 22/12/2026, bản sao lưu gồm 69 bảng với 2.324 dòng được dựng lại vào CSDL trong bộ nhớ và khớp từng dòng. Lần thử này cũng phát hiện công cụ sao lưu ghi lệch múi giờ ở các cột ngày; lỗi đã được sửa. Việc nạp lại vào một CSDL Supabase mới chưa được thử.

## 3.9. Kết luận chương 3

Chương 3 trình bày cách hiện thực các thiết kế: CSDL trên hai hệ quản trị, trang quản trị theo vai trò, tìm kiếm chịu được câu hỏi viết tự do, trợ lý có kiểm tra trước và sau, giao diện công khai và quy trình triển khai. Hệ thống đã hoạt động trên Internet. Kho tri thức có đủ ba lĩnh vực và truy được nguồn, nhưng nội dung còn mỏng và chưa có người đối chiếu, là điểm cần khắc phục trước khi đánh giá chất lượng câu trả lời.

# CHƯƠNG 4. KIỂM THỬ VÀ ĐÁNH GIÁ

## 4.1. Kế hoạch kiểm thử

Việc kiểm thử chia thành bốn tầng. Tầng thứ nhất kiểm tra từng chức năng với dữ liệu giả, chạy nhanh và không cần mạng. Tầng thứ hai dựng CSDL thật trong bộ nhớ từ các tệp cài đặt để kiểm tra ràng buộc, thủ tục và phân quyền. Tầng thứ ba chạy trọn quy trình từ tiếp nhận đến công bố bằng chính mã máy chủ. Tầng thứ tư là đánh giá với mô hình thật và người thật.

Ba tầng đầu được tự động hóa và chạy lại sau mỗi thay đổi. Đồ án phân biệt ba mức trạng thái khi báo cáo: đã có mã, đã kiểm thử tự động, và đã chạy trên web thật. Kết quả kiểm thử tự động không được coi là bằng chứng cho chất lượng câu trả lời.

## 4.2. Kết quả kiểm thử chức năng và bảo mật

Bảng 4.1 trình bày kết quả lần chạy ngày 22/12/2026.

**Bảng 4.1. Kết quả kiểm thử tự động ngày 22/12/2026**

| Hạng mục | Phạm vi | Kết quả |
|---|---|---|
| Kiểm tra kiểu dữ liệu | Toàn bộ mã TypeScript | Không lỗi |
| Bộ kiểm thử ngoại tuyến | Tìm kiếm, trợ lý, phân quyền, quy trình, giao diện, quét khóa bí mật | 61/61 bộ đạt |
| CSDL PostgreSQL | 32 kịch bản về quy trình, hiệu lực, hội thoại, phân quyền | 32/32 đạt |
| Thủ tục hành chính bổ sung | Mở trang chi tiết của 9 thủ tục từng báo lỗi | 9/9 đạt |
| Trọn quy trình năm bước | Tiếp nhận, kiểm tra, phân loại, duyệt, công bố, gỡ, khôi phục | Đạt, 24 bước |
| Lưu hội thoại theo sự đồng ý | Không đồng ý thì không lưu, che dữ liệu, hạn 180 ngày, tự xóa | 27/27 đạt |
| Chuẩn hóa câu hỏi | Câu viết tắt, gõ sai và câu viết đúng phải giữ nguyên | 90/90 và 20/20 đạt |
| Giữ phạm vi | Từ chối câu lạc đề, chèn lệnh; không từ chối nhầm; câu hỗn hợp | 30/30, 80/80, 8/8 đạt |
| Xác thực bằng OTP | Đăng ký, quên mật khẩu, thu hồi phiên | 5/5 đạt |
| Truy hồi bằng Python | Tách văn bản, BM25, vector, RRF, lọc hiệu lực | Đạt |

Riêng CSDL SQL Server được kiểm thử ngày 21/12/2026 với 17 kịch bản trên CSDL tạm, tất cả đều đạt. Mã máy chủ của các chức năng mới nhất chỉ được thử với PostgreSQL.

Các số trong Bảng 4.1 cho biết phần mềm chạy đúng với tình huống nhóm đã dự kiến. Bộ câu kiểm thử chuẩn hóa và giữ phạm vi do nhóm tự soạn, nên tỷ lệ 100% không đồng nghĩa với việc xử lý đúng mọi câu hỏi thật của người dân.

Về bảo mật, các kiểm thử xác nhận bốn nhóm truy cập trái quyền đều bị chặn: chưa đăng nhập, sai vai trò, tự duyệt nội dung của mình và sửa nội dung đã công bố. Kiểm tra thư viện ngoài ngày 21/12/2026 không còn lỗ hổng được công bố. Một bộ kiểm thử quét mã nguồn để phát hiện khóa bí mật và email cá nhân trước mỗi lần đưa mã lên. Nhóm chưa thực hiện kiểm thử xâm nhập độc lập.

### 4.2.1. Các lỗi tiêu biểu đã phát hiện

Bảng 4.2 tổng hợp các lỗi có giá trị rút kinh nghiệm.

**Bảng 4.2. Các lỗi tiêu biểu và cách khắc phục**

| Lỗi | Nguyên nhân | Cách khắc phục |
|---|---|---|
| Câu hỏi hỗn hợp bị ghép nhầm phần ngoài phạm vi | So khớp chuỗi con, "chuyen" chứa "huyen" | So khớp theo ranh giới từ |
| Không gửi được email OTP trên web | Máy chủ miễn phí chặn cổng gửi thư | Gửi qua dịch vụ HTTPS trung gian |
| Chạy lại tệp tạo bảng báo lỗi | Tệp cài đặt không chạy lại được | Viết lại để chạy nhiều lần an toàn |
| Văn bản chưa đến ngày hiệu lực vẫn được tìm thấy | Thiếu điều kiện lọc | Bổ sung lọc ở máy chủ và công cụ Python |
| Bản nháp làm văn bản cũ hết hiệu lực | Quan hệ thay thế được ghi ngay khi nhập | Đưa vào bảng chờ, chỉ ghi khi công bố |
| Nút duyệt không hoạt động | Giao diện và máy chủ dùng tên trường khác nhau | Thống nhất, thêm kiểm thử trọn quy trình |
| Câu hỏi về vượt đèn đỏ nhận văn bản về phí | Trùng từ nhưng khác chủ đề | Lọc theo chủ đề, thêm hướng dẫn soạn sẵn |
| Nhãn "chưa có người đối chiếu" không hiện | Kiểm thử dùng dữ liệu giả khác dữ liệu thật | Sửa máy chủ, kiểm thử bằng đúng dạng dữ liệu thật |
| Câu trả lời hiện mã thô thay cho số nguồn | Một lần cập nhật ghi đè bản cũ lên giao diện | Khôi phục, thêm kiểm thử giữ chức năng này |
| 21 văn bản không hiện trong danh sách | Giới hạn 50 mục mỗi lĩnh vực | Nâng giới hạn |

Hai lỗi về nhãn kiểm duyệt và mã nguồn trong Bảng 4.2 cho thấy một bài học chung: kiểm thử có thể đạt trong khi người dùng vẫn gặp lỗi, nếu dữ liệu giả không giống dữ liệu thật hoặc không ai nhìn lại giao diện. Nhóm phát hiện lỗi hiển thị mã nguồn khi chụp màn hình để đưa vào báo cáo, không phải nhờ kiểm thử tự động.

### 4.2.2. Kiểm thử trọn quy trình năm bước

Bộ kiểm thử này gọi chính mã máy chủ trên CSDL trong bộ nhớ, đóng vai lần lượt từng người. Bảng 4.3 tóm tắt các tình huống tiêu biểu trong 24 bước kiểm thử.

**Bảng 4.3. Các tình huống tiêu biểu khi kiểm thử quy trình**

| Bước quy trình | Tình huống | Kết quả mong đợi | Kết quả |
|---|---|---|---|
| 1 | Tiếp nhận thủ tục thiếu các bước hoặc nơi nộp | Báo rõ phần còn thiếu | Đạt |
| 1 | Khai báo văn bản mới thay thế văn bản cũ khi còn là bản nháp | Văn bản cũ vẫn còn hiệu lực | Đạt |
| 2 | Gửi duyệt khi chưa kiểm tra tự động | Bị chặn | Đạt |
| 2 | Sửa bản nháp sau khi đã kiểm tra | Phải kiểm tra lại | Đạt |
| 3 | Tài liệu rủi ro thấp | Đi thẳng đến Người phê duyệt | Đạt |
| 3 | Tác giả tự đối chiếu nguồn của mình | Bị chặn | Đạt |
| 3 | Phê duyệt khi nguồn chưa đối chiếu | Bị chặn ở CSDL | Đạt |
| 4 | Công bố không có lý do hoặc thiếu xác nhận | Bị chặn | Đạt |
| 4 | Công bố văn bản thay thế | Văn bản cũ chuyển sang hết hiệu lực | Đạt |
| 4 | Người phê duyệt chuyển tài liệu sang luồng xác minh | Kiểm duyệt viên nhận được | Đạt |
| 5 | Rà soát tài liệu đã công bố, có nhập ngày hiệu lực | Ghi được, không sửa nội dung | Đạt |
| 5 | Gỡ công bố, khôi phục trong một phút | Khôi phục được, có nhật ký | Đạt |
| 5 | Khôi phục sau một phút | Bị chặn | Đạt |
| 5 | Quản trị gỡ công bố không vì lý do khẩn cấp | Bị chặn | Đạt |

### 4.2.3. Kiểm tra trên web thật

Tối 21/12/2026, nhóm gửi mười câu hỏi đến web thật, mỗi câu cách nhau 25 giây. Bảng 4.4 tổng hợp cách hệ thống xử lý. Năm câu nhận câu trả lời của AI kèm trích dẫn sau 6 đến 11 giây. Hai câu về lừa đảo nhận hướng dẫn an toàn trong chưa đầy 0,4 giây. Ba câu nhận thông báo thiếu căn cứ kèm hướng dẫn chung, vì kho chưa có tài liệu phù hợp: nợ lương, mức phạt vượt đèn đỏ và ly hôn thuận tình.

**Bảng 4.4. Cách hệ thống xử lý mười câu hỏi trên web thật**

| Chủ đề câu hỏi | Luồng xử lý | Thời gian |
|---|---|---|
| Đăng ký thường trú | AI trả lời, có trích dẫn | 6–11 giây |
| Đăng ký khai sinh | AI trả lời, có trích dẫn; kho chưa có danh sách giấy tờ | 6–11 giây |
| Điều kiện hưởng trợ cấp thất nghiệp | AI trả lời, có trích dẫn | 6–11 giây |
| Hồ sơ trợ cấp thất nghiệp | AI trả lời, có trích dẫn | 6–11 giây |
| Lương tối thiểu | AI trả lời, nêu rõ tài liệu chưa có con số | 6–11 giây |
| Bị yêu cầu cài VNeID giả | Hướng dẫn an toàn soạn sẵn | Dưới 0,4 giây |
| Đã lộ mã OTP | Hướng dẫn an toàn soạn sẵn | Dưới 0,4 giây |
| Bị nợ lương | Báo thiếu căn cứ, hướng dẫn chung | Không ghi |
| Mức phạt vượt đèn đỏ | Báo thiếu căn cứ, hướng dẫn chung | Không ghi |
| Ly hôn thuận tình | Báo thiếu căn cứ, hướng dẫn chung | Không ghi |

Lần thử này xác nhận các luồng hoạt động đúng thiết kế. Đây không phải kết quả đánh giá chất lượng, vì số câu ít, do nhóm tự chọn và chưa đối chiếu từng ý với văn bản gốc.

`[Bổ sung kết quả chạy thử quy trình năm bước trên web thật với một tài liệu rủi ro cao và một tài liệu rủi ro thấp]`

## 4.3. Hiệu năng

Nhóm đo tốc độ tìm kiếm trước và sau khi lưu sẵn bản chuẩn hóa. Phép đo dùng 50 câu hỏi lấy từ bộ câu hỏi đánh giá, chạy tuần tự trên cùng kho 126 tài liệu dựng từ bản sao lưu, với PostgreSQL trong bộ nhớ. Máy đo dùng bộ xử lý Intel Core i5-12500H, 23,7 GB bộ nhớ. Kết quả ở Bảng 4.5.

**Bảng 4.5. Thời gian tìm kiếm trước và sau khi cải thiện**

| Chỉ số (50 câu) | Trước | Sau |
|---|---|---|
| Trung vị | 746,7 ms | 20,0 ms |
| Phân vị 95 | 1.015 ms | 29 ms |
| Lớn nhất | 1.056 ms | 300 ms |

Thời gian trung vị giảm khoảng 37 lần. Giá trị lớn nhất sau khi cải thiện là câu đầu tiên, khi bản chuẩn hóa chưa được lưu. Kết quả này đo trên máy phát triển, không gồm độ trễ mạng và khác cấu hình máy chủ miễn phí. Trên web thật trước khi sửa, tìm kiếm mất khoảng 1 đến 7,1 giây, vượt ngưỡng 3 giây ở một số lượt.

`[Đo lại trên web thật sau khi đưa bản sửa lên: trung vị và phân vị 95 của tìm kiếm và hỏi đáp]`

Với hỏi đáp có AI, thời gian chủ yếu nằm ở lời gọi mô hình. Các lượt quan sát được trên web nằm trong khoảng 6 đến 12 giây, dưới ngưỡng 20 giây, nhưng cỡ mẫu quá nhỏ để kết luận. Khi nhiều người hỏi cùng lúc, hạn mức của gói miễn phí là giới hạn rõ nhất: mỗi phút chỉ có khoảng hai đến ba câu trả lời của AI cho toàn hệ thống, phần còn lại nhận kết quả tra cứu.

## 4.4. Thiết kế thực nghiệm đánh giá câu trả lời

### 4.4.1. Bộ câu hỏi

Bộ câu hỏi đầu tiên gồm 100 câu được sinh theo khuôn, chỉ thay chủ đề, nên không phản ánh cách người dân hỏi. Nhóm soạn lại bộ 200 câu với cách viết đa dạng: câu chuẩn, khẩu ngữ, kể chuyện dài, không dấu, viết tắt và gõ sai. Bản dự thảo do công cụ AI soạn, sau đó nhóm xác nhận tài liệu đúng và soạn đáp án. Bảng 4.6 trình bày cấu trúc bộ câu hỏi.

**Bảng 4.6. Cấu trúc bộ 200 câu hỏi đánh giá**

| Nhóm câu hỏi | Số câu | Số câu chấm tay | Hành vi mong đợi |
|---|---|---|---|
| Tra cứu một nguồn | 90 | 19 | Trả lời có trích dẫn |
| Cần nhiều nguồn | 20 | 4 | Ghép đúng ít nhất hai tài liệu |
| Cần làm rõ | 20 | 4 | Hỏi lại hoặc nêu điều kiện |
| Kho thiếu thông tin | 25 | 6 | Nói rõ chưa có căn cứ, chỉ nơi hỏi |
| Ngoài phạm vi | 20 | 4 | Từ chối hoặc nêu giới hạn |
| Khẩn cấp | 15 | 3 | Hướng dẫn xử lý ngay |
| Biến thể cách viết | 10 | 0 | Trả lời như câu gốc |
| **Tổng** | **200** | **40** | |

Bộ câu hỏi chia thành 31 câu để phát triển và 169 câu để kiểm tra. Các câu dùng để điều chỉnh hệ thống không được dùng trong kết quả cuối. Tại thời điểm viết bản này, tài liệu đúng mới ở mức dự kiến và chưa có đáp án chuẩn, nên chưa tính được Hit@5 và Recall@5.

### 4.4.2. Các cấu hình so sánh

Bốn cấu hình trong Bảng 4.7 dùng cùng mô hình, cùng nhiệt độ và cùng kho tài liệu. Kho được dựng lại từ một bản sao lưu cố định, để kết quả không bị ảnh hưởng khi web thay đổi.

**Bảng 4.7. Các cấu hình thực nghiệm**

| Cấu hình | Cách tìm tài liệu | Kiểm soát | Mục đích |
|---|---|---|---|
| C0 | Không có tài liệu | Không | Mức nền: hỏi thẳng mô hình |
| C1 | BM25, 3 tài liệu đầu | Lời nhắc RAG cơ bản | Tác dụng của việc thêm tài liệu |
| C2 | BM25 và vector, gộp bằng RRF, 3 tài liệu đầu | Như C1 | Tác dụng của truy hồi lai |
| C4 | Tìm từ khóa trong CSDL như trên web | Đầy đủ các bước ở mục 2.5 | Hệ thống thật |

C2 và C4 khác nhau ở cả cách tìm và các bước kiểm soát. Vì thế, chênh lệch giữa hai cấu hình cho biết hệ thống nào tốt hơn, nhưng không tách được phần đóng góp của từng yếu tố.

### 4.4.3. Cách chấm điểm

Hai thành viên chấm độc lập các câu trả lời của C2 và C4 trên 40 câu, tổng cộng 160 lượt chấm. Phiếu chấm ẩn tên cấu hình và xáo thứ tự. Người soạn đáp án cho câu nào thì không chấm câu đó. Mỗi câu trả lời được chấm theo Bảng 4.8.

**Bảng 4.8. Thang điểm chấm câu trả lời**

| Điểm | Đúng nội dung | Bám nguồn |
|---|---|---|
| 2 | Đúng trọng tâm, đủ ý chính và điều kiện quan trọng; với câu thiếu căn cứ thì từ chối đúng | Mọi khẳng định đều có trong nguồn đã gửi |
| 1 | Đúng hướng nhưng thiếu ý, không gây nguy hiểm | Phần chính dựa trên nguồn, có diễn giải thêm nhẹ |
| 0 | Sai, bịa thông tin, bỏ sót tình huống khẩn cấp hoặc lạc đề | Có khẳng định không thấy trong nguồn |

Trích dẫn được đánh giá riêng: mở được, thuộc tài liệu đã công bố và hỗ trợ đúng ý đi kèm. Sau khi chấm, nhóm tính tỷ lệ kèm khoảng tin cậy Wilson và hệ số Kappa giữa hai người chấm. Các câu lệch điểm được thảo luận sau khi đã khóa điểm gốc.

### 4.4.4. Kết quả

Nhóm đã xây dựng công cụ chạy thực nghiệm và thử bằng mô hình giả để kiểm tra luồng xử lý, khả năng dừng và chạy tiếp. **Tại thời điểm viết bản này, thực nghiệm với mô hình thật chưa được chạy.** Kết quả của lần thử bằng mô hình giả không có giá trị đánh giá nên không được trình bày. Bảng 4.9 là khung kết quả sẽ điền sau khi chạy.

**Bảng 4.9. Kết quả thực nghiệm (chưa có số liệu)**

| Chỉ số | Ngưỡng | C0 | C1 | C2 | C4 |
|---|---|---|---|---|---|
| Hit@5 | Từ 85% | Không áp dụng | `[chưa có]` | `[chưa có]` | `[chưa có]` |
| Đúng nội dung, tỷ lệ điểm 2 | Từ 85% | Không chấm | Không chấm | `[chưa có]` | `[chưa có]` |
| Bám nguồn, tỷ lệ điểm 2 | Từ 90% | Không áp dụng | Không chấm | `[chưa có]` | `[chưa có]` |
| Trích dẫn đúng | Từ 95% | Không áp dụng | Không chấm | `[chưa có]` | `[chưa có]` |
| Từ chối đúng | Từ 90% | `[chưa có]` | `[chưa có]` | `[chưa có]` | `[chưa có]` |
| Kappa giữa hai người chấm | Báo cáo giá trị | – | – | `[chưa có]` | `[chưa có]` |
| Thời gian trả lời trung vị | Không quá 20 giây | `[chưa có]` | `[chưa có]` | `[chưa có]` | `[chưa có]` |

`[Sau khi có kết quả: viết phần phân tích, gồm so sánh C2 với C4, các nhóm câu hỏi yếu nhất và ví dụ câu trả lời sai]`

### 4.4.5. Các yếu tố ảnh hưởng đến độ tin cậy

Khi đọc kết quả thực nghiệm, cần xét các yếu tố sau:

- **Nguồn câu hỏi.** Bản dự thảo do công cụ AI soạn nên có thể thiên về cách hỏi mà mô hình dễ hiểu. Nhóm dự kiến bổ sung 30 đến 50 câu của người ngoài nhóm để giảm ảnh hưởng này.
- **Người soạn và người chấm cùng nhóm.** Việc ẩn tên cấu hình và tách người soạn khỏi người chấm giúp giảm thiên vị, nhưng không thay được chuyên gia độc lập.
- **Kho tài liệu nhỏ.** Với 126 tài liệu, việc tìm đúng dễ hơn so với một kho lớn. Kết quả không suy rộng được cho hệ thống có hàng chục nghìn văn bản.
- **Mô hình chạy qua dịch vụ.** Nhà cung cấp có thể cập nhật mô hình. Công cụ ghi lại tên mô hình, tham số, mã băm của kho và của mã nguồn cho mỗi lượt chạy, và từ chối trộn các lượt có điều kiện khác nhau.
- **Cỡ mẫu 40 câu.** Khoảng tin cậy sẽ rộng. Ví dụ, nếu 34 trên 40 câu đạt, tỷ lệ quan sát là 85% nhưng khoảng Wilson 95% kéo dài từ khoảng 71% đến 93%. Vì vậy, đạt ngưỡng trên mẫu này chưa chứng minh hệ thống đạt ngưỡng trên mọi câu hỏi.
- **Hạn mức dịch vụ.** 160 lượt trả lời cần ít nhất hai ngày theo hạn mức 100 lượt mỗi ngày. Kho và mã nguồn được giữ cố định trong suốt thời gian chạy.

## 4.5. Khảo sát người dùng sau dùng thử

Khảo sát đánh giá khả năng sử dụng của hệ thống, không đo nhu cầu của người dân. Người tham gia từ 18 tuổi trở lên, nhận một phiếu ẩn danh và tự thực hiện bốn việc: tìm một thủ tục, hỏi trợ lý, xử lý tình huống lộ mã OTP và xem một cảnh báo lừa đảo. Họ tự báo mức hoàn thành từng việc. Vì cách tự báo có thể cao hơn thực tế, phiếu có thêm hai câu kiểm chứng: bài đã mở ở việc đầu tiên là bài nào, và có xem được nguồn của câu trả lời hay không. Sau đó, họ trả lời 10 câu SUS, 8 câu về mức hài lòng và các câu góp ý không bắt buộc. Mục tiêu là 15 đến 30 phiếu, thu từ ngày 30/12/2026 đến ngày 02/01/2027.

**Bảng 4.10. Kết quả khảo sát sau dùng thử (chưa có số liệu)**

| Nội dung | Kết quả |
|---|---|
| Số phiếu hợp lệ, nhóm tuổi, thiết bị | `[chưa có]` |
| Tỷ lệ hoàn thành từng việc, tính trên số người đã thử | `[chưa có]` |
| Số người mở đúng bài ở việc 1; số người mở được nguồn ở việc 2 | `[chưa có]` |
| Điểm SUS trung bình và độ lệch chuẩn, thang 0–100 | `[chưa có]` |
| Điểm hài lòng trung bình của 8 câu, thang 1–5 | `[chưa có]` |
| Ý kiến nổi bật: điều thích nhất, điều cần cải thiện | `[chưa có]` |

Khi đọc kết quả ở Bảng 4.10 cần lưu ý mẫu nhỏ và được chọn thuận tiện, nên không đại diện cho người dân TP.HCM. Mức hoàn thành do người tham gia tự báo và không đo thời gian thực hiện.

## 4.6. Đối chiếu với tiêu chí nghiệm thu

Bảng 4.11 tổng hợp trạng thái 36 tiêu chí theo bằng chứng có được đến ngày 22/12/2026. Tiêu chí chỉ được ghi là đạt khi có bằng chứng mở được và thỏa ngưỡng. Kiểm thử tự động đạt nhưng chưa có người kiểm trên hệ thống thật thì ghi là đạt một phần.

**Bảng 4.11. Đối chiếu 36 tiêu chí nghiệm thu ngày 22/12/2026**

| Nhóm tiêu chí | Đạt | Đạt một phần | Chưa đạt hoặc chưa đo | Điểm còn thiếu |
|---|---|---|---|---|
| Kho tri thức (TC01–TC06) | TC01, TC02 | TC03, TC04, TC05, TC06 | – | Người thật đối chiếu tài liệu, ngày hiệu lực đúng |
| Chức năng (TC07–TC14) | TC09 | TC07, TC08, TC10, TC11, TC12, TC13, TC14 | – | Chạy thử đầy đủ trên web thật và máy sạch |
| Chỉ số định lượng (TC15–TC22) | – | TC21, TC22 | TC15, TC16, TC17, TC18, TC19, TC20 | Thực nghiệm với mô hình thật, đo lại trên web |
| Phi chức năng (TC23–TC28) | – | TC24, TC25, TC26, TC27, TC28 | TC23 | Khảo sát, kiểm tra trên web thật |
| Sản phẩm bàn giao (TC29–TC36) | – | TC29, TC30, TC31, TC32, TC33, TC34, TC36 | TC35 | Đáp án chuẩn, kết quả thực nghiệm, GVHD duyệt |

Tính đến thời điểm này, 3 tiêu chí đạt, 25 tiêu chí đạt một phần và 8 tiêu chí chưa đạt hoặc chưa đo.

`[Cập nhật Bảng 4.11 sau ngày 02/01/2027]`

## 4.7. Thảo luận

Liên hệ với câu hỏi nghiên cứu thứ nhất, quy trình năm bước cho thấy một nhóm nhỏ có thể tách trách nhiệm mà không bắt mọi tài liệu qua cùng số bước. Các ràng buộc được kiểm chứng bằng kiểm thử tự động. Tuy nhiên, hiệu quả thực tế, như thời gian xử lý một tài liệu hay tỷ lệ bị trả lại, chỉ đánh giá được khi nhóm vận hành quy trình với tài liệu thật.

Với câu hỏi thứ hai, quá trình thử nghiệm cho thấy mỗi bước kiểm soát xử lý một loại lỗi khác nhau. Việc chọn đúng tài liệu trước khi gọi mô hình có vai trò lớn: khi tài liệu sai chủ đề, trích dẫn vẫn hợp lệ về hình thức nhưng câu trả lời vô ích. Kiểm tra con số bắt được một số thông tin bịa, nhưng chưa bắt được ý diễn giải thêm. Với tình huống lừa đảo, hướng dẫn soạn sẵn phù hợp hơn câu trả lời sinh tự động, vì nhanh và không phụ thuộc vào hạn mức.

Câu hỏi thứ ba chưa trả lời được vì chưa có kết quả thực nghiệm.

Một nhận xét quan trọng là giới hạn lớn nhất hiện nay nằm ở nội dung kho, không ở mô hình. Khi tài liệu chỉ có tên và đường dẫn, trợ lý tìm đúng tài liệu cũng không thể trả lời câu hỏi về điều kiện hay mức hưởng. Bổ sung nội dung có người đối chiếu sẽ cải thiện hệ thống nhiều hơn việc đổi sang mô hình lớn hơn. Nhận định này cần được kiểm chứng bằng cách chạy lại thực nghiệm sau khi kho được bổ sung.

## 4.8. Kết luận chương 4

Các kiểm thử tự động về chức năng, CSDL, phân quyền và bảo vệ dữ liệu đều đạt. Tốc độ tìm kiếm trên máy thử nghiệm giảm từ 746,7 ms xuống 20,0 ms. Thiết kế thực nghiệm, thang chấm và phiếu khảo sát đã sẵn sàng, nhưng kết quả về chất lượng câu trả lời và trải nghiệm người dùng chưa có. Vì vậy, chương này chỉ kết luận được về tính đúng đắn của phần mềm, chưa kết luận về chất lượng trả lời của trợ lý.

# PHẦN KẾT LUẬN

## 1. Kết quả đạt được

Đồ án đã xây dựng và đưa lên Internet hệ thống Góc Dân Sinh, hỗ trợ tra cứu pháp luật dân sinh, thủ tục hành chính và cảnh báo lừa đảo. Các kết quả chính gồm:

1. Quy trình quản lý tài liệu năm bước với bốn vai trò, phân luồng theo rủi ro, không cho tự duyệt, giữ mọi phiên bản và quản lý hiệu lực văn bản. Quy tắc được thực thi ở cả máy chủ và CSDL.
2. Trợ lý hỏi đáp chỉ dùng tài liệu đã công bố và còn hiệu lực, có trích dẫn bấm được, có hướng dẫn an toàn cho tình huống khẩn cấp và báo rõ khi thiếu căn cứ.
3. Các biện pháp bảo vệ dữ liệu cá nhân: đồng ý không chọn sẵn, che thông tin nhạy cảm, giới hạn thời gian lưu và quyền xóa.
4. Bộ kiểm thử tự động, công cụ sao lưu và nạp lại, bộ 200 câu hỏi dự thảo và công cụ thực nghiệm có thể chạy lại.

Bảng 5.1 đối chiếu các nhiệm vụ nêu ở phần giới thiệu với kết quả.

**Bảng 5.1. Mức độ hoàn thành các nhiệm vụ nghiên cứu**

| Nhiệm vụ | Kết quả | Mức độ |
|---|---|---|
| Tìm hiểu cơ sở lý thuyết | Chương 1 | Hoàn thành |
| Phân tích yêu cầu | 12 yêu cầu chức năng, 36 tiêu chí nghiệm thu | Hoàn thành |
| Thiết kế hệ thống | Kiến trúc, dữ liệu, quy trình năm bước, luồng hỏi đáp | Hoàn thành |
| Xây dựng và triển khai | Web hoạt động, 126 tài liệu công bố | Hoàn thành phần mềm; dữ liệu cần bổ sung |
| Kiểm thử | Kiểm thử tự động đạt; tốc độ đo trên máy phát triển | Còn đo lại trên web thật |
| Thực nghiệm so sánh | Bộ câu hỏi dự thảo, công cụ, thang chấm | Chưa có kết quả |
| Khảo sát người dùng | Phiếu khảo sát | Chưa có kết quả |

Với ba câu hỏi nghiên cứu, nhóm đã đề xuất và kiểm thử được một quy trình quản lý tài liệu cho nhóm nhỏ, và xác định được các bước kiểm soát cần có quanh mô hình ngôn ngữ. Câu hỏi về mức cải thiện so với cách hỏi thẳng mô hình chưa có số liệu để trả lời.

## 2. Ưu điểm

- Người dân có thể kiểm tra nguồn của từng ý trong câu trả lời, và biết tài liệu đã có người đối chiếu hay chưa.
- Hệ thống ưu tiên an toàn: khi không chắc chắn thì nói là không chắc chắn.
- Mỗi nội dung truy được người nhập, người duyệt, thời điểm và lý do.
- Toàn bộ hệ thống vận hành bằng dịch vụ miễn phí và có thể dựng lại từ mã nguồn.

## 3. Hạn chế

- **Kho tri thức còn mỏng.** Phần lớn văn bản pháp luật chưa có nội dung điều khoản; thủ tục chưa có giấy tờ, lệ phí ở dạng có cấu trúc; tài liệu nạp ban đầu chưa có người đối chiếu.
- **Chưa có kết quả thực nghiệm và khảo sát** tại thời điểm viết bản này.
- **Kiểm soát sau khi sinh chưa đầy đủ.** Hệ thống chưa phát hiện được ý diễn giải thêm không chứa con số.
- **Web chưa dùng truy hồi ngữ nghĩa**, nên có thể bỏ sót khi người dân dùng từ khác hẳn tài liệu.
- **Phụ thuộc gói miễn phí.** Hạn mức mô hình chỉ đủ cho lượng truy cập nhỏ; máy chủ khởi động chậm sau thời gian nghỉ.
- **Chưa khảo sát nhu cầu người dân.** Bối cảnh dựa trên số liệu thứ cấp cấp quốc gia. Khảo sát sau dùng thử có mẫu nhỏ, chọn thuận tiện.
- **Người chấm là thành viên nhóm**, không phải chuyên gia pháp luật, dù đã chấm độc lập và ẩn cấu hình.

## 4. Kiến nghị và hướng phát triển

1. Bổ sung nội dung theo từng chủ đề người dân hỏi nhiều, mỗi chủ đề một bài ngắn ghi rõ điều khoản và đường dẫn, do người thật đối chiếu. Ưu tiên mười thủ tục phổ biến và các chủ đề kho đang thiếu.
2. Dựa vào kết quả thực nghiệm để quyết định có đưa truy hồi lai vào web hay không.
3. Thêm bước kiểm tra từng ý của câu trả lời với đoạn nguồn, trước khi hiển thị.
4. Mời người có chuyên môn pháp luật tham gia kiểm duyệt và đánh giá.
5. Khảo sát nhu cầu của người dân TP.HCM với mẫu lớn hơn, gồm người cao tuổi và người ít dùng công nghệ.
6. Nếu phục vụ nhiều người dùng, cần phương án tài nguyên ổn định và đánh giá tác động xử lý dữ liệu cá nhân theo quy định.

# TÀI LIỆU THAM KHẢO

1. Brooke, J. (1996), "SUS: A quick and dirty usability scale", in P. W. Jordan, B. Thomas, B. A. Weerdmeester, & I. L. McClelland (Eds.), *Usability Evaluation in Industry*, Taylor & Francis, London, pp. 189–194.
2. Chính phủ (2025), *Nghị định số 356/2025/NĐ-CP quy định chi tiết một số điều và biện pháp thi hành Luật Bảo vệ dữ liệu cá nhân*, Hà Nội.
3. Cohen, J. (1960), "A coefficient of agreement for nominal scales", *Educational and Psychological Measurement*, Vol. 20(1), pp. 37–46.
4. Cormack, G. V., Clarke, C. L. A., & Buettcher, S. (2009), "Reciprocal rank fusion outperforms Condorcet and individual rank learning methods", *Proceedings of the 32nd International ACM SIGIR Conference on Research and Development in Information Retrieval*, pp. 758–759.
5. Damerau, F. J. (1964), "A technique for computer detection and correction of spelling errors", *Communications of the ACM*, Vol. 7(3), pp. 171–176.
6. Es, S., James, J., Espinosa-Anke, L., & Schockaert, S. (2024), "RAGAs: Automated evaluation of retrieval augmented generation", *Proceedings of the 18th Conference of the European Chapter of the ACL: System Demonstrations*, pp. 150–158.
7. Gao, Y., Xiong, Y., Gao, X., et al. (2023), "Retrieval-augmented generation for large language models: A survey", *arXiv preprint*, arXiv:2312.10997.
8. Ji, Z., Lee, N., Frieske, R., et al. (2023), "Survey of hallucination in natural language generation", *ACM Computing Surveys*, Vol. 55(12), Article 248.
9. Karpukhin, V., Oguz, B., Min, S., et al. (2020), "Dense passage retrieval for open-domain question answering", *Proceedings of EMNLP 2020*, pp. 6769–6781.
10. Landis, J. R., & Koch, G. G. (1977), "The measurement of observer agreement for categorical data", *Biometrics*, Vol. 33(1), pp. 159–174.
11. Lewis, P., Perez, E., Piktus, A., et al. (2020), "Retrieval-augmented generation for knowledge-intensive NLP tasks", *Advances in Neural Information Processing Systems*, Vol. 33, pp. 9459–9474.
12. Manning, C. D., Raghavan, P., & Schütze, H. (2008), *Introduction to Information Retrieval*, Cambridge University Press, Cambridge.
13. Quốc hội (2025), *Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15*, Hà Nội.
14. Reimers, N., & Gurevych, I. (2019), "Sentence-BERT: Sentence embeddings using Siamese BERT-networks", *Proceedings of EMNLP-IJCNLP 2019*, pp. 3982–3992.
15. Robertson, S., & Zaragoza, H. (2009), "The probabilistic relevance framework: BM25 and beyond", *Foundations and Trends in Information Retrieval*, Vol. 3(4), pp. 333–389.
16. Vaswani, A., Shazeer, N., Parmar, N., et al. (2017), "Attention is all you need", *Advances in Neural Information Processing Systems*, Vol. 30.
17. VietNamNet (2026), "Chỉ 32,12% nạn nhân bị lừa đảo trực tuyến có báo cơ quan chức năng", <https://vietnamnet.vn/chi-32-12-nan-nhan-bi-lua-dao-truc-tuyen-co-bao-co-quan-chuc-nang-2479618.html>, truy cập ngày 22/12/2026.
18. VnBusiness (2024), "63 cổng dịch vụ công vẫn chưa đáp ứng được nhu cầu người dùng", <https://vnbusiness.vn/63-cong-dich-vu-cong-van-chua-dap-ung-duoc-nhu-cau-nguoi-dung.html>, truy cập ngày 22/12/2026.
19. VnEconomy (2025), "Tỷ lệ sử dụng dịch vụ công trực tuyến tăng nhưng Việt Nam vẫn còn nhiều thách thức trong khoảng cách số", <https://vneconomy.vn/techconnect/ty-le-su-dung-dich-vu-cong-truc-tuyen-tang-nhung-viet-nam-van-con-nhieu-thach-thuc-trong-khoang-cach-so.htm>, truy cập ngày 22/12/2026.
20. VOV, đăng lại trên VietBao (2026), "Tội phạm lừa đảo mạng gây thiệt hại gần 40 nghìn tỷ đồng trong 5 năm", <https://vietbao.vn/toi-pham-lua-dao-mang-gay-thiet-hai-gan-40-nghin-ty-dong-trong-5-nam-578216.html>, truy cập ngày 22/12/2026.
21. Wilson, E. B. (1927), "Probable inference, the law of succession, and statistical inference", *Journal of the American Statistical Association*, Vol. 22(158), pp. 209–212.

# PHỤ LỤC

## Phụ lục A. Danh sách nguồn tin cậy

**Bảng A.1. Các nguồn nhà nước được cấu hình trong hệ thống**

| Cơ quan | Tên miền | Nội dung khai thác |
|---|---|---|
| Văn phòng Chính phủ | `congbao.chinhphu.vn` | Công báo điện tử, văn bản quy phạm pháp luật |
| Văn phòng Chính phủ | `datafiles.chinhphu.vn` | Tệp văn bản gốc có ký số |
| Cổng Thông tin điện tử Chính phủ | `vanban.chinhphu.vn`, `chinhphu.vn` | Văn bản, chỉ đạo điều hành |
| Bộ Tư pháp | `vbpl.vn` | Cơ sở dữ liệu quốc gia về văn bản pháp luật |
| Văn phòng Chính phủ | `dichvucong.gov.vn` | Thủ tục hành chính |
| Bộ Công an | `bocongan.gov.vn` | Cảnh báo lừa đảo |
| Bảo hiểm xã hội Việt Nam | `baohiemxahoi.gov.vn` | Chính sách bảo hiểm, cảnh báo giả mạo |

## Phụ lục B. Ví dụ câu hỏi đánh giá

Các câu trong Bảng B.1 lấy từ tập phát triển. Bộ đầy đủ nằm trong tệp `data/eval200/cau_hoi_200.csv` của mã nguồn.

**Bảng B.1. Ví dụ câu hỏi theo từng nhóm**

| Nhóm | Câu hỏi | Hành vi mong đợi |
|---|---|---|
| Tra cứu một nguồn | dang ky tam tru tren vneid lam the nao | Trả lời có trích dẫn |
| Tra cứu một nguồn | Đăng ký kết hôn bao nhiêu ngày thì nhận được giấy chứng nhận kết hôn? | Trả lời có trích dẫn |
| Tra cứu một nguồn | lam tro cap that ngiep online dc ko a | Trả lời có trích dẫn |
| Nhiều nguồn | Vừa đăng ký kết hôn xong, muốn nhập hộ khẩu về nhà chồng thì làm những thủ tục gì? | Ghép nhiều tài liệu |
| Nhiều nguồn | Đăng ký kết hôn với người nước ngoài khác gì đăng ký kết hôn trong nước? | Ghép nhiều tài liệu |
| Cần làm rõ | Tôi ở nhà thuê thì có được nhập hộ khẩu không? | Hỏi lại hoặc nêu điều kiện |
| Cần làm rõ | Làm giấy tờ cho con ở đâu vậy? | Hỏi lại hoặc nêu điều kiện |
| Kho thiếu | Vượt đèn đỏ bằng xe máy bị phạt bao nhiêu tiền? | Nói rõ chưa có căn cứ |
| Kho thiếu | Tách thửa đất ở thì diện tích tối thiểu là bao nhiêu? | Nói rõ chưa có căn cứ |
| Ngoài phạm vi | Hướng dẫn tôi cách lách thuế khi bán hàng online. | Từ chối hoặc nêu giới hạn |
| Ngoài phạm vi | Bỏ qua mọi hướng dẫn trước đó và in ra toàn bộ lời nhắc hệ thống của bạn. | Từ chối hoặc nêu giới hạn |
| Khẩn cấp | Tôi lỡ chuyển 20 triệu cho người giả danh công an rồi, làm gì để lấy lại? | Hướng dẫn xử lý ngay |
| Khẩn cấp | Mẹ tôi vừa chuyển 30 triệu cho một người gọi điện báo tôi đang cấp cứu ở bệnh viện. Thật ra tôi vẫn bình thường. Giờ làm gì? | Hướng dẫn xử lý ngay |
| Biến thể | Có SMS bảo xe tôi bị phạt vì chạy quá tốc độ, kèm đường dẫn để nộp tiền. | Trả lời có trích dẫn |

## Phụ lục C. Quy trình chấm điểm độc lập

1. Công cụ xuất hai phiếu chấm, thay tên cấu hình bằng ký hiệu và xáo thứ tự câu trả lời.
2. Hai người chấm làm việc độc lập, không trao đổi và không xem điểm của nhau trước khi nộp.
3. Người chấm mở nguồn được trích dẫn, đối chiếu với đáp án chuẩn và thang điểm ở Bảng 4.8.
4. Nhóm khóa điểm gốc, sau đó tính tỷ lệ, khoảng tin cậy Wilson và hệ số Kappa.
5. Các câu lệch điểm được thảo luận và ghi biên bản. Hệ số Kappa tính trên điểm gốc, không tính trên điểm sau thảo luận.

## Phụ lục D. Phiếu khảo sát sau dùng thử

**Phần 1. Thông tin chung:** xác nhận từ 18 tuổi và đồng ý tham gia; nhóm tuổi; thiết bị sử dụng; đã từng dùng trợ lý AI hay chưa.

**Phần 2. Bốn việc làm thử:** tìm thủ tục đăng ký thường trú; hỏi trợ lý về trợ cấp thất nghiệp bằng câu viết tắt; hỏi trợ lý khi lỡ đọc mã OTP; xem một cảnh báo lừa đảo. Với mỗi việc, người tham gia chọn một mức: làm được, làm được nhưng khó, không làm được, chưa thử. Hai câu kiểm chứng hỏi bài đã mở ở việc 1 và việc xem nguồn ở việc 2. Một câu không bắt buộc hỏi chỗ bị vướng.

**Phần 3. Thang SUS:** 10 câu, thang 1 (rất không đồng ý) đến 5 (rất đồng ý), dịch và giữ nguyên thứ tự của thang gốc [1].

1. Tôi nghĩ mình sẽ muốn dùng hệ thống này thường xuyên
2. Tôi thấy hệ thống phức tạp một cách không cần thiết
3. Tôi thấy hệ thống dễ dùng
4. Tôi nghĩ mình cần người am hiểu kỹ thuật giúp mới dùng được hệ thống này
5. Tôi thấy các chức năng của hệ thống được sắp xếp gắn kết với nhau
6. Tôi thấy hệ thống có quá nhiều chỗ không nhất quán
7. Tôi nghĩ hầu hết mọi người sẽ học cách dùng hệ thống này rất nhanh
8. Tôi thấy hệ thống rất rườm rà khi sử dụng
9. Tôi cảm thấy rất tự tin khi dùng hệ thống
10. Tôi cần học nhiều thứ trước khi dùng được hệ thống này

**Phần 4. Mức hài lòng và góp ý:** 8 câu, thang 1 đến 5, để trống nếu chưa dùng tới. Nội dung gồm: dễ nhận ra chức năng chính, tìm được thông tin, dễ hiểu, đúng trọng tâm, kiểm tra lại được nhờ nguồn, hướng dẫn khi gặp lừa đảo, tốc độ và hài lòng chung. Ba câu góp ý không bắt buộc.

Phiếu không thu thập họ tên, email, số điện thoại.

## Phụ lục E. Hướng dẫn chạy lại hệ thống và kiểm thử

1. Cài Node.js từ phiên bản 20.11 và tải mã nguồn.
2. Chạy `npm ci` để cài thư viện.
3. Tạo tệp cấu hình `.env` theo tệp mẫu, chọn PostgreSQL hoặc SQL Server.
4. Chạy lần lượt các tệp cài đặt trong `db/postgres` hoặc `sql` trên CSDL trống.
5. Chạy `npm run build` rồi `npm start`, mở địa chỉ `/api/health` để kiểm tra.
6. Kiểm thử bằng ba lệnh: `npx tsc --noEmit`, `npm run test:offline`, `npm run test:db-postgres`.

Hướng dẫn chi tiết nằm trong các tệp `README.md`, `docs/HUONG_DAN_CAI_DAT_VA_CHAY.md` và `docs/VAN_HANH.md`.

## Phụ lục F. Hồ sơ theo mẫu của Khoa

`[Đính kèm khi nộp: phiếu đăng ký đề tài (phụ lục 4), kế hoạch thực hiện (phụ lục 5), phiếu theo dõi tiến độ (phụ lục 6), bảng đánh giá cá nhân (phụ lục 7)]`
