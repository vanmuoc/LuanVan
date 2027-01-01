const fs = require('fs');
const path = require('path');

function loadDotEnv() {
  const envPath = path.resolve(__dirname, '../../.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

loadDotEnv();

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProd = NODE_ENV === 'production';

const STORAGE_DRIVER = String(process.env.STORAGE_DRIVER || 'local').trim().toLowerCase();
const DATABASE_SSL =
  process.env.DATABASE_SSL !== undefined
    ? String(process.env.DATABASE_SSL).trim().toLowerCase() === 'true'
    : isProd;

const env = {
  NODE_ENV,
  PORT: Number(process.env.PORT || 8080),
  DATABASE_URL:
    process.env.DATABASE_URL ||
    (isProd ? '' : 'postgresql://postgres:postgres@localhost:5432/cum_diem_tham_quan'),
  DATABASE_SSL,
  DB_POOL_MAX: Number(process.env.DB_POOL_MAX || (isProd ? 10 : 20)),
  DB_CONNECT_TIMEOUT_MS: Number(process.env.DB_CONNECT_TIMEOUT_MS || 10000),
  JWT_SECRET:
    process.env.JWT_SECRET ||
    (isProd ? '' : 'dev_only_jwt_secret_cum_diem_tham_quan_2026_key'),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  SLUG_TOKEN_SECRET:
    process.env.SLUG_TOKEN_SECRET ||
    (isProd ? '' : 'dev_only_slug_secret_cum_diem_tham_quan_2026_key'),
  PUBLIC_BASE_URL: (process.env.PUBLIC_BASE_URL || 'http://localhost:8080').replace(/\/+$/, ''),
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',
  UPLOAD_DIR: path.resolve(__dirname, '../..', process.env.UPLOAD_DIR || './uploads'),
  STORAGE_DRIVER,
  SUPABASE_URL: (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, ''),
  SUPABASE_SERVICE_ROLE_KEY: (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim(),
  SUPABASE_STORAGE_BUCKET: (process.env.SUPABASE_STORAGE_BUCKET || 'uploads').trim(),
  SUPABASE_STORAGE_PREFIX: (process.env.SUPABASE_STORAGE_PREFIX || '').trim().replace(/^\/+|\/+$/g, ''),
  // NC-04: giữ chỗ thanh toán VietQR sau khi đặt đơn (giây) + ân hạn chờ webhook trễ.
  PAYMENT_HOLD_SECONDS: Number(process.env.PAYMENT_HOLD_SECONDS || 180),
  PAYMENT_GRACE_SECONDS: Number(process.env.PAYMENT_GRACE_SECONDS || 60),
  PAYMENT_EXPIRY_SCAN_MS: Number(process.env.PAYMENT_EXPIRY_SCAN_MS || 20000),
};

if (!['local', 'supabase'].includes(env.STORAGE_DRIVER)) {
  throw new Error(`Invalid STORAGE_DRIVER "${env.STORAGE_DRIVER}". Expected "local" or "supabase".`);
}

if (env.STORAGE_DRIVER === 'supabase' && (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY)) {
  throw new Error('Missing required environment variables for STORAGE_DRIVER=supabase: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY');
}

if (isProd && (!env.DATABASE_URL || !env.JWT_SECRET || !env.SLUG_TOKEN_SECRET)) {
  throw new Error('Missing required environment variables: DATABASE_URL, JWT_SECRET, SLUG_TOKEN_SECRET');
}

module.exports = env;
