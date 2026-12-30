import { BadRequestException, ConflictException, HttpException, HttpStatus, Injectable, Optional, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes, randomInt, scrypt as rawScrypt, timingSafeEqual } from 'node:crypto';
import * as sql from '../database/db-types';
import { DatabaseService } from '../database/database.service';
import { MailService, OtpPurpose } from './mail.service';

const LIMIT_WINDOW = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const MAX_REGISTRATIONS = 5;
const SESSION_DAYS = 7;
const OTP_MAX_ATTEMPTS = 5;
const MAX_OTP_REQUESTS = 5;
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
  if (typeof value !== 'string' || value.length < 6 || value.length > 128)
    throw new BadRequestException('Mật khẩu cần từ 6 đến 128 ký tự');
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
export async function hashPassword(password: string): Promise<{ salt: Buffer; hash: Buffer }> {
  const valid = validPassword(password);
  const salt = randomBytes(32);
  const hash = await kdf(valid, salt);
  return { salt, hash };
}
function sha(token: string): Buffer { return createHash('sha256').update(token, 'utf8').digest(); }
function validOtp(value: unknown): string {
  const code = txt(value);
  if (!/^\d{6}$/.test(code)) throw new BadRequestException('Mã OTP phải gồm đúng 6 chữ số');
  return code;
}
function otpHash(email: string, purpose: OtpPurpose, code: string): Buffer {
  return sha(`${email}:${purpose}:${code}`);
}

export type Identity = { id: number; displayName: string; email: string; roles: string[] };
@Injectable()
export class AuthService {
  constructor(
    private readonly db: DatabaseService,
    @Optional() private readonly mail?: MailService,
  ) {}

  private async issueOtp(email: string, purpose: OtpPurpose): Promise<void> {
    const d = this.db.dialect;
    const cooldownSql = d.isPg
      ? `SELECT id FROM auth_email_otp WHERE email = @email AND purpose = @purpose AND consumed_at IS NULL AND created_at > NOW() - INTERVAL '60 seconds' ORDER BY id DESC LIMIT 1;`
      : `SELECT TOP 1 id FROM ${d.tbl('auth_email_otp')} WHERE email = @email AND purpose = @purpose AND consumed_at IS NULL AND created_at > DATEADD(SECOND, -60, SYSUTCDATETIME()) ORDER BY id DESC;`;
    const recent = await this.db.request()
      .input('email', sql.NVarChar(254), email)
      .input('purpose', sql.NVarChar(20), purpose)
      .query(cooldownSql);
    if (recent.recordset.length) {
      throw new HttpException('Vui lòng chờ 60 giây trước khi yêu cầu mã OTP mới.', HttpStatus.TOO_MANY_REQUESTS);
    }

    const otp = String(randomInt(100000, 1000000));
    const hash = otpHash(email, purpose, otp);
    await this.db.request()
      .input('email', sql.NVarChar(254), email)
      .input('purpose', sql.NVarChar(20), purpose)
      .query(`UPDATE ${d.tbl('auth_email_otp')} SET consumed_at = ${d.now} WHERE email = @email AND purpose = @purpose AND consumed_at IS NULL;`);

    const insertSql = d.isPg
      ? `INSERT INTO auth_email_otp (email, purpose, code_hash, expires_at) VALUES (@email, @purpose, @codeHash, NOW() + INTERVAL '10 minutes') RETURNING id;`
      : `INSERT INTO ${d.tbl('auth_email_otp')} (email, purpose, code_hash, expires_at) VALUES (@email, @purpose, @codeHash, DATEADD(MINUTE, 10, SYSUTCDATETIME())); SELECT CONVERT(BIGINT, SCOPE_IDENTITY()) AS id;`;
    const inserted = await this.db.request()
      .input('email', sql.NVarChar(254), email)
      .input('purpose', sql.NVarChar(20), purpose)
      .input('codeHash', sql.VarBinary(32), hash)
      .query(insertSql);
    const otpId = Number(inserted.recordset[0]?.id ?? 0);

    try {
      if (!this.mail) throw new Error('MailService unavailable');
      await this.mail.sendOtpEmail(email, otp, purpose);
    } catch (err) {
      if (otpId > 0) {
        await this.db.request()
          .input('id', sql.BigInt, otpId)
          .query(`UPDATE ${d.tbl('auth_email_otp')} SET consumed_at = ${d.now} WHERE id = @id AND consumed_at IS NULL;`);
      }
      throw err;
    }
  }

