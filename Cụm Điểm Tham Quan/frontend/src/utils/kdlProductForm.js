export function buildProductForm(kind, item) {
  if (!item) return { ten: '', mota: '', sove: '', danh_muc: '', loai: '', nganh: '', kdv: [], kg: [] };
  const isDv = kind === 'dv';
  return {
    ten: item[isDv ? 'dvkdl_ten' : 'dtq_ten'] || '',
    mota: item[isDv ? 'dvkdl_mota' : 'dtq_mota'] || '',
    sove: item[isDv ? 'dvkdl_sovetoidatrongngay' : 'dtq_sovetoidatrongngay'] || '',
    danh_muc: item[isDv ? 'dmdvkdl_ma' : 'dmdtq_ma'] || '',
    loai: item[isDv ? 'ldvkql_ma' : 'ldtq_ma'] || '',
    nganh: item.ndv_ma || '',
    kdv: Array.isArray(item.kdv_ma) ? item.kdv_ma : item.kdv_ma ? [item.kdv_ma] : [],
    kg: item.kgpvkdl_ma || [],
  };
}

export function buildBaselinePrices(item) {
  const map = {};
  (item?.bang_gia || []).forEach((row) => {
    const raw = row.gdvkdl_gia ?? row.gtq_gia ?? '';
    map[`${row.dtv_ma}|${row.kgpvkdl_ma}`] = raw === '' ? '' : String(Math.round(Number(raw)));
  });
  return map;
}

export function buildProductPayload(kind, form) {
  if (kind === 'dv') {
    return {
      dvkdl_ten: form.ten,
      dvkdl_mota: form.mota,
      dvkdl_sovetoidatrongngay: form.sove,
      dmdvkdl_ma: form.danh_muc,
      ldvkql_ma: form.loai,
      ndv_ma: form.nganh,
      kdv_ma: form.kdv,
      kgpvkdl_ma: form.kg,
    };
  }
  return {
    dtq_ten: form.ten,
    dtq_mota: form.mota,
    dtq_sovetoidatrongngay: form.sove,
    dmdtq_ma: form.danh_muc,
    ldtq_ma: form.loai,
    ndv_ma: form.nganh,
    kdv_ma: form.kdv[0] || '',
    kgpvkdl_ma: form.kg,
  };
}
