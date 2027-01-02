-- ============================================================================
-- 02_core_seed_and_rbac.sql - GocDanSinh (PostgreSQL / Supabase)
-- Dữ liệu nền: lĩnh vực, danh mục, cơ quan, 34 tỉnh/thành phố và phân quyền 5 vai trò.
-- Idempotent: an toàn khi chạy lại nhiều lần.
-- ============================================================================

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
  ('LEGAL', 'LAO_DONG',               'Lao động và việc làm'),
  ('LEGAL', 'BAO_HIEM_XA_HOI',        'Bảo hiểm xã hội'),
  ('LEGAL', 'BAO_HIEM_THAT_NGHIEP',   'Bảo hiểm thất nghiệp'),
  ('LEGAL', 'BAO_HIEM_Y_TE',          'Bảo hiểm y tế'),
  ('LEGAL', 'HON_NHAN_GIA_DINH',      'Hôn nhân và gia đình'),
  ('LEGAL', 'DAN_SU',                 'Dân sự và quyền lợi'),
  ('LEGAL', 'DAT_DAI',                'Đất đai'),
  ('LEGAL', 'CU_TRU_HO_TICH',         'Cư trú, hộ tịch và giấy tờ cá nhân'),
  ('LEGAL', 'THUE_PHI_LE_PHI',        'Thuế, phí và lệ phí'),
  ('LEGAL', 'GIAO_DUC_DAO_TAO',       'Giáo dục và đào tạo'),
  ('LEGAL', 'GIAO_THONG_PHUONG_TIEN', 'Giao thông và phương tiện'),
  ('LEGAL', 'LINH_VUC_KHAC',          'Lĩnh vực khác'),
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

-- --- Bổ sung danh mục BHXH và cơ quan hành chính các cấp (từ 24) ---
-- 2. Bo sung danh muc "Bao hiem xa hoi va an sinh xa hoi" cho linh vuc ADMIN
INSERT INTO category (domain_id, code, name, is_active)
SELECT d.id, 'BHXH_AN_SINH', 'Bảo hiểm xã hội và an sinh xã hội', TRUE
FROM domain d
WHERE d.code = 'ADMIN'
  AND NOT EXISTS (
    SELECT 1 FROM category c WHERE c.domain_id = d.id AND c.code = 'BHXH_AN_SINH'
  );

-- 3. Bo sung co quan hanh chinh va don vi thuc hien cac cap (neu chua co)
INSERT INTO organization (organization_code, name, organization_type)
SELECT v.code, v.name, v.org_type
FROM (VALUES
  ('GDS_ORG_BHXH_VN',   'Bảo hiểm xã hội Việt Nam',                       'government_agency'),
  ('GDS_ORG_BHXH_TINH', 'Bảo hiểm xã hội tỉnh/thành phố',                 'government_agency'),
  ('GDS_ORG_BHXH_HUYEN','Bảo hiểm xã hội cơ sở',                          'government_agency'),
  ('GDS_ORG_UBND_TINH', 'Ủy ban nhân dân cấp tỉnh/thành phố',             'local_government'),
  ('GDS_ORG_UBND_XA',   'Ủy ban nhân dân cấp xã (xã, phường, đặc khu)',   'local_government'),
  ('GDS_ORG_TTPVHCC',   'Trung tâm Phục vụ hành chính công cấp tỉnh',     'local_government'),
  ('GDS_ORG_MOT_CUA_XA','Trung tâm Phục vụ hành chính công cấp xã',       'local_government'),
  ('GDS_ORG_CA_XA',     'Công an cấp xã',                                 'government_agency'),
  ('GDS_ORG_VP_DKDD',   'Văn phòng đăng ký đất đai',                      'government_agency')
) AS v(code, name, org_type)
WHERE NOT EXISTS (
  SELECT 1 FROM organization o WHERE o.organization_code = v.code OR o.name = v.name
);

