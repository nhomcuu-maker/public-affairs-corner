-- Kiem thu quy trinh 5 buoc + trigger + bao mat tren PostgreSQL.
-- Chay bang: npm run test:db-postgres  (dung PGlite, KHONG can cai PostgreSQL, KHONG ket noi Supabase).
-- Tao du lieu gia (tai khoan @t.test). KHONG chay file nay tren CSDL Supabase that.
CREATE TEMP TABLE r(n SERIAL, label TEXT, result TEXT);
CREATE FUNCTION pg_temp.expect(p_label TEXT, p_sql TEXT, p_code TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE d TEXT; s TEXT;
BEGIN
  BEGIN EXECUTE p_sql;
    INSERT INTO r(label,result) VALUES (p_label, 'FAIL (khong loi)');
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS d = PG_EXCEPTION_DETAIL, s = RETURNED_SQLSTATE;
    INSERT INTO r(label,result) VALUES (p_label, CASE WHEN d = 'GDS-'||p_code OR s = p_code THEN 'PASS '||p_code ELSE 'FAIL got '||coalesce(d,'')||' '||s||' '||SQLERRM END);
  END;
END $$;
CREATE FUNCTION pg_temp.ok(p_label TEXT, p_sql TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  BEGIN EXECUTE p_sql; INSERT INTO r(label,result) VALUES (p_label,'PASS');
  EXCEPTION WHEN OTHERS THEN INSERT INTO r(label,result) VALUES (p_label,'FAIL '||SQLERRM); END;
END $$;
DO $$
DECLARE ed BIGINT; rv BIGINT; pb BIGINT; ad BIGINT; org BIGINT; src BIGINT; snap BIGINT; item BIGINT; v BIGINT; v2 BIGINT;
        d2 BIGINT; d3 BIGINT; d5 BIGINT; d8 BIGINT; dn BIGINT; c BIGINT; tok BYTEA := digest('token','sha256'); res RECORD;
        dom BIGINT := (SELECT id FROM domain WHERE code='SCAM'); cat BIGINT;
BEGIN
  INSERT INTO app_user(display_name,email,account_status,created_at) VALUES ('ed','ed@t.test','active',now()) RETURNING id INTO ed;
  INSERT INTO app_user(display_name,email,account_status,created_at) VALUES ('rv','rv@t.test','active',now()) RETURNING id INTO rv;
  INSERT INTO app_user(display_name,email,account_status,created_at) VALUES ('pb','pb@t.test','active',now()) RETURNING id INTO pb;
  INSERT INTO app_user(display_name,email,account_status,created_at) VALUES ('ad','ad@t.test','active',now()) RETURNING id INTO ad;
  INSERT INTO user_role SELECT ed, id, now() FROM role WHERE role_code='author';
  INSERT INTO user_role SELECT rv, id, now() FROM role WHERE role_code='reviewer';
  INSERT INTO user_role SELECT pb, id, now() FROM role WHERE role_code='publisher';
  INSERT INTO user_role SELECT ad, id, now() FROM role WHERE role_code='admin';
  SELECT id INTO cat FROM category WHERE domain_id=dom LIMIT 1;
  INSERT INTO organization(organization_code,name,organization_type) VALUES ('QH','Quoc hoi','legislature') RETURNING id INTO org;
  INSERT INTO source(organization_id,source_kind,title,canonical_url,trust_tier,created_at) VALUES (org,'official_warning','Canh bao','https://x.gov.vn',1,now()) RETURNING id INTO src;
  INSERT INTO source_snapshot(source_id,captured_at,content_sha256,captured_url,capture_method) VALUES (src,now()-interval '1 day',digest('a','sha256'),'https://x.gov.vn','web') RETURNING id INTO snap;
  INSERT INTO source_verification(source_snapshot_id,reviewer_id,decision,evidence_note,verified_at) VALUES (snap,rv,'accepted','ok',now()-interval '5 min');
  INSERT INTO legal_document(issuing_organization_id,document_number,title,document_kind,issued_on,effective_from) VALUES (org,'118/2025/QH15','Luat moi','luat','2025-06-01','2026-07-01') RETURNING id INTO d2;
  INSERT INTO legal_document(issuing_organization_id,document_number,title,document_kind,issued_on,effective_from) VALUES (org,'23/2023/QH15','Luat cu','luat','2023-06-01','2023-08-15') RETURNING id INTO d3;
  INSERT INTO legal_document(issuing_organization_id,document_number,title,document_kind,issued_on,effective_from) VALUES (org,'49/2019/QH14','Luat 49','luat','2019-06-01','2020-07-01') RETURNING id INTO d5;
  INSERT INTO legal_document(issuing_organization_id,document_number,title,document_kind,issued_on,effective_from) VALUES (org,'74/2025/QH15','Luat 74','luat','2025-06-01','2026-01-01') RETURNING id INTO d8;
  -- cac van ban vua them la draft -> dua sang da cong bo (gia lap legacy) de thu luong noi dung
  UPDATE legal_document SET editorial_status='published', is_legacy_import=TRUE, published_at=now();
  PERFORM usp_refresh_legal_validity(NULL);

  INSERT INTO knowledge_item(domain_id,kind,business_code,canonical_title,created_by,created_at) VALUES (dom,'scam','T-SCAM','Thu',ed,now()) RETURNING id INTO item;
  INSERT INTO item_category VALUES (item,cat,dom,TRUE);
  INSERT INTO knowledge_version(item_id,version_no,title,summary,body_markdown,editorial_status,effective_from,content_sha256,created_by,created_at)
  VALUES (item,1,'Giả danh công an gọi điện','Tóm tắt cảnh báo giả danh',repeat('Nội dung cảnh báo chi tiết. ',5),'draft',current_date-1,digest('x','sha256'),ed,now()) RETURNING id INTO v;
  INSERT INTO item_scope(version_id,scope_kind) VALUES (v,'nationwide');
  INSERT INTO scam_detail VALUES (v,'high','m','w','i','r');
  INSERT INTO scam_indicator(version_id,indicator_no,indicator_kind,description) VALUES (v,1,'call','x');
  INSERT INTO knowledge_version_source(version_id,snapshot_id,evidence_role) VALUES (v,snap,'supporting');
  PERFORM usp_record_content_check(v,ed,'Đã đối chiếu');
  UPDATE knowledge_version SET editorial_status='review' WHERE id=v;
  INSERT INTO moderation_event(version_id,actor_id,action,from_status,to_status,reason_note,occurred_at) VALUES (v,ed,'submit','draft','review','gui',now());
  PERFORM pg_temp.expect('classify-before-auto', format('SELECT usp_classify_knowledge_version(%s,%s,%L,%L)',v,rv,'cao','x'), '56133');
  SELECT * INTO res FROM usp_run_auto_check(v,ed);
  INSERT INTO r(label,result) VALUES ('auto_check', res.auto_check_result||' | '||res.auto_check_note);
  PERFORM usp_classify_knowledge_version(v,rv,'cao','an toan tai san');
  PERFORM pg_temp.expect('self-approve', format('SELECT usp_approve_knowledge_version(%s,%s,%L)',v,ed,'x'), '52023');
  PERFORM usp_approve_knowledge_version(v,rv,'Đã xác minh');
  PERFORM pg_temp.expect('lock', format('UPDATE knowledge_version SET risk_level=%L, review_track=%L WHERE id=%s','thap','nhanh',v), '56102');
  PERFORM pg_temp.expect('reviewer-publish', format('SELECT usp_publish_knowledge_version(%s,%s)',v,rv), '52007');
  PERFORM usp_publish_knowledge_version(v,pb);
  INSERT INTO r(label,result) SELECT 'published', editorial_status||' next='||next_review_at FROM knowledge_version WHERE id=v;
  PERFORM pg_temp.expect('edit-published', format('UPDATE knowledge_version SET title=%L WHERE id=%s','x',v), '53005');
  PERFORM pg_temp.expect('child-published', format('INSERT INTO scam_indicator(version_id,indicator_no,indicator_kind,description) VALUES (%s,2,%L,%L)',v,'k','d'), '53100');
  PERFORM pg_temp.expect('moderation-append-only', format('DELETE FROM moderation_event WHERE version_id=%s',v), '53004');
  PERFORM usp_record_post_review(v,rv,'con_phu_hop','2027-06-30','Vẫn phù hợp');
  INSERT INTO r(label,result) SELECT 'post_review', 'next='||next_review_at FROM knowledge_version WHERE id=v;

  -- luong nhanh
  INSERT INTO knowledge_version(item_id,version_no,title,summary,body_markdown,editorial_status,effective_from,content_sha256,created_by,created_at,supersedes_version_id)
  VALUES (item,2,'Giả danh công an (bản 2)','Tóm tắt cảnh báo giả danh',repeat('Nội dung cảnh báo chi tiết. ',5),'draft','2030-01-01',digest('y','sha256'),ed,now(),v) RETURNING id INTO v2;
  INSERT INTO item_scope(version_id,scope_kind) VALUES (v2,'nationwide');
  INSERT INTO scam_detail VALUES (v2,'low','m','w','i','r');
  INSERT INTO scam_indicator(version_id,indicator_no,indicator_kind,description) VALUES (v2,1,'call','x');
  INSERT INTO knowledge_version_source(version_id,snapshot_id,evidence_role) VALUES (v2,snap,'supporting');
  INSERT INTO knowledge_basis_document VALUES (v2,d5,'legal_basis');
  UPDATE knowledge_version SET editorial_status='review' WHERE id=v2;
  INSERT INTO moderation_event(version_id,actor_id,action,from_status,to_status,reason_note,occurred_at) VALUES (v2,ed,'submit','draft','review','gui',now());
  SELECT * INTO res FROM usp_run_auto_check(v2,ed);
  INSERT INTO r(label,result) VALUES ('auto_check2', res.auto_check_result||' | '||res.auto_check_note);
  PERFORM usp_classify_knowledge_version(v2,rv,'thap','cap nhat nho');
  PERFORM usp_approve_knowledge_version(v2,ad,'ok');
  PERFORM pg_temp.expect('overlap-before-withdraw', format('SELECT usp_publish_knowledge_version(%s,%s)',v2,ad), '52016');
  PERFORM usp_withdraw_knowledge_version(v,pb,'Thay bằng bản 2');
  PERFORM pg_temp.ok('fast-track same person', format('SELECT usp_publish_knowledge_version(%s,%s)',v2,ad));


  -- luong xac minh: cung mot nguoi (admin) vua kiem duyet vua cong bo -> phai bi chan
  INSERT INTO knowledge_item(domain_id,kind,business_code,canonical_title,created_by,created_at) VALUES (dom,'scam','T-SCAM-3','Thu 3',ed,now()) RETURNING id INTO item;
  INSERT INTO item_category VALUES (item,cat,dom,TRUE);
  INSERT INTO knowledge_version(item_id,version_no,title,summary,body_markdown,editorial_status,effective_from,content_sha256,created_by,created_at)
  VALUES (item,1,'Lừa đảo đầu tư tiền ảo','Tóm tắt cảnh báo đầu tư',repeat('Nội dung cảnh báo chi tiết. ',5),'draft',current_date-1,digest('z','sha256'),ed,now()) RETURNING id INTO v;
  INSERT INTO item_scope(version_id,scope_kind) VALUES (v,'nationwide');
  INSERT INTO scam_detail VALUES (v,'critical','m','w','i','r');
  INSERT INTO scam_indicator(version_id,indicator_no,indicator_kind,description) VALUES (v,1,'web','x');
  INSERT INTO knowledge_version_source(version_id,snapshot_id,evidence_role) VALUES (v,snap,'supporting');
  UPDATE knowledge_version SET editorial_status='review' WHERE id=v;
  INSERT INTO moderation_event(version_id,actor_id,action,from_status,to_status,reason_note,occurred_at) VALUES (v,ed,'submit','draft','review','gui',now());
  PERFORM usp_run_auto_check(v,ed);
  PERFORM usp_classify_knowledge_version(v,rv,'cao','rui ro cao');
  INSERT INTO user_role(user_id, role_id, granted_at)
  SELECT rv, id, clock_timestamp() FROM role WHERE role_code = 'publisher'
  ON CONFLICT DO NOTHING;
  PERFORM usp_approve_knowledge_version(v,rv,'ok');
  PERFORM pg_temp.expect('verify-track same person', format('SELECT usp_publish_knowledge_version(%s,%s)',v,rv), '56105');
  DELETE FROM user_role WHERE user_id = rv AND role_id = (SELECT id FROM role WHERE role_code = 'publisher');
  -- hieu luc
  INSERT INTO legal_document_relation(from_document_id,to_document_id,relation_kind,effective_on) VALUES (d2,d3,'thay_the','2026-07-01');
  INSERT INTO legal_document_relation(from_document_id,to_document_id,relation_kind,effective_on) VALUES (d8,d5,'bai_bo_mot_phan','2026-01-01');
  INSERT INTO r(label,result) SELECT 'validity '||document_number, validity_status||' to='||coalesce(effective_to::text,'-') FROM legal_document WHERE id IN (d2,d3,d5) ORDER BY id;
  INSERT INTO r(label,result) SELECT 'notice', legal_document_id||' v='||coalesce(knowledge_version_id::text,'-')||' '||notice_kind||' '||coalesce(old_status,'-')||'->'||new_status FROM validity_notice ORDER BY id;
  PERFORM pg_temp.expect('relation-kind', format('INSERT INTO legal_document_relation(from_document_id,to_document_id,relation_kind,effective_on) VALUES (%s,%s,%L,%L)',d2,d8,'xoa','2026-07-01'), '23514');

  -- van ban: quy trinh duyet
  INSERT INTO legal_document(issuing_organization_id,document_number,title,document_kind,issued_on,effective_from) VALUES (org,'99/2026/ND-CP','ND thu','nghi_dinh','2026-12-01','2027-02-01') RETURNING id INTO dn;
  PERFORM usp_legal_document_transition(dn,ed,'content_check','đã nhập và đối chiếu');
  PERFORM usp_legal_document_transition(dn,ed,'submit');
  PERFORM pg_temp.expect('doc-self-approve', format('SELECT usp_legal_document_transition(%s,%s,%L)',dn,ed,'approve'), '56152');
  PERFORM usp_legal_document_transition(dn,rv,'approve');
  PERFORM pg_temp.expect('doc-publish-by-reviewer', format('SELECT usp_legal_document_transition(%s,%s,%L)',dn,rv,'publish'), '56152');
  PERFORM pg_temp.ok('doc-publish by admin', format('SELECT usp_legal_document_transition(%s,%s,%L)',dn,ad,'publish'));
  PERFORM usp_refresh_legal_validity(NULL);
  INSERT INTO r(label,result) SELECT 'doc', editorial_status||' '||validity_status||' next='||next_check_at FROM legal_document WHERE id=dn;

  -- hoi thoai
  INSERT INTO conversation(started_at,retention_until,consent_given_at,consent_version,client_token_hash) VALUES (now(),now()+interval '30 days',now(),'v1',tok) RETURNING id INTO c;
  INSERT INTO message(conversation_id,sequence_no,sender_role,message_text,sent_at) VALUES (c,1,'user','xin chao',now());
  PERFORM pg_temp.expect('wrong-token', format('SELECT usp_delete_conversation(%s,%L::bytea)',c,'\x00'), '56162');
  PERFORM usp_delete_conversation(c,tok);
  INSERT INTO r(label,result) SELECT 'conv_left', count(*)::text FROM conversation WHERE id=c;
  PERFORM pg_temp.expect('retention', 'INSERT INTO conversation(started_at,retention_until) VALUES (now(), now()+interval ''1000 days'')', '23514');
  PERFORM pg_temp.expect('pii', format('INSERT INTO content_report(version_id,reason_kind,report_text,report_status,created_at) VALUES (%s,%L,%L,%L,now())',v,'incorrect','goi 0912345678 nhe','pending'), '23514');
  PERFORM pg_temp.expect('kind-domain', format('INSERT INTO knowledge_item(domain_id,kind,business_code,canonical_title,created_by,created_at) VALUES (%s,%L,%L,%L,%s,now())',dom,'benefit','X2','x',ed), '57001');
  PERFORM pg_temp.expect('domain-locked', 'UPDATE domain SET code=''SCAM'' WHERE code=''LEGAL''', '57002');
  PERFORM pg_temp.ok('site-feedback', 'SELECT * FROM usp_site_feedback_submit(''question'',''Hoi thu'',''Noi dung cau hoi thu nghiem'')');
END $$;
SELECT n, label, result FROM r ORDER BY n;
SELECT target_kind, count(*) FROM v_post_review_due GROUP BY 1;
SELECT has_table_privilege('anon','app_user','SELECT') AS anon_can_read_users, has_function_privilege('anon','usp_publish_knowledge_version(bigint,bigint)','EXECUTE') AS anon_can_publish;
