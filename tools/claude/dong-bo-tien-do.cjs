#!/usr/bin/env node
/*
 * Giữ CLAUDE.md khớp với mã nguồn, dùng chung cho Claude Code trên máy và trên web.
 * Được gọi từ .claude/settings.json:
 *   start: đầu phiên, in ra những thay đổi mà CLAUDE.md chưa ghi (Claude đọc được).
 *   stop : cuối mỗi lượt, nếu có tệp đổi mà CLAUDE.md chưa đổi thì nhắc Claude một lần.
 * Chỉ đọc git, không commit, không push, không sửa tệp nào của dự án.
 * Trạng thái từng phiên lưu trong thư mục .git nên không lọt vào kho mã.
 * Gặp lỗi thì bỏ qua, không làm kẹt phiên làm việc.
 */
'use strict';
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const NOTE = 'CLAUDE.md';
const ROOT = process.env.CLAUDE_PROJECT_DIR || path.resolve(__dirname, '..', '..');
const MAX_LIST = 15;

function git(args, { input, timeout = 10_000 } = {}) {
  return execFileSync('git', ['-c', 'core.quotepath=off', ...args], {
    cwd: ROOT, input, timeout, encoding: 'utf8', windowsHide: true,
    maxBuffer: 32 * 1024 * 1024,
    stdio: ['pipe', 'pipe', 'ignore'],
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never', GIT_OPTIONAL_LOCKS: '0' },
  });
}
function tryGit(args, options) {
  try { return git(args, options); } catch { return null; }
}
const splitZ = (text) => (text || '').split('\0').filter(Boolean);
const isTemp = (file) => path.posix.basename(file).startsWith('~$');

function readInput() {
  if (process.stdin.isTTY) return {};
  try { return JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch { return {}; }
}

function dirtyFiles() {
  return splitZ(git(['status', '--porcelain=v1', '-z', '-uall', '--no-renames']))
    .map((row) => row.slice(3)).filter((file) => !isTemp(file));
}

/** Mã băm nội dung hiện tại của từng tệp; tệp đã xóa có giá trị null. */
function currentHashes(files) {
  const out = {};
  const existing = [];
  for (const file of files) {
    out[file] = null;
    try { if (fs.statSync(path.join(ROOT, file)).isFile()) existing.push(file); } catch { /* đã xóa */ }
  }
  if (existing.length) {
    const hashes = git(['hash-object', '--stdin-paths'], { input: existing.join('\n') + '\n' }).trim().split('\n');
    existing.forEach((file, i) => { out[file] = hashes[i].trim(); });
  }
  return out;
}

function statePath(sessionId) {
  const dir = path.resolve(ROOT, git(['rev-parse', '--git-dir']).trim(), 'claude-tien-do');
  fs.mkdirSync(dir, { recursive: true });
  const safe = String(sessionId || 'mac-dinh').replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 80);
  return path.join(dir, `${safe}.json`);
}
function loadState(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}
function createState(file) {
  // Dọn trạng thái của các phiên cũ hơn 30 ngày.
  const dir = path.dirname(file);
  for (const name of fs.readdirSync(dir)) {
    const old = path.join(dir, name);
    if (Date.now() - fs.statSync(old).mtimeMs > 30 * 86_400_000) fs.rmSync(old, { force: true });
  }
  const state = { base: git(['rev-parse', 'HEAD']).trim(), seen: currentHashes(dirtyFiles()) };
  fs.writeFileSync(file, JSON.stringify(state));
  return state;
}

function list(items) {
  const shown = items.slice(0, MAX_LIST).map((item) => `- ${item}`);
  if (items.length > MAX_LIST) shown.push(`- ... và ${items.length - MAX_LIST} mục khác`);
  return shown.join('\n');
}