-- ===== BẮT ĐẦU: nơi tiếp nhận hồ sơ (29/12/2026), chạy riêng khối này cũng được =====
-- Đổi tên theo chính quyền hai cấp và thêm nơi nộp còn thiếu. Chạy lại nhiều lần không sinh thêm dữ liệu.
-- Mã phải khớp danh sách NOI_TIEP_NHAN trong public/js/gds-procedure-editor.js.
UPDATE organization SET name = 'Bảo hiểm xã hội cơ sở' WHERE organization_code = 'GDS_ORG_BHXH_HUYEN';
UPDATE organization SET name = 'Ủy ban nhân dân cấp xã (xã, phường, đặc khu)' WHERE organization_code = 'GDS_ORG_UBND_XA';
UPDATE organization SET name = 'Trung tâm Phục vụ hành chính công cấp xã' WHERE organization_code = 'GDS_ORG_MOT_CUA_XA';
UPDATE organization SET name = 'Công an cấp xã' WHERE organization_code = 'GDS_ORG_CA_XA';

INSERT INTO organization (organization_code, name, organization_type)
SELECT v.code, v.name, v.org_type
FROM (VALUES
  ('GDS_ORG_CSGT', 'Phòng Cảnh sát giao thông, Công an tỉnh/thành phố', 'government_agency'),
  ('GDS_ORG_XNC', 'Phòng Quản lý xuất nhập cảnh, Công an tỉnh/thành phố', 'government_agency'),
  ('GDS_ORG_QLHC', 'Phòng Cảnh sát quản lý hành chính về trật tự xã hội, Công an tỉnh/thành phố', 'government_agency'),
  ('GDS_ORG_DVVL', 'Trung tâm Dịch vụ việc làm', 'government_agency'),
  ('GDS_ORG_CONG_CHUNG', 'Tổ chức hành nghề công chứng', 'service_provider'),
  ('GDS_ORG_CQ_DAI_DIEN', 'Cơ quan đại diện Việt Nam ở nước ngoài', 'government_agency'),
  ('GDS_ORG_SO_GDDT', 'Sở Giáo dục và Đào tạo', 'local_government'),
  ('GDS_ORG_CSGD', 'Cơ sở giáo dục đã cấp văn bằng', 'service_provider'),
  ('GDS_ORG_SO_NV', 'Sở Nội vụ', 'local_government'),
  ('GDS_ORG_SO_TP', 'Sở Tư pháp', 'local_government'),
  ('GDS_ORG_SO_TC', 'Sở Tài chính', 'local_government'),
  ('GDS_ORG_SO_XD', 'Sở Xây dựng', 'local_government'),
  ('GDS_ORG_SO_NNMT', 'Sở Nông nghiệp và Môi trường', 'local_government'),
  ('GDS_ORG_SO_CT', 'Sở Công Thương', 'local_government'),
  ('GDS_ORG_SO_KHCN', 'Sở Khoa học và Công nghệ', 'local_government'),
  ('GDS_ORG_SO_VHTTDL', 'Sở Văn hóa, Thể thao và Du lịch', 'local_government'),
  ('GDS_ORG_SO_YT', 'Sở Y tế', 'local_government'),
  ('GDS_ORG_THUE_TINH', 'Thuế tỉnh/thành phố', 'government_agency'),
  ('GDS_ORG_THUE_CO_SO', 'Thuế cơ sở', 'government_agency'),
  ('GDS_ORG_TOA_KV', 'Tòa án nhân dân khu vực', 'government_agency'),
  ('GDS_ORG_THADS', 'Cơ quan thi hành án dân sự', 'government_agency'),
  ('GDS_ORG_KCB', 'Cơ sở khám bệnh, chữa bệnh', 'service_provider'),
  ('GDS_ORG_DANG_KIEM', 'Trung tâm đăng kiểm xe cơ giới', 'service_provider'),
  ('GDS_ORG_DIEN_LUC', 'Công ty Điện lực', 'service_provider')
) AS v(code, name, org_type)
WHERE NOT EXISTS (
  SELECT 1 FROM organization o WHERE o.organization_code = v.code
);
-- ===== KẾT THÚC: nơi tiếp nhận hồ sơ =====

