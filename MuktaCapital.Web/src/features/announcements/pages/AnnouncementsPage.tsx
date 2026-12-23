import { ChevronLeft, ChevronRight, ExternalLink, FileText, Newspaper, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  ANNOUNCEMENT_CATEGORIES,
  listAnnouncements,
  listStocks,
  markAnnouncementRead,
  type Announcement,
  type AnnouncementCategory,
  type Exchange,
  type PagedResult,
  type StockOption,
} from '../api/announcementsApi';
import { formatDateTime } from '../../../lib/format';

const PAGE_SIZE = 15;

const CATEGORY_LABEL: Record<AnnouncementCategory, string> = {
  CorporateAction: 'Corporate action',
  Dividend: 'Dividend',
  Bonus: 'Bonus',
  Split: 'Split',
  Result: 'Result',
  Listing: 'Listing',
  Other: 'Other',
};

const CATEGORY_STYLE: Record<AnnouncementCategory, string> = {
  CorporateAction: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
  Dividend: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  Bonus: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300',
  Split: 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-500/20 dark:text-fuchsia-300',
  Result: 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
  Listing: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  Other: 'bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300',
};

const CONTROL_CLASS =
  'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';

// Feed se aaye links: sirf http/https. "javascript:" jaise links kabhi nahi khulne chahiye.
const safeUrl = (url: string | null): string | null => {
  if (!url) return null;

  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
};

const exchangeLabel = (item: Announcement): string =>
  item.type === 'Both' ? 'NSE + BSE' : item.exchange;

interface Loaded {
  key: string;
  data: PagedResult<Announcement> | null;
}

