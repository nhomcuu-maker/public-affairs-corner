'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..');

function loadTsModule(relPath, mocks = {}) {
  const fullPath = path.join(ROOT, relPath);
  const source = fs.readFileSync(fullPath, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
      experimentalDecorators: true,
      emitDecoratorMetadata: true,
    },
    fileName: fullPath,
  }).outputText;
  const mod = { exports: {} };
  const fn = new Function('require', 'module', 'exports', compiled);
  fn((id) => mocks[id] || require(id), mod, mod.exports);
  return mod.exports;
}

const { AuthService } = loadTsModule('src/auth/auth.service.ts', {
  '../database/db-types': {
    NVarChar: () => 'nvarchar',
    VarBinary: () => 'varbinary',
    BigInt: 'bigint',
  },
  '../database/database.service': { DatabaseService: class {} },
  './mail.service': { MailService: class {} },
});

function createMockDb() {
  let nextOtpId = 1;
  let nextUserId = 1;
  const users = [];
  const creds = [];
  const sessions = [];
  const otps = [];

  const exec = async (sqlText, params) => {
    const q = sqlText.replace(/\s+/g, ' ').trim();
    if (/FROM auth_email_otp WHERE .*created_at > NOW\(\)/i.test(q)) {
      const hit = otps.find(
        (o) =>
          o.email === params.email &&
          o.purpose === params.purpose &&
          !o.consumed_at &&
          o.created_at.getTime() > Date.now() - 60000,
      );
      return { recordset: hit ? [{ id: hit.id }] : [], rowsAffected: [0] };
    }
    if (/UPDATE auth_email_otp SET consumed_at = NOW\(\) WHERE email = @email/i.test(q)) {
      let n = 0;
      for (const o of otps) {
        if (o.email === params.email && o.purpose === params.purpose && !o.consumed_at) {
          o.consumed_at = new Date();
          n += 1;
        }
      }
      return { recordset: [], rowsAffected: [n] };
    }
    if (/INSERT INTO auth_email_otp/i.test(q)) {
      const row = {
        id: nextOtpId++,
        email: params.email,
        purpose: params.purpose,
        code_hash: params.codeHash,
        expires_at: new Date(Date.now() + 10 * 60 * 1000),
        attempts: 0,
        consumed_at: null,
        created_at: new Date(),
      };
      otps.push(row);
      return { recordset: [{ id: row.id }], rowsAffected: [1] };
    }
    if (/UPDATE auth_email_otp SET consumed_at = NOW\(\) WHERE id = @id/i.test(q)) {
      const row = otps.find((o) => o.id === params.id && !o.consumed_at);
      if (row) row.consumed_at = new Date();
      return { recordset: [], rowsAffected: [row ? 1 : 0] };
    }
    if (/UPDATE auth_email_otp SET consumed_at = NOW\(\) WHERE id = @otpId/i.test(q)) {
      const row = otps.find((o) => o.id === params.otpId && !o.consumed_at);
      if (!row) return { recordset: [], rowsAffected: [0] };
      row.consumed_at = new Date();
      return { recordset: [], rowsAffected: [1] };
    }
    if (/UPDATE auth_email_otp SET attempts = attempts \+ 1/i.test(q)) {
      const row = otps.find((o) => o.id === params.id);
      if (row) row.attempts += 1;
      return { recordset: [], rowsAffected: [row ? 1 : 0] };
    }
    if (/FROM auth_email_otp WHERE email = @email AND purpose = @purpose AND consumed_at IS NULL/i.test(q)) {
      const matches = otps
        .filter((o) => o.email === params.email && o.purpose === params.purpose && !o.consumed_at)
        .sort((a, b) => b.id - a.id);
      const top = matches[0];
      return {
        recordset: top
          ? [{ id: top.id, codeHash: top.code_hash, expiresAt: top.expires_at, attempts: top.attempts }]
          : [],
        rowsAffected: [0],
      };
    }
    if (/FROM app_user WHERE email = @email/i.test(q)) {
      const u = users.find((x) => x.email === params.email);
      return {
        recordset: u ? [{ id: u.id, accountStatus: u.account_status }] : [],
        rowsAffected: [0],
      };
    }
    if (/INSERT INTO app_user/i.test(q)) {
      const u = { id: nextUserId++, display_name: params.name, email: params.email, account_status: 'active' };
      users.push(u);
      return { recordset: [{ id: u.id }], rowsAffected: [1] };
    }
    if (/INSERT INTO auth_credential/i.test(q)) {
      creds.push({ user_id: params.newId ?? params.uid, salt: params.salt, hash: params.hash });
      return { recordset: [], rowsAffected: [1] };
    }
    if (/UPDATE auth_credential SET password_salt/i.test(q)) {
      const c = creds.find((x) => x.user_id === params.uid);
      if (!c) return { recordset: [], rowsAffected: [0] };
      c.salt = params.salt;
      c.hash = params.hash;
      return { recordset: [], rowsAffected: [1] };
    }
    if (/UPDATE auth_session SET revoked_at/i.test(q)) {
      let n = 0;
      for (const s of sessions) {
        if (s.user_id === params.uid && !s.revoked_at) {
          s.revoked_at = new Date();
          n += 1;
        }
      }
      return { recordset: [], rowsAffected: [n] };
    }
    throw new Error('Unhandled mock SQL: ' + q);
  };

  const makeReq = () => {
    const params = {};
    return {
      input(name, _type, val) {
        params[name] = val;
        return this;
      },
      query(sqlText) {
        return exec(sqlText, params);
      },
    };
  };

  return {
    users,
    creds,
    sessions,
    otps,
    dialect: {
      isPg: true,
      now: 'NOW()',
      top1Head: '',
      limit1Tail: 'LIMIT 1',
      tbl: (n) => n,
    },
    request: makeReq,
    transaction: (fn) => fn(makeReq),
  };
}

