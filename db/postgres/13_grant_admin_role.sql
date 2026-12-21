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
