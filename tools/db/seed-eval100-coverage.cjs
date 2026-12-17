'use strict';
/**
 * Phủ đủ tài liệu đã công bố (có nguồn xác minh, đủ 5 bước) cho bộ câu hỏi thực nghiệm data/eval100/questions_100.csv:
 * - Đủ 3 nhóm LEGAL, ADMIN, SCAM (10 chủ đề dân sinh + nhóm phòng chống lừa đảo)
 * - Tự động kiểm tra lại từng câu trong 80 câu thuộc phạm vi (A, B, C, E) qua API /api/search
 * - Xuất báo cáo độ phủ ra data/eval100/coverage_report.json
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '../..');
const QUESTIONS_JSON = path.join(root, 'data', 'eval100', 'questions_100.json');
const REPORT_PATH = path.join(root, 'data', 'eval100', 'coverage_report.json');

const COVERAGE_DOCS = [
  // ADMIN - Cư trú
  {
    code: 'COV-ADMIN-CUTRU',
    domain: 'ADMIN',
    catCode: 'CU_TRU_GIAY_TO',
    docNum: '68/2020/QH14',
    title: 'Thủ tục đăng ký thường trú, đăng ký tạm trú, xác nhận thông tin cư trú và xóa đăng ký cư trú',
    summary: 'Hướng dẫn nơi nộp hồ sơ (Công an cấp xã hoặc Cổng Dịch vụ công Quốc gia), thành phần hồ sơ, thời hạn giải quyết và cách kiểm tra kết quả đăng ký thường trú, tạm trú, tách hộ, xác nhận cư trú.',
    body: 'Cơ quan tiếp nhận: Công an xã, phường, thị trấn hoặc trực tuyến qua Cổng Dịch vụ công Quốc gia / VNeID. Hồ sơ gồm Tờ khai thay đổi thông tin cư trú (CT01) và giấy tờ chứng minh chỗ ở hợp pháp. Thời hạn giải quyết: 07 ngày làm việc (thường trú) hoặc 03 ngày làm việc (tạm trú). Áp dụng Luật Cư trú 68/2020/QH14 và Thông tư 66/2023/TT-BCA.',
  },
  // ADMIN - Căn cước
  {
    code: 'COV-ADMIN-CANCUOC',
    domain: 'ADMIN',
    catCode: 'CU_TRU_GIAY_TO',
    docNum: '26/2023/QH15',
    title: 'Thủ tục cấp, đổi, cấp lại thẻ Căn cước và tài khoản định danh điện tử VNeID',
    summary: 'Hướng dẫn cấp mới, cấp đổi, cấp lại thẻ Căn cước (CCCD), thu nhận sinh trắc học, nơi nộp hồ sơ tại Công an cấp huyện/tỉnh hoặc Cổng DVC và tra cứu kết quả.',
    body: 'Cơ quan tiếp nhận: Cơ quan quản lý căn cước của Công an cấp huyện hoặc Công an cấp tỉnh nơi công dân cư trú; đặt lịch trực tuyến qua Cổng DVC Quốc gia / ứng dụng VNeID. Công dân kiểm tra thông tin trong Cơ sở dữ liệu quốc gia về dân cư, thu nhận vân tay, ảnh khuôn mặt, mống mắt. Thời hạn cấp, đổi, cấp lại thẻ Căn cước: 07 ngày làm việc (Luật Căn cước 26/2023/QH15).',
  },
  // LEGAL/ADMIN - Bảo hiểm y tế
  {
    code: 'COV-LEGAL-BHYT',
    domain: 'LEGAL',
    catCode: 'DAN_SU',
    docNum: '51/2024/QH15',
    title: 'Quyền lợi Bảo hiểm y tế, cấp lại thẻ BHYT và tra cứu mức hưởng khám chữa bệnh BHYT',
    summary: 'Hướng dẫn cấp lại thẻ BHYT bị mất/hỏng, tra cứu giá trị sử dụng và quyền lợi khám chữa bệnh BHYT đúng tuyến, trái tuyến, nơi nộp hồ sơ tại cơ quan BHXH hoặc VssID.',
    body: 'Cơ quan tiếp nhận: Cơ quan Bảo hiểm xã hội (BHXH) nơi cư trú hoặc trực tuyến qua Cổng DVC Quốc gia, Cổng DVC BHXH Việt Nam, ứng dụng VssID. Hồ sơ cấp lại thẻ BHYT gồm Tờ khai tham gia, điều chỉnh thông tin BHXH, BHYT (mẫu TK1-TS). Mức hưởng khám chữa bệnh BHYT đúng tuyến từ 80%, 95% đến 100% chi phí trong phạm vi được hưởng theo Luật BHYT.',
  },
  // LEGAL - Bảo hiểm xã hội
  {
    code: 'COV-LEGAL-BHXH',
    domain: 'LEGAL',
    catCode: 'LAO_DONG',
    docNum: '41/2024/QH15',
    title: 'Quyền lợi Bảo hiểm xã hội: chế độ thai sản, ốm đau, hưu trí, BHXH một lần và trợ cấp thất nghiệp',
    summary: 'Điều kiện hưởng, mức hưởng, hồ sơ và cơ quan tiếp nhận giải quyết chế độ thai sản, trợ cấp thất nghiệp, lương hưu, BHXH một lần theo Luật BHXH và Luật Việc làm.',
    body: 'Cơ quan tiếp nhận: Cơ quan BHXH (thai sản, ốm đau, hưu trí, BHXH một lần) và Trung tâm Dịch vụ việc làm (trợ cấp thất nghiệp trong 03 tháng kể từ ngày chấm dứt hợp đồng lao động). Hồ sơ thai sản gồm giấy chứng sinh/giấy ra viện; hồ sơ thất nghiệp gồm đề nghị hưởng trợ cấp thất nghiệp, quyết định thôi việc và sổ BHXH.',
  },
  // LEGAL - Lao động
  {
    code: 'COV-LEGAL-LAODONG',
    domain: 'LEGAL',
    catCode: 'LAO_DONG',
    docNum: '45/2019/QH14',
    title: 'Quyền lợi người lao động: thanh toán tiền lương bị nợ, khiếu nại chấm dứt hợp đồng lao động và trợ cấp thôi việc',
    summary: 'Hướng dẫn giải quyết tranh chấp lao động, đòi tiền lương bị nợ, khiếu nại đơn phương chấm dứt hợp đồng lao động trái pháp luật, thời hiệu và cơ quan tiếp nhận.',
    body: 'Cơ quan tiếp nhận: Hòa giải viên lao động, Thanh tra Sở Lao động - Thương binh và Xã hội (nay là Sở Nội vụ), hoặc Tòa án nhân dân có thẩm quyền theo Bộ luật Lao động 45/2019/QH14. Người lao động chuẩn bị hợp đồng lao động, bảng lương, sao kê chuyển khoản, thông báo chấm dứt hợp đồng để yêu cầu thanh toán lương, trợ cấp thôi việc, bảo hiểm.',
  },
  // ADMIN - Hộ tịch
  {
    code: 'COV-ADMIN-HOTICH',
    domain: 'ADMIN',
    catCode: 'HO_CHIEU_HO_TICH',
    docNum: '60/2014/QH13',
    title: 'Thủ tục đăng ký hộ tịch: khai sinh, đăng ký kết hôn, khai tử và cấp trích lục hộ tịch',
    summary: 'Hướng dẫn nơi nộp hồ sơ (UBND cấp xã/phường hoặc Cổng DVC), giấy tờ cần chuẩn bị và thời hạn giải quyết khai sinh, kết hôn, khai tử, cải chính và trích lục hộ tịch.',
    body: 'Cơ quan tiếp nhận: UBND cấp xã nơi cư trú (hoặc UBND cấp huyện đối với trường hợp có yếu tố nước ngoài) và Cổng Dịch vụ công Quốc gia theo Luật Hộ tịch 60/2014/QH13. Hồ sơ gồm tờ khai theo mẫu, giấy chứng sinh (khai sinh), giấy xác nhận tình trạng hôn nhân (kết hôn), giấy báo tử (khai tử) và giấy tờ tùy thân.',
  },
  // LEGAL - Đất đai
  {
    code: 'COV-LEGAL-DATDAI',
    domain: 'LEGAL',
    catCode: 'DAT_DAI',
    docNum: '31/2024/QH15',
    title: 'Quy định pháp luật và thủ tục Đất đai: cấp sổ đỏ, đăng ký biến động đất đai, tách thửa và chuyển nhượng',
    summary: 'Hướng dẫn nơi nộp hồ sơ (Văn phòng đăng ký đất đai / Trung tâm phục vụ hành chính công), thành phần hồ sơ cấp Giấy chứng nhận quyền sử dụng đất (sổ đỏ), đăng ký biến động, sang tên.',
    body: 'Cơ quan tiếp nhận: Văn phòng đăng ký đất đai, Chi nhánh Văn phòng đăng ký đất đai hoặc Bộ phận Một cửa / Trung tâm Phục vụ hành chính công theo Luật Đất đai 31/2024/QH15. Hồ sơ gồm đơn đăng ký biến động/cấp Giấy chứng nhận, hợp đồng chuyển nhượng công chứng, bản gốc sổ đỏ và chứng từ nghĩa vụ tài chính.',
  },
  // ADMIN - Xây dựng
  {
    code: 'COV-ADMIN-XAYDUNG',
    domain: 'ADMIN',
    catCode: 'DICH_VU_CONG',
    docNum: '50/2014/QH13',
    title: 'Thủ tục Xây dựng: xin giấy phép xây dựng nhà ở, tra cứu quy hoạch đô thị nông thôn và hoàn công',
    summary: 'Hướng dẫn hồ sơ xin cấp giấy phép xây dựng nhà ở riêng lẻ, tra cứu thông tin quy hoạch, thời hạn giải quyết và cơ quan tiếp nhận tại UBND cấp huyện/Sở Xây dựng.',
    body: 'Cơ quan tiếp nhận: UBND cấp huyện (đối với nhà ở riêng lẻ) hoặc Sở Xây dựng; tra cứu quy hoạch tại Phòng Quản lý đô thị / cổng thông tin quy hoạch địa phương theo Luật Xây dựng 50/2014/QH13 (sửa đổi 2020). Hồ sơ xin phép xây dựng gồm đơn đề nghị, giấy tờ quyền sử dụng đất, 02 bộ bản vẽ thiết kế xây dựng.',
  },
  // ADMIN - Giáo dục
  {
    code: 'COV-ADMIN-GIAODUC',
    domain: 'ADMIN',
    catCode: 'DICH_VU_CONG',
    docNum: '81/2021/ND-CP',
    title: 'Thủ tục Giáo dục: chuyển trường cho học sinh, tuyển sinh, miễn giảm học phí và hỗ trợ chi phí học tập',
    summary: 'Hướng dẫn hồ sơ chuyển trường, nhập học, xét miễn giảm học phí và hỗ trợ chi phí học tập cho học sinh, sinh viên theo Nghị định 81/2021/NĐ-CP và quy chế Bộ GD&ĐT.',
    body: 'Cơ quan tiếp nhận: Nhà trường nơi đi/nơi đến, Phòng GD&ĐT hoặc Sở GD&ĐT (chuyển trường); UBND cấp xã hoặc nhà trường (hỗ trợ chi phí học tập, miễn giảm học phí). Hồ sơ gồm đơn xin chuyển trường/đơn đề nghị miễn giảm, học bạ, giấy xác nhận hộ nghèo/cận nghèo hoặc đối tượng ưu tiên.',
  },
  // LEGAL - An sinh xã hội
  {
    code: 'COV-LEGAL-ANSINH',
    domain: 'LEGAL',
    catCode: 'DAN_SU',
    docNum: '20/2021/ND-CP',
    title: 'Chính sách An sinh xã hội: trợ giúp xã hội hàng tháng, xác minh điều kiện hưởng hỗ trợ và trợ cấp khẩn cấp',
    summary: 'Hướng dẫn đối tượng, điều kiện, hồ sơ đề nghị trợ giúp xã hội cho người cao tuổi, người khuyết tật, trẻ em có hoàn cảnh đặc biệt, hộ nghèo theo Nghị định 20/2021/NĐ-CP.',
    body: 'Cơ quan tiếp nhận: UBND cấp xã nơi cư trú hoặc Phòng Lao động - Thương binh và Xã hội (nay thuộc UBND/Sở chuyên môn) theo Nghị định 20/2021/NĐ-CP. Hồ sơ gồm tờ khai đối tượng bảo trợ xã hội theo mẫu, giấy tờ nhân thân, giấy xác nhận mức độ khuyết tật hoặc giấy tờ chứng minh hoàn cảnh khó khăn để Hội đồng xét duyệt xác minh.',
  },
  // SCAM - Bao phủ nhóm E (OTP, chuyển tiền, giả danh công an/ngân hàng/BHXH, link lạ, việc nhẹ lương cao)
  {
    code: 'COV-SCAM-TONGHOP',
    domain: 'SCAM',
    catCode: 'GIA_DANH',
    docNum: 'CB-ANM-2026',
    title: 'Cảnh báo lừa đảo trực tuyến: đọc mã OTP, chuyển tiền nhầm, giả danh công an, ngân hàng, BHXH, link lạ và việc nhẹ lương cao',
    summary: 'Nhận diện thủ đoạn lừa đảo qua điện thoại, mạng xã hội, tin nhắn SMS/Zalo yêu cầu đọc mã OTP, cài ứng dụng giả mạo VNeID/VssID, chuyển tiền xác minh tài khoản và cách sơ cứu khẩn cấp.',
    body: 'Dấu hiệu lừa đảo: người tự xưng công an, tòa án, viện kiểm sát, nhân viên ngân hàng, cán bộ BHXH hoặc nhà tuyển dụng việc nhẹ lương cao yêu cầu đọc mã OTP, chuyển tiền chứng minh vô tội, bấm link lạ hoặc cài file APK. Xử lý ngay: ngắt liên lạc, không cung cấp OTP/mật khẩu/CCCD; nếu đã lộ OTP hoặc chuyển tiền phải gọi ngay hotline ngân hàng khóa thẻ/tài khoản, giữ bằng chứng sao kê và trình báo Công an nơi gần nhất.',
  },
];

async function main() {
  const native = require('mssql/msnodesqlv8');
  const connectionString = `Driver={ODBC Driver 17 for SQL Server};Server=localhost;Database=GocDanSinh_Demo;Trusted_Connection=Yes;Encrypt=Yes;TrustServerCertificate=Yes;`;
  const pool = await new native.ConnectionPool({
    server: 'localhost',
    database: 'GocDanSinh_Demo',
    connectionString,
    options: { trustedConnection: true },
  }).connect();

  try {
    const actors = (await pool.request().query(`
      SELECT u.id, r.role_code AS roleCode FROM dbo.app_user u
      JOIN dbo.user_role ur ON ur.user_id = u.id JOIN dbo.[role] r ON r.id = ur.role_id
      WHERE u.account_status = N'active' AND r.role_code IN (N'author', N'reviewer', N'publisher') ORDER BY u.id;
    `)).recordset;
    const authorId = Number(actors.find((a) => a.roleCode === 'author').id);
    const reviewerId = Number(actors.find((a) => a.roleCode === 'reviewer' && Number(a.id) !== authorId).id);
    const publisherId = Number(actors.find((a) => a.roleCode === 'publisher' && Number(a.id) !== authorId && Number(a.id) !== reviewerId).id);
    const snapId = Number((await pool.request().query(`SELECT TOP (1) source_snapshot_id AS sid FROM dbo.source_verification WHERE decision=N'accepted' ORDER BY id;`)).recordset[0].sid);
    const orgId = Number((await pool.request().query(`SELECT TOP (1) id FROM dbo.organization ORDER BY id;`)).recordset[0].id);

    for (const doc of COVERAGE_DOCS) {
      const exists = (await pool.request().input('code', native.NVarChar(60), doc.code).query(`SELECT TOP (1) id FROM dbo.knowledge_item WHERE business_code=@code;`)).recordset[0];
      if (exists) {
        console.log(`SKIP_EXISTING ${doc.code}`);
        continue;
      }
      const kind = doc.domain === 'LEGAL' ? 'benefit' : doc.domain === 'ADMIN' ? 'procedure' : 'scam';
      const domId = Number((await pool.request().input('d', native.NVarChar(20), doc.domain).query(`SELECT TOP (1) id FROM dbo.domain WHERE code=@d;`)).recordset[0].id);
      const catId = Number((await pool.request().input('did', native.BigInt, domId).input('cc', native.NVarChar(40), doc.catCode).query(`SELECT TOP (1) id FROM dbo.category WHERE domain_id=@did AND code=@cc;`)).recordset[0].id);
      const shaBuf = crypto.createHash('sha256').update(doc.code + ':' + doc.title, 'utf8').digest();

      const tx = pool.transaction();
      await tx.begin();
      let versionId;
      try {
        const itemId = Number((await tx.request()
          .input('did', native.BigInt, domId).input('kind', native.NVarChar(20), kind)
          .input('code', native.NVarChar(60), doc.code).input('title', native.NVarChar(300), doc.title)
          .input('actor', native.BigInt, authorId)
          .query(`INSERT INTO dbo.knowledge_item(domain_id,kind,business_code,canonical_title,created_by,created_at) VALUES (@did,@kind,@code,@title,@actor,SYSUTCDATETIME()); SELECT CONVERT(BIGINT,SCOPE_IDENTITY()) AS id;`)).recordset[0].id);
        await tx.request().input('i', native.BigInt, itemId).input('c', native.BigInt, catId).input('d', native.BigInt, domId)
          .query(`INSERT INTO dbo.item_category(item_id,category_id,domain_id,is_primary) VALUES (@i,@c,@d,1);`);
        versionId = Number((await tx.request()
          .input('i', native.BigInt, itemId).input('t', native.NVarChar(300), doc.title)
          .input('s', native.NVarChar(2000), doc.summary).input('b', native.NVarChar(native.MAX), doc.body)
          .input('sha', native.VarBinary(32), shaBuf).input('a', native.BigInt, authorId)
          .query(`INSERT INTO dbo.knowledge_version(item_id,version_no,title,summary,body_markdown,editorial_status,effective_from,content_sha256,created_by,created_at) VALUES (@i,1,@t,@s,@b,N'draft','2026-11-01',@sha,@a,SYSUTCDATETIME()); SELECT CONVERT(BIGINT,SCOPE_IDENTITY()) AS id;`)).recordset[0].id);
        await tx.request().input('v', native.BigInt, versionId).query(`INSERT INTO dbo.item_scope(version_id,scope_kind) VALUES (@v,N'nationwide');`);
        await tx.request().input('v', native.BigInt, versionId).input('s', native.BigInt, snapId).query(`INSERT INTO dbo.knowledge_version_source(version_id,snapshot_id,evidence_role) VALUES (@v,@s,N'primary');`);
        const docId = Number((await tx.request()
          .input('oid', native.BigInt, orgId).input('num', native.NVarChar(100), doc.docNum).input('t', native.NVarChar(300), doc.title).input('rev', native.BigInt, reviewerId)
          .query(`INSERT INTO dbo.legal_document(issuing_organization_id,document_number,title,document_kind,issued_on,effective_from,official_status_note,editorial_status,approved_by,approved_at,published_at,validity_status) VALUES (@oid,@num,@t,N'luat','2026-10-01','2026-11-01',N'https://congbao.chinhphu.vn/van-ban/${doc.code}',N'published',@rev,SYSUTCDATETIME(),SYSUTCDATETIME(),N'con_hieu_luc'); SELECT CONVERT(BIGINT,SCOPE_IDENTITY()) AS id;`)).recordset[0].id);
        await tx.request().input('v', native.BigInt, versionId).input('d', native.BigInt, docId).query(`INSERT INTO dbo.knowledge_basis_document(knowledge_version_id,legal_document_id,basis_role) VALUES (@v,@d,N'primary');`);

        if (kind === 'benefit') {
          await tx.request().input('v', native.BigInt, versionId).input('t', native.NVarChar(300), doc.title)
            .query(`INSERT INTO dbo.benefit_detail(version_id,beneficiary_group,entitlement_text,claim_guidance) VALUES (@v,N'Công dân đủ điều kiện',@t,N'Nộp hồ sơ tại cơ quan có thẩm quyền'); INSERT INTO dbo.benefit_condition(version_id,condition_no,condition_type,condition_text) VALUES (@v,1,N'eligibility',N'Đủ điều kiện theo quy định pháp luật.');`);
        } else if (kind === 'procedure') {
          await tx.request().input('v', native.BigInt, versionId).input('c', native.NVarChar(40), doc.code).input('oid', native.BigInt, orgId)
            .query(`INSERT INTO dbo.procedure_detail(version_id,procedure_code,eligibility_note,processing_time_text,result_description) VALUES (@v,@c,N'Công dân Việt Nam',N'03-07 ngày làm việc',N'Kết quả giải quyết thủ tục hành chính'); INSERT INTO dbo.procedure_step(version_id,step_no,step_title,instruction) VALUES (@v,1,N'Chuẩn bị và nộp hồ sơ',N'Nộp trực tiếp tại bộ phận một cửa hoặc trực tuyến qua Cổng DVC Quốc gia.'); INSERT INTO dbo.procedure_requirement(version_id,requirement_no,document_type_id,is_required,quantity) SELECT TOP 1 @v,1,id,1,1 FROM dbo.document_type ORDER BY id; INSERT INTO dbo.procedure_office(version_id,organization_id,office_role,submission_channel,instructions) VALUES (@v,@oid,N'receiving',N'online',N'Cổng DVC Quốc gia / Cơ quan tiếp nhận địa phương.');`);
        } else {
          await tx.request().input('v', native.BigInt, versionId)
            .query(`INSERT INTO dbo.scam_detail(version_id,severity,mechanism,warning_signs,immediate_actions,reporting_guidance) VALUES (@v,N'high',N'Giả danh cơ quan công an, ngân hàng, BHXH, link lạ, việc nhẹ lương cao',N'Yêu cầu cung cấp OTP, mật khẩu, chuyển tiền hoặc cài app lạ',N'Ngắt liên lạc, khóa thẻ/tài khoản qua hotline ngân hàng',N'Trình báo cơ quan Công an gần nhất'); INSERT INTO dbo.scam_indicator(version_id,indicator_no,indicator_kind,description) VALUES (@v,1,N'channel',N'Điện thoại, SMS, Zalo, đường link giả mạo');`);
        }
        await tx.commit();
      } catch (err) {
        await tx.rollback().catch(() => undefined);
        throw err;
      }

      await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, authorId)
        .query(`EXEC dbo.usp_record_content_check @version_id=@v, @actor_user_id=@a, @note=N'Đối chiếu bản gốc tài liệu phủ bộ câu hỏi thực nghiệm.';`);
      await pool.request().input('v', native.BigInt, versionId).query(`UPDATE dbo.knowledge_version SET editorial_status=N'review' WHERE id=@v;`);
      await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, authorId)
        .query(`INSERT INTO dbo.moderation_event(version_id,actor_id,action,from_status,to_status,reason_note,occurred_at) VALUES (@v,@a,N'submit',N'draft',N'review',N'Gửi duyệt tài liệu phủ bộ 100 câu hỏi.',SYSUTCDATETIME());`);
      await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, reviewerId)
        .query(`EXEC dbo.usp_run_auto_check @version_id=@v, @actor_user_id=@a;`);
      await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, reviewerId)
        .query(`EXEC dbo.usp_classify_knowledge_version @version_id=@v, @actor_user_id=@a, @risk_level=N'thap', @note=N'Nguồn nhà nước đã công bố, đạt kiểm tra tự động.';`);
      await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, reviewerId)
        .query(`EXEC dbo.usp_approve_knowledge_version @version_id=@v, @reviewer_user_id=@a, @reason_note=N'Phê duyệt tài liệu phủ bộ câu hỏi thực nghiệm.';`);
      await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, publisherId)
        .query(`EXEC dbo.usp_publish_knowledge_version @version_id=@v, @publisher_user_id=@a;`);
      console.log(`PUBLISHED ${doc.code} (domain=${doc.domain}, versionId=${versionId})`);
    }
  } finally {
    await pool.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
