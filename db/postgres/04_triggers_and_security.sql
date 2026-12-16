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
  IF OLD.editorial_status IN ('approved','published') AND (
       TG_OP = 'DELETE'
       OR (OLD.editorial_status = 'published' AND NEW.editorial_status <> 'published')
       OR (OLD.editorial_status = 'approved' AND NEW.editorial_status NOT IN ('approved','published'))
       OR NEW.item_id <> OLD.item_id OR NEW.version_no <> OLD.version_no
       OR NEW.title <> OLD.title OR NEW.summary <> OLD.summary OR NEW.body_markdown <> OLD.body_markdown
       OR NEW.content_sha256 <> OLD.content_sha256
       OR NEW.effective_from IS DISTINCT FROM OLD.effective_from
       OR NEW.effective_to IS DISTINCT FROM OLD.effective_to
       OR NEW.approved_by <> OLD.approved_by OR NEW.approved_at <> OLD.approved_at
       OR NEW.published_at <> OLD.published_at OR NEW.created_by <> OLD.created_by
       OR NEW.created_at <> OLD.created_at
       OR NEW.supersedes_version_id IS DISTINCT FROM OLD.supersedes_version_id) THEN
    PERFORM gds_throw(53005, 'Approved or published knowledge content is immutable');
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
             WHERE v.id IN (new_v, old_v) AND v.editorial_status IN ('approved','published')) THEN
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
