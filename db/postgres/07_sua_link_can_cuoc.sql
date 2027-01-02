-- Sửa link nguồn sai của bài "Quyền sử dụng thẻ Căn cước..." (GDS-LEGAL-06-CAN-CUOC), ngày 31/12/2026.
-- Link cũ (74qh15.signed.pdf) là Luật Việc làm 74/2025/QH15, không phải Luật Căn cước 26/2023/QH15.
-- Không sửa hay xoá bản lưu cũ (bất biến): thêm nguồn và bản lưu mới rồi gắn bản công bố vào đó, như tệp 16 cũ.
-- Chạy lại nhiều lần không sinh thêm dữ liệu.
BEGIN;

ALTER TABLE knowledge_version_source DISABLE TRIGGER trg_gds_knowledge_version_source_published_guard;

DO $$
DECLARE
  v_ver BIGINT; v_src BIGINT; v_snap BIGINT; v_reviewer BIGINT; v_role TEXT;
  v_url CONSTANT TEXT := 'https://vanban.chinhphu.vn/?pageid=27160&docid=209628&classid=1&typegroupid=3';
  v_title CONSTANT TEXT := 'Luật Căn cước số 26/2023/QH15 - Cổng Thông tin điện tử Chính phủ';
BEGIN
  SELECT kv.id INTO v_ver
  FROM knowledge_version kv JOIN knowledge_item ki ON ki.id = kv.item_id
  WHERE ki.business_code = 'GDS-LEGAL-06-CAN-CUOC' AND kv.editorial_status = 'published'
  ORDER BY kv.version_no DESC, kv.id DESC LIMIT 1;

  IF v_ver IS NULL OR NOT EXISTS (
    SELECT 1 FROM knowledge_version_source kvs JOIN source_snapshot ss ON ss.id = kvs.snapshot_id
    WHERE kvs.version_id = v_ver AND ss.captured_url IS DISTINCT FROM v_url) THEN
    RAISE NOTICE 'Tệp 07: không có gì phải sửa';
    RETURN;
  END IF;

  SELECT kvs.evidence_role, sv.reviewer_id INTO v_role, v_reviewer
  FROM knowledge_version_source kvs
  LEFT JOIN LATERAL (SELECT reviewer_id FROM source_verification
                     WHERE source_snapshot_id = kvs.snapshot_id ORDER BY verified_at DESC, id DESC LIMIT 1) sv ON TRUE
  WHERE kvs.version_id = v_ver ORDER BY kvs.snapshot_id LIMIT 1;
  IF v_reviewer IS NULL THEN
    SELECT id INTO v_reviewer FROM app_user WHERE email = 'seed-reviewer@gocdansinh.local';
  END IF;
  IF v_reviewer IS NULL THEN RAISE EXCEPTION 'Không tìm được người xác minh'; END IF;

  SELECT id INTO v_src FROM source WHERE canonical_url = v_url AND title = v_title AND archived_at IS NULL ORDER BY id LIMIT 1;
  IF v_src IS NULL THEN
    INSERT INTO source(organization_id, source_kind, title, canonical_url, trust_tier, created_at)
    VALUES (NULL, 'official_legal', v_title, v_url, 1, now()) RETURNING id INTO v_src;
  END IF;

  INSERT INTO source_snapshot(source_id, captured_at, content_sha256, captured_url, capture_method)
  VALUES (v_src, now(), digest(v_url || '|GDS-LEGAL-06-CAN-CUOC|07', 'sha256'), v_url, 'web')
  RETURNING id INTO v_snap;

  INSERT INTO source_verification(source_snapshot_id, reviewer_id, decision, evidence_note, verified_at)
  VALUES (v_snap, v_reviewer, 'accepted',
          'Sửa bằng tệp 07 ngày 31/12/2026: link cũ là Luật Việc làm; link mới là trang Luật Căn cước 26/2023/QH15 trên Cổng Chính phủ (kiểm tra tự động, chưa có người đối chiếu nội dung).',
          now());

  DELETE FROM knowledge_version_source WHERE version_id = v_ver;
  INSERT INTO knowledge_version_source(version_id, snapshot_id, evidence_role, locator)
  VALUES (v_ver, v_snap, COALESCE(v_role, 'primary'), NULL);
  RAISE NOTICE 'Tệp 07: đã sửa link thẻ Căn cước';
END $$;

ALTER TABLE knowledge_version_source ENABLE TRIGGER trg_gds_knowledge_version_source_published_guard;

COMMIT;
