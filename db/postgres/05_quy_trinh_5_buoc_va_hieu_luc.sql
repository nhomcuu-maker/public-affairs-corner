-- ============================================================================
-- GocDanSinh - PostgreSQL / Supabase
-- 05_quy_trinh_5_buoc_va_hieu_luc.sql = BAN DONG BO cua sql/13_Quy_Trinh_5_Buoc_Va_Hieu_Luc.sql
-- Cung ten bang/cot/rang buoc/thu tuc/ma loi. Sua file nay thi sua ca file SQL Server.
--   (1) Tiep nhan & doi chieu  (2) Kiem tra tu dong  (3) Phan loai & kiem duyet
--   (4) Phe duyet cong bo      (5) Quan ly hieu luc & hau kiem
-- Kem theo: dong y & xoa hoi thoai (Luat 91/2025/QH15, ND 356/2025/ND-CP), rang buoc
-- liet ke, so dang ky phien ban schema, vai tro viewer.
-- Chay sau 04_triggers_and_security.sql. Chay lai an toan.
-- ============================================================================

-- ============ 0. SO DANG KY PHIEN BAN SCHEMA ============
CREATE TABLE IF NOT EXISTS schema_migration (
    migration_code TEXT NOT NULL,
    description TEXT NOT NULL,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    applied_by TEXT NOT NULL DEFAULT current_user,
    CONSTRAINT PK_schema_migration PRIMARY KEY (migration_code)
);
INSERT INTO schema_migration(migration_code, description)
VALUES ('M00_BASELINE_01_12', 'Baseline: sql/01, 03, 07, 10, 11, 12 da co truoc khi co bang dang ky')
ON CONFLICT (migration_code) DO NOTHING;

-- Co "da chay 05 lan dau chua" de cac buoc chuyen du lieu chi chay mot lan.
CREATE TEMP TABLE IF NOT EXISTS gds_m13_first_run AS
SELECT NOT EXISTS (SELECT 1 FROM schema_migration WHERE migration_code = 'M13_QUY_TRINH_5_BUOC') AS first_run;

-- ============ 1. VAI TRO ============
INSERT INTO role(role_code, role_name) VALUES
  ('author',    'Biên tập viên (tiếp nhận và đối chiếu)'),
  ('editor',    'Biên tập viên chính'),
  ('reviewer',  'Kiểm duyệt viên (xác minh nội dung rủi ro cao)'),
  ('publisher', 'Người phê duyệt công bố'),
  ('admin',     'Quản trị hệ thống'),
  ('viewer',    'Người xem (chỉ đọc)')
ON CONFLICT (role_code) DO UPDATE SET role_name = EXCLUDED.role_name
WHERE role.role_name IS DISTINCT FROM EXCLUDED.role_name;

-- Them rang buoc neu chua co (ten trung SQL Server).
CREATE OR REPLACE FUNCTION gds_add_constraint(p_table TEXT, p_name TEXT, p_def TEXT) RETURNS VOID
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = lower(p_name) AND conrelid = p_table::regclass) THEN
    EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I %s', p_table, lower(p_name), p_def);
  END IF;
END;
$$;

-- ============ 2. RANG BUOC GIA TRI LIET KE ============
SELECT gds_add_constraint('app_user', 'CK_gds_account_status',
  $c$CHECK (account_status IN ('active','pending','disabled','locked'))$c$);
SELECT gds_add_constraint('source', 'CK_gds_source_kind',
  $c$CHECK (source_kind IN ('official_legal','official_portal','official_procedure','official_warning',
                           'official_rss','official_news','police_warning','local_authority',
                           'press','synthetic','other'))$c$);
SELECT gds_add_constraint('legal_document', 'CK_gds_document_kind',
  $c$CHECK (document_kind IN ('hien_phap','bo_luat','luat','nghi_quyet','phap_lenh','lenh',
                             'nghi_dinh','quyet_dinh','thong_tu','thong_tu_lien_tich','chi_thi',
                             'van_ban_hop_nhat','cong_van','huong_dan','khac'))$c$);
SELECT gds_add_constraint('moderation_event', 'CK_gds_moderation_action',
  $c$CHECK (action IN ('create','edit','revise','submit','evidence_attach','evidence_check',
                      'content_check','auto_check','classify','approve','reject',
                      'publish','publish_note','withdraw','post_review','archive'))$c$);
-- Quan he van ban: from = van ban MOI (tac dong), to = van ban CU (bi tac dong).
SELECT gds_add_constraint('legal_document_relation', 'CK_gds_relation_kind',
  $c$CHECK (relation_kind IN ('sua_doi','bo_sung','thay_the','thay_the_mot_phan','bai_bo',
                             'bai_bo_mot_phan','huong_dan','dinh_chinh','dan_chieu'))$c$);

-- content_report: noi dung nguoi dan gui, KHONG duoc chua so dien thoai/CCCD/email.
UPDATE content_report SET report_text = '[Đã ẩn vì có thể chứa dữ liệu cá nhân]'
 WHERE report_text ~ '[0-9]{9}' OR report_text LIKE '%_@_%._%';
SELECT gds_add_constraint('content_report', 'CK_gds_report_reason',
  $c$CHECK (reason_kind IN ('incorrect','outdated','missing_source','unclear','unsafe','other'))$c$);
SELECT gds_add_constraint('content_report', 'CK_gds_report_status',
  $c$CHECK (report_status IN ('pending','reviewing','resolved','dismissed'))$c$);
SELECT gds_add_constraint('content_report', 'CK_gds_report_resolved',
  $c$CHECK (report_status NOT IN ('resolved','dismissed') OR (resolved_by IS NOT NULL AND resolved_at IS NOT NULL))$c$);
SELECT gds_add_constraint('content_report', 'CK_gds_report_text_safe',
  $c$CHECK (char_length(report_text) BETWEEN 1 AND 1000 AND report_text !~ '[0-9]{9}' AND report_text NOT LIKE '%_@_%._%')$c$);

-- ============ 3. VAN BAN PHAP LUAT: HIEU LUC + QUY TRINH DUYET ============
ALTER TABLE legal_document
  ADD COLUMN IF NOT EXISTS validity_status TEXT NOT NULL DEFAULT 'chua_xac_dinh',
  ADD COLUMN IF NOT EXISTS applicable_scope TEXT NULL,
  ADD COLUMN IF NOT EXISTS editorial_status TEXT NOT NULL DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS is_legacy_import BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS entered_by BIGINT NULL,
  ADD COLUMN IF NOT EXISTS content_checked_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS approved_by BIGINT NULL,
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS published_by BIGINT NULL,
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS last_checked_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS last_checked_by BIGINT NULL,
  ADD COLUMN IF NOT EXISTS next_check_at DATE NULL;

