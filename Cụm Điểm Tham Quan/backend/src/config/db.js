const { Pool, types } = require('pg');
const env = require('./env');

// Giữ DATE (OID 1082) ở chuỗi 'YYYY-MM-DD' chuẩn không bị lệch múi giờ JS Date
types.setTypeParser(1082, (val) => val);

const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params),
  connect: () => pool.connect(),
  end: () => pool.end(),
};
