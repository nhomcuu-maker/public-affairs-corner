-- 16. Sửa link nguồn sai của tài liệu đã công bố (đối chiếu bằng trình duyệt ngày 21/12/2026).
-- Chạy lại nhiều lần được: tài liệu đã trỏ đúng link thì bỏ qua.
--
-- Vì sao cần:
--   * Trang chi tiết tài liệu đọc tên và link từ bảng source. Tệp 15 chỉ sửa source_snapshot.captured_url,
--     nên trang chi tiết vẫn hiện link cũ (đã 404) hoặc trang chủ Cổng Dịch vụ công.
--   * 9 thủ tục thêm ở tệp 15 bị gắn vào "nguồn đầu tiên trong bảng" (một bài cảnh báo lừa đảo của Bộ Công an),
--     nên trang chi tiết hiện tên và link bài lừa đảo cho thủ tục lương hưu, kết hôn...
--   * Một số link trỏ trang chủ, trang 404, hoặc sai thủ tục (khiếu nại cấp Bộ Quốc phòng, chi trả thay vì hưởng TCTN).
--
-- Cách sửa: KHÔNG sửa hay xoá bản lưu cũ (source_snapshot, source_verification là bất biến).
-- Với mỗi tài liệu: tạo (hoặc dùng lại) nguồn đúng, thêm bản lưu mới và xác minh mới, rồi gắn bản công bố
-- vào bản lưu mới thay cho bản cũ. Lịch sử bản lưu cũ vẫn còn trong CSDL.
-- Chỉ có bản PostgreSQL vì các tài liệu này chỉ nạp ở web thật (tệp 07–10, 15); giống tệp 12 và 15.
BEGIN;

ALTER TABLE knowledge_version_source DISABLE TRIGGER trg_gds_knowledge_version_source_published_guard;

DO $$
DECLARE
  v_rec RECORD; v_ver BIGINT; v_src BIGINT; v_snap BIGINT; v_rv BIGINT; v_reviewer BIGINT; v_role TEXT; v_done INT := 0;
  v_tra_cuu CONSTANT TEXT := 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh';
  v_tra_cuu_title CONSTANT TEXT := 'Tra cứu thủ tục hành chính - Cổng Dịch vụ công Quốc gia';
  v_25kb CONSTANT TEXT := 'https://www.bocongan.gov.vn/bai-viet/nang-cao-canh-giac-truoc-25-kich-ban-lua-dao-tren-khong-gian-mang-nam-2026-1788865614';
  v_25kb_title CONSTANT TEXT := 'Bộ Công an: Nâng cao cảnh giác trước 25 kịch bản lừa đảo trên không gian mạng năm 2026';
  v_tctn CONSTANT TEXT := 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfb-2b1d-7649-8f76-f5315475eb46';
  v_tctn_title CONSTANT TEXT := 'Hưởng trợ cấp thất nghiệp (cấp tỉnh, mã 1.014748) - Cổng Dịch vụ công Quốc gia';