-- Van ban da nap truoc quy trinh: coi la da cong bo (legacy) va dua vao hang doi hau kiem ngay.
UPDATE legal_document
   SET editorial_status = 'published', is_legacy_import = TRUE,
       published_at = NOW(), next_check_at = CURRENT_DATE
 WHERE (SELECT first_run FROM gds_m13_first_run) AND editorial_status = 'draft' AND published_at IS NULL;

SELECT gds_add_constraint('legal_document', 'FK_gds_legal_entered_by', 'FOREIGN KEY (entered_by) REFERENCES app_user(id)');
SELECT gds_add_constraint('legal_document', 'FK_gds_legal_approved_by', 'FOREIGN KEY (approved_by) REFERENCES app_user(id)');
SELECT gds_add_constraint('legal_document', 'FK_gds_legal_published_by', 'FOREIGN KEY (published_by) REFERENCES app_user(id)');
SELECT gds_add_constraint('legal_document', 'FK_gds_legal_checked_by', 'FOREIGN KEY (last_checked_by) REFERENCES app_user(id)');
SELECT gds_add_constraint('legal_document', 'CK_gds_legal_validity',
  $c$CHECK (validity_status IN ('chua_xac_dinh','chua_hieu_luc','con_hieu_luc','het_hieu_luc_mot_phan','het_hieu_luc','ngung_hieu_luc'))$c$);
SELECT gds_add_constraint('legal_document', 'CK_gds_legal_editorial',
  $c$CHECK (editorial_status IN ('draft','review','rejected','approved','published','archived'))$c$);
SELECT gds_add_constraint('legal_document', 'CK_gds_legal_approved',
  $c$CHECK (editorial_status NOT IN ('approved','published','archived') OR is_legacy_import OR (approved_by IS NOT NULL AND approved_at IS NOT NULL))$c$);
SELECT gds_add_constraint('legal_document', 'CK_gds_legal_published',
  $c$CHECK (editorial_status NOT IN ('published','archived') OR published_at IS NOT NULL)$c$);
SELECT gds_add_constraint('legal_document', 'CK_gds_legal_no_self_approval',
  $c$CHECK (approved_by IS NULL OR entered_by IS NULL OR approved_by <> entered_by)$c$);
SELECT gds_add_constraint('legal_document', 'CK_gds_legal_no_self_publish',
  $c$CHECK (published_by IS NULL OR ((entered_by IS NULL OR published_by <> entered_by) AND (approved_by IS NULL OR published_by <> approved_by)))$c$);
CREATE INDEX IF NOT EXISTS IX_gds_legal_next_check ON legal_document(next_check_at) INCLUDE (validity_status, editorial_status)
  WHERE next_check_at IS NOT NULL;

-- Lich su duyet van ban (chi them, khong sua/xoa).
CREATE TABLE IF NOT EXISTS legal_document_event (
    id BIGINT GENERATED BY DEFAULT AS IDENTITY NOT NULL,
    legal_document_id BIGINT NOT NULL,
    actor_id BIGINT NOT NULL,
    action TEXT NOT NULL,
    from_status TEXT NOT NULL,
    to_status TEXT NOT NULL,
    reason_note TEXT NULL,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT PK_legal_document_event PRIMARY KEY (id),
    CONSTRAINT FK_gds_legal_event_doc FOREIGN KEY (legal_document_id) REFERENCES legal_document(id),
    CONSTRAINT FK_gds_legal_event_actor FOREIGN KEY (actor_id) REFERENCES app_user(id),
    CONSTRAINT CK_gds_legal_event_action CHECK (action IN ('submit','content_check','approve','reject','publish','archive','post_check'))
);
DROP TRIGGER IF EXISTS trg_gds_legal_document_event_immutable ON legal_document_event;
CREATE TRIGGER trg_gds_legal_document_event_immutable BEFORE UPDATE OR DELETE ON legal_document_event
  FOR EACH ROW EXECUTE FUNCTION gds_trg_append_only('56101', 'Legal document event rows may not be updated or deleted');
DROP TRIGGER IF EXISTS trg_gds_legal_document_event_no_truncate ON legal_document_event;
CREATE TRIGGER trg_gds_legal_document_event_no_truncate BEFORE TRUNCATE ON legal_document_event
  FOR EACH STATEMENT EXECUTE FUNCTION gds_trg_append_only('56101', 'Legal document event rows may not be updated or deleted');

-- Thong bao hieu luc: van ban doi trang thai, noi dung dang cong bo co can cu het hieu luc.
CREATE TABLE IF NOT EXISTS validity_notice (
    id BIGINT GENERATED BY DEFAULT AS IDENTITY NOT NULL,
    legal_document_id BIGINT NOT NULL,
    knowledge_version_id BIGINT NULL,
    notice_kind TEXT NOT NULL,
    old_status TEXT NULL,
    new_status TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_by BIGINT NULL,
    resolved_at TIMESTAMPTZ NULL,
    resolution_note TEXT NULL,
    CONSTRAINT PK_validity_notice PRIMARY KEY (id),
    CONSTRAINT FK_gds_notice_doc FOREIGN KEY (legal_document_id) REFERENCES legal_document(id),
    CONSTRAINT FK_gds_notice_version FOREIGN KEY (knowledge_version_id) REFERENCES knowledge_version(id),
    CONSTRAINT FK_gds_notice_resolver FOREIGN KEY (resolved_by) REFERENCES app_user(id),
    CONSTRAINT CK_gds_notice_kind CHECK (notice_kind IN ('doi_trang_thai','can_cu_het_hieu_luc')),
    CONSTRAINT CK_gds_notice_target CHECK ((notice_kind = 'can_cu_het_hieu_luc' AND knowledge_version_id IS NOT NULL)
                                       OR (notice_kind = 'doi_trang_thai' AND knowledge_version_id IS NULL)),
    CONSTRAINT CK_gds_notice_resolved CHECK ((resolved_by IS NULL AND resolved_at IS NULL) OR (resolved_by IS NOT NULL AND resolved_at IS NOT NULL))
);
-- SQL Server coi hai NULL la trung trong UNIQUE; PostgreSQL thi khong -> dung COALESCE.
CREATE UNIQUE INDEX IF NOT EXISTS UX_gds_notice_open
  ON validity_notice(legal_document_id, COALESCE(knowledge_version_id, 0), notice_kind, new_status)
  WHERE resolved_at IS NULL;