-- ===== BẮT ĐẦU: cơ quan trung ương, cấp tỉnh, cấp xã (02/01/2027), chạy riêng khối này cũng được =====
-- Chỉ thêm dòng còn thiếu (trùng mã hoặc trùng tên thì bỏ qua). Mã khớp public/js/gds-procedure-editor.js.
INSERT INTO organization (organization_code, name, organization_type)
SELECT v.code, v.name, v.org_type
FROM (VALUES
  -- Bộ và cơ quan ngang bộ (14 bộ, 3 cơ quan ngang bộ; BCA, BTC đã có)
  ('GDS_ORG_BQP', 'Bộ Quốc phòng', 'ministry'),
  ('GDS_ORG_BNG', 'Bộ Ngoại giao', 'ministry'),
  ('GDS_ORG_BNV', 'Bộ Nội vụ', 'ministry'),
  ('GDS_ORG_BTP', 'Bộ Tư pháp', 'ministry'),
  ('GDS_ORG_BCT', 'Bộ Công Thương', 'ministry'),
  ('GDS_ORG_BNNMT', 'Bộ Nông nghiệp và Môi trường', 'ministry'),
  ('GDS_ORG_BXD', 'Bộ Xây dựng', 'ministry'),
  ('GDS_ORG_BVHTTDL', 'Bộ Văn hóa, Thể thao và Du lịch', 'ministry'),
  ('GDS_ORG_BKHCN', 'Bộ Khoa học và Công nghệ', 'ministry'),
  ('GDS_ORG_BGDDT', 'Bộ Giáo dục và Đào tạo', 'ministry'),
  ('GDS_ORG_BYT', 'Bộ Y tế', 'ministry'),
  ('GDS_ORG_BDTTG', 'Bộ Dân tộc và Tôn giáo', 'ministry'),
  ('GDS_ORG_NHNN', 'Ngân hàng Nhà nước Việt Nam', 'ministry'),
  ('GDS_ORG_TTCP', 'Thanh tra Chính phủ', 'ministry'),
  ('GDS_ORG_VPCP', 'Văn phòng Chính phủ', 'ministry'),
  -- Cục thuộc bộ
  ('GDS_ORG_CUC_XNC', 'Cục Quản lý xuất nhập cảnh, Bộ Công an', 'government_agency'),
  ('GDS_ORG_CUC_QLHC', 'Cục Cảnh sát quản lý hành chính về trật tự xã hội, Bộ Công an', 'government_agency'),
  ('GDS_ORG_CUC_CSGT', 'Cục Cảnh sát giao thông, Bộ Công an', 'government_agency'),
  ('GDS_ORG_CUC_LANH_SU', 'Cục Lãnh sự, Bộ Ngoại giao', 'government_agency'),
  ('GDS_ORG_CUC_HCTP', 'Cục Hành chính tư pháp, Bộ Tư pháp', 'government_agency'),
  ('GDS_ORG_CUC_THUE', 'Cục Thuế, Bộ Tài chính', 'government_agency'),
  ('GDS_ORG_CUC_VIEC_LAM', 'Cục Việc làm, Bộ Nội vụ', 'government_agency'),
  -- Cấp tỉnh (NĐ 150/2025/NĐ-CP)
  ('GDS_ORG_CA_TINH', 'Công an tỉnh/thành phố', 'government_agency'),
  ('GDS_ORG_VP_UBND_TINH', 'Văn phòng Ủy ban nhân dân cấp tỉnh', 'local_government'),
  ('GDS_ORG_THANH_TRA_TINH', 'Thanh tra tỉnh/thành phố', 'local_government'),
  ('GDS_ORG_SO_DTTG', 'Sở Dân tộc và Tôn giáo', 'local_government'),
  ('GDS_ORG_SO_NGOAI_VU', 'Sở Ngoại vụ', 'local_government'),
  ('GDS_ORG_SO_DU_LICH', 'Sở Du lịch', 'local_government'),
  ('GDS_ORG_SO_QHKT', 'Sở Quy hoạch - Kiến trúc', 'local_government'),
  -- Phòng chuyên môn cấp xã (NĐ 150/2025/NĐ-CP)
  ('GDS_ORG_VP_HDND_UBND_XA', 'Văn phòng Hội đồng nhân dân và Ủy ban nhân dân cấp xã', 'local_government'),
  ('GDS_ORG_PHONG_KINH_TE', 'Phòng Kinh tế cấp xã', 'local_government'),
  ('GDS_ORG_PHONG_KTHTDT', 'Phòng Kinh tế, Hạ tầng và Đô thị cấp xã', 'local_government'),
  ('GDS_ORG_PHONG_VHXH', 'Phòng Văn hóa - Xã hội cấp xã', 'local_government'),
  -- Đợt 2: cơ quan trung ương khác
  ('GDS_ORG_UBTVQH', 'Ủy ban Thường vụ Quốc hội', 'national_legislature'),
  ('GDS_ORG_CHU_TICH_NUOC', 'Chủ tịch nước', 'central_government'),
  ('GDS_ORG_TANDTC', 'Tòa án nhân dân tối cao', 'government_agency'),
  ('GDS_ORG_VKSNDTC', 'Viện kiểm sát nhân dân tối cao', 'government_agency'),
  ('GDS_ORG_KTNN', 'Kiểm toán nhà nước', 'government_agency'),
  -- Đợt 2: cục, kho bạc
  ('GDS_ORG_CUC_HO_SO_NV', 'Cục Hồ sơ nghiệp vụ, Bộ Công an', 'government_agency'),
  ('GDS_ORG_CUC_ANM', 'Cục An ninh mạng và phòng, chống tội phạm sử dụng công nghệ cao, Bộ Công an', 'government_agency'),
  ('GDS_ORG_CUC_PCCC', 'Cục Cảnh sát phòng cháy, chữa cháy và cứu nạn, cứu hộ, Bộ Công an', 'government_agency'),
  ('GDS_ORG_CUC_HAI_QUAN', 'Cục Hải quan, Bộ Tài chính', 'government_agency'),
  ('GDS_ORG_KHO_BAC', 'Kho bạc Nhà nước', 'government_agency'),
  ('GDS_ORG_CUC_LDNN', 'Cục Quản lý lao động ngoài nước, Bộ Nội vụ', 'government_agency'),
  ('GDS_ORG_CUC_NCC', 'Cục Người có công, Bộ Nội vụ', 'government_agency'),
  ('GDS_ORG_CUC_SHTT', 'Cục Sở hữu trí tuệ, Bộ Khoa học và Công nghệ', 'government_agency'),
  ('GDS_ORG_CUC_DKGDBD', 'Cục Đăng ký giao dịch bảo đảm và Bồi thường nhà nước, Bộ Tư pháp', 'government_agency'),
  ('GDS_ORG_CUC_THADS', 'Cục Quản lý Thi hành án dân sự, Bộ Tư pháp', 'government_agency'),
  -- Đợt 2: cấp tỉnh
  ('GDS_ORG_CHU_TICH_TINH', 'Chủ tịch Ủy ban nhân dân cấp tỉnh', 'local_government'),
  ('GDS_ORG_HDND_TINH', 'Hội đồng nhân dân cấp tỉnh', 'local_government'),
  ('GDS_ORG_TOA_TINH', 'Tòa án nhân dân cấp tỉnh', 'government_agency'),
  ('GDS_ORG_VKS_TINH', 'Viện kiểm sát nhân dân cấp tỉnh', 'government_agency'),
  ('GDS_ORG_PHONG_HSNV', 'Phòng Hồ sơ nghiệp vụ, Công an tỉnh/thành phố', 'government_agency'),
  ('GDS_ORG_PHONG_ANM', 'Phòng An ninh mạng và phòng, chống tội phạm sử dụng công nghệ cao, Công an tỉnh/thành phố', 'government_agency'),
  ('GDS_ORG_PHONG_PCCC', 'Phòng Cảnh sát phòng cháy, chữa cháy và cứu nạn, cứu hộ, Công an tỉnh/thành phố', 'government_agency'),
  ('GDS_ORG_CHQS_TINH', 'Bộ Chỉ huy quân sự tỉnh/thành phố', 'government_agency'),
  ('GDS_ORG_SO_ATTP', 'Sở An toàn thực phẩm', 'local_government'),
  ('GDS_ORG_BQL_KCN', 'Ban Quản lý khu công nghiệp, khu kinh tế cấp tỉnh', 'local_government'),
  ('GDS_ORG_TTTGPL', 'Trung tâm Trợ giúp pháp lý nhà nước', 'local_government'),
  -- Đợt 2: cơ sở, khu vực
  ('GDS_ORG_VKS_KV', 'Viện kiểm sát nhân dân khu vực', 'government_agency'),
  ('GDS_ORG_HAI_QUAN_KV', 'Hải quan khu vực', 'government_agency'),
  ('GDS_ORG_KHO_BAC_KV', 'Kho bạc Nhà nước khu vực', 'government_agency'),
  ('GDS_ORG_CN_VPDKDD', 'Chi nhánh Văn phòng đăng ký đất đai', 'government_agency'),
  ('GDS_ORG_BIEN_PHONG', 'Đồn Biên phòng', 'government_agency'),
  -- Đợt 2: cấp xã
  ('GDS_ORG_CHU_TICH_XA', 'Chủ tịch Ủy ban nhân dân cấp xã', 'local_government'),
  ('GDS_ORG_HDND_XA', 'Hội đồng nhân dân cấp xã', 'local_government'),
  ('GDS_ORG_CHQS_XA', 'Ban Chỉ huy quân sự cấp xã', 'government_agency'),
  ('GDS_ORG_TRAM_Y_TE', 'Trạm Y tế cấp xã', 'local_government'),
  -- Đợt 2: đơn vị dịch vụ
  ('GDS_ORG_BUU_DIEN', 'Doanh nghiệp bưu chính (Bưu điện)', 'service_provider'),
  ('GDS_ORG_NGAN_HANG', 'Ngân hàng, tổ chức tín dụng', 'service_provider'),
  ('GDS_ORG_NHCSXH', 'Ngân hàng Chính sách xã hội', 'government_agency'),
  ('GDS_ORG_CO_SO_GD', 'Cơ sở giáo dục', 'service_provider'),
  ('GDS_ORG_LUAT_SU', 'Tổ chức hành nghề luật sư', 'service_provider'),
  ('GDS_ORG_CAP_NUOC', 'Đơn vị cấp nước', 'service_provider'),
  ('GDS_ORG_VIEN_THONG', 'Doanh nghiệp viễn thông', 'service_provider')
) AS v(code, name, org_type)
WHERE NOT EXISTS (
  SELECT 1 FROM organization o WHERE o.organization_code = v.code OR o.name = v.name
);

