import { useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';

const INPUT =
  'w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500';

/** Thanh lọc chuyên sâu trong 1 KDL ([KH-18]): inline trên Desktop, ngăn kéo trượt trên Điện thoại. */
export function KdlAreaFilterBar({ tab, data, options, filters, onChange, onReset }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const loaiKey = tab === 'diem-tham-quan' ? 'ldtq_ma' : 'ldvkql_ma';
  const loaiList = (tab === 'diem-tham-quan' ? options.loai_diem_tham_quan : options.loai_dich_vu) || [];

  const activeCount = Object.entries(filters || {}).filter(([k, v]) => k !== 'q' && Boolean(v)).length;

  const renderFields = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <label className="text-xs font-semibold text-slate-600 space-y-1">
        <span>Khu dịch vụ nội bộ</span>
        <select value={filters.kdv_ma} onChange={(e) => onChange({ kdv_ma: e.target.value })} className={INPUT}>
          <option value="">Tất cả khu dịch vụ</option>
          {(data?.khudichvu || []).map((kdv) => (
            <option key={kdv.kdv_ma} value={kdv.kdv_ma}>{kdv.kdv_ten}</option>
          ))}
        </select>
      </label>

      {tab !== 'diem-tham-quan' && (
        <label className="text-xs font-semibold text-slate-600 space-y-1">
          <span>Danh mục dịch vụ KDL</span>
          <select value={filters.dmdvkdl_ma} onChange={(e) => onChange({ dmdvkdl_ma: e.target.value })} className={INPUT}>
            <option value="">Tất cả danh mục DV</option>
            {(data?.danh_muc_dich_vu || []).map((dm) => (
              <option key={dm.dmdvkdl_ma} value={dm.dmdvkdl_ma}>{dm.dmdvkdl_ten}</option>
            ))}
          </select>
        </label>
      )}

      {tab !== 'dich-vu' && (
        <label className="text-xs font-semibold text-slate-600 space-y-1">
          <span>Danh mục điểm tham quan KDL</span>
          <select value={filters.dmdtq_ma} onChange={(e) => onChange({ dmdtq_ma: e.target.value })} className={INPUT}>
            <option value="">Tất cả danh mục DTQ</option>
            {(data?.danh_muc_diem_tham_quan || []).map((dm) => (
              <option key={dm.dmdtq_ma} value={dm.dmdtq_ma}>{dm.dmdtq_ten}</option>
            ))}
          </select>
        </label>
      )}

      <label className="text-xs font-semibold text-slate-600 space-y-1">
        <span>Ngành dịch vụ</span>
        <select value={filters.ndv_ma} onChange={(e) => onChange({ ndv_ma: e.target.value })} className={INPUT}>
          <option value="">Tất cả ngành</option>
          {(options.nganh || []).map((n) => (
            <option key={n.ndv_ma} value={n.ndv_ma}>{n.ndv_ten}</option>
          ))}
        </select>
      </label>

      {tab !== 'tat-ca' && (
        <label className="text-xs font-semibold text-slate-600 space-y-1">
          <span>Loại {tab === 'dich-vu' ? 'dịch vụ' : 'điểm tham quan'}</span>
          <select value={filters[loaiKey] || ''} onChange={(e) => onChange({ [loaiKey]: e.target.value })} className={INPUT}>
            <option value="">Tất cả loại</option>
            {loaiList.map((l) => (
              <option key={l.ldvkql_ma || l.ldtq_ma} value={l.ldvkql_ma || l.ldtq_ma}>{l.ldvkql_ten || l.ldtq_ten}</option>
            ))}
          </select>
        </label>
      )}

      <label className="text-xs font-semibold text-slate-600 space-y-1">
        <span>Khung giờ phục vụ</span>
        <select value={filters.kgpvkdl_ma} onChange={(e) => onChange({ kgpvkdl_ma: e.target.value })} className={INPUT}>
          <option value="">Tất cả khung giờ</option>
          {(data?.khung_gio || []).map((kg) => (
            <option key={kg.kgpvkdl_ma} value={kg.kgpvkdl_ma}>
              {kg.kgpvkdl_ten} ({String(kg.kgpvkdl_batdau).slice(0, 5)}–{String(kg.kgpvkdl_ketthuc).slice(0, 5)})
            </option>
          ))}
        </select>
      </label>

      <label className="text-xs font-semibold text-slate-600 space-y-1">
        <span>Còn vé ngày</span>
        <input type="date" value={filters.ngay} onChange={(e) => onChange({ ngay: e.target.value })} className={INPUT} />
      </label>

      <label className="text-xs font-semibold text-slate-600 space-y-1">
        <span>Giá từ (₫)</span>
        <input inputMode="numeric" value={filters.gia_tu} onChange={(e) => onChange({ gia_tu: e.target.value })} placeholder="0" className={INPUT} />
      </label>

      <label className="text-xs font-semibold text-slate-600 space-y-1">
        <span>Giá đến (₫)</span>
        <input inputMode="numeric" value={filters.gia_den} onChange={(e) => onChange({ gia_den: e.target.value })} placeholder="Không giới hạn" className={INPUT} />
      </label>
    </div>
  );

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-4 space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input type="search" value={filters.q} onChange={(e) => onChange({ q: e.target.value })} placeholder="Tìm tên dịch vụ hoặc điểm tham quan trong KDL…" className={`${INPUT} pl-10`} />
        </div>
        <button type="button" onClick={() => setDrawerOpen(true)} className="lg:hidden touch-target inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700">
          <SlidersHorizontal className="w-4 h-4 text-brand-700" />
          <span>Bộ lọc</span>
          {activeCount > 0 && <span className="px-1.5 py-0.5 rounded-full bg-brand-700 text-white text-xs">{activeCount}</span>}
        </button>
        {(activeCount > 0 || filters.q) && (
          <button type="button" onClick={onReset} className="hidden lg:inline-flex touch-target items-center gap-1.5 px-3.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50">
            <RotateCcw className="w-4 h-4" /> Xóa lọc
          </button>
        )}
      </div>

      <div className="hidden lg:block">{renderFields()}</div>

      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end bg-slate-900/50">
          <div className="bg-white rounded-t-3xl p-5 max-h-[85dvh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Bộ lọc chuyên sâu KDL</h3>
              <button type="button" onClick={() => setDrawerOpen(false)} className="touch-target p-2 rounded-xl text-slate-500"><X className="w-5 h-5" /></button>
            </div>
            {renderFields()}
            <div className="flex gap-2.5 pt-2 sticky bottom-0 bg-white">
              <button type="button" onClick={onReset} className="touch-target flex-1 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700">Đặt lại</button>
              <button type="button" onClick={() => setDrawerOpen(false)} className="touch-target flex-1 py-2.5 rounded-xl bg-brand-700 text-white text-sm font-bold">Xem kết quả</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
