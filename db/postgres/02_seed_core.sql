-- ============================================================================
-- GocDanSinh - Core Seed Data for PostgreSQL / Supabase
-- Idempotent: safe to re-run
-- ============================================================================

INSERT INTO domain (code, name, is_active) VALUES
  ('LEGAL', 'Pháp luật & Quyền lợi', TRUE),
  ('ADMIN', 'Thủ tục Hành chính', TRUE),
  ('SCAM',  'Cảnh báo Lừa đảo', TRUE)
ON CONFLICT (code) DO NOTHING;

INSERT INTO role (role_code, role_name) VALUES
  ('author',    'Soạn thảo nội dung'),
  ('reviewer',  'Kiểm duyệt nội dung'),
  ('publisher', 'Phê duyệt công bố'),
  ('admin',     'Quản trị hệ thống'),
  ('editor',    'Biên tập viên nội dung (demo)')
ON CONFLICT (role_code) DO NOTHING;

INSERT INTO category (domain_id, parent_id, code, name, is_active)
SELECT d.id, NULL, v.code, v.name, TRUE
FROM (VALUES
  ('LEGAL', 'LAO_DONG',         'Lao động và việc làm'),
  ('LEGAL', 'DAN_SU',           'Dân sự và quyền lợi'),
  ('LEGAL', 'DAT_DAI',          'Đất đai'),
  ('ADMIN', 'HO_CHIEU_HO_TICH', 'Hộ chiếu và hộ tịch'),
  ('ADMIN', 'CU_TRU_GIAY_TO',   'Cư trú và giấy tờ tùy thân'),
  ('ADMIN', 'DICH_VU_CONG',     'Dịch vụ công trực tuyến'),
  ('SCAM',  'GIA_DANH',         'Giả danh cơ quan, tổ chức'),
  ('SCAM',  'LINK_GIA',         'Liên kết và trang web giả mạo'),
  ('SCAM',  'TUYEN_DUNG',       'Lừa đảo tuyển dụng, đầu tư'),
  ('SCAM',  'DAU_TU',           'Đầu tư, vay tiền, tài chính'),
  ('SCAM',  'MANG_XA_HOI',      'Mạo danh trên mạng xã hội'),
  ('SCAM',  'DICH_VU_CONG',     'Giả mạo dịch vụ công, hồ sơ'),
  ('SCAM',  'MUA_BAN',          'Mua bán, đơn hàng giả'),
  ('SCAM',  'NGAN_HANG',        'Ngân hàng, OTP, thẻ'),
  ('SCAM',  'GIAO_HANG',        'Giả giao hàng, bưu kiện'),
  ('SCAM',  'TINH_CAM',         'Lừa đảo tình cảm, kết bạn'),
  ('SCAM',  'TRUNG_THUONG',     'Trúng thưởng, quà tặng giả'),
  ('SCAM',  'UNG_DUNG_DOC_HAI', 'Ứng dụng độc hại, chiếm quyền')
) AS v(domain_code, code, name)
JOIN domain d ON d.code = v.domain_code
ON CONFLICT (domain_id, code) DO NOTHING;

INSERT INTO organization (organization_code, name, organization_type, official_url) VALUES
  ('BCA',       'Bộ Công an',               'ministry',             'https://bocongan.gov.vn'),
  ('BHXH',      'Bảo hiểm xã hội Việt Nam', 'government_agency',    'https://baohiemxahoi.gov.vn'),
  ('BTC',       'Bộ Tài chính',             'ministry',             'https://mof.gov.vn'),
  ('QUOC_HOI',  'Quốc hội',                 'national_legislature', 'https://quochoi.vn'),
  ('CHINH_PHU', 'Chính phủ',                'central_government',   'https://chinhphu.vn')
ON CONFLICT (organization_code) DO NOTHING;
