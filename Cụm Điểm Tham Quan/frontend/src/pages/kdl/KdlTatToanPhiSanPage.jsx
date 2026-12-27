import { useCallback, useEffect, useMemo, useState } from 'react';
import { HandCoins, Loader2, QrCode, Receipt, RefreshCw } from 'lucide-react';
import { useKdlSettlement } from '../../hooks/useKdlSettlement';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { SettlementEligibleTable } from '../../components/common/SettlementEligibleTable';
import { SettlementTicketTable } from '../../components/common/SettlementTicketTable';
import { SettlementTicketQrModal } from '../../components/common/SettlementTicketQrModal';
import { formatCurrencyVND } from '../../utils/formatters';

const STATUS_TABS = [
  { value: '', label: 'Tất cả' },
  { value: 'chua', label: 'Chờ thanh toán' },
  { value: 'da', label: 'Đã thanh toán' },
];

const TABS = [
  { value: 'phi-san', label: 'Tất toán phí sàn (PTTPS)', icon: Receipt },
  { value: 'tro-gia', label: 'Lịch sử nhận trợ giá (PTTG)', icon: HandCoins },
];

function Pager({ page, meta, onChange }) {
  if (!meta || meta.totalPages <= 1) return null;
  const btn = 'rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40';
  return (
    <div className="flex items-center justify-center gap-2 pt-1">
      <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)} className={btn}>Trang trước</button>
      <span className="text-xs font-semibold text-slate-500 tabular-nums">{page}/{meta.totalPages}</span>
      <button type="button" disabled={page >= meta.totalPages} onClick={() => onChange(page + 1)} className={btn}>Trang sau</button>
    </div>
  );
}

