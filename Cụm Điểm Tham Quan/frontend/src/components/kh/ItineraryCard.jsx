import { Copy, Pencil, ShoppingCart, Trash2 } from 'lucide-react';
import { ItineraryGroupByKdlCard } from './ItineraryGroupByKdlCard';
import { HeldItineraryCard } from './HeldItineraryCard';
import { formatCurrencyVND, formatDateVN } from '../../utils/formatters';

/** Một thẻ lịch trình: tên, khoảng ngày, tạm tính và các mục vé gom theo KDL. */
export function ItineraryCard({
  lt, busy, onRename, onClone, onDelete, onEditItem, onRemoveItem, onCheckout, onContinuePayment,
}) {
  if (lt.dang_giu_cho && lt.giu_cho) {
    return <HeldItineraryCard lt={lt} busy={busy} onContinuePayment={onContinuePayment} />;
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-slate-900">{lt.lt_ten}</h2>
          {lt.lt_mota && <p className="text-sm text-slate-500">{lt.lt_mota}</p>}
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-500 tabular-nums">
            <span>
              {lt.lt_ngaybatdau ? formatDateVN(lt.lt_ngaybatdau) : 'Chưa có ngày'}
              {lt.lt_ngayketthuc && lt.lt_ngayketthuc !== lt.lt_ngaybatdau
                ? ` → ${formatDateVN(lt.lt_ngayketthuc)}`
                : ''}
            </span>
            <span>·</span>
            <span>{lt.so_luong} mục</span>
            <span>·</span>
            <span className="font-bold text-brand-800">Tạm tính {formatCurrencyVND(lt.tong_tien)}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy || lt.so_luong === 0}
            onClick={() => onCheckout(lt)}
            className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-50"
          >
            <ShoppingCart className="w-3.5 h-3.5" /> Xem trước ưu đãi &amp; Đặt đơn
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onRename(lt)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Pencil className="w-3.5 h-3.5" /> Sửa
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onClone(lt)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Copy className="w-3.5 h-3.5" /> Nhân bản
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onDelete(lt)}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" /> Xóa
          </button>
        </div>
      </div>

      <div className="pt-3">
        {lt.so_luong === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-6 text-center text-sm text-slate-500">
            Lịch trình đang trống. Hãy thêm dịch vụ hoặc điểm tham quan từ trang chi tiết sản phẩm.
          </p>
        ) : (
          <ItineraryGroupByKdlCard
            chiTiet={lt.chi_tiet}
            busy={busy}
            onEdit={(item) => onEditItem(lt, item)}
            onRemove={(item) => onRemoveItem(lt, item)}
          />
        )}
      </div>
    </section>
  );
}
