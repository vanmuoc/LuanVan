import { Loader2, Tag, X } from 'lucide-react';
import { EntityNewTabLink } from '../common/EntityNewTabLink';
import { formatDateVN } from '../../utils/formatters';
import { SummaryRow, VoucherSelect } from './CheckoutVoucherFields';

/** Modal xem trước ưu đãi: mọi con số do server tính, FE chỉ chọn voucher và hiển thị. */
export function CheckoutVoucherSummaryModal({ checkout }) {
  const { open, preview, selection, ghichu, loading, busy, error, close, chooseSan, chooseKdl, setGhichu, confirm } =
    checkout;
  if (!open) return null;

  const totals = preview?.totals;
  const lt = preview?.lt;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white shadow-xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-lg font-extrabold text-slate-900">Xem trước ưu đãi &amp; đặt đơn</h2>
            {lt && (
              <p className="mt-0.5 text-xs font-medium text-slate-500 tabular-nums">
                {lt.lt_ten} · {formatDateVN(lt.lt_ngaybatdau)} → {formatDateVN(lt.lt_ngayketthuc)}
              </p>
            )}
          </div>
          <button type="button" onClick={close} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Đóng">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          {loading && !preview && (
            <div className="flex items-center justify-center gap-2 py-10 text-sm font-medium text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" /> Đang tính ưu đãi…
            </div>
          )}

          {error && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">
              {error.message}
            </p>
          )}

          {preview && (
            <>
              <section className="space-y-2">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                  <Tag className="w-4 h-4 text-brand-700" /> Mã giảm giá Sàn
                </h3>
                {preview.vouchers.san.length === 0 ? (
                  <p className="text-xs text-slate-500">Chưa có mã Sàn phù hợp với giá trị đơn này.</p>
                ) : (
                  <VoucherSelect
                    selectedKey={selection.san}
                    options={preview.vouchers.san}
                    onChange={chooseSan}
                    disabled={loading || busy}
                  />
                )}
              </section>

              {preview.vouchers.kdl.map((group, index) => (
                <section
                  key={group.kdl_ten || index}
                  className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3"
                >
                  <EntityNewTabLink type="kdl" slug={group.kdl_slug} label={group.kdl_ten} className="text-sm font-bold" />
                  {group.options.length === 0 ? (
                    <p className="text-xs text-slate-500">Khu du lịch này chưa có mã giảm giá khả dụng.</p>
                  ) : (
                    <VoucherSelect
                      selectedKey={selection.kdl[index]}
                      options={group.options}
                      onChange={(key) => chooseKdl(index, key)}
                      disabled={loading || busy}
                    />
                  )}
                </section>
              ))}

              <label className="block space-y-1">
                <span className="text-sm font-bold text-slate-800">Ghi chú cho đơn</span>
                <textarea
                  value={ghichu}
                  rows={2}
                  maxLength={1000}
                  onChange={(event) => setGhichu(event.target.value)}
                  placeholder="Ví dụ: đi 2 người lớn, cần hỗ trợ xe lăn…"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                />
              </label>

              {totals && (
                <section className="space-y-1.5 rounded-xl border border-slate-200 p-3">
                  <SummaryRow label="Tổng dịch vụ" value={totals.tong_dich_vu} />
                  <SummaryRow label="Tổng điểm tham quan" value={totals.tong_diem_tham_quan} />
                  <SummaryRow label="Chiết khấu Sàn (KDL chi trả)" value={totals.tong_chieckhau} muted />
                  <SummaryRow label="Giảm giá Khu du lịch" value={`-${totals.giam_kdl}`} />
                  <SummaryRow label="Giảm giá Sàn" value={`-${totals.giam_san}`} />
                  <div className="border-t border-dashed border-slate-200 pt-1.5">
                    <SummaryRow label="Tổng thanh toán" value={totals.thanh_toan} strong />
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 px-5 py-4">
          <button
            type="button"
            onClick={close}
            disabled={busy}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={!preview || loading || busy || Boolean(error)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />} Xác nhận đặt đơn
          </button>
        </div>
      </div>
    </div>
  );
}
