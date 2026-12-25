import { useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { ExploreFilterFields } from './ExploreFilterFields';

/** Thanh lọc Khám phá: inline trên desktop, ngăn kéo trượt trên mobile (vùng chạm >= 44px). */
export function ExploreFilterBar({ kind, filters, onChange, onReset, options, wardOptions }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-4 space-y-3">
      <div className="flex items-center gap-2 md:hidden">
        <label className="flex-1 flex items-center gap-2 min-h-[44px] px-3 py-2 rounded-xl border border-slate-300">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="search"
            value={filters.q}
            onChange={(e) => onChange({ q: e.target.value })}
            placeholder="Tìm nhanh…"
            className="w-full text-sm bg-transparent focus:outline-none"
          />
        </label>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="touch-target inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-700 text-white text-sm font-semibold"
        >
          <SlidersHorizontal className="w-4 h-4" />
          Lọc
        </button>
      </div>

      <div className="hidden md:block">
        <ExploreFilterFields kind={kind} filters={filters} onChange={onChange} options={options} wardOptions={wardOptions} />
      </div>

      <div className="hidden md:flex justify-end">
        <button type="button" onClick={onReset} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700">
          <RotateCcw className="w-4 h-4" />
          Xóa bộ lọc
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button type="button" aria-label="Đóng bộ lọc" className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[88dvh] overflow-y-auto bg-white rounded-t-3xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Bộ lọc khám phá</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Đóng" className="touch-target p-2 rounded-xl hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <ExploreFilterFields kind={kind} filters={filters} onChange={onChange} options={options} wardOptions={wardOptions} />
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={onReset} className="flex-1 touch-target px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700">
                Xóa lọc
              </button>
              <button type="button" onClick={() => setOpen(false)} className="flex-1 touch-target px-4 py-2.5 rounded-xl bg-brand-700 text-white text-sm font-semibold">
                Xem kết quả
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
