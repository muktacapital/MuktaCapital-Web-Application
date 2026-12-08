import { Navigate } from 'react-router-dom';
import { ROLES } from '../../lib/roles';
import { useAuth } from '../../store/useAuth';
import AdminLayout from './AdminLayout';
import TraderLayout from './TraderLayout';
import ViewerLayout from './ViewerLayout';
import SuperAdminLayout from './SuperAdminLayout';

export default function RoleLayout() {
  const { user, isSupportSession } = useAuth();
  const role = user?.role?.toLowerCase();

  // ⭐ KEY FIX: Agar Support Session hai TO SuperAdminLayout hi dikhao,
  // chahe user.role "Admin" ya "Trader" kyun na ho.
  // SuperAdminLayout andar se `isSupportSession` dekh ke menu switch karega.
  if (isSupportSession) return <SuperAdminLayout />;

  if (role === ROLES.SuperAdmin.toLowerCase()) return <SuperAdminLayout />;
  if (role === ROLES.Admin.toLowerCase()) return <AdminLayout />;
  if (role === ROLES.Trader.toLowerCase()) return <TraderLayout />;
  if (role === ROLES.Viewer.toLowerCase()) return <ViewerLayout />;

  return <Navigate to="/unauthorized" replace />;
}
