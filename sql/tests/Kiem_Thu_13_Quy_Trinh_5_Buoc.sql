/* Kiem thu quy trinh 5 buoc (sql/13) tren SQL Server.
   CHI chay tren CSDL KIEM THU TAM do tools/db/kiem-thu-sqlserver.ps1 tao ra (GDS_KIEM_THU_TAM).
   File tao du lieu gia (tai khoan @kiemthu.test) va KHONG duoc chay tren CSDL that. */
SET NOCOUNT ON;
IF DB_NAME() NOT LIKE N'GDS[_]KIEM[_]THU%' THROW 50000, N'Chi chay tren CSDL kiem thu tam GDS_KIEM_THU_TAM', 1;
GO
DECLARE @ed BIGINT=(SELECT id FROM app_user WHERE email='editor@kiemthu.test'),
        @rv BIGINT=(SELECT id FROM app_user WHERE email='reviewer@kiemthu.test'),
        @pb BIGINT=(SELECT id FROM app_user WHERE email='publisher@kiemthu.test'),
        @ad BIGINT=(SELECT id FROM app_user WHERE email='admin@kiemthu.test'),
        @now DATETIME2(3)=SYSUTCDATETIME(), @item BIGINT, @v BIGINT, @v2 BIGINT, @snap BIGINT=1, @err INT, @r NVARCHAR(16);
DECLARE @dom BIGINT=(SELECT id FROM domain WHERE code='SCAM'), @cat BIGINT=(SELECT id FROM category WHERE code='GIA_DANH');
INSERT source_verification(source_snapshot_id,reviewer_id,decision,evidence_note,verified_at) VALUES(@snap,@rv,'accepted','test',DATEADD(MINUTE,-5,@now));
INSERT knowledge_item(domain_id,kind,business_code,canonical_title,created_by,created_at) VALUES(@dom,'scam','T13-SCAM','Thu nghiem lua dao',@ed,@now);
SET @item=SCOPE_IDENTITY();
INSERT item_category(item_id,category_id,domain_id,is_primary) VALUES(@item,@cat,@dom,1);
INSERT knowledge_version(item_id,version_no,title,summary,body_markdown,editorial_status,effective_from,content_sha256,created_by,created_at)
VALUES(@item,1,N'Giả danh công an gọi điện',N'Tóm tắt cảnh báo giả danh',REPLICATE(N'Nội dung cảnh báo chi tiết. ',5),'draft',DATEADD(DAY,-1,CAST(@now AS DATE)),HASHBYTES('SHA2_256','x'),@ed,@now);
SET @v=SCOPE_IDENTITY();
INSERT item_scope(version_id,scope_kind) VALUES(@v,'nationwide');
INSERT scam_detail VALUES(@v,'high','m','w','i','r');
INSERT scam_indicator(version_id,indicator_no,indicator_kind,description) VALUES(@v,1,'call','Goi dien tu xung cong an');
INSERT knowledge_version_source(version_id,snapshot_id,evidence_role) VALUES(@v,@snap,'supporting');
-- (1) doi chieu
EXEC usp_record_content_check @v,@ed,N'Đã đối chiếu với văn bản gốc';
-- gui duyet
UPDATE knowledge_version SET editorial_status='review' WHERE id=@v;
INSERT moderation_event(version_id,actor_id,action,from_status,to_status,reason_note,occurred_at) VALUES(@v,@ed,'submit','draft','review','gui',@now);
-- (3) phan loai truoc khi kiem tra tu dong -> phai loi 56133
BEGIN TRY EXEC usp_classify_knowledge_version @v,@rv,'cao',N'x'; PRINT 'FAIL classify-before-auto' END TRY BEGIN CATCH PRINT CONCAT('PASS classify-before-auto ',ERROR_NUMBER()) END CATCH;
-- (2) kiem tra tu dong
DECLARE @res TABLE(r NVARCHAR(16), n NVARCHAR(2000));
INSERT @res EXEC usp_run_auto_check @v,@ed;
SELECT 'auto_check', r, n FROM @res;
-- (3) phan loai rui ro cao
EXEC usp_classify_knowledge_version @v,@rv,'cao',N'Liên quan an toàn tài sản';
-- kiem duyet: nguoi doi chieu (editor) khong duoc duyet
BEGIN TRY EXEC usp_approve_knowledge_version @v,@ed,N'x'; PRINT 'FAIL self-approve' END TRY BEGIN CATCH PRINT CONCAT('PASS self-approve ',ERROR_NUMBER()) END CATCH;
EXEC usp_approve_knowledge_version @v,@rv,N'Đã xác minh';
-- khoa cot buoc 1-3 sau duyet
BEGIN TRY UPDATE knowledge_version SET risk_level='thap', review_track='nhanh' WHERE id=@v; PRINT 'FAIL lock' END TRY BEGIN CATCH PRINT CONCAT('PASS lock ',ERROR_NUMBER()) END CATCH;
-- (4) xac_minh: admin vua duyet? khong; reviewer khong co quyen publish; admin (khac reviewer) duoc
BEGIN TRY EXEC usp_publish_knowledge_version @v,@rv; PRINT 'FAIL reviewer-publish' END TRY BEGIN CATCH PRINT CONCAT('PASS reviewer-publish ',ERROR_NUMBER()) END CATCH;
EXEC usp_publish_knowledge_version @v,@pb;
SELECT 'published', editorial_status, next_review_at FROM knowledge_version WHERE id=@v;
-- (5) hau kiem
EXEC usp_record_post_review @v,@rv,'con_phu_hop','2027-06-30',N'Vẫn phù hợp';
SELECT 'post_review', last_reviewed_by, next_review_at FROM knowledge_version WHERE id=@v;