export default function KdlTatToanPhiSanPage() {
  const vm = useKdlSettlement();
  const toast = useToast();
  const [selected, setSelected] = useState([]);
  const [ghiChu, setGhiChu] = useState('');
  const [busy, setBusy] = useState(false);
  const [qrTicket, setQrTicket] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const isDev = import.meta.env.DEV;

  useEffect(() => {
    setSelected([]);
  }, [vm.data.cho_thanh_toan]);

  const toggle = useCallback((token) => {
    setSelected((cur) => (cur.includes(token) ? cur.filter((x) => x !== token) : [...cur, token]));
  }, []);

  const selectedTotal = useMemo(() => {
    const cents = vm.data.cho_thanh_toan
      .filter((r) => selected.includes(r.hd_token))
      .reduce((sum, r) => sum + Math.round(Number(r.phi_san) * 100), 0);
    return (cents / 100).toFixed(2);
  }, [vm.data.cho_thanh_toan, selected]);

  const runBusy = async (work) => {
    setBusy(true);
    try {
      await work();
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const createFee = () => {
    if (!selected.length) return;
    runBusy(async () => {
      const res = await vm.createFeeTicket({ hd_tokens: selected, ghi_chu: ghiChu.trim() || undefined });
      toast.success('Đã tạo phiếu tất toán phí sàn — quét VietQR để chuyển khoản');
      setSelected([]);
      setGhiChu('');
      setQrTicket(res?.phieu || null);
    });
  };

  const confirmCancel = () => runBusy(async () => {
    const ma = cancelTarget?.pttps_ma;
    await vm.cancelFeeTicket(ma);
    toast.success(`Đã hủy phiếu ${ma}`);
    setCancelTarget(null);
    if (qrTicket?.pttps_ma === ma) setQrTicket(null);
  });

  const simulateFee = () => runBusy(async () => {
    const ma = qrTicket?.pttps_ma;
    if (!ma) return;
    await vm.simulateFeeTicket(ma);
    toast.success(`SePay đã xác nhận phiếu ${ma}`);
    setQrTicket(null);
  });

  const isFeeTicket = Boolean(qrTicket?.pttps_ma);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 sm:text-2xl">
            <Receipt className="h-6 w-6 text-brand-700" /> Tất toán phí sàn qua SePay
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Gom các phần đơn đã hoàn thành để tất toán phí chiết khấu Sàn và theo dõi các khoản trợ giá Sàn trả cho KDL.
          </p>
        </div>
        <button
          type="button"
          onClick={() => vm.reload()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Làm mới
        </button>
      </div>

      <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => vm.setTab(t.value)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition sm:text-sm ${
                vm.tab === t.value ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              <Icon className="h-4 w-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {vm.error ? (
        <ErrorState message={vm.error.message} onRetry={vm.reload} />
      ) : vm.loading ? (
        <PageSkeleton rows={5} />
      ) : vm.tab === 'phi-san' ? (
        <div className="space-y-4">
          <p className="rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-medium text-brand-800">
            Chọn phần đơn đủ điều kiện rồi tạo phiếu <strong>PTTPS</strong>. Quét VietQR chuyển đúng số tiền vào tài khoản nhận tiền
            mặc định của Sàn kèm nội dung mã phiếu; SePay sẽ tự xác nhận thanh toán.
          </p>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-800">
                Phần đơn đủ điều kiện tất toán ({vm.data.cho_thanh_toan.length})
              </h2>
              <span className="text-xs font-semibold text-brand-800">
                Đang chọn {selected.length} phần đơn · Tạm tính {formatCurrencyVND(selectedTotal)}
              </span>
            </div>
            {vm.data.cho_thanh_toan.length === 0 ? (
              <EmptyState
                icon={Receipt}
                title="Chưa có phần đơn nào cần tất toán phí sàn"
                description="Phần đơn sẽ xuất hiện khi đã hoàn thành (hoặc đã hủy có thu phí hủy), có phí chiết khấu Sàn và không còn sự cố chưa xử lý."
              />
            ) : (
              <>
                <SettlementEligibleTable
                  kind="PTTPS"
                  rows={vm.data.cho_thanh_toan}
                  selected={selected}
                  onToggle={toggle}
                  onToggleAll={setSelected}
                  disabled={busy}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={ghiChu}
                    onChange={(e) => setGhiChu(e.target.value)}
                    maxLength={1000}
                    disabled={busy}
                    placeholder="Ghi chú phiếu (không bắt buộc)"
                    className="min-w-[220px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-700 focus:border-brand-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={createFee}
                    disabled={!selected.length || busy}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-2 text-xs font-bold text-white hover:bg-brand-800 disabled:opacity-50"
                  >
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <QrCode className="h-4 w-4" />}
                    Tạo phiếu &amp; mở VietQR
                  </button>
                </div>
              </>
            )}
          </section>

          <section className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-800">Lịch sử phiếu tất toán phí sàn (PTTPS)</h2>
              <div className="flex flex-wrap gap-1.5">
                {STATUS_TABS.map((t) => (
                  <button
                    key={t.value || 'all'}
                    type="button"
                    onClick={() => vm.changeStatus(t.value)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      vm.status === t.value
                        ? 'border-brand-700 bg-brand-700 text-white'
                        : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            {vm.data.phieu.length === 0 ? (
              <EmptyState
                icon={Receipt}
                title="Chưa có phiếu tất toán phí sàn"
                description="Tạo phiếu từ các phần đơn đủ điều kiện ở trên để bắt đầu thanh toán qua SePay."
              />
            ) : (
              <SettlementTicketTable
                kind="PTTPS"
                tickets={vm.data.phieu}
                onOpen={setQrTicket}
                onCancel={setCancelTarget}
              />
            )}
            <Pager page={vm.page} meta={vm.meta} onChange={vm.setPage} />
          </section>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-medium text-brand-800">
            Khoản trợ giá giảm giá Sàn được Admin Sàn chuyển trả về tài khoản nhận tiền mặc định của KDL. Khi phiếu{' '}
            <strong>PTTG</strong> được SePay xác nhận, trạng thái sẽ tự cập nhật tại đây.
          </p>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-slate-800">
              Phần đơn chờ Sàn trả trợ giá ({vm.data.cho_tra_tro_gia.length})
            </h2>
            {vm.data.cho_tra_tro_gia.length === 0 ? (
              <EmptyState
                icon={HandCoins}
                title="Chưa có phần đơn nào chờ trợ giá"
                description="Phần đơn có giảm giá Sàn và đã hoàn thành sẽ hiển thị khi chưa được gom vào phiếu trợ giá."
              />
            ) : (
              <SettlementEligibleTable kind="PTTG" rows={vm.data.cho_tra_tro_gia} selectable={false} />
            )}
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-slate-800">Lịch sử nhận trợ giá (PTTG)</h2>
            {vm.data.tro_gia.length === 0 ? (
              <EmptyState
                icon={HandCoins}
                title="Chưa có phiếu trợ giá nào"
                description="Phiếu trợ giá do Admin Sàn tạo sẽ hiển thị tại đây kèm VietQR và trạng thái thanh toán."
              />
            ) : (
              <SettlementTicketTable kind="PTTG" tickets={vm.data.tro_gia} onOpen={setQrTicket} />
            )}
          </section>
        </div>
      )}

      <SettlementTicketQrModal
        open={Boolean(qrTicket)}
        kind={isFeeTicket ? 'PTTPS' : 'PTTG'}
        ticket={qrTicket}
        onClose={() => setQrTicket(null)}
        onSimulate={simulateFee}
        simulating={busy}
        canSimulate={isDev && isFeeTicket}
      />

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Hủy phiếu tất toán phí sàn"
        message={`Hủy phiếu ${cancelTarget?.pttps_ma || ''}? Các phần đơn trong phiếu sẽ được mở lại để gom vào phiếu mới.`}
        confirmLabel="Hủy phiếu"
        loading={busy}
        onConfirm={confirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
