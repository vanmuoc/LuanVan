import { useState } from 'react';
import { AlertOctagon, HandCoins, Scale, Search, Upload } from 'lucide-react';
import { useSanIncidents } from '../../hooks/useIncidentRefund';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { EntityNewTabLink } from '../../components/common/EntityNewTabLink';
import { RefundStatusBadge, REFUND_STATUS_TABS } from '../../components/common/RefundStatusBadge';
import { RefundVietQrProofModal } from '../../components/common/RefundVietQrProofModal';
import { IncidentDecisionModal } from '../../components/san/IncidentDecisionModal';
import { DisputeResolveModal } from '../../components/san/DisputeResolveModal';
import { formatCurrencyVND, formatDateTimeVN } from '../../utils/formatters';

const INCIDENT_TABS = [
  { value: '', label: 'Tất cả' },
  { value: 'CHUA_XU_LY', label: 'Chờ xử lý' },
  { value: 'DA_XU_LY', label: 'Đã xử lý' },
];

export default function SanSuCoHoanTienPage() {
  const vm = useSanIncidents();
  const toast = useToast();
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [proofTarget, setProofTarget] = useState(null);
  const [resolveTarget, setResolveTarget] = useState(null);

  const openIncident = async (row) => {
    try {
      setSelectedIncident(await vm.loadIncidentDetail(row.su_co_token));
    } catch (err) {
      toast.error(toApiError(err).message);
    }
  };

  const tabs = vm.tab === 'su-co' ? INCIDENT_TABS : REFUND_STATUS_TABS;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-xl sm:text-2xl font-extrabold text-slate-900">
          <AlertOctagon className="h-6 w-6 text-brand-700" />
          Sự cố &amp; Hoàn tiền Khách hàng
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Thẩm định yêu cầu sự cố, lưu biên lai chuyển hoàn thay KDL và phân xử khiếu nại chưa nhận tiền.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          <button type="button" onClick={() => vm.changeTab('su-co')} className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs sm:text-sm font-bold transition ${vm.tab === 'su-co' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}>
            <AlertOctagon className="h-4 w-4" /> Yêu cầu sự cố
          </button>
          <button type="button" onClick={() => vm.changeTab('hoan-tien')} className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs sm:text-sm font-bold transition ${vm.tab === 'hoan-tien' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}>
            <HandCoins className="h-4 w-4" /> Phiếu hoàn tiền
          </button>
        </div>

        <label className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={vm.q}
            onChange={(e) => vm.changeQuery(e.target.value)}
            placeholder="Tìm theo tiêu đề, KDL, khách..."
            className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.value || 'all'}
            type="button"
            onClick={() => vm.changeStatus(t.value)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              vm.status === t.value ? 'border-brand-700 bg-brand-700 text-white' : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {vm.error ? (
        <ErrorState message={vm.error.message} onRetry={vm.reload} />
      ) : vm.loading ? (
        <PageSkeleton rows={5} />
      ) : vm.items.length === 0 ? (
        <EmptyState
          icon={vm.tab === 'su-co' ? AlertOctagon : HandCoins}
          title={vm.tab === 'su-co' ? 'Chưa có yêu cầu sự cố nào' : 'Chưa có phiếu hoàn tiền nào'}
          description="Khi phát sinh báo cáo sự cố hoặc hủy đơn có tiền thừa, danh sách sẽ hiển thị tại đây."
        />
      ) : vm.tab === 'su-co' ? (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-slate-50 text-xs font-bold text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">Tiêu đề sự cố</th>
                <th className="px-4 py-3 text-left">Khu du lịch</th>
                <th className="px-4 py-3 text-left">Khách hàng</th>
                <th className="px-4 py-3 text-right">Đã trả / Còn lại</th>
                <th className="px-4 py-3 text-left">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vm.items.map((row) => (
                <tr key={row.su_co_token} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{row.tieu_de}</p>
                    <p className="text-xs text-slate-400">{formatDateTimeVN(row.thoidiem_lap)} · {row.so_minh_chung} ảnh</p>
                  </td>
                  <td className="px-4 py-3"><EntityNewTabLink type="kdl" slug={row.kdl_slug} label={row.kdl_ten} className="text-xs font-semibold" /></td>
                  <td className="px-4 py-3 text-xs"><p className="font-semibold text-slate-800">{row.kh_ten}</p><p className="text-slate-500">{row.kh_sdt}</p></td>
                  <td className="px-4 py-3 text-right text-xs tabular-nums">
                    <p className="font-semibold text-slate-700">{formatCurrencyVND(row.da_thanh_toan)}</p>
                    <p className="text-brand-700 font-bold">Còn {formatCurrencyVND(row.con_lai)}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${row.da_xu_ly ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-800'}`}>
                      {row.da_xu_ly ? 'Đã xử lý' : 'Chờ thẩm định'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => openIncident(row)} className="rounded-lg bg-brand-700 hover:bg-brand-800 px-3 py-1.5 text-xs font-bold text-white">
                      {row.da_xu_ly ? 'Xem' : 'Thẩm định'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-slate-50 text-xs font-bold text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">Phiếu hoàn</th>
                <th className="px-4 py-3 text-left">Khu du lịch</th>
                <th className="px-4 py-3 text-left">Khách hàng</th>
                <th className="px-4 py-3 text-right">Số tiền hoàn</th>
                <th className="px-4 py-3 text-left">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vm.items.map((row) => (
                <tr key={row.ht_token} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{row.ht_kdl_ten}</p>
                    <p className="text-xs text-slate-400">{row.la_su_co ? 'Hoàn sự cố' : 'Hoàn hủy đơn'} · {formatDateTimeVN(row.thoidiem_lap)}</p>
                  </td>
                  <td className="px-4 py-3"><EntityNewTabLink type="kdl" slug={row.kdl_slug} label={row.kdl_ten} className="text-xs font-semibold" /></td>
                  <td className="px-4 py-3 text-xs"><p className="font-semibold text-slate-800">{row.kh_ten}</p><p className="text-slate-500">{row.ngan_hang?.so_tai_khoan}</p></td>
                  <td className="px-4 py-3 text-right font-extrabold text-accent-600 tabular-nums">{formatCurrencyVND(row.so_tien)}</td>
                  <td className="px-4 py-3"><RefundStatusBadge status={row.trang_thai} /></td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      {['CHO_CHUYEN_TIEN', 'KHIEU_NAI_CHUA_NHAN'].includes(row.trang_thai) && (
                        <button type="button" onClick={() => setProofTarget(row)} className="inline-flex items-center gap-1 rounded-lg border border-brand-300 bg-brand-50 px-2.5 py-1.5 text-xs font-bold text-brand-800 hover:bg-brand-100">
                          <Upload className="h-3.5 w-3.5" /> Chuyển thay
                        </button>
                      )}
                      {row.trang_thai === 'KHIEU_NAI_CHUA_NHAN' && (
                        <button type="button" onClick={() => setResolveTarget(row)} className="inline-flex items-center gap-1 rounded-lg bg-rose-600 hover:bg-rose-700 px-2.5 py-1.5 text-xs font-bold text-white">
                          <Scale className="h-3.5 w-3.5" /> Phân xử
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {vm.meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button type="button" disabled={vm.page <= 1} onClick={() => vm.setPage(vm.page - 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold disabled:opacity-40">Trước</button>
          <span className="text-xs font-semibold text-slate-500 tabular-nums">{vm.page}/{vm.meta.totalPages}</span>
          <button type="button" disabled={vm.page >= vm.meta.totalPages} onClick={() => vm.setPage(vm.page + 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold disabled:opacity-40">Sau</button>
        </div>
      )}

      <IncidentDecisionModal
        open={Boolean(selectedIncident)}
        incident={selectedIncident}
        onClose={() => setSelectedIncident(null)}
        onDecide={async (token, payload) => {
          await vm.decideIncident(token, payload);
          toast.success(payload.chap_nhan ? 'Đã duyệt sự cố và tạo phiếu hoàn tiền' : 'Đã từ chối yêu cầu sự cố');
        }}
      />
      <RefundVietQrProofModal
        open={Boolean(proofTarget)}
        refund={proofTarget}
        title="Sàn chuyển tiền hoàn thay KDL"
        onClose={() => setProofTarget(null)}
        onSubmit={async (htToken, payload) => {
          await vm.saveProof(htToken, payload);
          toast.success('Đã lưu minh chứng chuyển tiền thay KDL');
        }}
      />
      <DisputeResolveModal
        open={Boolean(resolveTarget)}
        refund={resolveTarget}
        onClose={() => setResolveTarget(null)}
        onResolve={async (htToken, payload) => {
          await vm.resolveDispute(htToken, payload);
          toast.success('Đã lưu kết luận phân xử');
        }}
      />
    </div>
  );
}