-- LUONG NHANH: admin duyet va cong bo cung nguoi (rui ro thap)
INSERT knowledge_version(item_id,version_no,title,summary,body_markdown,editorial_status,effective_from,effective_to,content_sha256,created_by,created_at,supersedes_version_id)
VALUES(@item,2,N'Giả danh công an (bản 2)',N'Tóm tắt cảnh báo giả danh',REPLICATE(N'Nội dung cảnh báo chi tiết. ',5),'draft','2030-01-01',NULL,HASHBYTES('SHA2_256','y'),@ed,@now,@v);
SET @v2=SCOPE_IDENTITY();
INSERT item_scope(version_id,scope_kind) VALUES(@v2,'nationwide');
INSERT scam_detail VALUES(@v2,'low','m','w','i','r');
INSERT scam_indicator(version_id,indicator_no,indicator_kind,description) VALUES(@v2,1,'call','x');
INSERT knowledge_version_source(version_id,snapshot_id,evidence_role) VALUES(@v2,@snap,'supporting');
INSERT knowledge_basis_document VALUES(@v2,5,'legal_basis');
UPDATE knowledge_version SET editorial_status='review' WHERE id=@v2;
INSERT moderation_event(version_id,actor_id,action,from_status,to_status,reason_note,occurred_at) VALUES(@v2,@ed,'submit','draft','review','gui',@now);
DELETE @res; INSERT @res EXEC usp_run_auto_check @v2,@ed; SELECT 'auto_check2', r, n FROM @res;
EXEC usp_classify_knowledge_version @v2,@rv,'thap',N'Cập nhật nhỏ';
-- (sql/18) luong nhanh: Kiem duyet vien khong duyet; Nguoi phe duyet (hoac admin) duyet
BEGIN TRY EXEC usp_approve_knowledge_version @v2,@rv,N'x'; PRINT 'FAIL reviewer-on-fast-track' END TRY BEGIN CATCH PRINT CONCAT('PASS reviewer-on-fast-track ',ERROR_NUMBER()) END CATCH;
EXEC usp_approve_knowledge_version @v2,@ad,N'ok';
EXEC usp_withdraw_knowledge_version @v,@pb,N'Thay bằng bản 2';
BEGIN TRY EXEC usp_publish_knowledge_version @v2,@ad; PRINT 'PASS fast-track same person' END TRY BEGIN CATCH PRINT CONCAT('FAIL fast-track ',ERROR_NUMBER(),' ',ERROR_MESSAGE()) END CATCH;