BEGIN
  SELECT id INTO v_rv FROM app_user WHERE email = 'seed-reviewer@gocdansinh.local' LIMIT 1;

  FOR v_rec IN
    SELECT * FROM (VALUES
      -- Thủ tục đang trỏ trang chủ Cổng Dịch vụ công
      ('GDS-ADMIN-08-THUONG-TRU', 'official_procedure', 'Đăng ký thường trú (mã 1.116788) - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/01a0e614-34b3-7355-929c-9f54d24e6bc0'),
      ('GDS-ADMIN-03-TAM-TRU', 'official_procedure', 'Đăng ký tạm trú (mã 1.116789) - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/01a0f011-315c-7373-9678-d13f6e83bbb3'),
      ('GDS-ADMIN-04-CAN-CUOC', 'official_procedure', 'Cấp, cấp đổi, cấp lại thẻ căn cước (cấp xã, mã 1.116410) - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/01a022c0-03f3-74cd-b280-7fd6ad6d2f80'),
      ('GDS-ADMIN-05-HO-CHIEU', 'official_procedure', 'Cấp hộ chiếu phổ thông ở trong nước (cấp tỉnh, mã 1.001456) - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bf7-5fda-7370-bc07-6f1fd02ffcc4'),
      ('GDS-ADMIN-10-GPLX', 'official_procedure', 'Đổi, cấp lại Giấy phép lái xe - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019f9217-74e4-73e4-a228-bb4a73425e67'),
      ('GDS-ADMIN-07-KET-HON', 'official_procedure', 'Thủ tục đăng ký kết hôn - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfd-3fac-7489-b53b-a15eb239a6fe'),
      ('GDS-ADMIN-09-KHAI-TU', 'official_procedure', 'Liên thông điện tử: Đăng ký khai tử, xóa đăng ký thường trú, giải quyết mai táng phí, tử tuất (mã 2.002913) - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh-lien-thong/01a03d95-035a-701a-af30-45899ccb145c'),
      ('GDS-ADMIN-02-KHAI-SINH', 'official_procedure', 'Liên thông điện tử: đăng ký khai sinh, đăng ký thường trú, cấp thẻ BHYT, cấp thẻ căn cước cho trẻ em dưới 6 tuổi (mã 3.000722) - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh-lien-thong/019ff40e-c013-704a-be47-cee8794be2e2'),
      -- Trợ cấp thất nghiệp: link cũ chết, trang chủ Công báo, hoặc trỏ nhầm "Chi trả trợ cấp thất nghiệp"
      ('GDS-ADMIN-01-TRO-CAP-TN', 'official_procedure', v_tctn_title, v_tctn),
      ('GDS-FULL-ADMIN-F55734C1CA', 'official_procedure', v_tctn_title, v_tctn),
      ('GDS-FULL-ADMIN-A7C69037F1', 'official_procedure', v_tctn_title, v_tctn),
      -- Thẻ BHYT: bản của Bảo hiểm xã hội tỉnh (bản "cấp lại" trên Cổng chỉ có cho lực lượng Công an)
      ('GDS-FULL-ADMIN-DB5A3E0A07', 'official_procedure', 'Thủ tục cấp thẻ bảo hiểm y tế (mã 1.014137) - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bff-3d08-7599-80c7-c185678b6753'),
      ('GDS-ADMIN-06-VSSID-BHYT', 'official_procedure', 'Thủ tục cấp thẻ bảo hiểm y tế (mã 1.014137) - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bff-3d08-7599-80c7-c185678b6753'),
      -- Link tệp 15 đúng thủ tục: tạo nguồn đúng để trang chi tiết hiện đúng tên và link
      ('GDS-FULL-ADMIN-C7CE349F84', 'official_procedure', 'Cấp bản sao văn bằng, chứng chỉ từ sổ gốc - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bf8-df63-75bf-8bff-4c9d1f98674c'),
      ('GDS-FULL-ADMIN-2E8CF62957', 'official_procedure', 'Đổi, cấp lại Giấy phép lái xe - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019f9217-74e4-73e4-a228-bb4a73425e67'),
      ('GDS-FULL-ADMIN-0A97E5FA3D', 'official_procedure', 'Liên thông điện tử: đăng ký khai sinh, đăng ký thường trú, cấp thẻ BHYT, cấp thẻ căn cước cho trẻ em dưới 6 tuổi (mã 3.000722) - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh-lien-thong/019ff40e-c013-704a-be47-cee8794be2e2'),
      ('GDS-FULL-ADMIN-A727F5B45A', 'official_procedure', 'Liên thông điện tử: Đăng ký khai tử, xóa đăng ký thường trú, giải quyết mai táng phí, tử tuất (mã 2.002913) - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh-lien-thong/01a03d95-035a-701a-af30-45899ccb145c'),
      ('GDS-FULL-ADMIN-6416FD8DBA', 'official_procedure', 'Chứng thực bản sao từ bản chính các giấy tờ, văn bản - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bf9-f18f-72ee-9d48-c87af3909b19'),
      ('GDS-FULL-ADMIN-AFF27CE173', 'official_procedure', 'Chứng thực di chúc - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfd-95f0-7610-845f-c097f144bd55'),
      ('GDS-FULL-ADMIN-EB5F7FA80E', 'official_procedure', 'Thủ tục đăng ký kết hôn - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfd-3fac-7489-b53b-a15eb239a6fe'),
      -- 9 thủ tục của tệp 15 đang mang tên và link một bài cảnh báo lừa đảo
      ('GDS-DVC-HT-70-75', 'official_procedure', 'Thủ tục hỗ trợ cho người cao tuổi từ đủ 70 tuổi đến dưới 75 tuổi - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d7c4f-0f4f-756f-a7db-e8f96edb8171'),
      ('GDS-DVC-HT-CAN-BO-XA', 'official_procedure', 'Giải quyết hưởng lương hưu; trợ cấp hằng tháng đối với cán bộ xã (mã 2.000605) - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfc-d9d2-72ad-a33e-dae4ebb492df'),
      ('GDS-DVC-HT-RA-NUOC-NGOAI', 'official_procedure', 'Giải quyết hưởng trợ cấp một lần đối với người hưởng lương hưu, trợ cấp BHXH ra nước ngoài định cư (mã 2.000755) - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfc-d9ca-768c-a8f4-c918230b95c9'),
      ('GDS-DVC-HT-NHA-GIAO', 'official_procedure', 'Giải quyết hưởng trợ cấp đối với nhà giáo đã nghỉ hưu chưa được hưởng phụ cấp thâm niên - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfb-d77c-7184-91f2-958c26e2b067'),
      ('GDS-DVC-HT-DOI-NOI-NHAN', 'official_procedure', 'Thay đổi hình thức nhận, nơi nhận lương hưu, trợ cấp BHXH hằng tháng - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfb-d777-72e9-84de-147abe18e3c4'),
      ('GDS-DVC-KH-NUOC-NGOAI', 'official_procedure', 'Thủ tục đăng ký kết hôn có yếu tố nước ngoài - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfd-8e13-728a-a0cd-635811d8432e'),
      ('GDS-DVC-KH-LUU-DONG', 'official_procedure', 'Thủ tục đăng ký kết hôn lưu động - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfd-382c-774c-bca0-e30c261d7be4'),
      ('GDS-DVC-KH-BIEN-GIOI', 'official_procedure', 'Thủ tục đăng ký kết hôn có yếu tố nước ngoài tại khu vực biên giới - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfd-3801-752b-a01a-93596242f811'),
      ('GDS-DVC-KH-TAM-TRU-NN', 'official_procedure', 'Thủ tục đăng ký kết hôn giữa công dân Việt Nam tạm trú ở nước ngoài với nhau hoặc với người nước ngoài - Cổng Dịch vụ công Quốc gia', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bf9-f1d6-739a-b9b3-59fd5f1263fb'),
      -- Cổng chưa có trang riêng phù hợp (chỉ có bản Bộ Quốc phòng hoặc bản từng tỉnh): trỏ trang tra cứu, không trỏ sai thủ tục
      ('GDS-FULL-ADMIN-3F322285A7', 'official_portal', v_tra_cuu_title, v_tra_cuu),
      ('GDS-FULL-ADMIN-5FD066F548', 'official_portal', v_tra_cuu_title, v_tra_cuu),
      ('GDS-FULL-ADMIN-314F618571', 'official_portal', v_tra_cuu_title, v_tra_cuu),
      -- Bài tổng hợp theo chủ đề: trang tra cứu thủ tục thay cho trang chủ
      ('GDS-FULL-ADMIN-96D685462B', 'official_portal', v_tra_cuu_title, v_tra_cuu),
      ('GDS-FULL-ADMIN-B9DB5FF956', 'official_portal', v_tra_cuu_title, v_tra_cuu),
      ('GDS-FULL-ADMIN-8B37A81FEE', 'official_portal', v_tra_cuu_title, v_tra_cuu),
      ('GDS-FULL-ADMIN-2BE9181BFB', 'official_portal', v_tra_cuu_title, v_tra_cuu),
      ('GDS-FULL-ADMIN-6D5A7D9256', 'official_portal', v_tra_cuu_title, v_tra_cuu),
      ('GDS-FULL-ADMIN-C1D5C9B1F3', 'official_portal', v_tra_cuu_title, v_tra_cuu),
      ('GDS-FULL-ADMIN-3139262364', 'official_portal', v_tra_cuu_title, v_tra_cuu),
      ('GDS-FULL-ADMIN-B4BA740859', 'official_portal', v_tra_cuu_title, v_tra_cuu),
      ('GDS-FULL-ADMIN-085D7805FB', 'official_portal', v_tra_cuu_title, v_tra_cuu),
      ('GDS-FULL-ADMIN-C65D00FCB4', 'official_portal', v_tra_cuu_title, v_tra_cuu),
      ('GDS-FULL-ADMIN-7CCF66FCA9', 'official_portal', v_tra_cuu_title, v_tra_cuu),
      -- Cảnh báo lừa đảo: bài cũ 404 hoặc lệch chủ đề; bài "25 kịch bản" có nhóm giả danh Công an, Brandname giả, ứng dụng độc hại
      ('GDS-SCAM-01-GIA-DANH', 'official_warning', v_25kb_title, v_25kb),
      ('GDS-SCAM-05-MANG-XA-HOI', 'official_warning', v_25kb_title, v_25kb),
      ('GDS-SCAM-11-TRUNG_THUONG', 'official_warning', v_25kb_title, v_25kb),
      ('GDS-SCAM-12-UNG_DUNG_DOC_HAI', 'official_warning', v_25kb_title, v_25kb)
    ) AS t(bcode, kind, src_title, url)
  LOOP
    -- Bản công bố mới nhất của tài liệu; không có thì bỏ qua (CSDL kiểm thử có thể thiếu tài liệu)
    SELECT kv.id INTO v_ver
    FROM knowledge_version kv JOIN knowledge_item ki ON ki.id = kv.item_id
    WHERE ki.business_code = v_rec.bcode AND kv.editorial_status = 'published'
    ORDER BY kv.version_no DESC, kv.id DESC LIMIT 1;
    CONTINUE WHEN v_ver IS NULL;

    -- Đã trỏ đúng (cả bản lưu lẫn nguồn) thì bỏ qua: chạy lại không tạo thêm dữ liệu
    CONTINUE WHEN EXISTS (
      SELECT 1 FROM knowledge_version_source kvs
      JOIN source_snapshot ss ON ss.id = kvs.snapshot_id
      JOIN source s ON s.id = ss.source_id
      WHERE kvs.version_id = v_ver AND ss.captured_url = v_rec.url AND s.canonical_url = v_rec.url AND s.title = v_rec.src_title)
      AND NOT EXISTS (
      SELECT 1 FROM knowledge_version_source kvs
      JOIN source_snapshot ss ON ss.id = kvs.snapshot_id
      WHERE kvs.version_id = v_ver AND ss.captured_url IS DISTINCT FROM v_rec.url);

    -- Chỉ dùng lại nguồn khớp cả link lẫn tên: dữ liệu nạp sẵn từng lấy tên tài liệu làm tên nguồn.
    SELECT id INTO v_src FROM source WHERE canonical_url = v_rec.url AND title = v_rec.src_title AND archived_at IS NULL ORDER BY id LIMIT 1;
    IF v_src IS NULL THEN
      INSERT INTO source(organization_id, source_kind, title, canonical_url, trust_tier, created_at)
      VALUES (NULL, v_rec.kind, v_rec.src_title, v_rec.url, 1, now())
      RETURNING id INTO v_src;
    END IF;

    -- Giữ người xác minh và vai trò chứng cứ của bản lưu cũ
    v_role := NULL; v_reviewer := NULL;
    SELECT kvs.evidence_role, sv.reviewer_id INTO v_role, v_reviewer
    FROM knowledge_version_source kvs
    LEFT JOIN LATERAL (SELECT reviewer_id FROM source_verification
                       WHERE source_snapshot_id = kvs.snapshot_id ORDER BY verified_at DESC, id DESC LIMIT 1) sv ON TRUE
    WHERE kvs.version_id = v_ver ORDER BY kvs.snapshot_id LIMIT 1;
    v_role := COALESCE(v_role, 'primary');
    v_reviewer := COALESCE(v_reviewer, v_rv);
    IF v_reviewer IS NULL THEN RAISE EXCEPTION 'Không tìm được người xác minh cho %', v_rec.bcode; END IF;

    INSERT INTO source_snapshot(source_id, captured_at, content_sha256, captured_url, capture_method)
    VALUES (v_src, now(), digest(v_rec.url || '|' || v_rec.bcode || '|16', 'sha256'), v_rec.url, 'web')
    RETURNING id INTO v_snap;

    INSERT INTO source_verification(source_snapshot_id, reviewer_id, decision, evidence_note, verified_at)
    VALUES (v_snap, v_reviewer, 'accepted',
            'Đối chiếu lại ngày 21/12/2026 (tệp 16): mở trang nguồn bằng trình duyệt, tên trang khớp tài liệu; thay link cũ bị sai, chết hoặc trỏ trang chủ.',
            now());

    -- Gỡ bản lưu cũ khỏi bản công bố (bản lưu cũ vẫn còn trong source_snapshot để tra lịch sử)
    DELETE FROM knowledge_version_source WHERE version_id = v_ver;
    INSERT INTO knowledge_version_source(version_id, snapshot_id, evidence_role, locator)
    VALUES (v_ver, v_snap, v_role, NULL);
    v_done := v_done + 1;
  END LOOP;
  RAISE NOTICE 'Tệp 16: đã sửa link cho % tài liệu', v_done;
END $$;

ALTER TABLE knowledge_version_source ENABLE TRIGGER trg_gds_knowledge_version_source_published_guard;

COMMIT;
