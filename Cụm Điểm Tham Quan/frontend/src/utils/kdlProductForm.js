let draftSeq = 1;

export function createDraftShift(overrides = {}) {
  const temp_id = overrides.temp_id || `tmp_kg_${Date.now()}_${draftSeq++}`;
  return {
    kgpvkdl_ma: null,
    temp_id,
    kgpvkdl_ten: 'Ca phục vụ',
    kgpvkdl_batdau: '08:00',
    kgpvkdl_ketthuc: '17:00',
    kgpvkdl_mota: '',
    kgpvkdl_trangthai: true,
    da_phat_sinh_lich_trinh: false,
    ...overrides,
  };
}

export function getShiftKey(kg) {
  return kg?.kgpvkdl_ma || kg?.temp_id || '';
}

function normalizeFormShift(row, idx = 0) {
  return {
    kgpvkdl_ma: row.kgpvkdl_ma || null,
    temp_id: row.kgpvkdl_ma ? null : row.temp_id || `tmp_kg_init_${idx + 1}`,
    kgpvkdl_ten: row.kgpvkdl_ten || '',
    kgpvkdl_batdau: row.kgpvkdl_batdau ? String(row.kgpvkdl_batdau).slice(0, 5) : '08:00',
    kgpvkdl_ketthuc: row.kgpvkdl_ketthuc ? String(row.kgpvkdl_ketthuc).slice(0, 5) : '17:00',
    kgpvkdl_mota: row.kgpvkdl_mota || '',
    kgpvkdl_trangthai: row.kgpvkdl_trangthai !== false,
    da_phat_sinh_lich_trinh: Boolean(row.da_phat_sinh_lich_trinh),
  };
}

export function validateShiftsClient(list = []) {
  if (!list.length || !list.some((s) => s.kgpvkdl_trangthai !== false)) {
    return 'Sản phẩm phải có ít nhất 1 khung giờ đang hoạt động';
  }
  for (const s of list) {
    if (!String(s.kgpvkdl_ten || '').trim()) return 'Vui lòng nhập tên cho tất cả khung giờ';
    if (!s.kgpvkdl_batdau || !s.kgpvkdl_ketthuc) return 'Vui lòng nhập đủ giờ bắt đầu và kết thúc';
    if (String(s.kgpvkdl_ketthuc).slice(0, 5) <= String(s.kgpvkdl_batdau).slice(0, 5)) {
      return `Khung giờ "${s.kgpvkdl_ten}": giờ kết thúc phải lớn hơn giờ bắt đầu`;
    }
  }
  return '';
}

export function serializeKhungGioPayload(khungGio = []) {
  return (khungGio || []).map((s) => ({
    ...(s.kgpvkdl_ma ? { kgpvkdl_ma: s.kgpvkdl_ma } : { temp_id: s.temp_id }),
    kgpvkdl_ten: String(s.kgpvkdl_ten || '').trim(),
    kgpvkdl_batdau: String(s.kgpvkdl_batdau || '').slice(0, 5),
    kgpvkdl_ketthuc: String(s.kgpvkdl_ketthuc || '').slice(0, 5),
    kgpvkdl_mota: String(s.kgpvkdl_mota || '').trim(),
    kgpvkdl_trangthai: s.kgpvkdl_trangthai !== false,
  }));
}

export function buildProductForm(kind, item) {
  if (!item) {
    return {
      ten: '',
      mota: '',
      sove: '',
      danh_muc: '',
      loai: '',
      nganh: '',
      kdv: [],
      khung_gio: [createDraftShift({ temp_id: 'tmp_kg_default_1' })],
    };
  }
  const isDv = kind === 'dv';
  const rawShifts = Array.isArray(item.khung_gio) ? item.khung_gio : [];
  return {
    ten: item[isDv ? 'dvkdl_ten' : 'dtq_ten'] || '',
    mota: item[isDv ? 'dvkdl_mota' : 'dtq_mota'] || '',
    sove: item[isDv ? 'dvkdl_sovetoidatrongngay' : 'dtq_sovetoidatrongngay'] || '',
    danh_muc: item[isDv ? 'dmdvkdl_ma' : 'dmdtq_ma'] || '',
    loai: item[isDv ? 'ldvkql_ma' : 'ldtq_ma'] || '',
    nganh: item.ndv_ma || '',
    kdv: Array.isArray(item.kdv_ma) ? item.kdv_ma : item.kdv_ma ? [item.kdv_ma] : [],
    khung_gio: rawShifts.length ? rawShifts.map(normalizeFormShift) : [createDraftShift({ temp_id: 'tmp_kg_default_1' })],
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
  const khung_gio = serializeKhungGioPayload(form.khung_gio);
  if (kind === 'dv') {
    return {
      dvkdl_ten: form.ten,
      dvkdl_mota: form.mota,
      dvkdl_sovetoidatrongngay: form.sove,
      dmdvkdl_ma: form.danh_muc,
      ldvkql_ma: form.loai,
      ndv_ma: form.nganh,
      kdv_ma: form.kdv,
      khung_gio,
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
    khung_gio,
  };
}
