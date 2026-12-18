-- ============================================================================
-- GocDanSinh - Bổ sung chi tiết nhiều bước cho các thủ tục đã có + nạp thêm
-- 8 tài liệu chính thống (4 Thủ tục + 4 Pháp luật) đi qua quy trình 5 bước.
-- Idempotent: an toàn khi chạy lại trên PostgreSQL / Supabase SQL Editor.
-- ============================================================================
DO $$
DECLARE
  v_dom_legal BIGINT := (SELECT id FROM domain WHERE code = 'LEGAL');
  v_dom_admin BIGINT := (SELECT id FROM domain WHERE code = 'ADMIN');
  v_org_qh    BIGINT := (SELECT id FROM organization WHERE organization_code = 'QUOC_HOI');
  v_org_cp    BIGINT := (SELECT id FROM organization WHERE organization_code = 'CHINH_PHU');
  v_org_bca   BIGINT := (SELECT id FROM organization WHERE organization_code = 'BCA');
  v_org_btc   BIGINT := (SELECT id FROM organization WHERE organization_code = 'BTC');
  v_org_bhxh  BIGINT := (SELECT id FROM organization WHERE organization_code = 'BHXH');
  v_ed  BIGINT;
  v_rv  BIGINT;
  v_pb  BIGINT;
  v_src BIGINT;
  v_snap BIGINT;
  v_item BIGINT;
  v_ver BIGINT;
  v_v1 BIGINT;
  v_cat BIGINT;
  v_doc BIGINT;
  v_rec RECORD;
  v_res RECORD;
