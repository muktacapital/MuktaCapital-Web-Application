import { Navigate } from 'react-router-dom';
import { ROLES } from '../../lib/roles';
import { useAuth } from '../../store/useAuth';
import AdminLayout from './AdminLayout';
import SuperAdminLayout from './SuperAdminLayout';
import TraderLayout from './TraderLayout';
import ViewerLayout from './ViewerLayout';

/** Layout URL se nahi, abhi khule hue account ke ROLE se chunta hai. */
export default function RoleLayout() {
  const { user } = useAuth();
  const role = user?.role?.toLowerCase();
  console.log('layout role =', user?.role);

  if (role === ROLES.SuperAdmin.toLowerCase()) return <SuperAdminLayout />;
  if (role === ROLES.Admin.toLowerCase()) return <AdminLayout />;
  if (role === ROLES.Trader.toLowerCase()) return <TraderLayout />;
  if (role === ROLES.Viewer.toLowerCase()) return <ViewerLayout />;

  return <Navigate to="/unauthorized" replace />;
}