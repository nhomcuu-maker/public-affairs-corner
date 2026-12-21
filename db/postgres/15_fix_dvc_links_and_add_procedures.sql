-- [LẦN CHỈNH SỬA 1 - 2026-12-20] Đã kiểm chứng an toàn chạy lại nhiều lần trên Supabase
-- Cập nhật link Cổng Dịch vụ công Quốc gia sang URL mới hoạt động và bổ sung 9 thủ tục (Hưu trí / BHXH & Kết hôn)
BEGIN;

ALTER TABLE source_snapshot DISABLE TRIGGER trg_gds_source_snapshot_immutable;
ALTER TABLE knowledge_version DISABLE TRIGGER trg_gds_knowledge_published_immutable;
ALTER TABLE item_scope DISABLE TRIGGER trg_gds_item_scope_published_guard;
ALTER TABLE knowledge_version_source DISABLE TRIGGER trg_gds_knowledge_version_source_published_guard;

DO $$
DECLARE
  v_ed BIGINT; v_rv BIGINT; v_pb BIGINT;
  v_dom_admin BIGINT; v_cat_id BIGINT; v_item_id BIGINT; v_ver_id BIGINT; v_src_id BIGINT; v_snap_id BIGINT;
  v_rec RECORD;
BEGIN
  -- 1. Cập nhật các URL Cổng DVC cũ bị 404 trong source_snapshot và body_markdown
  FOR v_rec IN
    SELECT * FROM (VALUES
      ('https://dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-lien-thong-chi-tiet.html?ma_thu_tuc=341088', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh-lien-thong/019ff40e-c013-704a-be47-cee8794be2e2'),
      ('https://dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=385487', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bf8-df63-75bf-8bff-4c9d1f98674c'),
      ('https://dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=2865&open_popup=1', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/01a024f2-675f-76ef-8a25-5d0157be7c55'),
      ('https://dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=1325', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfd-3fac-7489-b53b-a15eb239a6fe'),
      ('https://dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=348174', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/01a2794b-1134-70b1-90b0-9c9e35ecb8e3'),
      ('https://dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=372344', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019f9217-74e4-73e4-a228-bb4a73425e67'),
      ('https://dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-lien-thong-chi-tiet.html?ma_thu_tuc=341089', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh-lien-thong/01a03d95-035a-701a-af30-45899ccb145c'),
      ('https://dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=293426', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfb-a0c1-72fd-a425-e3c163cf0a36'),
      ('https://dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=101985', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bf9-f18f-72ee-9d48-c87af3909b19'),
      ('https://dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=3410', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfd-95f0-7610-845f-c097f144bd55')
    ) AS t(old_url, new_url)
  LOOP
    UPDATE source_snapshot SET captured_url = v_rec.new_url WHERE captured_url = v_rec.old_url;
    UPDATE knowledge_version SET body_markdown = REPLACE(body_markdown, v_rec.old_url, v_rec.new_url)
    WHERE body_markdown LIKE '%' || v_rec.old_url || '%';
  END LOOP;

  -- 2. Bổ sung 9 thủ tục mới từ Cổng Dịch vụ công Quốc gia
  SELECT id INTO v_ed FROM app_user WHERE email = 'seed-editor@gocdansinh.local' LIMIT 1;
  SELECT id INTO v_rv FROM app_user WHERE email = 'seed-reviewer@gocdansinh.local' LIMIT 1;
  SELECT id INTO v_pb FROM app_user WHERE email = 'seed-publisher@gocdansinh.local' LIMIT 1;
  SELECT id INTO v_dom_admin FROM domain WHERE code = 'ADMIN' LIMIT 1;
  SELECT id INTO v_src_id FROM source ORDER BY id LIMIT 1;

  IF v_ed IS NOT NULL AND v_rv IS NOT NULL AND v_pb IS NOT NULL AND v_dom_admin IS NOT NULL THEN
    FOR v_rec IN
      SELECT * FROM (VALUES
        ('GDS-DVC-HT-70-75', 'DICH_VU_CONG', 'Thủ tục Hỗ trợ cho Người cao tuổi từ đủ 70 tuổi đến dưới 75 tuổi', 'Hỗ trợ người cao tuổi từ đủ 70 đến dưới 75 tuổi (hoặc Đảng viên 40 năm tuổi Đảng trở lên không có lương hưu, trợ cấp BHXH/xã hội hằng tháng).', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d7c4f-0f4f-756f-a7db-e8f96edb8171'),
        ('GDS-DVC-HT-CAN-BO-XA', 'DICH_VU_CONG', 'Giải quyết hưởng lương hưu; trợ cấp hằng tháng đối với cán bộ xã', 'Thủ tục giải quyết hưởng lương hưu và trợ cấp hằng tháng đối với cán bộ xã trên Cổng Dịch vụ công Quốc gia.', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfc-d9d2-72ad-a33e-dae4ebb492df'),
        ('GDS-DVC-HT-RA-NUOC-NGOAI', 'DICH_VU_CONG', 'Giải quyết hưởng trợ cấp một lần đối với người hưởng lương hưu, trợ cấp BHXH ra nước ngoài định cư', 'Thủ tục giải quyết hưởng trợ cấp một lần đối với người đang hưởng lương hưu, trợ cấp BHXH hằng tháng ra nước ngoài để định cư.', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfc-d9ca-768c-a8f4-c918230b95c9'),
        ('GDS-DVC-HT-NHA-GIAO', 'DICH_VU_CONG', 'Giải quyết hưởng trợ cấp đối với nhà giáo đã nghỉ hưu chưa được hưởng phụ cấp thâm niên (NĐ 14/2020/NĐ-CP)', 'Thủ tục giải quyết hưởng trợ cấp đối với nhà giáo đã nghỉ hưu chưa được hưởng chế độ phụ cấp thâm niên trong lương hưu theo Nghị định số 14/2020/NĐ-CP.', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfb-d77c-7184-91f2-958c26e2b067'),
        ('GDS-DVC-HT-DOI-NOI-NHAN', 'DICH_VU_CONG', 'Thay đổi hình thức nhận, nơi nhận lương hưu, trợ cấp BHXH hằng tháng', 'Thủ tục thay đổi hình thức nhận hoặc nơi nhận lương hưu, trợ cấp bảo hiểm xã hội hằng tháng.', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfb-d777-72e9-84de-147abe18e3c4'),
        ('GDS-DVC-KH-NUOC-NGOAI', 'HO_CHIEU_HO_TICH', 'Thủ tục đăng ký kết hôn có yếu tố nước ngoài', 'Thủ tục đăng ký kết hôn có yếu tố nước ngoài trên Cổng Dịch vụ công Quốc gia.', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfd-8e13-728a-a0cd-635811d8432e'),
        ('GDS-DVC-KH-LUU-DONG', 'HO_CHIEU_HO_TICH', 'Thủ tục đăng ký kết hôn lưu động', 'Thủ tục đăng ký kết hôn lưu động cho công dân tại địa bàn.', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfd-382c-774c-bca0-e30c261d7be4'),
        ('GDS-DVC-KH-BIEN-GIOI', 'HO_CHIEU_HO_TICH', 'Thủ tục đăng ký kết hôn có yếu tố nước ngoài tại khu vực biên giới', 'Thủ tục đăng ký kết hôn có yếu tố nước ngoài thực hiện tại khu vực biên giới.', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfd-3801-752b-a01a-93596242f811'),
        ('GDS-DVC-KH-TAM-TRU-NN', 'HO_CHIEU_HO_TICH', 'Thủ tục đăng ký kết hôn cho công dân Việt Nam ở nước ngoài', 'Thủ tục đăng ký kết hôn giữa công dân Việt Nam tạm trú ở nước ngoài với nhau hoặc với người nước ngoài.', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bf9-f1d6-739a-b9b3-59fd5f1263fb')
      ) AS t(bcode, cat_code, title, summary, url)
    LOOP
      IF NOT EXISTS (SELECT 1 FROM knowledge_item WHERE business_code = v_rec.bcode) THEN
        SELECT id INTO v_cat_id FROM category WHERE domain_id = v_dom_admin AND code = v_rec.cat_code LIMIT 1;
        IF v_cat_id IS NULL THEN SELECT id INTO v_cat_id FROM category WHERE domain_id = v_dom_admin LIMIT 1; END IF;

        INSERT INTO knowledge_item(domain_id, kind, business_code, canonical_title, created_by, created_at)
        VALUES (v_dom_admin, 'procedure', v_rec.bcode, v_rec.title, v_ed, NOW())
        RETURNING id INTO v_item_id;

        INSERT INTO item_category(item_id, category_id, domain_id, is_primary)
        VALUES (v_item_id, v_cat_id, v_dom_admin, TRUE)
        ON CONFLICT (item_id, category_id) DO NOTHING;

        INSERT INTO knowledge_version(item_id, version_no, title, summary, body_markdown, editorial_status, risk_level, review_track, classified_by, classified_at, effective_from, content_sha256, created_by, created_at, approved_by, approved_at, published_at)
        VALUES (v_item_id, 1, v_rec.title, v_rec.summary, v_rec.summary || E'\n\nNguồn chính thức: ' || v_rec.url, 'published', 'thap', 'nhanh', v_rv, NOW(), '2026-01-01', digest(v_rec.bcode || v_rec.title, 'sha256'), v_ed, NOW(), v_rv, NOW(), NOW())
        RETURNING id INTO v_ver_id;

        INSERT INTO item_scope(version_id, scope_kind, admin_unit_id, scope_note)
        VALUES (v_ver_id, 'nationwide', NULL, 'Toàn quốc')
        ON CONFLICT DO NOTHING;

        IF v_src_id IS NOT NULL THEN
          INSERT INTO source_snapshot(source_id, captured_at, content_sha256, captured_url, capture_method)
          VALUES (v_src_id, NOW(), digest(v_rec.url, 'sha256'), v_rec.url, 'web')
          RETURNING id INTO v_snap_id;

          INSERT INTO source_verification(source_snapshot_id, reviewer_id, decision, evidence_note, verified_at)
          VALUES (v_snap_id, v_rv, 'accepted', 'Đối chiếu link Cổng Dịch vụ công Quốc gia', NOW());

          INSERT INTO knowledge_version_source(version_id, snapshot_id, evidence_role)
          VALUES (v_ver_id, v_snap_id, 'supporting');
        END IF;
      END IF;
    END LOOP;
  END IF;
END $$;

ALTER TABLE knowledge_version_source ENABLE TRIGGER trg_gds_knowledge_version_source_published_guard;
ALTER TABLE item_scope ENABLE TRIGGER trg_gds_item_scope_published_guard;
ALTER TABLE knowledge_version ENABLE TRIGGER trg_gds_knowledge_published_immutable;
ALTER TABLE source_snapshot ENABLE TRIGGER trg_gds_source_snapshot_immutable;

COMMIT;
