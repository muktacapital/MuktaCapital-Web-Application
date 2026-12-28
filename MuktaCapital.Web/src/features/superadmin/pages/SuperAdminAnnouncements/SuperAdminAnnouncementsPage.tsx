import { ChevronLeft, ChevronRight, LoaderCircle, RefreshCw, Rss } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import {
  getFetchHistory,
  syncAnnouncementsNow,
  type FetchLog,
  type SyncResult,
} from '../../api/superAdminAnnouncementsApi';
import type { PagedResult } from '../../../announcements/api/announcementsApi';
import { formatDateTime } from '../../../../lib/format';
import { Button } from '../../../../design-system';

const PAGE_SIZE = 15;

const CONTROL_CLASS =
  'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';

interface Loaded {
  key: string;
  data: PagedResult<FetchLog> | null;
}

interface StatProps {
  label: string;
  value: number;
}

function Stat({ label, value }: StatProps) {
  return (
    <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
      <dt className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100">{value}</dd>
    </div>
  );
}

export default function SuperAdminAnnouncementsPage() {
  const [exchange, setExchange] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [lastResult, setLastResult] = useState<SyncResult | null>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  const requestKey = [exchange, status, page, reloadKey].join('|');
  const loading = loaded?.key !== requestKey;
  const data = loaded?.key === requestKey ? loaded.data : null;
  const totalPages = data ? Math.max(Math.ceil(data.totalCount / data.pageSize), 1) : 1;

  useEffect(() => {
    const controller = new AbortController();

    getFetchHistory(
      { exchange: exchange || undefined, status: status || undefined, page, pageSize: PAGE_SIZE },
      controller.signal,
    )
      .then((result) => {
        if (!controller.signal.aborted) setLoaded({ key: requestKey, data: result });
      })
      .catch(() => {
        // Error ka toast axios dikha chuka hai
        if (!controller.signal.aborted) setLoaded({ key: requestKey, data: null });
      });

    return () => controller.abort();
  }, [exchange, status, page, requestKey]);

  const handleSync = async () => {
    if (syncing) return;
    setSyncing(true);

    try {
      const result = await syncAnnouncementsNow();
      setLastResult(result);

      if (result.success) {
        toast.success(
          `Sync finished: ${result.newAnnouncementsSaved} announcements, ${result.newConcallsSaved} concalls, ${result.newConcallDocumentsSaved} concall links, and ${result.newStockDocumentsSaved} annual report/credit rating documents added.`,
        );
      } else {
        toast.error('Sync finished with errors. See the details below.');
      }

      setPage(1);
      setReloadKey((value) => value + 1);
    } catch {
      // Error ka toast axios dikha chuka hai (jaise "sync already running")
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
            <Rss className="size-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Announcements sync</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Scheduled sync runs in the Worker. Use Sync now to run it immediately.
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <Button id="btnReloadAnnouncementSync" variant="outline"
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Reload
          </Button>

          <Button id="btnRunAnnouncementSync"
            type="button"
            onClick={() => void handleSync()}
            disabled={syncing}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {syncing ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="size-4" aria-hidden="true" />
            )}
            {syncing ? 'Syncing...' : 'Sync now'}
          </Button>
        </div>
      </div>

      {lastResult && (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            Last manual sync: {lastResult.message}
          </p>

          <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
            <Stat label="Fetched" value={lastResult.fetchedCount} />
            <Stat label="New saved" value={lastResult.newAnnouncementsSaved} />
            <Stat label="Already saved" value={lastResult.alreadyInDatabase} />
            <Stat label="Duplicates" value={lastResult.crossExchangeDuplicates} />
            <Stat label="New concalls" value={lastResult.newConcallsSaved} />
            <Stat label="Concall links" value={lastResult.newConcallDocumentsSaved} />
            <Stat label="Reports & ratings" value={lastResult.newStockDocumentsSaved} />
          </dl>

          {lastResult.errors.length > 0 && (
            <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-red-600 dark:text-red-400">
              {lastResult.errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <h2 className="mt-8 text-lg font-semibold text-slate-900 dark:text-slate-100">Fetch history</h2>

      <div className="mt-3 grid max-w-md gap-3 sm:grid-cols-2">
        <select
          aria-label="Exchange"
          value={exchange}
          onChange={(event) => {
            setExchange(event.target.value);
            setPage(1);
          }}
          className={CONTROL_CLASS}
         id="ddlSuperAdminAnnouncementsPage161">
          <option value="">All exchanges</option>
          <option value="NSE">NSE</option>
          <option value="BSE">BSE</option>
        </select>

        <select
          aria-label="Status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className={CONTROL_CLASS}
         id="ddlSuperAdminAnnouncementsPage175">
          <option value="">All statuses</option>
          <option value="Success">Success</option>
          <option value="Error">Error</option>
        </select>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="min-w-full text-left text-sm" id="tblSuperAdminAnnouncementsPage191">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 font-semibold">Started (IST)</th>
              <th className="px-4 py-3 font-semibold">Exchange</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Found</th>
              <th className="px-4 py-3 font-semibold">New</th>
              <th className="px-4 py-3 font-semibold">Duplicates</th>
              <th className="px-4 py-3 font-semibold">Error</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                  Loading...
                </td>
              </tr>
            )}

            {!loading && (!data || data.items.length === 0) && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                  {data ? 'No sync has run yet.' : 'Could not load the history.'}
                </td>
              </tr>
            )}

            {!loading &&
              data?.items.map((log) => (
                <tr key={log.id} className="text-slate-700 dark:text-slate-300">
                  <td className="whitespace-nowrap px-4 py-3"> {formatDateTime(log.fetchStartedIst)}</td>
                  <td className="px-4 py-3">{log.exchange}</td>
                  <td className="px-4 py-3">{log.fetchType ?? '-'}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        log.status === 'Success'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300'
                      }`}
                    >
                      {log.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">{log.totalAnnouncementsFound}</td>
                  <td className="px-4 py-3">{log.newAnnouncements}</td>
                  <td className="px-4 py-3">{log.duplicateAnnouncements}</td>
                  <td className="max-w-xs truncate px-4 py-3 text-red-600 dark:text-red-400" title={log.errorMessage ?? ''}>
                    {log.errorMessage ?? ''}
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
            <button
              type="button"
              onClick={() => setPage((value) => Math.max(value - 1, 1))}
              disabled={page <= 1}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700"
             id="btnSuperAdminAnnouncementsPage256">
              <ChevronLeft className="size-4" aria-hidden="true" /> Prev
            </button>
            <button
              type="button"
              onClick={() => setPage((value) => Math.min(value + 1, totalPages))}
              disabled={page >= totalPages}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700"
             id="btnSuperAdminAnnouncementsPage264">
              Next <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
