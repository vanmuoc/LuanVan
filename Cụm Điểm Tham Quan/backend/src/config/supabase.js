const env = require('./env');

let cachedClient = null;

function isSupabaseStorageEnabled() {
  return env.STORAGE_DRIVER === 'supabase';
}

function getSupabaseClient() {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY for Supabase Storage');
  }
  if (!cachedClient) {
    // Lazy-load để môi trường local (STORAGE_DRIVER=local) không cần khởi tạo SDK
    const { createClient } = require('@supabase/supabase-js');
    cachedClient = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cachedClient;
}

function buildObjectPath(subDir, filename) {
  const parts = [];
  if (env.SUPABASE_STORAGE_PREFIX) parts.push(env.SUPABASE_STORAGE_PREFIX);
  if (subDir) parts.push(String(subDir).replace(/^\/+|\/+$/g, ''));
  parts.push(filename);
  return parts.join('/');
}

function getSupabasePublicPrefix() {
  if (!env.SUPABASE_URL || !env.SUPABASE_STORAGE_BUCKET) return '';
  return `${env.SUPABASE_URL}/storage/v1/object/public/${env.SUPABASE_STORAGE_BUCKET}/`;
}

function extractSupabaseObjectPath(publicUrl) {
  if (!publicUrl || typeof publicUrl !== 'string') return null;
  const prefix = getSupabasePublicPrefix();
  if (!prefix || !publicUrl.startsWith(prefix)) return null;
  const rel = publicUrl.slice(prefix.length).split('?')[0].split('#')[0];
  if (!rel || rel.includes('\0') || rel.includes('..')) return null;
  try {
    return decodeURIComponent(rel);
  } catch {
    return rel;
  }
}

async function uploadBufferToSupabase({ buffer, contentType, subDir, filename, upsert = false }) {
  const client = getSupabaseClient();
  const objectPath = buildObjectPath(subDir, filename);
  const { error } = await client.storage
    .from(env.SUPABASE_STORAGE_BUCKET)
    .upload(objectPath, buffer, {
      contentType: contentType || 'application/octet-stream',
      upsert,
      cacheControl: '31536000',
    });
  if (error) {
    throw new Error(`Supabase Storage upload failed: ${error.message}`);
  }
  const { data } = client.storage.from(env.SUPABASE_STORAGE_BUCKET).getPublicUrl(objectPath);
  return { objectPath, publicUrl: data.publicUrl };
}

async function removeSupabaseObjects(objectPaths = []) {
  const valid = [...new Set(objectPaths.filter(Boolean))];
  if (!valid.length || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return;
  try {
    const client = getSupabaseClient();
    const { error } = await client.storage.from(env.SUPABASE_STORAGE_BUCKET).remove(valid);
    if (error && env.NODE_ENV !== 'test') {
      console.error('[SUPABASE STORAGE] Xóa file thất bại:', error.message);
    }
  } catch (err) {
    if (env.NODE_ENV !== 'test') {
      console.error('[SUPABASE STORAGE] Lỗi xóa file:', err.message);
    }
  }
}

module.exports = {
  isSupabaseStorageEnabled,
  getSupabaseClient,
  buildObjectPath,
  getSupabasePublicPrefix,
  extractSupabaseObjectPath,
  uploadBufferToSupabase,
  removeSupabaseObjects,
};
