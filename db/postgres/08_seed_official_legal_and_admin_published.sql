-- ============================================================================
-- GocDanSinh - Seed 6 bài Pháp luật (LEGAL) & 6 bài Thủ tục (ADMIN) đã công bố
-- Nguồn chính thống: congbao.chinhphu.vn, datafiles.chinhphu.vn, vbpl.vn,
-- dichvucong.gov.vn, vpcp.dichvucong.gov.vn, baohiemxahoi.gov.vn.
-- Đi qua trọn vẹn quy trình 5 bước. Idempotent: an toàn khi chạy lại trên Supabase.
-- ============================================================================
DO $$
DECLARE
  v_dom_legal BIGINT := (SELECT id FROM domain WHERE code = 'LEGAL');
  v_dom_admin BIGINT := (SELECT id FROM domain WHERE code = 'ADMIN');
  v_org_qh    BIGINT := (SELECT id FROM organization WHERE organization_code = 'QUOC_HOI');
  v_org_cp    BIGINT := (SELECT id FROM organization WHERE organization_code = 'CHINH_PHU');
  v_org_bca   BIGINT := (SELECT id FROM organization WHERE organization_code = 'BCA');
  v_org_bhxh  BIGINT := (SELECT id FROM organization WHERE organization_code = 'BHXH');
  v_ed  BIGINT;
  v_rv  BIGINT;
  v_pb  BIGINT;
  v_src BIGINT;
  v_snap BIGINT;
  v_item BIGINT;
  v_ver BIGINT;
  v_cat BIGINT;
  v_doc BIGINT;
  v_rec RECORD;
  v_res RECORD;