BEGIN
  SELECT id INTO v_ed FROM app_user WHERE email = 'seed-editor@gocdansinh.local';
  SELECT id INTO v_rv FROM app_user WHERE email = 'seed-reviewer@gocdansinh.local';
  SELECT id INTO v_pb FROM app_user WHERE email = 'seed-publisher@gocdansinh.local';
  SELECT id INTO v_doc FROM legal_document WHERE document_number = '74/2025/QH15' LIMIT 1;

  -- A. Tạo phiên bản 2 (chi tiết 3 bước) cho thủ tục Tạm trú (không sửa trực tiếp bản đã công bố)
  IF EXISTS (SELECT 1 FROM knowledge_item WHERE business_code = 'GDS-ADMIN-03-TAM-TRU')
     AND NOT EXISTS (
       SELECT 1 FROM knowledge_version kv
       JOIN knowledge_item ki ON ki.id = kv.item_id
       WHERE ki.business_code = 'GDS-ADMIN-03-TAM-TRU' AND kv.version_no = 2
     ) THEN
    SELECT ki.id INTO v_item FROM knowledge_item ki WHERE ki.business_code = 'GDS-ADMIN-03-TAM-TRU';
    SELECT kvs.snapshot_id INTO v_snap
    FROM knowledge_version_source kvs
    JOIN knowledge_version kv ON kv.id = kvs.version_id
    WHERE kv.item_id = v_item
    LIMIT 1;

    INSERT INTO knowledge_version(
      item_id, version_no, title, summary, body_markdown, editorial_status,
      effective_from, content_sha256, created_by, created_at
    ) VALUES (
      v_item, 2,
      'Thủ tục đăng ký tạm trú trực tuyến qua Cổng Dịch vụ công / VNeID',
      'Công dân đến sinh sống tại chỗ ở hợp pháp ngoài phạm vi đơn vị hành chính cấp xã nơi đã đăng ký thường trú từ 30 ngày trở lên thực hiện đăng ký tạm trú trong 03 ngày làm việc.',
      'Công dân khai báo thông tin cư trú, đính kèm giấy tờ chứng minh chỗ ở hợp pháp hoặc xác nhận của chủ hộ qua VNeID hoặc Cổng Dịch vụ công Quốc gia.',
      'draft', current_date, digest('GDS-ADMIN-03-TAM-TRU-v2', 'sha256'), v_ed, now()
    ) RETURNING id INTO v_ver;

    INSERT INTO item_scope(version_id, scope_kind) VALUES (v_ver, 'nationwide');
    INSERT INTO procedure_detail(version_id, procedure_code, eligibility_note, result_description, processing_time_text)
    VALUES (v_ver, '1.009945', 'Công dân sinh sống ngoài nơi thường trú từ 30 ngày trở lên.', 'Thông báo kết quả cập nhật thông tin tạm trú trên Cơ sở dữ liệu quốc gia về dân cư.', '03 ngày làm việc kể từ ngày nhận hồ sơ đầy đủ.');
    INSERT INTO procedure_step(version_id, step_no, step_title, instruction) VALUES
      (v_ver, 1, 'Chuẩn bị tờ khai CT01 và thông tin chỗ ở hợp pháp', 'Chuẩn bị Tờ khai thay đổi thông tin cư trú (mẫu CT01, đối chiếu mẫu hiện hành theo Thông tư 53/2025/TT-BCA). Cơ quan đăng ký cư trú có thể khai thác giấy tờ chứng minh chỗ ở hợp pháp từ dữ liệu điện tử; trường hợp về ở với hộ gia đình và được chủ hộ/chủ sở hữu đồng ý theo quy định có thể không phải xuất trình giấy tờ chỗ ở.'),
      (v_ver, 2, 'Nộp hồ sơ trực tuyến hoặc tại Công an cấp xã', 'Nộp trực tuyến qua Cổng Dịch vụ công Quốc gia / ứng dụng VNeID (theo mức định danh áp dụng cho từng phương thức) hoặc nộp trực tiếp tại Công an cấp xã nơi dự kiến tạm trú.'),
      (v_ver, 3, 'Theo dõi và nhận kết quả (03 ngày làm việc)', 'Công an cấp xã kiểm tra, xác minh và cập nhật thông tin tạm trú vào Cơ sở dữ liệu về cư trú; nhận kết quả theo phương thức trả kết quả đã đăng ký (qua Cổng Dịch vụ công/VNeID hoặc tại cơ quan đăng ký cư trú).');
    INSERT INTO procedure_office(version_id, organization_id, office_role, submission_channel, instructions)
    VALUES (v_ver, v_org_bca, 'receiving', 'online', 'Nộp trực tuyến qua VNeID / Cổng Dịch vụ công Quốc gia hoặc tại Công an cấp xã.');
    INSERT INTO knowledge_version_source(version_id, snapshot_id, evidence_role) VALUES (v_ver, v_snap, 'supporting');
    INSERT INTO knowledge_basis_document(knowledge_version_id, legal_document_id, basis_role) VALUES (v_ver, v_doc, 'primary');

    PERFORM usp_record_content_check(v_ver, v_ed, 'Bổ sung chi tiết 3 bước thủ tục tạm trú');
    UPDATE knowledge_version SET editorial_status = 'review' WHERE id = v_ver;
    INSERT INTO moderation_event(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
    VALUES (v_ver, v_ed, 'submit', 'draft', 'review', 'Trình duyệt bản cập nhật 3 bước tạm trú', now());
    SELECT * INTO v_res FROM usp_run_auto_check(v_ver, v_ed);
    IF v_res.auto_check_result <> 'dat' THEN RAISE EXCEPTION 'Auto check khong dat cho TAM-TRU v2: %', v_res.auto_check_note; END IF;
    PERFORM usp_classify_knowledge_version(v_ver, v_rv, 'thap', 'Nguồn thủ tục hành chính chính thống');
    PERFORM usp_approve_knowledge_version(v_ver, v_rv, 'Kiểm duyệt đạt chuẩn nguồn chính thống');
    SELECT kv.id INTO v_v1 FROM knowledge_version kv WHERE kv.item_id = v_item AND kv.version_no = 1 AND kv.editorial_status = 'published';
    IF v_v1 IS NOT NULL THEN
      PERFORM usp_withdraw_knowledge_version(v_v1, v_pb, 'Cập nhật phiên bản 2 chi tiết 3 bước');
    END IF;
    PERFORM usp_publish_knowledge_version(v_ver, v_pb);
  END IF;

  -- B. Nạp thêm 4 thủ tục hành chính phổ biến (đăng ký kết hôn, thường trú, khai tử, GPLX)
  FOR v_rec IN
    SELECT * FROM (VALUES
      ('GDS-ADMIN-07-KET-HON', 'HO_CHIEU_HO_TICH', v_org_cp,
       'Thủ tục đăng ký kết hôn trong nước',
       'Hai bên nam, nữ đủ điều kiện kết hôn nộp tờ khai và xuất trình giấy tờ tùy thân qua Cổng Dịch vụ công hoặc tại Trung tâm Phục vụ hành chính công có thẩm quyền để UBND cấp xã giải quyết.',
       'Theo CSDL Thủ tục hành chính trên Cổng Dịch vụ công Quốc gia (mã thủ tục 1.000894), từ ngày 09/01/2025 công dân Việt Nam đăng ký kết hôn với nhau trong nước không phải nộp Giấy xác nhận tình trạng hôn nhân (cơ quan giải quyết tự tra cứu, xác minh).',
       'https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html',
       '1.000894', 'Nam từ đủ 20 tuổi trở lên, nữ từ đủ 18 tuổi trở lên, tự nguyện kết hôn và không vi phạm điều cấm.', 'Giấy chứng nhận kết hôn (02 bản chính).', 'Giải quyết ngay trong ngày (trường hợp cần xác minh thêm thì không quá 05 ngày làm việc, tùy mã thủ tục cụ thể).',
       'Chuẩn bị Tờ khai đăng ký kết hôn và xuất trình Căn cước công dân/hộ chiếu. Công dân Việt Nam đăng ký kết hôn trong nước không phải nộp Giấy xác nhận tình trạng hôn nhân (áp dụng từ 09/01/2025).',
       'Nộp trực tuyến trên Cổng Dịch vụ công Quốc gia hoặc trực tiếp tại Trung tâm Phục vụ hành chính công / Bộ phận Một cửa có thẩm quyền để UBND cấp xã nơi cư trú của một trong hai bên giải quyết.',
       'Hai bên nam, nữ cùng có mặt để kiểm tra thông tin, ký vào Sổ hộ tịch và Giấy chứng nhận kết hôn.'),

      ('GDS-ADMIN-08-THUONG-TRU', 'CU_TRU_GIAY_TO', v_org_bca,
       'Thủ tục đăng ký thường trú',
       'Công dân có chỗ ở hợp pháp thuộc quyền sở hữu của mình hoặc được chủ hộ/chủ sở hữu đồng ý thực hiện đăng ký thường trú tại Công an cấp xã hoặc qua VNeID.',
       'Công dân nộp Tờ khai thay đổi thông tin cư trú kèm giấy tờ chứng minh chỗ ở hợp pháp qua Cổng Dịch vụ công hoặc trực tiếp tại Công an cấp xã.',
       'https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html',
       '1.009944', 'Công dân có chỗ ở hợp pháp và đáp ứng điều kiện đăng ký thường trú theo Luật Cư trú.', 'Thông báo cập nhật thông tin thường trú trên Cơ sở dữ liệu quốc gia về dân cư.', '07 ngày làm việc kể từ ngày nhận đủ hồ sơ hợp lệ.',
       'Chuẩn bị Tờ khai thay đổi thông tin cư trú (mẫu CT01) và giấy tờ chứng minh chỗ ở hợp pháp (sổ hồng, hợp đồng mua bán/thuê nhà có xác nhận...).',
       'Nộp hồ sơ trực tuyến qua VNeID / Cổng Dịch vụ công Quốc gia hoặc trực tiếp tại Công an cấp xã nơi có chỗ ở hợp pháp.',
       'Công an cấp xã thẩm định hồ sơ, xác minh thực tế (nếu cần) và cập nhật nơi thường trú mới trong 07 ngày làm việc.'),

      ('GDS-ADMIN-09-KHAI-TU', 'HO_CHIEU_HO_TICH', v_org_cp,
       'Thủ tục đăng ký khai tử (và liên thông xóa đăng ký thường trú, trợ cấp mai táng)',
       'Người thân thực hiện đăng ký khai tử tại UBND cấp xã nơi cư trú cuối cùng của người đã mất trong thời hạn 15 ngày kể từ ngày có người chết.',
       'Thủ tục đăng ký khai tử có thể thực hiện trực tiếp tại UBND cấp xã hoặc qua nhóm thủ tục liên thông trên Cổng Dịch vụ công Quốc gia.',
       'https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html',
       '2.002155', 'Vợ, chồng, con, cha, mẹ hoặc người thân thích của người đã mất.', 'Trích lục khai tử và kết quả giải quyết liên thông (nếu chọn).', 'Giải quyết ngay trong ngày làm việc (liên thông trợ cấp mai táng giải quyết theo quy định BHXH).',
       'Chuẩn bị Giấy báo tử (hoặc giấy tờ thay thế hợp lệ), giấy tờ tùy thân của người đi khai và thông tin nhân thân người đã mất.',
       'Nộp hồ sơ tại UBND cấp xã nơi cư trú cuối cùng của người đã mất hoặc qua Cổng Dịch vụ công Quốc gia.',
       'Nhận Trích lục khai tử; nếu thực hiện liên thông sẽ tiếp tục nhận thông báo xóa thường trú và trợ cấp mai táng phí.'),

      ('GDS-ADMIN-10-GPLX', 'DICH_VU_CONG', v_org_cp,
       'Thủ tục cấp, đổi giấy phép lái xe trực tuyến toàn trình',
       'Công dân thực hiện đổi giấy phép lái xe (mức độ 4) trực tuyến trên Cổng Dịch vụ công Quốc gia mà không cần đến trực tiếp cơ quan cấp phép.',
       'Người dân chuẩn bị giấy khám sức khỏe điện tử, ảnh chân dung và thực hiện nộp hồ sơ, thanh toán lệ phí trực tuyến trên Cổng Dịch vụ công.',
       'https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html',
       '1.002815', 'Người có giấy phép lái xe còn hạn hoặc quá hạn theo quy định và có tài khoản định danh VNeID.', 'Giấy phép lái xe mới (nhận qua bưu chính).', '05 ngày làm việc kể từ ngày nhận đủ hồ sơ hợp lệ.',
       'Khám sức khỏe tại cơ sở y tế có liên thông giấy khám sức khỏe điện tử, chuẩn bị ảnh chân dung và ảnh chụp GPLX/CCCD hiện có.',
       'Đăng nhập Cổng Dịch vụ công Quốc gia, chọn dịch vụ Đổi giấy phép lái xe mức độ 4, nhập mã giấy khám sức khỏe điện tử và nộp lệ phí trực tuyến.',
       'Theo dõi tiến độ xử lý hồ sơ và nhận giấy phép lái xe mới tại nhà qua dịch vụ bưu chính công ích.')
    ) AS t(bcode, cat_code, org_id, title, summary, body_md, src_url, pcode, elig, rdesc, ptime, s1, s2, s3)
  LOOP
    IF EXISTS (SELECT 1 FROM knowledge_item WHERE business_code = v_rec.bcode) THEN
      CONTINUE;
    END IF;
    SELECT id INTO v_cat FROM category WHERE domain_id = v_dom_admin AND code = v_rec.cat_code LIMIT 1;
    INSERT INTO source(organization_id, source_kind, title, canonical_url, trust_tier, created_at)
    VALUES (v_rec.org_id, 'official_procedure', v_rec.title, v_rec.src_url, 1, now()) RETURNING id INTO v_src;
    INSERT INTO source_snapshot(source_id, captured_at, content_sha256, captured_url, capture_method)
    VALUES (v_src, now() - interval '1 hour', digest(v_rec.src_url || '|' || v_rec.bcode, 'sha256'), v_rec.src_url, 'web') RETURNING id INTO v_snap;
    INSERT INTO source_verification(source_snapshot_id, reviewer_id, decision, evidence_note, verified_at)
    VALUES (v_snap, v_rv, 'accepted', 'Nguồn thủ tục hành chính chính thống', now() - interval '30 minutes');
    INSERT INTO knowledge_item(domain_id, kind, business_code, canonical_title, created_by, created_at)
    VALUES (v_dom_admin, 'procedure', v_rec.bcode, v_rec.title, v_ed, now()) RETURNING id INTO v_item;
    INSERT INTO item_category(item_id, category_id, domain_id, is_primary) VALUES (v_item, v_cat, v_dom_admin, TRUE);
    INSERT INTO knowledge_version(item_id, version_no, title, summary, body_markdown, editorial_status, effective_from, content_sha256, created_by, created_at)
    VALUES (v_item, 1, v_rec.title, v_rec.summary, v_rec.body_md, 'draft', current_date, digest(v_rec.body_md, 'sha256'), v_ed, now()) RETURNING id INTO v_ver;
    INSERT INTO item_scope(version_id, scope_kind) VALUES (v_ver, 'nationwide');
    INSERT INTO procedure_detail(version_id, procedure_code, eligibility_note, result_description, processing_time_text)
    VALUES (v_ver, v_rec.pcode, v_rec.elig, v_rec.rdesc, v_rec.ptime);
    INSERT INTO procedure_step(version_id, step_no, step_title, instruction) VALUES
      (v_ver, 1, 'Chuẩn bị hồ sơ, giấy tờ', v_rec.s1),
      (v_ver, 2, 'Nộp hồ sơ trực tuyến hoặc tại bộ phận Một cửa', v_rec.s2),
      (v_ver, 3, 'Theo dõi giải quyết và nhận kết quả', v_rec.s3);
    INSERT INTO procedure_office(version_id, organization_id, office_role, submission_channel, instructions)
    VALUES (v_ver, v_rec.org_id, 'receiving', 'online', 'Thực hiện qua Cổng Dịch vụ công Quốc gia hoặc tại cơ quan tiếp nhận có thẩm quyền.');
    INSERT INTO knowledge_version_source(version_id, snapshot_id, evidence_role) VALUES (v_ver, v_snap, 'supporting');
    INSERT INTO knowledge_basis_document(knowledge_version_id, legal_document_id, basis_role) VALUES (v_ver, v_doc, 'primary');

    PERFORM usp_record_content_check(v_ver, v_ed, 'Đã đối chiếu trang thủ tục chính thức');
    UPDATE knowledge_version SET editorial_status = 'review' WHERE id = v_ver;
    INSERT INTO moderation_event(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
    VALUES (v_ver, v_ed, 'submit', 'draft', 'review', 'Trình duyệt bài thủ tục chính thống', now());
    SELECT * INTO v_res FROM usp_run_auto_check(v_ver, v_ed);
    IF v_res.auto_check_result <> 'dat' THEN RAISE EXCEPTION 'Auto check khong dat cho %: %', v_rec.bcode, v_res.auto_check_note; END IF;
    PERFORM usp_classify_knowledge_version(v_ver, v_rv, 'thap', 'Nguồn thủ tục hành chính chính thống');
    PERFORM usp_approve_knowledge_version(v_ver, v_rv, 'Kiểm duyệt đạt chuẩn nguồn chính thống');
    SELECT kv.id INTO v_v1 FROM knowledge_version kv WHERE kv.item_id = v_item AND kv.version_no = 1 AND kv.editorial_status = 'published';
    IF v_v1 IS NOT NULL THEN
      PERFORM usp_withdraw_knowledge_version(v_v1, v_pb, 'Cập nhật phiên bản 2 chi tiết 3 bước');
    END IF;
    PERFORM usp_publish_knowledge_version(v_ver, v_pb);
  END LOOP;

  -- C. Nạp thêm 4 bài Pháp luật & Quyền lợi (Thai sản, Hợp đồng LĐ, Thuế TNCN, Biến động đất đai)
  FOR v_rec IN
    SELECT * FROM (VALUES
      ('GDS-LEGAL-07-THAI-SAN', 'LAO_DONG', v_org_bhxh,
       'Quyền lợi chế độ thai sản cho lao động nữ và lao động nam',
       'Người lao động đóng BHXH đủ điều kiện khi sinh con được hưởng chế độ thai sản, trợ cấp một lần khi sinh con và nghỉ dưỡng sức.',
       'Theo quy định BHXH Việt Nam, lao động nữ sinh con được nghỉ việc hưởng chế độ thai sản 06 tháng (tăng thêm 01 tháng cho mỗi con từ con thứ hai trở đi) và nhận trợ cấp một lần bằng 02 lần mức lương cơ sở cho mỗi con.',
       'https://baohiemxahoi.gov.vn/tintuc/Pages/hoat-dong-he-thong-bao-hiem-xa-hoi.aspx?CateID=52&ItemID=25391',
       'Người lao động tham gia BHXH bắt buộc',
       'Hưởng 100% mức bình quân tiền lương tháng đóng BHXH của 06 tháng trước khi nghỉ việc hưởng chế độ thai sản và trợ cấp một lần khi sinh con.',
       'Nộp giấy khai sinh/giấy chứng sinh bản sao cho người sử dụng lao động để lập danh sách đề nghị cơ quan BHXH giải quyết trong thời hạn quy định.',
       'Đóng BHXH bắt buộc từ đủ 06 tháng trở lên trong thời gian 12 tháng trước khi sinh con hoặc nhận nuôi con nuôi.'),

      ('GDS-LEGAL-08-HOP-DONG-LD', 'LAO_DONG', v_org_qh,
       'Quyền lợi người lao động về hợp đồng lao động và tiền lương tối thiểu',
       'Người lao động có quyền giao kết hợp đồng lao động rõ ràng về công việc, tiền lương, thời giờ làm việc, nghỉ ngơi và được trả lương đúng hạn.',
       'Theo Bộ luật Lao động và hệ thống văn bản trên Công báo Chính phủ, tiền lương của người lao động không được thấp hơn mức lương tối thiểu vùng do Chính phủ quy định tại thời điểm áp dụng.',
       'https://congbao.chinhphu.vn/van-ban/luat-so-74-2025-qh15-45562.htm',
       'Người lao động làm việc theo hợp đồng lao động',
       'Được trả đủ, đúng hạn tiền lương theo thỏa thuận, đóng đầy đủ BHXH/BHYT/BHTN và hưởng tiền làm thêm giờ theo tỷ lệ luật định.',
       'Giữ bản chính hợp đồng lao động, bảng lương, sao kê nhận lương; khi bị chậm trả lương hoặc chấm dứt hợp đồng trái luật có thể đề nghị hòa giải viên lao động.',
       'Có quan hệ lao động hoặc hợp đồng lao động được xác lập hợp pháp.'),

      ('GDS-LEGAL-09-THUE-TNCN', 'DAN_SU', v_org_btc,
       'Quyền lợi giảm trừ gia cảnh và quyết toán thuế thu nhập cá nhân',
       'Cá nhân có thu nhập từ tiền lương, tiền công được tính giảm trừ gia cảnh cho bản thân và người phụ thuộc đủ điều kiện trước khi tính thuế TNCN.',
       'Người nộp thuế có trách nhiệm kê khai người phụ thuộc và thực hiện quyết toán thuế TNCN hằng năm để xác định số thuế phải nộp hoặc được hoàn thuế nộp thừa.',
       'https://vbpl.vn/',
       'Cá nhân cư trú có thu nhập từ tiền lương, tiền công',
       'Được áp dụng mức giảm trừ gia cảnh cho bản thân và từng người phụ thuộc hợp lệ, đồng thời được hoàn thuế nếu số thuế đã khấu trừ lớn hơn số phải nộp.',
       'Đăng ký mã số thuế người phụ thuộc, tổng hợp chứng từ khấu trừ thuế TNCN và nộp hồ sơ quyết toán thuế trực tuyến qua ứng dụng eTax Mobile / Thuế điện tử.',
       'Có thu nhập chịu thuế và đáp ứng điều kiện chứng minh người phụ thuộc theo quy định.'),

      ('GDS-LEGAL-10-BIEN-DONG-DAT', 'DAT_DAI', v_org_cp,
       'Quyền đăng ký biến động đất đai khi chuyển nhượng, tặng cho, thừa kế',
       'Người nhận chuyển nhượng, tặng cho hoặc thừa kế quyền sử dụng đất có quyền và nghĩa vụ đăng ký biến động đất đai trong thời hạn quy định.',
       'Theo quy định pháp luật đất đai trên Cổng TTĐT Chính phủ, việc đăng ký biến động tại Văn phòng đăng ký đất đai bảo đảm quyền sở hữu hợp pháp của người nhận chuyển quyền.',
       'https://chinhphu.vn/?docid=198540&pageid=27160',
       'Người sử dụng đất thực hiện chuyển nhượng, tặng cho, thừa kế',
       'Được cập nhật tên trên Giấy chứng nhận quyền sử dụng đất hoặc cấp đổi Giấy chứng nhận mới sau khi hoàn thành nghĩa vụ tài chính.',
       'Công chứng/chứng thực hợp đồng giao dịch, kê khai nghĩa vụ tài chính (thuế TNCN, lệ phí trước bạ) và nộp hồ sơ tại Bộ phận Một cửa hoặc Văn phòng đăng ký đất đai.',
       'Đất đã có Giấy chứng nhận hợp pháp, không có tranh chấp và không bị kê biên thi hành án.')
    ) AS t(bcode, cat_code, org_id, title, summary, body_md, src_url, grp, ent, guide, cond)
  LOOP
    IF EXISTS (SELECT 1 FROM knowledge_item WHERE business_code = v_rec.bcode) THEN
      CONTINUE;
    END IF;
    SELECT id INTO v_cat FROM category WHERE domain_id = v_dom_legal AND code = v_rec.cat_code LIMIT 1;
    INSERT INTO source(organization_id, source_kind, title, canonical_url, trust_tier, created_at)
    VALUES (v_rec.org_id, 'official_legal', v_rec.title, v_rec.src_url, 1, now()) RETURNING id INTO v_src;
    INSERT INTO source_snapshot(source_id, captured_at, content_sha256, captured_url, capture_method)
    VALUES (v_src, now() - interval '1 hour', digest(v_rec.src_url || '|' || v_rec.bcode, 'sha256'), v_rec.src_url, 'web') RETURNING id INTO v_snap;
    INSERT INTO source_verification(source_snapshot_id, reviewer_id, decision, evidence_note, verified_at)
    VALUES (v_snap, v_rv, 'accepted', 'Nguồn văn bản pháp luật chính thống', now() - interval '30 minutes');
    INSERT INTO knowledge_item(domain_id, kind, business_code, canonical_title, created_by, created_at)
    VALUES (v_dom_legal, 'benefit', v_rec.bcode, v_rec.title, v_ed, now()) RETURNING id INTO v_item;
    INSERT INTO item_category(item_id, category_id, domain_id, is_primary) VALUES (v_item, v_cat, v_dom_legal, TRUE);
    INSERT INTO knowledge_version(item_id, version_no, title, summary, body_markdown, editorial_status, effective_from, content_sha256, created_by, created_at)
    VALUES (v_item, 1, v_rec.title, v_rec.summary, v_rec.body_md, 'draft', current_date, digest(v_rec.body_md, 'sha256'), v_ed, now()) RETURNING id INTO v_ver;
    INSERT INTO item_scope(version_id, scope_kind) VALUES (v_ver, 'nationwide');
    INSERT INTO benefit_detail(version_id, beneficiary_group, entitlement_text, claim_guidance) VALUES (v_ver, v_rec.grp, v_rec.ent, v_rec.guide);
    INSERT INTO benefit_condition(version_id, condition_no, condition_text, condition_type) VALUES (v_ver, 1, v_rec.cond, 'eligibility');
    INSERT INTO knowledge_version_source(version_id, snapshot_id, evidence_role) VALUES (v_ver, v_snap, 'supporting');
    INSERT INTO knowledge_basis_document(knowledge_version_id, legal_document_id, basis_role) VALUES (v_ver, v_doc, 'primary');

    PERFORM usp_record_content_check(v_ver, v_ed, 'Đã đối chiếu văn bản gốc');
    UPDATE knowledge_version SET editorial_status = 'review' WHERE id = v_ver;
    INSERT INTO moderation_event(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
    VALUES (v_ver, v_ed, 'submit', 'draft', 'review', 'Trình duyệt bài pháp luật chính thống', now());
    SELECT * INTO v_res FROM usp_run_auto_check(v_ver, v_ed);
    IF v_res.auto_check_result <> 'dat' THEN RAISE EXCEPTION 'Auto check khong dat cho %: %', v_rec.bcode, v_res.auto_check_note; END IF;
    PERFORM usp_classify_knowledge_version(v_ver, v_rv, 'thap', 'Nguồn văn bản chính thống');
    PERFORM usp_approve_knowledge_version(v_ver, v_rv, 'Kiểm duyệt đạt chuẩn nguồn chính thống');
    SELECT kv.id INTO v_v1 FROM knowledge_version kv WHERE kv.item_id = v_item AND kv.version_no = 1 AND kv.editorial_status = 'published';
    IF v_v1 IS NOT NULL THEN
      PERFORM usp_withdraw_knowledge_version(v_v1, v_pb, 'Cập nhật phiên bản 2 chi tiết 3 bước');
    END IF;
    PERFORM usp_publish_knowledge_version(v_ver, v_pb);
  END LOOP;
END $$;
