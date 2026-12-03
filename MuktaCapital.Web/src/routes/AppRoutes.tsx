import { Navigate, Route, Routes } from 'react-router-dom';
import DashboardPage from '../features/dashboard/pages/DashboardPage';
import LoginPage from '../features/auth/pages/LoginPage';
import RegisterPage from '../features/auth/pages/RegisterPage';
import UnauthorizedPage from '../features/auth/pages/UnauthorizedPage';

import ProtectedRoute from './ProtectedRoute';
import { ROLES } from '../lib/roles';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Sirf login chahiye, koi bhi role chalega */}
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />
      </Route>

      {/* Admin ya Trader */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.Admin, ROLES.Trader]} />}>
        <Route path="/strategies" element={<h1>Strategies (Admin / Trader)</h1>} />
        <Route path="/orders" element={<h1>Orders (Admin / Trader)</h1>} />
      </Route>

      {/* Sirf Admin */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.Admin]} />}>
        <Route path="/admin" element={<h1>Admin only</h1>} />
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}