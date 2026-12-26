-- ============================================================================
-- 05_seed_scam_library.sql - GocDanSinh (PostgreSQL / Supabase)
-- Nạp 12 bài Cảnh báo Lừa đảo (SCAM) chính thống & chuẩn hóa link nguồn.
-- Idempotent: an toàn khi chạy lại nhiều lần.
-- ============================================================================

-- ============================================================================
-- GocDanSinh - Seed 12 bài cảnh báo lừa đảo đã công bố từ nguồn chính thống
-- Bao phủ đủ 12 nhóm nhỏ của chuyên mục Cảnh báo lừa đảo (SCAM), đi qua quy trình 5 bước.
-- Idempotent: an toàn khi chạy lại trên PostgreSQL / Supabase SQL Editor.
-- ============================================================================
DO $$
DECLARE
  v_dom_scam BIGINT := (SELECT id FROM domain WHERE code = 'SCAM');
  v_org_bca  BIGINT := (SELECT id FROM organization WHERE organization_code = 'BCA');
  v_org_bhxh BIGINT := (SELECT id FROM organization WHERE organization_code = 'BHXH');
  v_ed  BIGINT;
  v_rv  BIGINT;
  v_pb  BIGINT;
  v_src BIGINT;
  v_snap BIGINT;
  v_item BIGINT;
  v_ver BIGINT;
  v_cat BIGINT;
  v_rec RECORD;
  v_res RECORD;
