import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ROUTES } from '../constants/routes';

export function ProtectedRoute({ role, children }) {
  const { sessions } = useAuth();
  const location = useLocation();
  const activeSession = sessions[role];

  if (!activeSession) {
    const loginPath =
      role === 'SAN' ? ROUTES.SAN_LOGIN : role === 'KDL' ? ROUTES.KDL_LOGIN : ROUTES.KH_LOGIN;
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  return children;
}