-- Danh mục chủ đề của thủ tục hành chính (02/01/2027).
INSERT INTO category (domain_id, code, name, is_active)
SELECT d.id, v.code, v.name, TRUE
FROM (VALUES
  ('DAT_DAI_NHA_O', 'Đất đai, nhà ở và xây dựng'),
  ('GIAO_THONG', 'Giao thông và phương tiện'),
  ('SAT_HACH_GPLX', 'Sát hạch, cấp giấy phép lái xe'),
  ('Y_TE', 'Y tế và bảo hiểm y tế'),
  ('GIAO_DUC', 'Giáo dục và đào tạo'),
  ('LAO_DONG_VIEC_LAM', 'Lao động và việc làm'),
  ('HON_NHAN_GIA_DINH', 'Hôn nhân và gia đình'),
  ('TU_PHAP', 'Tư pháp, chứng thực và lý lịch tư pháp'),
  ('NGUOI_CO_CONG', 'Người có công và trợ giúp xã hội'),
  ('KINH_DOANH', 'Kinh doanh, doanh nghiệp và hộ kinh doanh'),
  ('THUE_PHI', 'Thuế, phí và lệ phí'),
  ('AN_NINH_TRAT_TU', 'An ninh, trật tự và phòng cháy chữa cháy'),
  ('KHIEU_NAI', 'Khiếu nại, tố cáo và khiếu kiện'),
  ('NONG_NGHIEP_MT', 'Nông nghiệp và môi trường'),
  ('VAN_HOA_DU_LICH', 'Văn hóa, thể thao và du lịch'),
  ('DIEN_NUOC', 'Điện, nước và dịch vụ thiết yếu'),
  ('QUAN_SU', 'Nghĩa vụ quân sự'),
  ('LINH_VUC_KHAC', 'Lĩnh vực khác')
) AS v(code, name)
JOIN domain d ON d.code = 'ADMIN'
WHERE NOT EXISTS (
  SELECT 1 FROM category c WHERE c.domain_id = d.id AND (c.code = v.code OR c.name = v.name)
);
-- Bổ sung chủ đề còn thiếu cho cả 3 lĩnh vực (02/01/2027).
INSERT INTO category (domain_id, code, name, is_active)
SELECT d.id, v.code, v.name, TRUE
FROM (VALUES
  ('ADMIN', 'VAN_BANG_CHUNG_CHI', 'Văn bằng, chứng chỉ'),
  ('ADMIN', 'QUOC_TICH_CON_NUOI', 'Quốc tịch và nuôi con nuôi'),
  ('ADMIN', 'NGUOI_NUOC_NGOAI', 'Xuất nhập cảnh và người nước ngoài'),
  ('ADMIN', 'LAO_DONG_NUOC_NGOAI', 'Đi làm việc ở nước ngoài'),
  ('ADMIN', 'TRE_EM_BINH_DANG_GIOI', 'Trẻ em và bình đẳng giới'),
  ('ADMIN', 'DAN_TOC_TON_GIAO', 'Dân tộc, tín ngưỡng và tôn giáo'),
  ('ADMIN', 'AN_TOAN_THUC_PHAM', 'An toàn thực phẩm'),
  ('ADMIN', 'DUOC_HANH_NGHE_Y', 'Dược, mỹ phẩm và hành nghề y, dược'),
  ('ADMIN', 'CAN_BO_CONG_CHUC', 'Cán bộ, công chức, viên chức'),
  ('ADMIN', 'THI_DUA_KHEN_THUONG', 'Thi đua, khen thưởng'),
  ('ADMIN', 'HOI_QUY', 'Hội, quỹ và tổ chức phi chính phủ'),
  ('ADMIN', 'VAN_THU_LUU_TRU', 'Văn thư, lưu trữ'),
  ('ADMIN', 'KHCN_SHTT', 'Khoa học, công nghệ và sở hữu trí tuệ'),
  ('ADMIN', 'THONG_TIN_TRUYEN_THONG', 'Thông tin, truyền thông, viễn thông và bưu chính'),
  ('ADMIN', 'CONG_THUONG', 'Công thương và thương mại'),
  ('ADMIN', 'NGAN_HANG_BAO_HIEM', 'Ngân hàng, tín dụng và bảo hiểm thương mại'),
  ('ADMIN', 'TOA_AN_THI_HANH_AN', 'Tòa án và thi hành án dân sự'),
  ('ADMIN', 'TRO_GIUP_PHAP_LY', 'Trợ giúp pháp lý và bồi thường nhà nước'),
  ('LEGAL', 'VAN_BANG_CHUNG_CHI', 'Văn bằng, chứng chỉ'),
  ('LEGAL', 'Y_TE', 'Y tế và khám chữa bệnh'),
  ('LEGAL', 'NHA_O_XAY_DUNG', 'Nhà ở và xây dựng'),
  ('LEGAL', 'DOANH_NGHIEP', 'Doanh nghiệp và hộ kinh doanh'),
  ('LEGAL', 'HINH_SU', 'Hình sự và tố tụng'),
  ('LEGAL', 'XU_PHAT_HANH_CHINH', 'Xử phạt vi phạm hành chính'),
  ('LEGAL', 'KHIEU_NAI_TO_CAO', 'Khiếu nại, tố cáo và khiếu kiện'),
  ('LEGAL', 'NGUOI_CO_CONG', 'Người có công và trợ giúp xã hội'),
  ('LEGAL', 'TRE_EM', 'Trẻ em, người cao tuổi và người khuyết tật'),
  ('LEGAL', 'NGUOI_TIEU_DUNG', 'Bảo vệ người tiêu dùng'),
  ('LEGAL', 'AN_NINH_MANG_DU_LIEU', 'An ninh mạng và dữ liệu cá nhân'),
  ('LEGAL', 'MOI_TRUONG', 'Môi trường'),
  ('LEGAL', 'QUAN_SU', 'Nghĩa vụ quân sự'),
  ('SCAM', 'DEEPFAKE_AI', 'Giả giọng nói, hình ảnh bằng AI (deepfake)'),
  ('SCAM', 'LAY_LAI_TIEN', 'Giả hỗ trợ lấy lại tiền bị lừa'),
  ('SCAM', 'DU_LICH_VE', 'Đặt phòng, tour, vé máy bay giả'),
  ('SCAM', 'TU_THIEN', 'Kêu gọi từ thiện, quyên góp giả'),
  ('SCAM', 'SIM_THONG_TIN', 'Chiếm đoạt SIM và thông tin cá nhân'),
  ('SCAM', 'HOC_TAP_VAN_BANG', 'Lừa đảo học tập, du học, văn bằng giả'),
  ('SCAM', 'NHA_DAT', 'Lừa đảo mua bán, cho thuê nhà đất')
) AS v(domain_code, code, name)
JOIN domain d ON d.code = v.domain_code
WHERE NOT EXISTS (
  SELECT 1 FROM category c WHERE c.domain_id = d.id AND (c.code = v.code OR c.name = v.name)
);
-- ===== KẾT THÚC: cơ quan trung ương, cấp tỉnh, cấp xã =====

