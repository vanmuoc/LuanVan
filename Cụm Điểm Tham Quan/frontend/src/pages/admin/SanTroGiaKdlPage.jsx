import { useCallback, useEffect, useMemo, useState } from 'react';
import { HandCoins, Loader2, QrCode, RefreshCw } from 'lucide-react';
import { useSanSubsidy } from '../../hooks/useSanSubsidy';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { SettlementEligibleTable } from '../../components/common/SettlementEligibleTable';
import { SettlementTicketTable } from '../../components/common/SettlementTicketTable';
import { SettlementTicketQrModal } from '../../components/common/SettlementTicketQrModal';
import { EntityNewTabLink } from '../../components/common/EntityNewTabLink';
import { formatCurrencyVND } from '../../utils/formatters';

const STATUS_TABS = [
  { value: '', label: 'Tất cả' },
  { value: 'chua', label: 'Chờ thanh toán' },
  { value: 'da', label: 'Đã thanh toán' },
];

function Pager({ page, meta, onChange }) {
  if (!meta || meta.totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-2 pt-1">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40"
      >
        Trang trước
      </button>
      <span className="text-xs font-semibold text-slate-500 tabular-nums">{page}/{meta.totalPages}</span>
      <button
        type="button"
        disabled={page >= meta.totalPages}
        onClick={() => onChange(page + 1)}
        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40"
      >
        Trang sau
      </button>
    </div>
  );
}

