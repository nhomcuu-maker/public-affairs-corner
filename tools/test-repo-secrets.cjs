'use strict';
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const files = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' })
  .split(/\r?\n/)
  .filter(Boolean)
  .filter((f) => !/\.(?:png|jpg|jpeg|webp|gif|svg|pdf|docx|xlsx|ico|woff2?)$/i.test(f));

const ALLOWED_EMAILS = new Set([
  'gocdansinh@gmail.com',
  'thongtinchinhphu@chinhphu.vn',
  'an.nguyen@example.com',
  'binh.tran@example.com',
  'user.test@gmail.com',
]);

const SECRET_RULES = [
  { name: 'postgres-uri-with-password', re: /postgres(?:ql)?:\/\/(?!u:p@host)[^:\s]+:[^@\s${}<>]+@[^/\s]+/i },
  { name: 'api-key-sk', re: /\bsk-(?:proj-|live-)?[A-Za-z0-9_-]{24,}\b/ },
  { name: 'google-api-key', re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { name: 'private-key-pem', re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
];

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const findings = [];

for (const rel of files) {
  if (rel === 'tools/test-repo-secrets.cjs') continue;
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) continue;
  const stat = fs.statSync(full);
  if (stat.size > 2 * 1024 * 1024) continue;
  const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);

  lines.forEach((line, idx) => {
    for (const rule of SECRET_RULES) {
      if (rule.re.test(line)) {
        findings.push(`${rel}:${idx + 1} [${rule.name}]`);
      }
    }
    const emails = line.match(EMAIL_RE) || [];
    for (const em of emails) {
      const lower = em.toLowerCase();
      if (ALLOWED_EMAILS.has(lower)) continue;
      if (/@(?:gocdansinh\.local|example\.(?:com|org)|local\.test|chinhphu\.vn|congbao\.chinhphu\.vn|yourdomain\.com)$/.test(lower)) continue;
      if (/^(?:noreply|no-reply|support|admin|user|test|demo|mailer|postmaster)@/.test(lower)) continue;
      if (lower.endsWith('@gmail.com') || lower.endsWith('@yahoo.com') || lower.endsWith('@outlook.com')) {
        findings.push(`${rel}:${idx + 1} [personal-email]`);
      }
    }
  });
}

if (findings.length) {
  console.error('SECRET/EMAIL SCAN FAILED:');
  for (const f of findings) console.error(' -', f);
  process.exit(1);
}

console.log(`PASS REPO SECRET & EMAIL SCAN: ${files.length} tracked files checked, 0 leaks.`);
