/**
 * resetBusinessData.js — Xóa dữ liệu nghiệp vụ phát sinh theo reset_business_data.sql
 *
 * Mặc định là DRY-RUN: chỉ đếm và in kế hoạch, không sửa gì.
 * Chỉ xóa thật khi có cờ --yes (bắt buộc), và luôn chặn khi NODE_ENV=production.
 *
 * Cờ hỗ trợ:
 *   --yes           xóa thật
 *   --backup        chạy pg_dump -Fc trước khi xóa (lưu ở backend/db/backups/)
 *   --purge-media   xóa toàn bộ tệp trong UPLOAD_DIR (giữ .gitkeep)
 *   --dry-run       in kế hoạch (mặc định)
 *   --help          in hướng dẫn
 *
 * Ví dụ:
 *   npm run db:reset:data
 *   npm run db:reset:data -- --backup --purge-media --yes
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const env = require('../../src/config/env');
const db = require('../../src/config/db');

const SQL_PATH = path.join(__dirname, 'reset_business_data.sql');
const BACKUP_DIR = path.resolve(__dirname, '../backups');
const FLAGS = new Set(process.argv.slice(2).filter((a) => a.startsWith('--')));

/** 5 bảng tĩnh tuyệt đối — tuyệt đối không được nằm trong danh sách xóa. */
const KEEP_TABLES = ['tinh', 'xa', 'trangthaiduyet', 'trangthaidon', 'phuongthucthanhtoan'];

const HELP = `
Xóa dữ liệu nghiệp vụ phát sinh (giữ dữ liệu tĩnh, danh mục và tài khoản).

  npm run db:reset:data                                    dry-run, chỉ in kế hoạch
  npm run db:reset:data -- --backup --purge-media --yes    xóa thật

Cờ:
  --yes           bắt buộc để xóa thật
  --backup        pg_dump -Fc trước khi xóa (lưu backend/db/backups/); dùng được cả ở dry-run
  --purge-media   xóa tệp trong thư mục upload (giữ .gitkeep)
  --help          in hướng dẫn này
`;

const sanitize = (text) => String(text || '').split(env.DATABASE_URL).join('***');

function readTargets() {
  const sql = fs.readFileSync(SQL_PATH, 'utf8');
  const targets = [...sql.matchAll(/^DELETE FROM ([a-z0-9_]+);/gm)].map((m) => m[1]);
  if (!targets.length) throw new Error('Không tìm thấy câu DELETE nào trong reset_business_data.sql');
  const dup = targets.filter((t, i) => targets.indexOf(t) !== i);
  if (dup.length) throw new Error('Bảng bị lặp trong file SQL: ' + [...new Set(dup)].join(', '));
  const forbidden = targets.filter((t) => KEEP_TABLES.includes(t));
  if (forbidden.length) throw new Error('File SQL chứa bảng tĩnh bị cấm xóa: ' + forbidden.join(', '));
  return { sql, targets };
}

