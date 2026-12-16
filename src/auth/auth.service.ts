import { BadRequestException, ConflictException, HttpException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes, scrypt as rawScrypt, timingSafeEqual } from 'node:crypto';
import * as sql from '../database/db-types';
import { DatabaseService } from '../database/database.service';

const LIMIT_WINDOW = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const MAX_REGISTRATIONS = 5;
const SESSION_DAYS = 7;
const hits = new Map<string, { count: number; reset: number }>();
const fakeSalt = Buffer.alloc(32, 1);
const fakeHash = Buffer.alloc(64, 2);

function rate(key: string, max: number): void {
  const now = Date.now();
  if (hits.size > 2500) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  const record = hits.get(key);
  if (!record || record.reset < now) { hits.set(key, { count: 1, reset: now + LIMIT_WINDOW }); return; }
  record.count++;
  if (record.count > max) throw new HttpException('Bạn thao tác quá nhiều lần. Hãy thử lại sau 15 phút.', HttpStatus.TOO_MANY_REQUESTS);
}
function txt(value: unknown): string { return typeof value === 'string' ? value.trim() : ''; }
function validEmail(value: unknown): string {
  const email = txt(value).toLowerCase();
  if (email.length < 6 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new BadRequestException('Email không hợp lệ');
  return email;
}
function validPassword(value: unknown): string {
  if (typeof value !== 'string' || value.length < 12 || value.length > 128)
    throw new BadRequestException('Mật khẩu cần từ 12 đến 128 ký tự');
  return value;
}
async function kdf(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    rawScrypt(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
}
function sha(token: string): Buffer { return createHash('sha256').update(token, 'utf8').digest(); }

export type Identity = { id: number; displayName: string; email: string; roles: string[] };
@Injectable()
export class AuthService {
  constructor(private readonly db: DatabaseService) {}

  async register(body: Record<string, unknown>, ip: string) {
    rate('register:' + ip, MAX_REGISTRATIONS);
    const name = txt(body.displayName);
    const email = validEmail(body.email);
    const password = validPassword(body.password);
    if (name.length < 2 || name.length > 180) throw new BadRequestException('Họ tên cần từ 2 đến 180 ký tự');
    if (password !== body.confirmPassword) throw new BadRequestException('Mật khẩu xác nhận không khớp');
    if (email.endsWith('@example.invalid')) throw new BadRequestException('Không thể đăng ký email mẫu');
    const salt = randomBytes(32);
    const hashed = await kdf(password, salt);
    try {
      const d = this.db.dialect;
      const newId = await this.db.transaction(async (req) => {
        let createdId: number;
        if (d.isPg) {
          const uRes = await req()
            .input('email', sql.NVarChar(254), email)
            .input('name', sql.NVarChar(180), name)
            .query(`
              INSERT INTO app_user (display_name, email, account_status, created_at)
              VALUES (@name, @email, 'active', NOW())
              RETURNING id;
            `);
          createdId = Number(uRes.recordset[0].id);
        } else {
          const uRes = await req()
            .input('email', sql.NVarChar(254), email)
            .input('name', sql.NVarChar(180), name)
            .query(`
              INSERT INTO ${d.tbl('app_user')} (display_name, email, account_status, created_at)
              VALUES (@name, @email, N'active', SYSUTCDATETIME());
              SELECT CONVERT(BIGINT, SCOPE_IDENTITY()) AS id;
            `);
          createdId = Number(uRes.recordset[0].id);
        }
        await req()
          .input('newId', sql.BigInt, createdId)
          .input('salt', sql.VarBinary(32), salt)
          .input('hash', sql.VarBinary(64), hashed)
          .query(`
            INSERT INTO ${d.tbl('auth_credential')} (user_id, password_salt, password_hash)
            VALUES (@newId, @salt, @hash);
          `);
        return createdId;
      });
      return { ok: true, id: newId, message: 'Đăng ký thành công. Hãy đăng nhập.' };
    } catch (err) {
      const e = err as { message?: string; code?: string };
      const message = String(e.message ?? '');
      if (e.code === '23505' || /2601|2627|23505|duplicate|unique/i.test(message))
        throw new ConflictException('Email đã được đăng ký');
      throw err;
    }
  }

  async login(body: Record<string, unknown>, ip: string): Promise<{ user: Identity; token: string }> {
    const email = validEmail(body.email);
    const password = validPassword(body.password);
    rate('login-ip:' + ip, MAX_ATTEMPTS);
    rate('login-email:' + email, MAX_ATTEMPTS);
    const d = this.db.dialect;
    const result = await this.db.request().input('email', sql.NVarChar(254), email).query(`
      SELECT ${d.top1Head} u.id, u.email, u.display_name AS "displayName", u.account_status AS "accountStatus",
             c.password_salt AS salt, c.password_hash AS hash
      FROM ${d.tbl('app_user')} u
      LEFT JOIN ${d.tbl('auth_credential')} c ON c.user_id = u.id
      WHERE u.email = @email
      ${d.limit1Tail};
    `);
    const found = result.recordset[0] as { id: number; email: string; displayName: string; accountStatus: string; salt: Buffer | null; hash: Buffer | string | null } | undefined;
    const computed = await kdf(password, found?.salt ?? fakeSalt);
    const rawHash = found?.hash;
    const expected: Buffer = rawHash ? (Buffer.isBuffer(rawHash) ? rawHash : Buffer.from(rawHash)) : fakeHash;
    if (!found || found.accountStatus !== 'active' || !found.salt ||
        expected.length !== computed.length || !timingSafeEqual(expected, computed)) {
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
    }
    const token = randomBytes(32).toString('hex');
    await this.db.request().input('token', sql.VarBinary(32), sha(token))
      .input('uid', sql.BigInt, found.id)
      .query(`INSERT INTO ${d.tbl('auth_session')} (token_hash, user_id, expires_at)
              VALUES (@token, @uid, ${d.intervalPlusDays(SESSION_DAYS)});`);
    return { token, user: await this.userProfile(found.id) };
  }

  async profile(token: string): Promise<Identity> {
    if (!/^[a-f0-9]{64}$/.test(token)) throw new UnauthorizedException('Bạn chưa đăng nhập');
    const d = this.db.dialect;
    const r = await this.db.request().input('token', sql.VarBinary(32), sha(token)).query(`
      SELECT ${d.top1Head} s.user_id AS id
      FROM ${d.tbl('auth_session')} s
      INNER JOIN ${d.tbl('app_user')} u ON u.id = s.user_id
      WHERE s.token_hash = @token AND s.revoked_at IS NULL AND s.expires_at > ${d.now}
        AND u.account_status = 'active'
      ${d.limit1Tail};
    `);
    if (!r.recordset.length) throw new UnauthorizedException('Phiên đăng nhập đã hết hạn');
    return this.userProfile(Number(r.recordset[0].id));
  }

  private async userProfile(id: number): Promise<Identity> {
    const d = this.db.dialect;
    const info = await this.db.request().input('id',sql.BigInt,id).query(`
      SELECT id, display_name AS "displayName", email FROM ${d.tbl('app_user')}
      WHERE id = @id AND account_status = 'active';
    `);
    if (!info.recordset.length) throw new UnauthorizedException();
    const roles = await this.db.request().input('id',sql.BigInt,id).query(`
      SELECT r.role_code AS "roleCode" FROM ${d.tbl('user_role')} ur
      JOIN ${d.tbl('role')} r ON r.id = ur.role_id WHERE ur.user_id = @id ORDER BY r.role_code;
    `);
    const u = info.recordset[0] as { id: number; displayName: string; email: string };
    return { ...u, roles: roles.recordset.map((x: Record<string, unknown>) => String(x.roleCode)) };
  }

  async logout(token: string): Promise<void> {
    if (!/^[a-f0-9]{64}$/.test(token)) return;
    const d = this.db.dialect;
    await this.db.request().input('token',sql.VarBinary(32),sha(token)).query(`
      UPDATE ${d.tbl('auth_session')} SET revoked_at = ${d.now}
      WHERE token_hash = @token AND revoked_at IS NULL;
    `);
  }
}
