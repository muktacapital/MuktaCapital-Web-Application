import { Navigate } from 'react-router-dom';
import { ROLES } from '../../lib/roles';
import { useAuth } from '../../store/useAuth';
import AdminLayout from './AdminLayout';
import TraderLayout from './TraderLayout';
import ViewerLayout from './ViewerLayout';
import SuperAdminLayout from './SuperAdminLayout';

/**
 * Layout URL se nahi, USER KE ROLE se chunta hai.
 * Isliye Admin /trader/... ya /viewer/... kholega tab bhi uske paas apna poora Admin sidebar rahega.
 */
export default function RoleLayout() {
  const { user } = useAuth();
  const role = user?.role?.toLowerCase();

  if (role === ROLES.SuperAdmin.toLowerCase()) return <SuperAdminLayout />;
  if (role === ROLES.Admin.toLowerCase()) return <AdminLayout />;
  if (role === ROLES.Trader.toLowerCase()) return <TraderLayout />;
  if (role === ROLES.Viewer.toLowerCase()) return <ViewerLayout />;

  return <Navigate to="/unauthorized" replace />;
}