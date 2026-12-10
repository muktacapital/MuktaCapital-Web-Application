import { Navigate, Route, Routes } from 'react-router-dom';
import PlaceholderPage from '../components/ui/PlaceholderPage';
import RoleLayout from '../components/layout/RoleLayout';
import LoginPage from '../features/auth/pages/LoginPage';
import RegisterPage from '../features/auth/pages/RegisterPage';
import UnauthorizedPage from '../features/auth/pages/UnauthorizedPage';
import { ROLES } from '../lib/roles';
import ProtectedRoute from './ProtectedRoute';
import RoleHome from './RoleHome';
import BusinessesPage from '../features/superadmin/pages/BusinessesPage';
import BusinessDetailPage from '../features/superadmin/pages/BusinessDetailPage';
import BusinessOverviewCard from '../components/BusinessOverviewCard';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Login zaroori */}
      <Route element={<ProtectedRoute />}>
        {/* /dashboard par aane wale ko uske role ke ghar bhej deta hai */}
        <Route path="/dashboard" element={<RoleHome />} />

        {/* Sidebar layout, user ke role se chunta hai. Admin ke liye har page khula hai. */}
        <Route element={<RoleLayout />}>
         {/* Sirf SuperAdmin */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.SuperAdmin]} />}>
            <Route path="/superadmin">
              <Route index element={<Navigate to="businesses" replace />} />
              <Route path="businesses" element={<BusinessesPage />} />
              <Route path="businesses/:businessId" element={<BusinessDetailPage />} />
            </Route>
          </Route>
          {/* Admin (aur sirf Admin) */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.Admin]} />}>
            <Route path="/admin">
              <Route index element={<Navigate to="dashboard" replace />} />
               <Route path="dashboard" element={<BusinessOverviewCard title="Admin Dashboard" />} />    {/* /admin */}
              <Route path="users" element={<PlaceholderPage title="Users" />} />
              <Route path="brokers" element={<PlaceholderPage title="Brokers" />} />
              <Route path="strategies" element={<PlaceholderPage title="Strategies" />} />
              <Route path="orders" element={<PlaceholderPage title="Orders" />} />
              <Route path="portfolio" element={<PlaceholderPage title="Portfolio" />} />
              <Route path="risk" element={<PlaceholderPage title="Risk Controls" />} />
              <Route path="logs" element={<PlaceholderPage title="Error Logs" />} />
              
            </Route>
          </Route>

          {/* Trader (Admin bhi khol sakta hai) */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.Trader]} />}>
            <Route path="/trader">
              <Route index element={<Navigate to="dashboard" replace />} />
             <Route path="dashboard" element={<BusinessOverviewCard title="Trader Dashboard" />} />   {/* /trader */}
              <Route path="strategies" element={<PlaceholderPage title="Strategies" />} />
              <Route path="backtest" element={<PlaceholderPage title="Backtest" />} />
              <Route path="orders" element={<PlaceholderPage title="Orders" />} />
              <Route path="portfolio" element={<PlaceholderPage title="Portfolio" />} />
              <Route path="brokers" element={<PlaceholderPage title="Brokers" />} />          
            </Route>
          </Route>

          {/* Viewer (Admin bhi khol sakta hai) */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.Viewer]} />}>
            <Route path="/viewer">
              <Route index element={<Navigate to="dashboard" replace />} />
               <Route path="dashboard" element={<BusinessOverviewCard title="Viewer Dashboard" />} />   {/* /viewer */}
              <Route path="strategies" element={<PlaceholderPage title="Strategies (read-only)" />} />
              <Route path="orders" element={<PlaceholderPage title="Orders (read-only)" />} />
              <Route path="portfolio" element={<PlaceholderPage title="Portfolio (read-only)" />} />
            </Route>
          </Route>
        </Route>
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}