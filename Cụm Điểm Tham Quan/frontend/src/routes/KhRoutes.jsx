import { lazy } from 'react';
import { Route } from 'react-router-dom';
import { CustomerLayout } from '../layouts/CustomerLayout';
import { ProtectedRoute } from './ProtectedRoute';
import KhLoginPage from '../pages/auth/KhLoginPage';

const KhRegisterPage = lazy(() => import('../pages/auth/KhRegisterPage'));
const KhHomePage = lazy(() => import('../pages/kh/KhHomePage'));
const KhProfilePage = lazy(() => import('../pages/kh/KhProfilePage'));
const KhDichVuDetailPage = lazy(() => import('../pages/kh/DichVuDetailPage'));
const KhDtqDetailPage = lazy(() => import('../pages/kh/DtqDetailPage'));
const KhKdlDetailPage = lazy(() => import('../pages/kh/KdlDetailPage'));
const MilestonePlaceholderPage = lazy(() => import('../pages/common/MilestonePlaceholderPage'));

export function renderKhRoutes() {
  return (
    <Route element={<CustomerLayout />}>
      <Route path="/" element={<KhHomePage />} />
      <Route path="/dang-nhap" element={<KhLoginPage />} />
      <Route path="/dang-ky" element={<KhRegisterPage />} />

      {/* Các trang khám phá công khai sẽ triển khai tại Chặng 3 */}
      <Route
        path="/khu-du-lich"
        element={<MilestonePlaceholderPage title="Khám phá Khu du lịch toàn sàn" milestone="Chặng 3" />}
      />
      <Route
        path="/khu-du-lich/:slug"
        element={<KhKdlDetailPage />}
      />
      <Route
        path="/khu-du-lich/:slug/kham-pha"
        element={<MilestonePlaceholderPage title="Khám phá DV & Điểm tham quan theo KDL" milestone="Chặng 3" />}
      />
      <Route
        path="/dich-vu"
        element={<MilestonePlaceholderPage title="Khám phá Dịch vụ du lịch" milestone="Chặng 3" />}
      />
      <Route
        path="/dich-vu/:slug"
        element={<KhDichVuDetailPage />}
      />
      <Route
        path="/diem-tham-quan"
        element={<MilestonePlaceholderPage title="Khám phá Điểm tham quan" milestone="Chặng 3" />}
      />
      <Route
        path="/diem-tham-quan/:slug"
        element={<KhDtqDetailPage />}
      />
      <Route
        path="/ma-giam-gia"
        element={<MilestonePlaceholderPage title="Săn Mã giảm giá Sàn & KDL" milestone="Chặng 3" />}
      />

      {/* Các trang cá nhân cần đăng nhập vai trò KH */}
      <Route
        path="/lich-trinh"
        element={
          <ProtectedRoute role="KH">
            <MilestonePlaceholderPage title="Lịch trình chuyến đi của tôi" milestone="Chặng 4" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tai-khoan/ho-so"
        element={
          <ProtectedRoute role="KH">
            <KhProfilePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tai-khoan/ve-cua-toi"
        element={
          <ProtectedRoute role="KH">
            <MilestonePlaceholderPage title="Xuất trình vé điện tử tại cổng" milestone="Chặng 4" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tai-khoan/don-hang"
        element={
          <ProtectedRoute role="KH">
            <MilestonePlaceholderPage title="Đơn hàng, Hủy đơn & Xác nhận hoàn tiền" milestone="Chặng 4 & 5" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tai-khoan/kho-ma"
        element={
          <ProtectedRoute role="KH">
            <MilestonePlaceholderPage title="Kho Voucher đã lưu" milestone="Chặng 3" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tai-khoan/yeu-thich"
        element={
          <ProtectedRoute role="KH">
            <MilestonePlaceholderPage title="Yêu thích & KDL đang theo dõi" milestone="Chặng 3" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tai-khoan/thong-bao"
        element={
          <ProtectedRoute role="KH">
            <MilestonePlaceholderPage title="Hộp thư thông báo Du khách" milestone="Chặng 6" />
          </ProtectedRoute>
        }
      />
    </Route>
  );
}
