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
import AdminManagement from '../features/superadmin/pages/adminManagement/pages/AdminManagement';
import AdminStrategies from '../features/admin/page/AdminStrategies';
import StrategyTest from '../features/admin/page/StrategyTest';
import StrategyApprovals from '../features/superadmin/pages/SuperAdminStrategies/pages/StrategyApprovals';
import SuperAdminStrategies from '../features/superadmin/pages/SuperAdminStrategies/pages/SuperAdminStrategies';
import ApprovedStrategies from '../features/Trader/pages/ApprovedStrategies';
import MyStrategies from '../features/Trader/pages/MyStrategies';
import UserManagement from '../features/admin/page/UserManagement';
import TraderDashboard from '../features/Trader/pages/TraderDashboard';
import TraderBrokers from '../features/Trader/pages/TraderBrokers';
import BrokerManagement from '../features/superadmin/pages/BrokerManagement/BrokerManagement';
import AnnouncementsPage from '../features/announcements/pages/AnnouncementsPage';
import SuperAdminAnnouncementsPage from '../features/superadmin/pages/SuperAdminAnnouncements/SuperAdminAnnouncementsPage';
import { PaperOrdersPage, PaperPortfolioPage } from '../features/Trader/pages/PaperTradingPages';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
     

      {/* Login zaroori */}
      <Route element={<ProtectedRoute />}>
        {/* /dashboard par aane wale ko uske role ke ghar bhej deta hai */}
        <Route path="/dashboard" element={<RoleHome />} />

        {/* Sidebar layout, user ke role se chunta hai. Admin ke liye har page khula hai. */}
        <Route element={<RoleLayout />}>
          {/* Sirf SuperAdmin */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.SuperAdmin]} />}>
            <Route path="/superadmin">
              <Route index element={<Navigate to="dashboard" replace />} />
              {/* Dashboard */}
              <Route path="dashboard" element={<PlaceholderPage title="Dashboard" />} />
              <Route path="announcements" element={<SuperAdminAnnouncementsPage />} />
              {/* Business / Tenant Management */}
              <Route path="businesses" element={<BusinessesPage />} />
              <Route path="businesses/:businessId" element={<BusinessDetailPage />} />
              <Route path="tenants" element={<PlaceholderPage title="Tenant Management" />} />
              {/* Admin & User Management */}
              <Route path="adminmanagement" element={<AdminManagement />} />
              <Route path="usermanagement" element={<PlaceholderPage title="User Management" />} />
              <Route
                path="rolepermissions"
                element={<PlaceholderPage title="Role & Permissions" />}
              />

              <Route
                path="kyc"
                element={<PlaceholderPage title="KYC Management" />}
              />
              {/* Strategy Management */}
              <Route path="strategies" element={<SuperAdminStrategies />} />
              <Route path="strategiesapproval" element={<StrategyApprovals />} />
              <Route
                path="strategymarketplace"
                element={<PlaceholderPage title="Strategy Marketplace" />}
              />
              <Route
                path="strategymarketplace"
                element={<PlaceholderPage title="Strategy Marketplace" />}
              />

              {/* Broker Management */}
              <Route
                path="brokermanagement"
                element={<BrokerManagement  />}
              />
              <Route
                path="brokeraccounts"
                element={<PlaceholderPage title="Broker Accounts" />}
              />
              <Route
                path="brokerlogs"
                element={<PlaceholderPage title="Broker API Logs" />}
              />



              {/* Trading Management */}
              <Route
                path="trading"
                element={<PlaceholderPage title="Trading Management" />}
              />
              <Route
                path="orders"
                element={<PlaceholderPage title="Order Management" />}
              />
              <Route
                path="trades"
                element={<PlaceholderPage title="Trade Management" />}
              />
              <Route
                path="positions"
                element={<PlaceholderPage title="Positions" />}
              />
              <Route
                path="execution"
                element={<PlaceholderPage title="Algo Execution Monitor" />}
              />

              {/* Risk Management */}
              <Route
                path="risk"
                element={<PlaceholderPage title="Risk Management" />}
              />
              <Route
                path="killswitch"
                element={<PlaceholderPage title="Global Kill Switch" />}
              />

              {/* Subscription & Revenue */}
              <Route
                path="subscriptions"
                element={<PlaceholderPage title="Subscription Management" />}
              />
              <Route
                path="plans"
                element={<PlaceholderPage title="Subscription Plans" />}
              />
              <Route
                path="commission"
                element={<PlaceholderPage title="Commission Management" />}
              />
              <Route
                path="revenue"
                element={<PlaceholderPage title="Revenue Management" />}
              />

              {/* Finance */}
              <Route
                path="payment"
                element={<PlaceholderPage title="Payment Management" />}
              />
              <Route
                path="refunds"
                element={<PlaceholderPage title="Refund Management" />}
              />
              <Route
                path="fund"
                element={<PlaceholderPage title="Fund Management" />}
              />
              <Route
                path="ledger"
                element={<PlaceholderPage title="Financial Ledger" />}
              />
              <Route
                path="settlements"
                element={<PlaceholderPage title="Settlements" />}
              />

              {/* Reports */}
              <Route
                path="reports"
                element={<PlaceholderPage title="Reports & Analytics" />}
              />

              {/* Notifications & Support */}
              <Route
                path="notifications"
                element={<PlaceholderPage title="Notifications" />}
              />
              <Route
                path="support"
                element={<PlaceholderPage title="Support Management" />}
              />

              {/* System Management */}
              <Route
                path="api-management"
                element={<PlaceholderPage title="API Management" />}
              />
              <Route
                path="webhooks"
                element={<PlaceholderPage title="Webhook Management" />}
              />
              <Route
                path="auditlogs"
                element={<PlaceholderPage title="Audit Logs" />}
              />
              <Route
                path="security"
                element={<PlaceholderPage title="Security Management" />}
              />
              <Route
                path="systemsettings"
                element={<PlaceholderPage title="System Settings" />}
              />
              <Route
                path="monitoring"
                element={<PlaceholderPage title="System Monitoring" />}
              />
              <Route
                path="backups"
                element={<PlaceholderPage title="Database Backup" />}
              />
            </Route>
          </Route>

          {/* Admin (aur sirf Admin) */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.Admin]} />}>
            <Route path="/admin">
              <Route index element={<Navigate to="dashboard" replace />} />
              {/* Dashboard */}
              <Route path="dashboard" element={<BusinessOverviewCard title="Admin Dashboard" />} />
              {/* Users */}
              <Route path="users" element={<UserManagement />} />
              <Route path="kyc" element={<PlaceholderPage title="KYC Management" />} />
              {/* Brokers */}
              <Route
                path="brokers"
                element={<PlaceholderPage title="Broker Management" />}
              />
              <Route
                path="brokeraccounts"
                element={<PlaceholderPage title="Broker Accounts" />}
              />
              <Route
                path="brokerlogs"
                element={<PlaceholderPage title="Broker Connection Logs" />}
              />

              {/* Strategies */}
              <Route path="strategies" element={<AdminStrategies />} />
              <Route path="strategies/test" element={<StrategyTest />} />
              <Route path="strategies/:id/test" element={<StrategyTest />} />
              <Route
                path="strategylogs"
                element={<PlaceholderPage title="Strategy Logs" />}
              />

              {/* Trading */}
              <Route
                path="trading"
                element={<PlaceholderPage title="Trading Monitor" />}
              />
              <Route
                path="orders"
                element={<PlaceholderPage title="Order Book" />}
              />
              <Route
                path="trades"
                element={<PlaceholderPage title="Trade Book" />}
              />
              <Route
                path="positions"
                element={<PlaceholderPage title="Positions" />}
              />
              <Route
                path="execution"
                element={<PlaceholderPage title="Execution Logs" />}
              />

              {/* Portfolio */}
              <Route
                path="portfolio"
                element={<PlaceholderPage title="Portfolio" />}
              />

              {/* Risk */}
              <Route
                path="risk"
                element={<PlaceholderPage title="Risk Controls" />}
              />
              <Route
                path="killswitch"
                element={<PlaceholderPage title="Kill Switch" />}
              />

              {/* Subscription & Finance */}
              <Route
                path="subscriptions"
                element={<PlaceholderPage title="Subscriptions" />}
              />
              <Route
                path="commission"
                element={<PlaceholderPage title="Commission Reports" />}
              />
              <Route
                path="payment"
                element={<PlaceholderPage title="Payments" />}
              />
              <Route
                path="fund"
                element={<PlaceholderPage title="Fund Management" />}
              />

              {/* Reports */}
              <Route
                path="reports"
                element={<PlaceholderPage title="Reports & Analytics" />}
              />

              {/* Communication */}
              <Route
                path="notifications"
                element={<PlaceholderPage title="Notifications" />}
              />
              <Route
                path="support"
                element={<PlaceholderPage title="Support Tickets" />}
              />

              {/* Logs */}
              <Route
                path="logs"
                element={<PlaceholderPage title="Error Logs" />}
              />
              <Route
                path="activitylogs"
                element={<PlaceholderPage title="Activity Logs" />}
              />

            </Route>
          </Route>

          {/* Trader (Admin bhi khol sakta hai) */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.Trader]} />}>
            <Route path="/trader">
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<TraderDashboard />} />   {/* /trader */}
              <Route path="strategies" element={<ApprovedStrategies />} />
              <Route path="my-strategies" element={<MyStrategies />} />
             <Route path="news" element={<AnnouncementsPage />} />
             <Route path="concall" element={<AnnouncementsPage />} />
             <Route path="annual-report" element={<AnnouncementsPage />} />
             <Route path="credit-rating" element={<AnnouncementsPage />} />
              <Route path="backtest" element={<PlaceholderPage title="Backtest" />} />
              <Route path="orders" element={<PaperOrdersPage />} />
              <Route path="portfolio" element={<PaperPortfolioPage />} />
              <Route path="brokers" element={<TraderBrokers/>} />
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
       <Route path="/unauthorized" element={<UnauthorizedPage />} />
    </Routes>
  );
}