import { Link } from 'react-router-dom';
import {
  Wallet, ReceiptText, Ticket, Star, Users, TrendingUp, AlertTriangle, RefreshCw, ArrowRight, QrCode,
} from 'lucide-react';
import { useKdlStats } from '../../hooks/useKdlStats';
import { StatKpiGrid } from '../../components/common/StatKpiGrid';
import { RevenueBarChartSvg } from '../../components/common/RevenueBarChartSvg';
import { RatingDistributionCard } from '../../components/common/RatingDistributionCard';
import { StatsRankTable } from '../../components/common/StatsRankTable';
import { EntityNewTabLink } from '../../components/common/EntityNewTabLink';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ErrorState } from '../../components/common/EmptyState';
import { formatCurrencyVND } from '../../utils/formatters';
import { ROUTES } from '../../constants/routes';

const INPUT = 'rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500';
const NHOM = [
  { value: 'ngay', label: 'Theo ngày' },
  { value: 'thang', label: 'Theo tháng' },
  { value: 'quy', label: 'Theo quý' },
  { value: 'nam', label: 'Theo năm' },
];

const money = (value) => formatCurrencyVND(value);
const so = (value) => new Intl.NumberFormat('vi-VN').format(Number(value || 0));

const productColumns = (type, slugKey) => [
  {
    key: 'ten',
    label: 'Tên',
    render: (row) => <EntityNewTabLink type={type} slug={row[slugKey]} label={row.ten} />,
  },
  { key: 'doanh_thu', label: 'Doanh thu', align: 'right', render: (row) => money(row.doanh_thu) },
  { key: 'so_ve', label: 'Vé', align: 'right', render: (row) => so(row.so_ve) },
  { key: 'luot_thich', label: 'Lượt thích', align: 'right', render: (row) => so(row.luot_thich) },
  {
    key: 'sao',
    label: 'Sao',
    align: 'right',
    render: (row) => (row.sao === null || row.sao === undefined ? '—' : Number(row.sao).toFixed(2)),
  },
];

const weakColumns = () => [
  {
    key: 'ten',
    label: 'Sản phẩm',
    render: (row) => (
      <EntityNewTabLink
        type={row.loai}
        slug={row.loai === 'dich-vu' ? row.dvkdl_slug : row.dtq_slug}
        label={row.ten}
      />
    ),
  },
  { key: 'so_danh_gia', label: 'Số đánh giá', align: 'right', render: (row) => so(row.so_danh_gia) },
  {
    key: 'sao',
    label: 'Điểm TB',
    align: 'right',
    render: (row) => <span className="font-bold text-rose-600">{Number(row.sao || 0).toFixed(2)} ★</span>,
  },
];