-- (sql/18) de xuat go cong bo: moi bai toi da 1 de xuat dang cho
INSERT withdraw_proposal(version_id,proposed_by,reason_kind,reason_note) VALUES(@v2,@ed,'sai_noi_dung',N'Nội dung cần sửa lại');
INSERT moderation_event(version_id,actor_id,action,from_status,to_status,reason_note,occurred_at) VALUES(@v2,@ed,'propose_withdraw','published','published',N'đề xuất',@now);
BEGIN TRY INSERT withdraw_proposal(version_id,proposed_by,reason_kind,reason_note) VALUES(@v2,@rv,'het_hieu_luc',N'Văn bản đã hết hiệu lực'); PRINT 'FAIL one-pending-proposal' END TRY BEGIN CATCH PRINT CONCAT('PASS one-pending-proposal ',ERROR_NUMBER()) END CATCH;
BEGIN TRY UPDATE withdraw_proposal SET proposal_status='declined' WHERE version_id=@v2; PRINT 'FAIL proposal-needs-decider' END TRY BEGIN CATCH PRINT CONCAT('PASS proposal-needs-decider ',ERROR_NUMBER()) END CATCH;

-- LUONG XAC MINH: cung mot nguoi vua kiem duyet vua cong bo -> phai bi chan
DECLARE @item3 BIGINT, @v3 BIGINT;
INSERT knowledge_item(domain_id,kind,business_code,canonical_title,created_by,created_at) VALUES(@dom,'scam','T13-SCAM-3','Thu 3',@ed,@now);
SET @item3=SCOPE_IDENTITY();
INSERT item_category(item_id,category_id,domain_id,is_primary) VALUES(@item3,@cat,@dom,1);
INSERT knowledge_version(item_id,version_no,title,summary,body_markdown,editorial_status,effective_from,content_sha256,created_by,created_at)
VALUES(@item3,1,N'Lừa đảo đầu tư tiền ảo',N'Tóm tắt cảnh báo đầu tư',REPLICATE(N'Nội dung cảnh báo chi tiết. ',5),'draft',DATEADD(DAY,-1,CAST(@now AS DATE)),HASHBYTES('SHA2_256','z'),@ed,@now);
SET @v3=SCOPE_IDENTITY();
INSERT item_scope(version_id,scope_kind) VALUES(@v3,'nationwide');
INSERT scam_detail VALUES(@v3,'critical','m','w','i','r');
INSERT scam_indicator(version_id,indicator_no,indicator_kind,description) VALUES(@v3,1,'web','x');
INSERT knowledge_version_source(version_id,snapshot_id,evidence_role) VALUES(@v3,@snap,'supporting');
UPDATE knowledge_version SET editorial_status='review' WHERE id=@v3;
INSERT moderation_event(version_id,actor_id,action,from_status,to_status,reason_note,occurred_at) VALUES(@v3,@ed,'submit','draft','review','gui',@now);
DELETE @res; INSERT @res EXEC usp_run_auto_check @v3,@ed;
EXEC usp_classify_knowledge_version @v3,@rv,'cao',N'rủi ro cao';
EXEC usp_approve_knowledge_version @v3,@ad,N'ok';
BEGIN TRY EXEC usp_publish_knowledge_version @v3,@ad; PRINT 'FAIL verify-track same person' END TRY BEGIN CATCH PRINT CONCAT('PASS verify-track same person ',ERROR_NUMBER()) END CATCH;
-- (sql/18) Nguoi phe duyet tra lai ban da xac minh: approved -> rejected duoc phep
BEGIN TRY UPDATE knowledge_version SET editorial_status='rejected', approved_by=NULL, approved_at=NULL WHERE id=@v3; PRINT 'PASS approver-return' END TRY BEGIN CATCH PRINT CONCAT('FAIL approver-return ',ERROR_NUMBER(),' ',ERROR_MESSAGE()) END CATCH;
-- HIEU LUC: van ban 3 (23/2023/QH15) bi thay the boi van ban 2 tu 2026-07-01; noi dung v dung van ban 3 lam can cu? (v la scam, them can cu de thu thong bao)
BEGIN TRY INSERT knowledge_basis_document VALUES(@v2,3,'legal_basis'); PRINT 'FAIL basis-on-published' END TRY BEGIN CATCH PRINT CONCAT('PASS basis-on-published guard ',ERROR_NUMBER()) END CATCH;
INSERT legal_document_relation(from_document_id,to_document_id,relation_kind,effective_on) VALUES(2,3,'thay_the','2026-07-01');
INSERT legal_document_relation(from_document_id,to_document_id,relation_kind,effective_on) VALUES(8,5,'bai_bo_mot_phan','2026-01-01');
SELECT 'validity', id, validity_status, effective_to FROM legal_document WHERE id IN (2,3,5);
SELECT 'notice', legal_document_id, knowledge_version_id, notice_kind, old_status, new_status FROM validity_notice;
BEGIN TRY INSERT legal_document_relation(from_document_id,to_document_id,relation_kind,effective_on) VALUES(2,4,'xoa','2026-07-01'); PRINT 'FAIL relation-kind' END TRY BEGIN CATCH PRINT CONCAT('PASS relation-kind ',ERROR_NUMBER()) END CATCH;