-- ============ 4. NOI DUNG: COT CHO QUY TRINH 5 BUOC + HAU KIEM ============
ALTER TABLE knowledge_version
  ADD COLUMN IF NOT EXISTS content_checked_by BIGINT NULL,
  ADD COLUMN IF NOT EXISTS content_checked_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS auto_check_result TEXT NULL,
  ADD COLUMN IF NOT EXISTS auto_check_note TEXT NULL,
  ADD COLUMN IF NOT EXISTS auto_checked_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS risk_level TEXT NULL,
  ADD COLUMN IF NOT EXISTS review_track TEXT NULL,
  ADD COLUMN IF NOT EXISTS classified_by BIGINT NULL,
  ADD COLUMN IF NOT EXISTS classified_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS next_review_at DATE NULL,
  ADD COLUMN IF NOT EXISTS last_reviewed_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS last_reviewed_by BIGINT NULL;
SELECT gds_add_constraint('knowledge_version', 'FK_gds_version_checked_by', 'FOREIGN KEY (content_checked_by) REFERENCES app_user(id)');
SELECT gds_add_constraint('knowledge_version', 'FK_gds_version_classified_by', 'FOREIGN KEY (classified_by) REFERENCES app_user(id)');
SELECT gds_add_constraint('knowledge_version', 'FK_gds_version_reviewed_by', 'FOREIGN KEY (last_reviewed_by) REFERENCES app_user(id)');
SELECT gds_add_constraint('knowledge_version', 'CK_gds_version_auto_check',
  $c$CHECK (auto_check_result IS NULL OR auto_check_result IN ('dat','canh_bao','khong_dat'))$c$);
SELECT gds_add_constraint('knowledge_version', 'CK_gds_version_risk', $c$CHECK (risk_level IS NULL OR risk_level IN ('thap','cao'))$c$);
SELECT gds_add_constraint('knowledge_version', 'CK_gds_version_track', $c$CHECK (review_track IS NULL OR review_track IN ('nhanh','xac_minh'))$c$);
SELECT gds_add_constraint('knowledge_version', 'CK_gds_version_track_needs_risk',
  $c$CHECK ((risk_level IS NULL AND review_track IS NULL) OR (risk_level IS NOT NULL AND review_track IS NOT NULL))$c$);
SELECT gds_add_constraint('knowledge_version', 'CK_gds_version_high_risk_verify',
  $c$CHECK (risk_level IS NULL OR risk_level <> 'cao' OR review_track = 'xac_minh')$c$);
SELECT gds_add_constraint('knowledge_version', 'CK_gds_version_checked_pair',
  $c$CHECK ((content_checked_by IS NULL AND content_checked_at IS NULL) OR (content_checked_by IS NOT NULL AND content_checked_at IS NOT NULL))$c$);
SELECT gds_add_constraint('knowledge_version', 'CK_gds_version_auto_pair',
  $c$CHECK ((auto_check_result IS NULL AND auto_checked_at IS NULL) OR (auto_check_result IS NOT NULL AND auto_checked_at IS NOT NULL))$c$);
SELECT gds_add_constraint('knowledge_version', 'CK_gds_version_classified_pair',
  $c$CHECK (((classified_by IS NULL AND classified_at IS NULL) OR (classified_by IS NOT NULL AND classified_at IS NOT NULL))
        AND ((classified_by IS NULL AND risk_level IS NULL) OR (classified_by IS NOT NULL AND risk_level IS NOT NULL)))$c$);
SELECT gds_add_constraint('knowledge_version', 'CK_gds_version_reviewed_pair',
  $c$CHECK ((last_reviewed_by IS NULL AND last_reviewed_at IS NULL) OR (last_reviewed_by IS NOT NULL AND last_reviewed_at IS NOT NULL))$c$);
CREATE INDEX IF NOT EXISTS IX_gds_version_next_review ON knowledge_version(next_review_at) INCLUDE (item_id, editorial_status, withdrawn_at)
  WHERE next_review_at IS NOT NULL;

-- Ban da cong bo truoc quy trinh: dat lich hau kiem 180 ngay (lua dao: 90 ngay).
UPDATE knowledge_version v
   SET next_review_at = (v.published_at::DATE + CASE WHEN i.kind = 'scam' THEN 90 ELSE 180 END)
  FROM knowledge_item i
 WHERE i.id = v.item_id AND (SELECT first_run FROM gds_m13_first_run)
   AND v.editorial_status = 'published' AND v.next_review_at IS NULL;

-- Cac cot cua buoc 1-3 bi khoa khi phien ban da approved/published (cot hau kiem van sua duoc).
CREATE OR REPLACE FUNCTION gds_trg_version_workflow_locked() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.editorial_status IN ('approved','published') AND (
       NEW.content_checked_by IS DISTINCT FROM OLD.content_checked_by OR
       NEW.content_checked_at IS DISTINCT FROM OLD.content_checked_at OR
       NEW.auto_check_result IS DISTINCT FROM OLD.auto_check_result OR
       NEW.auto_check_note IS DISTINCT FROM OLD.auto_check_note OR
       NEW.auto_checked_at IS DISTINCT FROM OLD.auto_checked_at OR
       NEW.risk_level IS DISTINCT FROM OLD.risk_level OR
       NEW.review_track IS DISTINCT FROM OLD.review_track OR
       NEW.classified_by IS DISTINCT FROM OLD.classified_by OR
       NEW.classified_at IS DISTINCT FROM OLD.classified_at) THEN
    PERFORM gds_throw(56102, 'Workflow fields (steps 1-3) are locked after approval');
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_gds_version_workflow_locked ON knowledge_version;
CREATE TRIGGER trg_gds_version_workflow_locked BEFORE UPDATE ON knowledge_version
  FOR EACH ROW EXECUTE FUNCTION gds_trg_version_workflow_locked();

