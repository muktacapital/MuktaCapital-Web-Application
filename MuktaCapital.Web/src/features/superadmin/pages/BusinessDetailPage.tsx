import { ArrowLeft, LogIn } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { formatDateTime } from '../../../lib/format';
import { enterBusiness, getBusiness, type BusinessDetail } from '../api/superAdminApi';
import { useAuth } from '../../../store/useAuth';
import EnterBusinessModal from './EnterBusinessModal';

const ROLE_BADGE: Record<string, string> = {
  Admin: 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300',
  Trader: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  Viewer: 'bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300',
};

interface Loaded {
  id: string;
  data: BusinessDetail | null;
}

export default function BusinessDetailPage() {
  const { businessId = '' } = useParams<{ businessId: string }>();
  const { startSupportSession } = useAuth();
  const navigate = useNavigate();

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const loading = loaded?.id !== businessId;
  const business = loaded?.id === businessId ? loaded.data : null;

  useEffect(() => {
  const controller = new AbortController();

  getBusiness(businessId, controller.signal)
    .then((data) => {
      if (!controller.signal.aborted) setLoaded({ id: businessId, data });
    })
    .catch(() => {
      // Cancel hui request ka koi asar nahi. Asli error ka toast axios dikha chuka hai.
      if (!controller.signal.aborted) setLoaded({ id: businessId, data: null });
    });

  return () => controller.abort();
}, [businessId]);

  const handleEnter = async (reason: string) => {
    const session = await enterBusiness(businessId, reason);

    startSupportSession({
      sessionId: session.sessionId,
      token: session.accessToken,
      expiresAtUtc: session.expiresAtUtc,
      user: session.user,
      business: session.business,
    });

    toast.success(`Viewing ${session.business.name} (read-only)`);
    navigate('/admin/dashboard');
  };

  return (
    <div>
      <Link
        to="/superadmin/businesses"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to businesses
      </Link>

      {loading && <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">Loading...</p>}

      {!loading && !business && (
        <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">Business not found.</p>
      )}

      {business && (
        <>
          <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{business.name}</h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {business.code} &middot; {business.isActive ? 'Active' : 'Inactive'} &middot; Created{' '}
                {formatDateTime(business.createdAtUtc)} IST
              </p>
            </div>

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500"
            >
              <LogIn className="size-4" aria-hidden="true" />
              Login to this business
            </button>
          </div>

          <h2 className="mb-3 mt-8 text-lg font-semibold text-slate-900 dark:text-slate-100">
            Users ({business.users.length})
          </h2>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Joined (IST)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {business.users.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                      No users in this business.
                    </td>
                  </tr>
                )}

                {business.users.map((user) => (
                  <tr key={user.userId} className="text-slate-700 dark:text-slate-300">
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">{user.fullName}</td>
                    <td className="px-4 py-3">{user.email}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          ROLE_BADGE[user.role] ?? ROLE_BADGE.Viewer
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">{user.isActive ? 'Active' : 'Inactive'}</td>
                    <td className="px-4 py-3">{formatDateTime(user.createdAtUtc)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {modalOpen && business && (
        <EnterBusinessModal
          businessName={business.name}
          onClose={() => setModalOpen(false)}
          onConfirm={handleEnter}
        />
      )}
    </div>
  );
}