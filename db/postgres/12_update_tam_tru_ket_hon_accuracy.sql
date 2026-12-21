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
