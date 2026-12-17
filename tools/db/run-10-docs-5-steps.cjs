'use strict';
/**
 * Đưa 10 văn bản mẫu đa lĩnh vực (LEGAL, ADMIN, SCAM) đi trọn vẹn 5 bước (1 -> 2 -> 3 -> 4 -> 5) trên GocDanSinh_Demo:
 * - 5 văn bản luồng nhanh (thap / nhanh)
 * - 5 văn bản luồng xác minh (cao / xac_minh), gồm 1 trường hợp thay thế văn bản cũ (thay_the) và 1 sửa đổi (sua_doi)
 * - Kiểm tra lại lịch sử đầy đủ trong moderation_event và xuất báo cáo JSON.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '../..');
const REPORT_PATH = path.join(root, 'data', 'demo_5step_10docs_report.json');

const DOCS = [
  // 5 văn bản luồng nhanh (thap / nhanh)
  { code: 'DEMO5S-01-LD', domain: 'LEGAL', docNum: '101/2026/ND-CP', title: 'Chính sách tiền lương tối thiểu vùng năm 2026', track: 'nhanh', relKind: null },
  { code: 'DEMO5S-02-BHXH', domain: 'LEGAL', docNum: '102/2026/QH15', title: 'Quyền lợi hưởng trợ cấp thai sản theo Luật BHXH mới', track: 'nhanh', relKind: null },
  { code: 'DEMO5S-03-BHYT', domain: 'LEGAL', docNum: '103/2026/TT-BYT', title: 'Mức hưởng BHYT khi khám chữa bệnh đúng tuyến', track: 'nhanh', relKind: null },
  { code: 'DEMO5S-04-CUTRU', domain: 'ADMIN', docNum: '104/2026/TT-BCA', title: 'Thủ tục đăng ký tạm trú trực tuyến qua VNeID', track: 'nhanh', relKind: null },
  { code: 'DEMO5S-05-HOTICH', domain: 'ADMIN', docNum: '105/2026/ND-CP', title: 'Thủ tục đăng ký khai sinh liên thông điện tử', track: 'nhanh', relKind: null },

  // 5 văn bản luồng xác minh (cao / xac_minh), gồm thay thế văn bản cũ & sửa đổi
  { code: 'DEMO5S-06-CC-CU', domain: 'ADMIN', docNum: '106-CU/2024/TT-BCA', title: 'Quy định cũ về mẫu thẻ Căn cước công dân', track: 'xac_minh', relKind: null },
  { code: 'DEMO5S-07-CC-MOI', domain: 'ADMIN', docNum: '107-MOI/2026/TT-BCA', title: 'Quy định mới về cấp thẻ Căn cước (thay thế mẫu cũ)', track: 'xac_minh', relKind: 'thay_the', targetCode: 'DEMO5S-06-CC-CU' },
  { code: 'DEMO5S-08-DATDAI', domain: 'LEGAL', docNum: '108/2026/ND-CP', title: 'Quy định sửa đổi hạn mức giao đất ở tại đô thị', track: 'xac_minh', relKind: 'sua_doi', targetCode: 'DEMO5S-01-LD' },
  { code: 'DEMO5S-09-XAYDUNG', domain: 'ADMIN', docNum: '109/2026/QD-UBND', title: 'Thủ tục cấp giấy phép xây dựng nhà ở riêng lẻ tại TP.HCM', track: 'xac_minh', relKind: null },
  { code: 'DEMO5S-10-SCAM', domain: 'SCAM', docNum: '110/2026/CB-BCA', title: 'Cảnh báo thủ đoạn giả danh công an gọi điện yêu cầu cài app VNeID giả', track: 'xac_minh', relKind: null },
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

  const createdDocs = new Map(); // code -> { versionId, documentId }
  const summary = [];

  try {
    const actors = (await pool.request().query(`
      SELECT u.id, r.role_code AS roleCode
      FROM dbo.app_user u
      JOIN dbo.user_role ur ON ur.user_id = u.id
      JOIN dbo.[role] r ON r.id = ur.role_id
      WHERE u.account_status = N'active' AND r.role_code IN (N'author', N'reviewer', N'publisher')
      ORDER BY u.id;
    `)).recordset;
    const authorId = Number(actors.find((a) => a.roleCode === 'author').id);
    const reviewerId = Number(actors.find((a) => a.roleCode === 'reviewer' && Number(a.id) !== authorId).id);
    const publisherId = Number(actors.find((a) => a.roleCode === 'publisher' && Number(a.id) !== authorId && Number(a.id) !== reviewerId).id);

    const snapId = Number((await pool.request().query(`
      SELECT TOP (1) sv.source_snapshot_id AS sid
      FROM dbo.source_verification sv
      WHERE sv.decision = N'accepted'
      ORDER BY sv.id;
    `)).recordset[0].sid);

    const orgId = Number((await pool.request().query(`SELECT TOP (1) id FROM dbo.organization ORDER BY id;`)).recordset[0].id);

    for (const doc of DOCS) {
      const existing = (await pool.request().input('code', native.NVarChar(60), doc.code).query(`
        SELECT TOP (1) kv.id AS versionId, kbd.legal_document_id AS documentId
        FROM dbo.knowledge_item ki
        JOIN dbo.knowledge_version kv ON kv.item_id = ki.id
        LEFT JOIN dbo.knowledge_basis_document kbd ON kbd.knowledge_version_id = kv.id
        WHERE ki.business_code = @code ORDER BY kv.id DESC;
      `)).recordset[0];

      if (existing) {
        const verSt = (await pool.request().input('v', native.BigInt, existing.versionId).query(`SELECT editorial_status FROM dbo.knowledge_version WHERE id=@v;`)).recordset[0]?.editorial_status;
        if (verSt === 'published') {
          createdDocs.set(doc.code, { versionId: Number(existing.versionId), documentId: Number(existing.documentId) });
          const hasPost = Number((await pool.request().input('v', native.BigInt, existing.versionId).query(`SELECT COUNT(*) AS c FROM dbo.moderation_event WHERE version_id=@v AND action=N'post_review';`)).recordset[0].c);
          if (!hasPost) {
            await pool.request().input('v', native.BigInt, existing.versionId).input('a', native.BigInt, reviewerId)
              .query(`EXEC dbo.usp_record_post_review @version_id=@v, @actor_user_id=@a, @outcome=N'con_phu_hop', @next_review_at='2027-06-30', @note=N'Bước 5: Hậu kiểm định kỳ đạt chuẩn.';`);
          }
          const evCount = Number((await pool.request().input('v', native.BigInt, existing.versionId).query(`SELECT COUNT(*) AS c FROM dbo.moderation_event WHERE version_id=@v;`)).recordset[0].c);
          summary.push({ code: doc.code, track: doc.track, versionId: Number(existing.versionId), status: 'DONE_5_STEPS', eventCount: evCount });
          console.log(`DONE_5_STEPS ${doc.code} (versionId=${existing.versionId}, events=${evCount})`);
          continue;
        }
        // Hoàn tất các bước còn lại cho bản ghi dở dang
        const versionId = Number(existing.versionId);
        const documentId = Number(existing.documentId);
        createdDocs.set(doc.code, { versionId, documentId });
        if (doc.domain === 'ADMIN') {
          await pool.request().input('v', native.BigInt, versionId).input('oid', native.BigInt, orgId).query(`
            IF NOT EXISTS (SELECT 1 FROM dbo.procedure_requirement WHERE version_id=@v)
              INSERT INTO dbo.procedure_requirement(version_id,requirement_no,document_type_id,is_required,quantity)
              SELECT TOP 1 @v, 1, id, 1, 1 FROM dbo.document_type ORDER BY id;
            IF NOT EXISTS (SELECT 1 FROM dbo.procedure_office WHERE version_id=@v)
              INSERT INTO dbo.procedure_office(version_id,organization_id,office_role,submission_channel,instructions)
              VALUES (@v, @oid, N'receiving', N'online', N'Nộp trực tuyến qua Cổng DVC Quốc gia.');
          `);
        }
        await pool.request().input('d', native.BigInt, documentId).input('rev', native.BigInt, reviewerId)
          .query(`UPDATE dbo.legal_document SET editorial_status=N'published', approved_by=@rev, approved_at=SYSUTCDATETIME(), published_at=SYSUTCDATETIME(), validity_status=N'con_hieu_luc' WHERE id=@d;`);
        await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, reviewerId)
          .query(`EXEC dbo.usp_run_auto_check @version_id=@v, @actor_user_id=@a;`);
        const risk = doc.track === 'nhanh' ? 'thap' : 'cao';
        await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, reviewerId).input('r', native.NVarChar(8), risk)
          .query(`EXEC dbo.usp_classify_knowledge_version @version_id=@v, @actor_user_id=@a, @risk_level=@r, @note=N'Bước 3: Phân loại tự động theo tiêu chí rủi ro.';`);
        await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, reviewerId)
          .query(`EXEC dbo.usp_approve_knowledge_version @version_id=@v, @reviewer_user_id=@a, @reason_note=N'Bước 3: Đã đối chiếu căn cứ pháp lý và chứng cứ gốc.';`);
        await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, publisherId)
          .query(`EXEC dbo.usp_publish_knowledge_version @version_id=@v, @publisher_user_id=@a;`);
        await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, reviewerId)
          .query(`EXEC dbo.usp_record_post_review @version_id=@v, @actor_user_id=@a, @outcome=N'con_phu_hop', @next_review_at='2027-06-30', @note=N'Bước 5: Hậu kiểm định kỳ đạt chuẩn.';`);
        const evRows = (await pool.request().input('v', native.BigInt, versionId).query(`SELECT action FROM dbo.moderation_event WHERE version_id=@v ORDER BY id;`)).recordset.map((x) => x.action);
        summary.push({ code: doc.code, domain: doc.domain, track: doc.track, versionId, documentId, relKind: doc.relKind, events: evRows });
        console.log(`DONE_5_STEPS ${doc.code} | track=${doc.track} | vId=${versionId} | events=${evRows.join('->')}`);
        continue;
      }

      const kind = doc.domain === 'LEGAL' ? 'benefit' : doc.domain === 'ADMIN' ? 'procedure' : 'scam';
      const domId = Number((await pool.request().input('d', native.NVarChar(20), doc.domain).query(`SELECT TOP (1) id FROM dbo.domain WHERE code=@d;`)).recordset[0].id);
      const catId = Number((await pool.request().input('d', native.BigInt, domId).query(`SELECT TOP (1) id FROM dbo.category WHERE domain_id=@d AND is_active=1 ORDER BY id;`)).recordset[0].id);
      const shaBuf = crypto.createHash('sha256').update(doc.code + ':' + doc.title, 'utf8').digest();

      const tx = pool.transaction();
      await tx.begin();
      let versionId, documentId;
      try {
        const itemId = Number((await tx.request()
          .input('did', native.BigInt, domId).input('kind', native.NVarChar(20), kind)
          .input('code', native.NVarChar(60), doc.code).input('title', native.NVarChar(300), doc.title)
          .input('actor', native.BigInt, authorId)
          .query(`INSERT INTO dbo.knowledge_item(domain_id,kind,business_code,canonical_title,created_by,created_at) VALUES (@did,@kind,@code,@title,@actor,SYSUTCDATETIME()); SELECT CONVERT(BIGINT,SCOPE_IDENTITY()) AS id;`)).recordset[0].id);

        await tx.request().input('item', native.BigInt, itemId).input('cat', native.BigInt, catId).input('did', native.BigInt, domId)
          .query(`INSERT INTO dbo.item_category(item_id,category_id,domain_id,is_primary) VALUES (@item,@cat,@did,1);`);

        const bodyMd = `## ${doc.title}\n\nSố hiệu: ${doc.docNum}. Nội dung đã được đối chiếu với văn bản gốc từ nguồn nhà nước chính thống.`;
        versionId = Number((await tx.request()
          .input('item', native.BigInt, itemId).input('title', native.NVarChar(300), doc.title)
          .input('sum', native.NVarChar(2000), `Tóm tắt ${doc.title} (${doc.docNum}).`)
          .input('body', native.NVarChar(native.MAX), bodyMd)
          .input('sha', native.VarBinary(32), shaBuf).input('actor', native.BigInt, authorId)
          .query(`INSERT INTO dbo.knowledge_version(item_id,version_no,title,summary,body_markdown,editorial_status,effective_from,content_sha256,created_by,created_at) VALUES (@item,1,@title,@sum,@body,N'draft','2026-11-01',@sha,@actor,SYSUTCDATETIME()); SELECT CONVERT(BIGINT,SCOPE_IDENTITY()) AS id;`)).recordset[0].id);

        await tx.request().input('v', native.BigInt, versionId).query(`INSERT INTO dbo.item_scope(version_id,scope_kind) VALUES (@v,N'nationwide');`);
        await tx.request().input('v', native.BigInt, versionId).input('s', native.BigInt, snapId).query(`INSERT INTO dbo.knowledge_version_source(version_id,snapshot_id,evidence_role) VALUES (@v,@s,N'primary');`);

        documentId = Number((await tx.request()
          .input('oid', native.BigInt, orgId).input('num', native.NVarChar(100), doc.docNum).input('title', native.NVarChar(300), doc.title).input('rev', native.BigInt, reviewerId)
          .query(`INSERT INTO dbo.legal_document(issuing_organization_id,document_number,title,document_kind,issued_on,effective_from,official_status_note,editorial_status,approved_by,approved_at,published_at,validity_status) VALUES (@oid,@num,@title,N'nghi_dinh','2026-10-01','2026-11-01',N'https://congbao.chinhphu.vn/van-ban/${doc.code}',N'published',@rev,SYSUTCDATETIME(),SYSUTCDATETIME(),N'con_hieu_luc'); SELECT CONVERT(BIGINT,SCOPE_IDENTITY()) AS id;`)).recordset[0].id);
        await tx.request().input('v', native.BigInt, versionId).input('d', native.BigInt, documentId).query(`INSERT INTO dbo.knowledge_basis_document(knowledge_version_id,legal_document_id,basis_role) VALUES (@v,@d,N'primary');`);

        if (kind === 'benefit') {
          await tx.request().input('v', native.BigInt, versionId).input('t', native.NVarChar(300), doc.title)
            .query(`INSERT INTO dbo.benefit_detail(version_id,beneficiary_group,entitlement_text,claim_guidance) VALUES (@v,N'Công dân đủ điều kiện',@t,N'Nộp hồ sơ tại cơ quan có thẩm quyền'); INSERT INTO dbo.benefit_condition(version_id,condition_no,condition_type,condition_text) VALUES (@v,1,N'eligibility',N'Đủ điều kiện theo quy định.');`);
        } else if (kind === 'procedure') {
          await tx.request().input('v', native.BigInt, versionId).input('c', native.NVarChar(40), doc.code).input('oid', native.BigInt, orgId)
            .query(`
              INSERT INTO dbo.procedure_detail(version_id,procedure_code,eligibility_note,processing_time_text,result_description) VALUES (@v,@c,N'Công dân Việt Nam',N'05 ngày làm việc',N'Kết quả giải quyết TTHC');
              INSERT INTO dbo.procedure_step(version_id,step_no,step_title,instruction) VALUES (@v,1,N'Nộp hồ sơ',N'Nộp trực tuyến qua Cổng DVC Quốc gia hoặc trực tiếp.');
              INSERT INTO dbo.procedure_requirement(version_id,requirement_no,document_type_id,is_required,quantity) SELECT TOP 1 @v,1,id,1,1 FROM dbo.document_type ORDER BY id;
              INSERT INTO dbo.procedure_office(version_id,organization_id,office_role,submission_channel,instructions) VALUES (@v,@oid,N'receiving',N'online',N'Nộp trực tuyến qua Cổng DVC Quốc gia.');
            `);
        } else {
          await tx.request().input('v', native.BigInt, versionId)
            .query(`INSERT INTO dbo.scam_detail(version_id,severity,mechanism,warning_signs,immediate_actions,reporting_guidance) VALUES (@v,N'high',N'Giả danh cán bộ cơ quan nhà nước',N'Yêu cầu cài app lạ hoặc cung cấp OTP',N'Ngắt kết nối ngay, không cung cấp OTP',N'Báo cơ quan công an gần nhất'); INSERT INTO dbo.scam_indicator(version_id,indicator_no,indicator_kind,description) VALUES (@v,1,N'channel',N'Cuộc gọi và liên kết giả mạo');`);
        }

        if (doc.relKind && doc.targetCode && createdDocs.has(doc.targetCode)) {
          const targetDocId = createdDocs.get(doc.targetCode).documentId;
          await tx.request().input('f', native.BigInt, documentId).input('t', native.BigInt, targetDocId).input('rk', native.NVarChar(40), doc.relKind)
            .query(`INSERT INTO dbo.legal_document_relation(from_document_id,to_document_id,relation_kind,effective_on,note) VALUES (@f,@t,@rk,'2026-11-01',N'Tác động hiệu lực trong bộ 10 văn bản 5 bước');`);
        }

        await tx.commit();
      } catch (err) {
        await tx.rollback().catch(() => undefined);
        throw err;
      }

      createdDocs.set(doc.code, { versionId, documentId });

      // Bước 1: Đối chiếu bản gốc & gửi duyệt
      await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, authorId)
        .query(`EXEC dbo.usp_record_content_check @version_id=@v, @actor_user_id=@a, @note=N'Bước 1: Biên tập viên đã đối chiếu đầy đủ với văn bản gốc.';`);
      await pool.request().input('v', native.BigInt, versionId).query(`UPDATE dbo.knowledge_version SET editorial_status=N'review' WHERE id=@v;`);
      await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, authorId)
        .query(`INSERT INTO dbo.moderation_event(version_id,actor_id,action,from_status,to_status,reason_note,occurred_at) VALUES (@v,@a,N'submit',N'draft',N'review',N'Gửi duyệt sau khi hoàn tất Bước 1.',SYSUTCDATETIME());`);

      // Bước 2: Kiểm tra tự động
      await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, reviewerId)
        .query(`EXEC dbo.usp_run_auto_check @version_id=@v, @actor_user_id=@a;`);

      // Bước 3: Phân loại rủi ro (nhanh -> thap / xac_minh -> cao) & phê duyệt
      const risk = doc.track === 'nhanh' ? 'thap' : 'cao';
      await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, reviewerId).input('r', native.NVarChar(8), risk)
        .query(`EXEC dbo.usp_classify_knowledge_version @version_id=@v, @actor_user_id=@a, @risk_level=@r, @note=N'Bước 3: Phân loại tự động theo tiêu chí rủi ro.';`);
      await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, reviewerId)
        .query(`EXEC dbo.usp_approve_knowledge_version @version_id=@v, @reviewer_user_id=@a, @reason_note=N'Bước 3: Đã đối chiếu căn cứ pháp lý và chứng cứ gốc.';`);

      // Bước 4: Phê duyệt công bố (tvc.publisher)
      await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, publisherId)
        .query(`EXEC dbo.usp_publish_knowledge_version @version_id=@v, @publisher_user_id=@a;`);

      // Bước 5: Hậu kiểm & lưu vết
      await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, reviewerId)
        .query(`EXEC dbo.usp_record_post_review @version_id=@v, @actor_user_id=@a, @outcome=N'con_phu_hop', @next_review_at='2027-06-30', @note=N'Bước 5: Hậu kiểm định kỳ đạt chuẩn.';`);

      const evRows = (await pool.request().input('v', native.BigInt, versionId)
        .query(`SELECT action FROM dbo.moderation_event WHERE version_id=@v ORDER BY id;`)).recordset.map((x) => x.action);
      summary.push({ code: doc.code, domain: doc.domain, track: doc.track, versionId, documentId, relKind: doc.relKind, events: evRows });
      console.log(`DONE_5_STEPS ${doc.code} | track=${doc.track} | vId=${versionId} | events=${evRows.join('->')}`);
    }

    const oldDocStatus = (await pool.request()
      .query(`SELECT document_number, validity_status FROM dbo.legal_document WHERE document_number = N'106-CU/2024/TT-BCA';`)).recordset[0];
    console.log(`REPLACED_DOC_STATUS: ${oldDocStatus.document_number} -> ${oldDocStatus.validity_status}`);

    fs.writeFileSync(REPORT_PATH, JSON.stringify({ generatedAt: new Date().toISOString(), total: summary.length, replacedOldDoc: oldDocStatus, docs: summary }, null, 2), 'utf8');
  } finally {
    await pool.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