-- --- Danh mục 34 tỉnh/thành phố theo QĐ 19/2025/QĐ-TTg (từ 20) ---
-- [LẦN CHỈNH SỬA 2 - 2026-12-23] Nạp danh mục 34 tỉnh/thành phố (Quyết định 19/2025/QĐ-TTg) vào admin_unit
-- An toàn chạy lại nhiều lần trên Supabase SQL Editor (ON CONFLICT DO NOTHING)

INSERT INTO admin_unit (official_code, name, level, parent_id, valid_from, valid_to)
VALUES
  ('01', 'Thành phố Hà Nội', 'tinh', NULL, '2025-07-01', NULL),
  ('04', 'Tỉnh Cao Bằng', 'tinh', NULL, '2025-07-01', NULL),
  ('08', 'Tỉnh Tuyên Quang', 'tinh', NULL, '2025-07-01', NULL),
  ('11', 'Tỉnh Điện Biên', 'tinh', NULL, '2025-07-01', NULL),
  ('12', 'Tỉnh Lai Châu', 'tinh', NULL, '2025-07-01', NULL),
  ('14', 'Tỉnh Sơn La', 'tinh', NULL, '2025-07-01', NULL),
  ('15', 'Tỉnh Lào Cai', 'tinh', NULL, '2025-07-01', NULL),
  ('19', 'Tỉnh Thái Nguyên', 'tinh', NULL, '2025-07-01', NULL),
  ('20', 'Tỉnh Lạng Sơn', 'tinh', NULL, '2025-07-01', NULL),
  ('22', 'Tỉnh Quảng Ninh', 'tinh', NULL, '2025-07-01', NULL),
  ('24', 'Tỉnh Bắc Ninh', 'tinh', NULL, '2025-07-01', NULL),
  ('25', 'Tỉnh Phú Thọ', 'tinh', NULL, '2025-07-01', NULL),
  ('31', 'Thành phố Hải Phòng', 'tinh', NULL, '2025-07-01', NULL),
  ('33', 'Tỉnh Hưng Yên', 'tinh', NULL, '2025-07-01', NULL),
  ('37', 'Tỉnh Ninh Bình', 'tinh', NULL, '2025-07-01', NULL),
  ('38', 'Tỉnh Thanh Hóa', 'tinh', NULL, '2025-07-01', NULL),
  ('40', 'Tỉnh Nghệ An', 'tinh', NULL, '2025-07-01', NULL),
  ('42', 'Tỉnh Hà Tĩnh', 'tinh', NULL, '2025-07-01', NULL),
  ('44', 'Tỉnh Quảng Trị', 'tinh', NULL, '2025-07-01', NULL),
  ('46', 'Thành phố Huế', 'tinh', NULL, '2025-07-01', NULL),
  ('48', 'Thành phố Đà Nẵng', 'tinh', NULL, '2025-07-01', NULL),
  ('51', 'Tỉnh Quảng Ngãi', 'tinh', NULL, '2025-07-01', NULL),
  ('52', 'Tỉnh Gia Lai', 'tinh', NULL, '2025-07-01', NULL),
  ('56', 'Tỉnh Khánh Hòa', 'tinh', NULL, '2025-07-01', NULL),
  ('66', 'Tỉnh Đắk Lắk', 'tinh', NULL, '2025-07-01', NULL),
  ('68', 'Tỉnh Lâm Đồng', 'tinh', NULL, '2025-07-01', NULL),
  ('75', 'Tỉnh Đồng Nai', 'tinh', NULL, '2025-07-01', NULL),
  ('79', 'Thành phố Hồ Chí Minh', 'tinh', NULL, '2025-07-01', NULL),
  ('80', 'Tỉnh Tây Ninh', 'tinh', NULL, '2025-07-01', NULL),
  ('82', 'Tỉnh Đồng Tháp', 'tinh', NULL, '2025-07-01', NULL),
  ('86', 'Tỉnh Vĩnh Long', 'tinh', NULL, '2025-07-01', NULL),
  ('91', 'Tỉnh An Giang', 'tinh', NULL, '2025-07-01', NULL),
  ('92', 'Thành phố Cần Thơ', 'tinh', NULL, '2025-07-01', NULL),
  ('96', 'Tỉnh Cà Mau', 'tinh', NULL, '2025-07-01', NULL)
