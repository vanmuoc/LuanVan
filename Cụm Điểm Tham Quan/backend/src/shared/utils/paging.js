function parsePageParams(query = {}) {
  const rawPage = Number.parseInt(query.page, 10);
  const rawSize = Number.parseInt(query.pageSize, 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const pageSize = Number.isFinite(rawSize) && rawSize > 0 ? Math.min(rawSize, 100) : 20;
  const offset = (page - 1) * pageSize;
  return { page, pageSize, limit: pageSize, offset };
}

function buildMeta(page, pageSize, total) {
  const safeTotal = Number(total) || 0;
  const totalPages = safeTotal === 0 ? 0 : Math.ceil(safeTotal / pageSize);
  return { page, pageSize, total: safeTotal, totalPages };
}

module.exports = { parsePageParams, buildMeta };
