import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { CenterModal } from '../common/CenterModal';
import { CancelPayeePicker } from './CancelPayeePicker';
import { CancelSubRow } from './CancelSubRow';
import { toApiError } from '../../config/http';
import { formatCurrencyVND } from '../../utils/formatters';

const nonZero = (value) => /[1-9]/.test(String(value ?? ''));

/** Modal hủy đơn của Khách: xem trước phí hủy theo từng KDL, chọn tài khoản nhận hoàn và tự sinh phiếu hoàn. */
export function CancelOrderModal({ open, hdToken, payees, onPreview, onCancel, onClose }) {
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lyDo, setLyDo] = useState('');
  const [payeeKey, setPayeeKey] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const resultRef = useRef(null);

  // Không tải lại xem trước sau khi đã hủy: `hd_token` do server trả lại có thể đổi chuỗi
  // (IV ngẫu nhiên) và không được xóa kết quả vừa hủy. Reset khi đóng modal.
  useEffect(() => {
    if (!open) {
      resultRef.current = null;
      resultRef.current = null;
      setPreview(null);
      setError(null);
      setResult(null);
      setLyDo('');
      setPayeeKey('');
      return undefined;
    }
    if (resultRef.current) return undefined;
    let alive = true;
    setLoading(true);
    onPreview(hdToken)
      .then((data) => { if (alive) setPreview(data); })
      .catch((err) => { if (alive) setError(toApiError(err)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [open, hdToken, onPreview]);

  const needRefund = nonZero(preview?.tong?.tien_hoan);
  const accounts = payees?.accounts || [];

  useEffect(() => {
    if (!open || payeeKey || accounts.length === 0) return;
    const fallback = accounts.find((account) => account.ttnt_kh_macdinh) || accounts[0];
    if (fallback) setPayeeKey(`${fallback.nhg_ma}|${fallback.ttnt_kh_sotaikhoan}`);
  }, [open, payeeKey, accounts]);

  const canSubmit = useMemo(
    () => Boolean(preview?.co_the_huy) && (!needRefund || Boolean(payeeKey)) && !submitting,
    [preview, needRefund, payeeKey, submitting]
  );

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const [nhg_ma, ttnt_kh_sotaikhoan] = needRefund ? payeeKey.split('|') : [undefined, undefined];
      const data = await onCancel(hdToken, { ly_do: lyDo.trim() || undefined, nhg_ma, ttnt_kh_sotaikhoan });
      resultRef.current = data;
      setResult(data);
    } catch (err) {
      setError(toApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CenterModal open={open} title={result ? 'Đơn hàng đã hủy' : 'Hủy đơn hàng'} onClose={onClose} maxWidth="max-w-2xl">
      {loading ? (
        <div className="flex items-center gap-2 py-8 text-sm font-medium text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Đang tính phí hủy…
        </div>
      ) : result ? (
        <div className="space-y-3">
          <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <div className="text-sm text-emerald-900">
              <p className="font-bold">Đã hủy {result.so_kdl} phần đơn hàng.</p>
              <p className="mt-1 tabular-nums">Phí hủy: <b>{formatCurrencyVND(result.phi_huy)}</b> · Hoàn lại: <b>{formatCurrencyVND(result.tien_hoan)}</b></p>
              {nonZero(result.tien_hoan) && <p className="mt-1 text-xs">Phiếu hoàn tiền đang chờ Khu du lịch chuyển khoản và tải minh chứng.</p>}
              {result.lich_trinh_moi && <p className="mt-1 text-xs">Đã tạo lịch trình “{result.lich_trinh_moi.lt_ten}” để bạn đặt lại.</p>}
            </div>
          </div>
          <div className="flex justify-end">
            <button type="button" onClick={onClose} className="rounded-xl bg-brand-700 px-4 py-2 text-sm font-bold text-white hover:bg-brand-800">
              Đóng
            </button>
          </div>
        </div>
      ) : error && !preview ? (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700">{error.message}</p>
      ) : preview ? (
        <div className="space-y-3">
          {!preview.co_the_huy ? (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <div>
                <p className="font-bold">Đơn hàng chưa thể hủy</p>
                {preview.ly_do.map((text) => <p key={text}>• {text}</p>)}
              </div>
            </div>
          ) : (
            <>
              <ul className="space-y-2">{preview.don_con.map((sub) => <CancelSubRow key={sub.kdl_slug} sub={sub} />)}</ul>
              <div className="grid gap-1 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-sm sm:grid-cols-3">
                <div>Phí hủy<div className="text-base font-extrabold text-rose-700 tabular-nums">{formatCurrencyVND(preview.tong.phi_huy)}</div></div>
                <div>Hoàn lại<div className="text-base font-extrabold text-emerald-700 tabular-nums">{formatCurrencyVND(preview.tong.tien_hoan)}</div></div>
                <div>Chưa thanh toán<div className="text-base font-extrabold text-slate-700 tabular-nums">{formatCurrencyVND(preview.tong.cho_thanh_toan)}</div></div>
              </div>
              <div>
                <label htmlFor="cancel-reason" className="mb-1 block text-sm font-semibold text-slate-700">Lý do hủy (không bắt buộc)</label>
                <textarea id="cancel-reason" rows={2} maxLength={1000} value={lyDo} onChange={(event) => setLyDo(event.target.value)}
                  placeholder="Ví dụ: thay đổi kế hoạch gia đình"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
              </div>
              {needRefund && (
                <CancelPayeePicker
                  accounts={accounts}
                  banks={payees?.banks || []}
                  onLoadBanks={payees?.loadBanks}
                  onAddAccount={payees?.addAccount}
                  value={payeeKey}
                  onChange={setPayeeKey}
                />
              )}
              {error && <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error.message}</p>}
            </>
          )}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Giữ đơn
            </button>
            <button type="button" onClick={submit} disabled={!canSubmit}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-50">
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />} Xác nhận hủy đơn
            </button>
          </div>
        </div>
      ) : null}
    </CenterModal>
  );
}