  private async verifyOtpRecord(email: string, purpose: OtpPurpose, otp: string): Promise<number> {
    const d = this.db.dialect;
    const latest = await this.db.request()
      .input('email', sql.NVarChar(254), email)
      .input('purpose', sql.NVarChar(20), purpose)
      .query(`
        SELECT ${d.top1Head} id, code_hash AS "codeHash", expires_at AS "expiresAt", attempts
        FROM ${d.tbl('auth_email_otp')}
        WHERE email = @email AND purpose = @purpose AND consumed_at IS NULL
        ORDER BY id DESC
        ${d.limit1Tail};
      `);
    const row = latest.recordset[0] as { id: number; codeHash: Buffer | string; expiresAt: Date | string; attempts: number } | undefined;
    if (!row) throw new BadRequestException('Bạn chưa yêu cầu mã OTP hoặc mã đã được sử dụng.');
    if (new Date(row.expiresAt).getTime() <= Date.now()) {
      throw new BadRequestException('Mã OTP đã hết hạn. Vui lòng yêu cầu mã mới.');
    }
    if (Number(row.attempts) >= OTP_MAX_ATTEMPTS) {
      throw new BadRequestException('Bạn đã nhập sai mã OTP quá số lần cho phép. Vui lòng yêu cầu mã mới.');
    }
    const expected = Buffer.isBuffer(row.codeHash) ? row.codeHash : Buffer.from(row.codeHash);
    const actual = otpHash(email, purpose, otp);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      await this.db.request()
        .input('id', sql.BigInt, Number(row.id))
        .query(`UPDATE ${d.tbl('auth_email_otp')} SET attempts = attempts + 1 WHERE id = @id;`);
      throw new BadRequestException('Mã OTP không đúng');
    }
    return Number(row.id);
  }

  async requestRegisterOtp(body: Record<string, unknown>, ip: string) {
    rate('otp-reg-ip:' + ip, MAX_OTP_REQUESTS);
    const email = validEmail(body.email);
    rate('otp-reg-email:' + email, MAX_OTP_REQUESTS);
    if (email.endsWith('@example.invalid')) throw new BadRequestException('Không thể đăng ký email mẫu');
    const d = this.db.dialect;
    const existing = await this.db.request()
      .input('email', sql.NVarChar(254), email)
      .query(`SELECT ${d.top1Head} id FROM ${d.tbl('app_user')} WHERE email = @email ${d.limit1Tail};`);
    if (!existing.recordset.length) {
      await this.issueOtp(email, 'register');
    }
    return { ok: true, message: 'Nếu email hợp lệ và chưa được đăng ký, mã OTP xác minh đã được gửi (hiệu lực 10 phút).' };
  }

  async requestForgotPasswordOtp(body: Record<string, unknown>, ip: string) {
    rate('otp-reset-ip:' + ip, MAX_OTP_REQUESTS);
    const email = validEmail(body.email);
    rate('otp-reset-email:' + email, MAX_OTP_REQUESTS);
    const d = this.db.dialect;
    const found = await this.db.request()
      .input('email', sql.NVarChar(254), email)
      .query(`SELECT ${d.top1Head} id, account_status AS "accountStatus" FROM ${d.tbl('app_user')} WHERE email = @email ${d.limit1Tail};`);
    const u = found.recordset[0] as { id: number; accountStatus: string } | undefined;
    if (u && u.accountStatus === 'active') {
      await this.issueOtp(email, 'reset_password');
    }
    return { ok: true, message: 'Nếu email tồn tại trong hệ thống, mã OTP đặt lại mật khẩu đã được gửi (hiệu lực 10 phút).' };
  }

  async resetPasswordWithOtp(body: Record<string, unknown>, ip: string) {
    rate('reset-ip:' + ip, MAX_ATTEMPTS);
    const email = validEmail(body.email);
    rate('reset-email:' + email, MAX_ATTEMPTS);
    const otp = validOtp(body.otp);
    const newPassword = validPassword(body.newPassword);
    if (newPassword !== body.confirmPassword) throw new BadRequestException('Mật khẩu xác nhận không khớp');

    const d = this.db.dialect;
    const found = await this.db.request()
      .input('email', sql.NVarChar(254), email)
      .query(`SELECT ${d.top1Head} id, account_status AS "accountStatus" FROM ${d.tbl('app_user')} WHERE email = @email ${d.limit1Tail};`);
    const user = found.recordset[0] as { id: number; accountStatus: string } | undefined;
    if (!user || user.accountStatus !== 'active') {
      throw new BadRequestException('Mã OTP không hợp lệ hoặc đã hết hạn.');
    }

    const otpId = await this.verifyOtpRecord(email, 'reset_password', otp);
    const salt = randomBytes(32);
    const hashed = await kdf(newPassword, salt);

    await this.db.transaction(async (req) => {
      const consumed = await req()
        .input('otpId', sql.BigInt, otpId)
        .query(`UPDATE ${d.tbl('auth_email_otp')} SET consumed_at = ${d.now} WHERE id = @otpId AND consumed_at IS NULL;`);
      if (!consumed.rowsAffected[0]) throw new BadRequestException('Mã OTP đã được sử dụng.');

      const upd = await req()
        .input('uid', sql.BigInt, Number(user.id))
        .input('salt', sql.VarBinary(32), salt)
        .input('hash', sql.VarBinary(64), hashed)
        .query(`UPDATE ${d.tbl('auth_credential')} SET password_salt = @salt, password_hash = @hash, updated_at = ${d.now} WHERE user_id = @uid;`);
      if (!upd.rowsAffected[0]) {
        await req()
          .input('uid', sql.BigInt, Number(user.id))
          .input('salt', sql.VarBinary(32), salt)
          .input('hash', sql.VarBinary(64), hashed)
          .query(`INSERT INTO ${d.tbl('auth_credential')} (user_id, password_salt, password_hash) VALUES (@uid, @salt, @hash);`);
      }

      await req()
        .input('uid', sql.BigInt, Number(user.id))
        .query(`UPDATE ${d.tbl('auth_session')} SET revoked_at = ${d.now} WHERE user_id = @uid AND revoked_at IS NULL;`);
    });

    return { ok: true, message: 'Đặt lại mật khẩu thành công. Hãy đăng nhập bằng mật khẩu mới.' };
  }

  async register(body: Record<string, unknown>, ip: string) {
    rate('register:' + ip, MAX_REGISTRATIONS);
    const name = txt(body.displayName);
    const email = validEmail(body.email);
    const password = validPassword(body.password);
    const otp = validOtp(body.otp);
    if (name.length < 2 || name.length > 180) throw new BadRequestException('Họ tên cần từ 2 đến 180 ký tự');
    if (password !== body.confirmPassword) throw new BadRequestException('Mật khẩu xác nhận không khớp');
    if (email.endsWith('@example.invalid')) throw new BadRequestException('Không thể đăng ký email mẫu');
    const otpId = await this.verifyOtpRecord(email, 'register', otp);
    const salt = randomBytes(32);
    const hashed = await kdf(password, salt);
    try {
      const d = this.db.dialect;
      const newId = await this.db.transaction(async (req) => {
        const consumed = await req()
          .input('otpId', sql.BigInt, otpId)
          .query(`UPDATE ${d.tbl('auth_email_otp')} SET consumed_at = ${d.now} WHERE id = @otpId AND consumed_at IS NULL;`);
        if (!consumed.rowsAffected[0]) throw new BadRequestException('Mã OTP đã được sử dụng.');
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
