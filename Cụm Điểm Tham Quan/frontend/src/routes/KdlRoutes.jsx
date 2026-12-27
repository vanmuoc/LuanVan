import { lazy } from 'react';
import { Route } from 'react-router-dom';
import {
  LayoutDashboard,
  BarChart3,
  Map,
  FolderTree,
  Clock,
  FileWarning,
  ConciergeBell,
  Landmark,
  Send,
  QrCode,
  Receipt,
  TicketPercent,
  MessageSquareMore,
  Megaphone,
  Bell,
  Building2,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { useAuth } from '../contexts/AuthContext';
import { ROUTES } from '../constants/routes';
import KdlLoginPage from '../pages/auth/KdlLoginPage';

const KdlRegisterPage = lazy(() => import('../pages/auth/KdlRegisterPage'));
const KdlOverviewPage = lazy(() => import('../pages/kdl/KdlOverviewPage'));
const KdlProfilePage = lazy(() => import('../pages/kdl/KdlProfilePage'));
const KdlKhuDichVuPage = lazy(() => import('../pages/kdl/KdlKhuDichVuPage'));
const KdlDanhMucPage = lazy(() => import('../pages/kdl/KdlDanhMucPage'));
const KdlKhungGioPage = lazy(() => import('../pages/kdl/KdlKhungGioPage'));
const KdlPhiHuyPage = lazy(() => import('../pages/kdl/KdlPhiHuyPage'));
const KdlDeXuatDanhMucPage = lazy(() => import('../pages/kdl/KdlDeXuatDanhMucPage'));
const KdlDichVuPage = lazy(() => import('../pages/kdl/KdlDichVuPage'));
const KdlDiemThamQuanPage = lazy(() => import('../pages/kdl/KdlDiemThamQuanPage'));
const KdlDichVuEditorPage = lazy(() =>
  import('../pages/kdl/KdlProductEditorPage').then((m) => ({ default: m.KdlDichVuEditorPage }))
);
const KdlDtqEditorPage = lazy(() =>
  import('../pages/kdl/KdlProductEditorPage').then((m) => ({ default: m.KdlDtqEditorPage }))
);
const KdlVoucherPage = lazy(() => import('../pages/kdl/KdlVoucherPage'));
const KdlOrdersCheckinPage = lazy(() => import('../pages/kdl/KdlOrdersCheckinPage'));
const KdlTatToanPhiSanPage = lazy(() => import('../pages/kdl/KdlTatToanPhiSanPage'));
const MilestonePlaceholderPage = lazy(() => import('../pages/common/MilestonePlaceholderPage'));

const KDL_MENU_GROUPS = [
  {
    groupLabel: '1. Tổng quan',
    items: [
      { to: ROUTES.KDL_DASHBOARD, label: 'Bảng điều khiển', icon: LayoutDashboard, end: true },
      { to: ROUTES.KDL_THONG_KE, label: 'Thống kê & Báo cáo', icon: BarChart3 },
    ],
  },
  {
    groupLabel: '2. Cấu hình KDL',
    items: [
      { to: ROUTES.KDL_KHU_DICH_VU, label: 'Khu dịch vụ', icon: Map },
      { to: ROUTES.KDL_DANH_MUC, label: 'Danh mục DV & DTQ', icon: FolderTree },
      { to: ROUTES.KDL_KHUNG_GIO, label: 'Khung giờ phục vụ', icon: Clock },
      { to: ROUTES.KDL_PHI_HUY, label: 'Chính sách phí hủy', icon: FileWarning },
    ],
  },
  {
    groupLabel: '3. Sản phẩm & Tồn vé',
    items: [
      { to: ROUTES.KDL_DICH_VU, label: 'Dịch vụ', icon: ConciergeBell },
      { to: ROUTES.KDL_DIEM_THAM_QUAN, label: 'Điểm tham quan', icon: Landmark },
      { to: ROUTES.KDL_DE_XUAT_DANH_MUC, label: 'Đề xuất danh mục lên Sàn', icon: Send },
    ],
  },
  {
    groupLabel: '4. Kinh doanh & CSKH',
    items: [
      { to: ROUTES.KDL_DON_HANG, label: 'Đơn hàng & Check-in vé', icon: QrCode },
      { to: ROUTES.KDL_TAT_TOAN_PHI_SAN, label: 'Tất toán phí sàn (SePay)', icon: Receipt },
      { to: ROUTES.KDL_MA_GIAM_GIA, label: 'Mã giảm giá KDL', icon: TicketPercent },
      { to: ROUTES.KDL_DANH_GIA, label: 'Đánh giá & Phản hồi', icon: MessageSquareMore },
      { to: ROUTES.KDL_THONG_BAO_KHACH, label: 'Gửi thông báo khách', icon: Megaphone },
    ],
  },
  {
    groupLabel: '5. Hộp thư & Hồ sơ',
    items: [
      { to: ROUTES.KDL_THONG_BAO, label: 'Hộp thư thông báo', icon: Bell },
      { to: ROUTES.KDL_HO_SO, label: 'Hồ sơ & Ngân hàng SePay', icon: Building2 },
    ],
  },
];

function KdlLayoutShell() {
  const { kdlSession, logoutRole } = useAuth();
  return (
    <ProtectedRoute role="KDL">
      <DashboardLayout
        variant="kdl"
        brandTitle="KDL Partner Portal"
        brandSubtitle="Quản lý Khu du lịch & SePay"
        actorName={kdlSession?.profile?.kdl_ten || 'Đối tác Khu du lịch'}
        actorEmail={kdlSession?.profile?.kdl_email}
        kdlPreviewSlug={kdlSession?.profile?.kdl_slug}
        menuGroups={KDL_MENU_GROUPS}
        notificationPath={ROUTES.KDL_THONG_BAO}
        onLogout={() => logoutRole('KDL')}
      />
    </ProtectedRoute>
  );
}

export function renderKdlRoutes() {
  return (
    <>
      <Route path="/kdl/dang-nhap" element={<KdlLoginPage />} />
      <Route path="/kdl/dang-ky" element={<KdlRegisterPage />} />
      <Route path="/kdl" element={<KdlLayoutShell />}>
        <Route index element={<KdlOverviewPage />} />
        <Route path="ho-so" element={<KdlProfilePage />} />
        <Route path="khu-dich-vu" element={<KdlKhuDichVuPage />} />
        <Route path="danh-muc" element={<KdlDanhMucPage />} />
        <Route path="khung-gio" element={<KdlKhungGioPage />} />
        <Route path="phi-huy" element={<KdlPhiHuyPage />} />
        <Route path="dich-vu" element={<KdlDichVuPage />} />
        <Route path="dich-vu/tao-moi" element={<KdlDichVuEditorPage />} />
        <Route path="dich-vu/:id/chinh-sua" element={<KdlDichVuEditorPage />} />
        <Route path="diem-tham-quan" element={<KdlDiemThamQuanPage />} />
        <Route path="diem-tham-quan/tao-moi" element={<KdlDtqEditorPage />} />
        <Route path="diem-tham-quan/:id/chinh-sua" element={<KdlDtqEditorPage />} />
        <Route path="de-xuat-danh-muc" element={<KdlDeXuatDanhMucPage />} />
        <Route path="ma-giam-gia" element={<KdlVoucherPage />} />
        <Route path="don-hang" element={<KdlOrdersCheckinPage />} />
        <Route path="tat-toan-phi-san" element={<KdlTatToanPhiSanPage />} />
        <Route path="danh-gia" element={<MilestonePlaceholderPage title="Đánh giá & Phản hồi du khách" milestone="Chặng 6" />} />
        <Route path="thong-bao-khach" element={<MilestonePlaceholderPage title="Gửi thông báo nhóm khách theo dõi" milestone="Chặng 6" />} />
        <Route path="thong-bao" element={<MilestonePlaceholderPage title="Hộp thư thông báo KDL" milestone="Chặng 6" />} />
        <Route path="thong-ke" element={<MilestonePlaceholderPage title="Thống kê Doanh thu, Check-in & Đánh giá KDL" milestone="Chặng 6" />} />
      </Route>
    </>
  );
}
