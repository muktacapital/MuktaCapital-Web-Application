import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { searchBusinesses, type BusinessListItem, type PagedResult } from '../api/superAdminApi';
import { Button, Input } from '../../../design-system';

const PAGE_SIZE = 10;

interface Loaded {
  key: string;
  data: PagedResult<BusinessListItem> | null;
}

export default function BusinessesPage() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  const requestKey = `${search}|${page}`;
  const loading = loaded?.key !== requestKey;
  const data = loaded?.key === requestKey ? loaded.data : null;

  // Typing rukne ke 400ms baad hi search chalao
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
  const controller = new AbortController();

  searchBusinesses({ search: search || undefined, page, pageSize: PAGE_SIZE }, controller.signal)
    .then((result) => {
      if (!controller.signal.aborted) setLoaded({ key: requestKey, data: result });
    })
    .catch(() => {
      if (!controller.signal.aborted) setLoaded({ key: requestKey, data: null });
    });

  return () => controller.abort();
}, [search, page, requestKey]);

  const totalPages = data ? Math.max(Math.ceil(data.totalCount / data.pageSize), 1) : 1;

  return (
    <div>
      <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Businesses</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Search by company name, code, or a user&apos;s name or email.
      </p>

      <div className="relative mt-6 max-w-md">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
        />
        <Input id="txtSuperAdminBusinessSearch"
          type="search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search businesses..."
          className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="min-w-full text-left text-sm" id="tblBusinessesPage72">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 font-semibold">Business</th>
              <th className="px-4 py-3 font-semibold">Users</th>
              <th className="px-4 py-3 font-semibold">Traders</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Created (IST)</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                  Loading...
                </td>
              </tr>
            )}

            {!loading && (!data || data.items.length === 0) && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                  No businesses found.
                </td>
              </tr>
            )}

            {!loading &&
              data?.items.map((business) => (
                <tr key={business.id} className="text-slate-700 dark:text-slate-300">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900 dark:text-slate-100">{business.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{business.code}</p>
                  </td>
                  <td className="px-4 py-3">{business.userCount}</td>
                  <td className="px-4 py-3">{business.traderCount}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        business.isActive
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300'
                      }`}
                    >
                      {business.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3">{business.createdAtIst}</td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      to={`/superadmin/businesses/${business.id}`}
                      className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {data && data.totalCount > 0 && (
        <div className="mt-4 flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
          <span>
            Page {data.page} of {totalPages} ({data.totalCount} total)
          </span>
          <div className="flex gap-2">
            <Button id="btnPreviousBusinessesPage" variant="outline"
              type="button"
              onClick={() => setPage((value) => Math.max(value - 1, 1))}
              disabled={page <= 1}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700"
            >
              <ChevronLeft className="size-4" aria-hidden="true" /> Prev
            </Button>
            <Button id="btnNextBusinessesPage"
              type="button"
              onClick={() => setPage((value) => Math.min(value + 1, totalPages))}
              disabled={page >= totalPages}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700"
            >
              Next <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
