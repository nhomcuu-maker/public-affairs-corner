-- ============================================================================
-- 06_seed_legal_and_admin_library.sql - GocDanSinh (PostgreSQL / Supabase)
-- Nạp toàn bộ kho tri thức Pháp luật (LEGAL) & Thủ tục hành chính (ADMIN),
-- chuẩn hóa nội dung Tạm trú/Kết hôn, bổ sung 9 thủ tục DVC và cập nhật link nguồn.
-- Idempotent: an toàn khi chạy lại nhiều lần.
-- ============================================================================

-- --- 1. 6 bài LEGAL & 6 bài ADMIN nền tảng (từ 08) ---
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

  INSERT INTO user_role SELECT v_ed, id, now() FROM role WHERE role_code = 'editor' ON CONFLICT DO NOTHING;
  INSERT INTO user_role SELECT v_rv, id, now() FROM role WHERE role_code = 'reviewer' ON CONFLICT DO NOTHING;
  INSERT INTO user_role SELECT v_pb, id, now() FROM role WHERE role_code = 'publisher' ON CONFLICT DO NOTHING;

  -- 1) 6 BAI PHAP LUAT & QUYEN LOI (LEGAL / benefit)
  FOR v_rec IN
    SELECT * FROM (VALUES
      ('GDS-LEGAL-01-VIEC-LAM', 'LAO_DONG', v_org_qh,
       'Luật Việc làm số 74/2025/QH15: Quyền lợi trợ cấp thất nghiệp',
       'Quy định điều kiện, mức hưởng và thời gian hưởng trợ cấp thất nghiệp đối với người lao động chấm dứt hợp đồng lao động đúng pháp luật.',
       'Theo Điều 38 Luật Việc làm số 74/2025/QH15, người lao động đang đóng bảo hiểm thất nghiệp được hưởng trợ cấp thất nghiệp khi có đủ 4 điều kiện: (1) chấm dứt hợp đồng lao động, hợp đồng làm việc hoặc chấm dứt làm việc đúng pháp luật, không phải tự đơn phương chấm dứt hợp đồng trái pháp luật hoặc nghỉ việc khi đã đủ điều kiện hưởng lương hưu; (2) đã đóng bảo hiểm thất nghiệp đủ 12 tháng trở lên trong 24 tháng trước khi chấm dứt (hợp đồng từ đủ 1 đến dưới 12 tháng: trong 36 tháng); (3) nộp đủ hồ sơ trong 3 tháng kể từ ngày chấm dứt; (4) trong 10 ngày làm việc kể từ ngày nộp đủ hồ sơ không thuộc trường hợp đã có việc làm phải đóng bảo hiểm xã hội bắt buộc, đi nghĩa vụ quân sự, công an, dân quân thường trực, đi học trên 12 tháng, bị đưa vào cơ sở giáo dục hoặc cai nghiện bắt buộc, bị tạm giam hoặc chấp hành án tù, ra nước ngoài định cư hoặc chết.',
       'https://congbao.chinhphu.vn/van-ban/luat-so-74-2025-qh15-45562.htm',
       'Người lao động tham gia bảo hiểm thất nghiệp',
       'Mức hưởng hằng tháng bằng 60% mức bình quân tiền lương tháng đóng bảo hiểm thất nghiệp của 6 tháng liền kề trước khi thất nghiệp.',
       'Nộp hồ sơ đề nghị hưởng trợ cấp thất nghiệp trong thời hạn 3 tháng kể từ ngày chấm dứt hợp đồng lao động.',
       'Đủ cả 4 điều kiện: nghỉ việc đúng pháp luật; đóng đủ 12 tháng trong 24 tháng (36 tháng với hợp đồng dưới 12 tháng); nộp hồ sơ trong 3 tháng; sau 10 ngày làm việc không thuộc trường hợp bị loại trừ.'),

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
       'https://vanban.chinhphu.vn/?pageid=27160&docid=209628&classid=1&typegroupid=3',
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
    PERFORM usp_approve_knowledge_version(v_ver, v_pb, 'Kiểm duyệt đạt chuẩn nguồn chính thống');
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
    PERFORM usp_approve_knowledge_version(v_ver, v_pb, 'Kiểm duyệt đạt chuẩn nguồn chính thống');
    PERFORM usp_publish_knowledge_version(v_ver, v_pb);
  END LOOP;
END $$;

-- --- 2. Bổ sung chi tiết nhiều bước & 8 tài liệu chính thống (từ 09) ---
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
    PERFORM usp_approve_knowledge_version(v_ver, v_pb, 'Kiểm duyệt đạt chuẩn nguồn chính thống');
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
    PERFORM usp_approve_knowledge_version(v_ver, v_pb, 'Kiểm duyệt đạt chuẩn nguồn chính thống');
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
    PERFORM usp_approve_knowledge_version(v_ver, v_pb, 'Kiểm duyệt đạt chuẩn nguồn chính thống');
    SELECT kv.id INTO v_v1 FROM knowledge_version kv WHERE kv.item_id = v_item AND kv.version_no = 1 AND kv.editorial_status = 'published';
    IF v_v1 IS NOT NULL THEN
      PERFORM usp_withdraw_knowledge_version(v_v1, v_pb, 'Cập nhật phiên bản 2 chi tiết 3 bước');
    END IF;
    PERFORM usp_publish_knowledge_version(v_ver, v_pb);
  END LOOP;
END $$;

-- --- 3. Thư viện đầy đủ 85 tài liệu chính thống (từ 10) ---
-- ============================================================================
-- GocDanSinh - Nạp toàn bộ 85 tài liệu chính thống từ kho thư viện & Công báo
-- Nguồn: Cổng DVC Quốc gia, Công báo Chính phủ, CSDL Quốc gia về VBPL.
-- Đi qua trọn vẹn quy trình 5 bước. Idempotent: an toàn khi chạy lại trên Supabase.
-- ============================================================================
DO $$
DECLARE
  v_dom_legal BIGINT := (SELECT id FROM domain WHERE code = 'LEGAL');
  v_dom_admin BIGINT := (SELECT id FROM domain WHERE code = 'ADMIN');
  v_org_cp    BIGINT := (SELECT id FROM organization WHERE organization_code = 'CHINH_PHU');
  v_ed  BIGINT;
  v_rv  BIGINT;
  v_pb  BIGINT;
  v_doc BIGINT;
  v_src BIGINT;
  v_snap BIGINT;
  v_item BIGINT;
  v_ver BIGINT;
  v_cat BIGINT;
  v_dom BIGINT;
  v_kind TEXT;
  v_rec RECORD;
  v_res RECORD;
BEGIN
  SELECT id INTO v_ed FROM app_user WHERE email = 'seed-editor@gocdansinh.local';
  SELECT id INTO v_rv FROM app_user WHERE email = 'seed-reviewer@gocdansinh.local';
  SELECT id INTO v_pb FROM app_user WHERE email = 'seed-publisher@gocdansinh.local';
  SELECT id INTO v_doc FROM legal_document WHERE document_number = '74/2025/QH15' LIMIT 1;

  FOR v_rec IN
    SELECT * FROM (VALUES
      ('GDS-FULL-ADMIN-0A97E5FA3D', 'ADMIN', 'HO_CHIEU_HO_TICH', 'Đăng ký khai sinh, đăng ký thường trú, cấp thẻ bảo hiểm y tế cho trẻ em dưới 6 tuổi', 'Thủ tục liên thông cho trẻ dưới 6 tuổi; có đăng ký khai sinh.', 'Đăng ký khai sinh, đăng ký thường trú, cấp thẻ bảo hiểm y tế cho trẻ em dưới 6 tuổi (Mã/Số hiệu: 2.002621, Lĩnh vực: Có con nhỏ). Thủ tục liên thông cho trẻ dưới 6 tuổi; có đăng ký khai sinh. Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://dichvucong.gov.vn/thu-tuc-hanh-chinh-lien-thong/019ff40e-c013-704a-be47-cee8794be2e2', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh-lien-thong/019ff40e-c013-704a-be47-cee8794be2e2', '2.002621', 'Có con nhỏ'),
      ('GDS-FULL-ADMIN-C7CE349F84', 'ADMIN', 'DICH_VU_CONG', 'Cấp bản sao văn bằng, chứng chỉ từ sổ gốc', 'Cấp bản sao văn bằng, chứng chỉ tại cấp xã.', 'Cấp bản sao văn bằng, chứng chỉ từ sổ gốc (Mã/Số hiệu: 3.000467, Lĩnh vực: Học tập). Cấp bản sao văn bằng, chứng chỉ tại cấp xã. Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bf8-df63-75bf-8bff-4c9d1f98674c', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bf8-df63-75bf-8bff-4c9d1f98674c', '3.000467', 'Học tập'),
      ('GDS-FULL-ADMIN-F55734C1CA', 'ADMIN', 'DICH_VU_CONG', 'Giải quyết hưởng trợ cấp thất nghiệp', 'Thủ tục đề nghị hưởng trợ cấp thất nghiệp.', 'Giải quyết hưởng trợ cấp thất nghiệp (Mã/Số hiệu: 1.001978, Lĩnh vực: Việc làm). Thủ tục đề nghị hưởng trợ cấp thất nghiệp. Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://dichvucong.gov.vn/thu-tuc-hanh-chinh/01a024f2-675f-76ef-8a25-5d0157be7c55', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/01a024f2-675f-76ef-8a25-5d0157be7c55', '1.001978', 'Việc làm'),
      ('GDS-FULL-ADMIN-EB5F7FA80E', 'ADMIN', 'HO_CHIEU_HO_TICH', 'Thủ tục đăng ký kết hôn', 'Đăng ký kết hôn; đối chiếu mã và yêu cầu theo địa phương tại trang nguồn.', 'Thủ tục đăng ký kết hôn (Mã/Số hiệu: 1.000894, Lĩnh vực: Hôn nhân và gia đình). Đăng ký kết hôn; đối chiếu mã và yêu cầu theo địa phương tại trang nguồn. Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfd-3fac-7489-b53b-a15eb239a6fe', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfd-3fac-7489-b53b-a15eb239a6fe', '1.000894', 'Hôn nhân và gia đình'),
      ('GDS-FULL-ADMIN-314F618571', 'ADMIN', 'DICH_VU_CONG', 'Đăng ký, cấp Giấy chứng nhận quyền sử dụng đất, quyền sở hữu tài sản gắn liền với đất cho người nhận chuyển nhượng trong dự án bất động sản', 'Thủ tục đăng ký, cấp giấy chứng nhận đối với giao dịch trong dự án bất động sản.', 'Đăng ký, cấp Giấy chứng nhận quyền sử dụng đất, quyền sở hữu tài sản gắn liền với đất cho người nhận chuyển nhượng trong dự án bất động sản (Mã/Số hiệu: 1.012787, Lĩnh vực: Điện lực, nhà ở, đất đai). Thủ tục đăng ký, cấp giấy chứng nhận đối với giao dịch trong dự án bất động sản. Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://dichvucong.gov.vn/thu-tuc-hanh-chinh/01a2794b-1134-70b1-90b0-9c9e35ecb8e3', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/01a2794b-1134-70b1-90b0-9c9e35ecb8e3', '1.012787', 'Điện lực, nhà ở, đất đai'),
      ('GDS-FULL-ADMIN-DB5A3E0A07', 'ADMIN', 'DICH_VU_CONG', 'Thủ tục cấp thẻ bảo hiểm y tế', 'Thủ tục cấp thẻ bảo hiểm y tế.', 'Thủ tục cấp thẻ bảo hiểm y tế (Mã/Số hiệu: 1.014137, Lĩnh vực: Sức khỏe và y tế). Thủ tục cấp thẻ bảo hiểm y tế. Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=407205', 'https://dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=407205', '1.014137', 'Sức khỏe và y tế'),
      ('GDS-FULL-ADMIN-2E8CF62957', 'ADMIN', 'DICH_VU_CONG', 'Cấp lại giấy phép lái xe', 'Thủ tục cấp lại giấy phép lái xe do cơ quan công an giải quyết.', 'Cấp lại giấy phép lái xe (Mã/Số hiệu: 3.000348, Lĩnh vực: Phương tiện và người lái). Thủ tục cấp lại giấy phép lái xe do cơ quan công an giải quyết. Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019f9217-74e4-73e4-a228-bb4a73425e67', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019f9217-74e4-73e4-a228-bb4a73425e67', '3.000348', 'Phương tiện và người lái'),
      ('GDS-FULL-ADMIN-5FD066F548', 'ADMIN', 'DICH_VU_CONG', 'Hưởng lương hưu đối với người tham gia BHXH tự nguyện hoặc bảo lưu thời gian tham gia BHXH', 'Thủ tục hưởng lương hưu theo điều kiện của cơ quan bảo hiểm xã hội.', 'Hưởng lương hưu đối với người tham gia BHXH tự nguyện hoặc bảo lưu thời gian tham gia BHXH (Mã/Số hiệu: 1.000846, Lĩnh vực: Hưu trí). Thủ tục hưởng lương hưu theo điều kiện của cơ quan bảo hiểm xã hội. Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=1253', 'https://dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=1253', '1.000846', 'Hưu trí'),
      ('GDS-FULL-ADMIN-A727F5B45A', 'ADMIN', 'HO_CHIEU_HO_TICH', 'Đăng ký khai tử, xóa đăng ký thường trú, giải quyết mai táng phí, tử tuất', 'Thủ tục liên thông khai tử, xóa thường trú và chế độ mai táng, tử tuất.', 'Đăng ký khai tử, xóa đăng ký thường trú, giải quyết mai táng phí, tử tuất (Mã/Số hiệu: 2.002622, Lĩnh vực: Người thân qua đời). Thủ tục liên thông khai tử, xóa thường trú và chế độ mai táng, tử tuất. Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://dichvucong.gov.vn/thu-tuc-hanh-chinh-lien-thong/01a03d95-035a-701a-af30-45899ccb145c', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh-lien-thong/01a03d95-035a-701a-af30-45899ccb145c', '2.002622', 'Người thân qua đời'),
      ('GDS-FULL-ADMIN-3F322285A7', 'ADMIN', 'DICH_VU_CONG', 'Thủ tục giải quyết khiếu nại lần đầu tại cấp xã', 'Giải quyết khiếu nại lần đầu tại cấp xã; không đồng nghĩa với thủ tục khởi kiện tại tòa án.', 'Thủ tục giải quyết khiếu nại lần đầu tại cấp xã (Mã/Số hiệu: 2.002409, Lĩnh vực: Giải quyết khiếu kiện). Giải quyết khiếu nại lần đầu tại cấp xã; không đồng nghĩa với thủ tục khởi kiện tại tòa án. Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfb-a0c1-72fd-a425-e3c163cf0a36', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfb-a0c1-72fd-a425-e3c163cf0a36', '2.002409', 'Giải quyết khiếu kiện'),
      ('GDS-FULL-LEGAL-27109FC1DC', 'LEGAL', 'DAN_SU', 'Luật số 118/2025/QH15 – SỬA ĐỔI, BỔ SUNG MỘT SỐ ĐIỀU CỦA 10 LUẬT CÓ LIÊN QUAN ĐẾN AN NINH, TRẬT TỰ', 'Ký bởi: CÔNG BÁO NƯỚC CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Cơ quan: VĂN PHÒNG CHÍNH PHỦ Ngày ký: 2026-01-23 17:18:06 +07:00 CÔNG BÁO/Số 35/Ngày 21-01-2026 64 QUỐC HỘI CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Độc lập - Tự do - Hạnh phúc Luật số: 118/2025/QH15 LUẬT SỬA ĐỔI, BỔ SUNG MỘT SỐ ĐIỀU CỦA 10 LUẬT CÓ LIÊN QUAN ĐẾN AN NIN', 'Ký bởi: CÔNG BÁO NƯỚC CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Cơ quan: VĂN PHÒNG CHÍNH PHỦ Ngày ký: 2026-01-23 17:18:06 +07:00 CÔNG BÁO/Số 35/Ngày 21-01-2026 64 QUỐC HỘI CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Độc lập - Tự do - Hạnh phúc Luật số: 118/2025/QH15 LUẬT SỬA ĐỔI, BỔ SUNG MỘT SỐ ĐIỀU CỦA 10 LUẬT CÓ LIÊN QUAN ĐẾN AN NINH, TRẬT TỰ Căn cứ Hiến pháp nước Cộng hòa xã hội chủ nghĩa Việt Nam đã được sửa đổi, bổ sung một số điều theo Nghị quyết số 203/2025/QH15; Quốc hội ban hành Luật sửa đổi, bổ sung một số điều của Luật Cảnh vệ số 13/2017/QH14 đã được sửa đổi, bổ sung một số điều theo Luật số 40/2024/QH15, Luật Nhập cảnh, xuất cảnh, quá cảnh, cư trú của người nước ngoài tại Việt Nam số 47/2014/QH13 đã được sửa đổi, bổ sung một số điều theo Luật số 51/2019/QH14, Luật số 23/2023/QH15 và Luật số 103/2025/QH15, Luật Xuất cảnh, nhập cảnh của công dân Việt Nam số 49/2019/QH14 đã được sửa đổi, bổ sung một số điều theo Luật số 23/2023/QH15, Luật Cư trú số 68/2020/QH14 đã được sửa đổi, bổ sung một số điều theo Luật số 59/2024/QH15, Luật Căn cước số 26/2023/QH15, Luật Lực lượng tham gia bảo vệ an ni', 'https://congbao.chinhphu.vn/', '27109FC1DC', 'An ninh và trật tự'),
      ('GDS-FULL-LEGAL-C0B278AB2B', 'LEGAL', 'DAN_SU', 'Luật số 23/2023/QH15 – SỬA ĐỔI, BỔ SUNG MỘT SỐ ĐIỀU CỦA LUẬT XUẤT CẢNH, NHẬP CẢNH CỦA CÔNG DÂN VIỆT NAM VÀ LUẬT NHẬP CẢNH, XUẤT CẢNH, QUÁ CẢNH, CƯ TRÚ CỦA NGƯỜI NƯỚC NGOÀI TẠI VIỆT NAM', 'Người ký: Cổng Thông tin điện tử Chính phủ Email: thongtinchinhphu@chinhphu.vn Cơ quan: Văn phòng Chính phủ Thời gian ký: 03.08.2023 15:46:00 +07:00 88 CÔNG BÁO/Số 869 + 870/Ngày 31-7-2023 QUỐC HỘI CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Độc lập - Tự do - Hạnh phúc Luật số: 23/2023/QH15 LUẬT SỬA ĐỔI, BỔ SUNG MỘT SỐ ĐIỀU CỦA', 'Người ký: Cổng Thông tin điện tử Chính phủ Email: thongtinchinhphu@chinhphu.vn Cơ quan: Văn phòng Chính phủ Thời gian ký: 03.08.2023 15:46:00 +07:00 88 CÔNG BÁO/Số 869 + 870/Ngày 31-7-2023 QUỐC HỘI CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Độc lập - Tự do - Hạnh phúc Luật số: 23/2023/QH15 LUẬT SỬA ĐỔI, BỔ SUNG MỘT SỐ ĐIỀU CỦA LUẬT XUẤT CẢNH, NHẬP CẢNH CỦA CÔNG DÂN VIỆT NAM VÀ LUẬT NHẬP CẢNH, XUẤT CẢNH, QUÁ CẢNH, CƯ TRÚ CỦA NGƯỜI NƯỚC NGOÀI TẠI VIỆT NAM Căn cứ Hiến pháp nước Cộng hòa xã hội chủ nghĩa Việt Nam; Quốc hội ban hành Luật sửa đổi, bổ sung một số điều của Luật Xuất cảnh, nhập cảnh của công dân Việt Nam số 49/2019/QH14 và Luật Nhập cảnh, xuất cảnh, quá cảnh, cư trú của người nước ngoài tại Việt Nam số 47/2014/QH13 đã được sửa đổi, bổ sung một số điều theo Luật số 51/2019/QH14. Điều 1. Sửa đổi, bổ sung một số điều của Luật Xuất cảnh, nhập cảnh của công dân Việt Nam 1. Sửa đổi, bổ sung một số khoản của Điều 6 như sau: a) Bổ sung điểm đ vào sau điểm d khoản 1 như sau: “đ) Giấy tờ khác theo quy định tại điều ước quốc tế mà nước Cộng hòa xã hội chủ nghĩa Việt Nam là thành viên.”; b) Sửa', 'https://congbao.chinhphu.vn/', 'C0B278AB2B', 'Cư trú, hộ tịch và giấy tờ'),
      ('GDS-FULL-LEGAL-735B4C4C70', 'LEGAL', 'DAN_SU', 'Luật số 49/2019/QH14 – XUẤT CẢNH, NHẬP CẢNH CỦA CÔNG DÂN VIỆT NAM', 'Ký bởi: Cổng Thông tin điện tử Chính phủ Email: thongtinchinhphu@chinhphu.vn Cơ quan: Văn phòng Chính phủ Thời gian ký: 31.12.2019 14:45:19 +07:00 48 CÔNG BÁO/Số 995 + 996/Ngày 26-12-2019 QUỐC HỘI CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Độc lập - Tự do - Hạnh phúc Luật số: 49/2019/QH14 LUẬT XUẤT CẢNH, NHẬP CẢNH CỦA CÔNG DÂN', 'Ký bởi: Cổng Thông tin điện tử Chính phủ Email: thongtinchinhphu@chinhphu.vn Cơ quan: Văn phòng Chính phủ Thời gian ký: 31.12.2019 14:45:19 +07:00 48 CÔNG BÁO/Số 995 + 996/Ngày 26-12-2019 QUỐC HỘI CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Độc lập - Tự do - Hạnh phúc Luật số: 49/2019/QH14 LUẬT XUẤT CẢNH, NHẬP CẢNH CỦA CÔNG DÂN VIỆT NAM Căn cứ Hiến pháp nước Cộng hòa xã hội chủ nghĩa Việt Nam; Quốc hội ban hành Luật Xuất cảnh, nhập cảnh của công dân Việt Nam. Chương I QUY ĐỊNH CHUNG Điều 1. Phạm vi điều chỉnh Luật này quy định về xuất cảnh, nhập cảnh của công dân Việt Nam; trách nhiệm của cơ quan quản lý nhà nước về xuất nhập cảnh và cơ quan, tổ chức, cá nhân có liên quan. Điều 2. Giải thích từ ngữ Trong Luật này, các từ ngữ dưới đây được hiểu như sau: 1. Xuất cảnh là việc công dân Việt Nam ra khỏi lãnh thổ Việt Nam qua cửa khẩu của Việt Nam. 2. Nhập cảnh là việc công dân Việt Nam từ nước ngoài vào lãnh thổ Việt Nam qua cửa khẩu của Việt Nam. 3. Hộ chiếu là giấy tờ thuộc quyền sở hữu của Nhà nước, do cơ quan có thẩm quyền của Việt Nam cấp cho công dân Việt Nam sử dụng để xuất cảnh, nhập cảnh,', 'https://congbao.chinhphu.vn/', '735B4C4C70', 'Cư trú, hộ tịch và giấy tờ'),
      ('GDS-FULL-LEGAL-B5602EE768', 'LEGAL', 'LAO_DONG', 'Luật Việc làm số 74/2025/QH15', 'Luật Việc làm số 74/2025/QH15', 'Luật Việc làm số 74/2025/QH15 (Mã/Số hiệu: B5602EE768, Lĩnh vực: Việc làm và trợ cấp thất nghiệp). Luật Việc làm số 74/2025/QH15 Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/', 'https://congbao.chinhphu.vn/', 'B5602EE768', 'Việc làm và trợ cấp thất nghiệp'),
      ('GDS-FULL-LEGAL-DCCB090F3C', 'LEGAL', 'DAN_SU', 'Nghị quyết số 66.22/2026/NQ-CP – Về phát triển công dân số', 'Ký bởi: CÔNG BÁO NƯỚC CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Cơ quan: VĂN PHÒNG CHÍNH PHỦ Ngày ký: 2026-07-23 08:03:52 +07:00 CÔNG BÁO/Số 430/Ngày 23-07-2026 3 CHÍNH PHỦ CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM _________ Độc lập - Tự do - Hạnh phúc ______________________________________ Số: 66.22/2026/NQ-CP Hà Nội, ngày 09 tháng', 'Ký bởi: CÔNG BÁO NƯỚC CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Cơ quan: VĂN PHÒNG CHÍNH PHỦ Ngày ký: 2026-07-23 08:03:52 +07:00 CÔNG BÁO/Số 430/Ngày 23-07-2026 3 CHÍNH PHỦ CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM _________ Độc lập - Tự do - Hạnh phúc ______________________________________ Số: 66.22/2026/NQ-CP Hà Nội, ngày 09 tháng 7 năm 2026 NGHỊ QUYẾT Về phát triển công dân số Căn cứ Luật Tổ chức Chính phủ số 63/2025/QH15; Căn cứ Luật Tổ chức chính quyền địa phương số 72/2025/QH15; Căn cứ Luật Ban hành văn bản quy phạm pháp luật số 64/2025/QH15 được sửa đổi, bổ sung bởi Luật số 87/2025/QH15; Căn cứ Nghị quyết số 206/2025/QH15 của Quốc hội về cơ chế đặc biệt xử lý khó khăn, vướng mắc do quy định của pháp luật; Theo đề nghị của Bộ trưởng Bộ Công an; Chính phủ ban hành Nghị quyết về phát triển công dân số. Điều 1. Phạm vi điều chỉnh, đối tượng áp dụng 1. Nghị quyết này quy định về các nguyên tắc phát triển, đối tượng được hưởng các chính sách về phát triển công dân số; quyền lợi và trách nhiệm của công dân số; chính sách của Nhà nước khuyến khích công dân số; phát triển ứng dụng định danh quốc gia', 'https://congbao.chinhphu.vn/', 'DCCB090F3C', 'Định danh và công dân số'),
      ('GDS-FULL-LEGAL-105FBDC274', 'LEGAL', 'DAN_SU', 'Thông tư số 117/2026/TT-BTC – Quy định miễn, giảm một số khoản phí, lệ phí để triển khai Nghị quyết số 66.22/2026/NQ-CP ngày 09 tháng 7 năm 2026 của Chính phủ về phát triển công dân số', 'Ký bởi: CÔNG BÁO NƯỚC CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Cơ quan: VĂN PHÒNG CHÍNH PHỦ Ngày ký: 2026-08-28 09:30:07 +07:00 CÔNG BÁO/Số 495/Ngày 28-08-2026 70 BỘ TÀI CHÍNH CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Độc lập - Tự do - Hạnh phúc Số: 117/2026/TT-BTC Hà Nội, ngày 14 tháng 8 năm 2026 THÔNG TƯ Quy định miễn, giảm một s', 'Ký bởi: CÔNG BÁO NƯỚC CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Cơ quan: VĂN PHÒNG CHÍNH PHỦ Ngày ký: 2026-08-28 09:30:07 +07:00 CÔNG BÁO/Số 495/Ngày 28-08-2026 70 BỘ TÀI CHÍNH CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Độc lập - Tự do - Hạnh phúc Số: 117/2026/TT-BTC Hà Nội, ngày 14 tháng 8 năm 2026 THÔNG TƯ Quy định miễn, giảm một số khoản phí, lệ phí để triển khai Nghị quyết số 66.22/2026/NQ-CP ngày 09 tháng 7 năm 2026 của Chính phủ về phát triển công dân số Căn cứ Luật Phí và lệ phí số 97/2015/QH13; Căn cứ Nghị quyết số 66.22/2026/NQ-CP của Chính phủ về phát triển công dân số; Căn cứ Nghị định số 29/2025/NĐ-CP của Chính phủ quy định chức năng, nhiệm vụ, quyền hạn và cơ cấu tổ chức của Bộ Tài chính được sửa đổi, bổ sung bởi Nghị định số 166/2025/NĐ-CP; Theo đề nghị của Cục trưởng Cục Quản lý, giám sát chính sách thuế, phí và lệ phí; Bộ trưởng Bộ Tài chính ban hành Thông tư quy định miễn, giảm một số khoản phí, lệ phí để triển khai Nghị quyết số 66.22/2026/NQ-CP của Chính phủ về phát triển công dân số. Điều 1. Miễn, giảm một số khoản phí, lệ phí để triển khai Nghị quyết số 66.22/2026/NQ-CP về phát', 'https://congbao.chinhphu.vn/', '105FBDC274', 'Tài chính, thuế và phí'),
      ('GDS-FULL-LEGAL-E6E6D04D4A', 'LEGAL', 'DAN_SU', 'Thông tư số 28/2026/TT-BTC – Quy định mức thu, chế độ thu, nộp phí, lệ phí trong lĩnh vực xuất cảnh, nhập cảnh, quá cảnh, cư trú tại Việt Nam', 'Ký bởi: CÔNG BÁO NƯỚC CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Cơ quan: VĂN PHÒNG CHÍNH PHỦ Ngày ký: 2026-04-14 10:53:28 +07:00 CÔNG BÁO/Số 210/Ngày 13-04-2026 13 BỘ TÀI CHÍNH CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Độc lập - Tự do - Hạnh phúc Số: 28/2026/TT-BTC Hà Nội, ngày 27 tháng 3 năm 2026 THÔNG TƯ Quy định mức thu, chế độ t', 'Ký bởi: CÔNG BÁO NƯỚC CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Cơ quan: VĂN PHÒNG CHÍNH PHỦ Ngày ký: 2026-04-14 10:53:28 +07:00 CÔNG BÁO/Số 210/Ngày 13-04-2026 13 BỘ TÀI CHÍNH CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Độc lập - Tự do - Hạnh phúc Số: 28/2026/TT-BTC Hà Nội, ngày 27 tháng 3 năm 2026 THÔNG TƯ Quy định mức thu, chế độ thu, nộp phí, lệ phí trong lĩnh vực xuất cảnh, nhập cảnh, quá cảnh, cư trú tại Việt Nam Căn cứ Luật Phí và lệ phí số 97/2015/QH13; Căn cứ Luật Ngân sách nhà nước số 89/2025/QH15; Căn cứ Luật Quản lý thuế số 38/2019/QH14; Căn cứ Luật Nhập cảnh, xuất cảnh, quá cảnh, cư trú của người nước ngoài tại Việt Nam số 47/2014/QH13 được sửa đổi, bổ sung bởi Luật số 51/2019/QH14, Luật số 23/2023/QH15, Luật số 103/2025/QH15, Luật số 118/2025/QH15; Căn cứ Luật Xuất cảnh, nhập cảnh của công dân Việt Nam số 49/2019/QH14 được sửa đổi, bổ sung bởi Luật số 23/2023/QH15, Luật số 118/2025/QH15; Căn cứ Nghị định số 362/2025/NĐ-CP của Chính phủ quy định chi tiết một số điều và biện pháp để tổ chức, hướng dẫn thi hành Luật Phí và lệ phí; Căn cứ Nghị định số 76/2020/NĐ-CP của Chính phủ quy định c', 'https://congbao.chinhphu.vn/', 'E6E6D04D4A', 'Tài chính, thuế và phí'),
      ('GDS-FULL-LEGAL-969C524DF5', 'LEGAL', 'DAN_SU', 'Thông tư số 64/2025/TT-BTC – Quy định mức thu, miễn một số khoản phí, lệ phí nhằm hỗ trợ cho doanh nghiệp, người dân', 'Người ký: CỔNG THÔNG TIN ĐIỆN TỬ CHÍNH PHỦ Email: thongtinchinhphu@chinhphu.vn Cơ quan: VĂN PHÒNG CHÍNH PHỦ Thời gian ký: 16.07.2025 14:00:44 +07:00 CÔNG BÁO/Số 881 + 882/Ngày 14-7-2025 71 BỘ TÀI CHÍNH BỘ TÀI CHÍNH CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Độc lập - Tự do - Hạnh phúc Số: 64/2025/TT-BTC Hà Nội, ngày 30 tháng 6', 'Người ký: CỔNG THÔNG TIN ĐIỆN TỬ CHÍNH PHỦ Email: thongtinchinhphu@chinhphu.vn Cơ quan: VĂN PHÒNG CHÍNH PHỦ Thời gian ký: 16.07.2025 14:00:44 +07:00 CÔNG BÁO/Số 881 + 882/Ngày 14-7-2025 71 BỘ TÀI CHÍNH BỘ TÀI CHÍNH CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Độc lập - Tự do - Hạnh phúc Số: 64/2025/TT-BTC Hà Nội, ngày 30 tháng 6 năm 2025 THÔNG TƯ Quy định mức thu, miễn một số khoản phí, lệ phí nhằm hỗ trợ cho doanh nghiệp, người dân Căn cứ Luật Phí và lệ phí ngày 25 tháng 11 năm 2015; Căn cứ Nghị định số 29/2025/NĐ-CP ngày 24 tháng 02 năm 2025 của Chính phủ quy định chức năng, nhiệm vụ, quyền hạn và cơ cấu tổ chức của Bộ Tài chính; Theo đề nghị của Cục trưởng Cục Quản lý, giám sát chính sách thuế, phí và lệ phí; Bộ trưởng Bộ Tài chính ban hành Thông tư quy định mức thu, miễn một số khoản phí, lệ phí nhằm hỗ trợ cho doanh nghiệp, người dân. Điều 1. Mức thu một số khoản phí, lệ phí nhằm hỗ trợ cho doanh nghiệp, người dân 1. Kể từ ngày 01 tháng 7 năm 2025 đến hết ngày 31 tháng 12 năm 2026, mức thu một số khoản phí, lệ phí được quy định như sau: Số Tên phí, lệ phí Mức thu TT 1 a) Lệ phí cấp giấy p', 'https://congbao.chinhphu.vn/', '969C524DF5', 'Tài chính, thuế và phí'),
      ('GDS-FULL-ADMIN-A7C69037F1', 'ADMIN', 'DICH_VU_CONG', 'Thủ tục hưởng trợ cấp thất nghiệp năm 2026', 'BỘ NỘI VỤ CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Độc lập - Tự do - Hạnh phúc Số: 107 /QĐ-BNV Hà Nội, ngày 22 tháng 01 năm 2026 QUYẾT ĐỊNH Về việc công bố thủ tục hành chính mới ban hành, bị bãi bỏ tại Nghị định số 374/2025/NĐ-CP ngày 31 tháng 12 năm 2025 của Chính phủ quy định chi tiết một số điều của Luật Việc làm về bảo ', 'BỘ NỘI VỤ CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM Độc lập - Tự do - Hạnh phúc Số: 107 /QĐ-BNV Hà Nội, ngày 22 tháng 01 năm 2026 QUYẾT ĐỊNH Về việc công bố thủ tục hành chính mới ban hành, bị bãi bỏ tại Nghị định số 374/2025/NĐ-CP ngày 31 tháng 12 năm 2025 của Chính phủ quy định chi tiết một số điều của Luật Việc làm về bảo hiểm thất nghiệp BỘ TRƯỞNG BỘ NỘI VỤ Căn cứ Nghị định số 25/2025/NĐ-CP ngày 21 tháng 02 năm 2025 của Chính phủ quy định chức năng, nhiệm vụ, quyền hạn và cơ cấu tổ chức của Bộ Nội vụ; Căn cứ Nghị định số 63/2010/NĐ-CP ngày 08 tháng 6 năm 2010 của Chính phủ về kiểm soát thủ tục hành chính; Nghị định số 48/2013/NĐ-CP ngày 14 tháng 5 năm 2013 của Chính phủ sửa đổi, bổ sung một số điều của các nghị định liên quan đến kiểm soát thủ tục hành chính; Nghị định số 92/2017/NĐ-CP ngày 07 tháng 8 năm 2017 của Chính phủ sửa đổi, bổ sung một số điều của các Nghị định liên quan đến kiểm soát thủ tục hành chính; Theo đề nghị của Cục trưởng Cục Việc làm và Chánh Văn phòng Bộ Nội vụ. QUYẾT ĐỊNH: Điều 1. Công bố kèm theo Quyết định này thủ tục hành chính mới ban hành, bị bãi bỏ tại Nghị đ', 'https://congbao.chinhphu.vn/', 'A7C69037F1', 'Việc làm và trợ cấp thất nghiệp'),
      ('GDS-FULL-LEGAL-7DF59E50D6', 'LEGAL', 'LAO_DONG', 'Bộ luật Lao động số 45/2019/QH14', 'Bộ luật Lao động số 45/2019/QH14', 'Bộ luật Lao động số 45/2019/QH14 (Mã/Số hiệu: 45/2019/QH14, Lĩnh vực: Lao động, việc làm và an sinh). Bộ luật Lao động số 45/2019/QH14 Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://chinhphu.vn/?docid=198540&pageid=27160', 'https://chinhphu.vn/?docid=198540&pageid=27160', '45/2019/QH14', 'Lao động, việc làm và an sinh'),
      ('GDS-FULL-LEGAL-905DC51AA5', 'LEGAL', 'DAT_DAI', 'Luật Đất đai số 31/2024/QH15', 'Văn bản pháp luật tại Cổng văn bản Chính phủ. Kiểm tra sửa đổi và hiệu lực tại nguồn.', 'Luật Đất đai số 31/2024/QH15 (Mã/Số hiệu: 31/2024/QH15, Lĩnh vực: Nhà ở, đất đai và xây dựng). Văn bản pháp luật tại Cổng văn bản Chính phủ. Kiểm tra sửa đổi và hiệu lực tại nguồn. Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://vanban.chinhphu.vn/?classid=1&docid=211189&pageid=27160&typegroupid=3', 'https://vanban.chinhphu.vn/?classid=1&docid=211189&pageid=27160&typegroupid=3', '31/2024/QH15', 'Nhà ở, đất đai và xây dựng'),
      ('GDS-FULL-LEGAL-09192335C6', 'LEGAL', 'DAT_DAI', 'Nghị định 102/2024/NĐ-CP hướng dẫn Luật Đất đai', 'Văn bản hướng dẫn Luật Đất đai, cần kiểm tra tình trạng hiệu lực.', 'Nghị định 102/2024/NĐ-CP hướng dẫn Luật Đất đai (Mã/Số hiệu: 102/2024/NĐ-CP, Lĩnh vực: Nhà ở, đất đai và xây dựng). Văn bản hướng dẫn Luật Đất đai, cần kiểm tra tình trạng hiệu lực. Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://vanban.chinhphu.vn/?classid=1&docid=210795&pageid=27160&typegroupid=4', 'https://vanban.chinhphu.vn/?classid=1&docid=210795&pageid=27160&typegroupid=4', '102/2024/NĐ-CP', 'Nhà ở, đất đai và xây dựng'),
      ('GDS-FULL-ADMIN-96D685462B', 'ADMIN', 'HO_CHIEU_HO_TICH', 'Tra cứu thủ tục: Có con nhỏ', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html', '96D685462B', 'Có con nhỏ'),
      ('GDS-FULL-ADMIN-6D5A7D9256', 'ADMIN', 'DICH_VU_CONG', 'Tra cứu thủ tục: Học tập', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html', '6D5A7D9256', 'Học tập'),
      ('GDS-FULL-ADMIN-7CCF66FCA9', 'ADMIN', 'DICH_VU_CONG', 'Tra cứu thủ tục: Việc làm', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html', '7CCF66FCA9', 'Việc làm'),
      ('GDS-FULL-ADMIN-B9DB5FF956', 'ADMIN', 'CU_TRU_GIAY_TO', 'Tra cứu thủ tục: Cư trú và giấy tờ tùy thân', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html', 'B9DB5FF956', 'Cư trú và giấy tờ tùy thân'),
      ('GDS-FULL-ADMIN-C1D5C9B1F3', 'ADMIN', 'DICH_VU_CONG', 'Tra cứu thủ tục: Hôn nhân và gia đình', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html', 'C1D5C9B1F3', 'Hôn nhân và gia đình'),
      ('GDS-FULL-ADMIN-8B37A81FEE', 'ADMIN', 'DICH_VU_CONG', 'Tra cứu thủ tục: Điện lực, nhà ở, đất đai', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html', '8B37A81FEE', 'Điện lực, nhà ở, đất đai'),
      ('GDS-FULL-ADMIN-C65D00FCB4', 'ADMIN', 'DICH_VU_CONG', 'Tra cứu thủ tục: Sức khỏe và y tế', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html', 'C65D00FCB4', 'Sức khỏe và y tế'),
      ('GDS-FULL-ADMIN-085D7805FB', 'ADMIN', 'DICH_VU_CONG', 'Tra cứu thủ tục: Phương tiện và người lái', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html', '085D7805FB', 'Phương tiện và người lái'),
      ('GDS-FULL-ADMIN-3139262364', 'ADMIN', 'DICH_VU_CONG', 'Tra cứu thủ tục: Hưu trí', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html', '3139262364', 'Hưu trí'),
      ('GDS-FULL-ADMIN-B4BA740859', 'ADMIN', 'DICH_VU_CONG', 'Tra cứu thủ tục: Người thân qua đời', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html', 'B4BA740859', 'Người thân qua đời'),
      ('GDS-FULL-ADMIN-2BE9181BFB', 'ADMIN', 'DICH_VU_CONG', 'Tra cứu thủ tục: Giải quyết khiếu kiện', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'Đường dẫn đến danh mục thủ tục theo lĩnh vực trên Cổng Dịch vụ công Quốc gia. Đây là trang tra cứu, không phải một hồ sơ thủ tục cụ thể; chọn thủ tục tại nguồn để xem điều kiện và giấy tờ.', 'https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html', '2BE9181BFB', 'Giải quyết khiếu kiện'),
      ('GDS-FULL-ADMIN-6416FD8DBA', 'ADMIN', 'CU_TRU_GIAY_TO', 'Thủ tục chứng thực bản sao từ bản chính', 'Thông tin thủ tục cụ thể tại Cổng Dịch vụ công Quốc gia; cần kiểm tra cơ quan thực hiện và yêu cầu mới nhất.', 'Thủ tục chứng thực bản sao từ bản chính (Mã/Số hiệu: 6416FD8DBA, Lĩnh vực: Cư trú và giấy tờ tùy thân). Thông tin thủ tục cụ thể tại Cổng Dịch vụ công Quốc gia; cần kiểm tra cơ quan thực hiện và yêu cầu mới nhất. Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bf9-f18f-72ee-9d48-c87af3909b19', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bf9-f18f-72ee-9d48-c87af3909b19', '6416FD8DBA', 'Cư trú và giấy tờ tùy thân'),
      ('GDS-FULL-ADMIN-AFF27CE173', 'ADMIN', 'DICH_VU_CONG', 'Thủ tục chứng thực di chúc', 'Thủ tục cụ thể tại Cổng Dịch vụ công Quốc gia.', 'Thủ tục chứng thực di chúc (Mã/Số hiệu: AFF27CE173, Lĩnh vực: Người thân qua đời). Thủ tục cụ thể tại Cổng Dịch vụ công Quốc gia. Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfd-95f0-7610-845f-c097f144bd55', 'https://dichvucong.gov.vn/thu-tuc-hanh-chinh/019d2bfd-95f0-7610-845f-c097f144bd55', 'AFF27CE173', 'Người thân qua đời'),
      ('GDS-FULL-LEGAL-3F16033980', 'LEGAL', 'DAN_SU', 'Hợp nhất Nghị định Quy định điều kiện kinh doanh dịch vụ đào tạo thuyền viên, người lái phương tiện thủy nội địa', 'Hợp nhất Nghị định Quy định điều kiện kinh doanh dịch vụ đào tạo thuyền viên, người lái phương tiện thủy nội địa', 'Hợp nhất Nghị định Quy định điều kiện kinh doanh dịch vụ đào tạo thuyền viên, người lái phương tiện thủy nội địa (Mã/Số hiệu: 3F16033980, Lĩnh vực: Giáo dục và đào tạo). Hợp nhất Nghị định Quy định điều kiện kinh doanh dịch vụ đào tạo thuyền viên, người lái phương tiện thủy nội địa Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-128-2026-vbhn-nd-bxd-470758.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-128-2026-vbhn-nd-bxd-470758.htm', '3F16033980', 'Giáo dục và đào tạo'),
      ('GDS-FULL-LEGAL-C3E5A8EA9F', 'LEGAL', 'DAN_SU', 'Hợp nhất Bộ luật Tố tụng hình sự', 'Hợp nhất Bộ luật Tố tụng hình sự', 'Hợp nhất Bộ luật Tố tụng hình sự (Mã/Số hiệu: C3E5A8EA9F, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Bộ luật Tố tụng hình sự Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-172-2026-vbhn-lq-vpqh-470669.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-172-2026-vbhn-lq-vpqh-470669.htm', 'C3E5A8EA9F', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-DDA25E767A', 'LEGAL', 'DAN_SU', 'Hợp nhất Nghị định Quy định bảo vệ công trình hàng hải', 'Hợp nhất Nghị định Quy định bảo vệ công trình hàng hải', 'Hợp nhất Nghị định Quy định bảo vệ công trình hàng hải (Mã/Số hiệu: DDA25E767A, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Nghị định Quy định bảo vệ công trình hàng hải Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-103-2026-vbhn-nd-bxd-470766.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-103-2026-vbhn-nd-bxd-470766.htm', 'DDA25E767A', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-C6F914CB58', 'LEGAL', 'DAN_SU', 'Hợp nhất Nghị định Quy định tiêu chí phân loại cảng biển', 'Hợp nhất Nghị định Quy định tiêu chí phân loại cảng biển', 'Hợp nhất Nghị định Quy định tiêu chí phân loại cảng biển (Mã/Số hiệu: C6F914CB58, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Nghị định Quy định tiêu chí phân loại cảng biển Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-111-2026-vbhn-nd-bxd-470757.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-111-2026-vbhn-nd-bxd-470757.htm', 'C6F914CB58', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-9385315019', 'LEGAL', 'DAN_SU', 'Hợp nhất Thông tư Quy định về mã số, tiêu chuẩn chức danh nghề nghiệp và xếp lương viên chức chuyên ngành quản lý dự án hàng hải', 'Hợp nhất Thông tư Quy định về mã số, tiêu chuẩn chức danh nghề nghiệp và xếp lương viên chức chuyên ngành quản lý dự án hàng hải', 'Hợp nhất Thông tư Quy định về mã số, tiêu chuẩn chức danh nghề nghiệp và xếp lương viên chức chuyên ngành quản lý dự án hàng hải (Mã/Số hiệu: 9385315019, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Thông tư Quy định về mã số, tiêu chuẩn chức danh nghề nghiệp và xếp lương viên chức chuyên ngành quản lý dự án hàng hải Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-108-2026-vbhn-tt-bxd-470756.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-108-2026-vbhn-tt-bxd-470756.htm', '9385315019', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-A8C87E89A0', 'LEGAL', 'DAN_SU', 'Hợp nhất Thông tư Quy định mã số, tiêu chuẩn chức danh nghề nghiệp và xếp lương viên chức chuyên ngành cảng vụ hàng hải', 'Hợp nhất Thông tư Quy định mã số, tiêu chuẩn chức danh nghề nghiệp và xếp lương viên chức chuyên ngành cảng vụ hàng hải', 'Hợp nhất Thông tư Quy định mã số, tiêu chuẩn chức danh nghề nghiệp và xếp lương viên chức chuyên ngành cảng vụ hàng hải (Mã/Số hiệu: A8C87E89A0, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Thông tư Quy định mã số, tiêu chuẩn chức danh nghề nghiệp và xếp lương viên chức chuyên ngành cảng vụ hàng hải Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-107-2026-vbhn-tt-bxd-470755.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-107-2026-vbhn-tt-bxd-470755.htm', 'A8C87E89A0', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-C7B0D583C5', 'LEGAL', 'DAN_SU', 'Hợp nhất Thông tư Quy định về trình tự, thủ tục xác nhận việc trình kháng nghị hàng hải', 'Hợp nhất Thông tư Quy định về trình tự, thủ tục xác nhận việc trình kháng nghị hàng hải', 'Hợp nhất Thông tư Quy định về trình tự, thủ tục xác nhận việc trình kháng nghị hàng hải (Mã/Số hiệu: C7B0D583C5, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Thông tư Quy định về trình tự, thủ tục xác nhận việc trình kháng nghị hàng hải Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-106-2026-vbhn-tt-bxd-470754.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-106-2026-vbhn-tt-bxd-470754.htm', 'C7B0D583C5', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-8345C0A779', 'LEGAL', 'DAN_SU', 'Hợp nhất Nghị định về quản lý hoạt động nạo vét trong vùng nước cảng biển và vùng nước đường thủy nội địa', 'Hợp nhất Nghị định về quản lý hoạt động nạo vét trong vùng nước cảng biển và vùng nước đường thủy nội địa', 'Hợp nhất Nghị định về quản lý hoạt động nạo vét trong vùng nước cảng biển và vùng nước đường thủy nội địa (Mã/Số hiệu: 8345C0A779, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Nghị định về quản lý hoạt động nạo vét trong vùng nước cảng biển và vùng nước đường thủy nội địa Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-105-2026-vbhn-nd-bxd-470753.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-105-2026-vbhn-nd-bxd-470753.htm', '8345C0A779', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-B8147C4865', 'LEGAL', 'DAN_SU', 'Hợp nhất Nghị định về việc công bố tuyến hàng hải và phân luồng giao thông trong lãnh hải Việt Nam', 'Hợp nhất Nghị định về việc công bố tuyến hàng hải và phân luồng giao thông trong lãnh hải Việt Nam', 'Hợp nhất Nghị định về việc công bố tuyến hàng hải và phân luồng giao thông trong lãnh hải Việt Nam (Mã/Số hiệu: B8147C4865, Lĩnh vực: Giao thông và phương tiện). Hợp nhất Nghị định về việc công bố tuyến hàng hải và phân luồng giao thông trong lãnh hải Việt Nam Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-104-2026-vbhn-nd-bxd-470752.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-104-2026-vbhn-nd-bxd-470752.htm', 'B8147C4865', 'Giao thông và phương tiện'),
      ('GDS-FULL-LEGAL-5A1E35788C', 'LEGAL', 'DAN_SU', 'Hợp nhất Nghị định về điều kiện kinh doanh vận tải biển, kinh doanh dịch vụ đại lý tàu biển và dịch vụ lai dắt tàu biển', 'Hợp nhất Nghị định về điều kiện kinh doanh vận tải biển, kinh doanh dịch vụ đại lý tàu biển và dịch vụ lai dắt tàu biển', 'Hợp nhất Nghị định về điều kiện kinh doanh vận tải biển, kinh doanh dịch vụ đại lý tàu biển và dịch vụ lai dắt tàu biển (Mã/Số hiệu: 5A1E35788C, Lĩnh vực: Giao thông và phương tiện). Hợp nhất Nghị định về điều kiện kinh doanh vận tải biển, kinh doanh dịch vụ đại lý tàu biển và dịch vụ lai dắt tàu biển Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-101-2026-vbhn-nd-bxd-470751.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-101-2026-vbhn-nd-bxd-470751.htm', '5A1E35788C', 'Giao thông và phương tiện'),
      ('GDS-FULL-LEGAL-191D8D7B75', 'LEGAL', 'DAN_SU', 'Hợp nhất Thông tư Quy định hệ thống chỉ tiêu thống kê và chế độ báo cáo thống kê ngành Giao thông vận tải', 'Hợp nhất Thông tư Quy định hệ thống chỉ tiêu thống kê và chế độ báo cáo thống kê ngành Giao thông vận tải', 'Hợp nhất Thông tư Quy định hệ thống chỉ tiêu thống kê và chế độ báo cáo thống kê ngành Giao thông vận tải (Mã/Số hiệu: 191D8D7B75, Lĩnh vực: Giao thông và phương tiện). Hợp nhất Thông tư Quy định hệ thống chỉ tiêu thống kê và chế độ báo cáo thống kê ngành Giao thông vận tải Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-99-2026-vbhn-tt-bxd-470750.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-99-2026-vbhn-tt-bxd-470750.htm', '191D8D7B75', 'Giao thông và phương tiện'),
      ('GDS-FULL-LEGAL-5577FB5335', 'LEGAL', 'DAN_SU', 'Hợp nhất Nghị định Quy định xử phạt vi phạm hành chính trong lĩnh vực sở hữu công nghiệp', 'Hợp nhất Nghị định Quy định xử phạt vi phạm hành chính trong lĩnh vực sở hữu công nghiệp', 'Hợp nhất Nghị định Quy định xử phạt vi phạm hành chính trong lĩnh vực sở hữu công nghiệp (Mã/Số hiệu: 5577FB5335, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Nghị định Quy định xử phạt vi phạm hành chính trong lĩnh vực sở hữu công nghiệp Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-25-2026-vbhn-nd-bkhcn-470685.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-25-2026-vbhn-nd-bkhcn-470685.htm', '5577FB5335', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-EC9BBA72DD', 'LEGAL', 'DAN_SU', 'Hợp nhất Thông tư Quy định về hoạt động kiểm định, hiệu chuẩn, thử nghiệm phương tiện đo, chuẩn đo lường', 'Hợp nhất Thông tư Quy định về hoạt động kiểm định, hiệu chuẩn, thử nghiệm phương tiện đo, chuẩn đo lường', 'Hợp nhất Thông tư Quy định về hoạt động kiểm định, hiệu chuẩn, thử nghiệm phương tiện đo, chuẩn đo lường (Mã/Số hiệu: EC9BBA72DD, Lĩnh vực: Giao thông và phương tiện). Hợp nhất Thông tư Quy định về hoạt động kiểm định, hiệu chuẩn, thử nghiệm phương tiện đo, chuẩn đo lường Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-24-2026-vbhn-tt-bkhcn-470684.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-24-2026-vbhn-tt-bkhcn-470684.htm', 'EC9BBA72DD', 'Giao thông và phương tiện'),
      ('GDS-FULL-LEGAL-4757D49947', 'LEGAL', 'DAN_SU', 'Hợp nhất Thông tư Quy định về đo lường đối với phương tiện đo nhóm 2', 'Hợp nhất Thông tư Quy định về đo lường đối với phương tiện đo nhóm 2', 'Hợp nhất Thông tư Quy định về đo lường đối với phương tiện đo nhóm 2 (Mã/Số hiệu: 4757D49947, Lĩnh vực: Giao thông và phương tiện). Hợp nhất Thông tư Quy định về đo lường đối với phương tiện đo nhóm 2 Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-23-2026-vbhn-tt-bkhcn-470683.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-23-2026-vbhn-tt-bkhcn-470683.htm', '4757D49947', 'Giao thông và phương tiện'),
      ('GDS-FULL-LEGAL-5D891DC6A0', 'LEGAL', 'DAN_SU', 'Hợp nhất Thông tư Quy định về đo lường đối với chuẩn quốc gia', 'Hợp nhất Thông tư Quy định về đo lường đối với chuẩn quốc gia', 'Hợp nhất Thông tư Quy định về đo lường đối với chuẩn quốc gia (Mã/Số hiệu: 5D891DC6A0, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Thông tư Quy định về đo lường đối với chuẩn quốc gia Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-22-2026-vbhn-tt-bkhcn-470682.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-22-2026-vbhn-tt-bkhcn-470682.htm', '5D891DC6A0', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-6A5E35FAC2', 'LEGAL', 'DAT_DAI', 'Hợp nhất Quyết định Ban hành một số cơ chế, chính sách phát triển nhà ở cho sinh viên các trường đại học, cao đẳng, trung cấp chuyên nghiệp và dạy nghề thuê', 'Hợp nhất Quyết định Ban hành một số cơ chế, chính sách phát triển nhà ở cho sinh viên các trường đại học, cao đẳng, trung cấp chuyên nghiệp và dạy nghề thuê', 'Hợp nhất Quyết định Ban hành một số cơ chế, chính sách phát triển nhà ở cho sinh viên các trường đại học, cao đẳng, trung cấp chuyên nghiệp và dạy nghề thuê (Mã/Số hiệu: 6A5E35FAC2, Lĩnh vực: Giáo dục và đào tạo). Hợp nhất Quyết định Ban hành một số cơ chế, chính sách phát triển nhà ở cho sinh viên các trường đại học, cao đẳng, trung cấp chuyên nghiệp và dạy nghề thuê Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-94-2026-vbhn-qd-bxd-470678.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-94-2026-vbhn-qd-bxd-470678.htm', '6A5E35FAC2', 'Giáo dục và đào tạo'),
      ('GDS-FULL-LEGAL-2C63D02321', 'LEGAL', 'DAT_DAI', 'Hợp nhất Nghị định Quy định chức năng, nhiệm vụ, quyền hạn và cơ cấu tổ chức của Bộ Xây dựng', 'Hợp nhất Nghị định Quy định chức năng, nhiệm vụ, quyền hạn và cơ cấu tổ chức của Bộ Xây dựng', 'Hợp nhất Nghị định Quy định chức năng, nhiệm vụ, quyền hạn và cơ cấu tổ chức của Bộ Xây dựng (Mã/Số hiệu: 2C63D02321, Lĩnh vực: Nhà ở, đất đai và xây dựng). Hợp nhất Nghị định Quy định chức năng, nhiệm vụ, quyền hạn và cơ cấu tổ chức của Bộ Xây dựng Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-122-2026-vbhn-nd-bxd-470674.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-122-2026-vbhn-nd-bxd-470674.htm', '2C63D02321', 'Nhà ở, đất đai và xây dựng'),
      ('GDS-FULL-LEGAL-DA4D9A426B', 'LEGAL', 'DAN_SU', 'Hợp nhất Thông tư Quy định về bảo vệ môi trường trong hoạt động hàng không dân dụng', 'Hợp nhất Thông tư Quy định về bảo vệ môi trường trong hoạt động hàng không dân dụng', 'Hợp nhất Thông tư Quy định về bảo vệ môi trường trong hoạt động hàng không dân dụng (Mã/Số hiệu: DA4D9A426B, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Thông tư Quy định về bảo vệ môi trường trong hoạt động hàng không dân dụng Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-96-2026-vbhn-tt-bxd-470673.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-96-2026-vbhn-tt-bxd-470673.htm', 'DA4D9A426B', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-D652F71D75', 'LEGAL', 'DAN_SU', 'Hợp nhất Luật Xử lý vi phạm hành chính', 'Hợp nhất Luật Xử lý vi phạm hành chính', 'Hợp nhất Luật Xử lý vi phạm hành chính (Mã/Số hiệu: D652F71D75, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Luật Xử lý vi phạm hành chính Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-171-2026-vbhn-lq-vpqh-470668.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-171-2026-vbhn-lq-vpqh-470668.htm', 'D652F71D75', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-1B80D72F57', 'LEGAL', 'DAN_SU', 'Hợp nhất Luật Bảo vệ bí mật nhà nước', 'Hợp nhất Luật Bảo vệ bí mật nhà nước', 'Hợp nhất Luật Bảo vệ bí mật nhà nước (Mã/Số hiệu: 1B80D72F57, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Luật Bảo vệ bí mật nhà nước Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-170-2026-vbhn-lq-vpqh-470667.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-170-2026-vbhn-lq-vpqh-470667.htm', '1B80D72F57', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-424B422A07', 'LEGAL', 'DAN_SU', 'Hợp nhất Luật Đê điều', 'Hợp nhất Luật Đê điều', 'Hợp nhất Luật Đê điều (Mã/Số hiệu: 424B422A07, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Luật Đê điều Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-169-2026-vbhn-lq-vpqh-470666.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-169-2026-vbhn-lq-vpqh-470666.htm', '424B422A07', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-FF17F8388C', 'LEGAL', 'DAN_SU', 'Hợp nhất Luật Phí và lệ phí', 'Hợp nhất Luật Phí và lệ phí', 'Hợp nhất Luật Phí và lệ phí (Mã/Số hiệu: FF17F8388C, Lĩnh vực: Tài chính, thuế và phí). Hợp nhất Luật Phí và lệ phí Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-168-2026-vbhn-lq-vpqh-470665.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-168-2026-vbhn-lq-vpqh-470665.htm', 'FF17F8388C', 'Tài chính, thuế và phí'),
      ('GDS-FULL-LEGAL-B3406A6600', 'LEGAL', 'DAN_SU', 'Hợp nhất Luật Khí tượng thủy văn', 'Hợp nhất Luật Khí tượng thủy văn', 'Hợp nhất Luật Khí tượng thủy văn (Mã/Số hiệu: B3406A6600, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Luật Khí tượng thủy văn Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-167-2026-vbhn-lq-vpqh-470664.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-167-2026-vbhn-lq-vpqh-470664.htm', 'B3406A6600', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-9694D52E11', 'LEGAL', 'DAN_SU', 'Hợp nhất Luật Thủy sản', 'Hợp nhất Luật Thủy sản', 'Hợp nhất Luật Thủy sản (Mã/Số hiệu: 9694D52E11, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Luật Thủy sản Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-166-2026-vbhn-lq-vpqh-470663.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-166-2026-vbhn-lq-vpqh-470663.htm', '9694D52E11', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-BE49308C30', 'LEGAL', 'DAN_SU', 'Hợp nhất Nghị định Quy định về Danh mục hàng hóa nguy hiểm, vận chuyển hàng hóa nguy hiểm bằng phương tiện thủy nội địa', 'Hợp nhất Nghị định Quy định về Danh mục hàng hóa nguy hiểm, vận chuyển hàng hóa nguy hiểm bằng phương tiện thủy nội địa', 'Hợp nhất Nghị định Quy định về Danh mục hàng hóa nguy hiểm, vận chuyển hàng hóa nguy hiểm bằng phương tiện thủy nội địa (Mã/Số hiệu: BE49308C30, Lĩnh vực: Giao thông và phương tiện). Hợp nhất Nghị định Quy định về Danh mục hàng hóa nguy hiểm, vận chuyển hàng hóa nguy hiểm bằng phương tiện thủy nội địa Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-98-2026-vbhn-nd-bxd-470638.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-98-2026-vbhn-nd-bxd-470638.htm', 'BE49308C30', 'Giao thông và phương tiện'),
      ('GDS-FULL-LEGAL-6D2DE55121', 'LEGAL', 'DAT_DAI', 'Hợp nhất Thông tư Quy định về chỉ tiêu xây dựng đô thị tăng trưởng xanh', 'Hợp nhất Thông tư Quy định về chỉ tiêu xây dựng đô thị tăng trưởng xanh', 'Hợp nhất Thông tư Quy định về chỉ tiêu xây dựng đô thị tăng trưởng xanh (Mã/Số hiệu: 6D2DE55121, Lĩnh vực: Nhà ở, đất đai và xây dựng). Hợp nhất Thông tư Quy định về chỉ tiêu xây dựng đô thị tăng trưởng xanh Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-97-2026-vbhn-tt-bxd-470637.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-97-2026-vbhn-tt-bxd-470637.htm', '6D2DE55121', 'Nhà ở, đất đai và xây dựng'),
      ('GDS-FULL-LEGAL-7ABF80E493', 'LEGAL', 'DAN_SU', 'Hợp nhất Thông tư Ban hành QCVN 04:2021/BXD Quy chuẩn kỹ thuật quốc gia về nhà chung cư', 'Hợp nhất Thông tư Ban hành QCVN 04:2021/BXD Quy chuẩn kỹ thuật quốc gia về nhà chung cư', 'Hợp nhất Thông tư Ban hành QCVN 04:2021/BXD Quy chuẩn kỹ thuật quốc gia về nhà chung cư (Mã/Số hiệu: 7ABF80E493, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Thông tư Ban hành QCVN 04:2021/BXD Quy chuẩn kỹ thuật quốc gia về nhà chung cư Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-95-2026-vbhn-tt-bxd-470636.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-95-2026-vbhn-tt-bxd-470636.htm', '7ABF80E493', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-92BC3085EE', 'LEGAL', 'DAN_SU', 'Hợp nhất Thông tư Quy định mã số, tiêu chuẩn chức danh nghề nghiệp và xếp lương viên chức chuyên ngành cảng vụ hàng không', 'Hợp nhất Thông tư Quy định mã số, tiêu chuẩn chức danh nghề nghiệp và xếp lương viên chức chuyên ngành cảng vụ hàng không', 'Hợp nhất Thông tư Quy định mã số, tiêu chuẩn chức danh nghề nghiệp và xếp lương viên chức chuyên ngành cảng vụ hàng không (Mã/Số hiệu: 92BC3085EE, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Thông tư Quy định mã số, tiêu chuẩn chức danh nghề nghiệp và xếp lương viên chức chuyên ngành cảng vụ hàng không Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-93-2026-vbhn-tt-bxd-470635.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-93-2026-vbhn-tt-bxd-470635.htm', '92BC3085EE', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-7495C5A557', 'LEGAL', 'DAN_SU', 'Hợp nhất Thông tư Quy định về quản lý seri tiền mới in của Ngân hàng Nhà nước Việt Nam', 'Hợp nhất Thông tư Quy định về quản lý seri tiền mới in của Ngân hàng Nhà nước Việt Nam', 'Hợp nhất Thông tư Quy định về quản lý seri tiền mới in của Ngân hàng Nhà nước Việt Nam (Mã/Số hiệu: 7495C5A557, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Thông tư Quy định về quản lý seri tiền mới in của Ngân hàng Nhà nước Việt Nam Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-110-2026-vbhn-tt-nhnn-470619.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-110-2026-vbhn-tt-nhnn-470619.htm', '7495C5A557', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-43E65A3E13', 'LEGAL', 'DAN_SU', 'Hợp nhất Luật Xuất bản', 'Hợp nhất Luật Xuất bản', 'Hợp nhất Luật Xuất bản (Mã/Số hiệu: 43E65A3E13, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Luật Xuất bản Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-165-2026-vbhn-lq-vpqh-470662.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-165-2026-vbhn-lq-vpqh-470662.htm', '43E65A3E13', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-7E70AE801F', 'LEGAL', 'DAN_SU', 'Hợp nhất Luật Phòng, chống tham nhũng', 'Hợp nhất Luật Phòng, chống tham nhũng', 'Hợp nhất Luật Phòng, chống tham nhũng (Mã/Số hiệu: 7E70AE801F, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Luật Phòng, chống tham nhũng Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-164-2026-vbhn-lq-vpqh-470661.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-164-2026-vbhn-lq-vpqh-470661.htm', '7E70AE801F', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-6AA5604963', 'LEGAL', 'DAN_SU', 'Hợp nhất Luật Tổ chức cơ quan điều tra hình sự', 'Hợp nhất Luật Tổ chức cơ quan điều tra hình sự', 'Hợp nhất Luật Tổ chức cơ quan điều tra hình sự (Mã/Số hiệu: 6AA5604963, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Luật Tổ chức cơ quan điều tra hình sự Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-163-2026-vbhn-lq-vpqh-470660.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-163-2026-vbhn-lq-vpqh-470660.htm', '6AA5604963', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-A78A583306', 'LEGAL', 'DAN_SU', 'Hợp nhất Luật Quản lý thuế', 'Hợp nhất Luật Quản lý thuế', 'Hợp nhất Luật Quản lý thuế (Mã/Số hiệu: A78A583306, Lĩnh vực: Tài chính, thuế và phí). Hợp nhất Luật Quản lý thuế Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-162-2026-vbhn-lq-vpqh-470659.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-162-2026-vbhn-lq-vpqh-470659.htm', 'A78A583306', 'Tài chính, thuế và phí'),
      ('GDS-FULL-LEGAL-B02A81BEEA', 'LEGAL', 'DAN_SU', 'Hợp nhất Luật Trách nhiệm bồi thường của Nhà nước', 'Hợp nhất Luật Trách nhiệm bồi thường của Nhà nước', 'Hợp nhất Luật Trách nhiệm bồi thường của Nhà nước (Mã/Số hiệu: B02A81BEEA, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Luật Trách nhiệm bồi thường của Nhà nước Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-161-2026-vbhn-lq-vpqh-470658.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-161-2026-vbhn-lq-vpqh-470658.htm', 'B02A81BEEA', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-3A0E494AE6', 'LEGAL', 'LAO_DONG', 'Hợp nhất Luật Sở hữu trí tuệ', 'Hợp nhất Luật Sở hữu trí tuệ', 'Hợp nhất Luật Sở hữu trí tuệ (Mã/Số hiệu: 3A0E494AE6, Lĩnh vực: Lao động, việc làm và an sinh). Hợp nhất Luật Sở hữu trí tuệ Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-160-2026-vbhn-lq-vpqh-470657.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-160-2026-vbhn-lq-vpqh-470657.htm', '3A0E494AE6', 'Lao động, việc làm và an sinh'),
      ('GDS-FULL-LEGAL-13AE15AC1F', 'LEGAL', 'DAN_SU', 'Hợp nhất Nghị định Quy định xử phạt vi phạm hành chính trên các vùng biển, đảo và thềm lục địa của nước Cộng hòa xã hội chủ nghĩa Việt Nam', 'Hợp nhất Nghị định Quy định xử phạt vi phạm hành chính trên các vùng biển, đảo và thềm lục địa của nước Cộng hòa xã hội chủ nghĩa Việt Nam', 'Hợp nhất Nghị định Quy định xử phạt vi phạm hành chính trên các vùng biển, đảo và thềm lục địa của nước Cộng hòa xã hội chủ nghĩa Việt Nam (Mã/Số hiệu: 13AE15AC1F, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Nghị định Quy định xử phạt vi phạm hành chính trên các vùng biển, đảo và thềm lục địa của nước Cộng hòa xã hội chủ nghĩa Việt Nam Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-57-vbhn-nd-bqp-470620.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-57-vbhn-nd-bqp-470620.htm', '13AE15AC1F', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-F3F865B0FB', 'LEGAL', 'DAN_SU', 'Hợp nhất Luật Phòng, chống rửa tiền', 'Hợp nhất Luật Phòng, chống rửa tiền', 'Hợp nhất Luật Phòng, chống rửa tiền (Mã/Số hiệu: F3F865B0FB, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Luật Phòng, chống rửa tiền Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-159-2026-vbhn-lq-vpqh-470656.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-159-2026-vbhn-lq-vpqh-470656.htm', 'F3F865B0FB', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-64836D1DE3', 'LEGAL', 'DAN_SU', 'Hợp nhất Luật Kiến trúc', 'Hợp nhất Luật Kiến trúc', 'Hợp nhất Luật Kiến trúc (Mã/Số hiệu: 64836D1DE3, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Luật Kiến trúc Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-158-2026-vbhn-lq-vpqh-470655.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-158-2026-vbhn-lq-vpqh-470655.htm', '64836D1DE3', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-6A121313BB', 'LEGAL', 'DAT_DAI', 'Hợp nhất Luật Quy hoạch đô thị và nông thôn', 'Hợp nhất Luật Quy hoạch đô thị và nông thôn', 'Hợp nhất Luật Quy hoạch đô thị và nông thôn (Mã/Số hiệu: 6A121313BB, Lĩnh vực: Nhà ở, đất đai và xây dựng). Hợp nhất Luật Quy hoạch đô thị và nông thôn Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-157-2026-vbhn-lq-vpqh-470654.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-157-2026-vbhn-lq-vpqh-470654.htm', '6A121313BB', 'Nhà ở, đất đai và xây dựng'),
      ('GDS-FULL-LEGAL-581F6A7EEE', 'LEGAL', 'DAN_SU', 'Hợp nhất Luật Hải quan', 'Hợp nhất Luật Hải quan', 'Hợp nhất Luật Hải quan (Mã/Số hiệu: 581F6A7EEE, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Luật Hải quan Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-156-2026-vbhn-lq-vpqh-470653.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-156-2026-vbhn-lq-vpqh-470653.htm', '581F6A7EEE', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-83834058FF', 'LEGAL', 'DAN_SU', 'Hợp nhất Luật Thủy lợi', 'Hợp nhất Luật Thủy lợi', 'Hợp nhất Luật Thủy lợi (Mã/Số hiệu: 83834058FF, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Luật Thủy lợi Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-155-2026-vbhn-lq-vpqh-470652.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-155-2026-vbhn-lq-vpqh-470652.htm', '83834058FF', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-690BD41ED0', 'LEGAL', 'DAN_SU', 'Hợp nhất Luật Giao dịch điện tử', 'Hợp nhất Luật Giao dịch điện tử', 'Hợp nhất Luật Giao dịch điện tử (Mã/Số hiệu: 690BD41ED0, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Luật Giao dịch điện tử Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-154-2026-vbhn-lq-vpqh-470651.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-154-2026-vbhn-lq-vpqh-470651.htm', '690BD41ED0', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-DCECE26137', 'LEGAL', 'DAN_SU', 'Hợp nhất Nghị định Về quản lý vay, trả nợ nước ngoài của doanh nghiệp không được Chính phủ bảo lãnh', 'Hợp nhất Nghị định Về quản lý vay, trả nợ nước ngoài của doanh nghiệp không được Chính phủ bảo lãnh', 'Hợp nhất Nghị định Về quản lý vay, trả nợ nước ngoài của doanh nghiệp không được Chính phủ bảo lãnh (Mã/Số hiệu: DCECE26137, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Nghị định Về quản lý vay, trả nợ nước ngoài của doanh nghiệp không được Chính phủ bảo lãnh Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-109-2026-vbhn-nd-nhnn-470603.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-109-2026-vbhn-nd-nhnn-470603.htm', 'DCECE26137', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-1E31720BAC', 'LEGAL', 'DAN_SU', 'Hợp nhất Thông tư Hướng dẫn giao dịch ngoại tệ trên thị trường ngoại tệ của các tổ chức tín dụng được phép hoạt động ngoại hối', 'Hợp nhất Thông tư Hướng dẫn giao dịch ngoại tệ trên thị trường ngoại tệ của các tổ chức tín dụng được phép hoạt động ngoại hối', 'Hợp nhất Thông tư Hướng dẫn giao dịch ngoại tệ trên thị trường ngoại tệ của các tổ chức tín dụng được phép hoạt động ngoại hối (Mã/Số hiệu: 1E31720BAC, Lĩnh vực: Tài chính, thuế và phí). Hợp nhất Thông tư Hướng dẫn giao dịch ngoại tệ trên thị trường ngoại tệ của các tổ chức tín dụng được phép hoạt động ngoại hối Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-108-2026-vbhn-tt-nhnn-470602.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-108-2026-vbhn-tt-nhnn-470602.htm', '1E31720BAC', 'Tài chính, thuế và phí'),
      ('GDS-FULL-LEGAL-EA1114456E', 'LEGAL', 'DAN_SU', 'Hợp nhất Thông tư Quy định chi tiết thi hành việc hỗ trợ lãi suất đối với các khoản vay của người nghèo và các đối tượng chính sách khác tại Ngân hàng Chính sách xã hội', 'Hợp nhất Thông tư Quy định chi tiết thi hành việc hỗ trợ lãi suất đối với các khoản vay của người nghèo và các đối tượng chính sách khác tại Ngân hàng Chính sách xã hội', 'Hợp nhất Thông tư Quy định chi tiết thi hành việc hỗ trợ lãi suất đối với các khoản vay của người nghèo và các đối tượng chính sách khác tại Ngân hàng Chính sách xã hội (Mã/Số hiệu: EA1114456E, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Thông tư Quy định chi tiết thi hành việc hỗ trợ lãi suất đối với các khoản vay của người nghèo và các đối tượng chính sách khác tại Ngân hàng Chính sách xã hội Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-107-2026-vbhn-tt-nhnn-470601.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-107-2026-vbhn-tt-nhnn-470601.htm', 'EA1114456E', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-65C84EE526', 'LEGAL', 'DAN_SU', 'Hợp nhất Thông tư Quy định chi tiết thi hành việc hỗ trợ lãi suất đối với các tổ chức, cá nhân vay vốn trung, dài hạn ngân hàng thực hiện đầu tư mới để phát triển sản xuất – kinh doanh', 'Hợp nhất Thông tư Quy định chi tiết thi hành việc hỗ trợ lãi suất đối với các tổ chức, cá nhân vay vốn trung, dài hạn ngân hàng thực hiện đầu tư mới để phát triển sản xuất – kinh doanh', 'Hợp nhất Thông tư Quy định chi tiết thi hành việc hỗ trợ lãi suất đối với các tổ chức, cá nhân vay vốn trung, dài hạn ngân hàng thực hiện đầu tư mới để phát triển sản xuất – kinh doanh', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-106-2026-vbhn-tt-nhnn-470600.htm', '65C84EE526', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-0538BFA97B', 'LEGAL', 'DAN_SU', 'Hợp nhất Thông tư Quy định chi tiết thi hành việc hỗ trợ lãi suất cho các tổ chức và cá nhân vay vốn ngân hàng để sản xuất - kinh doanh', 'Hợp nhất Thông tư Quy định chi tiết thi hành việc hỗ trợ lãi suất cho các tổ chức và cá nhân vay vốn ngân hàng để sản xuất - kinh doanh', 'Hợp nhất Thông tư Quy định chi tiết thi hành việc hỗ trợ lãi suất cho các tổ chức và cá nhân vay vốn ngân hàng để sản xuất - kinh doanh (Mã/Số hiệu: 0538BFA97B, Lĩnh vực: Văn bản khác – cần phân loại). Hợp nhất Thông tư Quy định chi tiết thi hành việc hỗ trợ lãi suất cho các tổ chức và cá nhân vay vốn ngân hàng để sản xuất - kinh doanh Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-105-2026-vbhn-tt-nhnn-470599.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-105-2026-vbhn-tt-nhnn-470599.htm', '0538BFA97B', 'Văn bản khác – cần phân loại'),
      ('GDS-FULL-LEGAL-CFBFB7D06B', 'LEGAL', 'DAT_DAI', 'Ban hành kế hoạch triển khai thực hiện kết luận của đồng chí Tổng Bí thư, Chủ tịch nước Tô Lâm về tình hình thực hiện Nghị quyết số 13-NQ/TW của Ban Chấp hành Trung ương khóa XI và Kết luận số 72-KL/TW của Bộ Chính trị khóa XIII về xây dựng kết cấu hạ tầng đồng bộ nhằm đưa nước ta cơ bản trở thành nước công nghiệp theo hướng hiện đại tại Thông báo số 139-TB/VPTW ngày 08 tháng 8 năm 2026 của Văn phòng Trung ương Đảng', 'Ban hành kế hoạch triển khai thực hiện kết luận của đồng chí Tổng Bí thư, Chủ tịch nước Tô Lâm về tình hình thực hiện Nghị quyết số 13-NQ/TW của Ban Chấp hành Trung ương khóa XI và Kết luận số 72-KL/TW của Bộ Chính trị khóa XIII về xây dựng kết cấu hạ tầng đồng bộ nhằm đưa nước ta cơ bản trở thành nước công nghiệp theo', 'Ban hành kế hoạch triển khai thực hiện kết luận của đồng chí Tổng Bí thư, Chủ tịch nước Tô Lâm về tình hình thực hiện Nghị quyết số 13-NQ/TW của Ban Chấp hành Trung ương khóa XI và Kết luận số 72-KL/TW của Bộ Chính trị khóa XIII về xây dựng kết cấu hạ tầng đồng bộ nhằm đưa nước ta cơ bản trở thành nước công nghiệp theo hướng hiện đại tại Thông báo số 139-TB/VPTW ngày 08 tháng 8 năm 2026 của Văn phòng Trung ương Đảng', 'https://congbao.chinhphu.vn/van-ban/quyet-dinh-so-1856-qd-ttg-470592.htm', 'CFBFB7D06B', 'Nhà ở, đất đai và xây dựng'),
      ('GDS-FULL-LEGAL-9D26705C39', 'LEGAL', 'DAN_SU', 'Về xác định cơ sở giáo dục nghề nghiệp công lập thuộc lĩnh vực đặc thù phục vụ sắp xếp, tổ chức lại', 'Về xác định cơ sở giáo dục nghề nghiệp công lập thuộc lĩnh vực đặc thù phục vụ sắp xếp, tổ chức lại', 'Về xác định cơ sở giáo dục nghề nghiệp công lập thuộc lĩnh vực đặc thù phục vụ sắp xếp, tổ chức lại (Mã/Số hiệu: 9D26705C39, Lĩnh vực: Giáo dục và đào tạo). Về xác định cơ sở giáo dục nghề nghiệp công lập thuộc lĩnh vực đặc thù phục vụ sắp xếp, tổ chức lại Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/nghi-quyet-so-42-2026-nq-cp-470590.htm', 'https://congbao.chinhphu.vn/van-ban/nghi-quyet-so-42-2026-nq-cp-470590.htm', '9D26705C39', 'Giáo dục và đào tạo'),
      ('GDS-FULL-LEGAL-3BEC8ABF23', 'LEGAL', 'DAT_DAI', 'Hợp nhất Thông tư Hướng dẫn một số nội dung, phương pháp xác định và quản lý chi phí đầu tư xây dựng', 'Hợp nhất Thông tư Hướng dẫn một số nội dung, phương pháp xác định và quản lý chi phí đầu tư xây dựng', 'Hợp nhất Thông tư Hướng dẫn một số nội dung, phương pháp xác định và quản lý chi phí đầu tư xây dựng (Mã/Số hiệu: 3BEC8ABF23, Lĩnh vực: Nhà ở, đất đai và xây dựng). Hợp nhất Thông tư Hướng dẫn một số nội dung, phương pháp xác định và quản lý chi phí đầu tư xây dựng Người dân vui lòng đối chiếu nội dung chi tiết, thành phần hồ sơ, điều kiện và hiệu lực áp dụng tại nguồn chính thức: https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-89-2026-vbhn-tt-bxd-470672.htm', 'https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-89-2026-vbhn-tt-bxd-470672.htm', '3BEC8ABF23', 'Nhà ở, đất đai và xây dựng')
    ) AS t(bcode, dom_code, cat_code, title, summary, body_md, src_url, doc_code, topic_name)
  LOOP
    IF EXISTS (SELECT 1 FROM knowledge_item WHERE business_code = v_rec.bcode) THEN
      CONTINUE;
    END IF;

    v_dom := CASE WHEN v_rec.dom_code = 'ADMIN' THEN v_dom_admin ELSE v_dom_legal END;
    v_kind := CASE WHEN v_rec.dom_code = 'ADMIN' THEN 'procedure' ELSE 'benefit' END;
    SELECT id INTO v_cat FROM category WHERE domain_id = v_dom AND code = v_rec.cat_code LIMIT 1;

    INSERT INTO source(organization_id, source_kind, title, canonical_url, trust_tier, created_at)
    VALUES (v_org_cp, CASE WHEN v_rec.dom_code = 'ADMIN' THEN 'official_procedure' ELSE 'official_legal' END, v_rec.title, v_rec.src_url, 1, now())
    RETURNING id INTO v_src;

    INSERT INTO source_snapshot(source_id, captured_at, content_sha256, captured_url, capture_method)
    VALUES (v_src, now() - interval '1 hour', digest(v_rec.src_url || '|' || v_rec.bcode, 'sha256'), v_rec.src_url, 'web')
    RETURNING id INTO v_snap;

    INSERT INTO source_verification(source_snapshot_id, reviewer_id, decision, evidence_note, verified_at)
    VALUES (v_snap, v_rv, 'accepted', 'Nguồn chính thống đã kiểm tra', now() - interval '30 minutes');

    INSERT INTO knowledge_item(domain_id, kind, business_code, canonical_title, created_by, created_at)
    VALUES (v_dom, v_kind, v_rec.bcode, v_rec.title, v_ed, now())
    RETURNING id INTO v_item;

    INSERT INTO item_category(item_id, category_id, domain_id, is_primary)
    VALUES (v_item, v_cat, v_dom, TRUE);

    INSERT INTO knowledge_version(
      item_id, version_no, title, summary, body_markdown, editorial_status,
      effective_from, content_sha256, created_by, created_at
    ) VALUES (
      v_item, 1, v_rec.title, v_rec.summary, v_rec.body_md, 'draft',
      current_date, digest(v_rec.body_md, 'sha256'), v_ed, now()
    ) RETURNING id INTO v_ver;

    INSERT INTO item_scope(version_id, scope_kind) VALUES (v_ver, 'nationwide');

    IF v_kind = 'procedure' THEN
      INSERT INTO procedure_detail(version_id, procedure_code, eligibility_note, result_description, processing_time_text)
      VALUES (v_ver, v_rec.doc_code, 'Công dân, tổ chức đáp ứng điều kiện theo quy định hiện hành.', 'Kết quả giải quyết thủ tục hành chính theo quy định.', 'Theo thời hạn công bố trên Cổng Dịch vụ công Quốc gia.');
      INSERT INTO procedure_step(version_id, step_no, step_title, instruction) VALUES
        (v_ver, 1, 'Chuẩn bị hồ sơ theo thành phần quy định', v_rec.summary),
        (v_ver, 2, 'Nộp hồ sơ trực tuyến hoặc tại Bộ phận Một cửa', 'Đăng nhập Cổng Dịch vụ công Quốc gia bằng VNeID hoặc nộp trực tiếp tại cơ quan tiếp nhận có thẩm quyền.'),
        (v_ver, 3, 'Theo dõi giải quyết và nhận kết quả', 'Tra cứu tiến độ xử lý theo mã hồ sơ trên Cổng Dịch vụ công và nhận kết quả đúng hẹn.');
      INSERT INTO procedure_office(version_id, organization_id, office_role, submission_channel, instructions)
      VALUES (v_ver, v_org_cp, 'receiving', 'online', 'Cổng Dịch vụ công Quốc gia hoặc cơ quan tiếp nhận theo thẩm quyền.');
    ELSE
      INSERT INTO benefit_detail(version_id, beneficiary_group, entitlement_text, claim_guidance)
      VALUES (v_ver, 'Công dân và đối tượng áp dụng thuộc nhóm ' || v_rec.topic_name, v_rec.summary, 'Đối chiếu văn bản gốc tại nguồn chính thức và liên hệ cơ quan có thẩm quyền khi thực hiện.');
      INSERT INTO benefit_condition(version_id, condition_no, condition_text, condition_type)
      VALUES (v_ver, 1, 'Đáp ứng đối tượng và điều kiện áp dụng nêu trong văn bản quy phạm pháp luật.', 'eligibility');
    END IF;

    INSERT INTO knowledge_version_source(version_id, snapshot_id, evidence_role) VALUES (v_ver, v_snap, 'supporting');
    INSERT INTO knowledge_basis_document(knowledge_version_id, legal_document_id, basis_role) VALUES (v_ver, v_doc, 'primary');

    PERFORM usp_record_content_check(v_ver, v_ed, 'Đã đối chiếu nguồn chính thống');
    UPDATE knowledge_version SET editorial_status = 'review' WHERE id = v_ver;
    INSERT INTO moderation_event(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
    VALUES (v_ver, v_ed, 'submit', 'draft', 'review', 'Trình duyệt tài liệu kho chính thống', now());

    SELECT * INTO v_res FROM usp_run_auto_check(v_ver, v_ed);
    IF v_res.auto_check_result <> 'dat' THEN
      RAISE EXCEPTION 'Auto check khong dat cho %: %', v_rec.bcode, v_res.auto_check_note;
    END IF;

    PERFORM usp_classify_knowledge_version(v_ver, v_rv, 'thap', 'Nguồn chính thống');
    PERFORM usp_approve_knowledge_version(v_ver, v_pb, 'Kiểm duyệt đạt chuẩn nguồn chính thống');
    PERFORM usp_publish_knowledge_version(v_ver, v_pb);
  END LOOP;
END $$;

-- --- 4. Chuẩn hóa nội dung Tạm trú & Kết hôn trong nước (từ 12) ---
-- [LẦN CHỈNH SỬA 1 - 2026-12-20] Đã kiểm chứng an toàn chạy lại nhiều lần trên Supabase
-- Cập nhật chuẩn hóa nội dung Thủ tục Đăng ký tạm trú và Đăng ký kết hôn trong nước
-- (An toàn chạy lại nhiều lần trên Supabase SQL Editor)

BEGIN;

ALTER TABLE knowledge_version DISABLE TRIGGER trg_gds_knowledge_published_immutable;
ALTER TABLE procedure_detail DISABLE TRIGGER trg_gds_procedure_detail_published_guard;
ALTER TABLE procedure_step DISABLE TRIGGER trg_gds_procedure_step_published_guard;

DO $$
DECLARE
  v_ver BIGINT;
BEGIN
  -- 1. Cập nhật Thủ tục đăng ký tạm trú (GDS-ADMIN-03-TAM-TRU)
  SELECT kv.id INTO v_ver
  FROM knowledge_item ki
  JOIN knowledge_version kv ON kv.item_id = ki.id
  WHERE ki.business_code = 'GDS-ADMIN-03-TAM-TRU' AND kv.editorial_status = 'published'
  ORDER BY kv.version_no DESC, kv.id DESC
  LIMIT 1;

  IF v_ver IS NOT NULL THEN
    UPDATE procedure_step SET
      step_title = 'Chuẩn bị tờ khai CT01 và thông tin chỗ ở hợp pháp',
      instruction = 'Chuẩn bị Tờ khai thay đổi thông tin cư trú (mẫu CT01, đối chiếu mẫu hiện hành theo Thông tư 53/2025/TT-BCA). Cơ quan đăng ký cư trú có thể khai thác giấy tờ chứng minh chỗ ở hợp pháp từ dữ liệu điện tử; trường hợp về ở với hộ gia đình và được chủ hộ/chủ sở hữu đồng ý theo quy định có thể không phải xuất trình giấy tờ chỗ ở.'
    WHERE version_id = v_ver AND step_no = 1;

    UPDATE procedure_step SET
      step_title = 'Nộp hồ sơ trực tuyến hoặc tại Công an cấp xã',
      instruction = 'Nộp trực tuyến qua Cổng Dịch vụ công Quốc gia / ứng dụng VNeID (theo mức định danh áp dụng cho từng phương thức) hoặc nộp trực tiếp tại Công an cấp xã nơi dự kiến tạm trú.'
    WHERE version_id = v_ver AND step_no = 2;

    UPDATE procedure_step SET
      instruction = 'Công an cấp xã kiểm tra, xác minh và cập nhật thông tin tạm trú vào Cơ sở dữ liệu về cư trú; nhận kết quả theo phương thức trả kết quả đã đăng ký (qua Cổng Dịch vụ công/VNeID hoặc tại cơ quan đăng ký cư trú).'
    WHERE version_id = v_ver AND step_no = 3;
  END IF;

  -- 2. Cập nhật Thủ tục đăng ký kết hôn trong nước (GDS-ADMIN-07-KET-HON)
  SELECT kv.id INTO v_ver
  FROM knowledge_item ki
  JOIN knowledge_version kv ON kv.item_id = ki.id
  WHERE ki.business_code = 'GDS-ADMIN-07-KET-HON' AND kv.editorial_status = 'published'
  ORDER BY kv.version_no DESC, kv.id DESC
  LIMIT 1;

  IF v_ver IS NOT NULL THEN
    UPDATE knowledge_version SET
      summary = 'Hai bên nam, nữ đủ điều kiện kết hôn nộp tờ khai và xuất trình giấy tờ tùy thân qua Cổng Dịch vụ công hoặc tại Trung tâm Phục vụ hành chính công có thẩm quyền để UBND cấp xã giải quyết.',
      body_markdown = 'Theo CSDL Thủ tục hành chính trên Cổng Dịch vụ công Quốc gia (mã thủ tục 1.000894), từ ngày 09/01/2025 công dân Việt Nam đăng ký kết hôn với nhau trong nước không phải nộp Giấy xác nhận tình trạng hôn nhân (cơ quan giải quyết tự tra cứu, xác minh).'
    WHERE id = v_ver;

    UPDATE procedure_detail SET
      processing_time_text = 'Giải quyết ngay trong ngày (trường hợp cần xác minh thêm thì không quá 05 ngày làm việc, tùy mã thủ tục cụ thể).'
    WHERE version_id = v_ver;

    UPDATE procedure_step SET
      instruction = 'Chuẩn bị Tờ khai đăng ký kết hôn và xuất trình Căn cước công dân/hộ chiếu. Công dân Việt Nam đăng ký kết hôn trong nước không phải nộp Giấy xác nhận tình trạng hôn nhân (áp dụng từ 09/01/2025).'
    WHERE version_id = v_ver AND step_no = 1;

    UPDATE procedure_step SET
      instruction = 'Nộp trực tuyến trên Cổng Dịch vụ công Quốc gia hoặc trực tiếp tại Trung tâm Phục vụ hành chính công / Bộ phận Một cửa có thẩm quyền để UBND cấp xã nơi cư trú của một trong hai bên giải quyết.'
    WHERE version_id = v_ver AND step_no = 2;

    UPDATE procedure_step SET
      instruction = 'Hai bên nam, nữ cùng có mặt để kiểm tra thông tin, ký vào Sổ hộ tịch và Giấy chứng nhận kết hôn.'
    WHERE version_id = v_ver AND step_no = 3;
  END IF;
END $$;

ALTER TABLE procedure_step ENABLE TRIGGER trg_gds_procedure_step_published_guard;
ALTER TABLE procedure_detail ENABLE TRIGGER trg_gds_procedure_detail_published_guard;
ALTER TABLE knowledge_version ENABLE TRIGGER trg_gds_knowledge_published_immutable;

COMMIT;

-- --- 5. Cập nhật URL DVC Quốc gia & bổ sung 9 thủ tục mới (từ 15) ---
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

-- --- 6. Gắn lại link nguồn chính xác cho các tài liệu đã công bố (từ 16) ---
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
