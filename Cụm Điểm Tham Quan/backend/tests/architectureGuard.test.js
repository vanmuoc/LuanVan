process.env.NODE_ENV = 'test';

/**
 * RÀO CHẮN KIẾN TRÚC & CHỐNG BỊA SQL TỰ ĐỘNG CHO ĐA MÔ HÌNH (Multi-Model Guardrails)
 * Mọi AI Model tham gia Chặng 2 -> Chặng 6 bắt buộc chạy `npm test` PASS 100% file này.
 * CẤM SỬA HOẶC XÓA FILE NÀY.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const REPO_ROOT = path.resolve(__dirname, '../..');
const BE_SRC = path.resolve(__dirname, '../src');
const FE_SRC = path.resolve(__dirname, '../../frontend/src');
const SCHEMA_SQL_PATH = path.resolve(__dirname, '../db/migrations/001_init_schema.sql');

function walkCodeFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkCodeFiles(full));
    else if (/\.(js|jsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

function relPath(fullPath) {
  return path.relative(REPO_ROOT, fullPath).replace(/\\/g, '/');
}

function parseSchemaIdentifiers() {
  const raw = fs.readFileSync(SCHEMA_SQL_PATH, 'utf8');
  const clean = raw.replace(/--[^\n]*/g, '');
  const validTables = new Set();
  const validColumns = new Set();

  const tableRegex = /CREATE\s+TABLE\s+(\w+)\s*\(([\s\S]*?)\)\s*;/gi;
  let match;
  while ((match = tableRegex.exec(clean)) !== null) {
    const tableName = match[1].toLowerCase();
    validTables.add(tableName);
    const body = match[2];
    for (const rawLine of body.split(/\r?\n/)) {
      const line = rawLine.trim().replace(/,$/, '');
      if (!line) continue;
      if (/^(CONSTRAINT|PRIMARY\s+KEY|FOREIGN\s+KEY|UNIQUE|CHECK)\b/i.test(line)) continue;
      const colName = line.split(/\s+/)[0].toLowerCase();
      if (/^[a-z_][a-z0-9_]*$/.test(colName)) {
        validColumns.add(colName);
      }
    }
  }
  return { validTables, validColumns };
}

test('Guard 1: Trần số dòng nghiêm ngặt cho 8 tầng BE & FE (docs/08 §1)', () => {
  const LAYER_LIMITS = [
    [path.join(BE_SRC, 'routes'), 40],
    [path.join(BE_SRC, 'controllers'), 70],
    [path.join(BE_SRC, 'services'), 180],
    [path.join(BE_SRC, 'models'), 140],
    [path.join(FE_SRC, 'services'), 60],
    [path.join(FE_SRC, 'hooks'), 120],
    [path.join(FE_SRC, 'components'), 150],
    [path.join(FE_SRC, 'pages'), 300],
  ];

  const violations = [];
  for (const [dir, maxLines] of LAYER_LIMITS) {
    for (const file of walkCodeFiles(dir)) {
      const lineCount = fs.readFileSync(file, 'utf8').split(/\r?\n/).length;
      if (lineCount > maxLines) {
        violations.push(`${relPath(file)}: ${lineCount} dòng (vượt trần <= ${maxLines} dòng -> hãy tách helper/sub-component)`);
      }
    }
  }

  assert.equal(
    violations.length,
    0,
    `Phát hiện file vượt trần số dòng quy định tại docs/08 §1:\n  - ${violations.join('\n  - ')}`
  );
});

