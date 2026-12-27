import { Link } from 'react-router-dom';
import {
  Wallet, ReceiptText, Percent, TrendingUp, Users, Store, RefreshCw, AlertTriangle, ArrowRight, ShieldAlert,
} from 'lucide-react';
import { useSanStats } from '../../hooks/useSanStats';
import { StatKpiGrid } from '../../components/common/StatKpiGrid';
import { RevenueBarChartSvg } from '../../components/common/RevenueBarChartSvg';
import { StatsRankTable } from '../../components/common/StatsRankTable';
import { EntityNewTabLink } from '../../components/common/EntityNewTabLink';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ErrorState } from '../../components/common/EmptyState';
import { formatCurrencyVND } from '../../utils/formatters';
import { ROUTES } from '../../constants/routes';

const INPUT = 'rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-ocean-500';
const NHOM = [
  { value: 'ngay', label: 'Theo ngày' },
  { value: 'thang', label: 'Theo tháng' },
  { value: 'quy', label: 'Theo quý' },
  { value: 'nam', label: 'Theo năm' },
];

const money = (value) => formatCurrencyVND(value);
const so = (value) => new Intl.NumberFormat('vi-VN').format(Number(value || 0));

const kdlColumns = [
  {
    key: 'ten',
    label: 'Khu du lịch',
    render: (row) => <EntityNewTabLink type="kdl" slug={row.kdl_slug} label={row.ten} />,
  },
  { key: 'doanh_thu', label: 'GMV', align: 'right', render: (row) => money(row.doanh_thu) },
  { key: 'hoa_hong', label: 'Hoa hồng', align: 'right', render: (row) => money(row.hoa_hong) },
  { key: 'so_don', label: 'Đơn', align: 'right', render: (row) => so(row.so_don) },
  { key: 'sao', label: 'Sao', align: 'right', render: (row) => Number(row.sao || 0).toFixed(2) },
];

const productColumns = (type, slugKey) => [
  {
    key: 'ten',
    label: 'Tên',
    render: (row) => <EntityNewTabLink type={type} slug={row[slugKey]} label={row.ten} />,
  },
  { key: 'doanh_thu', label: 'Doanh thu', align: 'right', render: (row) => money(row.doanh_thu) },
  { key: 'so_ve', label: 'Vé', align: 'right', render: (row) => so(row.so_ve) },
  {
    key: 'sao',
    label: 'Sao',
    align: 'right',
    render: (row) => (row.sao === null || row.sao === undefined ? '—' : Number(row.sao).toFixed(2)),
  },
];

const alertColumns = [
  {
    key: 'ten',
    label: 'Khu du lịch',
    render: (row) => <EntityNewTabLink type="kdl" slug={row.kdl_slug} label={row.ten} />,
  },
  {
    key: 'ly_do',
    label: 'Lý do cảnh báo',
    render: (row) => (
      <ul className="list-disc pl-4 space-y-0.5 text-rose-700">
        {row.ly_do.map((reason) => <li key={reason}>{reason}</li>)}
      </ul>
    ),
  },
  {
    key: 'so_su_co',
    label: 'Sự cố',
    align: 'right',
    render: (row) => so(row.so_su_co),
  },
  {
    key: 'ty_le_huy',
    label: 'Tỷ lệ hủy',
    align: 'right',
    render: (row) => `${row.ty_le_huy}%`,
  },
];