async function run() {
  const db = createMockDb();
  const sent = [];
  const mail = {
    sendOtpEmail: async (to, otp, purpose) => {
      sent.push({ to, otp, purpose });
    },
  };
  const auth = new AuthService(db, mail);

  // 1. Request OTP for registration
  const r1 = await auth.requestRegisterOtp({ email: 'citizen@example.com' }, '127.0.0.1');
  assert.equal(r1.ok, true);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].purpose, 'register');
  assert.match(sent[0].otp, /^\d{6}$/);

  // 2. Wrong OTP fails
  await assert.rejects(
    () =>
      auth.register(
        {
          displayName: 'Nguyen Van A',
          email: 'citizen@example.com',
          otp: '000000',
          password: 'StrongPassword123!',
          confirmPassword: 'StrongPassword123!',
        },
        '127.0.0.1',
      ),
    /Mã OTP không đúng/,
  );

  // 3. Valid OTP registers user and consumes OTP
  const r2 = await auth.register(
    {
      displayName: 'Nguyen Van A',
      email: 'citizen@example.com',
      otp: sent[0].otp,
      password: 'StrongPassword123!',
      confirmPassword: 'StrongPassword123!',
    },
    '127.0.0.1',
  );
  assert.equal(r2.ok, true);
  assert.equal(db.users.length, 1);
  assert.ok(db.otps[0].consumed_at);

  // 4. Forgot password for unknown email returns generic ok without sending mail
  const r3 = await auth.requestForgotPasswordOtp({ email: 'missing@example.com' }, '127.0.0.1');
  assert.equal(r3.ok, true);
  assert.equal(sent.length, 1);

  // 5. Forgot password for existing user sends OTP, resets password & revokes sessions
  db.sessions.push({ user_id: db.users[0].id, revoked_at: null });
  const oldHash = db.creds[0].hash;
  const r4 = await auth.requestForgotPasswordOtp({ email: 'citizen@example.com' }, '127.0.0.1');
  assert.equal(r4.ok, true);
  assert.equal(sent.length, 2);
  assert.equal(sent[1].purpose, 'reset_password');

  const r5 = await auth.resetPasswordWithOtp(
    {
      email: 'citizen@example.com',
      otp: sent[1].otp,
      newPassword: 'NewStrongPassword123!',
      confirmPassword: 'NewStrongPassword123!',
    },
    '127.0.0.1',
  );
  assert.equal(r5.ok, true);
  assert.notEqual(db.creds[0].hash, oldHash);
  assert.ok(db.sessions[0].revoked_at);

  console.log('AUTH EMAIL OTP UNIT TESTS: 5/5 PASS');
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exitCode = 1;
});
