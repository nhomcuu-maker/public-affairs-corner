-- Góc Dân Sinh: xóa vĩnh viễn bài đã nằm trong Thùng rác đủ 7 ngày (02/01/2027).
-- Chạy sau tệp 01..04 trên CSDL đang dùng (SAO LƯU TRƯỚC). Chạy lại nhiều lần được. Bản SQL Server: sql/17.
-- Hàm tự kiểm lại điều kiện: chỉ xóa bài do nút "Xóa bài" đưa vào Thùng rác và đã đủ 7 ngày.
-- Giữ lại: nguồn, bản lưu nguồn, văn bản pháp luật (dùng chung); audit_log ghi một dòng đã xóa gì.
CREATE OR REPLACE FUNCTION gds_purge_trashed_item(p_item_id BIGINT) RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_code TEXT;
  v_title TEXT;
  v_ids BIGINT[];
  v_json TEXT;
  r RECORD;
BEGIN
  SELECT business_code INTO v_code FROM knowledge_item
   WHERE id = p_item_id AND deleted_at <= NOW() - INTERVAL '7 days' FOR UPDATE;
  IF v_code IS NULL THEN RETURN FALSE; END IF;

  SELECT array_agg(id), (array_agg(title ORDER BY id DESC))[1] INTO v_ids, v_title
    FROM knowledge_version WHERE item_id = p_item_id;
  IF NOT EXISTS (SELECT 1 FROM moderation_event
                  WHERE version_id = ANY(v_ids) AND action = 'archive' AND reason_note LIKE 'Xóa bài (Thùng rác)%') THEN
    RETURN FALSE;
  END IF;

  -- Tắt tạm các chốt chặn xóa của đúng những bảng dưới đây; lỗi giữa chừng thì cả giao dịch hoàn tác.
  CREATE TEMP TABLE gds_purge_triggers ON COMMIT DROP AS
    SELECT c.relname AS table_name, t.tgname AS trigger_name
      FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public' AND NOT t.tgisinternal AND t.tgenabled <> 'D' AND (t.tgtype & 8) <> 0
       AND c.relname IN ('moderation_event','knowledge_version','item_scope','knowledge_version_source',
         'procedure_detail','procedure_step','procedure_requirement','procedure_fee','procedure_office',
         'benefit_detail','benefit_condition','scam_detail','scam_indicator','knowledge_version_chunk',
         'knowledge_basis_document','knowledge_basis_provision');
  FOR r IN SELECT * FROM gds_purge_triggers LOOP
    EXECUTE format('ALTER TABLE public.%I DISABLE TRIGGER %I', r.table_name, r.trigger_name);
  END LOOP;

  DELETE FROM procedure_step WHERE version_id = ANY(v_ids);
  DELETE FROM procedure_requirement WHERE version_id = ANY(v_ids);
  DELETE FROM procedure_fee WHERE version_id = ANY(v_ids);
  DELETE FROM procedure_office WHERE version_id = ANY(v_ids);
  DELETE FROM procedure_detail WHERE version_id = ANY(v_ids);
  DELETE FROM benefit_condition WHERE version_id = ANY(v_ids);
  DELETE FROM benefit_detail WHERE version_id = ANY(v_ids);
  DELETE FROM scam_indicator WHERE version_id = ANY(v_ids);
  DELETE FROM scam_detail WHERE version_id = ANY(v_ids);
  DELETE FROM knowledge_version_chunk WHERE version_id = ANY(v_ids);
  DELETE FROM knowledge_version_source WHERE version_id = ANY(v_ids);
  DELETE FROM knowledge_basis_document WHERE knowledge_version_id = ANY(v_ids);
  DELETE FROM knowledge_basis_provision WHERE knowledge_version_id = ANY(v_ids);
  DELETE FROM item_scope WHERE version_id = ANY(v_ids);
  DELETE FROM content_report WHERE version_id = ANY(v_ids);
  DELETE FROM moderation_event WHERE version_id = ANY(v_ids);

  -- Các bảng được thêm sau: chỉ xóa khi CSDL có bảng đó.
  FOR r IN SELECT * FROM (VALUES
      ('knowledge_version_media','version_id'), ('pending_document_relation','version_id'),
      ('withdraw_proposal','version_id'), ('validity_notice','knowledge_version_id'),
      ('form_template_file','version_id'), ('review_checklist_progress','version_id')) AS x(t, c) LOOP
    IF to_regclass('public.' || r.t) IS NOT NULL THEN
      EXECUTE format('DELETE FROM public.%I WHERE %I = ANY($1)', r.t, r.c) USING v_ids;
    END IF;
  END LOOP;
  IF to_regclass('public.knowledge_item_link') IS NOT NULL THEN
    DELETE FROM knowledge_item_link WHERE from_item_id = p_item_id OR to_item_id = p_item_id;
  END IF;
  IF to_regclass('public.knowledge_source_candidate') IS NOT NULL THEN
    DELETE FROM knowledge_source_candidate WHERE item_id = p_item_id;
  END IF;
  IF to_regclass('public.site_feedback') IS NOT NULL THEN
    UPDATE site_feedback SET related_item_id = NULL WHERE related_item_id = p_item_id;
  END IF;

  DELETE FROM knowledge_version WHERE item_id = p_item_id;
  DELETE FROM item_category WHERE item_id = p_item_id;
  DELETE FROM knowledge_item WHERE id = p_item_id;

  FOR r IN SELECT * FROM gds_purge_triggers LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE TRIGGER %I', r.table_name, r.trigger_name);
  END LOOP;
  DROP TABLE gds_purge_triggers;

  v_json := json_build_object('businessCode', v_code, 'title', v_title, 'versions', array_length(v_ids, 1))::TEXT;
  INSERT INTO audit_log (actor_id, entity_name, entity_id, action, change_json, occurred_at, entry_sha256)
  VALUES (NULL, 'knowledge_item', p_item_id, 'purge', v_json, NOW(), sha256(convert_to(v_json, 'UTF8')));
  RETURN TRUE;
END;
$$;
REVOKE ALL ON FUNCTION gds_purge_trashed_item(BIGINT) FROM PUBLIC, anon, authenticated;
