import { useState } from 'react';
import { Calendar, MapPin, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { ExploreFilterFields, SORTS } from './ExploreFilterFields';

const HERO_INPUT =
  'w-full min-h-[44px] rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500';

/** Hero Banner tìm kiếm nổi (brand xanh ngọc -> xanh biển) + bộ lọc nâng cao thu gọn cho trang DV/DTQ. */
export function ProductHeroSearch({
  eyebrow, title, subtitle, kind, filters, onChange, onReset, options, wardOptions, footerNote,
}) {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeAdvancedCount = [
    filters.xa_ma, filters.ndv_ma, filters.loai_ma, filters.gia_tu, filters.gia_den,
  ].filter(Boolean).length;

  return (
    <div className="space-y-3">
      <section className="rounded-3xl bg-gradient-to-br from-brand-700 via-brand-700 to-ocean-700 px-4 py-6 sm:px-7 sm:py-8 text-white shadow-sm">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-100">{eyebrow}</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-white/90 max-w-reading">{subtitle}</p>

        <form
          onSubmit={(e) => e.preventDefault()}
          className="mt-4 rounded-2xl bg-white p-3 sm:p-4 text-slate-800 shadow-lg grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.9fr)_auto] gap-3 items-end"
        >
          <label className="block space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Từ khóa</span>
            <span className="relative block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input type="search" value={filters.q} onChange={(e) => onChange({ q: e.target.value })} placeholder={kind === 'dich-vu' ? 'Tên dịch vụ du lịch…' : 'Tên điểm tham quan…'} className={`${HERO_INPUT} pl-9 pr-3`} />
            </span>
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Tỉnh / Thành</span>
            <span className="relative block">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select value={filters.th_ma} onChange={(e) => onChange({ th_ma: e.target.value, xa_ma: '' })} className={`${HERO_INPUT} pl-9 pr-3`}>
                <option value="">Tất cả tỉnh thành</option>
                {(options.tinh || []).map((t) => <option key={t.th_ma} value={t.th_ma}>{t.th_ten}</option>)}
              </select>
            </span>
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Ngày còn vé</span>
            <span className="relative block">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input type="date" value={filters.ngay} onChange={(e) => onChange({ ngay: e.target.value })} className={`${HERO_INPUT} pl-9 pr-3`} />
            </span>
          </label>
          <button type="button" onClick={() => setMobileOpen(true)} className="touch-target lg:hidden inline-flex items-center justify-center gap-2 rounded-xl bg-accent-500 hover:bg-accent-600 px-5 py-2.5 text-sm font-bold text-white">
            <SlidersHorizontal className="w-4 h-4" />
            <span>Bộ lọc{activeAdvancedCount > 0 ? ` (${activeAdvancedCount})` : ''}</span>
          </button>
          <button type="submit" className="touch-target hidden lg:inline-flex items-center justify-center gap-2 rounded-xl bg-accent-500 hover:bg-accent-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm">
            <Search className="w-4 h-4" />
            <span>Tìm kiếm</span>
          </button>
        </form>

        {footerNote && <p className="mt-2.5 text-xs text-white/85">{footerNote}</p>}
      </section>

      <div className="hidden lg:flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAdvancedOpen((v) => !v)}
            className={`touch-target inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold border transition ${
              advancedOpen || activeAdvancedCount > 0
                ? 'border-brand-600 bg-brand-50 text-brand-800'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Bộ lọc nâng cao{activeAdvancedCount > 0 ? ` (${activeAdvancedCount})` : ''}</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            className="touch-target inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 hover:text-brand-700"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Xóa bộ lọc</span>
          </button>
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-slate-600">
          <span className="font-semibold">Sắp xếp:</span>
          <select
            value={filters.sort}
            onChange={(e) => onChange({ sort: e.target.value })}
            className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            {(SORTS.default).map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </label>
      </div>

      {advancedOpen && (
        <div className="hidden lg:block rounded-2xl border border-slate-200 bg-white p-4">
          <ExploreFilterFields kind={kind} filters={filters} onChange={onChange} options={options} wardOptions={wardOptions} />
        </div>
      )}

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Đóng bộ lọc" className="absolute inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[88dvh] overflow-y-auto bg-white rounded-t-3xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Bộ lọc khám phá</h2>
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Đóng" className="touch-target p-2 rounded-xl hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <ExploreFilterFields kind={kind} filters={filters} onChange={onChange} options={options} wardOptions={wardOptions} />
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={onReset} className="flex-1 touch-target px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700">Xóa lọc</button>
              <button type="button" onClick={() => setMobileOpen(false)} className="flex-1 touch-target px-4 py-2.5 rounded-xl bg-brand-700 text-white text-sm font-bold">Xem kết quả</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