const weakColumns = [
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

export default function SanStatisticsPage() {
  const { filters, setFilter, resetFilters, data, loading, error, reload } = useSanStats();

  if (loading && !data) return <PageSkeleton rows={4} />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  const kpi = data?.kpi;
  if (!kpi) return <ErrorState message="Không tải được số liệu thống kê toàn sàn." onRetry={reload} />;

  const moneyKpis = [
    { label: 'Tổng GMV toàn sàn', value: money(kpi.gmv), icon: Wallet, tone: 'ocean', hint: `${so(kpi.so_don)} đơn đã thanh toán/hoàn thành` },
    { label: 'Hoa hồng chiết khấu Sàn', value: money(kpi.hoa_hong), icon: Percent, tone: 'brand' },
    { label: 'Hoa hồng đã thu qua SePay', value: money(kpi.da_thu), icon: ReceiptText, tone: 'emerald' },
    { label: 'Công nợ phí sàn chưa thu', value: money(kpi.cong_no), icon: ShieldAlert, tone: 'rose' },
  ];

  const subsidyKpis = [
    { label: 'Trợ giá Voucher Sàn trong kỳ', value: money(kpi.tro_gia_san), icon: ReceiptText, tone: 'amber' },
    { label: 'Trợ giá đã quyết toán', value: money(kpi.tro_gia_da_quyet_toan), icon: TrendingUp, tone: 'emerald' },
    { label: 'Trợ giá chờ quyết toán', value: money(kpi.tro_gia_cho_quyet_toan), icon: ReceiptText, tone: 'amber' },
  ];

  const partnerKpis = [
    { label: 'Khu du lịch trên sàn', value: so(kpi.so_kdl), icon: Store, tone: 'ocean' },
    { label: 'Khách hàng', value: so(kpi.so_kh), icon: Users, tone: 'brand' },
    { label: 'Dịch vụ đã duyệt', value: so(kpi.so_dv), icon: ReceiptText, tone: 'emerald' },
    { label: 'Điểm tham quan đã duyệt', value: so(kpi.so_dtq), icon: Store, tone: 'emerald' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Thống kê toàn sàn</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            GMV, hoa hồng, trợ giá Voucher Sàn, xếp hạng đối tác và cảnh báo chất lượng.
          </p>
        </div>
        <Link
          to={ROUTES.SAN_HOA_DON}
          className="touch-target inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-ocean-700 hover:bg-ocean-800 text-white text-sm font-semibold shadow-sm shrink-0"
        >
          <span>Hóa đơn &amp; Đối soát SePay</span>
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
      <StatKpiGrid items={subsidyKpis} columns={3} />
      <StatKpiGrid items={partnerKpis} />

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 mb-1">
          <h3 className="text-sm font-bold text-slate-900">Xu hướng GMV &amp; hoa hồng Sàn</h3>
          <span className="text-xs text-slate-500">{data.xu_huong.length} kỳ</span>
        </div>
        <RevenueBarChartSvg
          data={data.xu_huong}
          series={[
            { key: 'gmv', label: 'GMV', color: '#0e7490' },
            { key: 'hoa_hong', label: 'Hoa hồng', color: '#7c3aed' },
          ]}
        />
      </div>

      <StatsRankTable
        title="Top Khu du lịch theo GMV"
        subtitle="Bấm tên để mở trang chi tiết ở tab mới"
        rows={data.top_kdl}
        columns={kdlColumns}
        empty="Chưa có KDL phát sinh doanh thu trong khoảng thời gian này."
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <StatsRankTable
          title="Top dịch vụ toàn sàn"
          rows={data.top_dich_vu}
          columns={productColumns('dich-vu', 'dvkdl_slug')}
          empty="Chưa có dịch vụ phát sinh doanh thu."
        />
        <StatsRankTable
          title="Top điểm tham quan toàn sàn"
          rows={data.top_diem_tham_quan}
          columns={productColumns('diem-tham-quan', 'dtq_slug')}
          empty="Chưa có điểm tham quan phát sinh doanh thu."
        />
      </div>

      <StatsRankTable
        title="Cảnh báo chất lượng Khu du lịch"
        subtitle="Điểm sao dưới 3.0, có sự cố phát sinh hoặc tỷ lệ hủy đơn từ 30%"
        rows={data.canh_bao}
        columns={alertColumns}
        empty="Không có KDL nào vượt ngưỡng cảnh báo."
      />

      <StatsRankTable
        title="Sản phẩm có điểm đánh giá thấp"
        subtitle="Điểm trung bình dưới 3.0 sao trên toàn sàn"
        rows={data.san_pham_yeu}
        columns={weakColumns}
        empty="Không có sản phẩm nào bị đánh giá dưới 3.0 sao."
      />

      {(data.canh_bao.length > 0 || data.san_pham_yeu.length > 0) && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
          <div className="text-sm text-rose-900">
            <p className="font-bold">
              {data.canh_bao.length} KDL và {data.san_pham_yeu.length} sản phẩm cần kiểm tra chất lượng.
            </p>
            <p className="mt-0.5">
              Mở nhanh màn <Link to={ROUTES.SAN_DUYET_DICH_VU} className="font-semibold underline">Duyệt Dịch vụ</Link> hoặc{' '}
              <Link to={ROUTES.SAN_DUYET_DTQ} className="font-semibold underline">Duyệt Điểm tham quan</Link> để xử lý.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