ON CONFLICT (official_code, valid_from) DO NOTHING;

-- --- Chuẩn hóa 5 vai trò (user, editor, reviewer, publisher, admin) & chuyển author -> editor (từ 27) ---
INSERT INTO role(role_code, role_name) VALUES
  ('user',      'Người dân'),
  ('editor',    'Biên tập viên'),
  ('reviewer',  'Người kiểm duyệt'),
  ('publisher', 'Người phê duyệt'),
  ('admin',     'Quản trị viên')
ON CONFLICT (role_code) DO UPDATE SET role_name = EXCLUDED.role_name;

-- Danh dau vai tro cu 'author' la da gop (khong xoa cung de bao toan tham chieu lich su)
UPDATE role
SET role_name = 'Tác giả (đã gộp vào Biên tập viên)'
WHERE role_code = 'author';

-- 2. Chuyen toan bo user_role tu 'author' sang 'editor'
DO $$
DECLARE
  v_author_id BIGINT;
  v_editor_id BIGINT;
  v_migrated  INT := 0;
  v_removed   INT := 0;
BEGIN
  SELECT id INTO v_author_id FROM role WHERE role_code = 'author';
  SELECT id INTO v_editor_id FROM role WHERE role_code = 'editor';

  IF v_author_id IS NOT NULL AND v_editor_id IS NOT NULL THEN
    -- Cap quyen 'editor' cho moi tai khoan dang co 'author' nhung chua co 'editor'
    INSERT INTO user_role(user_id, role_id, granted_at)
    SELECT ur.user_id, v_editor_id, COALESCE(ur.granted_at, NOW())
    FROM user_role ur
    WHERE ur.role_id = v_author_id
      AND NOT EXISTS (
        SELECT 1 FROM user_role ur2
        WHERE ur2.user_id = ur.user_id AND ur2.role_id = v_editor_id
      )
    ON CONFLICT DO NOTHING;
    GET DIAGNOSTICS v_migrated = ROW_COUNT;

    -- Go bo lien ket 'author' khoi user_role (giu nguyen cac vai tro khac)
    DELETE FROM user_role WHERE role_id = v_author_id;
    GET DIAGNOSTICS v_removed = ROW_COUNT;

    RAISE NOTICE 'M27_FIVE_ROLES: da chuyen % tai khoan author -> editor, go bo % lien ket author cu.', v_migrated, v_removed;
  END IF;
