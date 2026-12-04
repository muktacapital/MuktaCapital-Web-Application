import { Navigate } from 'react-router-dom';
import DashboardPage from '../features/dashboard/pages/DashboardPage';
import { getHomePath } from '../lib/roles';
import { useAuth } from '../store/useAuth';

/** /dashboard par aane wale ko uske role ke ghar bhejta hai. Admin/Trader ke alawa (Viewer) ko simple dashboard. */
export default function RoleHome() {
  const { user } = useAuth();
  const homePath = getHomePath(user?.role);

  if (homePath) {
    return <Navigate to={homePath} replace />;
  }

  return <DashboardPage />;
}