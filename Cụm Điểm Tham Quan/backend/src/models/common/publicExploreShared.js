/** Helper dựng WHERE dùng chung cho 2 model Khám phá Dịch vụ & Điểm tham quan. */

function commonWhere(f, params, { statusPrefix, searchCol, productAlias }) {
  const parts = [`${statusPrefix}ttduyet_ma = 'DA_DUYET'`];
  if (f.q) {
    params.push(`%${f.q}%`);
    parts.push(`${searchCol} ILIKE $${params.length}`);
  }
  for (const [key, col] of [['th_ma', 't.th_ma'], ['xa_ma', 'x.xa_ma']]) {
    if (f[key]) {
      params.push(f[key]);
      parts.push(`${col} = $${params.length}`);
    }
  }
  if (f.kdl_ma) {
    params.push(f.kdl_ma);
    parts.push(`dm.kdl_ma = $${params.length}`);
  }
  if (f.ndv_ids?.length) {
    params.push(f.ndv_ids);
    parts.push(`${productAlias}.ndv_ma = ANY($${params.length})`);
  }
  if (f.gia_tu) {
    params.push(f.gia_tu);
    parts.push(`price.gia_thap_nhat >= $${params.length}`);
  }
  if (f.gia_den) {
    params.push(f.gia_den);
    parts.push(`price.gia_thap_nhat <= $${params.length}`);
  }
  return parts;
}

function pagedSql(select, where, sort, params, limit, offset) {
  params.push(limit, offset);
  return `${select} ${where} ORDER BY ${sort} LIMIT $${params.length - 1} OFFSET $${params.length}`;
}

module.exports = { commonWhere, pagedSql };