-- VAN BAN: quy trinh duyet
DECLARE @org BIGINT=(SELECT TOP 1 issuing_organization_id FROM legal_document);
INSERT legal_document(issuing_organization_id,document_number,title,document_kind,issued_on,effective_from) VALUES(@org,'99/2026/ND-CP',N'Nghị định thử','nghi_dinh','2026-12-01','2027-02-01');
DECLARE @d BIGINT=SCOPE_IDENTITY();
EXEC usp_legal_document_transition @d,@ed,'content_check',N'đã nhập và đối chiếu';
EXEC usp_legal_document_transition @d,@ed,'submit';
BEGIN TRY EXEC usp_legal_document_transition @d,@ed,'approve'; PRINT 'FAIL doc-self-approve' END TRY BEGIN CATCH PRINT CONCAT('PASS doc-self-approve ',ERROR_NUMBER()) END CATCH;
EXEC usp_legal_document_transition @d,@rv,'approve';
BEGIN TRY EXEC usp_legal_document_transition @d,@ad,'publish'; PRINT 'PASS doc-publish by admin' END TRY BEGIN CATCH PRINT CONCAT('FAIL doc-publish ',ERROR_NUMBER(),ERROR_MESSAGE()) END CATCH;
EXEC usp_refresh_legal_validity NULL;
SELECT 'doc', editorial_status, validity_status, next_check_at FROM legal_document WHERE id=@d;

-- HOI THOAI: xoa theo yeu cau
DECLARE @tok BINARY(32)=HASHBYTES('SHA2_256','token'), @c BIGINT;
INSERT conversation(started_at,retention_until,consent_given_at,consent_version,client_token_hash) VALUES(@now,DATEADD(DAY,30,@now),@now,'v1',@tok);
SET @c=SCOPE_IDENTITY();
INSERT message(conversation_id,sequence_no,sender_role,message_text,sent_at) VALUES(@c,1,'user',N'xin chao',@now);
BEGIN TRY EXEC usp_delete_conversation @c,0x00; PRINT 'FAIL wrong-token' END TRY BEGIN CATCH PRINT CONCAT('PASS wrong-token ',ERROR_NUMBER()) END CATCH;
EXEC usp_delete_conversation @c,@tok;
SELECT 'conv_left', COUNT(*) FROM conversation WHERE id=@c;
BEGIN TRY INSERT conversation(started_at,retention_until) VALUES(@now,DATEADD(DAY,1000,@now)); PRINT 'FAIL retention' END TRY BEGIN CATCH PRINT CONCAT('PASS retention ',ERROR_NUMBER()) END CATCH;
BEGIN TRY INSERT content_report(version_id,reason_kind,report_text,report_status,created_at) VALUES(@v,'incorrect',N'goi 0912345678 nhe','pending',@now); PRINT 'FAIL pii' END TRY BEGIN CATCH PRINT CONCAT('PASS pii ',ERROR_NUMBER()) END CATCH;
SELECT 'due', target_kind, COUNT(*) FROM v_post_review_due GROUP BY target_kind;
SELECT 'migr', migration_code FROM schema_migration;