export default function KdlStatisticsPage() {
  const { filters, setFilter, resetFilters, data, loading, error, reload } = useKdlStats();

  if (loading && !data) return <PageSkeleton rows={4} />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  const kpi = data?.kpi;
  if (!kpi) return <ErrorState message="Không tải được số liệu thống kê." onRetry={reload} />;

  const moneyKpis = [
    { label: 'GMV (đơn đã thanh toán/hoàn thành)', value: money(kpi.tien.gmv), icon: Wallet, tone: 'ocean' },
    { label: 'Doanh thu ròng thực nhận (sau hoàn sự cố)', value: money(kpi.tien.thuc_nhan), icon: TrendingUp, tone: 'emerald', hint: 'Giữ nguyên giá trị gốc trên hóa đơn để đối chiếu' },
    { label: 'Phí chiết khấu Sàn', value: money(kpi.tien.phi_san), icon: ReceiptText, tone: 'amber' },
    { label: 'Trợ giá Voucher Sàn trong kỳ', value: money(kpi.tien.tro_gia_san), icon: ReceiptText, tone: 'brand' },
  ];

  const opsKpis = [
    { label: 'Tổng đơn của KDL', value: so(kpi.don.tong), icon: ReceiptText, hint: `${so(kpi.don.hoan_thanh)} hoàn thành · ${so(kpi.don.da_thanh_toan)} đã thanh toán · ${so(kpi.don.da_huy)} đã hủy` },
    { label: 'Vé đã phát hành', value: so(kpi.ve.tong), icon: Ticket, tone: 'brand' },
    { label: 'Tỷ lệ khách đến check-in', value: `${kpi.ve.ty_le_checkin}%`, icon: QrCode, tone: 'emerald', hint: `${so(kpi.ve.da_checkin)} vé đã check-in` },
    { label: 'Điểm đánh giá hiện tại', value: `${Number(kpi.danh_gia.diem || 0).toFixed(2)} / 5`, icon: Star, tone: 'amber', hint: `${so(kpi.theo_doi)} du khách theo dõi` },
  ];

  const debtKpis = [
    { label: 'Phí sàn chưa tất toán', value: money(kpi.phi_san_chua_tat_toan), icon: ReceiptText, tone: 'rose' },
    { label: 'Trợ giá Voucher Sàn chờ nhận', value: money(kpi.tro_gia_cho_nhan), icon: Wallet, tone: 'amber' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Thống kê &amp; Báo cáo KDL</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Doanh thu, vé, check-in và chất lượng dịch vụ của Khu du lịch — số liệu lấy trực tiếp từ đơn hàng thật.
          </p>
        </div>
        <Link
          to={ROUTES.KDL_DON_HANG}
          className="touch-target inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold shadow-sm shrink-0"
        >
          <span>Đơn hàng &amp; Check-in vé</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-end gap-3">
        <label className="space-y-1 text-xs font-semibold text-slate-600">
          <span>Từ ngày</span>
          <input type="date" value={filters.tu_ngay} onChange={(e) => setFilter('tu_ngay', e.target.value)} className={`${INPUT} w-full`} />
        </label>
        <label className="space-y-1 text-xs font-semibold text-slate-600">
          <span>Đến ngày</span>
          <input type="date" value={filters.den_ngay} onChange={(e) => setFilter('den_ngay', e.target.value)} className={`${INPUT} w-full`} />
        </label>
        <label className="space-y-1 text-xs font-semibold text-slate-600">
          <span>Nhóm theo</span>
          <select value={filters.nhom_theo} onChange={(e) => setFilter('nhom_theo', e.target.value)} className={`${INPUT} w-full`}>
            {NHOM.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <button type="button" onClick={resetFilters} className={`${INPUT} hover:bg-slate-50`}>30 ngày gần nhất</button>
        <button type="button" onClick={reload} className={`${INPUT} inline-flex items-center gap-1.5 hover:bg-slate-50`}>
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      <StatKpiGrid items={moneyKpis} />
      <StatKpiGrid items={opsKpis} />
      {debtKpis.length > 0 && <StatKpiGrid items={debtKpis} columns={2} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3 mb-1">
            <h3 className="text-sm font-bold text-slate-900">Xu hướng GMV &amp; phí sàn theo kỳ</h3>
            <span className="text-xs text-slate-500">{data.xu_huong.length} kỳ</span>
          </div>
          <RevenueBarChartSvg
            data={data.xu_huong}
            series={[
              { key: 'gmv', label: 'GMV', color: '#0e7490' },
              { key: 'phi_san', label: 'Phí sàn', color: '#f59e0b' },
            ]}
          />
        </div>
        <RatingDistributionCard phanBo={kpi.danh_gia.phan_bo} diem={kpi.danh_gia.diem} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <StatsRankTable
          title="Top dịch vụ theo doanh thu"
          subtitle="Bấm tên để mở trang chi tiết ở tab mới"
          rows={data.top_dich_vu}
          columns={productColumns('dich-vu', 'dvkdl_slug')}
          empty="Chưa có dịch vụ phát sinh doanh thu trong khoảng thời gian này."
        />
        <StatsRankTable
          title="Top điểm tham quan theo doanh thu"
          subtitle="Bấm tên để mở trang chi tiết ở tab mới"
          rows={data.top_diem_tham_quan}
          columns={productColumns('diem-tham-quan', 'dtq_slug')}
          empty="Chưa có điểm tham quan phát sinh doanh thu trong khoảng thời gian này."
        />
      </div>

      <StatsRankTable
        title="Sản phẩm cần cải thiện chất lượng"
        subtitle="Điểm trung bình dưới 3.0 sao — ưu tiên xử lý phản hồi của du khách"
        rows={data.can_cai_thien}
        columns={weakColumns()}
        empty="Không có sản phẩm nào bị đánh giá dưới 3.0 sao. Tiếp tục giữ chất lượng!"
      />

      {data.can_cai_thien.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-sm text-amber-900">
            <p className="font-bold">Có {data.can_cai_thien.length} sản phẩm cần cải thiện.</p>
            <p className="mt-0.5">
              Vào mục <Link to={ROUTES.KDL_DANH_GIA} className="font-semibold underline">Đánh giá &amp; Phản hồi</Link> để
              trả lời du khách và cải thiện chất lượng phục vụ.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
