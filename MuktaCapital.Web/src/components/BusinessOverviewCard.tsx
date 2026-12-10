import { Building2, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import api from '../api/axiosClient';

interface BusinessOverview {
  businessId: string;
  businessName: string;
  businessCode: string;
  businessIsActive: boolean;
  userCount: number;
  traderCount: number;
  userId: string;
  userName: string;
  role: string;
  isSupportSession: boolean;
  openedBy: string | null;
}

type Status = 'loading' | 'ready' | 'error';

interface BusinessOverviewCardProps {
  title: string;
}

export default function BusinessOverviewCard({ title }: BusinessOverviewCardProps) {
  const [data, setData] = useState<BusinessOverview | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    api
      .get<BusinessOverview>('/api/business/overview', { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        setData(response.data);
        setStatus('ready');
      })
      .catch(() => {
        // Error ka toast axios dikha chuka hai
        if (!controller.signal.aborted) setStatus('error');
      });

    return () => controller.abort();
  }, [reloadKey]);

  const reload = () => {
    setStatus('loading');
    setReloadKey((value) => value + 1);
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{title}</h1>

        <button
          type="button"
          onClick={reload}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          Reload
        </button>
      </div>

      {status === 'loading' && (
        <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">Loading business...</p>
      )}

      {status === 'error' && (
        <p className="mt-6 rounded-xl border border-dashed border-red-300 p-6 text-sm text-red-600 dark:border-red-500/40 dark:text-red-400">
          Could not load the business. If you are a Super Admin, open a business first.
        </p>
      )}

      {status === 'ready' && data && (
        <div className="mt-6 max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
              <Building2 className="size-6" aria-hidden="true" />
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-xl font-semibold text-slate-900 dark:text-slate-100">
                {data.businessName}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {data.businessCode} &middot; {data.businessIsActive ? 'Active' : 'Inactive'}
              </p>
            </div>
          </div>

          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                You are viewing as
              </dt>
              <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                {data.userName}{' '}
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                  {data.role}
                </span>
              </dd>
            </div>

            <div>
              <dt className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <Users className="size-3.5" aria-hidden="true" />
                Users in this business
              </dt>
              <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                {data.userCount} ({data.traderCount} traders)
              </dd>
            </div>
          </dl>

          {data.isSupportSession && (
            <p className="mt-6 flex items-center gap-2 rounded-lg bg-amber-100 px-3 py-2 text-sm font-medium text-amber-900">
              <ShieldCheck className="size-4" aria-hidden="true" />
              Opened by Super Admin{data.openedBy ? ` ${data.openedBy}` : ''}
            </p>
          )}

          <p className="mt-4 break-all text-xs text-slate-400">Business ID: {data.businessId}</p>
        </div>
      )}
    </div>
  );
}