async function listTables() {
  const { rows } = await db.query(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
     ORDER BY table_name`
  );
  return rows.map((r) => r.table_name);
}

async function countOf(table) {
  const { rows } = await db.query(`SELECT COUNT(*)::int AS c FROM ${table}`);
  return rows[0].c;
}

async function countAll(tables) {
  const map = new Map();
  for (const t of tables) map.set(t, await countOf(t));
  return map;
}

function asciiTempDir() {
  const candidates = [os.tmpdir(), 'C:/Windows/Temp', 'C:/Temp'];
  for (const dir of candidates) {
    if (!dir || /[^\x00-\x7F]/.test(dir)) continue;
    try {
      fs.mkdirSync(dir, { recursive: true });
      fs.accessSync(dir, fs.constants.W_OK);
      return dir;
    } catch {
      /* thử thư mục kế tiếp */
    }
  }
  return null;
}

/**
 * pg_dump trên Windows không mở được đường dẫn có dấu tiếng Việt,
 * nên ghi ra thư mục tạm không dấu rồi Node copy sang db/backups/.
 */
function runBackup() {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const file = path.join(BACKUP_DIR, `truoc-reset-${stamp}.dump`);
  const tmpDir = asciiTempDir();
  if (!tmpDir) throw new Error('Không tìm được thư mục tạm không dấu để pg_dump ghi file backup');
  const tmpFile = path.join(tmpDir, `pgdump-${stamp}.dump`);
  const candidates = [
    process.env.PG_DUMP_PATH,
    'pg_dump',
    'C:/Program Files/PostgreSQL/18/bin/pg_dump.exe',
    'C:/Program Files/PostgreSQL/17/bin/pg_dump.exe',
    'C:/Program Files/PostgreSQL/16/bin/pg_dump.exe',
    'C:/Program Files/PostgreSQL/15/bin/pg_dump.exe',
  ].filter(Boolean);
  const errors = [];
  for (const bin of candidates) {
    const res = spawnSync(bin, ['-Fc', '-f', tmpFile, env.DATABASE_URL], {
      encoding: 'utf8',
      timeout: 300000,
      stdio: ['ignore', 'ignore', 'pipe'],
    });
    if (res.error) {
      errors.push(`${bin}: ${res.error.code || res.error.message}`);
      continue;
    }
    if (res.status !== 0) {
      errors.push(`${bin}: ${sanitize((res.stderr || '').trim()) || 'mã thoát ' + res.status}`);
      continue;
    }
    if (!fs.existsSync(tmpFile) || fs.statSync(tmpFile).size === 0) {
      errors.push(`${bin}: file backup rỗng`);
      continue;
    }
    fs.copyFileSync(tmpFile, file);
    fs.unlinkSync(tmpFile);
    return { file, size: fs.statSync(file).size };
  }
  try {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  } catch {
    /* bỏ qua */
  }
  throw new Error(
    'Không tạo được bản sao lưu bằng pg_dump. Đặt PG_DUMP_PATH hoặc thêm PostgreSQL/bin vào PATH.\n' +
      errors.join('\n')
  );
}

function purgeMedia(root) {
  let removed = 0;
  let bytes = 0;
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        try {
          if (!fs.readdirSync(full).length) fs.rmdirSync(full);
        } catch {
          /* thư mục đang dùng thì bỏ qua */
        }
      } else if (entry.name !== '.gitkeep') {
        bytes += fs.statSync(full).size;
        fs.unlinkSync(full);
        removed += 1;
      }
    }
  };
  if (fs.existsSync(root)) walk(root);
  return { removed, bytes };
}

async function main() {
  if (FLAGS.has('--help')) {
    console.log(HELP);
    return 0;
  }

  const { sql, targets } = readTargets();
  const tables = await listTables();
  const unknown = targets.filter((t) => !tables.includes(t));
  if (unknown.length) throw new Error('Bảng không tồn tại trong CSDL: ' + unknown.join(', '));

  const before = await countAll(tables);
  const totalBefore = [...before.values()].reduce((s, n) => s + n, 0);
  const deleteTotal = targets.reduce((s, t) => s + before.get(t), 0);

  console.log('Nguồn: ' + path.relative(process.cwd(), SQL_PATH));
  console.log(`Bảng xóa: ${targets.length} · dòng xóa: ${deleteTotal} · tổng dòng hiện có: ${totalBefore}`);
  console.log('');
  console.log('Bảng có dữ liệu sẽ xóa:');
  const nonEmpty = targets.filter((t) => before.get(t) > 0).sort((a, b) => before.get(b) - before.get(a));
  if (!nonEmpty.length) console.log('  (không có bảng nào còn dữ liệu)');
  for (const t of nonEmpty) console.log(`  ${String(before.get(t)).padStart(5)}  ${t}`);
  console.log(`  ${String(deleteTotal).padStart(5)}  TỔNG CỘNG`);
  console.log('');
  console.log('Giữ lại (không nằm trong file SQL): ' + (tables.length - targets.length) + ' bảng · ' +
    (totalBefore - deleteTotal) + ' dòng, trong đó:');
  for (const t of KEEP_TABLES) console.log(`  ${String(before.get(t)).padStart(5)}  ${t}`);
  console.log('');

  if (FLAGS.has('--backup')) {
    const backup = runBackup();
    console.log(`[BACKUP] ${path.relative(process.cwd(), backup.file)} (${(backup.size / 1024 / 1024).toFixed(2)} MB)`);
  } else {
    console.log('[BACKUP] bỏ qua (thêm --backup nếu cần bản sao lưu)');
  }

  if (!FLAGS.has('--yes')) {
    console.log('[DRY-RUN] Chưa xóa gì. Thêm --yes để thực thi (nên kèm --backup --purge-media).');
    return 0;
  }

  if (env.NODE_ENV === 'production') {
    console.log('[CHẶN] NODE_ENV=production — từ chối xóa dữ liệu. Đổi môi trường hoặc chạy tay có kiểm soát.');
    return 1;
  }

  const client = await db.connect();
  try {
    await client.query('BEGIN');
    await client.query(sql.replace(/^\s*(BEGIN|COMMIT|ROLLBACK)\s*;\s*$/gim, ''));
    const leftovers = [];
    for (const t of targets) {
      const { rows } = await client.query(`SELECT COUNT(*)::int AS c FROM ${t}`);
      if (rows[0].c !== 0) leftovers.push(`${t}=${rows[0].c}`);
    }
    if (leftovers.length) throw new Error('Còn dữ liệu sau khi xóa: ' + leftovers.join(', '));
    for (const t of KEEP_TABLES) {
      const { rows } = await client.query(`SELECT COUNT(*)::int AS c FROM ${t}`);
      if (rows[0].c !== before.get(t)) {
        throw new Error(`Bảng tĩnh ${t} bị thay đổi (${before.get(t)} -> ${rows[0].c}), đã rollback`);
      }
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  const after = await countAll(tables);
  const totalAfter = [...after.values()].reduce((s, n) => s + n, 0);
  const changed = targets.filter((t) => after.get(t) !== 0);
  if (changed.length) throw new Error('Kiểm tra sau commit thất bại: ' + changed.join(', '));

  console.log(`[XÓA XONG] ${deleteTotal} dòng / ${targets.length} bảng · còn lại ${totalAfter} dòng / ${tables.length} bảng`);

  if (FLAGS.has('--purge-media')) {
    const media = purgeMedia(env.UPLOAD_DIR);
    console.log(`[MEDIA] xóa ${media.removed} tệp (${(media.bytes / 1024 / 1024).toFixed(2)} MB) trong ${env.UPLOAD_DIR}`);
  } else {
    console.log('[MEDIA] bỏ qua (thêm --purge-media để dọn thư mục upload)');
  }

  console.log('Việc cần làm tiếp: KDL tạo lại khu dịch vụ → danh mục → khung giờ → chính sách phí hủy → sản phẩm → gửi duyệt.');
  return 0;
}

main()
  .then((code) => {
    process.exitCode = code;
  })
  .catch((err) => {
    console.error('[LỖI] ' + sanitize(err.message));
    process.exitCode = 1;
  })
  .finally(() => db.end());