export default function AnnouncementsPage() {
  const [stocks, setStocks] = useState<StockOption[]>([]);
  const [stockId, setStockId] = useState('');
  const [exchange, setExchange] = useState<'' | Exchange>('');
  const [category, setCategory] = useState<'' | AnnouncementCategory>('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  const requestKey = [stockId, exchange, category, unreadOnly, page, reloadKey].join('|');
  const loading = loaded?.key !== requestKey;
  const data = loaded?.key === requestKey ? loaded.data : null;
  const totalPages = data ? Math.max(Math.ceil(data.totalCount / data.pageSize), 1) : 1;

  // Stocks ka dropdown (ek baar)
  useEffect(() => {
    const controller = new AbortController();

    listStocks(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setStocks(result);
      })
      .catch(() => {
        // Error ka toast axios dikha chuka hai
      });

    return () => controller.abort();
  }, []);

  // Announcements (filter ya page badalne par)
  useEffect(() => {
    const controller = new AbortController();

    listAnnouncements(
      {
        stockId: stockId || undefined,
        exchange: exchange || undefined,
        category: category || undefined,
        unreadOnly,
        page,
        pageSize: PAGE_SIZE,
      },
      controller.signal,
    )
      .then((result) => {
        if (!controller.signal.aborted) setLoaded({ key: requestKey, data: result });
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoaded({ key: requestKey, data: null });
      });

    return () => controller.abort();
  }, [stockId, exchange, category, unreadOnly, page, requestKey]);

  const resetPage = () => {
    setPage(1);
    setOpenId(null);
  };

  const handleToggle = (item: Announcement) => {
    const opening = openId !== item.id;
    setOpenId(opening ? item.id : null);

    if (opening && !item.isRead) {
      // Turant "read" dikhao, server par peeche se
      setLoaded((previous) =>
        previous && previous.data
          ? {
              ...previous,
              data: {
                ...previous.data,
                items: previous.data.items.map((i) => (i.id === item.id ? { ...i, isRead: true } : i)),
              },
            }
          : previous,
      );

      void markAnnouncementRead(item.id).catch(() => {
        // Agli baar load par server ki asli state dikhegi
      });
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
            <Newspaper className="size-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">News</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Corporate announcements from NSE and BSE.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setReloadKey((value) => value + 1)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          Reload
        </button>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <select
          aria-label="Stock"
          value={stockId}
          onChange={(event) => {
            setStockId(event.target.value);
            resetPage();
          }}
          className={CONTROL_CLASS}
        >
          <option value="">All stocks</option>
          {stocks.map((stock) => (
            <option key={stock.id} value={stock.id}>
              {stock.symbol} - {stock.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Exchange"
          value={exchange}
          onChange={(event) => {
            setExchange(event.target.value as '' | Exchange);
            resetPage();
          }}
          className={CONTROL_CLASS}
        >
          <option value="">NSE and BSE</option>
          <option value="NSE">NSE</option>
          <option value="BSE">BSE</option>
        </select>

        <select
          aria-label="Category"
          value={category}
          onChange={(event) => {
            setCategory(event.target.value as '' | AnnouncementCategory);
            resetPage();
          }}
          className={CONTROL_CLASS}
        >
          <option value="">All categories</option>
          {ANNOUNCEMENT_CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {CATEGORY_LABEL[item]}
            </option>
          ))}
        </select>

        <label className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(event) => {
              setUnreadOnly(event.target.checked);
              resetPage();
            }}
            className="size-4 rounded border-slate-300 text-indigo-600"
          />
          Unread only
        </label>
      </div>

      {loading && <p className="mt-8 text-sm text-slate-500 dark:text-slate-400">Loading...</p>}

      {!loading && !data && (
        <p className="mt-8 rounded-xl border border-dashed border-red-300 p-6 text-sm text-red-600 dark:border-red-500/40 dark:text-red-400">
          Could not load announcements. Please try again.
        </p>
      )}

      {!loading && data && data.items.length === 0 && (
        <p className="mt-8 rounded-xl border border-dashed border-slate-300 p-6 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          No announcements found.
        </p>
      )}

      {!loading && data && data.items.length > 0 && (
        <ul className="mt-6 space-y-3">
          {data.items.map((item) => {
            const open = openId === item.id;
            const source = safeUrl(item.sourceUrl);
            const pdf = safeUrl(item.pdfUrl);

            return (
              <li
                key={item.id}
                className={`rounded-xl border bg-white dark:bg-slate-900 ${
                  item.isRead
                    ? 'border-slate-200 dark:border-slate-800'
                    : 'border-indigo-300 dark:border-indigo-500/50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleToggle(item)}
                  aria-expanded={open}
                  className="w-full p-4 text-left"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-md bg-slate-900 px-2 py-0.5 font-semibold text-white dark:bg-slate-100 dark:text-slate-900">
                      {item.stockSymbol}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {exchangeLabel(item)}
                    </span>
                    <span className={`rounded-full px-2 py-0.5 font-medium ${CATEGORY_STYLE[item.category]}`}>
                      {CATEGORY_LABEL[item.category]}
                    </span>
                    {!item.isRead && <span className="size-2 rounded-full bg-indigo-500" aria-label="Unread" />}
                    <span className="ml-auto text-slate-500 dark:text-slate-400">
                     {formatDateTime(item.publishedDateUtc)} IST
                    </span>
                  </div>

                  <p
                    className={`mt-2 text-sm text-slate-900 dark:text-slate-100 ${
                      item.isRead ? 'font-medium' : 'font-semibold'
                    }`}
                  >
                    {item.subject}
                  </p>
                </button>

                {open && (
                  <div className="space-y-3 border-t border-slate-200 px-4 py-3 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-300">
                    <p className="font-medium text-slate-900 dark:text-slate-100">{item.stockName}</p>

                    {item.title && item.title !== item.subject && <p>{item.title}</p>}

                    {source || pdf ? (
                      <div className="flex flex-wrap gap-4">
                        {source && (
                          <a
                            href={source}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                          >
                            <ExternalLink className="size-4" aria-hidden="true" />
                            Open source
                          </a>
                        )}
                        {pdf && (
                          <a
                            href={pdf}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                          >
                            <FileText className="size-4" aria-hidden="true" />
                            PDF
                          </a>
                        )}
                      </div>
                    ) : (
                      <p className="text-slate-400">No attachment.</p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {data && data.totalCount > 0 && (
        <div className="mt-6 flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
          <span>
            Page {data.page} of {totalPages} ({data.totalCount} total)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setPage((value) => Math.max(value - 1, 1));
                setOpenId(null);
              }}
              disabled={page <= 1}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700"
            >
              <ChevronLeft className="size-4" aria-hidden="true" /> Prev
            </button>
            <button
              type="button"
              onClick={() => {
                setPage((value) => Math.min(value + 1, totalPages));
                setOpenId(null);
              }}
              disabled={page >= totalPages}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700"
            >
              Next <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}