-- Luat 4 mat cua quy trinh 5 buoc, ap ngay khi ghi su kien approve/publish (trong giao dich cua thu tuc).
CREATE OR REPLACE FUNCTION gds_trg_five_step_rules() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
DECLARE v RECORD; v_submitter BIGINT; v_kind TEXT;
BEGIN
  IF NEW.action NOT IN ('approve','publish') THEN RETURN NULL; END IF;
  SELECT * INTO v FROM knowledge_version WHERE id = NEW.version_id;
  -- Buoc 2: ket qua kiem tra tu dong "khong_dat" chan phe duyet va cong bo.
  IF v.auto_check_result = 'khong_dat' THEN
    PERFORM gds_throw(56103, 'Automatic check failed (khong_dat); fix content and re-run the check');
  END IF;
  -- Nguoi kiem duyet/cong bo khong duoc la nguoi tao, nguoi gui duyet hoac nguoi doi chieu (buoc 1).
  SELECT m.actor_id INTO v_submitter FROM moderation_event m
   WHERE m.version_id = NEW.version_id AND m.action = 'submit' AND m.id < NEW.id
   ORDER BY m.occurred_at DESC, m.id DESC LIMIT 1;
  IF NEW.actor_id = v.created_by OR NEW.actor_id = v_submitter OR NEW.actor_id = v.content_checked_by THEN
    PERFORM gds_throw(56104, 'Self-approval forbidden: reviewer/publisher must differ from author, submitter and content checker');
  END IF;
  IF NEW.action = 'publish' THEN
    -- Buoc 3-4: luong xac minh (rui ro cao hoac chua phan loai) can nguoi cong bo KHAC nguoi kiem duyet.
    IF coalesce(v.review_track, 'xac_minh') = 'xac_minh' AND NEW.actor_id = v.approved_by THEN
      PERFORM gds_throw(56105, 'Verification track requires a publisher different from the reviewer');
    END IF;
    -- Buoc 5: dat lich hau kiem mac dinh khi cong bo.
    IF v.next_review_at IS NULL THEN
      SELECT kind INTO v_kind FROM knowledge_item WHERE id = v.item_id;
      UPDATE knowledge_version SET next_review_at = NEW.occurred_at::DATE + CASE WHEN v_kind = 'scam' THEN 90 ELSE 180 END
       WHERE id = NEW.version_id;
    END IF;
  END IF;
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS trg_gds_five_step_rules ON moderation_event;
CREATE TRIGGER trg_gds_five_step_rules AFTER INSERT ON moderation_event
  FOR EACH ROW EXECUTE FUNCTION gds_trg_five_step_rules();