END $$;

-- --- Cấp quyền Quản trị cao nhất cho gocdansinh@gmail.com (từ 13 & 17) ---
-- [LẦN CHỈNH SỬA 1 - 2026-12-20] Đã kiểm chứng an toàn chạy lại nhiều lần trên Supabase
-- Đảm bảo vai trò admin tồn tại và cấp quyền quản trị cho tài khoản gocdansinh@gmail.com (sau khi đã đăng ký qua register.html)
INSERT INTO role (role_code, role_name)
VALUES ('admin', 'Quản trị viên hệ thống')
ON CONFLICT (role_code) DO NOTHING;

INSERT INTO user_role (user_id, role_id, granted_at)
SELECT u.id, r.id, NOW()
FROM app_user u
JOIN role r ON r.role_code IN ('admin', 'author', 'editor', 'reviewer', 'publisher')
WHERE LOWER(u.email) = LOWER('gocdansinh@gmail.com')
ON CONFLICT (user_id, role_id) DO NOTHING;

-- Quản trị cao nhất chỉ giữ vai trò admin (gỡ author/editor/reviewer/publisher thừa).
-- Quản trị cao nhất chỉ giữ vai trò admin. Chỉ gỡ khi tài khoản đó đã có admin (tránh mất quyền).
DELETE FROM user_role ur
USING app_user u, role r
WHERE ur.user_id = u.id AND ur.role_id = r.id
  AND LOWER(u.email) = LOWER('gocdansinh@gmail.com')
  AND r.role_code IN ('author', 'editor', 'reviewer', 'publisher')
  AND EXISTS (
    SELECT 1 FROM user_role ur2 JOIN role r2 ON r2.id = ur2.role_id AND r2.role_code = 'admin'
    WHERE ur2.user_id = u.id
  );