function start(input) {
  const fetched = tryGit(['fetch', '--quiet'], { timeout: 15_000 }) !== null;
  const stateFile = statePath(input.session_id);
  if (!loadState(stateFile)) createState(stateFile);

  const lines = ['[Tự kiểm tiến độ dự án]'];
  const branch = (tryGit(['rev-parse', '--abbrev-ref', 'HEAD']) || '').trim();
  const head = (tryGit(['log', '-1', '--format=%h %cs %s']) || '').trim();
  lines.push(`Nhánh ${branch}, commit mới nhất: ${head}`);

  if (!fetched) lines.push('Không kết nối được GitHub, có thể chưa thấy thay đổi mới nhất.');
  const count = tryGit(['rev-list', '--left-right', '--count', 'HEAD...origin/main']);
  if (count) {
    const [ahead, behind] = count.trim().split(/\s+/).map(Number);
    if (behind) lines.push(`CHÚ Ý: GitHub (origin/main) có ${behind} commit mới hơn bản này. Báo người dùng và lấy về trước khi sửa mã; ${NOTE} đang đọc có thể đã cũ.`);
    if (ahead) lines.push(`Có ${ahead} commit chưa nằm trên origin/main. Phiên làm việc ở nơi khác chưa thấy các commit này.`);
  }

  const lastNote = (tryGit(['log', '-1', '--format=%H', '--', NOTE]) || '').trim();
  if (lastNote) {
    const commits = (tryGit(['log', '--no-merges', '--format=%h %cs %s', `${lastNote}..HEAD`, '--', '.', `:(exclude)${NOTE}`]) || '')
      .split('\n').filter(Boolean);
    if (commits.length) {
      lines.push(`${NOTE} CHƯA ghi ${commits.length} commit sau đây. Tin mã nguồn hơn bảng tiến độ; kiểm lại rồi cập nhật ${NOTE}:`, list(commits));
    } else {
      lines.push(`${NOTE} đã được cập nhật sau mọi commit hiện có.`);
    }
  }
  const dirty = dirtyFiles();
  if (dirty.length) lines.push('Tệp đang sửa dở, chưa commit:', list(dirty));
  process.stdout.write(lines.join('\n') + '\n');
}

function stop(input) {
  if (input.stop_hook_active) return; // Đã nhắc trong lượt này, không lặp lại.
  const stateFile = statePath(input.session_id);
  const state = loadState(stateFile);
  if (!state) { createState(stateFile); return; } // Phiên mở trước khi có kịch bản.

  const committed = splitZ(tryGit(['diff', '--name-only', '--no-renames', '-z', state.base, 'HEAD']));
  const candidates = [...new Set([...committed, ...dirtyFiles(), ...Object.keys(state.seen)])].filter((file) => !isTemp(file));
  if (!candidates.length) return;

  const now = currentHashes(candidates);
  const before = (file) => (file in state.seen
    ? state.seen[file]
    : (tryGit(['rev-parse', '--verify', '--quiet', `${state.base}:${file}`]) || '').trim() || null);
  const changed = candidates.filter((file) => now[file] !== before(file));
  if (!changed.length) return;

  for (const file of changed) state.seen[file] = now[file];
  fs.writeFileSync(stateFile, JSON.stringify(state));
  if (changed.includes(NOTE)) return;

  process.stdout.write(JSON.stringify({
    decision: 'block',
    reason: [
      `Lượt này có ${changed.length} tệp thay đổi nhưng ${NOTE} chưa cập nhật:`,
      list(changed),
      `Nếu thay đổi ảnh hưởng tiến độ, lỗi đang mở, quyết định hay kiến trúc: sửa đúng mục liên quan trong ${NOTE} (mục 5 tiến độ, mục 6 trang quản trị, mục 7 quyết định) và đổi ngày ở đầu tệp.`,
      'Chỉ ghi điều đã kiểm chứng; phân biệt "đã có mã", "đã kiểm thử", "đã chạy trên web thật". Kho mã công khai: không ghi tên người, email, mật khẩu, chi tiết lỗ hổng.',
      `Nếu mã đã được commit trong lượt này thì commit cả ${NOTE}. Không tự commit hay push khi người dùng chưa yêu cầu.`,
      'Nếu thay đổi không đáng ghi (sửa chính tả, tệp tạm) thì không cần sửa, chỉ kết thúc lượt.',
    ].join('\n'),
  }));
}

try {
  const mode = process.argv[2];
  const input = readInput();
  if (mode === 'start') start(input);
  else if (mode === 'stop') stop(input);
} catch (error) {
  process.stderr.write(`dong-bo-tien-do: bỏ qua (${error.message.split('\n')[0]})\n`);
}
process.exitCode = 0;
