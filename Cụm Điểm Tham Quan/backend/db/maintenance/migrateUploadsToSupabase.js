/**
 * Upload toàn bộ file hiện có trong UPLOAD_DIR lên Supabase Storage
 * và cập nhật lại các đường dẫn `/uploads/...` trong PostgreSQL sang public URL.
 *
 * Chạy thử (không upload / không ghi DB):
 *   node db/maintenance/migrateUploadsToSupabase.js --dry-run
 *
 * Chạy thật (cần DATABASE_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY):
 *   npm run storage:migrate
 */
const fs = require('fs');
const path = require('path');
const env = require('../../src/config/env');
const db = require('../../src/config/db');
const { uploadBufferToSupabase } = require('../../src/config/supabase');

const DRY_RUN = process.argv.includes('--dry-run');

const MIME_BY_EXT = Object.freeze({
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.csv': 'text/csv',
  '.txt': 'text/plain',
  '.zip': 'application/zip',
});

// Toàn bộ 24 cột lưu URL media/file trong 001_init_schema.sql
const MEDIA_COLUMNS = Object.freeze([
  ['loaidichvukdl', 'ldvkql_icon'],
  ['loaidiemthamquan', 'ldtq_icon'],
  ['nganhang', 'nhg_logo'],
  ['nganhdichvu', 'ndv_icon'],
  ['magiamgiasan', 'mgg_san_hinhanh'],
  ['magiamgiasan', 'mgg_san_video'],
  ['khudulich', 'kdl_hinhanh'],
  ['danhmucdiemthamquan', 'dmdtq_icon'],
  ['danhmucdv_kdl', 'dmdvkdl_icon'],
  ['hinhanhgioithieukdl', 'hsgtkdl_link'],
  ['magiamgiakhudulich', 'mgg_kdl_hinhanh'],
  ['videogioithieukdl', 'vgtkdl_link'],
  ['thongbao_kdl_file', 'tbkdlf_link'],
  ['thongbao_kdl_hinh_anh', 'tbkdlh_link'],
  ['hinhanhdvkdl', 'hadvkdl_link'],
  ['videodvkdl', 'vdvkdl_link'],
  ['hinhanhdtq', 'hadtq_link'],
  ['videodtq', 'vdtq_link'],
  ['hoantien_kdl', 'ht_kdl_hinhanh'],
  ['minhchungsuco_ha_kdl', 'mcsc_kdl_hinhanh'],
  ['thongbao_kh_file', 'tbkhf_link'],
  ['thongbao_kh_hinh_anh', 'tbkhh_link'],
  ['thongbao_san_file', 'tbsf_link'],
  ['thongbao_san_hinh_anh', 'tbsh_link'],
]);

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkFiles(full));
    else if (entry.name !== '.gitkeep') results.push(full);
  }
  return results;
}

async function main() {
  if (!DRY_RUN && (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY)) {
    throw new Error('Thiếu SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong biến môi trường.');
  }

  const root = path.resolve(env.UPLOAD_DIR);
  const files = walkFiles(root);
  console.log(`[MIGRATE] Tìm thấy ${files.length} file trong ${root}${DRY_RUN ? ' (DRY-RUN)' : ''}`);

  const urlMap = new Map();
  let uploadedCount = 0;

  for (const fullPath of files) {
    const rel = path.relative(root, fullPath).replace(/\\/g, '/');
    const localUrl = `/uploads/${rel}`;
    const segments = rel.split('/');
    const filename = segments.pop();
    const subDir = segments.join('/');
    const ext = path.extname(filename).toLowerCase();
    const contentType = MIME_BY_EXT[ext] || 'application/octet-stream';

    if (DRY_RUN) {
      const prefix = env.SUPABASE_STORAGE_PREFIX ? `${env.SUPABASE_STORAGE_PREFIX}/` : '';
      const fakeUrl = `${env.SUPABASE_URL || 'https://<ref>.supabase.co'}/storage/v1/object/public/${env.SUPABASE_STORAGE_BUCKET}/${prefix}${rel}`;
      urlMap.set(localUrl, fakeUrl);
      console.log(`  [DRY] ${localUrl} -> ${fakeUrl} (${contentType})`);
      continue;
    }

    const buffer = fs.readFileSync(fullPath);
    const { publicUrl } = await uploadBufferToSupabase({
      buffer,
      contentType,
      subDir,
      filename,
      upsert: true,
    });
    urlMap.set(localUrl, publicUrl);
    uploadedCount += 1;
    console.log(`  [UP ${uploadedCount}/${files.length}] ${localUrl} -> ${publicUrl}`);
  }

  if (DRY_RUN) {
    console.log(`[DRY-RUN DONE] Sẽ upload ${files.length} file và cập nhật ${MEDIA_COLUMNS.length} cột URL nếu khớp.`);
    return;
  }

  if (!urlMap.size) {
    console.log('[MIGRATE] Không có file nào để cập nhật DB.');
    return;
  }

  let totalUpdated = 0;
  for (const [table, column] of MEDIA_COLUMNS) {
    for (const [localUrl, publicUrl] of urlMap.entries()) {
      const res = await db.query(
        `UPDATE ${table} SET ${column} = $1 WHERE ${column} = $2`,
        [publicUrl, localUrl]
      );
      if (res.rowCount > 0) {
        totalUpdated += res.rowCount;
        console.log(`  [DB] ${table}.${column}: cập nhật ${res.rowCount} dòng (${localUrl})`);
      }
    }
  }

  console.log(`[MIGRATE OK] Đã upload ${uploadedCount} file và cập nhật ${totalUpdated} bản ghi URL trong DB.`);
}

main()
  .catch((err) => {
    console.error('[MIGRATE ERROR]', err.message);
    process.exit(1);
  })
  .finally(async () => {
    await db.end().catch(() => {});
  });