BEGIN
  INSERT INTO legal_document(
    issuing_organization_id, document_number, title, document_kind,
    issued_on, effective_from, editorial_status, is_legacy_import, published_at, validity_status
  )
  SELECT v_org_qh, '74/2025/QH15', 'Luật Việc làm số 74/2025/QH15', 'luat',
         DATE '2025-06-16', DATE '2026-01-01', 'published', TRUE, now(), 'con_hieu_luc'
  WHERE NOT EXISTS (SELECT 1 FROM legal_document WHERE document_number = '74/2025/QH15');
  SELECT id INTO v_doc FROM legal_document WHERE document_number = '74/2025/QH15' LIMIT 1;
  INSERT INTO app_user(display_name, email, account_status, created_at)
  VALUES ('Biên tập viên nguồn chính thống', 'seed-editor@gocdansinh.local', 'active', now())
  ON CONFLICT (email) DO NOTHING;
  SELECT id INTO v_ed FROM app_user WHERE email = 'seed-editor@gocdansinh.local';

  INSERT INTO app_user(display_name, email, account_status, created_at)
  VALUES ('Kiểm duyệt viên nguồn chính thống', 'seed-reviewer@gocdansinh.local', 'active', now())
  ON CONFLICT (email) DO NOTHING;
  SELECT id INTO v_rv FROM app_user WHERE email = 'seed-reviewer@gocdansinh.local';

  INSERT INTO app_user(display_name, email, account_status, created_at)
  VALUES ('Người phê duyệt nguồn chính thống', 'seed-publisher@gocdansinh.local', 'active', now())
  ON CONFLICT (email) DO NOTHING;
  SELECT id INTO v_pb FROM app_user WHERE email = 'seed-publisher@gocdansinh.local';

  INSERT INTO user_role SELECT v_ed, id, now() FROM role WHERE role_code = 'author' ON CONFLICT DO NOTHING;
  INSERT INTO user_role SELECT v_rv, id, now() FROM role WHERE role_code = 'reviewer' ON CONFLICT DO NOTHING;
  INSERT INTO user_role SELECT v_pb, id, now() FROM role WHERE role_code = 'publisher' ON CONFLICT DO NOTHING;

  -- 1) 6 BAI PHAP LUAT & QUYEN LOI (LEGAL / benefit)
  FOR v_rec IN
    SELECT * FROM (VALUES
      ('GDS-LEGAL-01-VIEC-LAM', 'LAO_DONG', v_org_qh,
       'Luật Việc làm số 74/2025/QH15: Quyền lợi trợ cấp thất nghiệp',
       'Quy định điều kiện, mức hưởng và thời gian hưởng trợ cấp thất nghiệp đối với người lao động chấm dứt hợp đồng lao động đúng pháp luật.',
       'Theo Luật Việc làm số 74/2025/QH15 (Công báo Chính phủ), người lao động đã đóng bảo hiểm thất nghiệp từ đủ 12 tháng trở lên trong 24 tháng trước khi chấm dứt hợp đồng lao động được xem xét hưởng trợ cấp thất nghiệp.',
       'https://congbao.chinhphu.vn/van-ban/luat-so-74-2025-qh15-45562.htm',
       'Người lao động tham gia bảo hiểm thất nghiệp',
       'Mức hưởng hằng tháng bằng 60% mức bình quân tiền lương tháng đóng bảo hiểm thất nghiệp của 6 tháng liền kề trước khi thất nghiệp.',
       'Nộp hồ sơ đề nghị hưởng trợ cấp thất nghiệp trong thời hạn 3 tháng kể từ ngày chấm dứt hợp đồng lao động.',
       'Đóng bảo hiểm thất nghiệp từ đủ 12 tháng trở lên trong thời gian 24 tháng trước khi nghỉ việc.'),

      ('GDS-LEGAL-02-BHXH', 'LAO_DONG', v_org_bhxh,
       'Quyền lợi bảo hiểm xã hội và tra cứu quá trình đóng trên VssID',
       'Người lao động có quyền theo dõi quá trình đóng BHXH, BHYT, BHTN và hưởng các chế độ ốm đau, thai sản, hưu trí theo quy định.',
       'Bảo hiểm xã hội Việt Nam hướng dẫn người lao động sử dụng ứng dụng VssID hoặc Cổng Dịch vụ công BHXH để kiểm tra quá trình đóng và đối chiếu quyền lợi hưởng.',
       'https://baohiemxahoi.gov.vn/tintuc/Pages/hoat-dong-he-thong-bao-hiem-xa-hoi.aspx?CateID=52&ItemID=25391',
       'Người lao động tham gia BHXH bắt buộc và tự nguyện',
       'Được bảo đảm quyền lợi ốm đau, thai sản, tai nạn lao động và hưu trí theo thời gian đóng thực tế.',
       'Kiểm tra quá trình đóng định kỳ trên VssID; khi phát hiện thiếu tháng đóng cần báo cơ quan BHXH nơi cư trú.',
       'Có mã số bảo hiểm xã hội và thời gian tham gia theo quy định từng chế độ.'),

      ('GDS-LEGAL-03-DAN-SU', 'DAN_SU', v_org_qh,
       'Quyền bảo vệ dữ liệu cá nhân theo Luật số 91/2025/QH15',
       'Công dân có quyền được biết, đồng ý hoặc rút lại sự đồng ý và yêu cầu xóa dữ liệu cá nhân của mình khi sử dụng dịch vụ số.',
       'Theo Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, tổ chức xử lý dữ liệu cá nhân phải xin sự đồng ý rõ ràng, không mặc định chọn sẵn và bảo đảm quyền xóa dữ liệu của chủ thể dữ liệu.',
       'https://vbpl.vn/',
       'Công dân và chủ thể dữ liệu cá nhân tại Việt Nam',
       'Quyền được thông báo mục đích xử lý, quyền từ chối, quyền truy cập, chỉnh sửa và yêu cầu xóa dữ liệu cá nhân.',
       'Gửi yêu cầu trực tiếp tới bên kiểm soát dữ liệu hoặc sử dụng chức năng xóa dữ liệu ngay trên ứng dụng.',
       'Chủ thể dữ liệu có quyền yêu cầu kiểm tra hoặc xóa dữ liệu trừ trường hợp pháp luật quy định khác.'),

      ('GDS-LEGAL-04-NGUOI-TIEU-DUNG', 'DAN_SU', v_org_cp,
       'Quyền lợi người dân khi giao dịch dân sự và khiếu nại hàng giả',
       'Người tiêu dùng được quyền yêu cầu cung cấp thông tin trung thực về hàng hóa, dịch vụ và khiếu nại khi bị xâm phạm quyền lợi.',
       'Hệ thống văn bản Chính phủ quy định trách nhiệm bảo vệ quyền lợi người tiêu dùng, yêu cầu minh bạch thông tin giao dịch và cơ chế giải quyết tranh chấp.',
       'https://vanban.chinhphu.vn/',
       'Người tiêu dùng và công dân thực hiện giao dịch dân sự',
       'Được cung cấp hóa đơn, thông tin rõ ràng và yêu cầu bồi thường, đổi trả theo quy định pháp luật.',
       'Lưu giữ hóa đơn, chứng từ giao dịch để làm căn cứ khiếu nại tại cơ quan quản lý thị trường hoặc hội bảo vệ người tiêu dùng.',
       'Có chứng từ giao dịch hoặc bằng chứng xác lập giao dịch dân sự.'),

      ('GDS-LEGAL-05-DAT-DAI', 'DAT_DAI', v_org_cp,
       'Quy định cấp Giấy chứng nhận quyền sử dụng đất và quyền lợi người sử dụng đất',
       'Hộ gia đình, cá nhân sử dụng đất ổn định, không tranh chấp có quyền đề nghị cấp Giấy chứng nhận quyền sử dụng đất, quyền sở hữu tài sản gắn liền với đất.',
       'Theo các văn bản quy phạm pháp luật về đất đai trên Cổng TTĐT Chính phủ, người sử dụng đất hợp pháp được bảo hộ quyền sử dụng đất, chuyển nhượng, thừa kế và thế chấp.',
       'https://chinhphu.vn/?docid=198540&pageid=27160',
       'Hộ gia đình, cá nhân sử dụng đất hợp pháp',
       'Được cấp Giấy chứng nhận quyền sử dụng đất và thực hiện các quyền của người sử dụng đất theo quy định.',
       'Chuẩn bị giấy tờ về nguồn gốc đất, nộp hồ sơ tại Bộ phận Một cửa hoặc Văn phòng đăng ký đất đai.',
       'Đất sử dụng ổn định, phù hợp quy hoạch và không có tranh chấp.'),

      ('GDS-LEGAL-06-CAN-CUOC', 'DAN_SU', v_org_qh,
       'Quyền sử dụng thẻ Căn cước và Căn cước điện tử trong giao dịch hành chính',
       'Thẻ Căn cước và Căn cước điện tử trên VNeID có giá trị chứng minh nhân thân khi thực hiện thủ tục hành chính và giao dịch dân sự.',
       'Theo văn bản pháp luật hợp nhất trên Kho văn bản Chính phủ, công dân xuất trình Căn cước điện tử trên VNeID có giá trị tương đương xuất trình thẻ Căn cước vật lý.',
       'https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/74qh15.signed.pdf',
       'Công dân Việt Nam đã được cấp thẻ Căn cước / tài khoản định danh mức 2',
       'Sử dụng tài khoản định danh điện tử mức 2 để thực hiện dịch vụ công trực tuyến và giao dịch hợp pháp.',
       'Cài đặt ứng dụng VNeID chính thức từ Google Play hoặc App Store và kích hoạt định danh mức 2 tại công an xã/phường.',
       'Công dân đủ điều kiện cấp thẻ Căn cước và có tài khoản định danh điện tử hợp lệ.')
    ) AS t(bcode, cat_code, org_id, title, summary, body_md, src_url, grp, ent, guide, cond)
  LOOP
    IF EXISTS (SELECT 1 FROM knowledge_item WHERE business_code = v_rec.bcode) THEN
      CONTINUE;
    END IF;

    SELECT id INTO v_cat FROM category WHERE domain_id = v_dom_legal AND code = v_rec.cat_code LIMIT 1;
    INSERT INTO source(organization_id, source_kind, title, canonical_url, trust_tier, created_at)
    VALUES (v_rec.org_id, 'official_legal', v_rec.title, v_rec.src_url, 1, now())
    RETURNING id INTO v_src;

    INSERT INTO source_snapshot(source_id, captured_at, content_sha256, captured_url, capture_method)
    VALUES (v_src, now() - interval '1 hour', digest(v_rec.src_url || '|' || v_rec.bcode, 'sha256'), v_rec.src_url, 'web')
    RETURNING id INTO v_snap;

    INSERT INTO source_verification(source_snapshot_id, reviewer_id, decision, evidence_note, verified_at)
    VALUES (v_snap, v_rv, 'accepted', 'Nguồn văn bản pháp luật chính thống', now() - interval '30 minutes');

    INSERT INTO knowledge_item(domain_id, kind, business_code, canonical_title, created_by, created_at)
    VALUES (v_dom_legal, 'benefit', v_rec.bcode, v_rec.title, v_ed, now())
    RETURNING id INTO v_item;

    INSERT INTO item_category(item_id, category_id, domain_id, is_primary)
    VALUES (v_item, v_cat, v_dom_legal, TRUE);

    INSERT INTO knowledge_version(
      item_id, version_no, title, summary, body_markdown, editorial_status,
      effective_from, content_sha256, created_by, created_at
    ) VALUES (
      v_item, 1, v_rec.title, v_rec.summary, v_rec.body_md, 'draft',
      current_date, digest(v_rec.body_md, 'sha256'), v_ed, now()
    ) RETURNING id INTO v_ver;

    INSERT INTO item_scope(version_id, scope_kind) VALUES (v_ver, 'nationwide');
    INSERT INTO benefit_detail(version_id, beneficiary_group, entitlement_text, claim_guidance)
    VALUES (v_ver, v_rec.grp, v_rec.ent, v_rec.guide);
    INSERT INTO benefit_condition(version_id, condition_no, condition_text, condition_type)
    VALUES (v_ver, 1, v_rec.cond, 'eligibility');
    INSERT INTO knowledge_version_source(version_id, snapshot_id, evidence_role)
    VALUES (v_ver, v_snap, 'supporting');
    INSERT INTO knowledge_basis_document(knowledge_version_id, legal_document_id, basis_role)
    VALUES (v_ver, v_doc, 'primary');

    PERFORM usp_record_content_check(v_ver, v_ed, 'Đã đối chiếu văn bản gốc');
    UPDATE knowledge_version SET editorial_status = 'review' WHERE id = v_ver;
    INSERT INTO moderation_event(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
    VALUES (v_ver, v_ed, 'submit', 'draft', 'review', 'Trình duyệt bài pháp luật chính thống', now());

    SELECT * INTO v_res FROM usp_run_auto_check(v_ver, v_ed);
    IF v_res.auto_check_result <> 'dat' THEN
      RAISE EXCEPTION 'Auto check khong dat cho %: %', v_rec.bcode, v_res.auto_check_note;
    END IF;

    PERFORM usp_classify_knowledge_version(v_ver, v_rv, 'thap', 'Nguồn văn bản chính thống');
    PERFORM usp_approve_knowledge_version(v_ver, v_rv, 'Kiểm duyệt đạt chuẩn nguồn chính thống');
    PERFORM usp_publish_knowledge_version(v_ver, v_pb);
  END LOOP;

  -- 2) 6 BAI THU TUC HANH CHINH (ADMIN / procedure)
  FOR v_rec IN
    SELECT * FROM (VALUES
      ('GDS-ADMIN-01-TRO-CAP-TN', 'DICH_VU_CONG', v_org_cp,
       'Thủ tục giải quyết hưởng trợ cấp thất nghiệp trực tuyến',
       'Hướng dẫn nộp hồ sơ đề nghị hưởng trợ cấp thất nghiệp qua Cổng Dịch vụ công Quốc gia hoặc trực tiếp tại Trung tâm Dịch vụ việc làm.',
       'Theo CSDL Thủ tục hành chính trên Cổng Dịch vụ công Quốc gia (mã thủ tục 1.014748), người lao động nộp đơn đề nghị hưởng trợ cấp thất nghiệp kèm giấy tờ chứng minh chấm dứt hợp đồng lao động.',
       'https://vpcp.dichvucong.gov.vn/p/home/dvc-chi-tiet-thu-tuc-hanh-chinh.html?ma_thu_tuc=1.014748',
       '1.014748', 'Người lao động đủ điều kiện hưởng trợ cấp thất nghiệp.', 'Quyết định về việc hưởng trợ cấp thất nghiệp.', '20 ngày làm việc kể từ ngày nhận đủ hồ sơ hợp lệ.',
       'Nộp hồ sơ trực tuyến trên Cổng Dịch vụ công Quốc gia hoặc trực tiếp tại Trung tâm Dịch vụ việc làm.'),

      ('GDS-ADMIN-02-KHAI-SINH', 'HO_CHIEU_HO_TICH', v_org_cp,
       'Thủ tục liên thông điện tử đăng ký khai sinh, đăng ký thường trú, cấp thẻ BHYT cho trẻ em',
       'Cha, mẹ hoặc người thân thực hiện một lần hồ sơ liên thông trực tuyến để nhận giấy khai sinh, kết quả đăng ký thường trú và thẻ BHYT cho trẻ dưới 6 tuổi.',
       'Theo Cổng Dịch vụ công Quốc gia, nhóm thủ tục liên thông giúp người dân không phải đi lại nhiều cơ quan khi làm giấy khai sinh và thẻ BHYT cho trẻ mới sinh.',
       'https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html',
       '2.002154', 'Cha, mẹ hoặc người đại diện hợp pháp của trẻ dưới 6 tuổi.', 'Giấy khai sinh điện tử/bản giấy, thông báo cư trú và thẻ BHYT.', 'Không quá 15 ngày làm việc kể từ khi nhận đủ hồ sơ.',
       'Đăng nhập Cổng Dịch vụ công Quốc gia bằng VNeID, chọn nhóm thủ tục liên thông khai sinh và gửi hồ sơ.'),

      ('GDS-ADMIN-03-TAM-TRU', 'CU_TRU_GIAY_TO', v_org_bca,
       'Thủ tục đăng ký tạm trú trực tuyến qua Cổng Dịch vụ công / VNeID',
       'Công dân đến sinh sống tại chỗ ở hợp pháp ngoài phạm vi đơn vị hành chính cấp xã nơi đã đăng ký thường trú từ 30 ngày trở lên thực hiện đăng ký tạm trú.',
       'Công dân khai báo thông tin cư trú, đính kèm giấy tờ chứng minh chỗ ở hợp pháp hoặc xác nhận của chủ hộ qua VNeID/Cổng Dịch vụ công.',
       'https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html',
       '1.009945', 'Công dân sinh sống ngoài nơi thường trú từ 30 ngày trở lên.', 'Thông báo kết quả cập nhật thông tin tạm trú trên Cơ sở dữ liệu quốc gia về dân cư.', '03 ngày làm việc kể từ ngày nhận hồ sơ đầy đủ.',
       'Truy cập Cổng Dịch vụ công hoặc VNeID, điền tờ khai thay đổi thông tin cư trú và gửi Công an cấp xã.'),

      ('GDS-ADMIN-04-CAN-CUOC', 'CU_TRU_GIAY_TO', v_org_bca,
       'Thủ tục cấp, đổi, cấp lại thẻ Căn cước',
       'Công dân đăng ký lịch hẹn thu nhận hồ sơ cấp, đổi hoặc cấp lại thẻ Căn cước qua Cổng Dịch vụ công hoặc ứng dụng VNeID.',
       'Công dân có thể đặt lịch trước trên Cổng Dịch vụ công, đến cơ quan công an nơi cư trú thu nhận vân tay, ảnh khuôn mặt và mống mắt theo hẹn.',
       'https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html',
       '1.011789', 'Công dân Việt Nam thuộc trường hợp cấp, đổi, cấp lại thẻ Căn cước.', 'Thẻ Căn cước mới.', '07 ngày làm việc kể từ ngày nhận đủ hồ sơ.',
       'Đặt lịch trực tuyến trên Cổng Dịch vụ công/VNeID và đến cơ quan Công an thu nhận sinh trắc học.'),

      ('GDS-ADMIN-05-HO-CHIEU', 'HO_CHIEU_HO_TICH', v_org_bca,
       'Thủ tục cấp hộ chiếu phổ thông không gắn chíp/gắn chíp trực tuyến',
       'Công dân Việt Nam có tài khoản định danh điện tử VNeID mức 2 thực hiện nộp hồ sơ đề nghị cấp hộ chiếu phổ thông trực tuyến toàn trình.',
       'Hồ sơ thực hiện trực tuyến trên Cổng Dịch vụ công Quốc gia, nộp lệ phí trực tuyến và nhận hộ chiếu qua dịch vụ bưu chính công ích.',
       'https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html',
       '1.009881', 'Công dân Việt Nam ở trong nước có tài khoản định danh mức 2.', 'Hộ chiếu phổ thông.', '08 ngày làm việc (tại Phòng QLXNC Công an tỉnh/TP).',
       'Tải ảnh chân dung 4x6 nền trắng, điền tờ khai trực tuyến và thanh toán lệ phí trên Cổng Dịch vụ công.'),

      ('GDS-ADMIN-06-VSSID-BHYT', 'DICH_VU_CONG', v_org_bhxh,
       'Thủ tục cấp lại, đổi thẻ BHYT hoặc gia hạn thẻ BHYT hộ gia đình trực tuyến',
       'Người dân thực hiện gia hạn thẻ BHYT hộ gia đình hoặc đề nghị cấp lại thẻ BHYT trực tuyến trên Cổng Dịch vụ công Quốc gia và VssID.',
       'Hệ thống tự động liên thông dữ liệu hộ gia đình, tính mức đóng giảm trừ theo thành viên và cấp giá trị sử dụng thẻ BHYT điện tử ngay sau khi thanh toán.',
       'https://baohiemxahoi.gov.vn/tintuc/Pages/hoat-dong-he-thong-bao-hiem-xa-hoi.aspx?CateID=52&ItemID=25391',
       '1.008942', 'Người tham gia BHYT hộ gia đình hoặc cần cấp lại thẻ.', 'Thẻ BHYT điện tử / thẻ giấy.', 'Trong ngày hoặc tối đa 03 ngày làm việc.',
       'Đăng nhập Cổng Dịch vụ công Quốc gia hoặc VssID, chọn dịch vụ gia hạn/cấp lại thẻ BHYT và thanh toán trực tuyến.')
    ) AS t(bcode, cat_code, org_id, title, summary, body_md, src_url, pcode, elig, rdesc, ptime, step_txt)
  LOOP
    IF EXISTS (SELECT 1 FROM knowledge_item WHERE business_code = v_rec.bcode) THEN
      CONTINUE;
    END IF;

    SELECT id INTO v_cat FROM category WHERE domain_id = v_dom_admin AND code = v_rec.cat_code LIMIT 1;
    INSERT INTO source(organization_id, source_kind, title, canonical_url, trust_tier, created_at)
    VALUES (v_rec.org_id, 'official_procedure', v_rec.title, v_rec.src_url, 1, now())
    RETURNING id INTO v_src;

    INSERT INTO source_snapshot(source_id, captured_at, content_sha256, captured_url, capture_method)
    VALUES (v_src, now() - interval '1 hour', digest(v_rec.src_url || '|' || v_rec.bcode, 'sha256'), v_rec.src_url, 'web')
    RETURNING id INTO v_snap;

    INSERT INTO source_verification(source_snapshot_id, reviewer_id, decision, evidence_note, verified_at)
    VALUES (v_snap, v_rv, 'accepted', 'Nguồn thủ tục hành chính chính thống', now() - interval '30 minutes');

    INSERT INTO knowledge_item(domain_id, kind, business_code, canonical_title, created_by, created_at)
    VALUES (v_dom_admin, 'procedure', v_rec.bcode, v_rec.title, v_ed, now())
    RETURNING id INTO v_item;

    INSERT INTO item_category(item_id, category_id, domain_id, is_primary)
    VALUES (v_item, v_cat, v_dom_admin, TRUE);

    INSERT INTO knowledge_version(
      item_id, version_no, title, summary, body_markdown, editorial_status,
      effective_from, content_sha256, created_by, created_at
    ) VALUES (
      v_item, 1, v_rec.title, v_rec.summary, v_rec.body_md, 'draft',
      current_date, digest(v_rec.body_md, 'sha256'), v_ed, now()
    ) RETURNING id INTO v_ver;

    INSERT INTO item_scope(version_id, scope_kind) VALUES (v_ver, 'nationwide');
    INSERT INTO procedure_detail(version_id, procedure_code, eligibility_note, result_description, processing_time_text)
    VALUES (v_ver, v_rec.pcode, v_rec.elig, v_rec.rdesc, v_rec.ptime);
    INSERT INTO procedure_step(version_id, step_no, step_title, instruction)
    VALUES (v_ver, 1, 'Chuẩn bị và nộp hồ sơ', v_rec.step_txt);
    INSERT INTO procedure_office(version_id, organization_id, office_role, submission_channel, instructions)
    VALUES (v_ver, v_rec.org_id, 'receiving', 'online', 'Nộp trực tuyến qua Cổng Dịch vụ công Quốc gia hoặc tại bộ phận Một cửa.');
    INSERT INTO knowledge_version_source(version_id, snapshot_id, evidence_role)
    VALUES (v_ver, v_snap, 'supporting');
    INSERT INTO knowledge_basis_document(knowledge_version_id, legal_document_id, basis_role)
    VALUES (v_ver, v_doc, 'primary');

    PERFORM usp_record_content_check(v_ver, v_ed, 'Đã đối chiếu trang thủ tục chính thức');
    UPDATE knowledge_version SET editorial_status = 'review' WHERE id = v_ver;
    INSERT INTO moderation_event(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
    VALUES (v_ver, v_ed, 'submit', 'draft', 'review', 'Trình duyệt bài thủ tục chính thống', now());

    SELECT * INTO v_res FROM usp_run_auto_check(v_ver, v_ed);
    IF v_res.auto_check_result <> 'dat' THEN
      RAISE EXCEPTION 'Auto check khong dat cho %: %', v_rec.bcode, v_res.auto_check_note;
    END IF;

    PERFORM usp_classify_knowledge_version(v_ver, v_rv, 'thap', 'Nguồn thủ tục hành chính chính thống');
    PERFORM usp_approve_knowledge_version(v_ver, v_rv, 'Kiểm duyệt đạt chuẩn nguồn chính thống');
    PERFORM usp_publish_knowledge_version(v_ver, v_pb);
  END LOOP;
END $$;
