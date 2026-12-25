const INPUT =
  'w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500';

export const SORTS = {
  'khu-du-lich': [
    { value: 'danh_gia', label: 'Đánh giá cao nhất' },
    { value: 'theo_doi', label: 'Nhiều người theo dõi' },
    { value: 'moi_nhat', label: 'Mới nhất' },
  ],
  default: [
    { value: 'pho_bien', label: 'Phổ biến nhất' },
    { value: 'danh_gia', label: 'KDL đánh giá cao' },
    { value: 'gia_tang', label: 'Giá thấp → cao' },
    { value: 'gia_giam', label: 'Giá cao → thấp' },
    { value: 'yeu_thich', label: 'Được yêu thích' },
  ],
};

function nganhOptions(list = []) {
  const byId = new Map(list.map((n) => [n.ndv_ma, n]));
  return list.map((n) => {
    let depth = 0;
    let cur = n;
    while (cur.ndv_ma_cha && byId.has(cur.ndv_ma_cha) && depth < 6) {
      depth += 1;
      cur = byId.get(cur.ndv_ma_cha);
    }
    return { value: n.ndv_ma, label: `${'— '.repeat(depth)}${n.ndv_ten}` };
  });
}

/** Lưới trường lọc dùng chung cho thanh lọc inline (desktop) và ngăn kéo (mobile). */
export function ExploreFilterFields({ kind, filters, onChange, options, wardOptions }) {
  const isKdl = kind === 'khu-du-lich';
  const loaiList = kind === 'dich-vu' ? options.loai_dich_vu : options.loai_diem_tham_quan;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <label className="text-xs font-semibold text-slate-600 space-y-1">
        <span>Từ khóa</span>
        <input
          type="search"
          value={filters.q}
          onChange={(e) => onChange({ q: e.target.value })}
          placeholder={isKdl ? 'Tên khu du lịch…' : 'Tên dịch vụ / điểm tham quan…'}
          className={INPUT}
        />
      </label>
      <label className="text-xs font-semibold text-slate-600 space-y-1">
        <span>Tỉnh / Thành</span>
        <select value={filters.th_ma} onChange={(e) => onChange({ th_ma: e.target.value, xa_ma: '' })} className={INPUT}>
          <option value="">Tất cả tỉnh thành</option>
          {options.tinh.map((t) => (
            <option key={t.th_ma} value={t.th_ma}>{t.th_ten}</option>
          ))}
        </select>
      </label>
      <label className="text-xs font-semibold text-slate-600 space-y-1">
        <span>Xã / Phường</span>
        <select value={filters.xa_ma} onChange={(e) => onChange({ xa_ma: e.target.value })} className={INPUT} disabled={!filters.th_ma}>
          <option value="">{filters.th_ma ? 'Tất cả xã phường' : 'Chọn tỉnh trước'}</option>
          {wardOptions.map((x) => (
            <option key={x.xa_ma} value={x.xa_ma}>{x.xa_ten}</option>
          ))}
        </select>
      </label>
      {!isKdl && (
        <label className="text-xs font-semibold text-slate-600 space-y-1">
          <span>Ngành dịch vụ</span>
          <select value={filters.ndv_ma} onChange={(e) => onChange({ ndv_ma: e.target.value })} className={INPUT}>
            <option value="">Tất cả ngành</option>
            {nganhOptions(options.nganh).map((n) => (
              <option key={n.value} value={n.value}>{n.label}</option>
            ))}
          </select>
        </label>
      )}
      {!isKdl && (
        <>
          <label className="text-xs font-semibold text-slate-600 space-y-1">
            <span>Loại {kind === 'dich-vu' ? 'dịch vụ' : 'điểm tham quan'}</span>
            <select value={filters.loai_ma} onChange={(e) => onChange({ loai_ma: e.target.value })} className={INPUT}>
              <option value="">Tất cả loại</option>
              {loaiList.map((l) => (
                <option key={l.ldvkql_ma || l.ldtq_ma} value={l.ldvkql_ma || l.ldtq_ma}>
                  {l.ldvkql_ten || l.ldtq_ten}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-600 space-y-1">
            <span>Giá từ (₫)</span>
            <input inputMode="numeric" value={filters.gia_tu} onChange={(e) => onChange({ gia_tu: e.target.value })} placeholder="0" className={INPUT} />
          </label>
          <label className="text-xs font-semibold text-slate-600 space-y-1">
            <span>Giá đến (₫)</span>
            <input inputMode="numeric" value={filters.gia_den} onChange={(e) => onChange({ gia_den: e.target.value })} placeholder="Không giới hạn" className={INPUT} />
          </label>
          <label className="text-xs font-semibold text-slate-600 space-y-1">
            <span>Còn vé ngày</span>
            <input type="date" value={filters.ngay} onChange={(e) => onChange({ ngay: e.target.value })} className={INPUT} />
          </label>
        </>
      )}
      <label className="text-xs font-semibold text-slate-600 space-y-1">
        <span>Sắp xếp</span>
        <select value={filters.sort} onChange={(e) => onChange({ sort: e.target.value })} className={INPUT}>
          {(SORTS[kind] || SORTS.default).map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
