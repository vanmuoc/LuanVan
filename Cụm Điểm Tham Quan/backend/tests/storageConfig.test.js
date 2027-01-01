process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');

test('env & supabase config: mặc định local an toàn, hỗ trợ dual driver & URL parsing', () => {
  const prevDriver = process.env.STORAGE_DRIVER;
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevBucket = process.env.SUPABASE_STORAGE_BUCKET;
  const prevPrefix = process.env.SUPABASE_STORAGE_PREFIX;

  const clearModules = () => {
    delete require.cache[require.resolve('../src/config/env')];
    delete require.cache[require.resolve('../src/config/supabase')];
  };

  try {
    // 1. Mặc định local
    delete process.env.STORAGE_DRIVER;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    clearModules();
    const localEnv = require('../src/config/env');
    const localSupa = require('../src/config/supabase');
    assert.equal(localEnv.STORAGE_DRIVER, 'local');
    assert.equal(localEnv.DATABASE_SSL, false);
    assert.equal(localSupa.isSupabaseStorageEnabled(), false);

    // 2. Chế độ supabase
    process.env.STORAGE_DRIVER = 'supabase';
    process.env.SUPABASE_URL = 'https://demo-ref.supabase.co/';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'fake-service-role-key';
    process.env.SUPABASE_STORAGE_BUCKET = 'uploads';
    process.env.SUPABASE_STORAGE_PREFIX = '/prod/';
    clearModules();
    const supaEnv = require('../src/config/env');
    const supa = require('../src/config/supabase');
    assert.equal(supaEnv.STORAGE_DRIVER, 'supabase');
    assert.equal(supaEnv.SUPABASE_URL, 'https://demo-ref.supabase.co');
    assert.equal(supaEnv.SUPABASE_STORAGE_PREFIX, 'prod');
    assert.equal(supa.isSupabaseStorageEnabled(), true);
    assert.equal(supa.buildObjectPath('kdl', 'abc.png'), 'prod/kdl/abc.png');

    const sampleUrl = 'https://demo-ref.supabase.co/storage/v1/object/public/uploads/prod/kdl/abc.png?t=123';
    assert.equal(supa.extractSupabaseObjectPath(sampleUrl), 'prod/kdl/abc.png');
    assert.equal(supa.extractSupabaseObjectPath('https://other.supabase.co/storage/v1/object/public/uploads/a.png'), null);
    assert.equal(supa.extractSupabaseObjectPath('/uploads/kdl/abc.png'), null);
    assert.equal(
      supa.extractSupabaseObjectPath('https://demo-ref.supabase.co/storage/v1/object/public/uploads/../secret'),
      null
    );

    // 3. Thiếu key khi bật supabase -> throw rõ ràng
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    clearModules();
    assert.throws(() => require('../src/config/env'), /SUPABASE_SERVICE_ROLE_KEY/);

    // 4. STORAGE_DRIVER sai -> throw rõ ràng
    process.env.STORAGE_DRIVER = 'invalid';
    clearModules();
    assert.throws(() => require('../src/config/env'), /Invalid STORAGE_DRIVER/);
  } finally {
    const restore = (k, v) => (v === undefined ? delete process.env[k] : (process.env[k] = v));
    restore('STORAGE_DRIVER', prevDriver);
    restore('SUPABASE_URL', prevUrl);
    restore('SUPABASE_SERVICE_ROLE_KEY', prevKey);
    restore('SUPABASE_STORAGE_BUCKET', prevBucket);
    restore('SUPABASE_STORAGE_PREFIX', prevPrefix);
    clearModules();
  }
});
