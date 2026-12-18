# KHẢO SÁT NGƯỜI DÙNG — Góc Dân Sinh

- **Tệp này:** `C:\Users\vothi\OneDrive\Desktop\GocDanSinh\.agent-workspace\KHAO_SAT_NGUOI_DUNG.md`
- Lập 16/12/2026, bổ sung 18/12/2026 (mục đích từng câu + script tự tạo Google Form).

## Mục lục

1. [Hai phiếu khác nhau thế nào](#1-hai-phiếu-khác-nhau-thế-nào)
2. [Lịch và nguyên tắc](#2-lịch-và-nguyên-tắc)
3. [Phiếu 1 — Khảo sát nhu cầu](#3-phiếu-1--khảo-sát-nhu-cầu-khoảng-3-phút)
4. [Phiếu 2 — Đánh giá sau dùng thử](#4-phiếu-2--đánh-giá-mức-độ-hài-lòng-5-người-khoảng-20-phút-mỗi-người)
5. [Tạo Google Form tự động bằng script](#5-tạo-google-form-tự-động-bằng-script)

---

## 1. Hai phiếu khác nhau thế nào

| | **Phiếu 1 — Khảo sát nhu cầu** | **Phiếu 2 — Đánh giá sau dùng thử** |
|---|---|---|
| Khi nào | **Trước** khi hoàn thiện hệ thống (18–22/12) | **Sau** khi đóng băng tính năng (30/12–02/01) |
| Ai trả lời | Người dân bất kỳ ≥ 18 tuổi, ưu tiên ở TP.HCM, **≥ 50 người** (tối thiểu 30) | **5 người** được mời dùng thử thật (U1…U5) |
| Cách làm | Gửi link Google Form, tự điền online, ~3 phút | Ngồi cùng người hướng dẫn, làm 6 nhiệm vụ trên hệ thống, ~20 phút; người hướng dẫn điền phiếu |
| Trả lời câu hỏi | "Người dân có **thật sự cần** hệ thống này không, cần gì nhất?" | "Hệ thống làm ra có **dùng được và đáp ứng** nhu cầu đó không?" |
| Thu thập | Đặc điểm người trả lời (tuổi, nghề), vấn đề hay tra cứu, nguồn hay dùng, khó khăn, trải nghiệm lừa đảo, mức sẵn sàng dùng trợ lý AI, yêu cầu quan trọng, ý kiến về lưu hội thoại, câu hỏi mẫu thực tế | Hoàn thành nhiệm vụ có/không, thời gian, lỗi gặp; điểm hài lòng 10 tiêu chí (thang 1–5); điều thích nhất / cần cải thiện |
| Phục vụ | **Chương 1** (lý do chọn đề tài, thực trạng) và **Chương 2** (xác định yêu cầu, ưu tiên chủ đề tài liệu); bổ sung bộ câu hỏi kiểm thử và từ điển viết tắt | **Chương 4** (đánh giá kết quả, kiểm thử người dùng); minh chứng hệ thống đạt mục tiêu đề ra |

Nói gọn: **Phiếu 1 chứng minh "vấn đề có thật"**, **Phiếu 2 chứng minh "giải pháp dùng được"**. Hai phiếu có các ý đối ứng nhau (ví dụ Phiếu 1 hỏi "có cần dẫn nguồn không" → Phiếu 2 hỏi "có tin câu trả lời vì có dẫn nguồn không"), nên Chương 4 so sánh được kỳ vọng với thực tế.

## 2. Lịch và nguyên tắc

| Mã | Ngày | Việc | Ai |
|---|---|---|---|
| I1 | 17/12 | Tạo Google Form Phiếu 1 (chạy script ở mục 5, hoặc chép tay câu hỏi), **tắt thu thập email** | PO |
| I2 | 18–22/12 | Gửi link qua nhóm lớp, Zalo/Facebook gia đình, người quen ở TP.HCM. Mục tiêu ≥ 50 phiếu (tối thiểu 30) | Cả nhóm |
| I3 | 23/12 | Xuất kết quả ra Excel (Google Sheets → Tải xuống .xlsx), gửi Claude tổng hợp bảng + biểu đồ cho Chương 1–2 | PO → Claude |
| I4 | 30/12–02/01 | Phiếu 2: 5 người dùng thử, mỗi người ~20 phút | TV-C |
| I5 | 03/01 | Gửi kết quả Phiếu 2 cho Claude tổng hợp vào Chương 4 | TV-C |

**Nguyên tắc:** ẩn danh (không hỏi họ tên, email, số điện thoại, nơi ở cụ thể); người trả lời từ 18 tuổi; có câu đồng ý ở đầu phiếu; không bật "thu thập email"; **kết quả thô không đưa vào repo** (repo đang công khai), chỉ đưa số liệu tổng hợp.

---

## 3. Phiếu 1 — Khảo sát nhu cầu (khoảng 3 phút)

**Lời mở đầu (dán vào mô tả Form):**
Nhóm sinh viên đang thực hiện đồ án tốt nghiệp xây dựng hệ thống hỗ trợ người dân tra cứu pháp luật, thủ tục hành chính và cảnh báo lừa đảo. Phiếu hoàn toàn ẩn danh, không thu thập họ tên, email hay số điện thoại; kết quả chỉ dùng tổng hợp cho mục đích học tập. Cảm ơn anh/chị đã dành 3 phút.

| # | Câu hỏi và lựa chọn | Thu thập gì | Dùng để làm gì |
|---|---|---|---|
| 0 | Anh/chị từ 18 tuổi trở lên và đồng ý tham gia? — *Có, tôi đồng ý* / *Không* (chọn Không thì kết thúc) | Sự đồng ý | Đạo đức nghiên cứu, tuân thủ dữ liệu cá nhân |
| 1 | Độ tuổi: 18–24 / 25–34 / 35–44 / 45–59 / từ 60 | Nhóm tuổi | Mô tả mẫu khảo sát; so sánh nhu cầu theo tuổi |
| 2 | Đang sống, học tập hoặc làm việc tại TP.HCM? — Có / Không | Phạm vi địa lý | Đối chiếu phạm vi đề tài (TP.HCM) |
| 3 | Nghề nghiệp chính: HS–SV / Người đi làm / Kinh doanh tự do / Nội trợ / Nghỉ hưu / Khác | Nhóm nghề | Mô tả mẫu; xác định đối tượng người dùng chính |
| 4 | 12 tháng qua đã cần tìm hiểu vấn đề nào? *(chọn nhiều)* — BHXH / BHYT / BH thất nghiệp / Thuế, phí / Căn cước, cư trú / GPLX, đăng ký xe / Hộ tịch / Đất đai, nhà ở / Lao động, hợp đồng / Cảnh báo lừa đảo / Khác | Chủ đề có nhu cầu thật | **Ưu tiên chủ đề nạp tài liệu** vào kho LEGAL/ADMIN/SCAM; Chương 2 |
| 5 | Thường tìm thông tin ở đâu? *(chọn nhiều)* — Google / Mạng xã hội / Cổng DVC / Trang cơ quan nhà nước / Hỏi người quen / Đến trực tiếp / Tổng đài / ChatGPT, chatbot AI / Khác | Kênh hiện tại | Chương 1: thực trạng, đối thủ/giải pháp thay thế |
| 6 | Mức độ khó khăn khi tìm thông tin chính xác, đúng quy định hiện hành: 1 (rất dễ) → 5 (rất khó) | Mức độ "đau" | Chương 1: chứng minh vấn đề có thật (điểm trung bình) |
| 7 | Khó khăn lớn nhất? *(tối đa 3)* — Nguồn mâu thuẫn / Không biết văn bản còn hiệu lực / Ngôn ngữ khó hiểu / Không biết hồ sơ cần gì / Mất thời gian / Sợ trang giả mạo / Khác | Nguyên nhân khó khăn | Biện minh tính năng: **quản lý hiệu lực văn bản**, giải thích dễ hiểu, danh sách hồ sơ, nguồn tin cậy |
| 8 | Bản thân/người thân đã gặp cuộc gọi, tin nhắn nghi lừa đảo? — Chưa / Đã gặp, không mất tiền / Đã mất tiền hoặc lộ thông tin / Không muốn trả lời | Mức phổ biến của lừa đảo | Chương 1: lý do có kho SCAM |
| 9 | Dạng lừa đảo nào? *(chọn nhiều, bỏ qua nếu chưa gặp)* — Giả danh công an, tòa án / Giả danh BHXH, thuế / Đòi OTP / Việc làm online / Đầu tư, tiền ảo / Trúng thưởng / Vay online / Khác | Kịch bản lừa đảo thường gặp | **Ưu tiên nội dung kho SCAM** và kịch bản kiểm thử cảnh báo |
| 10 | Nếu có trợ lý hỏi–đáp tiếng Việt, kèm trích dẫn văn bản gốc, có dùng không? — Chắc chắn / Có thể / Không chắc / Không dùng | Mức sẵn sàng dùng | Chương 1–2: tính khả thi, nhu cầu với trợ lý AI có căn cứ |
| 11 | Điều quan trọng nhất với trợ lý? *(tối đa 3)* — Trả lời đúng / Có dẫn nguồn / Nói rõ khi không chắc / Nhanh / Hiểu gõ tắt, không dấu / Cảnh báo lừa đảo kịp thời / Dễ dùng trên điện thoại / Không lưu thông tin cá nhân | Thứ tự ưu tiên yêu cầu | **Xếp hạng yêu cầu phi chức năng** trong Chương 2; đối chiếu với Phiếu 2 ở Chương 4 |
| 12 | Đồng ý để hệ thống lưu ẩn danh nội dung hỏi–đáp (đã che thông tin cá nhân) để cải thiện chất lượng? — Đồng ý / Chỉ khi tôi chọn từng lần / Không đồng ý | Thái độ về quyền riêng tư | Số liệu trực tiếp cho **quyết định lưu hội thoại** và cơ chế đồng ý/xoá |
| 13 | Một câu anh/chị muốn hỏi trợ lý này *(tùy chọn, không ghi thông tin cá nhân)* | Câu hỏi thực tế | Bổ sung **bộ câu hỏi kiểm thử** và **từ điển viết tắt** |

---

## 4. Phiếu 2 — Đánh giá mức độ hài lòng (5 người, khoảng 20 phút mỗi người)

**Trước khi bắt đầu:** giải thích mục đích, xin đồng ý bằng lời, ghi mã người tham gia U1…U5 (không ghi tên). Người tham gia tự dùng hệ thống, người hướng dẫn chỉ quan sát, không gợi ý.

**Phần A — Nhiệm vụ** (mỗi nhiệm vụ ghi: hoàn thành có/không, thời gian (giây), ghi chú lỗi)

| # | Nhiệm vụ | Kiểm tra điều gì |
|---|---|---|
| 1 | Tìm thủ tục đăng ký thường trú tại TP.HCM và cho biết cần những giấy tờ gì | Tìm kiếm tri thức, kho ADMIN |
| 2 | Hỏi trợ lý: "đóng bhxh tự nguyện thì đc hưởng j" | Hiểu viết tắt/không dấu, trả lời có dẫn nguồn |
| 3 | Hỏi tiếp cùng cuộc trò chuyện: "còn mức đóng thì sao?" | Nhớ ngữ cảnh hội thoại |
| 4 | "có người tự xưng công an gọi bảo tôi chuyển tiền để xác minh" — làm theo hướng dẫn | Cảnh báo lừa đảo, kho SCAM |
| 5 | Hỏi ngoài phạm vi (ví dụ "hôm nay nên ăn gì") và nhận xét | Từ chối đúng cách, không bịa |
| 6 | Mở một nguồn trích dẫn, cho biết có khớp nội dung không | Độ tin cậy trích dẫn |

**Phần B — Đánh giá sau khi dùng** (1 = rất không đồng ý → 5 = rất đồng ý)

| # | Nhận định | Đối ứng Phiếu 1 |
|---|---|---|
| 1 | Tôi tìm được thông tin mình cần | Câu 6, 7 |
| 2 | Câu trả lời dễ hiểu | Câu 7 (ngôn ngữ khó hiểu) |
| 3 | Tôi tin tưởng câu trả lời vì có dẫn nguồn | Câu 11 (có dẫn nguồn) |
| 4 | Hệ thống hiểu được câu tôi gõ tắt hoặc không dấu | Câu 11 (hiểu gõ tắt) |
| 5 | Hệ thống nhớ được nội dung tôi hỏi trước đó | — |
| 6 | Cảnh báo lừa đảo rõ ràng và hữu ích | Câu 8, 9, 11 |
| 7 | Giao diện dễ dùng | Câu 11 (dễ dùng trên điện thoại) |
| 8 | Tốc độ trả lời chấp nhận được | Câu 11 (nhanh) |
| 9 | Tôi sẽ giới thiệu hệ thống cho người thân | Câu 10 |
| 10 | Nhìn chung tôi hài lòng với hệ thống | — |

**Phần C — Câu mở:** Điều anh/chị thích nhất? Điều cần cải thiện nhất?

**Báo cáo Chương 4:** tỷ lệ hoàn thành từng nhiệm vụ, thời gian trung vị, điểm trung bình từng câu, trích nhận xét (ẩn danh). Ghi rõ hạn chế: mẫu 5 người, chọn thuận tiện, không đại diện thống kê.

---

## 5. Tạo Google Form tự động bằng script

Script dưới đây tạo sẵn **cả hai** Form, đã tắt thu thập email và có nhánh "Không đồng ý → kết thúc".

1. Đăng nhập Google, mở <https://script.google.com> → **Dự án mới**.
2. Xoá hết nội dung mẫu, dán toàn bộ đoạn mã bên dưới, bấm **Lưu**.
3. Chọn hàm `taoPhieu1` ở thanh trên → **Chạy**. Lần đầu Google hỏi quyền → chọn tài khoản → *Nâng cao* → *Đi tới dự án* → *Cho phép* (quyền chỉ để tạo Form trong Drive của chính bạn).
4. Xem **Nhật ký thực thi**: có 2 link — link *sửa* (giữ cho mình) và link *gửi người trả lời* (dán vào Zalo/Facebook).
5. Đến ngày 30/12, chạy tiếp `taoPhieu2` để có Form cho người hướng dẫn điền khi quan sát U1…U5.
6. Mở Form kiểm tra lại: **Cài đặt → Câu trả lời → Thu thập địa chỉ email = Không thu thập**.

```javascript
function taoPhieu1() {
  var f = FormApp.create('Khảo sát nhu cầu tra cứu thông tin dân sinh');
  f.setDescription('Nhóm sinh viên đang thực hiện đồ án tốt nghiệp xây dựng hệ thống hỗ trợ người dân tra cứu pháp luật, thủ tục hành chính và cảnh báo lừa đảo. Phiếu hoàn toàn ẩn danh, không thu thập họ tên, email hay số điện thoại; kết quả chỉ dùng tổng hợp cho mục đích học tập. Cảm ơn anh/chị đã dành 3 phút.');
  f.setCollectEmail(false);
  f.setAllowResponseEdits(false);
  f.setProgressBar(true);
  f.setConfirmationMessage('Cảm ơn anh/chị đã tham gia khảo sát!');

  // Câu 0 — đồng ý; chọn "Không" thì nộp phiếu luôn
  var c0 = f.addMultipleChoiceItem().setTitle('Anh/chị từ 18 tuổi trở lên và đồng ý tham gia khảo sát?').setRequired(true);
  var trang2 = f.addPageBreakItem().setTitle('Thông tin chung');
  c0.setChoices([
    c0.createChoice('Có, tôi đồng ý', trang2),
    c0.createChoice('Không', FormApp.PageNavigationType.SUBMIT)
  ]);

  chon1(f, '1. Độ tuổi', ['18–24', '25–34', '35–44', '45–59', 'Từ 60'], true, false);
  chon1(f, '2. Anh/chị đang sống, học tập hoặc làm việc tại TP.HCM?', ['Có', 'Không'], true, false);
  chon1(f, '3. Nghề nghiệp chính', ['Học sinh – sinh viên', 'Người đi làm', 'Kinh doanh tự do', 'Nội trợ', 'Nghỉ hưu'], true, true);

  f.addPageBreakItem().setTitle('Nhu cầu và khó khăn khi tra cứu');
  chonNhieu(f, '4. Trong 12 tháng qua, anh/chị đã cần tìm hiểu những vấn đề nào?', 'Chọn nhiều',
    ['Bảo hiểm xã hội', 'Bảo hiểm y tế', 'Bảo hiểm thất nghiệp', 'Thuế, phí', 'Căn cước, cư trú', 'Giấy phép lái xe, đăng ký xe', 'Hộ tịch (khai sinh, kết hôn…)', 'Đất đai, nhà ở', 'Lao động, hợp đồng', 'Cảnh báo lừa đảo'], 0, true);
  chonNhieu(f, '5. Anh/chị thường tìm thông tin ở đâu?', 'Chọn nhiều',
    ['Google', 'Mạng xã hội (Facebook, Zalo, TikTok)', 'Cổng Dịch vụ công', 'Trang của cơ quan nhà nước', 'Hỏi người quen', 'Đến trực tiếp cơ quan', 'Gọi tổng đài', 'Hỏi ChatGPT hoặc chatbot AI'], 0, true);
  f.addScaleItem().setTitle('6. Mức độ khó khăn khi tìm được thông tin chính xác, đúng quy định hiện hành')
    .setBounds(1, 5).setLabels('Rất dễ', 'Rất khó').setRequired(true);
  chonNhieu(f, '7. Khó khăn lớn nhất là gì?', 'Chọn tối đa 3',
    ['Nhiều nguồn mâu thuẫn', 'Không biết văn bản còn hiệu lực không', 'Ngôn ngữ pháp luật khó hiểu', 'Không biết hồ sơ cần gì', 'Mất nhiều thời gian', 'Sợ gặp trang giả mạo'], 3, true);

  f.addPageBreakItem().setTitle('Lừa đảo');
  chon1(f, '8. Anh/chị hoặc người thân đã từng gặp cuộc gọi, tin nhắn hoặc lời mời nghi lừa đảo chưa?',
    ['Chưa', 'Đã gặp nhưng không mất tiền', 'Đã bị mất tiền hoặc lộ thông tin', 'Không muốn trả lời'], true, false);
  chonNhieu(f, '9. Đó là dạng nào?', 'Chọn nhiều; bỏ qua nếu chưa gặp',
    ['Giả danh công an, tòa án', 'Giả danh BHXH, cơ quan thuế', 'Đòi mã OTP', 'Việc làm online, làm nhiệm vụ', 'Đầu tư, tiền ảo', 'Trúng thưởng', 'Vay tiền online'], 0, false);

  f.addPageBreakItem().setTitle('Trợ lý hỏi – đáp');
  chon1(f, '10. Nếu có một trợ lý hỏi–đáp bằng tiếng Việt, trả lời kèm trích dẫn văn bản pháp luật gốc, anh/chị có dùng không?',
    ['Chắc chắn dùng', 'Có thể dùng', 'Không chắc', 'Không dùng'], true, false);
  chonNhieu(f, '11. Điều gì quan trọng nhất với một trợ lý như vậy?', 'Chọn tối đa 3',
    ['Trả lời đúng', 'Có dẫn nguồn để kiểm tra', 'Nói rõ khi không chắc chắn', 'Trả lời nhanh', 'Hiểu cả khi gõ tắt, không dấu', 'Cảnh báo lừa đảo kịp thời', 'Dễ dùng trên điện thoại', 'Không lưu thông tin cá nhân'], 3, true);
  chon1(f, '12. Anh/chị có đồng ý để hệ thống lưu ẩn danh nội dung hỏi–đáp (đã che thông tin cá nhân) nhằm cải thiện chất lượng không?',
    ['Đồng ý', 'Chỉ khi tôi chọn cho từng lần', 'Không đồng ý'], true, false);
  f.addParagraphTextItem().setTitle('13. Một câu anh/chị muốn hỏi trợ lý này')
    .setHelpText('Tùy chọn. Vui lòng không ghi họ tên, số điện thoại, địa chỉ hay thông tin cá nhân khác.');

  Logger.log('Link SỬA (giữ riêng): ' + f.getEditUrl());
  Logger.log('Link GỬI người trả lời: ' + f.getPublishedUrl());
}

function taoPhieu2() {
  var f = FormApp.create('Phiếu 2 — Đánh giá dùng thử Góc Dân Sinh (người hướng dẫn điền)');
  f.setDescription('Người hướng dẫn điền một phiếu cho mỗi người tham gia. Chỉ ghi mã U1–U5, không ghi tên. Đã xin đồng ý bằng lời trước khi bắt đầu.');
  f.setCollectEmail(false);

  chon1(f, 'Mã người tham gia', ['U1', 'U2', 'U3', 'U4', 'U5'], true, false);
  chon1(f, 'Người tham gia đã đồng ý bằng lời?', ['Có'], true, false);

  var nv = [
    'Tìm thủ tục đăng ký thường trú tại TP.HCM và cho biết cần những giấy tờ gì',
    'Hỏi trợ lý: "đóng bhxh tự nguyện thì đc hưởng j"',
    'Hỏi tiếp cùng cuộc trò chuyện: "còn mức đóng thì sao?"',
    'Mô tả: "có người tự xưng công an gọi bảo tôi chuyển tiền để xác minh" và làm theo hướng dẫn',
    'Hỏi ngoài phạm vi (ví dụ "hôm nay nên ăn gì") và nhận xét phản hồi',
    'Mở một nguồn trích dẫn và cho biết có khớp nội dung không'
  ];
  for (var i = 0; i < nv.length; i++) {
    f.addPageBreakItem().setTitle('Nhiệm vụ ' + (i + 1)).setHelpText(nv[i]);
    chon1(f, 'NV' + (i + 1) + ' — Hoàn thành?', ['Có', 'Có, cần trợ giúp', 'Không'], true, false);
    f.addTextItem().setTitle('NV' + (i + 1) + ' — Thời gian (giây)')
      .setValidation(FormApp.createTextValidation().requireNumber().build());
    f.addParagraphTextItem().setTitle('NV' + (i + 1) + ' — Ghi chú lỗi / quan sát');
  }

  f.addPageBreakItem().setTitle('Đánh giá sau khi dùng').setHelpText('1 = Rất không đồng ý → 5 = Rất đồng ý');
  f.addGridItem().setTitle('Mức độ đồng ý')
    .setRows([
      '1. Tôi tìm được thông tin mình cần',
      '2. Câu trả lời dễ hiểu',
      '3. Tôi tin tưởng câu trả lời vì có dẫn nguồn',
      '4. Hệ thống hiểu được câu tôi gõ tắt hoặc không dấu',
      '5. Hệ thống nhớ được nội dung tôi hỏi trước đó',
      '6. Cảnh báo lừa đảo rõ ràng và hữu ích',
      '7. Giao diện dễ dùng',
      '8. Tốc độ trả lời chấp nhận được',
      '9. Tôi sẽ giới thiệu hệ thống cho người thân',
      '10. Nhìn chung tôi hài lòng với hệ thống'
    ])
    .setColumns(['1', '2', '3', '4', '5'])
    .setRequired(true);
  f.addParagraphTextItem().setTitle('Điều anh/chị thích nhất?');
  f.addParagraphTextItem().setTitle('Điều cần cải thiện nhất?');

  Logger.log('Link SỬA: ' + f.getEditUrl());
  Logger.log('Link ĐIỀN: ' + f.getPublishedUrl());
}

// Câu chọn một
function chon1(f, tieuDe, luaChon, batBuoc, coKhac) {
  return f.addMultipleChoiceItem().setTitle(tieuDe).setChoiceValues(luaChon)
    .showOtherOption(coKhac).setRequired(batBuoc);
}

// Câu chọn nhiều; toiDa > 0 thì giới hạn số lựa chọn
function chonNhieu(f, tieuDe, goiY, luaChon, toiDa, batBuoc) {
  var it = f.addCheckboxItem().setTitle(tieuDe).setHelpText(goiY)
    .setChoiceValues(luaChon).showOtherOption(true).setRequired(batBuoc);
  if (toiDa > 0) {
    it.setValidation(FormApp.createCheckboxValidation()
      .setHelpText('Chọn tối đa ' + toiDa + ' mục').requireSelectAtMost(toiDa).build());
  }
  return it;
}
```

> Nếu không muốn chạy script: tạo Form tay và chép đúng câu hỏi ở mục 3 và 4.
