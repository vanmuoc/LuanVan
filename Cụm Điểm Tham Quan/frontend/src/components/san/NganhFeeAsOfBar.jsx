import { CalendarClock, FolderTree, Plus, Search, Table2 } from 'lucide-react';
import { formatDateTimeVN, toLocalInputVN } from '../../utils/formatters';

const TITLE_CLS = 'text-xl sm:text-2xl font-extrabold text-slate-900';

/** Chuyển `datetime-local` (giờ Việt Nam) sang ISO UTC. */
function localToIso(value) {
  if (!value) return null;
  const padded = value.length === 16 ? `${value}:00` : value;
  const ms = Date.parse(`${padded}+07:00`);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

/**
 * Khối header trang Ngành dịch vụ & Chiết khấu.
 * Gồm tiêu đề, tìm kiếm, bộ đếm, chuyển chế độ xem và **bộ chọn thời điểm xem biểu phí**.
 * Mặc định (không chọn gì) = xem mức đang áp dụng tại NOW() của server.
 */
export function NganhFeeAsOfBar({
  search,
  onSearch,
  viewMode,
  onViewMode,
  leafStats,
  laHienTai,
  refreshing,
  asOf,
  onPickAsOf,
  onResetAsOf,
  onAddRoot,
}) {
  const localValue = toLocalInputVN(asOf || new Date().toISOString());

  const pick = (e) => {
    const iso = localToIso(e.target.value);
    if (!iso) return onResetAsOf();
    // Chọn đúng phút hiện tại thì coi như "Hiện tại" để không bật banner thừa.
    if (Math.abs(Date.parse(iso) - Date.now()) < 60 * 1000) return onResetAsOf();
    onPickAsOf(iso);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className={TITLE_CLS}>Cấu hình Phí Chiết Khấu &amp; Ngành Dịch Vụ</h1>
          <p className="text-sm text-slate-500">
            Cột phí mặc định hiển thị <strong className="text-slate-700">mức đang áp dụng</strong>. Rê chuột vào tên
            ngành để xem nút thao tác; bấm ô <strong className="text-emerald-700">% phí chiết khấu</strong> để cập nhật
            mốc mới hoặc tra cứu lịch sử.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddRoot}
          className="touch-target inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-ocean-700 hover:bg-ocean-800 text-white text-sm font-bold shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm Ngành Dịch Vụ Gốc</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Tìm nhanh tên ngành dịch vụ..."
            className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-ocean-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
            <CalendarClock className="w-4 h-4 text-slate-500 shrink-0" />
            <label className="text-xs font-semibold text-slate-600" htmlFor="nganh-as-of">
              Xem phí tại
            </label>
            <input
              id="nganh-as-of"
              type="datetime-local"
              value={localValue}
              onChange={pick}
              className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
            />
            <button
              type="button"
              onClick={onResetAsOf}
              disabled={laHienTai}
              className="px-2 py-1 rounded-lg text-xs font-bold text-ocean-700 hover:bg-white disabled:text-slate-400 disabled:cursor-not-allowed transition"
            >
              Hiện tại
            </button>
          </div>

          <span className="text-xs sm:text-sm text-slate-600 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
            {refreshing && <span className="text-slate-500">Đang tải… </span>}
            {laHienTai ? 'Đã cấu hình phí:' : 'Có phí hiệu lực tại mốc xem:'}{' '}
            <strong className="text-emerald-700">
              {leafStats.configured}/{leafStats.total} ngành lá
            </strong>
          </span>

          <div className="inline-flex bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => onViewMode('matrix')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === 'matrix' ? 'bg-white text-ocean-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" /> Bảng đa cấp
            </button>
            <button
              type="button"
              onClick={() => onViewMode('tree')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === 'tree' ? 'bg-white text-ocean-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              <FolderTree className="w-3.5 h-3.5" /> Cây thu gọn
            </button>
          </div>
        </div>
      </div>

      {!laHienTai && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5">
          <p className="text-xs sm:text-sm text-amber-800">
            Đang xem biểu phí tại <strong>{formatDateTimeVN(asOf)}</strong> (giờ Việt Nam) — số liệu chỉ để tra cứu,
            không phải mức đang áp dụng thật ở hiện tại.
          </p>
          <button
            type="button"
            onClick={onResetAsOf}
            className="text-xs font-bold text-amber-900 underline underline-offset-2 hover:text-amber-950"
          >
            Chuyển về hiện tại để chỉnh sửa
          </button>
        </div>
      )}
    </div>
  );
}
