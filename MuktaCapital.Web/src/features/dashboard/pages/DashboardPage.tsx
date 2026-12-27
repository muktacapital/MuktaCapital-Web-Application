import { LogOut, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../store/useAuth';
import { Avatar, Badge, Button } from '../../../design-system';

// Sirf un roles ke liye jinka apna layout nahi hai (jaise Viewer)
export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <TrendingUp className="size-5" aria-hidden="true" />
            </div>
            <span className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              MuktaCapital
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 text-sm text-slate-700 sm:flex dark:text-slate-300">
              <Avatar id="avatarDashboardUser" name={user?.fullName ?? 'User'} />
              <span>{user?.fullName}</span>
              <Badge id="badgeDashboardRole" tone="neutral">{user?.role}</Badge>
            </div>

            <Button
              id="btnDashboardLogout"
              variant="outline"
              type="button"
              onClick={handleLogout}
            >
              <LogOut size={20} aria-hidden="true" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
          Welcome, {user?.fullName}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Signed in as {user?.role}. You have read-only access for now.
        </p>
      </main>
    </div>
  );
}
