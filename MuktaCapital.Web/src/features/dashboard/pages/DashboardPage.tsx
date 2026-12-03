
import { Link, useNavigate } from 'react-router-dom';
import { LayoutDashboard, TrendingUp, ShoppingCart, ShieldCheck, LogOut } from 'lucide-react';
import { ROLES } from '../../../lib/roles';
import { useAuth } from '../../../store/useAuth';

export default function DashboardPage() {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6 md:p-10">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <div className="mb-8 flex items-center justify-between rounded-xl bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-600 p-3 text-white">
              <LayoutDashboard size={24} />
            </div>
            <h1 className="text-xl font-bold text-gray-800">
              Dashboard
            </h1>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg bg-red-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-600"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>

        {/* Welcome */}
        <div className="mb-8 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 p-7 text-white shadow-md">
          <h2 className="text-2xl font-bold">
            Welcome, {user?.fullName}
          </h2>
          <p className="mt-2 text-blue-100">
            Your role: {user?.role}
          </p>
        </div>

        {/* Navigation */}
        <div>
          <h2 className="mb-5 text-lg font-bold text-gray-800">
            Quick Access
          </h2>

          <nav className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">

            {hasRole(ROLES.Admin, ROLES.Trader) && (
              <Link
                to="/strategies"
                className="group rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="mb-4 inline-flex rounded-lg bg-blue-100 p-3 text-blue-600">
                  <TrendingUp size={25} />
                </div>
                <h3 className="text-lg font-bold text-gray-800">
                  Strategies
                </h3>
                <p className="mt-2 text-sm text-gray-500">
                  View and manage your trading strategies.
                </p>
              </Link>
            )}

            {hasRole(ROLES.Admin, ROLES.Trader) && (
              <Link
                to="/orders"
                className="group rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="mb-4 inline-flex rounded-lg bg-green-100 p-3 text-green-600">
                  <ShoppingCart size={25} />
                </div>
                <h3 className="text-lg font-bold text-gray-800">
                  Orders
                </h3>
                <p className="mt-2 text-sm text-gray-500">
                  View and manage your orders.
                </p>
              </Link>
            )}

            {hasRole(ROLES.Admin) && (
              <Link
                to="/admin"
                className="group rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="mb-4 inline-flex rounded-lg bg-purple-100 p-3 text-purple-600">
                  <ShieldCheck size={25} />
                </div>
                <h3 className="text-lg font-bold text-gray-800">
                  Admin
                </h3>
                <p className="mt-2 text-sm text-gray-500">
                  Access administration features.
                </p>
              </Link>
            )}

          </nav>
        </div>

      </div>
    </div>
  );
}
