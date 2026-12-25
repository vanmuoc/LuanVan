import { Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { PageSkeleton } from '../components/common/PageSkeleton';
import { renderKhRoutes } from './KhRoutes';
import { renderKdlRoutes } from './KdlRoutes';
import { renderAdminRoutes } from './AdminRoutes';

export function AppRoutes() {
  return (
    <Suspense
      fallback={
        <div className="p-6">
          <PageSkeleton rows={4} />
        </div>
      }
    >
      <Routes>
        {renderKhRoutes()}
        {renderKdlRoutes()}
        {renderAdminRoutes()}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
