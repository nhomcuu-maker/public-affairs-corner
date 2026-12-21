# Kiểm duyệt nguồn và tài khoản nhân sự

Gom quy trình duyệt tài liệu, hướng dẫn rà soát nguồn và tạo tài khoản nhân sự/reviewer. Phần 1 đến 3 là các tệp cũ, giữ nguyên nội dung; chỗ nào khác với quy trình 5 bước thì theo quy trình 5 bước.

## Mục lục

- [Quy trình duyệt tài liệu 5 bước (bản chốt 20/12/2026)](#quy-trình-duyệt-tài-liệu-5-bước-bản-chốt-20122026)
- [Thiết kế trang quản trị theo quy trình 5 bước (đề xuất 21/12/2026)](#thiết-kế-trang-quản-trị-theo-quy-trình-5-bước-đề-xuất-21122026)

1. [Phần 1. Hướng dẫn rà soát và xác minh nguồn dữ liệu](#phần-1-hướng-dẫn-rà-soát-và-xác-minh-nguồn-dữ-liệu)
2. [Phần 2. Góc Dân Sinh — Tạo đủ tài khoản nhân sự một lần](#phần-2-góc-dân-sinh--tạo-đủ-tài-khoản-nhân-sự-một-lần)
3. [Phần 3. Góc Dân Sinh - Tạo tài khoản Reviewer bằng SQL (đăng nhập được thật)](#phần-3-góc-dân-sinh---tạo-tài-khoản-reviewer-bằng-sql-đăng-nhập-được-thật)

---

## Quy trình duyệt tài liệu 5 bước (bản chốt 20/12/2026)

Trưởng nhóm chốt ngày 20/12/2026 theo gợi ý của giảng viên hướng dẫn. Đây là **quy trình thiết kế**; phần mềm chưa chạy đúng hết, xem [mục cuối](#phần-mềm-còn-thiếu-gì-so-với-bản-chốt).

```
① Tiếp nhận       ② Kiểm tra      ③ Phân loại và kiểm duyệt      ④ Phê duyệt    ⑤ Quản lý hiệu lực
và đối chiếu  ──▶ tự động     ──▶ ├─ Rủi ro thấp: duyệt nhanh ──▶ công bố    ──▶ và hậu kiểm
(Biên tập viên)   (Hệ thống)      └─ Rủi ro cao: xác minh ──────▶ (Người phê     (Hệ thống, Kiểm duyệt
     ▲                │                     │                      duyệt)         viên, Người phê duyệt)
     └── không đạt ───┴───── trả lại ───────┴──── trả lại ───────────┘                  │
     └───────────────────────── cần cập nhật: tạo phiên bản mới ────────────────────────┘
```

### Nguyên tắc chung

1. Người nhập liệu cũng là người đối chiếu nội dung với bản gốc, nên hai việc này là **một bước, một vai trò**.
2. Không ai được kiểm duyệt hay công bố tài liệu do mình nhập hoặc gửi. Luồng nhanh cần ít nhất 2 người khác nhau, luồng xác minh cần 3 người.
3. Chỉ tài liệu **đã công bố và còn hiệu lực** mới được trợ lý dùng để trả lời.
4. Không sửa trực tiếp và không xóa tài liệu đã công bố. Muốn sửa thì tạo phiên bản mới và đi lại từ bước 1.
5. Mỗi thao tác ghi lại người làm, thời điểm và lý do.

### Bước 1. Tiếp nhận và đối chiếu

- **Ai làm:** Biên tập viên (TV-A).
- **Đầu vào:** văn bản gốc từ cổng nhà nước, Công báo, trang cảnh báo lừa đảo, hoặc tệp do nhóm tìm được. Tài liệu thu thập tự động cũng vào bước này để người thật đối chiếu.
- **Việc làm:**
  1. Đọc bản gốc và kiểm tra nội dung **trước khi** nhập.
  2. Nhập thông tin chung: nhóm (pháp luật, thủ tục, lừa đảo), tiêu đề, tóm tắt, nội dung, số hiệu, loại văn bản, cơ quan ban hành, ngày ban hành, ngày hiệu lực, ngày hết hiệu lực nếu có, phạm vi áp dụng, link nguồn.
  3. Nhập thông tin riêng: thủ tục cần các bước và nơi nộp; pháp luật cần đối tượng và điều kiện hưởng; lừa đảo cần dấu hiệu nhận biết và cách xử lý.
  4. Nếu văn bản này sửa đổi, bổ sung, thay thế hoặc bãi bỏ văn bản khác thì chọn văn bản cũ và loại quan hệ.
  5. Đính kèm bản lưu của nguồn và tích "Đã đối chiếu với bản gốc".
- **Kết quả:** bản nháp đủ thông tin.

### Bước 2. Kiểm tra tự động

- **Ai làm:** hệ thống.
- **Kiểm tra:** đủ trường bắt buộc; link nguồn hợp lệ và dùng https; mã SHA-256 đúng dạng; không trùng mã nghiệp vụ, link nguồn hoặc nội dung; ngày hiệu lực không trước ngày ban hành, ngày hết hiệu lực sau ngày hiệu lực; có văn bản cũ nào bị ảnh hưởng không.
- **Kết quả:** đạt thì sang bước 3. Không đạt thì trả về bước 1 kèm lý do và **không gửi duyệt được**.

### Bước 3. Phân loại và kiểm duyệt

Hệ thống đề xuất mức rủi ro theo bảng dưới. Chỉ cần dính **một** dấu hiệu ở cột phải là rủi ro cao.

| | Rủi ro thấp: duyệt nhanh | Rủi ro cao: cần xác minh |
|---|---|---|
| **Nguồn** | Cơ quan nhà nước, trong danh sách tin cậy | Báo chí, nguồn ngoài nhà nước, hoặc không có link nguồn |
| **Dạng tệp** | Văn bản đọc được | Bản quét phải nhận dạng chữ |
| **Thông tin** | Đầy đủ, khớp nhau | Thiếu hoặc mâu thuẫn |
| **Hiệu lực** | Đang còn hiệu lực | Chưa tới ngày hiệu lực |
| **Quan hệ** | Không đụng tới văn bản đang công bố | Sửa đổi, bổ sung, thay thế hoặc bãi bỏ văn bản đang có |
| **Phạm vi** | Toàn quốc hoặc TP.HCM | Địa phương khác |
| **Lừa đảo** | Chỉ thông tin chung | Có hướng dẫn người dân hành động |
| **Đi tiếp** | Thẳng sang bước 4 | Kiểm duyệt viên xác minh rồi mới sang bước 4 |

**Xác minh tài liệu rủi ro cao** do Kiểm duyệt viên (TV-B) làm: mở nguồn gốc và so từng ý; kiểm tra hiệu lực và văn bản liên quan; xác nhận bản lưu của nguồn; ghi ý kiến. Đạt thì chuyển bước 4. Không đạt thì trả về bước 1 kèm lý do.

### Bước 4. Phê duyệt công bố

- **Ai làm:** Người phê duyệt (TV-C).
- **Việc làm:** xem lại nội dung, nguồn, mức rủi ro và ý kiến xác minh nếu có; ghi lý do; xác nhận công bố. Với tài liệu duyệt nhanh, đây là lần người khác kiểm tra duy nhất nên phải mở nguồn gốc để đối chiếu.
- **Nếu chưa ổn:** trả về bước 1 kèm lý do. Nếu thấy xếp nhầm rủi ro thấp thì chuyển cho Kiểm duyệt viên xác minh.
- **Kết quả:** tài liệu hiện trên web và trợ lý dùng được. Văn bản cũ bị ảnh hưởng **chỉ đổi trạng thái từ lúc này**, không đổi khi văn bản mới còn là bản nháp.

### Bước 5. Quản lý hiệu lực và hậu kiểm

- **Ai làm:** hệ thống theo dõi và nhắc; Kiểm duyệt viên rà soát, kết luận; Người phê duyệt quyết định gỡ công bố.

| Tình huống | Trạng thái văn bản cũ | Cách xử lý | Trợ lý |
|---|---|---|---|
| Bị thay thế hoặc bãi bỏ toàn bộ | Hết hiệu lực | Hiện thông báo và link sang văn bản mới | Không dùng |
| Bị thay thế hoặc bãi bỏ một phần | Hết hiệu lực một phần | Hiện cảnh báo và link văn bản liên quan | Dùng, phải trích kèm văn bản mới |
| Được sửa đổi, bổ sung | Đã sửa đổi một phần | Như trên; tạo phiên bản mới nếu nội dung đã nhập thay đổi | Dùng, phải trích kèm văn bản sửa đổi |
| Văn bản mới chưa tới ngày hiệu lực | Còn hiệu lực đến ngày đó | Báo trước ngày thay đổi, tới ngày thì tự chuyển | Dùng văn bản cũ đến ngày đó |
| Tự hết hạn, không có văn bản thay thế | Hết hiệu lực | Tự chuyển theo ngày hết hiệu lực đã ghi | Không dùng |
| Bị ngưng hiệu lực | Ngưng hiệu lực | Kiểm duyệt viên ghi quyết định và lý do | Không dùng |
| Nội dung nhập sai hoặc người dân báo sai | Gỡ công bố nếu sai nghiêm trọng | Tạo phiên bản mới, đi lại từ bước 1 | Không dùng bản đã gỡ |

- **Thông báo:** trang văn bản cũ báo cho người dân; trang quản trị đưa các bài có căn cứ bị ảnh hưởng vào danh sách cần rà soát.
- **Hậu kiểm định kỳ:** 180 ngày một lần, riêng cảnh báo lừa đảo 90 ngày. Kết luận là "còn phù hợp" và hẹn ngày kiểm tra sau, hoặc "cần cập nhật".
- **Lưu trữ:** giữ mọi phiên bản cũ và lịch sử thao tác để tra cứu, không xóa.

### Phân vai

| Việc | Biên tập viên (TV-A) | Kiểm duyệt viên (TV-B) | Người phê duyệt (TV-C) | Quản trị (PO) |
|---|---|---|---|---|
| Nhập, đối chiếu, sửa, gửi duyệt | ✔ | | | |
| Xác minh tài liệu rủi ro cao | | ✔ | | |
| Trả lại để sửa | | ✔ | ✔ | |
| Công bố | | | ✔ | |
| Rà soát hiệu lực, hậu kiểm | | ✔ | | |
| Gỡ công bố | Đề xuất | Đề xuất | ✔ | Khi khẩn cấp |
| Quản lý tài khoản, hệ thống | | | | ✔ |

### Trạng thái của một tài liệu

Bản nháp → Chờ kiểm duyệt → Đã phê duyệt → Đã công bố → Đã gỡ công bố (nếu có). Bị trả lại thì về "Cần chỉnh sửa". Trạng thái hiệu lực (còn, hết một phần, hết, chưa có, ngưng) được theo dõi **riêng**, không lẫn với trạng thái duyệt.

### Ví dụ: luật mới thay thế luật cũ

1. TV-A nhập Luật B, chọn "thay thế Luật A", ngày hiệu lực 01/03/2027. Luật A vẫn hiển thị "Còn hiệu lực".
2. Hệ thống kiểm tra đạt và báo Luật A sẽ bị ảnh hưởng.
3. Vì thay thế văn bản đang có, hệ thống xếp rủi ro cao. TV-B so với bản gốc, xác nhận đúng quan hệ thay thế.
4. TV-C công bố Luật B. Luật A hiện thông báo sẽ bị thay thế từ 01/03/2027.
5. Đến 01/03/2027, Luật A tự chuyển "Hết hiệu lực", có link sang Luật B; trợ lý chỉ dùng Luật B. Bài hướng dẫn dựa trên Luật A vào danh sách rà soát.

### Phần nào từ giảng viên, phần nào nhóm bổ sung

- **Theo gợi ý của giảng viên:** gộp nhập liệu với đối chiếu; thứ tự 5 bước; hai nhóm rủi ro; khâu xử lý, cập nhật, lưu trữ và thông báo hết hiệu lực.
- **Nhóm bổ sung để thực hiện được:** tên bước 5 "Quản lý hiệu lực và hậu kiểm"; tiêu chí rủi ro cụ thể; cách xử lý từng tình huống; chu kỳ 180 và 90 ngày; nguyên tắc không tự duyệt; quyền trả lại của Người phê duyệt; quyền gỡ khẩn cấp của Quản trị.

### Phần mềm còn thiếu gì so với bản chốt

Kiểm tra ngày 20/12/2026 bằng cách đọc mã và chạy một số lệnh trên CSDL PostgreSQL tạm, **chưa thử trên web thật**. Chưa sửa mã theo yêu cầu của trưởng nhóm.

| Bước | Chưa khớp |
|---|---|
| 1 | Biểu mẫu chưa có ô phạm vi áp dụng, các bước và nơi nộp, điều kiện hưởng, dấu hiệu lừa đảo. CSDL bắt buộc có các mục này nên tài liệu mới không duyệt được |
| 2 | Kết quả kiểm tra chưa lưu được (CSDL từ chối) và chưa chặn gửi duyệt khi không đạt |
| 3 | (Đã có mã 21/12 khuya, xem [mục dưới](#luồng-duyệt-nhanh-và-người-phê-duyệt-trả-lại-21122026-khuya-đã-kiểm-thử-chưa-lên-web-thật).) Rủi ro thấp vẫn phải qua Kiểm duyệt viên. Nút Gửi kiểm duyệt và Phê duyệt báo lỗi vì thiếu lý do |
| 4 | Nút Công bố báo lỗi vì thiếu lý do và xác nhận. Người phê duyệt chưa trả lại được. Văn bản cũ bị đổi sang "Hết hiệu lực" ngay khi văn bản thay thế còn là **bản nháp** |
| 5 | Phiếu rà soát không đổi được ngày của bài đã công bố. Trạng thái theo ngày chỉ tính lại khi có người mở trang quản trị hoặc ghi quan hệ văn bản. Hoàn tác gỡ công bố bị CSDL từ chối |

Kiểm thử "trọn 5 bước" đang đạt (`tools/test-e2e-5steps-http.mjs`) ghi dữ liệu và gọi thủ tục duyệt thẳng trong CSDL, không bấm nút trên trang quản trị, nên không phát hiện các lỗi trên.

---

## Thiết kế trang quản trị theo quy trình 5 bước (đề xuất 21/12/2026)

**Trạng thái (cập nhật 21/12/2026 tối): PO đã cho phép; đã có mã và kiểm thử cho phần phân quyền (mục "Đã làm" bên dưới), chưa chạy trên web thật.** Các lỗi nút duyệt và CSDL ở CLAUDE.md mục 6 chưa sửa. Yêu cầu của PO ngày 21/12: tài khoản `gocdansinh@gmail.com` là Quản trị cao nhất và là **tài khoản duy nhất được phân quyền**; tài khoản khác không được xem trang phân quyền.

### Nguyên tắc

1. **Chặn ở máy chủ, không chỉ ẩn nút.** Mỗi API kiểm tra quyền; giao diện ẩn mục không có quyền để đỡ rối, nhưng ẩn không thay cho chặn.
2. **Quản trị cao nhất xác định bằng email cấu hình**, không chỉ bằng vai trò `admin`: biến môi trường `SUPER_ADMIN_EMAIL`; bỏ trống thì mặc định `gocdansinh@gmail.com` (đổi so với đề xuất ban đầu "thiếu biến thì không ai vào được", để PO không bị khóa khi quên cấu hình Render). Ai có vai trò `admin` trong CSDL mà không đúng email này thì vẫn không vào được trang phân quyền. Không ai, kể cả Quản trị, cấp được vai trò `admin` cho tài khoản khác qua giao diện.
3. **Quản trị không duyệt nội dung.** Tài khoản Quản trị chỉ giữ vai trò `admin`; muốn duyệt phải được cấp thêm vai trò như mọi người (đúng dòng "Admin duyệt, công bố" đã đề xuất ở CLAUDE.md mục 6). Ngoại lệ duy nhất: gỡ công bố khẩn cấp, có ghi lý do.
4. **Mỗi người một vai trò chính** để giữ nguyên tắc "không ai duyệt bài mình nhập". Hệ thống cảnh báo khi một tài khoản vừa có vai trò nhập vừa có vai trò duyệt.
5. **Mọi thay đổi quyền đều ghi nhật ký**: ai đổi, đổi cho ai, từ vai trò gì sang vai trò gì, lúc nào, lý do.

### 9 mục menu và ai thấy (giữ cấu trúc đã chốt 19/12)

✔ = dùng đầy đủ · 👁 = chỉ xem · trống = không thấy mục này trên menu và API trả 403.

| # | Mục | Bước | Biên tập viên (TV-A) | Kiểm duyệt viên (TV-B) | Người phê duyệt (TV-C) | Quản trị (PO) |
|---|---|---|---|---|---|---|
| 1 | Tổng quan: "việc của tôi", số bài chờ ở từng bước, bài sắp hết hạn rà soát | — | ✔ | ✔ | ✔ | ✔ |
| 2 | Kho tri thức: danh sách, tìm, lọc, xem lịch sử phiên bản | — | ✔ (sửa bài của mình) | 👁 | 👁 | 👁 |
| 3 | Tiếp nhận & nguồn: nhập tài liệu, đối chiếu bản gốc, gắn bằng chứng | 1 | ✔ | | | 👁 |
| 4 | Kiểm duyệt & công bố: kết quả kiểm tra tự động, phân loại rủi ro, hàng chờ theo vai trò | 2, 3, 4 | Gửi duyệt, xem bài bị trả lại | Xác minh bài rủi ro cao, trả lại | Công bố, trả lại | 👁 |
| 5 | Hiệu lực & hậu kiểm: phiếu rà soát, quan hệ văn bản, gỡ công bố | 5 | Đề xuất gỡ | Rà soát, đề xuất gỡ | Gỡ công bố, hoàn tác | Gỡ khẩn cấp |
| 6 | AI & phản hồi (đổi tên từ "Quản lý RAG"): tài liệu AI đang dùng, tài liệu bị loại vì hết hiệu lực | — | 👁 | 👁 | 👁 | ✔ (đồng bộ lại) |
| 7 | Phản hồi người dùng: góp ý, câu AI trả lời sai | — | 👁 | ✔ (xử lý) | 👁 | ✔ |
| 8 | **Tài khoản & phân quyền** | — | | | | **✔ chỉ `gocdansinh@gmail.com`** |
| 9 | Quản lý hệ thống: danh mục, lĩnh vực, nhật ký hệ thống | — | | | | ✔ |

### Chức năng của Quản trị (`gocdansinh@gmail.com`)

**Mục 8 — Tài khoản & phân quyền**
- Danh sách tài khoản: tìm theo email, lọc theo vai trò và trạng thái; cột "lần đăng nhập cuối".
- Gán vai trò Biên tập viên, Kiểm duyệt viên, Người phê duyệt; bắt buộc ghi lý do; cảnh báo khi một người giữ hai vai trò xung đột.
- Khóa / mở khóa tài khoản; đăng xuất tài khoản khỏi mọi thiết bị (thu hồi phiên).
- Không có nút cấp `admin`. Không tự gỡ quyền của chính mình (mã đã có).
- Lịch sử phân quyền: bảng ai đổi quyền của ai, khi nào, lý do.

**Mục 9 — Quản lý hệ thống**
- Bật / tắt danh mục, lĩnh vực.
- Nhật ký hệ thống: mọi thao tác duyệt, công bố, gỡ, đổi quyền; lọc theo người và ngày; xuất CSV cho báo cáo.
- Tình trạng hệ thống: kết nối CSDL, AI (Groq) có hoạt động không, lần sao lưu gần nhất (nhập tay), lần tính lại hiệu lực gần nhất.

**Mục 5, 6 — quyền riêng của Quản trị:** gỡ công bố khẩn cấp (bắt buộc lý do, có "Khôi phục công bố" trong vòng 1 phút); đồng bộ lại dữ liệu AI.

### Hiện trạng mã so với thiết kế (đọc mã ngày 21/12/2026, chưa thử trên web thật)

| # | Chưa khớp | Chỗ trong mã | Hậu quả |
|---|---|---|---|
| 1 | Xem danh sách tài khoản không kiểm tra quyền Quản trị | `listUsers` trong `src/admin/admin-management.service.ts` (API `GET /api/admin/users`) | Mọi nhân sự xem được email và vai trò của tất cả tài khoản |
| 2 | Tổng quan hệ thống và nhật ký không kiểm tra quyền Quản trị | `systemOverview` (API `GET /api/admin/system/overview`) | Mọi nhân sự xem được nhật ký |
| 3 | Quyền Quản trị chỉ xét vai trò `admin`, không xét email; Quản trị cấp được `admin` cho người khác | `requireAdmin`, `updateUserRoles` | Có thể xuất hiện Quản trị thứ hai |
| 4 | `gocdansinh@gmail.com` đang được cấp đủ 5 vai trò | `db/postgres/13_grant_admin_role.sql` | Một người làm được cả nhập, kiểm duyệt, công bố (chỉ bị chặn duyệt bài do chính mình nhập) |
| 5 | `admin` nằm trong nhóm được nhập, kiểm duyệt, công bố | `WRITERS`, `REVIEWERS`, `PUBLISHERS` trong `src/admin/workflow.service.ts` | Trái nguyên tắc 3 |
| 6 | Đổi quyền không ghi nhật ký | `updateUserRoles` chỉ xóa rồi thêm `user_role` | Không truy vết được ai cấp quyền |
| 7 | Vai trò nào cũng thấy đủ 9 mục menu | `public/admin.html`, `public/js/gds-admin.js` (chỉ ẩn nút sửa trong mục 8) | Dễ nhầm, lộ giao diện mục không có quyền |
| 8 | Đồng bộ AI cho phép cả Kiểm duyệt viên và Người phê duyệt | `OPERATORS` trong `src/admin/admin-diagnostics.service.ts` | Khác đề xuất "chỉ Admin" |

Các lỗi nút duyệt và CSDL ở CLAUDE.md mục 6 (thiếu `reason`, `classified_by`, `undo_withdraw`...) đã sửa tối 21/12/2026, xem mục "Sửa nút duyệt và CSDL" ngay dưới.

### Sửa nút duyệt và CSDL (21/12/2026 tối, đã kiểm thử, chưa lên web thật)

Luồng một bài mới sau khi sửa, đúng từng nút trên trang:

1. **Biên tập viên** nhập ở "Tiếp nhận": thêm ô Phạm vi áp dụng; thủ tục có Các bước (mỗi dòng một bước) và Cơ quan tiếp nhận; quyền lợi có Điều kiện hưởng; lừa đảo có Dấu hiệu nhận biết. URL nguồn tự thành chứng cứ "cần xác minh" (mức tin cậy 1 nếu là `*.gov.vn`, `chinhphu.vn`, `vbpl.vn`). Quan hệ thay thế/bãi bỏ chỉ vào bảng chờ `pending_document_relation`.
2. Mở bài, bấm **Kiểm tra tự động & phân loại rủi ro**: chạy `usp_run_auto_check` trên dữ liệu đã lưu, cộng kiểm tra đủ dữ liệu để duyệt, rồi ghi mức rủi ro kèm `classified_by`. Sửa nội dung hoặc nguồn thì kết quả cũ bị xóa, phải kiểm tra lại.
3. **Gửi kiểm duyệt**: hộp thoại bắt nhập ghi chú ≥ 15 ký tự; máy chủ chặn nếu chưa kiểm tra, kiểm tra "chưa đạt" hoặc còn thiếu dữ liệu.
4. **Kiểm duyệt viên** thấy danh sách nguồn, bấm **Đối chiếu nguồn này** (mở link, tích xác nhận, ghi chú ≥ 20 ký tự). Nút Phê duyệt chỉ bật khi mọi nguồn đã đối chiếu; cần biên bản ≥ 30 ký tự và 2 ô xác nhận.
5. **Người phê duyệt** bấm **Công bố**: lý do ≥ 30 ký tự, 2 ô xác nhận, gõ `CONG_BO`. Lúc này văn bản căn cứ mới được công bố theo, quan hệ chờ được ghi thật và CSDL tính lại hiệu lực văn bản cũ.

Phiếu rà soát hiệu lực bài đã công bố: ngày nhập được ghi vào văn bản căn cứ (không sửa nội dung đã khóa), kết quả ghi bằng `usp_record_post_review`; "Còn hiệu lực" hẹn lại sau 180 ngày, kết luận khác đưa bài vào hàng hậu kiểm ngay. Hiệu lực theo ngày tự tính lại khi máy chủ khởi động và mỗi 6 giờ (`validity-refresh.service.ts`).

Tệp CSDL: `db/postgres/18_sua_quy_trinh_duyet_21122026.sql`, `sql/17_Sua_Quy_Trinh_Duyet.sql`. Kiểm thử: `tools/test-admin-workflow-e2e.mjs` chạy trọn luồng trên bằng chính mã máy chủ trên PGlite (15 bước).

### Luồng duyệt nhanh và Người phê duyệt trả lại (21/12/2026 khuya, đã kiểm thử, chưa lên web thật)

Làm theo bản đặc tả trang quản trị đã sửa cho khớp quy trình của giảng viên (tệp Word SRS của PO, sửa ngày 21/12).

- **Hai hàng chờ** trong mục Quy trình duyệt: "Chờ xác minh (Kiểm duyệt viên)" chỉ có tài liệu rủi ro cao; "Chờ phê duyệt công bố (Người phê duyệt)" gồm tài liệu rủi ro thấp vừa gửi và tài liệu Kiểm duyệt viên đã xác minh. Người chỉ có vai trò Người phê duyệt mở trang thấy ngay hàng chờ của mình.
- **Rủi ro thấp (bước 3 → 4):** Kiểm duyệt viên không xử lý (máy chủ chặn). Người phê duyệt tự bấm **Đối chiếu nguồn này** cho từng nguồn; nút **Phê duyệt công bố** chỉ bật khi mọi nguồn đã đối chiếu. Một lần bấm vừa phê duyệt vừa công bố (cùng một giao dịch). Vẫn chặn người nhập, đối chiếu, gửi duyệt tự công bố.
- **Chuyển sang xác minh:** Người phê duyệt thấy tài liệu bị xếp nhầm rủi ro thấp thì chuyển thành rủi ro cao; tài liệu sang hàng chờ Kiểm duyệt viên. Ghi lịch sử kèm lý do (≥ 15 ký tự).
- **Người phê duyệt trả lại chỉnh sửa** (lý do ≥ 20 ký tự), cả với tài liệu luồng nhanh lẫn bản đã xác minh. Tài liệu về "Cần chỉnh sửa", Biên tập viên sửa tiếp được. Kiểm duyệt viên vẫn trả lại được tài liệu rủi ro cao như cũ.
- **Gỡ công bố:** Người phê duyệt quyết định. Quản trị không có vai trò Người phê duyệt chỉ thấy nút "Gỡ công bố khẩn cấp", phải tích ô xác nhận khẩn cấp; lý do lưu kèm nhãn "[Gỡ khẩn cấp]".
- **Nhãn:** "Đã phê duyệt" đổi thành "Đã xác minh, chờ phê duyệt công bố"; nút của Kiểm duyệt viên đổi thành "Xác minh đạt, chuyển Người phê duyệt".
- **Phân loại rủi ro:** cảnh báo "căn cứ pháp lý chưa được công bố" không còn đẩy tài liệu sang rủi ro cao khi văn bản căn cứ là bản nháp nhập cùng bài (văn bản đó được công bố cùng bài ở bước 4). Căn cứ đã công bố mà hết hiệu lực một phần hoặc chưa xác định hiệu lực thì vẫn là rủi ro cao.

Tệp CSDL (PO chạy sau tệp 17, 18): `db/postgres/19_luong_duyet_nhanh_va_tra_lai_21122026.sql`, `sql/18_Luong_Duyet_Nhanh_Va_Tra_Lai.sql`. Tệp này cho Người phê duyệt duyệt tài liệu luồng nhanh (Kiểm duyệt viên chỉ duyệt luồng xác minh) và cho đổi "đã xác minh" về "cần chỉnh sửa". Tệp này cũng tạo bảng đề xuất gỡ công bố. Chưa chạy tệp này thì nút Phê duyệt công bố luồng nhanh, nút Trả lại của Người phê duyệt và nút Đề xuất gỡ công bố báo lỗi.

- **Đề xuất gỡ công bố (bước 5):** trên bài đang công bố, Biên tập viên và Kiểm duyệt viên có nút "Đề xuất gỡ công bố": chọn lý do (nội dung sai, văn bản hết hiệu lực, link nguồn hỏng, trùng bài khác, khác) và mô tả ≥ 15 ký tự. Bài **vẫn hiển thị** trong lúc chờ; mỗi bài chỉ có một đề xuất đang chờ. Người phê duyệt thấy thẻ đếm "Đề xuất gỡ công bố" ở Tổng quan và tab cùng tên trong Quy trình duyệt; mở bài sẽ thấy đề xuất, rồi bấm "Gỡ công bố" (lý do điền sẵn từ đề xuất, đề xuất tự đóng là "đã gỡ") hoặc "Không gỡ" (bắt ghi lý do ≥ 15 ký tự). Lịch sử bài ghi ai đề xuất, ai quyết định. Bảng mới `withdraw_proposal`.

- **Khôi phục công bố trong vòng 1 phút** (trước là 10 giây): gỡ xong, thanh thông báo có nút "Khôi phục công bố" và đếm ngược 60 giây. Máy chủ kiểm lại thời gian trong CSDL (cho dư 2 giây). Gỡ nhầm một bài có đề xuất gỡ thì khôi phục xong đề xuất quay lại chờ. Quá 1 phút, hoặc đã có phiên bản mới hơn, thì phải tạo phiên bản cập nhật và duyệt lại. Không đổi CSDL.

Kiểm thử: `tools/test-admin-workflow-e2e.mjs` thêm 8 bước (23/23 đạt); `sql/tests/Kiem_Thu_13_Quy_Trinh_5_Buoc.sql` thêm 4 kịch bản (SQL Server 17/17 đạt trên CSDL tạm). Tệp 19 chưa chạy thì gỡ công bố vẫn dùng được bình thường; chỉ nút đề xuất gỡ báo lỗi và thẻ đếm hiện 0.

### Đã làm (21/12/2026, đã kiểm thử, chưa lên web thật)

- `src/auth/super-admin.ts`: `isSuperAdmin` = có vai trò `admin` **và** email trùng `SUPER_ADMIN_EMAIL`.
- API `users*`, `system/*`, `rag/resync` chỉ cho Quản trị cao nhất; `listUsers`, `systemOverview` đã có kiểm tra.
- `updateUserRoles`: từ chối cấp `admin` cho người khác; bắt buộc lý do 10–500 ký tự; cảnh báo khi một người vừa nhập vừa duyệt; ghi bảng `account_admin_log` (cả khóa/mở, thu hồi phiên). Chưa chạy tệp CSDL thì thao tác vẫn lưu, trang báo "chưa ghi được nhật ký".
- `/api/auth/me` trả `canManageUsers`; `gds-admin.js` ẩn mục Tài khoản, Hệ thống, nút đồng bộ AI với người khác; mục Tiếp nhận chỉ cho Biên tập viên (và Quản trị xem); hộp phân quyền có ô lý do, không còn ô cấp Admin cho người khác; trang Hệ thống có bảng "Nhật ký tài khoản & phân quyền". Đổi tên "Quản lý RAG" thành "Dữ liệu AI", nhóm "AI & phản hồi".
- Bỏ `admin` khỏi nhóm nhập, xác minh, công bố (`workflow.service.ts`, `evidence-intake.service.ts`, `media.service.ts`, `admin-diagnostics.service.ts`); gỡ công bố và hoàn tác vẫn cho `admin` (khẩn cấp). Mọi nhân sự xem được phản hồi người dùng; xử lý vẫn là Kiểm duyệt viên và Quản trị.
- CSDL: `db/postgres/17_nhat_ky_tai_khoan_va_quan_tri.sql` và `sql/16_Nhat_Ky_Tai_Khoan_Va_Quan_Tri.sql` tạo bảng nhật ký và gỡ 4 vai trò thừa của `gocdansinh@gmail.com` (chỉ gỡ khi tài khoản có `admin`). Đã chạy 2 lần trên PGlite và trên CSDL tạm SQL Server.
- Kiểm thử: `tools/test-admin-permissions.cjs` 14/14; offline 45/45; PostgreSQL 32 kịch bản + 4 kiểm tra tệp 17; SQL Server 13/13. Chưa thử bằng trình duyệt vì không được chạy máy chủ khi `.env` trỏ vào CSDL thật.
- Còn lại: cột "lần đăng nhập cuối"; xuất nhật ký ra CSV.

### Cách làm (kế hoạch gốc)

1. Thêm `SUPER_ADMIN_EMAIL` vào `.env.example`, `render.yaml`; hàm `isSuperAdmin(actor)` = có vai trò `admin` **và** email trùng biến này (không phân biệt hoa thường). Thiếu biến thì không ai vào được mục 8 (an toàn hơn mở cho mọi admin).
2. Gắn `isSuperAdmin` vào mọi API `users*`, `system/*`, `rag/resync`; `listUsers` và `systemOverview` thêm kiểm tra.
3. `updateUserRoles`: từ chối vai trò `admin`; bắt buộc lý do; ghi nhật ký đổi quyền (bảng mới, cả SQL Server và PostgreSQL).
4. API `/api/auth/me` trả thêm `canManageUsers`; `gds-admin.js` ẩn mục menu theo bảng trên.
5. Bỏ `admin` khỏi `WRITERS`, `REVIEWERS`, `PUBLISHERS`; giữ gỡ khẩn cấp.
6. Tệp SQL mới (cả hai hệ): gỡ 4 vai trò thừa khỏi `gocdansinh@gmail.com`, chỉ giữ `admin`. **PO chạy trên Supabase sau khi sao lưu.**
7. Kiểm thử: mỗi vai trò gọi từng API, đúng 403/200 theo bảng; chạy đủ 3 lệnh kiểm tra.

---

## Phần 1. Hướng dẫn rà soát và xác minh nguồn dữ liệu

> Trước đây là tệp `docs/HUONG_DAN_KIEM_DUYET_NGUON.md`.


Các tệp trong `evidence/review/` chỉ là **ứng viên chứng cứ, chưa được xác minh tính đúng đắn pháp lý**. Việc kiểm tra định dạng, hash SHA-256 hoặc truy xuất HTTP thành công **không phải** là phê duyệt nội dung. Không tự động chuyển `pending_review` sang `accepted`, không công bố `draft` khi thiếu quy trình duyệt.

### Kiểm tra ngoại tuyến (không kết nối SQL)

Tại thư mục dự án:

```powershell
node .\tools\source\collect-sources.cjs --self-test
node .\tools\source\review-evidence.cjs --self-test
node .\tools\source\review-evidence.cjs
```

Kết quả được ghi ở `data/evidence_review_report.json`. Script kiểm tra chứng cứ không tải Internet, không sửa cơ sở dữ liệu và không thay đổi trạng thái xuất bản. Nếu tệp HTML cảnh báo BHXH không vượt kiểm tra nội dung (đồng thời hash của tệp địa phương không khớp báo cáo thu thập cũ), kết quả là `PENDING`; phải mở nguồn chính thức, kiểm tra đoạn tin thật, ngày đăng và tải bản hợp lệ, thay vì sửa trạng thái bằng tay trong JSON.

### Thu thập nguồn bổ sung

`node .\tools\source\collect-sources.cjs` có thể gửi request tới các địa chỉ đã khai báo trong script. Chỉ thực hiện khi có quyền truy cập và điều khoản cho phép. Script ghi nguồn mới dưới `evidence/review/` và tạo `data/source_capture_report.json`. Những tệp tải từ nguồn khác phải được đối chiếu URL và nội dung; không đồng nhất `downloaded` với `verified`.

Lệnh `node .\tools\source\review-evidence.cjs --make-sql` **chỉ có thể tạo** file SQL nhập snapshot chờ duyệt khi 3 nguồn cơ bản đạt kiểm tra định dạng/nội dung sơ bộ. Bản SQL tự sinh có khóa chặn mặc định `@DaDoiChieuNguon=0`; chỉ sau kiểm duyệt thủ công, sao lưu CSDL, đối chiếu SHA và chính xác hóa các điều khoản mới xem xét bỏ khóa trong môi trường phù hợp. Không chạy SQL có khả năng ghi dữ liệu khi chưa hiểu đầy đủ.

### Kiểm tra từ SQL Server và API

- Mở `sql/12_Kiem_Tra_Nguon_Du_Lieu_READ_ONLY.sql` bằng SSMS và chạy trên đúng CSDL `GocDanSinh`. Đây là truy vấn chỉ đọc.
- Khi backend đang chạy, dùng `node .\tools\test-source-readiness-http.cjs` hoặc `KIEM_TRA_NGUON_HTTP.cmd`.
- Kết quả `PENDING` chứng tỏ thiếu chứng cứ đã xuất bản hoặc thiếu xác minh; **không tự động sửa bằng cách công bố bản nháp**.
- Đối chiếu lần lượt ba mảng LEGAL (quyền lợi), ADMIN (thủ tục có thể khác địa phương), SCAM (cảnh báo nguy cơ OTP/chuyển tiền).

Chi tiết chạy toàn dự án xem [README](../README.md).

### Tệp PDF thay thế cho nguồn cảnh báo SCAM2

Tệp `evidence/review/canh_bao_mao_danh_bhxh_2025_v2.pdf` được giữ dưới dạng **ứng viên**.
`data/evidence_manual_candidates.json` ghi URL nguồn, SHA-256 dự kiến và cách lưu
`browser_print_pdf`; không sửa/xóa `data/source_capture_report.json` và HTML cũ.

Chạy `node .\tools\source\review-evidence.cjs` để kiểm tra 3 ứng viên.
Kết quả `CANDIDATE_NOT_VERIFIED` hay `candidate=3/3` **KHÔNG** cho phép đánh dấu `accepted`,
chạy SQL nhập snapshot hoặc phát hành. PDF hiện chỉ có một trang, không có lớp văn bản
và có thể thiếu danh bạ liên hệ ở cuối bài. Người kiểm duyệt phải xem toàn văn URL gốc,
đối chiếu tiêu đề, ngày đăng, các đoạn nội dung, danh sách liên hệ và tính đầy đủ
của bản lưu. Nếu chưa đủ, tiếp tục đánh dấu `PENDING` về nội dung và lưu lại
chứng cứ đầy đủ trước khi chuyển sang quy trình kiểm duyệt.

---

## Phần 2. Góc Dân Sinh — Tạo đủ tài khoản nhân sự một lần

> Trước đây là tệp `docs/TAO_TAI_KHOAN_NHAN_SU_MOT_LAN.md`.


### Phân công tối thiểu
- **Admin**: quản lý hệ thống; đã có nên KHÔNG tạo mới.
- **Editor** (hoặc author hiện có): chỉnh sửa và gửi duyệt; chỉ tạo nếu cần người biên tập riêng.
- **Reviewer**: xác minh chứng cứ, phê duyệt; tài khoản user #6 đã có nên KHÔNG tạo lại nếu đang hoạt động.
- **Publisher**: phát hành bài đã được phê duyệt; tạo một tài khoản mới nếu chưa có.
- **Người dân (user)**: tự đăng ký; không tạo tài khoản hàng loạt.

**Quan trọng:** Việc tạo ba tài khoản do cùng một người điều khiển không đáp ứng yêu cầu kiểm duyệt độc lập. Người biên tập, kiểm duyệt, công bố phải là những người khác nhau trong thực tế.

### Quy trình một lần
1. Backup SQL Server `GocDanSinh` và thư mục dự án. Copy nội dung ZIP vào `D:\trường\Đồ án\GocDanSinh`.
2. Mở SSMS chạy `sql/Kiem_Tra_VaiTro_TaiKhoan_READ_ONLY.sql`. Tự kiểm tra các tài khoản đang có. Không đăng kết quả chứa email riêng lên mạng.
3. Mở Windows PowerShell tại thư mục gốc, chạy:
   ```powershell
   powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\tools\accounts\generate-staff-accounts.ps1"
   ```
4. Script mặc định **bỏ qua Editor**, **bỏ qua Reviewer #6**, **tạo Publisher**. Nếu người biên tập riêng chưa có, trả lời Y cho Editor; nếu đã có một Reviewer thật đang hoạt động thì KHÔNG tạo Reviewer mới.
5. Mỗi tài khoản mới cần tên thật, email mới và mật khẩu riêng >=12 ký tự. Mật khẩu ẩn khi nhập, được băm `scrypt` trên máy, sinh salt 32 byte, hash 64 byte, N=16384/r=8/p=1.
6. SSMS mở `sql/Tao_Tai_Khoan_Nhan_Su_Tam.sql`. Chạy lần 1 với `DECLARE @Apply BIT = 0` -> `PREVIEW_WILL_ROLLBACK`; xác minh nhân sự/vai trò/email. Sau backup SQL, chạy lần 2 với `@Apply=1` -> `APPLIED`.
7. Chạy lại `sql/Kiem_Tra_VaiTro_TaiKhoan_READ_ONLY.sql`, xác nhận đúng vai trò. Đăng nhập thử từng người tại `http://127.0.0.1:3001/login.html`.
8. **Xóa** `sql/Tao_Tai_Khoan_Nhan_Su_Tam.sql` trên máy sau khi đã xong; file chứa hash/salt nhạy cảm. Không gửi mật khẩu hoặc file SQL tạm vào ChatGPT. Lưu thông tin đăng nhập riêng trong trình quản lý mật khẩu của từng người.

### An toàn
- Mặc định không tạo tài khoản trùng và không sửa tài khoản đang có. Nếu email đã có trong SQL: toàn bộ transaction bị hủy (không cấp quyền ngầm).
- Không cấp `admin` cho mọi tài khoản. Bộ tạo chỉ cấp duy nhất 1 trong 3 vai trò editor/reviewer/publisher cho mỗi tài khoản mới.
- Không sửa `source_verification`, `knowledge_version` hoặc thực hiện `publish` trong bộ tạo.
- Chế độ `@Apply=0` là transaction xem trước, rollback toàn bộ.
- Nếu muốn cấp một vai trò cho **tài khoản đã đăng ký**, sử dụng `sql/05_GocDanSinh_TuyChon_CapVaiTroNhanSu.sql` có sẵn (sau khi kiểm tra danh tính), không tạo thêm email để tránh trùng.

### Sau khi cài
Bài BHXH #4 đã **approved**; Publisher độc lập mở `admin.html` để kiểm tra lại nội dung/phạm vi chứng cứ, nhập xác nhận phát hành bắt buộc `CONG_BO` và ghi biên bản. Nếu backend từ chối, giữ nguyên dữ liệu và cung cấp lỗi để xác minh nguyên nhân. Sau khi công bố, kiểm tra `/api/content?domain=SCAM`, tìm kiếm và trợ lý AI.

---

## Phần 3. Góc Dân Sinh - Tạo tài khoản Reviewer bằng SQL (đăng nhập được thật)

> Trước đây là tệp `docs/HUONG_DAN_TAO_REVIEWER.md`.


### Vì sao có hai bước?
Ứng dụng NestJS sử dụng mật khẩu băm `scrypt` với salt ngẫu nhiên 32 byte và hash 64 byte (N=16384, r=8, p=1). SQL Server không có hàm scrypt tương thích tích hợp. Vì vậy công cụ Node.js trên máy người dùng chỉ sinh salt/hash, sau đó một file T-SQL sẽ tạo `app_user`, `auth_credential`, `user_role` cùng trong một transaction. Không lưu mật khẩu rõ.

### Cài và dùng
1. Sao lưu database `GocDanSinh`. Giải nén `tools/reviewer/...` vào đúng thư mục dự án. Không thay thế file cũ.
2. Mở Windows PowerShell dưới quyền người dùng bình thường:
   ```powershell
   Set-Location -LiteralPath "D:\trường\Đồ án\GocDanSinh"
   powershell.exe -NoProfile -File ".\tools\reviewer\generate-reviewer.ps1"
   ```
3. Nhập tên thật, email riêng và mật khẩu đủ 12 ký tự của người kiểm duyệt **khác người tạo/gửi duyệt bản #4**. Không gửi mật khẩu vào chat. Không mượn danh một người khác chỉ để vượt kiểm duyệt.
4. Mở `sql\Tao_Tai_Khoan_Reviewer_Tam.sql` bằng SSMS; giữ `@Apply BIT = 0` và chạy F5. Kết quả hiển thị `PREVIEW_WILL_ROLLBACK`.
5. Kiểm tra email và tên ở Results; sau khi đã sao lưu database, đổi thành `@Apply BIT = 1` rồi F5. Kết quả `WILL_COMMIT`, thông báo `APPLIED`. Không chạy lại bản tạo tài khoản này sau khi COMMIT.
6. Kiểm tra bằng SQL chỉ đọc:
   ```sql
   USE [GocDanSinh];
   SELECT u.id,u.display_name,u.email,u.account_status,
          r.role_code, DATALENGTH(c.password_salt) AS salt_bytes,
          DATALENGTH(c.password_hash) AS hash_bytes
   FROM dbo.app_user u
   JOIN dbo.auth_credential c ON c.user_id=u.id
   JOIN dbo.user_role ur ON ur.user_id=u.id
   JOIN dbo.[role] r ON r.id=ur.role_id
   WHERE u.email=N'EMAIL_REVIEWER_VUA_NHAP';
   ```
   Mong đợi: `reviewer`, `active`, 32, 64.
7. Đăng xuất tài khoản biên tập, đăng nhập reviewer tại `http://127.0.0.1:3001/login.html` với email/mật khẩu vừa nhập.
8. Xóa file tạm `sql\Tao_Tai_Khoan_Reviewer_Tam.sql` khỏi máy, giữ email và mật khẩu trong quản lý mật khẩu của chính reviewer.

### An toàn
- Reviewer chỉ có role `reviewer`; không được cấp `publisher` hoặc `admin`.
- Không cấp quyền cho cùng cá nhân tạo/gửi duyệt với tài khoản khác. Đây phải là một **người kiểm duyệt độc lập thực sự**.
- Reviewer cần đối chiếu snapshot #10 với tài liệu BHXH gốc và quyết định xác minh trước khi phê duyệt. Không tự động `accepted`, `approved`, hay `published`.
- Để công bố cần **một tài khoản publisher độc lập thứ ba**.
