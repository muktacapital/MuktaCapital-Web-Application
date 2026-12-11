import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getHomePath } from '../lib/roles';
import { useAuth } from '../store/useAuth';

interface ProtectedRouteProps {
  /** Khali chhodo = bas login hona chahiye. Diya to inhi roles ko ghusne milega. */
  allowedRoles?: readonly string[];
}

export default function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, hasRole, user, supportSession } = useAuth();
  const location = useLocation();

  // 1) Pehle: login hai ya nahi
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // 2) Phir: role allowed hai ya nahi
  if (allowedRoles && allowedRoles.length > 0 && !hasRole(...allowedRoles)) {
    // Business mein enter karte hi role Super Admin se Admin ban jata hai, par page abhi
    // /superadmin/... ka hota hai. Ye "permission nahi" nahi, bas page badalna baaki hai.
    if (supportSession && location.pathname.startsWith('/superadmin')) {
      return <Navigate to={getHomePath(user?.role) ?? '/dashboard'} replace />;
    }

    return <Navigate to="/unauthorized" replace />;
  }

  // 3) Dono pass: iske neeche wale pages dikhao
  return <Outlet />;
}