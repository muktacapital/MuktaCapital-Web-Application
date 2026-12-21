import React, { useCallback, useEffect, useState, useRef } from "react"; // useRef add kiya
import { Plus, Pencil, CheckCircle, XCircle, X, ShieldCheck,
  Users, Mail, Lock, Loader2, UserRound, AlertCircle, Check,Search
} from "lucide-react";
import {
  adminManagementApi,
  type AdminDto,
  type CreateAdminRequest,
  type UpdateAdminRequest,
} from "../api/adminManagement";

type ModalMode = "create" | "edit" | null;

// Modal ke teeno inputs ek hi style use karte hain
const modalInputCls =
  "w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-800 dark:focus:ring-indigo-500/20";

const modalLabelCls =
  "mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300";

const AdminManagement: React.FC = () => {
  // --- States ---
  const [admins, setAdmins] = useState<AdminDto[]>([]);
  const [modal, setModal] = useState<ModalMode>(null);
  const [selectedAdmin, setSelectedAdmin] = useState<AdminDto | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);

  // 1. DO STATES: Ek actual input ke liye, ek API call ke liye (debounced)
  const [search, setSearch] = useState("");           
  const [debouncedSearch, setDebouncedSearch] = useState(""); 
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({ fullName: "", email: "", password: "" });

  // Debounce timer ko track karne ke liye ref (cleanup ke liye)
  const debounceTimerRef = useRef<number | null>(null);

  // --- Helpers ---
  const resetForm = () => {
    setForm({ fullName: "", email: "", password: "" });
    setSelectedAdmin(null);
    setModal(null);
    setError("");
  };

  const openCreateModal = () => {
    setError("");
    setSuccess("");
    setForm({ fullName: "", email: "", password: "" });
    setModal("create");
  };

  const openEditModal = async (admin: AdminDto) => {
    setLoading(true);
    setError("");

    try {
      const result = await adminManagementApi.getById(admin.userId);
      setSelectedAdmin(result);
      setForm({
        fullName: result.fullName,
        email: result.email,
        password: "",
      });
      setModal("edit");
    } catch (err: any) {
      setError(err.response?.data?.message || "Unable to fetch admin details.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // --- DEBOUNCED FETCH LOGIC ---
  const fetchAdmins = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      // Yahan debouncedSearch use ho raha hai
      const result = await adminManagementApi.list({
        search: debouncedSearch.trim() || undefined,
        page,
        pageSize,
      });

      setAdmins(result.items);
      setTotalCount(result.totalCount);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to fetch admins.");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, page, pageSize]); // Dependency changed to debouncedSearch

  // Effect sirf tab chalta hai jab debouncedSearch badle
  useEffect(() => {
    fetchAdmins();
  }, [fetchAdmins]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
       if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  // --- Handlers ---
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (form.fullName.trim().length < 2) {
      setError("Full name must contain at least 2 characters.");
      return;
    }
    if (form.password.length < 8 || form.password.length > 128) {
      setError("Password must be between 8 and 128 characters.");
      return;
    }

    setLoading(true);
    try {
      const request: CreateAdminRequest = {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
      };

      const result = await adminManagementApi.create(request);
      setAdmins((prev) => [...prev, result]);
      setSuccess("Admin created successfully.");
      resetForm();
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to create admin.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdmin) return;

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const request: UpdateAdminRequest = {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
      };

      const result = await adminManagementApi.update(
        selectedAdmin.userId,
        request
      );

      setAdmins((prev) =>
        prev.map((admin) => (admin.userId === result.userId ? result : admin))
      );
      setSuccess("Admin updated successfully.");
      resetForm();
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to update admin.");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (admin: AdminDto) => {
    const newStatus = !admin.isActive;

    if (
      !window.confirm(
        `Are you sure you want to ${newStatus ? "activate" : "deactivate"} this admin?`
      )
    )
      return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const result = await adminManagementApi.setStatus(admin.userId, {
        isActive: newStatus,
      });

      setAdmins((prev) =>
        prev.map((item) => (item.userId === result.userId ? result : item))
      );
      setSuccess(`Admin ${newStatus ? "activated" : "deactivated"} successfully.`);
    } catch (err: any) {
      setError(err.response?.data?.message || "Unable to update admin status.");
    } finally {
      setLoading(false);
    }
  };

  // --- Computed ---
  const totalPages = Math.ceil(totalCount / pageSize);
  const startRecord = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRecord = Math.min(page * pageSize, totalCount);

  // --- Render ---
  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <div className="rounded-lg bg-indigo-100 p-2 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
                <ShieldCheck size={22} />
              </div>
              <span className="text-sm font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Administration
              </span>
            </div>
            <h3 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
              Admin Management
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Manage business administrators
            </p>
          </div>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 active:scale-95 dark:bg-indigo-500 dark:shadow-none dark:hover:bg-indigo-400"
          >
            <Plus size={19} />
            Create Admin
          </button>
        </div>

        {/* Alerts */}
        {success && (
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700 dark:border-green-400/30 dark:bg-green-500/10 dark:text-green-300">
            <CheckCircle size={20} />
            {success}
          </div>
        )}

        {error && (
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-300">
            <AlertCircle size={20} />
            {error}
          </div>
        )}

        {/* Admin Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-6 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
                <Users size={20} />
              </div>
              <div>
                <h5 className="font-bold text-slate-900 dark:text-slate-100">Administrators</h5>
                <p className="text-xs text-slate-500 dark:text-slate-400">Manage all admin accounts</p>
              </div>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {admins.length} Admins
            </span>
          </div>

          <div className="overflow-x-auto">
            {/* SEARCH INPUT WITH DEBOUNCE */}
            <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-sm">
                <Search 
                  size={18} 
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none dark:text-slate-500" 
                />
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  // UI ke liye 'search' state use karein (turant update)
                  value={search}
                  onChange={(e) => {
                    const value = e.target.value;
                    setSearch(value); // UI turant update
                    setPage(1);       // Page reset

                    // DEBOUNCE LOGIC: 300ms wait karein
                    if (debounceTimerRef.current) {
                      clearTimeout(debounceTimerRef.current);
                    }
                    debounceTimerRef.current = setTimeout(() => {
                      setDebouncedSearch(value); // API call trigger hoga
                    }, 300); // 300ms delay (apne hisab se 200-500 rakh sakte hain)
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-800 dark:focus:ring-indigo-500/20"
                />
                
                {/* Loading indicator inside input */}
                {loading && (
                  <Loader2 
                    size={18} 
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-indigo-500 animate-spin dark:text-indigo-400" 
                  />
                )}
              </div>

              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400"
              >
                <option value={5}>5 per page</option>
                <option value={10}>10 per page</option>
                <option value={20}>20 per page</option>
                <option value={50}>50 per page</option>
              </select>
            </div>

            <table className="w-full min-w-[750px] text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70">
                <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="px-6 py-4">Full Name</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Role</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Created Date</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {admins.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                        <Users size={30} />
                      </div>
                      <h6 className="font-semibold text-slate-700 dark:text-slate-200">No admins available</h6>
                      <p className="mt-1 text-sm text-slate-400 dark:text-slate-500">Create an admin to get started.</p>
                    </td>
                  </tr>
                ) : (
                  admins.map((admin) => (
                    <tr key={admin.userId} className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
                            {admin.fullName.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-semibold text-slate-800 dark:text-slate-100">{admin.fullName}</span>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">{admin.email}</td>

                      <td className="px-6 py-4">
                        <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                          {admin.role}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                            admin.isActive
                              ? "bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-300"
                              : "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300"
                          }`}
                        >
                          {admin.isActive ? <CheckCircle size={13} /> : <XCircle size={13} />}
                          {admin.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-500 dark:text-slate-400">
                        {new Date(admin.createdAtIst).toLocaleDateString()}
                      </td> 

                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEditModal(admin)}
                            disabled={loading}
                            title="Edit Admin"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-indigo-400/30 dark:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
                          >
                            <Pencil size={14} />
                            Edit
                          </button>

                          <button
                            onClick={() => handleStatusChange(admin)}
                            disabled={loading}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                              admin.isActive
                                ? "border-red-200 bg-red-50 text-red-600 hover:bg-red-100 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/20"
                                : "border-green-200 bg-green-50 text-green-600 hover:bg-green-100 dark:border-green-400/30 dark:bg-green-500/10 dark:text-green-300 dark:hover:bg-green-500/20"
                            }`}
                          >
                            {admin.isActive ? <XCircle size={14} /> : <CheckCircle size={14} />}
                            {admin.isActive ? "Deactivate" : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            {/* Pagination */}
            <div className="flex flex-col gap-4 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Showing {startRecord} to {endRecord} of {totalCount} admins
              </p>

              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((prev) => prev - 1)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Previous
                </button>

                <span className="rounded-lg bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
                  {page} / {totalPages || 1}
                </span>

                <button
                  disabled={page >= totalPages || loading}
                  onClick={() => setPage((prev) => prev + 1)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Modal (Same as before) */}
        {modal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm dark:bg-black/70">
            <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl dark:border dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-indigo-100 p-2.5 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
                    {modal === "create" ? <Plus size={22} /> : <Pencil size={22} />}
                  </div>
                  <div>
                    <h5 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                      {modal === "create" ? "Create New Admin" : "Update Admin"}
                    </h5>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {modal === "create"
                        ? "Add a new administrator account"
                        : "Update administrator information"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={resetForm}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X size={21} />
                </button>
              </div>

              <form
                onSubmit={modal === "create" ? handleCreate : handleUpdate}
                className="space-y-5 p-6"
              >
                {error && (
                  <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-300">
                    <AlertCircle size={18} />
                    {error}
                  </div>
                )}

                <div>
                  <label className={modalLabelCls}>
                    Full Name
                  </label>
                  <div className="relative">
                    <UserRound size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                    <input
                      type="text"
                      name="fullName"
                      className={modalInputCls}
                      placeholder="Enter full name"
                      value={form.fullName}
                      onChange={handleChange}
                      minLength={2}
                      maxLength={200}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className={modalLabelCls}>
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                    <input
                      type="email"
                      name="email"
                      className={modalInputCls}
                      placeholder="admin@example.com"
                      value={form.email}
                      onChange={handleChange}
                      maxLength={256}
                      required
                    />
                  </div>
                </div>

                {modal === "create" && (
                  <div>
                    <label className={modalLabelCls}>
                      Password
                    </label>
                    <div className="relative">
                      <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                      <input
                        type="password"
                        name="password"
                        className={modalInputCls}
                        placeholder="Enter password"
                        value={form.password}
                        onChange={handleChange}
                        minLength={8}
                        maxLength={128}
                        autoComplete="new-password"
                        required
                      />
                    </div>
                    <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
                      Password must be 8-128 characters.
                    </p>
                  </div>
                )}

                <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4 sm:flex-row sm:justify-end dark:border-slate-800 dark:bg-slate-800/50">
                  <button
                    type="button"
                    onClick={resetForm}
                    disabled={loading}
                    className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-indigo-500 dark:shadow-none dark:hover:bg-indigo-400"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={17} className="animate-spin" />
                        Please wait...
                      </>
                    ) : (
                      <>
                        <Check size={17} />
                        {modal === "create" ? "Create Admin" : "Save Changes"}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminManagement;