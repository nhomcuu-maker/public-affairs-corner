-- ============================================================================
-- 04_triggers_constraints_security.sql - GocDanSinh (PostgreSQL / Supabase)
-- Toàn bộ ràng buộc CHECK/FK, trigger bảo vệ dữ liệu, bật RLS & thu quyền anon/authenticated.
-- Đã hợp nhất bản mới nhất của các trigger (từ 04, 05, 18, 19, 21, 23, 28, 29).
-- ============================================================================

-- ============ 1. RÀNG BUỘC GIÁ TRỊ LIỆT KÊ & KHÓA NGOẠI QUY TRÌNH 5 BƯỚC ============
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
ALTER TABLE moderation_event DROP CONSTRAINT IF EXISTS CK_gds_moderation_action;
ALTER TABLE moderation_event ADD CONSTRAINT CK_gds_moderation_action
  CHECK (action IN ('create','edit','revise','submit','evidence_attach','evidence_check',
                    'content_check','auto_check','classify','approve','reject',
                    'publish','publish_note','withdraw','undo_withdraw','post_review','archive',
                    'update_link','dismiss_issue','propose_withdraw','decline_withdraw'));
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
-- Văn bản căn cứ: người duyệt/công bố phải khác người nhập, TRỪ Quản trị (PO chốt 02/01/2027).
ALTER TABLE legal_document DROP CONSTRAINT IF EXISTS CK_gds_legal_no_self_approval;
ALTER TABLE legal_document DROP CONSTRAINT IF EXISTS CK_gds_legal_no_self_publish;
CREATE OR REPLACE FUNCTION gds_trg_legal_no_self() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.approved_by = NEW.entered_by AND NOT gds_has_role(NEW.approved_by, ARRAY['admin']) THEN
    PERFORM gds_throw(56160, 'Self-approval forbidden for legal document');
  END IF;
  IF (NEW.published_by = NEW.entered_by OR NEW.published_by = NEW.approved_by)
     AND NOT gds_has_role(NEW.published_by, ARRAY['admin']) THEN
    PERFORM gds_throw(56161, 'Self-publish forbidden for legal document');
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_gds_legal_no_self ON legal_document;
CREATE TRIGGER trg_gds_legal_no_self BEFORE INSERT OR UPDATE OF entered_by, approved_by, published_by ON legal_document
  FOR EACH ROW EXECUTE FUNCTION gds_trg_legal_no_self();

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

SELECT gds_add_constraint('conversation', 'CK_gds_conversation_consent',
  $c$CHECK ((consent_given_at IS NULL AND consent_version IS NULL) OR (consent_given_at IS NOT NULL AND consent_version IS NOT NULL))$c$);
SELECT gds_add_constraint('conversation', 'CK_gds_conversation_retention',
  $c$CHECK (retention_until > started_at AND retention_until <= started_at + INTERVAL '730 days')$c$);
SELECT gds_add_constraint('conversation', 'CK_gds_conversation_token_len',
  $c$CHECK (client_token_hash IS NULL OR octet_length(client_token_hash) = 32)$c$);

-- ============ 2. TRIGGER BẢO VỆ DỮ LIỆU & BẢO MẬT GỐC (từ 04, 21, 29) ============
-- ============================================================================
-- GocDanSinh - PostgreSQL / Supabase: trigger bao ve du lieu + bao mat
-- Dich 1-1 28 trigger cua SQL Server (sql/01 muc 02, 04). Cung ma loi.
-- Sau do: bat RLS tren moi bang, thu quyen anon/authenticated (Supabase Data API),
-- tao 2 vai tro gocdansinh_reader / gocdansinh_workflow nhu SQL Server (muc 05).
-- Chay sau 03_functions.sql. Chay lai an toan.
-- ============================================================================

-- Thu tuc xoa hoi thoai (05) bat co nay trong giao dich de bo qua khoa cau tra loi cuoi.
CREATE OR REPLACE FUNCTION gds_purge_active() RETURNS BOOLEAN
LANGUAGE sql STABLE AS $$ SELECT coalesce(current_setting('gds.purge', true), '') = 'on'; $$;

-- 1-4. Lich su chi them: source_snapshot, source_verification, audit_log, moderation_event.
CREATE OR REPLACE FUNCTION gds_trg_append_only() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM gds_throw(TG_ARGV[0]::INT, TG_ARGV[1]);
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_gds_source_snapshot_immutable ON source_snapshot;
CREATE TRIGGER trg_gds_source_snapshot_immutable BEFORE UPDATE OR DELETE ON source_snapshot
  FOR EACH ROW EXECUTE FUNCTION gds_trg_append_only('53001', 'Historical source_snapshot rows may not be updated or deleted');
DROP TRIGGER IF EXISTS trg_gds_source_snapshot_no_truncate ON source_snapshot;
CREATE TRIGGER trg_gds_source_snapshot_no_truncate BEFORE TRUNCATE ON source_snapshot
  FOR EACH STATEMENT EXECUTE FUNCTION gds_trg_append_only('53001', 'Historical source_snapshot rows may not be updated or deleted');

DROP TRIGGER IF EXISTS trg_gds_source_verification_immutable ON source_verification;
CREATE TRIGGER trg_gds_source_verification_immutable BEFORE UPDATE OR DELETE ON source_verification
  FOR EACH ROW EXECUTE FUNCTION gds_trg_append_only('53002', 'Historical source_verification rows may not be updated or deleted');
DROP TRIGGER IF EXISTS trg_gds_source_verification_no_truncate ON source_verification;
CREATE TRIGGER trg_gds_source_verification_no_truncate BEFORE TRUNCATE ON source_verification
  FOR EACH STATEMENT EXECUTE FUNCTION gds_trg_append_only('53002', 'Historical source_verification rows may not be updated or deleted');

DROP TRIGGER IF EXISTS trg_gds_audit_immutable ON audit_log;
CREATE TRIGGER trg_gds_audit_immutable BEFORE UPDATE OR DELETE ON audit_log
  FOR EACH ROW EXECUTE FUNCTION gds_trg_append_only('53003', 'Audit log rows may not be updated or deleted');
DROP TRIGGER IF EXISTS trg_gds_audit_no_truncate ON audit_log;
CREATE TRIGGER trg_gds_audit_no_truncate BEFORE TRUNCATE ON audit_log
  FOR EACH STATEMENT EXECUTE FUNCTION gds_trg_append_only('53003', 'Audit log rows may not be updated or deleted');

DROP TRIGGER IF EXISTS trg_gds_moderation_event_immutable ON moderation_event;
CREATE TRIGGER trg_gds_moderation_event_immutable BEFORE UPDATE OR DELETE ON moderation_event
  FOR EACH ROW EXECUTE FUNCTION gds_trg_append_only('53004', 'Moderation event rows may not be updated or deleted');
DROP TRIGGER IF EXISTS trg_gds_moderation_event_no_truncate ON moderation_event;
CREATE TRIGGER trg_gds_moderation_event_no_truncate BEFORE TRUNCATE ON moderation_event
  FOR EACH STATEMENT EXECUTE FUNCTION gds_trg_append_only('53004', 'Moderation event rows may not be updated or deleted');

-- 5. Noi dung da approved/published khong sua duoc; chi duoc dat withdrawn_at (thu tuc thu hoi).
CREATE OR REPLACE FUNCTION gds_trg_knowledge_published_immutable() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' AND OLD.editorial_status IN ('approved','published') THEN
    PERFORM gds_throw(53005, 'Approved or published knowledge content is immutable');
  END IF;

  -- approved hoac published dang cong bo (withdrawn_at IS NULL): bat bien.
  -- Rieng approved duoc tra ve rejected, hoan tac ve review, hoac cap nhat publisher_approved_*.
  IF OLD.editorial_status = 'approved'
     OR (OLD.editorial_status = 'published' AND OLD.withdrawn_at IS NULL) THEN
    IF (OLD.editorial_status = 'published' AND NEW.editorial_status <> 'published')
       OR (OLD.editorial_status = 'approved' AND NEW.editorial_status NOT IN ('approved','published','rejected','review'))
       OR NEW.item_id <> OLD.item_id OR NEW.version_no <> OLD.version_no
       OR NEW.title <> OLD.title OR NEW.summary <> OLD.summary OR NEW.body_markdown <> OLD.body_markdown
       OR NEW.content_sha256 <> OLD.content_sha256
       OR NEW.effective_from IS DISTINCT FROM OLD.effective_from
       OR NEW.effective_to IS DISTINCT FROM OLD.effective_to
       OR (NEW.editorial_status NOT IN ('rejected','review') AND (NEW.approved_by <> OLD.approved_by OR NEW.approved_at <> OLD.approved_at))
       OR NEW.published_at <> OLD.published_at OR NEW.created_by <> OLD.created_by
       OR NEW.created_at <> OLD.created_at
       OR NEW.supersedes_version_id IS DISTINCT FROM OLD.supersedes_version_id THEN
      PERFORM gds_throw(53005, 'Approved or published knowledge content is immutable');
    END IF;
  -- published da go cong bo (withdrawn_at IS NOT NULL):
  -- cho phep sua truc tiep, cap nhat last_edited_at, hoac gui kiem duyet lai ('review').
  ELSIF OLD.editorial_status = 'published' AND OLD.withdrawn_at IS NOT NULL THEN
    IF NEW.editorial_status NOT IN ('published', 'review')
       OR NEW.item_id <> OLD.item_id OR NEW.version_no <> OLD.version_no
       OR NEW.approved_by IS DISTINCT FROM OLD.approved_by
       OR NEW.approved_at IS DISTINCT FROM OLD.approved_at
       OR NEW.published_at IS DISTINCT FROM OLD.published_at
       OR NEW.created_by IS DISTINCT FROM OLD.created_by
       OR NEW.created_at IS DISTINCT FROM OLD.created_at
       OR NEW.supersedes_version_id IS DISTINCT FROM OLD.supersedes_version_id THEN
      PERFORM gds_throw(53005, 'Approved or published knowledge content is immutable');
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_gds_knowledge_published_immutable ON knowledge_version;
CREATE TRIGGER trg_gds_knowledge_published_immutable BEFORE UPDATE OR DELETE ON knowledge_version
  FOR EACH ROW EXECUTE FUNCTION gds_trg_knowledge_published_immutable();

-- 6. Moi dieu khoan khong co hai ban sua doi chong thoi gian hieu luc.
CREATE OR REPLACE FUNCTION gds_trg_provision_no_overlap() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM gds_lock('gocdansinh:provision:' || NEW.provision_id);
  IF EXISTS (
       SELECT 1 FROM legal_provision_version b
       WHERE b.provision_id = NEW.provision_id AND b.id <> NEW.id
         AND NEW.effective_from < coalesce(b.effective_to, DATE '9999-12-31')
         AND b.effective_from < coalesce(NEW.effective_to, DATE '9999-12-31')) THEN
    PERFORM gds_throw(53007, 'Overlapping effective intervals for legal provision revisions');
  END IF;
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS trg_gds_provision_no_overlap ON legal_provision_version;
CREATE TRIGGER trg_gds_provision_no_overlap AFTER INSERT OR UPDATE ON legal_provision_version
  FOR EACH ROW EXECUTE FUNCTION gds_trg_provision_no_overlap();

-- 7. Cay danh muc: cha cung module, khong vong lap.
CREATE OR REPLACE FUNCTION gds_trg_category_hierarchy() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
DECLARE walker BIGINT; depth INT := 0;
BEGIN
  IF EXISTS (SELECT 1 FROM category c JOIN category p ON p.id = c.parent_id WHERE c.domain_id <> p.domain_id) THEN
    PERFORM gds_throw(53008, 'Category parent belongs to another domain');
  END IF;
  walker := NEW.parent_id;
  WHILE walker IS NOT NULL LOOP
    IF walker = NEW.id OR depth > 1000 THEN PERFORM gds_throw(53009, 'Category tree cycle detected'); END IF;
    SELECT parent_id INTO walker FROM category WHERE id = walker;
    depth := depth + 1;
  END LOOP;
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS trg_gds_category_hierarchy ON category;
CREATE TRIGGER trg_gds_category_hierarchy AFTER INSERT OR UPDATE ON category
  FOR EACH ROW EXECUTE FUNCTION gds_trg_category_hierarchy();

-- 8. Bang con cua phien ban approved/published khong them/sua/xoa duoc (14 bang).
CREATE OR REPLACE FUNCTION gds_trg_published_guard() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
DECLARE col TEXT := TG_ARGV[0]; new_v BIGINT; old_v BIGINT;
BEGIN
  IF TG_OP IN ('INSERT','UPDATE') THEN new_v := (to_jsonb(NEW) ->> col)::BIGINT; END IF;
  IF TG_OP IN ('UPDATE','DELETE') THEN old_v := (to_jsonb(OLD) ->> col)::BIGINT; END IF;
  IF EXISTS (SELECT 1 FROM knowledge_version v
             WHERE v.id IN (new_v, old_v)
               AND (v.editorial_status = 'approved'
                    OR (v.editorial_status = 'published' AND v.withdrawn_at IS NULL))) THEN
    PERFORM gds_throw(53100, 'Approved/published content relations are immutable; create a new version');
  END IF;
  RETURN NULL;
END;
$$;
DO $$
DECLARE t RECORD;
BEGIN
  FOR t IN SELECT * FROM (VALUES
      ('item_scope','version_id'), ('knowledge_version_source','version_id'),
      ('procedure_detail','version_id'), ('procedure_step','version_id'),
      ('procedure_requirement','version_id'), ('procedure_fee','version_id'),
      ('procedure_office','version_id'), ('benefit_detail','version_id'),
      ('benefit_condition','version_id'), ('scam_detail','version_id'),
      ('scam_indicator','version_id'), ('knowledge_version_chunk','version_id'),
      ('knowledge_basis_document','knowledge_version_id'),
      ('knowledge_basis_provision','knowledge_version_id')) AS x(tbl, col)
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON %I', 'trg_gds_' || t.tbl || '_published_guard', t.tbl);
    EXECUTE format('CREATE TRIGGER %I AFTER INSERT OR UPDATE OR DELETE ON %I FOR EACH ROW EXECUTE FUNCTION gds_trg_published_guard(%L)',
                   'trg_gds_' || t.tbl || '_published_guard', t.tbl, t.col);
  END LOOP;
END $$;

-- 9. Cay phan cap khong vong lap: admin_unit, organization, legal_provision.
CREATE OR REPLACE FUNCTION gds_trg_no_cycles() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
DECLARE ancestor BIGINT := NEW.parent_id; distance INT := 0;
BEGIN
  WHILE ancestor IS NOT NULL LOOP
    IF ancestor = NEW.id OR distance > 1000 THEN
      PERFORM gds_throw(53102, 'Hierarchy cycle or excessive parent depth in ' || TG_TABLE_NAME);
    END IF;
    EXECUTE format('SELECT parent_id FROM %I WHERE id = $1', TG_TABLE_NAME) INTO ancestor USING ancestor;
    distance := distance + 1;
  END LOOP;
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS trg_gds_admin_unit_no_cycles ON admin_unit;
CREATE TRIGGER trg_gds_admin_unit_no_cycles AFTER INSERT OR UPDATE ON admin_unit
  FOR EACH ROW EXECUTE FUNCTION gds_trg_no_cycles();
DROP TRIGGER IF EXISTS trg_gds_organization_no_cycles ON organization;
CREATE TRIGGER trg_gds_organization_no_cycles AFTER INSERT OR UPDATE ON organization
  FOR EACH ROW EXECUTE FUNCTION gds_trg_no_cycles();
DROP TRIGGER IF EXISTS trg_gds_legal_provision_no_cycles ON legal_provision;
CREATE TRIGGER trg_gds_legal_provision_no_cycles AFTER INSERT OR UPDATE ON legal_provision
  FOR EACH ROW EXECUTE FUNCTION gds_trg_no_cycles();

-- 10-11. Cau tra loi cuoi va trich dan cua no bat bien (tru thu tuc xoa hoi thoai).
CREATE OR REPLACE FUNCTION gds_trg_final_answer_immutable() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' AND gds_purge_active() THEN RETURN OLD; END IF;
  IF OLD.is_final AND (
       TG_OP = 'DELETE' OR NOT NEW.is_final
       OR NEW.query_id <> OLD.query_id OR NEW.conversation_id <> OLD.conversation_id
       OR NEW.assistant_message_id <> OLD.assistant_message_id
       OR NEW.answer_text <> OLD.answer_text OR NEW.generation_status <> OLD.generation_status
       OR NEW.model_code <> OLD.model_code OR NEW.prompt_sha256 <> OLD.prompt_sha256) THEN
    PERFORM gds_throw(54007, 'Final generated answer is immutable');
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_gds_final_answer_immutable ON generated_answer;
CREATE TRIGGER trg_gds_final_answer_immutable BEFORE UPDATE OR DELETE ON generated_answer
  FOR EACH ROW EXECUTE FUNCTION gds_trg_final_answer_immutable();

CREATE OR REPLACE FUNCTION gds_trg_final_answer_citations_immutable() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
DECLARE new_a BIGINT; old_a BIGINT;
BEGIN
  IF TG_OP = 'DELETE' AND gds_purge_active() THEN RETURN NULL; END IF;
  IF TG_OP IN ('INSERT','UPDATE') THEN new_a := NEW.answer_id; END IF;
  IF TG_OP IN ('UPDATE','DELETE') THEN old_a := OLD.answer_id; END IF;
  IF EXISTS (SELECT 1 FROM generated_answer a WHERE a.id IN (new_a, old_a) AND a.is_final) THEN
    PERFORM gds_throw(54008, 'Citations of a final answer cannot be changed');
  END IF;
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS trg_gds_final_answer_citations_immutable ON answer_citation;
CREATE TRIGGER trg_gds_final_answer_citations_immutable AFTER INSERT OR UPDATE OR DELETE ON answer_citation
  FOR EACH ROW EXECUTE FUNCTION gds_trg_final_answer_citations_immutable();

-- 12-13. Loai noi dung dung module; ma module khong doi.
CREATE OR REPLACE FUNCTION gds_trg_item_kind_domain() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM domain d WHERE d.id = NEW.domain_id AND (
       (NEW.kind = 'benefit' AND d.code = 'LEGAL') OR (NEW.kind = 'procedure' AND d.code = 'ADMIN')
       OR (NEW.kind = 'scam' AND d.code = 'SCAM'))) THEN
    PERFORM gds_throw(57001, 'Invalid module mapping: benefit=LEGAL, procedure=ADMIN, scam=SCAM');
  END IF;
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS trg_gds_item_kind_domain ON knowledge_item;
CREATE TRIGGER trg_gds_item_kind_domain AFTER INSERT OR UPDATE ON knowledge_item
  FOR EACH ROW EXECUTE FUNCTION gds_trg_item_kind_domain();

CREATE OR REPLACE FUNCTION gds_trg_domain_code_locked() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.code <> OLD.code THEN PERFORM gds_throw(57002, 'Business module code is immutable'); END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_gds_domain_code_locked ON domain;
CREATE TRIGGER trg_gds_domain_code_locked BEFORE UPDATE ON domain
  FOR EACH ROW EXECUTE FUNCTION gds_trg_domain_code_locked();

-- ============================================================================
-- BAO MAT (Supabase): Data API dung vai tro anon/authenticated. Ung dung NestJS ket noi
-- bang DATABASE_URL voi vai tro chu bang (postgres) nen KHONG bi RLS chan.
-- ============================================================================
DO $$
DECLARE t RECORD; r TEXT;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
  -- Ham trong PostgreSQL mac dinh ai cung goi duoc (PUBLIC); thu lai cho ham cua du an.
  EXECUTE (
    SELECT string_agg(format('REVOKE ALL ON FUNCTION public.%I(%s) FROM PUBLIC', p.proname,
                             pg_get_function_identity_arguments(p.oid)), '; ')
    FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace AND (p.proname LIKE 'usp\_%' OR p.proname LIKE 'fn\_%' OR p.proname LIKE 'gds\_%'));
  FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', r);
      EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', r);
      EXECUTE format('REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM %I', r);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %I', r);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', r);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM %I', r);
    END IF;
  END LOOP;
END $$;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

-- Giong "ownership chaining" cua SQL Server: thu tuc chay voi quyen chu so huu, nguoi goi
-- chi can quyen EXECUTE (da thu khoi PUBLIC/anon/authenticated o tren).
DO $$
DECLARE f RECORD;
BEGIN
  FOR f IN SELECT p.oid::regprocedure AS sig FROM pg_proc p
           WHERE p.pronamespace = 'public'::regnamespace AND p.proname LIKE 'usp\_%' LOOP
    EXECUTE format('ALTER FUNCTION %s SECURITY DEFINER SET search_path = public', f.sig);
  END LOOP;
END $$;

-- Vai tro giong SQL Server (sql/01 muc 05): doc toan bo; workflow duoc goi thu tuc duyet.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'gocdansinh_reader') THEN CREATE ROLE gocdansinh_reader NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'gocdansinh_workflow') THEN CREATE ROLE gocdansinh_workflow NOLOGIN; END IF;
END $$;
GRANT USAGE ON SCHEMA public TO gocdansinh_reader, gocdansinh_workflow;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO gocdansinh_reader, gocdansinh_workflow;
GRANT EXECUTE ON FUNCTION gds_throw(INT, TEXT), gds_has_role(BIGINT, TEXT[]), gds_lock(TEXT), gds_utf16le(TEXT),
  fn_legal_provision_as_of(DATE), fn_knowledge_for_date_and_unit(DATE, BIGINT, TIMESTAMPTZ),
  usp_site_feedback_submit(TEXT, TEXT, TEXT, TEXT, BIGINT), usp_site_feedback_track(TEXT)
  TO gocdansinh_reader, gocdansinh_workflow;
GRANT EXECUTE ON FUNCTION usp_approve_knowledge_version(BIGINT, BIGINT, TEXT),
  usp_publish_knowledge_version(BIGINT, BIGINT), usp_withdraw_knowledge_version(BIGINT, BIGINT, TEXT),
  usp_finalize_generated_answer(BIGINT), usp_site_feedback_list(BIGINT, TEXT, INT),
  usp_site_feedback_resolve(BIGINT, BIGINT, TEXT, TEXT)
  TO gocdansinh_workflow;

-- ============ 3. TRIGGER QUY TRÌNH 5 BƯỚC & HIỆU LỰC VĂN BẢN (từ 05) ============
DROP TRIGGER IF EXISTS trg_gds_legal_document_event_immutable ON legal_document_event;
CREATE TRIGGER trg_gds_legal_document_event_immutable BEFORE UPDATE OR DELETE ON legal_document_event
  FOR EACH ROW EXECUTE FUNCTION gds_trg_append_only('56101', 'Legal document event rows may not be updated or deleted');
DROP TRIGGER IF EXISTS trg_gds_legal_document_event_no_truncate ON legal_document_event;
CREATE TRIGGER trg_gds_legal_document_event_no_truncate BEFORE TRUNCATE ON legal_document_event
  FOR EACH STATEMENT EXECUTE FUNCTION gds_trg_append_only('56101', 'Legal document event rows may not be updated or deleted');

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
  IF NOT gds_has_role(NEW.actor_id, ARRAY['admin'])
     AND (NEW.actor_id = v.created_by OR NEW.actor_id = v_submitter OR NEW.actor_id = v.content_checked_by) THEN
    PERFORM gds_throw(56104, 'Self-approval forbidden: reviewer/publisher must differ from author, submitter and content checker');
  END IF;
  IF NEW.action = 'publish' THEN
    -- Buoc 3-4: luong xac minh (rui ro cao hoac chua phan loai) can nguoi cong bo KHAC nguoi kiem duyet.
    IF NOT gds_has_role(NEW.actor_id, ARRAY['admin'])
       AND coalesce(v.review_track, 'xac_minh') = 'xac_minh' AND NEW.actor_id = v.approved_by THEN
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

-- ============ 4. BẬT RLS & THU QUYỀN ANON/AUTHENTICATED CHO CÁC BẢNG MỞ RỘNG ============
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

-- Bảng auth_email_otp, public_feedback, knowledge_version_media, account_admin_log,
-- pending_document_relation, withdraw_proposal, form_template_file, review_checklist_progress
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'auth_email_otp',
    'public_feedback',
    'knowledge_version_media',
    'account_admin_log',
    'pending_document_relation',
    'withdraw_proposal',
    'form_template_file',
    'review_checklist_progress'
  ] LOOP
    IF to_regclass(t) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
      EXECUTE format('REVOKE ALL ON TABLE %I FROM PUBLIC', t);
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        EXECUTE format('REVOKE ALL ON TABLE %I FROM anon', t);
      END IF;
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        EXECUTE format('REVOKE ALL ON TABLE %I FROM authenticated', t);
      END IF;
    END IF;
  END LOOP;
END $$;

-- ============ 5. TÍNH HIỆU LỰC LẦN ĐẦU & GHI SỔ ĐĂNG KÝ SCHEMA ============
SELECT * FROM usp_refresh_legal_validity(NULL);
INSERT INTO schema_migration(migration_code, description)
VALUES ('M13_QUY_TRINH_5_BUOC', 'Quy trinh 5 buoc, hieu luc van ban, hau kiem, dong y/xoa hoi thoai, rang buoc liet ke, vai tro viewer')
ON CONFLICT (migration_code) DO NOTHING;

INSERT INTO schema_migration(migration_code, description) VALUES
  ('M00_BASELINE_01_12', 'Baseline: sql/01, 03, 07, 10, 11, 12'),
  ('M15_MEDIA_ASSETS', 'Tái sử dụng file_asset cho ảnh minh họa và tách biệt khỏi minh chứng PDF'),
  ('M17_ACCOUNT_ADMIN_LOG', 'Nhật ký tài khoản & phân quyền; Quản trị cao nhất chỉ giữ vai trò admin'),
  ('M18_SUA_QUY_TRINH_DUYET', 'Sửa quy trình duyệt: thêm thao tác hoàn tác, quan hệ văn bản chờ công bố'),
  ('M19_LUONG_DUYET_NHANH', 'Luồng duyệt nhanh cho Người phê duyệt; trả lại bản đã xác minh; đề xuất gỡ công bố'),
  ('M21_WITHDRAWN_DIRECT_EDIT', 'Cho phép sửa trực tiếp bản đã gỡ công bố; giữ bản đang công bố bất biến'),
  ('M22_ONE_WORKING_VERSION', 'Mỗi tài liệu chỉ có tối đa 1 phiên bản đang xử lý'),
  ('M23_LAST_EDITED_AND_WITHDRAWN_SUBMIT', 'Thêm last_edited_at và cho phép gửi duyệt lại bản đã gỡ công bố'),
  ('M24_PROCEDURE_6GROUPS', 'Cấu trúc 6 nhóm thủ tục hành chính, danh mục BHXH và cơ quan các cấp'),
  ('M25_FORM_TEMPLATE_FILES', 'Bảng form_template_file lưu mẫu đơn, tờ khai đính kèm'),
  ('M26_REVIEW_CHECKLIST_PROGRESS', 'Bảng review_checklist_progress lưu tiến độ kiểm duyệt chi tiết'),
  ('M27_FIVE_ROLES', 'Chuẩn hóa 5 vai trò (gộp author vào editor)'),
  ('M28_UNDO_APPROVE_TO_REVIEW', 'Cho phép hoàn tác kiểm duyệt trong 30 giây (approved -> review)'),
  ('M29_PUBLISHER_APPROVAL_STEP', 'Tách bước Chờ phê duyệt và Đã phê duyệt trước khi công bố')
ON CONFLICT (migration_code) DO NOTHING;
