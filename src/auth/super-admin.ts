import type { Identity } from './auth.service';

// Tài khoản Quản trị cao nhất: duy nhất được xem và đổi phân quyền, quản lý hệ thống.
// Đổi bằng biến môi trường SUPER_ADMIN_EMAIL; mặc định là tài khoản quản trị của dự án.
const DEFAULT_SUPER_ADMIN_EMAIL = 'gocdansinh@gmail.com';

export function superAdminEmail(): string {
  return (process.env.SUPER_ADMIN_EMAIL || DEFAULT_SUPER_ADMIN_EMAIL).trim().toLowerCase();
}

// Phải có vai trò admin trong CSDL VÀ đúng email cấu hình. Có admin mà sai email vẫn không được.
export function isSuperAdmin(actor: Pick<Identity, 'email' | 'roles'> | null | undefined): boolean {
  if (!actor) return false;
  return (actor.roles ?? []).includes('admin')
    && String(actor.email ?? '').trim().toLowerCase() === superAdminEmail();
}