-- ============ 5. THU TUC BUOC 1-3 VA HAU KIEM ============
-- Buoc 1: Bien tap vien xac nhan da doi chieu noi dung voi van ban goc.
CREATE OR REPLACE FUNCTION usp_record_content_check(p_version_id BIGINT, p_actor_user_id BIGINT, p_note TEXT)
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE v_status TEXT; v_now TIMESTAMPTZ := clock_timestamp();
BEGIN
  SELECT editorial_status INTO v_status FROM knowledge_version WHERE id = p_version_id FOR UPDATE;
  IF v_status IS NULL THEN PERFORM gds_throw(56110, 'Knowledge version missing'); END IF;
  IF v_status NOT IN ('draft','review') THEN PERFORM gds_throw(56111, 'Content check only for draft/review versions'); END IF;
  IF NULLIF(btrim(p_note), '') IS NULL THEN PERFORM gds_throw(56112, 'Content check note required'); END IF;
  IF NOT gds_has_role(p_actor_user_id, ARRAY['author','editor','admin']) THEN PERFORM gds_throw(56113, 'Editor role required'); END IF;
  UPDATE knowledge_version SET content_checked_by = p_actor_user_id, content_checked_at = v_now WHERE id = p_version_id;
  INSERT INTO moderation_event(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
  VALUES (p_version_id, p_actor_user_id, 'content_check', v_status, v_status, p_note, v_now);
END;
$$;

-- Buoc 2: kiem tra tu dong. khong_dat = thieu dieu kien bat buoc; canh_bao = can nguoi xem xet.
CREATE OR REPLACE FUNCTION usp_run_auto_check(p_version_id BIGINT, p_actor_user_id BIGINT)
RETURNS TABLE (auto_check_result TEXT, auto_check_note TEXT)
LANGUAGE plpgsql AS $$
DECLARE
  v_status TEXT; v_kind TEXT; v_item_id BIGINT; v_from DATE; v_title TEXT; v_summary TEXT; v_body TEXT;
  v_now TIMESTAMPTZ := clock_timestamp(); v_fail TEXT := ''; v_warn TEXT := ''; v_result TEXT; v_note TEXT;
BEGIN
  SELECT v.editorial_status, i.kind, v.item_id, v.effective_from, v.title, v.summary, v.body_markdown
    INTO v_status, v_kind, v_item_id, v_from, v_title, v_summary, v_body
  FROM knowledge_version v JOIN knowledge_item i ON i.id = v.item_id
  WHERE v.id = p_version_id FOR UPDATE OF v;
  IF v_status IS NULL THEN PERFORM gds_throw(56120, 'Knowledge version missing'); END IF;
  IF v_status NOT IN ('draft','review') THEN PERFORM gds_throw(56121, 'Automatic check only for draft/review versions'); END IF;
  IF NOT EXISTS (SELECT 1 FROM app_user WHERE id = p_actor_user_id AND account_status = 'active') THEN
    PERFORM gds_throw(56122, 'Active actor required');
  END IF;

  IF char_length(btrim(v_title)) < 5 THEN v_fail := v_fail || 'Tiêu đề quá ngắn; '; END IF;
  IF char_length(btrim(v_body)) < 50 THEN v_fail := v_fail || 'Nội dung quá ngắn; '; END IF;
  IF char_length(btrim(v_summary)) < 10 THEN v_warn := v_warn || 'Tóm tắt quá ngắn; '; END IF;
  IF v_from IS NULL THEN v_fail := v_fail || 'Thiếu ngày hiệu lực; '; END IF;
  IF NOT EXISTS (SELECT 1 FROM item_scope WHERE version_id = p_version_id) THEN v_fail := v_fail || 'Thiếu phạm vi áp dụng; '; END IF;
  IF NOT EXISTS (SELECT 1 FROM knowledge_version_source WHERE version_id = p_version_id) THEN v_fail := v_fail || 'Thiếu nguồn chứng cứ; '; END IF;
  IF EXISTS (
       SELECT 1 FROM knowledge_version_source ks
       LEFT JOIN LATERAL (SELECT sv.decision, sv.valid_until FROM source_verification sv
                          WHERE sv.source_snapshot_id = ks.snapshot_id AND sv.verified_at <= v_now
                          ORDER BY sv.verified_at DESC, sv.id DESC LIMIT 1) r ON TRUE
       WHERE ks.version_id = p_version_id
         AND (r.decision IS NULL OR r.decision <> 'accepted' OR (r.valid_until IS NOT NULL AND r.valid_until <= v_now))) THEN
    v_warn := v_warn || 'Có nguồn chưa được xác minh hoặc đã hết hạn xác minh; ';
  END IF;
  IF v_kind IN ('procedure','benefit') AND NOT EXISTS (
       SELECT 1 FROM knowledge_version_source ks JOIN source_snapshot ss ON ss.id = ks.snapshot_id
       JOIN source s ON s.id = ss.source_id WHERE ks.version_id = p_version_id AND s.trust_tier <= 2) THEN
    v_fail := v_fail || 'Hướng dẫn pháp lý cần nguồn chính thống (mức tin cậy 1-2); ';
  END IF;
  IF v_kind IN ('procedure','benefit')
     AND NOT EXISTS (SELECT 1 FROM knowledge_basis_document WHERE knowledge_version_id = p_version_id)
     AND NOT EXISTS (SELECT 1 FROM knowledge_basis_provision WHERE knowledge_version_id = p_version_id) THEN
    v_fail := v_fail || 'Thiếu căn cứ pháp lý; ';
  END IF;
  IF EXISTS (
       SELECT 1 FROM legal_document d
       WHERE d.validity_status IN ('het_hieu_luc','ngung_hieu_luc')
         AND (d.id IN (SELECT legal_document_id FROM knowledge_basis_document WHERE knowledge_version_id = p_version_id)
           OR d.id IN (SELECT lp.legal_document_id FROM knowledge_basis_provision kbp
                       JOIN legal_provision_version lpv ON lpv.id = kbp.provision_version_id
                       JOIN legal_provision lp ON lp.id = lpv.provision_id
                       WHERE kbp.knowledge_version_id = p_version_id))) THEN
    v_fail := v_fail || 'Căn cứ pháp lý đã hết hiệu lực hoặc bị ngưng hiệu lực; ';
  END IF;
  IF EXISTS (
       SELECT 1 FROM legal_document d
       WHERE (d.validity_status IN ('het_hieu_luc_mot_phan','chua_xac_dinh') OR d.editorial_status NOT IN ('published'))
         AND d.id IN (SELECT legal_document_id FROM knowledge_basis_document WHERE knowledge_version_id = p_version_id)) THEN
    v_warn := v_warn || 'Căn cứ pháp lý hết hiệu lực một phần, chưa xác định hiệu lực hoặc chưa được công bố; ';
  END IF;
  IF EXISTS (SELECT 1 FROM knowledge_version v2
             WHERE v2.item_id = v_item_id AND v2.id <> p_version_id AND v2.editorial_status IN ('draft','review')) THEN
    v_warn := v_warn || 'Mục này đang có bản nháp/bản chờ duyệt khác; ';
  END IF;

  v_result := CASE WHEN v_fail <> '' THEN 'khong_dat' WHEN v_warn <> '' THEN 'canh_bao' ELSE 'dat' END;
  v_note := left(CASE WHEN v_fail <> '' THEN 'LỖI: ' || v_fail ELSE '' END
              || CASE WHEN v_warn <> '' THEN 'CẢNH BÁO: ' || v_warn ELSE '' END
              || CASE WHEN v_result = 'dat' THEN 'Đạt tất cả tiêu chí tự động.' ELSE '' END, 2000);
  UPDATE knowledge_version SET auto_check_result = v_result, auto_check_note = v_note, auto_checked_at = v_now
   WHERE id = p_version_id;
  INSERT INTO moderation_event(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
  VALUES (p_version_id, p_actor_user_id, 'auto_check', v_status, v_status, left(v_result || ': ' || v_note, 1000), v_now);
  auto_check_result := v_result; auto_check_note := v_note;
  RETURN NEXT;
END;
$$;

-- Buoc 3: Kiem duyet vien phan loai rui ro. thap -> nhanh (duyet nhanh); cao -> xac_minh (bat buoc).
CREATE OR REPLACE FUNCTION usp_classify_knowledge_version(
  p_version_id BIGINT, p_actor_user_id BIGINT, p_risk_level TEXT, p_note TEXT)
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE v_status TEXT; v_created_by BIGINT; v_checked_by BIGINT; v_auto TEXT; v_track TEXT; v_now TIMESTAMPTZ := clock_timestamp();
BEGIN
  SELECT editorial_status, created_by, content_checked_by, auto_check_result
    INTO v_status, v_created_by, v_checked_by, v_auto
  FROM knowledge_version WHERE id = p_version_id FOR UPDATE;
  IF v_status IS NULL THEN PERFORM gds_throw(56130, 'Knowledge version missing'); END IF;
  IF v_status <> 'review' THEN PERFORM gds_throw(56131, 'Only submitted (review) versions can be classified'); END IF;
  IF p_risk_level IS NULL OR p_risk_level NOT IN ('thap','cao') THEN PERFORM gds_throw(56132, 'Risk level must be thap or cao'); END IF;
  IF v_auto IS NULL THEN PERFORM gds_throw(56133, 'Run the automatic check before classification'); END IF;
  IF v_auto = 'canh_bao' AND p_risk_level = 'thap' THEN
    PERFORM gds_throw(56134, 'Automatic check has warnings; low-risk fast track not allowed');
  END IF;
  IF NOT gds_has_role(p_actor_user_id, ARRAY['reviewer','publisher','admin']) THEN
    PERFORM gds_throw(56135, 'Reviewer or publisher role required');
  END IF;
  IF p_actor_user_id = v_created_by OR p_actor_user_id = v_checked_by THEN
    PERFORM gds_throw(56136, 'Author/content checker cannot classify own content');
  END IF;
  v_track := CASE WHEN p_risk_level = 'thap' THEN 'nhanh' ELSE 'xac_minh' END;
  UPDATE knowledge_version SET risk_level = p_risk_level, review_track = v_track,
         classified_by = p_actor_user_id, classified_at = v_now
   WHERE id = p_version_id;
  INSERT INTO moderation_event(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
  VALUES (p_version_id, p_actor_user_id, 'classify', v_status, v_status,
          left(p_risk_level || '/' || v_track || ': ' || coalesce(p_note, ''), 1000), v_now);
END;
$$;

-- Buoc 5: hau kiem noi dung dang cong bo.
CREATE OR REPLACE FUNCTION usp_record_post_review(
  p_version_id BIGINT, p_actor_user_id BIGINT, p_outcome TEXT, p_next_review_at DATE, p_note TEXT)
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE v_status TEXT; v_withdrawn TIMESTAMPTZ; v_now TIMESTAMPTZ := clock_timestamp();
BEGIN
  SELECT editorial_status, withdrawn_at INTO v_status, v_withdrawn FROM knowledge_version WHERE id = p_version_id FOR UPDATE;
  IF v_status IS NULL THEN PERFORM gds_throw(56140, 'Knowledge version missing'); END IF;
  IF v_status <> 'published' OR v_withdrawn IS NOT NULL THEN PERFORM gds_throw(56141, 'Post review only for active published versions'); END IF;
  IF p_outcome IS NULL OR p_outcome NOT IN ('con_phu_hop','can_cap_nhat') THEN
    PERFORM gds_throw(56142, 'Outcome must be con_phu_hop or can_cap_nhat (use withdraw procedure to withdraw)');
  END IF;
  IF NULLIF(btrim(p_note), '') IS NULL THEN PERFORM gds_throw(56143, 'Post review note required'); END IF;
  IF p_outcome = 'con_phu_hop' AND (p_next_review_at IS NULL OR p_next_review_at <= v_now::DATE) THEN
    PERFORM gds_throw(56144, 'Next review date must be in the future');
  END IF;
  IF NOT gds_has_role(p_actor_user_id, ARRAY['reviewer','publisher','admin']) THEN
    PERFORM gds_throw(56145, 'Reviewer or publisher role required');
  END IF;
  UPDATE knowledge_version
     SET last_reviewed_by = p_actor_user_id, last_reviewed_at = v_now,
         next_review_at = CASE WHEN p_outcome = 'con_phu_hop' THEN p_next_review_at ELSE v_now::DATE END
   WHERE id = p_version_id;
  IF p_outcome = 'con_phu_hop' THEN
    UPDATE validity_notice SET resolved_by = p_actor_user_id, resolved_at = v_now, resolution_note = left(p_note, 1000)
     WHERE knowledge_version_id = p_version_id AND resolved_at IS NULL;
  END IF;
  INSERT INTO moderation_event(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
  VALUES (p_version_id, p_actor_user_id, 'post_review', 'published', 'published', left(p_outcome || ': ' || p_note, 1000), v_now);
END;
$$;

-- ============ 6. VAN BAN PHAP LUAT: CHUYEN TRANG THAI THEO QUY TRINH ============
CREATE OR REPLACE FUNCTION usp_legal_document_transition(
  p_legal_document_id BIGINT, p_actor_user_id BIGINT, p_action TEXT, p_note TEXT DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE v_status TEXT; v_entered BIGINT; v_approved BIGINT; v_to TEXT; v_need TEXT[]; v_now TIMESTAMPTZ := clock_timestamp();
BEGIN
  SELECT editorial_status, entered_by, approved_by INTO v_status, v_entered, v_approved
  FROM legal_document WHERE id = p_legal_document_id FOR UPDATE;
  IF v_status IS NULL THEN PERFORM gds_throw(56150, 'Legal document missing'); END IF;
  v_to := CASE
    WHEN p_action = 'submit'        AND v_status IN ('draft','rejected') THEN 'review'
    WHEN p_action = 'content_check' AND v_status IN ('draft','review')   THEN v_status
    WHEN p_action = 'approve'       AND v_status = 'review'              THEN 'approved'
    WHEN p_action = 'reject'        AND v_status = 'review'              THEN 'rejected'
    WHEN p_action = 'publish'       AND v_status = 'approved'            THEN 'published'
    WHEN p_action = 'archive'       AND v_status = 'published'           THEN 'archived'
    WHEN p_action = 'post_check'    AND v_status = 'published'           THEN 'published' END;
  IF v_to IS NULL THEN PERFORM gds_throw(56151, 'Invalid legal document transition'); END IF;
  v_need := CASE WHEN p_action IN ('submit','content_check') THEN ARRAY['author','editor','admin']
                 WHEN p_action IN ('approve','reject') THEN ARRAY['reviewer','admin']
                 ELSE ARRAY['publisher','admin'] END;
  IF NOT gds_has_role(p_actor_user_id, v_need) THEN PERFORM gds_throw(56152, 'Role not permitted for this legal document action'); END IF;
  IF p_action IN ('reject','archive') AND NULLIF(btrim(p_note), '') IS NULL THEN PERFORM gds_throw(56153, 'Reason required'); END IF;
  IF p_action IN ('approve','reject') AND p_actor_user_id = v_entered THEN PERFORM gds_throw(56154, 'Self-approval forbidden'); END IF;
  IF p_action = 'publish' AND (p_actor_user_id = v_entered OR p_actor_user_id = v_approved) THEN
    PERFORM gds_throw(56155, 'Publisher must differ from editor and reviewer');
  END IF;
  UPDATE legal_document SET
      editorial_status = v_to,
      entered_by = CASE WHEN p_action IN ('submit','content_check') AND entered_by IS NULL THEN p_actor_user_id ELSE entered_by END,
      content_checked_at = CASE WHEN p_action = 'content_check' THEN v_now ELSE content_checked_at END,
      approved_by = CASE WHEN p_action = 'approve' THEN p_actor_user_id ELSE approved_by END,
      approved_at = CASE WHEN p_action = 'approve' THEN v_now ELSE approved_at END,
      published_by = CASE WHEN p_action = 'publish' THEN p_actor_user_id ELSE published_by END,
      published_at = CASE WHEN p_action = 'publish' THEN v_now ELSE published_at END,
      last_checked_by = CASE WHEN p_action IN ('publish','post_check') THEN p_actor_user_id ELSE last_checked_by END,
      last_checked_at = CASE WHEN p_action IN ('publish','post_check') THEN v_now ELSE last_checked_at END,
      next_check_at = CASE WHEN p_action IN ('publish','post_check') THEN v_now::DATE + 180 ELSE next_check_at END,
      is_legacy_import = CASE WHEN p_action = 'post_check' THEN FALSE ELSE is_legacy_import END
   WHERE id = p_legal_document_id;
  INSERT INTO legal_document_event(legal_document_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
  VALUES (p_legal_document_id, p_actor_user_id, p_action, v_status, v_to, p_note, v_now);
END;
$$;

-- ============ 7. TINH LAI HIEU LUC + THONG BAO HET HIEU LUC ============
CREATE OR REPLACE FUNCTION usp_refresh_legal_validity(p_as_of DATE DEFAULT NULL)
RETURNS TABLE (changed_documents INT)
LANGUAGE plpgsql AS $$
DECLARE v_as_of DATE := coalesce(p_as_of, CURRENT_DATE); v_count INT;
BEGIN
  -- Van ban bi thay the/bai bo toan bo: dong ngay het hieu luc neu chua co.
  UPDATE legal_document d SET effective_to = r.first_end
  FROM (SELECT rel.to_document_id, MIN(rel.effective_on) AS first_end FROM legal_document_relation rel
        WHERE rel.relation_kind IN ('thay_the','bai_bo') GROUP BY rel.to_document_id) r
  WHERE r.to_document_id = d.id AND d.effective_to IS NULL
    AND (d.effective_from IS NULL OR d.effective_from < r.first_end);

  CREATE TEMP TABLE IF NOT EXISTS gds_changed (id BIGINT PRIMARY KEY, old_status TEXT, new_status TEXT) ON COMMIT DROP;
  TRUNCATE gds_changed;
  WITH calc AS (
    SELECT d.id, d.validity_status AS old_status,
      CASE
        WHEN (d.effective_to IS NOT NULL AND d.effective_to <= v_as_of)
          OR EXISTS (SELECT 1 FROM legal_document_relation r WHERE r.to_document_id = d.id
                     AND r.relation_kind IN ('thay_the','bai_bo') AND r.effective_on <= v_as_of) THEN 'het_hieu_luc'
        WHEN d.effective_from IS NOT NULL AND d.effective_from > v_as_of THEN 'chua_hieu_luc'
        WHEN EXISTS (SELECT 1 FROM legal_document_relation r WHERE r.to_document_id = d.id
                     AND r.relation_kind IN ('thay_the_mot_phan','bai_bo_mot_phan') AND r.effective_on <= v_as_of) THEN 'het_hieu_luc_mot_phan'
        WHEN d.effective_from IS NOT NULL THEN 'con_hieu_luc'
        ELSE 'chua_xac_dinh' END AS new_status
    FROM legal_document d
    WHERE d.validity_status <> 'ngung_hieu_luc'   -- ngung hieu luc: do nguoi quyet dinh, khong tu tinh
  ), upd AS (
    UPDATE legal_document d SET validity_status = c.new_status
    FROM calc c WHERE c.id = d.id AND c.new_status <> c.old_status
    RETURNING d.id, c.old_status, c.new_status
  )
  INSERT INTO gds_changed SELECT * FROM upd;

  INSERT INTO validity_notice(legal_document_id, knowledge_version_id, notice_kind, old_status, new_status)
  SELECT c.id, NULL, 'doi_trang_thai', c.old_status, c.new_status FROM gds_changed c
  WHERE c.old_status <> 'chua_xac_dinh'   -- lan xac dinh dau tien khong phai la "thay doi"
    AND NOT EXISTS (SELECT 1 FROM validity_notice n WHERE n.legal_document_id = c.id AND n.knowledge_version_id IS NULL
                    AND n.notice_kind = 'doi_trang_thai' AND n.new_status = c.new_status AND n.resolved_at IS NULL);

  WITH affected AS (
    SELECT DISTINCT c.id AS legal_document_id, v.id AS version_id, c.new_status
    FROM gds_changed c
    JOIN (SELECT kbd.knowledge_version_id, kbd.legal_document_id FROM knowledge_basis_document kbd
          UNION
          SELECT kbp.knowledge_version_id, lp.legal_document_id FROM knowledge_basis_provision kbp
          JOIN legal_provision_version lpv ON lpv.id = kbp.provision_version_id
          JOIN legal_provision lp ON lp.id = lpv.provision_id) b ON b.legal_document_id = c.id
    JOIN knowledge_version v ON v.id = b.knowledge_version_id
    WHERE c.new_status IN ('het_hieu_luc','het_hieu_luc_mot_phan')
      AND v.editorial_status = 'published' AND v.withdrawn_at IS NULL
  )
  INSERT INTO validity_notice(legal_document_id, knowledge_version_id, notice_kind, old_status, new_status)
  SELECT a.legal_document_id, a.version_id, 'can_cu_het_hieu_luc', NULL, a.new_status FROM affected a
  WHERE NOT EXISTS (SELECT 1 FROM validity_notice n WHERE n.legal_document_id = a.legal_document_id
                    AND n.knowledge_version_id = a.version_id AND n.notice_kind = 'can_cu_het_hieu_luc'
                    AND n.new_status = a.new_status AND n.resolved_at IS NULL);

  -- Dua noi dung bi anh huong vao hang doi hau kiem ngay hom nay.
  UPDATE knowledge_version v SET next_review_at = v_as_of
   WHERE EXISTS (SELECT 1 FROM validity_notice n WHERE n.knowledge_version_id = v.id AND n.resolved_at IS NULL)
     AND (v.next_review_at IS NULL OR v.next_review_at > v_as_of);
  SELECT count(*) INTO v_count FROM gds_changed;
  changed_documents := v_count;
  RETURN NEXT;
END;
$$;

CREATE OR REPLACE FUNCTION gds_trg_relation_refresh_validity() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM usp_refresh_legal_validity(NULL);
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS trg_gds_relation_refresh_validity ON legal_document_relation;
CREATE TRIGGER trg_gds_relation_refresh_validity AFTER INSERT OR UPDATE OR DELETE ON legal_document_relation
  FOR EACH STATEMENT EXECUTE FUNCTION gds_trg_relation_refresh_validity();

-- Hang doi hau kiem den han (noi dung + van ban).
CREATE OR REPLACE VIEW v_post_review_due AS
SELECT 'knowledge_version'::TEXT AS target_kind, v.id AS target_id, v.title AS target_title,
       v.next_review_at AS due_on,
       (SELECT count(*) FROM validity_notice n WHERE n.knowledge_version_id = v.id AND n.resolved_at IS NULL)::INT AS open_notices
FROM knowledge_version v
WHERE v.editorial_status = 'published' AND v.withdrawn_at IS NULL AND v.next_review_at IS NOT NULL
UNION ALL
SELECT 'legal_document', d.id, d.document_number || ' - ' || d.title, d.next_check_at,
       (SELECT count(*) FROM validity_notice n WHERE n.legal_document_id = d.id AND n.knowledge_version_id IS NULL AND n.resolved_at IS NULL)::INT
FROM legal_document d
WHERE d.editorial_status = 'published' AND d.next_check_at IS NOT NULL;

-- ============ 8. HOI THOAI: DONG Y, XOA THEO YEU CAU, HET HAN LUU TRU ============
ALTER TABLE conversation
  ADD COLUMN IF NOT EXISTS consent_given_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS consent_version TEXT NULL,
  ADD COLUMN IF NOT EXISTS client_token_hash BYTEA NULL;
SELECT gds_add_constraint('conversation', 'CK_gds_conversation_consent',
  $c$CHECK ((consent_given_at IS NULL AND consent_version IS NULL) OR (consent_given_at IS NOT NULL AND consent_version IS NOT NULL))$c$);
SELECT gds_add_constraint('conversation', 'CK_gds_conversation_retention',
  $c$CHECK (retention_until > started_at AND retention_until <= started_at + INTERVAL '730 days')$c$);
SELECT gds_add_constraint('conversation', 'CK_gds_conversation_token_len',
  $c$CHECK (client_token_hash IS NULL OR octet_length(client_token_hash) = 32)$c$);
CREATE INDEX IF NOT EXISTS IX_gds_conversation_retention ON conversation(retention_until);
CREATE INDEX IF NOT EXISTS IX_gds_conversation_client ON conversation(client_token_hash) WHERE client_token_hash IS NOT NULL;

-- Xoa toan bo du lieu mot hoi thoai. Nguoi dan: dung token cua trinh duyet; quan tri: admin.
CREATE OR REPLACE FUNCTION usp_delete_conversation(
  p_conversation_id BIGINT, p_client_token_hash BYTEA DEFAULT NULL,
  p_actor_user_id BIGINT DEFAULT NULL, p_reason TEXT DEFAULT 'nguoi_dung_yeu_cau')
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE v_owner BYTEA; v_retention TIMESTAMPTZ; v_now TIMESTAMPTZ := clock_timestamp(); v_json TEXT;
BEGIN
  SELECT client_token_hash, retention_until INTO v_owner, v_retention FROM conversation WHERE id = p_conversation_id FOR UPDATE;
  IF NOT FOUND THEN PERFORM gds_throw(56160, 'Conversation not found'); END IF;
  IF p_reason IS NULL OR p_reason NOT IN ('nguoi_dung_yeu_cau','het_han_luu_tru','quan_tri') THEN
    PERFORM gds_throw(56161, 'Invalid deletion reason');
  END IF;
  IF NOT ((p_client_token_hash IS NOT NULL AND v_owner IS NOT NULL AND p_client_token_hash = v_owner)
       OR (p_reason = 'het_han_luu_tru' AND v_retention <= v_now)
       OR gds_has_role(p_actor_user_id, ARRAY['admin'])) THEN
    PERFORM gds_throw(56162, 'Not authorized to delete this conversation');
  END IF;
  PERFORM set_config('gds.purge', 'on', true);
  DELETE FROM answer_citation  WHERE conversation_id = p_conversation_id;
  DELETE FROM generated_answer WHERE conversation_id = p_conversation_id;
  DELETE FROM retrieval_result WHERE conversation_id = p_conversation_id;
  DELETE FROM retrieval_run    WHERE conversation_id = p_conversation_id;
  DELETE FROM query_analysis   WHERE conversation_id = p_conversation_id;
  DELETE FROM message          WHERE conversation_id = p_conversation_id;
  DELETE FROM conversation     WHERE id = p_conversation_id;
  PERFORM set_config('gds.purge', '', true);
  -- Nhat ky KHONG chua noi dung tro chuyen.
  v_json := json_build_object('reason', p_reason)::text;
  INSERT INTO audit_log(actor_id, entity_name, entity_id, action, change_json, occurred_at, entry_sha256)
  VALUES (p_actor_user_id, 'conversation', p_conversation_id, 'conversation_deleted', v_json, v_now,
          digest(gds_utf16le(p_conversation_id || '|' || v_json), 'sha256'));
END;
$$;

-- Chay dinh ky (hang ngay): xoa hoi thoai qua han luu tru.
CREATE OR REPLACE FUNCTION usp_purge_expired_conversations(p_batch_size INT DEFAULT 500)
RETURNS TABLE (purged_conversations INT) LANGUAGE plpgsql AS $$
DECLARE r RECORD; n INT := 0;
BEGIN
  FOR r IN SELECT id FROM conversation WHERE retention_until <= clock_timestamp() ORDER BY retention_until LIMIT p_batch_size LOOP
    PERFORM usp_delete_conversation(r.id, NULL, NULL, 'het_han_luu_tru');
    n := n + 1;
  END LOOP;
  purged_conversations := n;
  RETURN NEXT;
END;
$$;

-- ============ 9. QUYEN + BAO MAT CHO BANG/HAM MOI ============
ALTER TABLE schema_migration ENABLE ROW LEVEL SECURITY;
ALTER TABLE legal_document_event ENABLE ROW LEVEL SECURITY;
ALTER TABLE validity_notice ENABLE ROW LEVEL SECURITY;
DO $$
DECLARE f RECORD; r TEXT;
BEGIN
  FOR f IN SELECT p.oid::regprocedure AS sig, p.proname FROM pg_proc p
           WHERE p.pronamespace = 'public'::regnamespace
             AND p.proname IN ('usp_record_content_check','usp_run_auto_check','usp_classify_knowledge_version',
                               'usp_record_post_review','usp_legal_document_transition','usp_refresh_legal_validity',
                               'usp_delete_conversation','usp_purge_expired_conversations','gds_add_constraint',
                               'gds_trg_version_workflow_locked','gds_trg_five_step_rules','gds_trg_relation_refresh_validity') LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC', f.sig);
    IF f.proname LIKE 'usp\_%' THEN
      EXECUTE format('ALTER FUNCTION %s SECURITY DEFINER SET search_path = public', f.sig);
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'gocdansinh_workflow') THEN
        EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO gocdansinh_workflow', f.sig);
      END IF;
    END IF;
  END LOOP;
  FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON schema_migration, legal_document_event, validity_notice, v_post_review_due FROM %I', r);
    END IF;
  END LOOP;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'gocdansinh_reader') THEN
    GRANT SELECT ON schema_migration, legal_document_event, validity_notice, v_post_review_due TO gocdansinh_reader, gocdansinh_workflow;
  END IF;
END $$;

-- ============ 10. TINH HIEU LUC LAN DAU + GHI SO DANG KY ============
SELECT * FROM usp_refresh_legal_validity(NULL);
INSERT INTO schema_migration(migration_code, description)
VALUES ('M13_QUY_TRINH_5_BUOC', 'Quy trinh 5 buoc, hieu luc van ban, hau kiem, dong y/xoa hoi thoai, rang buoc liet ke, vai tro viewer')
ON CONFLICT (migration_code) DO NOTHING;
DROP TABLE IF EXISTS gds_m13_first_run;
