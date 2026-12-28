import { lazy } from 'react';
import { Route } from 'react-router-dom';
import { CustomerLayout } from '../layouts/CustomerLayout';
import { ProtectedRoute } from './ProtectedRoute';
import KhLoginPage from '../pages/auth/KhLoginPage';

const KhRegisterPage = lazy(() => import('../pages/auth/KhRegisterPage'));
const KhHomePage = lazy(() => import('../pages/kh/KhHomePage'));
const KhProfilePage = lazy(() => import('../pages/kh/KhProfilePage'));
const KhFavoritesPage = lazy(() => import('../pages/kh/KhFavoritesPage'));
const KhVoucherCenterPage = lazy(() => import('../pages/kh/KhVoucherCenterPage'));
const KhSavedVouchersPage = lazy(() => import('../pages/kh/KhSavedVouchersPage'));
const KhItineraryPage = lazy(() => import('../pages/kh/KhItineraryPage'));
const KhPaymentPage = lazy(() => import('../pages/kh/KhPaymentPage'));
const KhOrdersPage = lazy(() => import('../pages/kh/KhOrdersPage'));
const KhMyTicketsPage = lazy(() => import('../pages/kh/KhMyTicketsPage'));
const KhInboxPage = lazy(() => import('../pages/kh/KhInboxPage'));
const KhDichVuDetailPage = lazy(() => import('../pages/kh/DichVuDetailPage'));
const KhDtqDetailPage = lazy(() => import('../pages/kh/DtqDetailPage'));
const KhKdlDetailPage = lazy(() => import('../pages/kh/KdlDetailPage'));
const KdlListPage = lazy(() => import('../pages/kh/KdlListPage'));
const KdlExploreByAreaPage = lazy(() => import('../pages/kh/KdlExploreByAreaPage'));
const DichVuListPage = lazy(() => import('../pages/kh/DichVuListPage'));
const DtqListPage = lazy(() => import('../pages/kh/DtqListPage'));

export function renderKhRoutes() {
  return (
    <Route element={<CustomerLayout />}>
      <Route path="/" element={<KhHomePage />} />
      <Route path="/dang-nhap" element={<KhLoginPage />} />
      <Route path="/dang-ky" element={<KhRegisterPage />} />

      {/* Các trang khám phá công khai (Gói 3A) */}
      <Route path="/khu-du-lich" element={<KdlListPage />} />
      <Route path="/khu-du-lich/:slug" element={<KhKdlDetailPage />} />
      <Route path="/khu-du-lich/:slug/kham-pha" element={<KdlExploreByAreaPage />} />
      <Route path="/dich-vu" element={<DichVuListPage />} />
      <Route path="/dich-vu/:slug" element={<KhDichVuDetailPage />} />
      <Route path="/diem-tham-quan" element={<DtqListPage />} />
      <Route
        path="/diem-tham-quan/:slug"
        element={<KhDtqDetailPage />}
      />
      <Route path="/ma-giam-gia" element={<KhVoucherCenterPage />} />

      {/* Các trang cá nhân cần đăng nhập vai trò KH */}
      <Route
        path="/lich-trinh"
        element={
          <ProtectedRoute role="KH">
            <KhItineraryPage />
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
            <KhMyTicketsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tai-khoan/thanh-toan/:hdToken"
        element={
          <ProtectedRoute role="KH">
            <KhPaymentPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tai-khoan/don-hang"
        element={
          <ProtectedRoute role="KH">
            <KhOrdersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tai-khoan/kho-ma"
        element={
          <ProtectedRoute role="KH">
            <KhSavedVouchersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tai-khoan/yeu-thich"
        element={
          <ProtectedRoute role="KH">
            <KhFavoritesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tai-khoan/thong-bao"
        element={
          <ProtectedRoute role="KH">
            <KhInboxPage />
          </ProtectedRoute>
        }
      />
    </Route>
  );
}
