import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CalendarRange, CheckCircle2, HandCoins, Loader2, QrCode, RefreshCw } from 'lucide-react';
import { useKdlOrders } from '../../hooks/useKdlOrders';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { ErrorState } from '../../components/common/EmptyState';
import { OrderStatusBadge } from '../../components/common/OrderStatusBadge';
import { KdlOrderListSection } from '../../components/kdl/KdlOrderListSection';
import { KdlTicketCheckinTable } from '../../components/kdl/KdlTicketCheckinTable';
import { KdlRefundListSection } from '../../components/kdl/KdlRefundListSection';
import { QrCameraScannerModal } from '../../components/kdl/QrCameraScannerModal';
import { formatCurrencyVND, formatDateVN, formatDateTimeVN } from '../../utils/formatters';

function DetailPanel({ orders, selected, setSelected, ghichu, setGhichu, submitting, actions }) {
  const d = orders.detail;
  const unchecked = d.ve.filter((ticket) => !ticket.da_checkin);
  const canCheckin = d.trang_thai === 'DA_THANH_TOAN';
  const allSelected = unchecked.length > 0 && selected.length === unchecked.length;
  const toggle = (maVe) => setSelected((cur) => (cur.includes(maVe) ? cur.filter((x) => x !== maVe) : [...cur, maVe]));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={orders.closeDetail}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          <ArrowLeft className="w-3.5 h-3.5" /> Danh sách đơn
        </button>
        <div className="flex gap-2">
          <button type="button" onClick={actions.openScan}
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-300 px-3 py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-50">
            <QrCode className="w-3.5 h-3.5" /> Quét QR
          </button>
          <button type="button" onClick={orders.refreshDetail}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            <RefreshCw className="w-3.5 h-3.5" /> Làm mới
          </button>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">{d.lt_ten}</h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-slate-500 tabular-nums">
              <CalendarRange className="w-3.5 h-3.5" /> {formatDateVN(d.lt_ngaybatdau)} → {formatDateVN(d.lt_ngayketthuc)}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Khách: <span className="font-semibold text-slate-800">{d.kh_ten}</span> · <span className="tabular-nums">{d.kh_sdt}</span>
            </p>
          </div>
          <OrderStatusBadge status={d.trang_thai} />
        </div>
        <div className="mt-3 grid gap-1.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
          <span>Mã đối soát: <span className="font-mono font-semibold text-slate-900">{d.ma_doi_soat}</span></span>
          <span>Khách thanh toán: <span className="font-semibold text-slate-800">{formatCurrencyVND(d.tong.thanh_toan)}</span></span>
          <span>KDL thực nhận: <span className="font-semibold text-slate-800">{formatCurrencyVND(d.tong.tien_kdl_thuc_nhan)}</span></span>
          <span>Đã check-in: <span className="font-semibold text-slate-800">{d.ve_da_checkin}/{d.ve_tong} vé</span></span>
          <span>Lập lúc: <span className="font-semibold text-slate-800">{formatDateTimeVN(d.thoidiemlap)}</span></span>
        </div>
      </section>

      {d.trang_thai === 'HOAN_THANH' && (
        <p className="flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-800">
          <CheckCircle2 className="w-4 h-4" /> Phần đơn đã hoàn thành — vé đã ghi nhận check-in.
        </p>
      )}

      {canCheckin && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-700 focus:ring-brand-500"
                checked={allSelected} disabled={!unchecked.length || submitting}
                onChange={() => setSelected(allSelected ? [] : unchecked.map((ticket) => ticket.ma_ve))} />
              Chọn tất cả vé chưa check-in ({unchecked.length})
            </label>
            <span className="text-xs font-semibold text-brand-800">Đang chọn {selected.length} vé</span>
          </div>
          <input value={ghichu} onChange={(e) => setGhichu(e.target.value)} maxLength={500} disabled={submitting}
            placeholder="Ghi chú check-in (ví dụ: khách đến trễ ca sáng, đã xác nhận qua điện thoại)"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-700 focus:border-brand-500 focus:outline-none" />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={actions.checkin} disabled={!selected.length || submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-2 text-xs font-bold text-white hover:bg-brand-800 disabled:opacity-50">
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} Check-in vé đã chọn
            </button>
            <button type="button" onClick={actions.undo} disabled={!selected.length || submitting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 px-3 py-2 text-xs font-bold text-amber-700 hover:bg-amber-50 disabled:opacity-50">
              Hoàn tác check-in
            </button>
            <button type="button" onClick={actions.complete} disabled={submitting || !d.co_the_chot}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
              title={d.co_the_chot ? 'Chốt hoàn tất phần đơn' : 'Chỉ chốt được sau khi qua giờ kết thúc ca phục vụ cuối cùng'}>
              Chốt hoàn tất quá giờ
            </button>
          </div>
          {!d.co_the_chot && (
            <p className="text-[11px] text-slate-500">Nút chốt hoàn tất chỉ bật khi đã qua giờ kết thúc ca phục vụ cuối cùng của KDL trong đơn.</p>
          )}
        </section>
      )}

      <KdlTicketCheckinTable tickets={d.ve} selected={selected} onToggle={toggle} disabled={!canCheckin || submitting} />

      {d.lich_su.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800">Lịch sử trạng thái phần đơn</h3>
          <ul className="mt-2 space-y-1.5">
            {d.lich_su.map((entry, index) => (
              <li key={`${entry.trang_thai}:${index}`} className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                <OrderStatusBadge status={entry.trang_thai} />
                <span>{formatDateTimeVN(entry.thoidiem)}</span>
                {entry.ghichu && <span>· {entry.ghichu}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function KdlOrdersCheckinPage() {
  const orders = useKdlOrders();
  const toast = useToast();
  const [selected, setSelected] = useState([]);
  const [ghichu, setGhichu] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [tab, setTab] = useState('orders');

  useEffect(() => {
    setSelected([]);
    setGhichu('');
  }, [orders.detail?.hd_token]);

  const run = useCallback(async (work, successMessage) => {
    setSubmitting(true);
    try {
      await work();
      toast.success(successMessage);
      setSelected([]);
      setGhichu('');
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  }, [toast]);

  const openScan = useCallback(() => { setScanError(''); setScanning(true); }, []);

  const onDetected = useCallback(async (code) => {
    setSubmitting(true);
    setScanError('');
    try {
      const maVe = await orders.scan(code);
      setSelected(maVe ? [maVe] : []);
      setScanning(false);
      toast.success(`Đã mở vé ${maVe}`);
    } catch (err) {
      setScanError(toApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  }, [orders.scan, toast]);

  const actions = {
    checkin: () => run(() => orders.checkin(selected, ghichu.trim() || null), 'Đã check-in vé đã chọn'),
    undo: () => run(() => orders.undo(selected), 'Đã hoàn tác check-in'),
    complete: () => run(() => orders.complete(), 'Đã chốt hoàn tất phần đơn'),
    openScan,
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
            <QrCode className="w-6 h-6 text-brand-700" /> Đơn hàng & Check-in vé
          </h1>
          <p className="mt-1 text-sm text-slate-600">Soát vé điện tử của khách, check-in theo đoàn và tự chốt hoàn tất khi hết ca.</p>
        </div>
        {!orders.detail && (
          <div className="flex gap-2">
            <button type="button" onClick={openScan}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-800">
              <QrCode className="w-3.5 h-3.5" /> Quét mã vé
            </button>
            <button type="button" onClick={() => orders.reload()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <RefreshCw className="w-3.5 h-3.5" /> Làm mới
            </button>
          </div>
        )}
      </div>

      {orders.detailError && <ErrorState message={orders.detailError.message} onRetry={orders.refreshDetail} />}
      {orders.detailLoading && (
        <p className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" /> Đang tải phần đơn…
        </p>
      )}

      {orders.detail ? (
        <DetailPanel orders={orders} selected={selected} setSelected={setSelected} ghichu={ghichu}
          setGhichu={setGhichu} submitting={submitting} actions={actions} />
      ) : (
        <div className="space-y-4">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button type="button" onClick={() => setTab('orders')} className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs sm:text-sm font-bold transition ${tab === 'orders' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}>
              <QrCode className="w-4 h-4" /> Đơn hàng &amp; Check-in
            </button>
            <button type="button" onClick={() => setTab('refunds')} className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs sm:text-sm font-bold transition ${tab === 'refunds' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}>
              <HandCoins className="w-4 h-4" /> Phiếu hoàn tiền
            </button>
          </div>
          {tab === 'orders' ? <KdlOrderListSection orders={orders} onOpen={orders.loadDetail} /> : <KdlRefundListSection />}
        </div>
      )}

      <QrCameraScannerModal open={scanning} onClose={() => setScanning(false)}
        onDetected={onDetected} busy={submitting} error={scanError} />
    </div>
  );
}
