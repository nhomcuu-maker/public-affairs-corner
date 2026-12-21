# Dữ liệu, nạp tài liệu và đồng bộ nguồn

Gom các hướng dẫn nạp thư viện, nạp hàng loạt, suy diễn AI khi nhập, đồng bộ RSS Công báo và kiến trúc dữ liệu địa phương. Mỗi phần là một tệp cũ, giữ nguyên nội dung.

## Mục lục

1. [Phần 1. Thư viện PDF tham khảo – Góc Dân Sinh](#phần-1-thư-viện-pdf-tham-khảo--góc-dân-sinh)
2. [Phần 2. Goc Dan Sinh: batched local evidence and RSS inbox intake](#phần-2-goc-dan-sinh-batched-local-evidence-and-rss-inbox-intake)
3. [Phần 3. Góc Dân Sinh – bản sửa suy diễn AI & tự động nhập nguồn hiện có](#phần-3-góc-dân-sinh--bản-sửa-suy-diễn-ai--tự-động-nhập-nguồn-hiện-có)
4. [Phần 4. Đồng bộ RSS Công báo Chính phủ – hàng chờ kiểm duyệt](#phần-4-đồng-bộ-rss-công-báo-chính-phủ--hàng-chờ-kiểm-duyệt)
5. [Phần 5. Góc Dân Sinh — Đồng bộ RSS Công báo lúc 08:00 mỗi ngày (Windows)](#phần-5-góc-dân-sinh--đồng-bộ-rss-công-báo-lúc-0800-mỗi-ngày-windows)
6. [Phần 6. Góc Dân Sinh — kiến trúc dữ liệu 34 tỉnh/thành phố](#phần-6-góc-dân-sinh--kiến-trúc-dữ-liệu-34-tỉnhthành-phố)
7. [Phần 7. Phương án phát triển AI từ nguồn chính thống (21/12/2026)](#phần-7-phương-án-phát-triển-ai-từ-nguồn-chính-thống-21122026)

---
## Phần 1. Thư viện PDF tham khảo – Góc Dân Sinh

> Trước đây là tệp `docs/HUONG_DAN_NAP_THU_VIEN.md`.


### Chức năng
Bản vá tạo một kho PDF tham khảo đọc được ngay, độc lập với bảng `knowledge_version` và quy trình phê duyệt. Hai trang `phap-luat-quyen-loi.html` và `thu-tuc-hanh-chinh.html` có vùng tìm kiếm và mở PDF ở gần cuối trang. Trang `/thu-vien.html` hiển thị toàn bộ.

Đã đóng gói **9 PDF** thực tế từ kho `evidence/` đã có tại thời điểm tạo bản vá. Các tài liệu này mang nhãn **CHƯA ĐƯỢC KIỂM DUYỆT**, không được coi là tư vấn luật được xác minh, không tự động trở thành bài viết đã công bố. Một số mã tài liệu có thể cần kiểm tra lại cơ quan ban hành, hiệu lực và phạm vi áp dụng.

### Cài đặt
1. Sao lưu thư mục dự án. Giải nén ZIP vào thư mục gốc dự án `D:\trường\Đồ án\GocDanSinh`.
2. Giữ nguyên cấu trúc `public/library-files/`, `public/library-catalog.json`, `public/js/gds-library.js`, `tools/library/import-local.cjs`.
3. Chạy `node tools/library/test-library.cjs`.
4. Chạy `npm run dev` (hoặc công cụ khởi động Ollama trước đó), mở `http://127.0.0.1:3001/thu-vien.html` và `http://127.0.0.1:3001/thu-tuc-hanh-chinh.html`.

### Tự cập nhật khi thêm PDF
Đặt PDF không chứa thông tin riêng tư vào `evidence/legal/` (pháp luật), `evidence/new/` (pháp luật) hoặc `evidence/thu-tuc/` (thủ tục). Đối với `evidence/review/`, chỉ hai tên tài liệu đã liệt kê sẵn được cho vào thư viện tham khảo để tránh công khai các chứng cứ nhạy cảm. Chạy:

`node tools/library/import-local.cjs`

Sau đó làm mới trang. Nếu đã cài `pdftotext` vào `PATH`, chương trình trích xuất chữ để tìm kiếm; nếu không, PDF vẫn được liệt kê theo tên nhưng không tìm được toàn văn. Có thể cài Poppler for Windows để có `pdftotext`. Các PDF scan ảnh cũng cần xử lý OCR riêng, không thể tự trích chữ.

**CẢNH BÁO:** các tệp trong `public/library-files/` có thể được mọi người truy cập khi website được đưa lên Internet. Chỉ đưa tài liệu được phép công khai vào các thư mục nhập. Công cụ không tải văn bản trực tiếp từ nguồn Internet và chưa tự thu thập tất cả thủ tục 34 tỉnh. Nó không tự thay đổi SQL, phê duyệt hay gán hiệu lực văn bản.

### Vì sao trước đây các nút không có bài?
API `/api/content` và `/api/procedures` chỉ hiển thị bài đã xác minh, phê duyệt và công bố. Trước đó mới có 1 bài BHXH được công bố. Tải 50 metadata RSS không sinh ra bài hướng dẫn. Thư viện mới giải quyết vấn đề **đọc tài liệu có sẵn ngay**, còn quy trình biên tập nội dung từ PDF thành bài hướng dẫn cần được hoàn thiện riêng.

---

## Phần 2. Goc Dan Sinh: batched local evidence and RSS inbox intake

> Trước đây là tệp `docs/NAP_DU_LIEU_HANG_LOAT.md`.


Purpose: one-run STAGING ONLY. It does not publish unreviewed laws, procedures or warnings.

Current known dataset: three source PDF candidates in `evidence/review/`, local JSON RSS metadata in `data/source_sync/congbao-pending.json`. The one published BHXH article must not be modified. The 34 provinces are a catalog, not 34 sets of verified procedures.

1. Backup SQL Server database GocDanSinh and project directory.
2. Extract this patch into project root. Keep `.env` and all existing data, docs and SQL tables.
3. Check `node tools/bulk/test-bulk-stage.cjs`.
4. Run `node tools/bulk/stage-all-existing.cjs --preview`. It validates local hashes without DB access.
5. Only after confirming backups, run PowerShell:
   `$env:GDS_BULK_STAGE_ACK = 'PENDING_ONLY_CONFIRMED'`
   `node tools/bulk/stage-all-existing.cjs --apply`
6. Then run `node tools/bulk/stage-all-existing.cjs --audit` (SQL read-only).

Behavior:
- Local evidence files: verifies expected SHA256 and PDF signatures before ANY database writes.
- Finds the latest `draft` or `rejected` version for each known business code; skips `approved` and `published` versions.
- Matches the official URL to an existing source candidate; never fabricates a source.
- Reuses existing `file_asset`, `source_snapshot`, and `knowledge_version_source` records; local evidence is committed in one SQL transaction.
- RSS: calls existing pending-only importer after local evidence commit; if this fails, rerun after fixing, since all steps are idempotent.
- Never writes `source_verification`, `editorial_status`, approval or publication fields.
- To stage new materials, they first need reliable local files and a suitable evidence manifest and candidate source relation. This command does not fetch all laws or 34-province procedures from the Internet.

Risks and caveats:
- No live SQL tests were run here. Confirm changes on the Windows machine before using in production.
- `--apply` can partly succeed (local evidence committed; RSS import later fails). Use `--audit` and rerun safely rather than altering historical snapshots.
- PDF hash integrity is not verification of the official document or legal applicability.
- Do not use a separate login to impersonate an independent reviewer or publisher.

---

## Phần 3. Góc Dân Sinh – bản sửa suy diễn AI & tự động nhập nguồn hiện có

> Trước đây là tệp `docs/AI_LUA_DAO_VA_NAP_DU_LIEU.md`.


### Bản sửa này làm được gì?
- Không gán tình huống lừa mất tiền nói chung vào BHXH chỉ vì bài BHXH đã công bố.
- Với câu hỏi thiếu bối cảnh, chatbot **hỏi diễn biến, kênh liên lạc, thời điểm** và đưa hướng dẫn an toàn cơ bản; không có nguồn/citation gán sai.
- Nếu nêu rõ BHXH, AI vẫn có thể truy xuất bài BHXH; nếu nêu tuyển dụng hoặc Facebook sẽ không gán nhầm nguồn BHXH.
- Nội dung cuộc trò chuyện gần đây chỉ được giữ ở **RAM trình duyệt**, tối đa 3 câu của người dùng; không lưu localStorage, không tự đưa vào DB.
- Một lệnh kiểm tra và nạp lại **các nguồn đã biết** trong dự án, chống trùng.

### Cài đặt
1. Sao lưu dự án Windows và database SQL Server.
2. Giải nén ZIP vào `D:\\trường\\Đồ án\\GocDanSinh`, cho phép ghi đè các file trùng.
3. Tắt NestJS hiện tại, mở PowerShell trong thư mục gốc và chạy:

```powershell
node tools/test-ai-intent.cjs
npm run build
npm run test:offline
node tools/bulk/upload-all-available.cjs --audit
powershell -ExecutionPolicy Bypass -File '.\tools\ai\start-gds.ps1' -Provider Ollama
```

Nạp lại tất cả nguồn địa phương có trong **manifest đã chuẩn bị** và 50 metadata Công báo (nếu có nguồn mới):

```powershell
# Chỉ chạy sau khi đã sao lưu SQL Server
node tools/bulk/upload-all-available.cjs --apply --backup-confirmed
```

### Kiểm tra hành vi
1. "Tôi bị lừa chuyển khoản 2 triệu, giờ sao?" → hỏi tình huống, chỉ dẫn ngân hàng, KHÔNG nhắc BHXH.
2. "Tôi có nói gì liên quan đến BHXH đâu?" → thừa nhận nhầm, hỏi chi tiết.
3. "Có người giả danh BHXH gọi đòi mã OTP" → có thể gợi ra nguồn BHXH đã công bố.
4. "Tôi bị lừa tuyển dụng việc nhẹ lương cao" → KHÔNG đính kèm nguồn BHXH.
5. "Qua Facebook" sau câu bị lừa → tiếp tục hỏi chi tiết thay vì tự suy đoán.

### Giới hạn minh bạch
- Không có cơ sở để nói đã **upload tất cả dữ liệu pháp luật Việt Nam**: theo audit gần đây, dự án mới có 2 chứng cứ thất nghiệp, 1 bài SCAM đã công bố, 50 metadata RSS chưa kiểm chứng và các dữ liệu mồi khác.
- `upload-all-available.cjs` chỉ nhập đúng file/nguồn đã có và đã đăng ký; không tải một kho văn bản toàn quốc từ Internet, không tự sinh bài, không tự công bố.
- Không phải fine-tune/training `llama3.2:3b`: giải pháp là **sửa ý định câu hỏi, lọc nguồn và truy xuất đúng dữ liệu (RAG)**. Chất lượng phải kiểm chứng thêm trên Windows + Ollama + SQL thật.
- Dữ liệu pháp luật chưa được kiểm chứng chỉ dùng nội bộ có đăng nhập; không tự thay đổi workflow Admin, không sửa dữ liệu nguồn trong SQL.

### Bộ dữ liệu huấn luyện ý định v0.2 (19/12/2026)

**Dùng để làm gì:** dạy mô hình nhỏ nhận ra người dân đang hỏi quyền lợi (LEGAL), thủ tục (ADMIN), lừa đảo (SCAM), chưa rõ ý (CLARIFY) hay ngoài phạm vi (OUT_OF_SCOPE). Mô hình này **không chứa kiến thức pháp luật** và không viết câu trả lời; nội dung trả lời vẫn lấy từ tài liệu đã duyệt.

| Tệp trong `data/training/` | Nội dung |
|---|---|
| `v0.2/huan-luyen-*.txt` | 701 câu đời thường, 57 nhóm chủ đề. Đây là nơi thêm câu mới |
| `v0.2/kiem-tra-doc-lap.txt` | 95 câu kiểm tra, viết trước dữ liệu huấn luyện. Nhóm lỗi đã được xem khi bổ sung dữ liệu |
| `v0.2/kiem-tra-mu-lan-2.txt` | 58 câu kiểm tra mù, chấm sau khi chốt dữ liệu. Dùng số này khi báo cáo |
| `v0.2/tinh-huong.json` | 24 tình huống hội thoại, gồm nhiều lượt, khẩn cấp và chèn lệnh |
| `intent-dataset-v0.2.json`, `intent-model.json` | Tệp sinh tự động, không sửa tay |

**Kết quả** (kho tài liệu rỗng, chỉ đo việc hiểu câu hỏi):

| Chỉ số | Trước (v0.1) | Sau (v0.2) |
|---|---|---|
| Bộ mù: đoán đúng nhãn | 39,7% (23/58) | 74,1% (43/58) |
| Bộ mù: đưa đúng luồng xử lý | 46,6% (27/58) | 70,7% (41/58) |
| Bộ mù, riêng lừa đảo: đúng luồng | 25,0% (3/12) | 50,0% (6/12) |
| Bộ độc lập: đưa đúng luồng | 64,2% (61/95) | 93,7% (89/95) |
| Tình huống hội thoại đạt | 17/24 | 24/24 (3 tình huống chuyển tiền đạt nhờ sửa luật, không phải nhờ mô hình) |

**Thêm dữ liệu:** mở tệp `huan-luyen-*.txt` phù hợp, thêm mỗi dòng một câu dưới nhóm `@ NHÃN MÃ | mô tả`, rồi chạy:

```powershell
npm run ai:huan-luyen
npm run ai:danh-gia
npm run test:tinh-huong
```

Lệnh đầu tự dừng nếu có câu trùng, câu giống bộ kiểm tra, hoặc câu chứa số điện thoại, số giấy tờ, email. Chỉ dùng câu hỏi thật khi người hỏi đã đồng ý và đã bỏ thông tin cá nhân.

**Giới hạn:** câu huấn luyện và câu kiểm tra đều do AI (Claude) soạn, chưa phải câu hỏi thật của người dân; bộ mù chỉ có 58 câu nên sai số còn lớn. Cần thay dần bằng câu hỏi thật từ khảo sát và có người thật gán nhãn. Muốn có số không thiên lệch cho lần sau thì phải viết bộ mù mới.

---

## Phần 4. Đồng bộ RSS Công báo Chính phủ – hàng chờ kiểm duyệt

> Trước đây là tệp `docs/DONG_BO_CONG_BAO_CHINH_PHU.md`.


### Trạng thái
- Đã lập trình bộ nhận RSS *Văn bản mới đăng* của Công báo Chính phủ: `https://congbao.chinhphu.vn/cac-van-ban-moi-ban-hanh.rss`.
- Chỉ thu thập metadata (tiêu đề, link, ngày đăng, mô tả ngắn), không tải lại toàn bộ văn bản pháp luật.
- Chống trùng theo SHA-256 của URL, phát hiện thay đổi metadata theo SHA-256 của các trường dữ liệu.
- Chỉ chấp nhận liên kết chính tên miền `congbao.chinhphu.vn`, nâng cấp liên kết HTTP trong RSS thành HTTPS.
- Dữ liệu thu thập **luôn `PENDING_REVIEW`**, không tự động đưa vào `source_verification`, `knowledge_version_source` hoặc trạng thái `published`.
- Chưa kiểm thử được kết nối tới RSS thật trong môi trường biên soạn này; cần chạy trên Windows có Internet.

### Điều kiện nguồn – đọc trước khi bật
Trang chính thức `https://congbao.chinhphu.vn/rss.htm` ghi rõ RSS được cung cấp miễn phí cho cá nhân và tổ chức phi lợi nhuận; yêu cầu người sử dụng cung cấp thông tin cần thiết và ghi rõ nguồn khi phát hành lại. Nếu website hoạt động thương mại hoặc định dùng dữ liệu ngoài các điều kiện cho phép, hãy liên hệ bên cung cấp để xin phép trước. Việc mở trang công khai không đồng nghĩa cấp phép thu thập, sao chép hoặc phân phối lại vô điều kiện.

### Trên máy Windows: kiểm thử KHÔNG truy cập Internet
Đứng tại `D:\\trường\\Đồ án\\GocDanSinh`:

```powershell
npm run test:source-sync
```

### Kết nối RSS thật (chỉ sau khi đã xác nhận điều kiện sử dụng)
PowerShell, tại thư mục dự án:

```powershell
$env:GDS_OFFICIAL_RSS_PERMISSION_ACK = 'TERMS_REVIEWED_AND_PERMITTED'
npm run source:rss-preview
```

Lệnh trên chỉ tải RSS về bộ nhớ, hiển thị thống kê, **không lưu**. Nếu thành công và nguồn phù hợp, thực hiện:

```powershell
npm run source:rss-collect
```

Lệnh này lưu tệp metadata chờ duyệt ở `data/source_sync/congbao-pending.json` cùng nhật ký ở `data/source_sync/congbao-run-log.jsonl`. Không ghi SQL. Nếu chạy lại, các mục đã có sẽ không nhân đôi.

### Tùy chọn đồng bộ metadata vào SQL Server
Sao lưu database rồi chạy trong SSMS: `sql/Nguon_CongBao_Hang_Cho_KiemDuyet.sql` ở chế độ `@Apply=0` trước (transaction ROLLBACK). Kiểm tra, sau đó đổi `@Apply=1` và chạy lại. Việc này chỉ tạo hai bảng `official_feed_entry` và `official_feed_snapshot` dành cho dữ liệu **đang chờ**.

Kiểm tra bản ghi chờ nhập SQL mà không truy cập SQL Server:

```powershell
npm run source:rss-db-preview
```

Khi thực sự cần ghi metadata vào các bảng hàng chờ mới:

```powershell
$env:GDS_OFFICIAL_RSS_DB_IMPORT = 'PENDING_ONLY_CONFIRMED'
npm run source:rss-db-import
```

Dữ liệu mới không tự biến thành chứng cứ đã xác nhận; phải có người kiểm duyệt độc lập và liên kết snapshot chính thức theo quy trình hiện có. Không chạy các lệnh nhập nguồn này trong `public/` hay tải các file hàng chờ lên web.

### Lên lịch trong Windows (sau khi được phép)
Sử dụng Task Scheduler đặt lịch kiểm tra hợp lý, ví dụ **mỗi ngày một lần**. Mỗi lượt chạy `source:rss-collect`, xem nhật ký và chỉ nhập SQL sau khi xử lý sự cố kiểm tra. Không dùng polling liên tục, không vượt biện pháp chống truy cập của nguồn. Chưa có tác vụ Windows nào được tạo tự động.

### Điều cần kiểm thử trên máy bạn
1. RSS thực sự trả về XML hợp lệ và các link nằm trong tên miền cho phép.
2. Lần đầu trả số lượng `new` lớn hơn 0, lần tiếp theo `new=0` nếu RSS chưa đổi.
3. Tệp JSON và SQL pending không làm nội dung `draft` trở thành `published`.
4. Sao lưu/khôi phục thành công; thông báo khi gặp HTTP 403, 429, 500 hay timeout.

---

## Phần 5. Góc Dân Sinh — Đồng bộ RSS Công báo lúc 08:00 mỗi ngày (Windows)

> Trước đây là tệp `docs/DONG_BO_RSS_WINDOWS_08H.md`.


**Mục tiêu:** đồng bộ metadata của RSS Công báo Chính phủ sang hàng chờ cục bộ rồi nhập SQL Server, chỉ với trạng thái `pending_review`. Không phê duyệt, không xác nhận hiệu lực văn bản và không công bố tự động.

### Phạm vi và điều kiện

- Nguồn: `https://congbao.chinhphu.vn/cac-van-ban-moi-ban-hanh.rss`.
- Điều kiện chính thức: https://congbao.chinhphu.vn/rss.htm. RSS miễn phí cho cá nhân/tổ chức phi lợi nhuận nhưng yêu cầu người sử dụng cung cấp thông tin cần thiết; ghi rõ `congbao.chinhphu.vn` nếu phát hành lại. Đơn vị cung cấp có quyền yêu cầu ngừng sử dụng. Liên hệ công bố: `congbao@chinhphu.vn`.
- Chỉ dùng `-AcknowledgeTerms` **sau khi đã thực hiện phần cung cấp thông tin/đáp ứng yêu cầu với đơn vị cung cấp và xác nhận điều kiện sử dụng**. Cờ này chỉ lưu sự xác nhận của người vận hành, không phải giấy phép được cấp.
- Cần Windows PowerShell 5.1, Node.js, SQL Server và database `GocDanSinh` hoạt động. Hai bảng `official_feed_entry`, `official_feed_snapshot` phải được tạo trước (hiện bạn đã có).
- Task sử dụng **tài khoản Windows hiện tại**, chế độ chỉ chạy khi người dùng đã đăng nhập. Điều này phù hợp với môi trường SQL Server dùng Windows Authentication. Không chọn SYSTEM và không cần quyền Administrator thông thường.
- Windows phải chọn múi giờ `(UTC+07:00) Bangkok, Hanoi, Jakarta` với ID `SE Asia Standard Time` để 08:00 đúng giờ Việt Nam.

### 1. Cài các file

Sao lưu thư mục dự án. Giải nén ZIP vào thư mục gốc `D:\trường\Đồ án\GocDanSinh`; các file mới sẽ nằm trong `tools\source\` và `docs\`. Bản vá **không thay** các file hiện có.

### 2. Tạo task ở trạng thái tắt

Mở **Windows PowerShell 5.1** bằng đúng tài khoản Windows hiện đang kết nối được SQL Server, chạy:

```powershell
Set-Location -LiteralPath 'D:\trường\Đồ án\GocDanSinh'
powershell.exe -NoProfile -ExecutionPolicy Bypass -File '.\tools\source\install-scheduled-rss-task.ps1' -AcknowledgeTerms
```

Nếu script báo đã có tác vụ cùng tên, **không chạy đè ngay**; hãy kiểm tra tác vụ cũ. Nếu đã xác nhận cần thay thế mới dùng `-ReplaceExisting`.

Task sẽ tên `GocDanSinh-CongBao-RSS-0800` và **Disabled**. Installer không kết nối RSS hoặc ghi SQL.

### 3. Kiểm tra toàn bộ bằng chế độ xem trước

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File '.\tools\source\run-scheduled-rss-sync.ps1'
```

Lệnh trên có đọc RSS thật nhưng không sửa JSON hay SQL. Kiểm tra nhật ký:

```powershell
Get-Content -LiteralPath ('.\data\source_sync\logs\rss-scheduler-{0}.log' -f (Get-Date -Format yyyy-MM-dd)) -Tail 60 -Encoding UTF8
```

Kết quả cần có: `PASS rss-collect`, `PASS sql-preview`, `SUCCESS mode=PREVIEW` và `END exit=0`.

### 4. Chạy thử một chu kỳ ghi thật

**Chỉ sau khi** đã sao lưu SQL Server và đủ điều kiện sử dụng nguồn:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File '.\tools\source\run-scheduled-rss-sync.ps1' -Apply
```

Luồng: `rss-collect` ghi JSON/nhật ký -> `sql-preview` kiểm tra JSON không ghi database -> `sql-import` chỉ thêm snapshot `pending_review`. Nếu bước đầu thất bại, bước nhập SQL không chạy. Kiểm tra log `SUCCESS mode=APPLY`, `END exit=0`. Lặp lại một lần có thể xác nhận chống trùng: `new pending snapshots=0` nếu nguồn không đổi.

### 5. Bật tác vụ 08:00 mỗi ngày

```powershell
Enable-ScheduledTask -TaskName 'GocDanSinh-CongBao-RSS-0800'
Get-ScheduledTask -TaskName 'GocDanSinh-CongBao-RSS-0800' | Get-ScheduledTaskInfo
```

Có thể thử tác vụ ngay (thao tác này **ghi thật**, không phải xem trước):

```powershell
Start-ScheduledTask -TaskName 'GocDanSinh-CongBao-RSS-0800'
```

Sau đó xem nhật ký và `LastTaskResult`. `LastTaskResult=0` là thành công. Do dùng `-StartWhenAvailable`, khi máy tắt/ngủ tại 08:00 tác vụ có thể chạy trễ khi hệ thống và tài khoản Windows có thể chạy lại; không bảo đảm thực hiện đúng 08:00 nếu máy không sẵn sàng.

### 6. Kiểm tra trạng thái sau chạy

```powershell
Get-ScheduledTask -TaskName 'GocDanSinh-CongBao-RSS-0800' | Get-ScheduledTaskInfo
Get-Content -LiteralPath ('.\data\source_sync\logs\rss-scheduler-{0}.log' -f (Get-Date -Format yyyy-MM-dd)) -Tail 80 -Encoding UTF8
```

Mã thoát: `0` thành công, `10` lỗi điều kiện/cấu hình, `20` đang có lượt chạy khác (không chạy trùng), `30` lỗi thu thập RSS, `40` lỗi kiểm tra/nhập SQL, `50` lỗi không xác định.

**Kiểm tra riêng trong SSMS:**

```sql
USE [GocDanSinh];
SELECT COUNT(*) AS TotalEntries FROM dbo.official_feed_entry;
SELECT review_status, COUNT(*) AS SnapshotCount
FROM dbo.official_feed_snapshot
GROUP BY review_status;
```

Chỉ dữ liệu chờ kiểm duyệt. Không tự liên kết với `knowledge_version`, không tự xác minh hay công bố.

### 7. Tạm dừng hoặc gỡ lịch

```powershell
Disable-ScheduledTask -TaskName 'GocDanSinh-CongBao-RSS-0800'
# Khi cần gỡ tác vụ (không xóa dữ liệu SQL/JSON):
Unregister-ScheduledTask -TaskName 'GocDanSinh-CongBao-RSS-0800' -Confirm:$false
```

Nếu có yêu cầu ngừng sử dụng RSS từ Cổng Công báo, **tắt tác vụ ngay** và xử lý việc phân phối dữ liệu theo yêu cầu của đơn vị cung cấp.

### 8. Lưu ý kỹ thuật

- Runner thực thi các file Node.js bằng đường dẫn tuyệt đối (không phụ thuộc việc Task Scheduler có tìm được `npm` hay không).
- Có **khóa file độc quyền** `data/source_sync/rss-scheduler.lock`, tự giải phóng khi chương trình kết thúc hoặc bị hủy. File có thể còn tồn tại, không cần xóa. Task Scheduler cũng được cấu hình `IgnoreNew` để không chạy chồng hai phiên.
- Ghi nhật ký UTF-8 theo ngày tại `data/source_sync/logs/rss-scheduler-YYYY-MM-DD.log` và giữ nhật ký thu thập của dự án.
- Nếu importer thất bại giữa chừng, một phần bản ghi có thể đã nhập (mỗi bản ghi là một transaction). Cơ chế idempotent đã được kiểm tra với 50 bản ghi trước đó; có thể chạy lại sau khi khắc phục lỗi, không sửa trực tiếp bảng công khai.
- Nếu đổi người dùng Windows chạy task, đường dẫn Node.js, cấu hình DB hay múi giờ, cần kiểm thử lại; không lưu mật khẩu DB vào task/script.
- Chưa có gửi email/cảnh báo chủ động khi thất bại; theo dõi log và `LastTaskResult`. Nếu cần giám sát tự động, xây dựng thêm sau.
- Script có thể chạy bằng PowerShell 5.1; bản này chưa thể thực thi E2E Task Scheduler trong môi trường Linux của quá trình đóng gói, cần thử trên máy Windows của bạn.

---

## Phần 6. Góc Dân Sinh — kiến trúc dữ liệu 34 tỉnh/thành phố

> Trước đây là tệp `docs/THIET_KE_DIA_PHUONG_TOAN_QUOC.md`.


### Nguồn danh mục hành chính

- Quyết định 19/2025/QĐ-TTg, Phụ lục I, áp dụng 01/07/2025.
- Mã tỉnh 2 ký tự (ví dụ `01` Hà Nội, `79` Thành phố Hồ Chí Minh), không ép sang integer.
- Danh mục được quản lý tại `data/tinh_thanh_2025.json`, sử dụng bởi `GET /api/locations/provinces`.
- `sql/Danh_Muc_Tinh_Thanh_2025.sql` chỉ nạp các đơn vị còn thiếu vào bảng `admin_unit`; @Apply=0 ROLLBACK, chạy trong SSMS sau khi sao lưu mới cân nhắc @Apply=1.
- Không tự đổi tên hay đóng hiệu lực những dòng admin_unit có dữ liệu khác với danh mục: yêu cầu đối chiếu lịch sử sáp nhập, không tự động sửa.

### Phân tách dữ liệu tránh trùng lặp

1. `knowledge_item` + `knowledge_version`: nội dung thủ tục/pháp luật/cảnh báo có phiên bản, trạng thái biên tập và chứng cứ.
2. `item_scope`: bản áp dụng toàn quốc (`nationwide`) hoặc cho một `admin_unit` (`unit`). Nội dung dùng chung không sao chép 34 bản theo tỉnh.
3. `admin_unit`: mã, tên, cấp, thời gian có hiệu lực; hỗ trợ đơn vị cũ qua `admin_unit_transition` nếu đã xác minh.
4. `organization`, `organization_jurisdiction`, `procedure_office`: cơ quan, phạm vi thẩm quyền, điểm tiếp nhận của **đúng một thủ tục/phiên bản**. Không tự suy ra 34 cơ quan từ bản thủ tục quốc gia.
5. `source`, `source_snapshot`, `source_verification`, `knowledge_version_source`: dấu vết kiểm chứng theo tài liệu và phiên bản. Không chuyển `draft` thành `published` nếu thiếu xác minh hợp lệ.

### Hành vi hệ thống

- `GET /api/locations/provinces` trả danh mục 34 địa phương có dẫn xuất nguồn.
- `GET /api/procedures?provinceCode=01` lọc các phiên bản **đã công bố và có nguồn được chấp nhận**, có phạm vi `nationwide` hoặc đơn vị cấp tỉnh có đúng mã `01`. Mã sai trả 400.
- `GET /api/procedures/:businessCode?provinceCode=01` áp dụng cùng ràng buộc phạm vi để không mở nhầm thủ tục của tỉnh khác.
- `GET /api/procedures` không có mã vẫn hỗ trợ tương thích ngược.
- Khi không có thủ tục đủ điều kiện công bố, trang sẽ thông báo **chưa có nội dung đã kiểm duyệt**, không tạo dữ liệu giả.
- **Quan trọng:** API công khai tạm ẩn danh sách nơi tiếp nhận vì chưa có bằng chứng riêng cho các cơ quan/địa chỉ. Trường `officeVerificationStatus=not_verified` minh bạch tình trạng; chế độ dev có khóa vẫn đọc dữ liệu gốc.

### Trước khi bật địa chỉ nơi tiếp nhận theo tỉnh

- Thu thập cơ quan tiếp nhận từ cổng chính thức của *từng tỉnh* hoặc Cổng DVCQG có tham chiếu chính xác; lưu URL, thời điểm lấy, SHA-256, hiệu lực, bằng chứng và người duyệt.
- Đối chiếu cơ quan đúng thẩm quyền sau sắp xếp 2025, không dùng danh bạ BHXH 2025 của bài cảnh báo như dữ liệu liên hệ năm 2026.
- Chỉ công bố bản ghi địa phương khi nguồn về **địa chỉ + quyền tiếp nhận + kênh nộp** được duyệt; xác định rõ phiên bản thủ tục và tỉnh, tránh JOIN chéo.
- Không có nguồn đã kiểm duyệt: hiển thị trạng thái thiếu dữ liệu, tuyệt đối không đoán.

### Lộ trình tiếp theo

Chốt chứng cứ 3 bản nháp LEGAL/ADMIN/SCAM; xây quy trình xác minh điểm tiếp nhận riêng theo tỉnh; bổ sung mẫu đơn số 10 được đối chiếu; có dữ liệu đã được xuất bản mới kiểm thử end-to-end UI/API cho nhiều tỉnh.

---
## Phần 7. Phương án phát triển AI từ nguồn chính thống (21/12/2026)

**Mục tiêu:** trợ lý chỉ trả lời từ văn bản do cơ quan nhà nước ban hành, đã qua quy trình duyệt 5 bước và còn hiệu lực; trả lời thẳng vào điều được hỏi; mỗi ý có dẫn nguồn. Chỉ dùng dịch vụ miễn phí. Nguyên tắc chung: muốn AI trả lời tốt hơn thì phải bổ sung đúng tài liệu, không nới quy tắc chặn.

### 7.1. Hiện trạng (kiểm tra trên web thật ngày 21/12)

- **Đã có:** 126 tài liệu công bố; AI Groq `qwen/qwen3.8-27b` chỉ đọc tối đa 3 tài liệu sát câu hỏi nhất. AI không trích được nguồn thì câu trả lời bị loại.
- **Đã có mã ngày 21/12:** AI trả lời thẳng (hỏi quy trình thì liệt kê từng bước, hỏi giấy tờ thì liệt kê từng giấy tờ); mỗi ý có dấu `[S1]` bấm được tới nguồn. Khi AI xác nhận không tài liệu nào phù hợp, không đem tài liệu sai chủ đề ra làm câu trả lời. Có hướng dẫn an toàn soạn sẵn cho lừa cài ứng dụng giả và câu hỏi mức phạt giao thông.
- **Kho còn thiếu**, thấy qua 10 câu thử: xử phạt giao thông, nợ lương và khiếu nại lao động, ly hôn, lương tối thiểu vùng có con số, lừa đảo bằng ứng dụng hoặc đường link giả.
- **Lỗi dữ liệu:** phần tóm tắt của Thông tư 117/2026/TT-BTC trong kho đang là dòng chữ ký số ở đầu tệp PDF ("Ký bởi: CÔNG BÁO..."), không phải nội dung. Cần rà các tài liệu nạp từ PDF có lỗi tương tự.

### 7.2. Nguồn được dùng

Chỉ lấy từ danh sách ở [DANH_SACH_NGUON_TIN_CAY.md](DANH_SACH_NGUON_TIN_CAY.md), mục 1: Công báo, Cổng Thông tin điện tử Chính phủ, CSDL quốc gia về văn bản pháp luật (`vbpl.vn`), Cổng Dịch vụ công Quốc gia, BHXH Việt Nam. Nguồn ở mục 3–4 của tệp đó (Bộ Công an, cơ quan an toàn thông tin...) phải kiểm tra rồi đưa vào danh sách cho phép trước khi dùng. Không dùng trang tư nhân tổng hợp luật làm căn cứ.

### 7.3. Việc làm theo thứ tự (khớp mốc đồ án)

| # | Việc | Ai | Hạn |
|---|---|---|---|
| 1 | Nạp bài cho 5 chủ đề còn thiếu ở 7.1. Mỗi bài lấy từ văn bản gốc, ghi số hiệu, ngày hiệu lực, đường dẫn nguồn, rồi đi qua 5 bước duyệt | Nhóm (TV-A nhập, TV-B, TV-C duyệt) | 24–26/12 |
| 2 | Viết bài theo khuôn để AI trích đúng: mỗi dòng một ý, có nhãn `[Bước 1]`, `[Hồ sơ]`, `[Thời hạn]`, `[Lệ phí]`, `[Nơi nộp]`, `[Điều kiện]`. Phần tra cứu dự phòng đã đọc được `[Bước n]`, `[Thời hạn]`, `[Điều kiện]` | Nhóm + Claude (ô nhập giấy tờ, lệ phí, nơi nộp) | 23–26/12 |
| 3 | Sửa tóm tắt hỏng của tài liệu nạp từ PDF (7.1) | Nhóm | 26/12 |
| 4 | Thử lại 10 câu trên web thật sau mỗi đợt nạp bài, ghi lại câu nào AI trả lời có nguồn | PO + Claude | Mỗi đợt |
| 5 | Kiểm từng ý của AI có nằm trong đoạn trích hay không (hiện mới so con số), để chặn lỗi tự thêm "trừ trường hợp..." | Claude | Trước 29/12 nếu kịp |
| 6 | Tác vụ hằng ngày tính lại hiệu lực văn bản, để văn bản hết hiệu lực tự rời khỏi câu trả lời | Claude, chờ PO cho phép | Trước 29/12 |
| 7 | Đáp án chuẩn và thực nghiệm C0, C1, C2, C4 với AI thật | PO + Claude | 31/12 |

### 7.4. Sau khi nộp đồ án (không làm trước 05/01/2027)

- **Tìm theo ý nghĩa:** Nemotron-3.5-Embed-1B tìm đúng 12/12 câu thử so với 7/12 của MiniLM, nhưng cần khoảng 6 GB RAM nên không chạy được trên gói Render miễn phí. Chỉ mô tả trong báo cáo là thử nghiệm ngoài web.
- **Đồng bộ tự động:** bật lịch đồng bộ RSS Công báo (Phần 5) để văn bản mới vào hàng chờ duyệt, không tự công bố.
- **Mở rộng địa phương:** thêm thủ tục của các tỉnh ngoài TP.HCM theo Phần 6.