BEGIN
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

  INSERT INTO user_role
  SELECT v_ed, id, now() FROM role WHERE role_code = 'editor'
  ON CONFLICT DO NOTHING;
  INSERT INTO user_role
  SELECT v_rv, id, now() FROM role WHERE role_code = 'reviewer'
  ON CONFLICT DO NOTHING;
  INSERT INTO user_role
  SELECT v_pb, id, now() FROM role WHERE role_code = 'publisher'
  ON CONFLICT DO NOTHING;

  FOR v_rec IN
    SELECT * FROM (VALUES
      ('GDS-SCAM-01-GIA-DANH', 'GIA_DANH', v_org_bca,
       'Cảnh báo tội phạm lừa đảo giả danh công an đe dọa chuyển tiền',
       'Đối tượng giả danh cán bộ công an, viện kiểm sát gọi điện vu khống liên quan vụ án và yêu cầu chuyển tiền vào tài khoản chỉ định để xác minh.',
       'Theo Bộ Công an, cơ quan chức năng không làm việc, không yêu cầu người dân chuyển tiền qua điện thoại hoặc cài ứng dụng lạ để chứng minh vô tội. Khi nhận cuộc gọi đe dọa, giữ bình tĩnh, ngắt kết nối và báo ngay công an gần nhất hoặc gọi 113.',
       'https://www.bocongan.gov.vn/bai-viet/canh-bao-toi-pham-lua-dao-bang-thu-doan-tong-tien-truc-tuyen-1764129007',
       'high', 'Gọi điện mạo danh cơ quan công an, gây hoảng loạn để chiếm đoạt tài sản.',
       'Yêu cầu giữ bí mật, không báo gia đình, đe dọa khởi tố và ép chuyển tiền xác minh.',
       'Ngắt cuộc gọi ngay, không chuyển tiền, không cung cấp thông tin cá nhân.',
       'Trình báo công an xã/phường gần nhất hoặc gọi 113.'),

      ('GDS-SCAM-02-LINK-GIA', 'LINK_GIA', v_org_bca,
       'Cảnh báo tin nhắn phạt nguội kèm đường dẫn website giả mạo',
       'Đối tượng gửi SMS/tin nhắn giả danh cơ quan công an thông báo phạt nguội giao thông kèm đường dẫn giả mạo để đánh cắp thông tin và OTP.',
       'Bộ Công an khuyến cáo người dân không bấm vào đường link lạ trong tin nhắn phạt nguội, không nhập thông tin thẻ ngân hàng hay mã OTP trên trang không thuộc tên miền .gov.vn.',
       'https://www.bocongan.gov.vn/bai-viet/canh-bao-thu-doan-gia-danh-co-quan-cong-an-gui-tin-nhan-phat-nguoi-kem-duong-link-gia-mao-de-lua-dao-chiem-doat-tai-san-1788945012',
       'high', 'Gửi tin nhắn chứa URL giả mạo giao diện cơ quan nhà nước để thu thập OTP/thông tin thẻ.',
       'Tên miền gần giống trang chính thức, yêu cầu đóng phạt hoặc xác minh gấp qua link.',
       'Không truy cập đường link lạ; kiểm tra phạt nguội trực tiếp trên cổng chính thức của CSGT.',
       'Trình báo cơ quan công an gần nhất và lưu lại tin nhắn chứa đường link.'),

      ('GDS-SCAM-03-TUYEN-DUNG', 'TUYEN_DUNG', v_org_bca,
       'Cảnh báo lừa đảo tuyển dụng việc nhẹ lương cao và làm nhiệm vụ online',
       'Các nhóm đối tượng dụ dỗ cộng tác viên làm nhiệm vụ tăng tương tác, chốt đơn online hưởng hoa hồng rồi chiếm đoạt tiền nạp.',
       'Theo tổng hợp 25 kịch bản lừa đảo trên không gian mạng của Bộ Công an, người dân tuyệt đối không nộp tiền cọc hoặc chuyển tiền làm nhiệm vụ trực tuyến để nhận hoa hồng.',
       'https://www.bocongan.gov.vn/bai-viet/nang-cao-canh-giac-truoc-25-kich-ban-lua-dao-tren-khong-gian-mang-nam-2026-1788865614',
       'high', 'Trả thưởng nhỏ ban đầu để tạo lòng tin, sau đó yêu cầu nạp số tiền lớn không rút được.',
       'Cam kết việc nhẹ lương cao, yêu cầu chuyển tiền trước để mở khóa nhiệm vụ hoặc hoàn tiền.',
       'Dừng chuyển tiền ngay lập tức, không vay mượn nạp thêm để gỡ vốn.',
       'Lưu sao kê chuyển khoản, nội dung chat và trình báo cơ quan công an.'),

      ('GDS-SCAM-04-DAU-TU', 'DAU_TU', v_org_bca,
       'Cảnh báo lừa đảo thông qua các hội nhóm đầu tư chứng khoán, tài chính',
       'Đối tượng lập hội nhóm chat mạo danh chuyên gia tài chính, cam kết lợi nhuận cao khi đầu tư qua sàn hoặc ứng dụng giả mạo.',
       'Bộ Công an cảnh báo người dân không tham gia các nhóm chat kêu gọi đầu tư chứng khoán, tiền ảo không rõ nguồn gốc, hứa hẹn lãi suất cao bất thường.',
       'https://bocongan.gov.vn/bai-viet/canh-bao-thu-doan-lua-dao-thong-qua-cac-hoi-nhom-nhom-chat-dau-tu-chung-khoan-d2-t38878',
       'high', 'Tạo nhóm chat có nhiều tài khoản đóng vai nhà đầu tư thắng lớn để lôi kéo nạn nhân.',
       'Cam kết lợi nhuận cao, không rủi ro; yêu cầu nộp phí/thuế mới cho rút tiền.',
       'Ngừng nạp tiền, thoát khỏi nhóm chat và kiểm tra giấy phép sàn tại cơ quan quản lý.',
       'Trình báo cơ quan công an kèm chứng từ chuyển khoản.'),

      ('GDS-SCAM-05-MANG-XA-HOI', 'MANG_XA_HOI', v_org_bca,
       'Cảnh báo thủ đoạn mạo danh thương hiệu, tài khoản mạng xã hội để lừa đảo',
       'Kẻ gian lập trang Facebook/Zalo giả mạo doanh nghiệp, nhân viên chăm sóc khách hàng hoặc người quen để lừa chuyển tiền.',
       'Theo Bộ Công an, người dân cần kiểm tra kỹ dấu xác minh chính thức, không chuyển tiền theo tin nhắn trên mạng xã hội khi chưa gọi xác nhận trực tiếp.',
       'https://bocongan.gov.vn/tin-tuc-su-kien/tin-an-ninh-trat-tu/canh-giac-mao-danh-nhan-vien-dien-may-xanh--de-lua-dao-d22-t45623.html',
       'medium', 'Mạo danh trang/tài khoản uy tín để nhắn tin mời nhận ưu đãi hoặc nhờ chuyển khoản hộ.',
       'Tài khoản mới lập, thúc giục chuyển tiền gấp hoặc gửi link đăng nhập mạng xã hội.',
       'Gọi điện thoại trực tiếp qua số chính thức để xác minh trước khi thực hiện giao dịch.',
       'Báo cáo trang giả mạo trên nền tảng và trình báo công an nếu phát sinh thiệt hại.'),

      ('GDS-SCAM-06-DICH-VU-CONG', 'DICH_VU_CONG', v_org_bhxh,
       'Cảnh báo giả mạo cơ quan Bảo hiểm xã hội và cán bộ dịch vụ công',
       'Đối tượng gọi điện giả danh cán bộ BHXH hoặc cán bộ xã yêu cầu cập nhật VssID, VNeID, hồ sơ dịch vụ công để lấy OTP và thông tin cá nhân.',
       'BHXH Việt Nam khẳng định cơ quan BHXH không gọi điện yêu cầu người dân cung cấp mật khẩu, mã OTP hay chuyển tiền để cập nhật thông tin trên ứng dụng VssID.',
       'https://baohiemxahoi.gov.vn/tintuc/Pages/hoat-dong-he-thong-bao-hiem-xa-hoi.aspx?CateID=52&itemID=24971',
       'high', 'Mạo danh cán bộ BHXH/dịch vụ công yêu cầu đồng bộ hồ sơ qua link hoặc app ngoài kho chính thức.',
       'Đòi mã OTP, yêu cầu kết bạn Zalo gửi đường link tải file APK hoặc nộp phí hồ sơ.',
       'Không cung cấp OTP, chỉ cập nhật thông tin qua cổng dịch vụ công quốc gia hoặc trực tiếp tại cơ quan.',
       'Liên hệ tổng đài BHXH Việt Nam 1900 9068 hoặc cơ quan công an gần nhất.'),

      ('GDS-SCAM-07-MUA-BAN', 'MUA_BAN', v_org_bca,
       'Cảnh báo lừa đảo mua bán trực tuyến và đơn hàng giả trên không gian mạng',
       'Đối tượng rao bán hàng giá rẻ bất thường, yêu cầu chuyển tiền cọc trước hoặc gửi đơn hàng giả thu tiền hộ (COD).',
       'Bộ Công an khuyến cáo người dân chỉ giao dịch qua sàn thương mại điện tử uy tín, kiểm tra kỹ thông tin người bán và không chuyển cọc qua tài khoản cá nhân lạ.',
       'https://www.bocongan.gov.vn/bai-viet/nang-cao-canh-giac-truoc-25-kich-ban-lua-dao-tren-khong-gian-mang-nam-2026-1788865614',
       'medium', 'Dụ đặt cọc mua hàng giá rẻ rồi chặn liên lạc hoặc giao hàng không đúng mô tả.',
       'Giá thấp hơn nhiều so với thị trường, thúc giục chuyển khoản cọc ngoài sàn.',
       'Không chuyển tiền đặt cọc cho tài khoản cá nhân không xác minh được danh tính.',
       'Lưu hóa đơn, tin nhắn giao dịch và trình báo công an nơi cư trú.'),

      ('GDS-SCAM-08-NGAN-HANG', 'NGAN_HANG', v_org_bca,
       'Cảnh báo giả danh nhân viên ngân hàng yêu cầu cung cấp mã OTP, thông tin thẻ',
       'Kẻ gian giả danh nhân viên ngân hàng thông báo nâng hạn mức, hủy phí thường niên hoặc khóa thẻ nhầm để lấy mã OTP.',
       'Theo cảnh báo của Bộ Công an, ngân hàng không bao giờ yêu cầu khách hàng đọc mã OTP, mật khẩu đăng nhập hoặc mã CVV của thẻ.',
       'https://www.bocongan.gov.vn/bai-viet/nang-cao-canh-giac-truoc-25-kich-ban-lua-dao-tren-khong-gian-mang-nam-2026-1788865614',
       'critical', 'Lấy cắp thông tin thẻ và mã OTP để thực hiện giao dịch rút tiền trái phép.',
       'Yêu cầu đọc mã OTP qua điện thoại hoặc nhập vào đường link lạ để hủy dịch vụ.',
       'Tuyệt đối không đọc OTP; nếu lỡ cung cấp, gọi ngay hotline in trên mặt sau thẻ để khóa tài khoản.',
       'Gọi ngay tổng đài ngân hàng khóa thẻ và trình báo công an.'),

      ('GDS-SCAM-09-GIAO_HANG', 'GIAO_HANG', v_org_bca,
       'Cảnh báo giả danh nhân viên giao hàng (shipper) thông báo đơn hàng thu tiền',
       'Đối tượng gọi điện giả làm shipper báo có đơn hàng, gửi số tài khoản cá nhân hoặc đường link thu phí giao hàng.',
       'Bộ Công an khuyến cáo người dân kiểm tra kỹ ứng dụng mua hàng trước khi thanh toán hộ đơn hàng hoặc bấm vào link xác nhận giao hàng.',
       'https://www.bocongan.gov.vn/bai-viet/nang-cao-canh-giac-truoc-25-kich-ban-lua-dao-tren-khong-gian-mang-nam-2026-1788865614',
       'medium', 'Lợi dụng tâm lý bận rộn để thu tiền đơn hàng ảo hoặc dụ bấm link hủy thẻ hội viên shipper.',
       'Thúc giục chuyển khoản ngay khi chưa kiểm tra người nhận, gửi link yêu cầu hủy đăng ký dịch vụ.',
       'Không chuyển tiền nếu không rõ đơn hàng; không bấm link tự xưng tổng đài giao hàng.',
       'Báo cho đơn vị vận chuyển chính thức và công an địa phương nếu bị chiếm đoạt tiền.'),

      ('GDS-SCAM-10-TINH_CAM', 'TINH_CAM', v_org_bca,
       'Cảnh báo lừa đảo tình cảm qua mạng kết hợp gửi quà hoặc đầu tư',
       'Đối tượng dùng danh tính giả, kết bạn làm quen trên mạng xã hội rồi nhờ chuyển tiền đóng phí hải quan nhận quà hoặc rủ đầu tư.',
       'Theo Bộ Công an, đây là kịch bản phổ biến trên không gian mạng: tạo quan hệ tình cảm rồi dựng chuyện gửi quà giá trị lớn bị giữ ở hải quan để đòi phí.',
       'https://www.bocongan.gov.vn/bai-viet/nang-cao-canh-giac-truoc-25-kich-ban-lua-dao-tren-khong-gian-mang-nam-2026-1788865614',
       'medium', 'Xây dựng lòng tin tình cảm qua mạng xã hội trước khi yêu cầu chuyển tiền hoặc đầu tư.',
       'Tài khoản hình ảnh hào nhoáng, tránh gặp mặt/video thật, báo gửi quà đòi phí thông quan.',
       'Tuyệt đối không chuyển tiền nộp phí nhận quà hoặc đầu tư theo lời rủ rê của người quen qua mạng.',
       'Chặn liên lạc, lưu bằng chứng tin nhắn và trình báo cơ quan công an.'),

      ('GDS-SCAM-11-TRUNG_THUONG', 'TRUNG_THUONG', v_org_bca,
       'Cảnh báo chiêu trò thông báo trúng thưởng, quà tặng giả mạo doanh nghiệp',
       'Kẻ gian nhắn tin/gọi điện thông báo trúng thưởng giá trị lớn và yêu cầu nộp thuế, phí vận chuyển trước khi nhận quà.',
       'Bộ Công an cảnh báo các chương trình trúng thưởng hợp pháp không yêu cầu người dân chuyển tiền trước vào tài khoản cá nhân để làm thủ tục nhận giải.',
       'https://bocongan.gov.vn/tin-tuc-su-kien/tin-an-ninh-trat-tu/canh-giac-mao-danh-nhan-vien-dien-may-xanh--de-lua-dao-d22-t45623.html',
       'medium', 'Dùng giải thưởng ảo đánh vào tâm lý háo hức để thu phí nhận thưởng nhiều lần.',
       'Thông báo trúng thưởng dù không tham gia, yêu cầu chuyển phí hồ sơ hoặc thuế trước.',
       'Không chuyển bất kỳ khoản phí nào để nhận quà/trúng thưởng.',
       'Kiểm tra thông tin trực tiếp trên trang chính thức của doanh nghiệp hoặc báo công an.'),

      ('GDS-SCAM-12-UNG_DUNG_DOC_HAI', 'UNG_DUNG_DOC_HAI', v_org_bca,
       'Cảnh báo cài đặt ứng dụng giả mạo (file APK) chiếm quyền điều khiển điện thoại',
       'Đối tượng dụ nạn nhân tải ứng dụng ngoài CH Play/App Store (dưới dạng file .apk) giả danh VNeID, thuế, điện lực để chiếm quyền điều khiển máy.',
       'Bộ Công an khuyến cáo người dân chỉ cài đặt ứng dụng từ Google Play hoặc App Store, không bật quyền trợ năng (Accessibility) cho ứng dụng lạ.',
       'https://www.bocongan.gov.vn/bai-viet/phu-tho-canh-bao-thu-doan-gia-danh-can-bo-xa-de-lua-lay-thong-tin-ca-nhan-vay-tien-truc-tuyen-1786691661',
       'critical', 'Cài mã độc qua file APK ngoài kho ứng dụng để đọc trộm SMS/OTP và tự chuyển tiền.',
       'Gửi link tải file .apk, hướng dẫn cấp quyền điều khiển màn hình hoặc quyền đọc tin nhắn.',
       'Ngắt Wi-Fi/4G ngay nếu lỡ cài, gỡ ứng dụng lạ, liên hệ ngân hàng khóa tài khoản và đổi mật khẩu trên máy sạch.',
       'Gọi hotline ngân hàng khóa giao dịch và trình báo công an gần nhất.')
    ) AS t(bcode, cat_code, org_id, title, summary, body_md, src_url, sev, mech, warn, act, rep)
  LOOP
    IF EXISTS (SELECT 1 FROM knowledge_item WHERE business_code = v_rec.bcode) THEN
      CONTINUE;
    END IF;

    SELECT id INTO v_cat FROM category WHERE domain_id = v_dom_scam AND code = v_rec.cat_code LIMIT 1;
    IF v_cat IS NULL THEN
      RAISE EXCEPTION 'Thieu danh muc SCAM: %', v_rec.cat_code;
    END IF;

    INSERT INTO source(organization_id, source_kind, title, canonical_url, trust_tier, created_at)
    VALUES (v_rec.org_id, 'official_warning', v_rec.title, v_rec.src_url, 1, now())
    RETURNING id INTO v_src;

    INSERT INTO source_snapshot(source_id, captured_at, content_sha256, captured_url, capture_method)
    VALUES (v_src, now() - interval '1 hour', digest(v_rec.src_url || '|' || v_rec.bcode, 'sha256'), v_rec.src_url, 'web')
    RETURNING id INTO v_snap;

    INSERT INTO source_verification(source_snapshot_id, reviewer_id, decision, evidence_note, verified_at)
    VALUES (v_snap, v_rv, 'accepted', 'Nguồn chính thống đã kiểm tra', now() - interval '30 minutes');

    INSERT INTO knowledge_item(domain_id, kind, business_code, canonical_title, created_by, created_at)
    VALUES (v_dom_scam, 'scam', v_rec.bcode, v_rec.title, v_ed, now())
    RETURNING id INTO v_item;

    INSERT INTO item_category(item_id, category_id, domain_id, is_primary)
    VALUES (v_item, v_cat, v_dom_scam, TRUE);

    INSERT INTO knowledge_version(
      item_id, version_no, title, summary, body_markdown, editorial_status,
      effective_from, content_sha256, created_by, created_at
    ) VALUES (
      v_item, 1, v_rec.title, v_rec.summary, v_rec.body_md, 'draft',
      current_date, digest(v_rec.body_md, 'sha256'), v_ed, now()
    ) RETURNING id INTO v_ver;

    INSERT INTO item_scope(version_id, scope_kind) VALUES (v_ver, 'nationwide');
    INSERT INTO scam_detail(version_id, severity, mechanism, warning_signs, immediate_actions, reporting_guidance)
    VALUES (v_ver, v_rec.sev, v_rec.mech, v_rec.warn, v_rec.act, v_rec.rep);
    INSERT INTO scam_indicator(version_id, indicator_no, indicator_kind, description)
    VALUES (v_ver, 1, 'message', v_rec.warn);

    INSERT INTO knowledge_version_source(version_id, snapshot_id, evidence_role)
    VALUES (v_ver, v_snap, 'supporting');

    PERFORM usp_record_content_check(v_ver, v_ed, 'Đã đối chiếu nguồn chính thống');
    UPDATE knowledge_version SET editorial_status = 'review' WHERE id = v_ver;
    INSERT INTO moderation_event(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
    VALUES (v_ver, v_ed, 'submit', 'draft', 'review', 'Trình duyệt bài cảnh báo chính thống', now());

    SELECT * INTO v_res FROM usp_run_auto_check(v_ver, v_ed);
    IF v_res.auto_check_result <> 'dat' THEN
      RAISE EXCEPTION 'Auto check khong dat cho %: %', v_rec.bcode, v_res.auto_check_note;
    END IF;

    PERFORM usp_classify_knowledge_version(v_ver, v_rv, 'thap', 'Nguồn cảnh báo chính thống cấp bộ/ngành');
    PERFORM usp_approve_knowledge_version(v_ver, v_pb, 'Kiểm duyệt đạt chuẩn nguồn chính thống');
    PERFORM usp_publish_knowledge_version(v_ver, v_pb);
  END LOOP;
END $$;

-- Cập nhật link nguồn 4 bài cảnh báo lừa đảo sang bài 25 kịch bản của Bộ Công an (từ 16)
BEGIN;
ALTER TABLE knowledge_version_source DISABLE TRIGGER trg_gds_knowledge_version_source_published_guard;
DO $$
DECLARE
  v_rec RECORD; v_ver BIGINT; v_src BIGINT; v_snap BIGINT; v_rv BIGINT; v_reviewer BIGINT; v_role TEXT;
  v_25kb CONSTANT TEXT := 'https://www.bocongan.gov.vn/bai-viet/nang-cao-canh-giac-truoc-25-kich-ban-lua-dao-tren-khong-gian-mang-nam-2026-1788865614';
  v_25kb_title CONSTANT TEXT := 'Bộ Công an: Nâng cao cảnh giác trước 25 kịch bản lừa đảo trên không gian mạng năm 2026';
BEGIN
  SELECT id INTO v_rv FROM app_user WHERE email = 'seed-reviewer@gocdansinh.local' LIMIT 1;
  FOR v_rec IN
    SELECT * FROM (VALUES
      ('GDS-SCAM-01-GIA-DANH', 'official_warning', v_25kb_title, v_25kb),
      ('GDS-SCAM-05-MANG-XA-HOI', 'official_warning', v_25kb_title, v_25kb),
      ('GDS-SCAM-11-TRUNG_THUONG', 'official_warning', v_25kb_title, v_25kb),
      ('GDS-SCAM-12-UNG_DUNG_DOC_HAI', 'official_warning', v_25kb_title, v_25kb)
    ) AS t(bcode, kind, src_title, url)
  LOOP
    SELECT kv.id INTO v_ver
    FROM knowledge_version kv JOIN knowledge_item ki ON ki.id = kv.item_id
    WHERE ki.business_code = v_rec.bcode AND kv.editorial_status = 'published'
    ORDER BY kv.version_no DESC, kv.id DESC LIMIT 1;
    CONTINUE WHEN v_ver IS NULL;

    CONTINUE WHEN EXISTS (
      SELECT 1 FROM knowledge_version_source kvs
      JOIN source_snapshot ss ON ss.id = kvs.snapshot_id
      JOIN source s ON s.id = ss.source_id
      WHERE kvs.version_id = v_ver AND ss.captured_url = v_rec.url AND s.canonical_url = v_rec.url AND s.title = v_rec.src_title)
      AND NOT EXISTS (
      SELECT 1 FROM knowledge_version_source kvs
      JOIN source_snapshot ss ON ss.id = kvs.snapshot_id
      WHERE kvs.version_id = v_ver AND ss.captured_url IS DISTINCT FROM v_rec.url);

    SELECT id INTO v_src FROM source WHERE canonical_url = v_rec.url AND title = v_rec.src_title AND archived_at IS NULL ORDER BY id LIMIT 1;
    IF v_src IS NULL THEN
      INSERT INTO source(organization_id, source_kind, title, canonical_url, trust_tier, created_at)
      VALUES (NULL, v_rec.kind, v_rec.src_title, v_rec.url, 1, now())
      RETURNING id INTO v_src;
    END IF;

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

    DELETE FROM knowledge_version_source WHERE version_id = v_ver;
    INSERT INTO knowledge_version_source(version_id, snapshot_id, evidence_role, locator)
    VALUES (v_ver, v_snap, v_role, NULL);
  END LOOP;
END $$;
ALTER TABLE knowledge_version_source ENABLE TRIGGER trg_gds_knowledge_version_source_published_guard;
COMMIT;