test('Guard 2: Ranh giới phụ thuộc 1 chiều & Cô lập Component giữa các Actor (docs/08 §2.1)', () => {
  // 1. BE routes: cấm import services, models, db
  for (const f of walkCodeFiles(path.join(BE_SRC, 'routes'))) {
    const c = fs.readFileSync(f, 'utf8');
    assert.ok(!/require\(['"].*services\//.test(c), `BE Route cấm import service: ${relPath(f)}`);
    assert.ok(!/require\(['"].*models\//.test(c), `BE Route cấm import model: ${relPath(f)}`);
    assert.ok(!/require\(['"].*config\/db/.test(c), `BE Route cấm import config/db: ${relPath(f)}`);
  }

  // 2. BE controllers: cấm import models, db, viết SQL
  for (const f of walkCodeFiles(path.join(BE_SRC, 'controllers'))) {
    const c = fs.readFileSync(f, 'utf8');
    assert.ok(!/require\(['"].*models\//.test(c), `BE Controller cấm import model: ${relPath(f)}`);
    assert.ok(!/require\(['"].*config\/db/.test(c), `BE Controller cấm import config/db: ${relPath(f)}`);
    assert.ok(!/\bSELECT\s+.+\s+FROM\b/i.test(c), `BE Controller cấm viết câu SQL trực tiếp: ${relPath(f)}`);
  }

  // 3. BE services: cấm import express hoặc gọi thẳng .query() (SQL phải nằm trong models/)
  for (const f of walkCodeFiles(path.join(BE_SRC, 'services'))) {
    const c = fs.readFileSync(f, 'utf8');
    assert.ok(!/require\(['"]express['"]\)/.test(c), `BE Service cấm import express: ${relPath(f)}`);
    assert.ok(!/\.(query)\s*\(/.test(c), `BE Service cấm gọi trực tiếp .query() (hãy đưa SQL vào tầng models/): ${relPath(f)}`);
  }

  // 4. BE models: cấm import services, controllers, AppError
  for (const f of walkCodeFiles(path.join(BE_SRC, 'models'))) {
    const c = fs.readFileSync(f, 'utf8');
    assert.ok(!/require\(['"].*services\//.test(c), `BE Model cấm import service: ${relPath(f)}`);
    assert.ok(!/require\(['"].*controllers\//.test(c), `BE Model cấm import controller: ${relPath(f)}`);
    assert.ok(!/AppError/.test(c), `BE Model cấm ném AppError (ném ở Service/Validator): ${relPath(f)}`);
  }

  // 5. FE pages: cấm gọi thẳng axiosClient hoặc services/*
  for (const f of walkCodeFiles(path.join(FE_SRC, 'pages'))) {
    const c = fs.readFileSync(f, 'utf8');
    assert.ok(!/axiosClient/.test(c), `FE Page cấm import axiosClient: ${relPath(f)}`);
    assert.ok(!/from\s+['"].*services\//.test(c), `FE Page cấm import service trực tiếp (phải qua hook): ${relPath(f)}`);
  }

  // 6. FE hooks: chỉ dùng đuôi .js (cấm JSX) và cấm gọi thẳng axiosClient
  for (const f of walkCodeFiles(path.join(FE_SRC, 'hooks'))) {
    assert.ok(f.endsWith('.js'), `FE Hook phải là file .js thuần (không chứa JSX): ${relPath(f)}`);
    const c = fs.readFileSync(f, 'utf8');
    assert.ok(!/axiosClient/.test(c), `FE Hook cấm gọi thẳng axiosClient (phải qua FE service): ${relPath(f)}`);
  }

  // 7. FE services: cấm import react hoặc localStorage
  for (const f of walkCodeFiles(path.join(FE_SRC, 'services'))) {
    const c = fs.readFileSync(f, 'utf8');
    assert.ok(!/from\s+['"]react['"]/.test(c), `FE Service cấm import react: ${relPath(f)}`);
    assert.ok(!/localStorage/.test(c), `FE Service cấm đọc/ghi localStorage: ${relPath(f)}`);
  }

  // 8. FE components: cấm axiosClient/services, và cấm import chéo component giữa kh / kdl / san
  const actors = ['kh', 'kdl', 'san'];
  for (const f of walkCodeFiles(path.join(FE_SRC, 'components'))) {
    const c = fs.readFileSync(f, 'utf8');
    const rel = relPath(f);
    assert.ok(!/axiosClient/.test(c), `FE Component cấm import axiosClient: ${rel}`);
    assert.ok(!/from\s+['"].*services\//.test(c), `FE Component cấm import service: ${rel}`);
    for (const actor of actors) {
      if (rel.includes(`frontend/src/components/${actor}/`)) {
        for (const other of actors) {
          if (other !== actor) {
            const crossRe = new RegExp(`from\\s+['"]\\.\\.\\/${other}\\/`);
            assert.ok(!crossRe.test(c), `FE Component (${actor}) cấm import chéo component của (${other}) — hãy đưa phần dùng chung vào components/common/: ${rel}`);
          }
        }
      }
    }
  }
});

test('Guard 3: Đối chiếu tự động Tên Bảng & Bẫy Tên Cột SQL với 001_init_schema.sql (NO-FAB)', () => {
  const { validTables, validColumns } = parseSchemaIdentifiers();
  assert.equal(validTables.size, 73, 'Schema chuẩn phải có đúng 73 bảng');

  const SQL_FUNC_WHITELIST = new Set([
    'unnest', 'generate_series', 'values', 'lateral', 'only', 'json_to_recordset', 'jsonb_to_recordset',
  ]);
  const STATIC_SEED_TABLES = new Set([
    'tinh', 'xa', 'trangthaiduyet', 'trangthaidon', 'phuongthucthanhtoan',
  ]);

  // Các mẫu bẫy tên cột / mã trạng thái phổ biến mà các model hay bịa sai
  const KNOWN_TRAPS = [
    [/\bldvkdl_(ma|ten|mota|icon|danhgia)\b/i, 'Sai tên cột loaidichvukdl: phải dùng tiền tố ldvkql_* (chữ q) thay vì ldvkdl_*'],
    [/\bvdvkdl_thutu\b/i, 'Sai tên cột videodvkdl: trong schema là vdvkdl_thuthu (hai chữ th)'],
    [/\bhadtq_thutu\b/i, 'Sai tên cột hinhanhdtq: trong schema là hadtq_sothutu'],
    [/\bgia_dtq\b/i, 'Sai tên bảng giá điểm tham quan: phải là giathamquan (cột gtq_*)'],
    [/\bdtqton_sovetoidatrongngay\b/i, 'Sai tên cột dtq_tonngay: trong schema là dtqton_sovetoida'],
    [/\bdanhgiadichvu\w*\b/i, 'Sai tên bảng đánh giá dịch vụ: trong schema bảng tên là danhgiakdl (cột dgdvkdl_*)'],
    [/\bdgpvkdl_\w+\b/i, 'Sai tiền tố cột danhgiaphucvukdl: trong schema là dgpgkdl_* (chữ pg, không phải pv)'],
    [/\bttnt_stmdtdl_tenchutaikhoan\b/i, 'Sai tên cột chủ TK Sàn: trong schema là ttnt_stmdtdl_tentaikhoan'],
    [/\bmgg_kdl_thoidiem(batdau|ketthuc)\b/i, 'Sai tên cột magiamgiakhudulich: dùng mgg_kdl_thoigianbatdau / thoigianketthuc'],
    [/\bmgg_san_thoigian(batdau|ketthuc)\b/i, 'Sai tên cột magiamgiasan: dùng mgg_san_thoidiembatdau / thoidiemketthuc'],
    [/\b[a-z0-9_]*chietkhau[a-z0-9_]*\b/i, 'Sai chính tả cột/bảng chiết khấu trong SQL: schema viết là chieckhau (chữ c)'],
    [/'CHO_DUYET'/, "Sai mã trangthaiduyet: trong schema là 'CHUA_DUYET' (không có 'CHO_DUYET')"],
  ];

  const sqlTargets = [
    ...walkCodeFiles(path.join(BE_SRC, 'models')),
    ...walkCodeFiles(path.join(BE_SRC, 'shared/services')),
  ];

  for (const file of sqlTargets) {
    const content = fs.readFileSync(file, 'utf8');
    const rel = relPath(file);
    const backticks = content.match(/`[\s\S]*?`/g) || [];

    for (const rawTpl of backticks) {
      if (!/\b(SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM)\b/i.test(rawTpl)) continue;

      // 1. Quét bẫy tên cột / hằng số đã biết
      for (const [trapRe, hint] of KNOWN_TRAPS) {
        assert.ok(!trapRe.test(rawTpl), `${rel} -> ${hint}`);
      }

      // Loại bỏ biểu thức nội suy ${...} và chuỗi hằng '...' trước khi tách tên bảng/cột
      const cleanedSql = rawTpl
        .slice(1, -1)
        .replace(/--[^\n]*/g, ' ')
        .replace(/\$\{[^}]*\}/g, ' __EXPR__ ')
        .replace(/'[^']*'/g, " '' ");

      // Thu thập tên CTE trong WITH ... AS (...)
      const cteNames = new Set();
      const cteRe = /\b(?:WITH(?:\s+RECURSIVE)?|,)\s*([a-z_][a-z0-9_]*)\s+AS\s*\(/gi;
      let cm;
      while ((cm = cteRe.exec(cleanedSql)) !== null) {
        cteNames.add(cm[1].toLowerCase());
      }

      // 2. Kiểm tra mọi tên bảng sau FROM / JOIN / INSERT INTO / UPDATE / DELETE FROM
      const tblRe = /\b(?:FROM|JOIN|INSERT\s+INTO|UPDATE|DELETE\s+FROM)\s+([a-z_][a-z0-9_]*)\b/gi;
      let tm;
      while ((tm = tblRe.exec(cleanedSql)) !== null) {
        const tbl = tm[1].toLowerCase();
        if (tbl === '__expr__' || SQL_FUNC_WHITELIST.has(tbl) || cteNames.has(tbl)) continue;
        // Cẩn thận EXTRACT(EPOCH FROM col) -> từ khóa trước FROM là EPOCH/DAY/...
        const prefixSlice = cleanedSql.slice(Math.max(0, tm.index - 25), tm.index);
        if (/\b(EXTRACT|SUBSTRING|TRIM)\s*\([^)]*$/i.test(prefixSlice)) continue;

        assert.ok(
          validTables.has(tbl),
          `${rel}: Bảng SQL "${tbl}" không tồn tại trong 001_init_schema.sql (73 bảng chuẩn)`
        );
      }

      // 3. Cấm runtime models ghi đè 5 bảng dữ liệu tĩnh STATIC_SEED
      const writeRe = /\b(?:INSERT\s+INTO|UPDATE|DELETE\s+FROM)\s+([a-z_][a-z0-9_]*)\b/gi;
      let wm;
      while ((wm = writeRe.exec(cleanedSql)) !== null) {
        const targetTbl = wm[1].toLowerCase();
        assert.ok(
          !STATIC_SEED_TABLES.has(targetTbl),
          `${rel}: CẤM tạo thao tác ghi (INSERT/UPDATE/DELETE) lên bảng dữ liệu tĩnh STATIC_SEED "${targetTbl}"`
        );
      }

      // 4. Kiểm tra các tham chiếu cột dạng alias.ten_cot (ngoại trừ alias là CTE/subquery)
      const aliasMap = new Map();
      const aliasDeclRe = /\b(?:FROM|JOIN|UPDATE)\s+([a-z_][a-z0-9_]*)\s+(?:AS\s+)?([a-z][a-z0-9_]*)\b/gi;
      const SQL_KEYWORDS = new Set([
        'where', 'set', 'on', 'join', 'left', 'right', 'inner', 'outer', 'cross',
        'order', 'group', 'limit', 'offset', 'having', 'returning', 'values', 'union',
      ]);
      let am;
      while ((am = aliasDeclRe.exec(cleanedSql)) !== null) {
        const tName = am[1].toLowerCase();
        const aName = am[2].toLowerCase();
        if (validTables.has(tName) && !SQL_KEYWORDS.has(aName)) {
          aliasMap.set(aName, tName);
        }
      }

      const dotColRe = /\b([a-z][a-z0-9_]*)\.([a-z_][a-z0-9_]*)\b/gi;
      let dm;
      while ((dm = dotColRe.exec(cleanedSql)) !== null) {
        const alias = dm[1].toLowerCase();
        const col = dm[2].toLowerCase();
        if (aliasMap.has(alias) || validTables.has(alias)) {
          assert.ok(
            validColumns.has(col),
            `${rel}: Cột SQL "${alias}.${col}" không tồn tại trong 001_init_schema.sql`
          );
        }
      }
    }
  }
});