export default function SanTroGiaKdlPage() {
  const vm = useSanSubsidy();
  const toast = useToast();
  const [selected, setSelected] = useState([]);
  const [ghiChu, setGhiChu] = useState('');
  const [busy, setBusy] = useState(false);
  const [qrTicket, setQrTicket] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const isDev = import.meta.env.DEV;

  useEffect(() => {
    setSelected([]);
  }, [vm.data.cho_tra_tro_gia]);

  const toggle = useCallback((token) => {
    setSelected((cur) => (cur.includes(token) ? cur.filter((x) => x !== token) : [...cur, token]));
  }, []);

  const selectedTotal = useMemo(() => {
    const cents = vm.data.cho_tra_tro_gia
      .filter((r) => selected.includes(r.hd_token))
      .reduce((sum, r) => sum + Math.round(Number(r.giam_san) * 100), 0);
    return (cents / 100).toFixed(2);
  }, [vm.data.cho_tra_tro_gia, selected]);

  const selectedKdl = vm.data.kdl_options.find((o) => o.kdl_token === vm.kdlToken);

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

  const createSubsidy = () => {
    if (!vm.kdlToken || !selected.length) return;
    runBusy(async () => {
      const res = await vm.createSubsidyTicket({
        kdl_token: vm.kdlToken,
        hd_tokens: selected,
        ghi_chu: ghiChu.trim() || undefined,
      });
      toast.success('Đã tạo phiếu trợ giá — quét VietQR để chuyển tiền cho KDL');
      setSelected([]);
      setGhiChu('');
      setQrTicket(res?.phieu || null);
    });
  };

  const confirmCancel = () => runBusy(async () => {
    const ma = cancelTarget?.pttg_ma;
    await vm.cancelSubsidyTicket(ma);
    toast.success(`Đã hủy phiếu ${ma}`);
    setCancelTarget(null);
    if (qrTicket?.pttg_ma === ma) setQrTicket(null);
  });

  const simulateSubsidy = () => runBusy(async () => {
    const ma = qrTicket?.pttg_ma;
    if (!ma) return;
    await vm.simulateSubsidyTicket(ma);
    toast.success(`SePay đã xác nhận chuyển trợ giá ${ma}`);
    setQrTicket(null);
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 sm:text-2xl">
            <HandCoins className="h-6 w-6 text-brand-700" /> Trả trợ giá Giảm giá Sàn cho KDL
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Chọn Khu du lịch, gom các phần đơn đã hoàn thành có giảm giá Sàn và chuyển trả qua VietQR SePay (mã PTTG).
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

      <p className="rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-medium text-brand-800">
        Tài khoản thụ hưởng là tài khoản nhận tiền SePay mặc định của KDL tại thời điểm tạo phiếu; phiếu lưu cố định STK này để
        đối soát webhook. Khi SePay xác nhận đủ tiền, phiếu tự chuyển sang Đã thanh toán và báo cho cả Sàn &amp; KDL.
      </p>

      <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <label className="block w-full space-y-1 sm:w-80">
          <span className="text-xs font-bold text-slate-700">Khu du lịch cần trả trợ giá</span>
          <select
            value={vm.kdlToken}
            onChange={(e) => vm.changeKdl(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none"
          >
            <option value="">— Chọn Khu du lịch —</option>
            {vm.data.kdl_options.map((o) => (
              <option key={o.kdl_token} value={o.kdl_token}>{o.kdl_ten}</option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((t) => (
            <button
              key={t.value || 'all'}
              type="button"
              onClick={() => vm.changeStatus(t.value)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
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

      {vm.error ? (
        <ErrorState message={vm.error.message} onRetry={vm.reload} />
      ) : vm.loading ? (
        <PageSkeleton rows={5} />
      ) : (
        <div className="space-y-4">
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex flex-wrap items-center gap-1 text-sm font-bold text-slate-800">
                <span>Phần đơn chờ trả trợ giá{selectedKdl ? ' —' : ''}</span>
                {selectedKdl && (
                  <EntityNewTabLink
                    type="kdl"
                    slug={selectedKdl.kdl_token}
                    label={selectedKdl.kdl_ten}
                    className="text-sm font-bold"
                  />
                )}
                <span>({vm.data.cho_tra_tro_gia.length})</span>
              </h2>
              <span className="text-xs font-semibold text-brand-800">
                Đang chọn {selected.length} phần đơn · Tạm tính {formatCurrencyVND(selectedTotal)}
              </span>
            </div>
            {!vm.kdlToken ? (
              <EmptyState
                icon={HandCoins}
                title="Chọn Khu du lịch để xem phần đơn chờ trợ giá"
                description="Chọn một KDL ở ô phía trên để gom các phần đơn đã hoàn thành có phát sinh giảm giá Sàn."
              />
            ) : vm.data.cho_tra_tro_gia.length === 0 ? (
              <EmptyState
                icon={HandCoins}
                title="KDL này chưa có phần đơn nào chờ trả trợ giá"
                description="Phần đơn đã hoàn thành, có giảm giá Sàn và chưa gắn phiếu PTTG sẽ xuất hiện tại đây."
              />
            ) : (
              <>
                <SettlementEligibleTable
                  kind="PTTG"
                  rows={vm.data.cho_tra_tro_gia}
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
                    placeholder="Ghi chú phiếu trợ giá (không bắt buộc)"
                    className="min-w-[220px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-700 focus:border-brand-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={createSubsidy}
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
            <h2 className="text-sm font-bold text-slate-800">Lịch sử phiếu trả trợ giá (PTTG)</h2>
            {vm.data.phieu.length === 0 ? (
              <EmptyState
                icon={HandCoins}
                title="Chưa có phiếu trợ giá nào"
                description="Tạo phiếu từ các phần đơn đủ điều kiện để bắt đầu chuyển tiền trợ giá cho KDL."
              />
            ) : (
              <SettlementTicketTable
                kind="PTTG"
                tickets={vm.data.phieu}
                onOpen={setQrTicket}
                onCancel={setCancelTarget}
                showKdl
              />
            )}
            <Pager page={vm.page} meta={vm.meta} onChange={vm.setPage} />
          </section>
        </div>
      )}

      <SettlementTicketQrModal
        open={Boolean(qrTicket)}
        kind="PTTG"
        ticket={qrTicket}
        onClose={() => setQrTicket(null)}
        onSimulate={simulateSubsidy}
        simulating={busy}
        canSimulate={isDev}
      />

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Hủy phiếu trả trợ giá"
        message={`Hủy phiếu ${cancelTarget?.pttg_ma || ''}? Các phần đơn trong phiếu sẽ được mở lại để gom vào phiếu mới.`}
        confirmLabel="Hủy phiếu"
        loading={busy}
        onConfirm={confirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
