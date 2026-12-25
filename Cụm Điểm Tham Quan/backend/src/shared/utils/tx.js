const db = require('../../config/db');

async function withTransaction(work, dbProvider = db) {
  const client = await dbProvider.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (_) {
      // ignore rollback failure when connection dropped
    }
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { withTransaction };
