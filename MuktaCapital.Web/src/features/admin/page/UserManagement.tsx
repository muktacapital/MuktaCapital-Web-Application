// src/pages/admin/UserManagement.tsx
// Route: /admin/users
// Admin apne Trader aur Viewer users ko manage karta hai: edit, active/inactive, role change.
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowLeftRight, ChevronLeft, ChevronRight, Loader2, Pencil, Power, RefreshCw, Search, Users, X,
} from 'lucide-react';
import {
  MANAGED_ROLES,
  USER_LIMITS,
  changeUserRole,
  listUsers,
  setUserStatus,
  updateUser,
  type ManagedRole,
  type ManagedUser,
} from '../api/UserManagement';

// NOTE: API errors ka toast axios interceptor already dikhata hai,
// isliye catch mein sirf loading band karte hain. Sirf success toast yahan se aate hain.

const PAGE_SIZE = 10;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || '?';

const ROLE_STYLE: Record<string, string> = {
  Trader: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  Viewer: 'bg-slate-100 text-slate-700 ring-slate-200',
};

// ======================================================
// PAGE
// ======================================================

export default function UserManagement() {
  const [items, setItems] = useState<ManagedUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [activeFilter, setActiveFilter] = useState<'' | 'true' | 'false'>('');

  const [busyId, setBusyId] = useState<string | null>(null);
  const [editing, setEditing] = useState<ManagedUser | null>(null);
  const [roleTarget, setRoleTarget] = useState<ManagedUser | null>(null);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Search debounce
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listUsers({
        search,
        role,
        isActive: activeFilter === '' ? undefined : activeFilter === 'true',
        page,
        pageSize: PAGE_SIZE,
      });
      setItems(res.items);
      setTotal(res.totalCount);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [search, role, activeFilter, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleActive = async (u: ManagedUser) => {
    const next = !u.isActive;
    const message = next
      ? `Activate ${u.fullName}?`
      : `Deactivate ${u.fullName}? They will be signed out and cannot log in until you activate them again.`;
    if (!window.confirm(message)) return;

    setBusyId(u.userId);
    try {
      await setUserStatus(u.userId, next);
      toast.success(next ? 'User activated.' : 'User deactivated.');
      await load();
    } catch {
      /* toast already */
    } finally {
      setBusyId(null);
    }
  };

  const selectClass =
    'rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200';
  const iconBtn =
    'rounded-md p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30';

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-slate-900">
          <Users size={22} className="text-indigo-600" /> User management
        </h1>
        <p className="text-sm text-slate-500">
          Manage your Traders and Viewers: edit details, switch access on or off, or change their role.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name or email"
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>
        <select
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
          className={selectClass}
        >
          <option value="">All roles</option>
          {MANAGED_ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <select
          value={activeFilter}
          onChange={(e) => {
            setActiveFilter(e.target.value as '' | 'true' | 'false');
            setPage(1);
          }}
          className={selectClass}
        >
          <option value="">Active and inactive</option>
          <option value="true">Active only</option>
          <option value="false">Inactive only</option>
        </select>
        <button
          onClick={() => void load()}
          title="Refresh"
          className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && items.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-slate-400">
                    <Loader2 className="mx-auto animate-spin" size={20} />
                  </td>
                </tr>
              )}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-slate-500">
                    No users found.
                  </td>
                </tr>
              )}
              {items.map((u) => {
                const busy = busyId === u.userId;
                return (
                  <tr key={u.userId} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
                          {initials(u.fullName)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">{u.fullName}</p>
                          <p className="truncate text-xs text-slate-500">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                          ROLE_STYLE[u.role] ?? ROLE_STYLE.Viewer
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                          u.isActive ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      >
                        <span className={`size-1.5 rounded-full ${u.isActive ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(u.createdAtUtc)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-0.5">
                        {busy && <Loader2 size={16} className="mr-1 animate-spin text-slate-400" />}
                        <button className={iconBtn} title="Edit name and email" disabled={busy} onClick={() => setEditing(u)}>
                          <Pencil size={16} />
                        </button>
                        <button className={iconBtn} title="Change role" disabled={busy} onClick={() => setRoleTarget(u)}>
                          <ArrowLeftRight size={16} />
                        </button>
                        <button
                          className={iconBtn}
                          title={u.isActive ? 'Deactivate' : 'Activate'}
                          disabled={busy}
                          onClick={() => void toggleActive(u)}
                        >
                          <Power size={16} className={u.isActive ? 'text-emerald-600' : ''} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm text-slate-600">
          <span>
            {total} {total === 1 ? 'user' : 'users'}
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-slate-300 p-1.5 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft size={16} />
            </button>
            <span>
              Page {page} of {totalPages}
            </span>
            <button
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-300 p-1.5 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {editing && (
        <EditModal
          user={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void load();
          }}
        />
      )}

      {roleTarget && (
        <RoleModal
          user={roleTarget}
          onClose={() => setRoleTarget(null)}
          onSaved={() => {
            setRoleTarget(null);
            void load();
          }}
        />
      )}
    </div>
  );
}

// ======================================================
// MODAL SHELL
// ======================================================

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4">
      <div className="my-8 w-full max-w-md rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <button onClick={onClose} className="rounded-md p-1 text-slate-500 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ======================================================
// EDIT (naam, email)
// ======================================================

function EditModal({ user, onClose, onSaved }: { user: ManagedUser; onClose: () => void; onSaved: () => void }) {
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const name = fullName.trim();
    const mail = email.trim().toLowerCase();

    if (name.length < USER_LIMITS.fullNameMin || name.length > USER_LIMITS.fullNameMax) {
      toast.error(`Name must be ${USER_LIMITS.fullNameMin} to ${USER_LIMITS.fullNameMax} characters.`, { id: 'u-name' });
      return;
    }
    if (mail.length === 0 || mail.length > USER_LIMITS.emailMax || !mail.includes('@')) {
      toast.error('Please enter a valid email address.', { id: 'u-email' });
      return;
    }
    if (name === user.fullName && mail === user.email) {
      onClose(); // kuch badla hi nahi
      return;
    }

    setSaving(true);
    try {
      await updateUser(user.userId, { fullName: name, email: mail });
      toast.success('User updated.');
      onSaved();
    } catch {
      /* toast already */
    } finally {
      setSaving(false);
    }
  };

  const input =
    'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200';

  return (
    <Modal title="Edit user" onClose={onClose}>
      <div className="space-y-4 px-5 py-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Full name</label>
          <input
            className={input}
            value={fullName}
            maxLength={USER_LIMITS.fullNameMax}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
          <input
            className={input}
            type="email"
            value={email}
            maxLength={USER_LIMITS.emailMax}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </div>
      <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-4">
        <button
          onClick={onClose}
          disabled={saving}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          onClick={() => void save()}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {saving && <Loader2 size={14} className="animate-spin" />}
          Save changes
        </button>
      </div>
    </Modal>
  );
}

// ======================================================
// ROLE CHANGE (Trader <-> Viewer)
// ======================================================

function RoleModal({ user, onClose, onSaved }: { user: ManagedUser; onClose: () => void; onSaved: () => void }) {
  const [newRole, setNewRole] = useState<ManagedRole>(
    (MANAGED_ROLES.find((r) => r !== user.role) ?? 'Viewer') as ManagedRole,
  );
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await changeUserRole(user.userId, newRole);
      toast.success(`Role changed to ${newRole}.`);
      onSaved();
    } catch {
      /* toast already */
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Change role" onClose={onClose}>
      <div className="space-y-4 px-5 py-4">
        <p className="text-sm text-slate-600">
          <span className="font-medium text-slate-900">{user.fullName}</span> is currently a{' '}
          <span className="font-medium text-slate-900">{user.role}</span>.
        </p>

        <div className="grid grid-cols-2 gap-2">
          {MANAGED_ROLES.map((r) => {
            const current = r === user.role;
            const selected = r === newRole;
            return (
              <button
                key={r}
                type="button"
                disabled={current}
                onClick={() => setNewRole(r)}
                className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
                  selected
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                } disabled:cursor-not-allowed disabled:opacity-40`}
              >
                {r}
                {current && <span className="block text-xs font-normal text-slate-500">Current</span>}
              </button>
            );
          })}
        </div>

        <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
          The user will be signed out right away. The new role applies when they log in again.
        </p>
      </div>
      <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-4">
        <button
          onClick={onClose}
          disabled={saving}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          onClick={() => void save()}
          disabled={saving || newRole === user.role}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {saving && <Loader2 size={14} className="animate-spin" />}
          Change to {newRole}
        </button>
      </div>
    </Modal>
  );
}