import { lazy } from 'react';
import { Route } from 'react-router-dom';
import {
  LayoutDashboard,
  BarChart3,
  CheckSquare,
  MapPinCheck,
  Network,
  Tags,
  Users,
  Landmark,
  FileSpreadsheet,
  HandCoins,
  AlertOctagon,
  TicketPercent,
  UserSearch,
  Bell,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { useAuth } from '../contexts/AuthContext';
import { ROUTES } from '../constants/routes';
import SanLoginPage from '../pages/auth/SanLoginPage';

const SanOverviewPage = lazy(() => import('../pages/admin/SanOverviewPage'));
const SanConfigPage = lazy(() => import('../pages/admin/SanConfigPage'));
const SanNganhDichVuPage = lazy(() => import('../pages/admin/SanNganhDichVuPage'));
const SanPhanLoaiPage = lazy(() => import('../pages/admin/SanPhanLoaiPage'));
const SanDoiTuongVePage = lazy(() => import('../pages/admin/SanDoiTuongVePage'));
const SanNganHangPage = lazy(() => import('../pages/admin/SanNganHangPage'));
const SanDuyetDichVuPage = lazy(() => import('../pages/admin/SanDuyetDichVuPage'));
const SanDuyetDtqPage = lazy(() => import('../pages/admin/SanDuyetDtqPage'));
const SanVoucherPage = lazy(() => import('../pages/admin/SanVoucherPage'));
const SanHoaDonSePayPage = lazy(() => import('../pages/admin/SanHoaDonSePayPage'));
const SanSuCoHoanTienPage = lazy(() => import('../pages/admin/SanSuCoHoanTienPage'));
const SanTaiKhoanLookupPage = lazy(() => import('../pages/admin/SanTaiKhoanLookupPage'));
const MilestonePlaceholderPage = lazy(() => import('../pages/common/MilestonePlaceholderPage'));

// Đúng theo docs/07 §0 (bảng tĩnh tinh, xa, trangthaiduyet, trangthaidon, phuongthucthanhtoan KHÔNG có mục CRUD)
const SAN_MENU_GROUPS = [
  {
    groupLabel: '1. Tổng quan',
    items: [
      { to: ROUTES.SAN_DASHBOARD, label: 'Bảng điều khiển', icon: LayoutDashboard, end: true },
      { to: ROUTES.SAN_THONG_KE, label: 'Thống kê toàn sàn', icon: BarChart3 },
    ],
  },
  {
    groupLabel: '2. Kiểm duyệt',
    items: [
      { to: ROUTES.SAN_DUYET_DICH_VU, label: 'Duyệt Dịch vụ', icon: CheckSquare },
      { to: ROUTES.SAN_DUYET_DTQ, label: 'Duyệt Điểm tham quan', icon: MapPinCheck },
    ],
  },
  {
    groupLabel: '3. Danh mục gốc & Phí',
    items: [
      { to: ROUTES.SAN_NGANH_DICH_VU, label: 'Ngành dịch vụ & Chiết khấu', icon: Network },
      { to: ROUTES.SAN_PHAN_LOAI, label: 'Loại DV & Loại DTQ', icon: Tags },
      { to: ROUTES.SAN_DOI_TUONG_VE, label: 'Đối tượng vé', icon: Users },
      { to: ROUTES.SAN_NGAN_HANG, label: 'Danh mục Ngân hàng', icon: Landmark },
    ],
  },
  {
    groupLabel: '4. Vận hành & Đối soát SePay',
    items: [
      { to: ROUTES.SAN_HOA_DON, label: 'Hóa đơn & Nhật ký SePay', icon: FileSpreadsheet },
      { to: ROUTES.SAN_TRO_GIA_KDL, label: 'Trả trợ giá Giảm giá Sàn', icon: HandCoins },
      { to: ROUTES.SAN_SU_CO_HOAN_TIEN, label: 'Sự cố & Hoàn tiền', icon: AlertOctagon },
      { to: ROUTES.SAN_MA_GIAM_GIA, label: 'Mã giảm giá Sàn', icon: TicketPercent },
      { to: ROUTES.SAN_TAI_KHOAN, label: 'Tra cứu KDL & Khách hàng', icon: UserSearch },
    ],
  },
  {
    groupLabel: '5. Thông báo & Cấu hình',
    items: [
      { to: ROUTES.SAN_THONG_BAO, label: 'Hộp thư Sàn', icon: Bell },
      { to: ROUTES.SAN_GUI_THONG_BAO, label: 'Gửi thông báo / Cảnh báo', icon: Send },
      { to: ROUTES.SAN_CAU_HINH, label: 'Hồ sơ & Ngân hàng SePay', icon: ShieldCheck },
    ],
  },
];

function SanLayoutShell() {
  const { sanSession, logoutRole } = useAuth();
  return (
    <ProtectedRoute role="SAN">
      <DashboardLayout
        variant="san"
        brandTitle="Admin Sàn TMĐT"
        brandSubtitle="Điều hành Cụm Điểm Tham Quan"
        actorName={sanSession?.profile?.stmdtdl_ten || 'Quản trị Sàn'}
        actorEmail={sanSession?.profile?.stmdtdl_email}
        menuGroups={SAN_MENU_GROUPS}
        notificationPath={ROUTES.SAN_THONG_BAO}
        onLogout={() => logoutRole('SAN')}
      />
    </ProtectedRoute>
  );
}

export function renderAdminRoutes() {
  return (
    <>
      <Route path="/admin/dang-nhap" element={<SanLoginPage />} />
      <Route path="/admin" element={<SanLayoutShell />}>
        <Route index element={<SanOverviewPage />} />
        <Route path="cau-hinh-san" element={<SanConfigPage />} />
        <Route path="duyet-dich-vu" element={<SanDuyetDichVuPage />} />
        <Route path="duyet-diem-tham-quan" element={<SanDuyetDtqPage />} />
        <Route path="nganh-dich-vu" element={<SanNganhDichVuPage />} />
        <Route path="phan-loai" element={<SanPhanLoaiPage />} />
        <Route path="doi-tuong-ve" element={<SanDoiTuongVePage />} />
        <Route path="ngan-hang" element={<SanNganHangPage />} />
        <Route path="ma-giam-gia" element={<SanVoucherPage />} />
        <Route path="hoa-don" element={<SanHoaDonSePayPage />} />
        <Route path="tro-gia-kdl" element={<MilestonePlaceholderPage title="Thanh toán tiền Trợ giá Giảm giá Sàn cho KDL" milestone="Chặng 5" />} />
        <Route path="su-co-hoan-tien" element={<SanSuCoHoanTienPage />} />
        <Route path="tai-khoan" element={<SanTaiKhoanLookupPage />} />
        <Route path="thong-bao" element={<MilestonePlaceholderPage title="Hộp thư thông báo Sàn" milestone="Chặng 6" />} />
        <Route path="gui-thong-bao" element={<MilestonePlaceholderPage title="Gửi Thông báo / Cảnh báo chủ động" milestone="Chặng 6" />} />
        <Route path="thong-ke" element={<MilestonePlaceholderPage title="Thống kê GMV, Hoa hồng & Cảnh báo Chất lượng toàn sàn" milestone="Chặng 6" />} />
      </Route>
    </>
  );
}
