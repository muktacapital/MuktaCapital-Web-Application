
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Newspaper,
  RefreshCw,
} from 'lucide-react';

import { useEffect, useState } from 'react';

import {
  ANNOUNCEMENT_CATEGORIES,
  listAnnouncements,
  listStocks,
  type Announcement,
  type AnnouncementCategory,
  type Exchange,
  type PagedResult,
  type StockOption,
} from '../api/announcementsApi';

import { formatDateTime } from '../../../lib/format';
import { Badge, Button, EmptyState, ErrorState, LoadingState, Select } from '../../../design-system';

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

// Feed se aaye links: sirf http/https.
const safeUrl = (url: string | null): string | null => {
  if (!url) return null;

  try {
    const parsed = new URL(url);

    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      ? parsed.toString()
      : null;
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
  const [category, setCategory] = useState<
    '' | AnnouncementCategory
  >('');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  const requestKey = [
    stockId,
    exchange,
    category,
    page,
    reloadKey,
  ].join('|');

  const loading = loaded?.key !== requestKey;
  const data = loaded?.key === requestKey ? loaded.data : null;

  const totalPages = data
    ? Math.max(Math.ceil(data.totalCount / data.pageSize), 1)
    : 1;

  // Stocks dropdown load
  useEffect(() => {
    const controller = new AbortController();

    listStocks(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setStocks(result);
        }
      })
      .catch(() => {
        // Error ka toast axios dikha chuka hai.
      });

    return () => controller.abort();
  }, []);

  // Announcements load
  useEffect(() => {
    const controller = new AbortController();

    listAnnouncements(
      {
        stockId: stockId || undefined,
        exchange: exchange || undefined,
        category: category || undefined,
        page,
        pageSize: PAGE_SIZE,
      },
      controller.signal,
    )
      .then((result) => {
        if (!controller.signal.aborted) {
          setLoaded({
            key: requestKey,
            data: result,
          });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoaded({
            key: requestKey,
            data: null,
          });
        }
      });

    return () => controller.abort();
  }, [stockId, exchange, category, page, requestKey]);

  // Filter change hone par page reset
  const resetPage = () => {
    setPage(1);
    setOpenId(null);
  };

  // Expand / Collapse announcement
  const handleToggle = (item: Announcement) => {
    setOpenId((current) =>
      current === item.id ? null : item.id,
    );
  };

  return (
    <div>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
            <Newspaper className="size-5" aria-hidden="true" />
          </div>

          <div>
            <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
              News
            </h1>

            <p className="text-sm text-slate-500 dark:text-slate-400">
              Corporate announcements from NSE and BSE.
            </p>
          </div>
        </div>

        <Button
          id="btnReloadAnnouncements"
          variant="outline"
          type="button"
          onClick={() => setReloadKey((value) => value + 1)}
        >
          <RefreshCw size={20} aria-hidden="true" />
          Reload
        </Button>
      </div>

      {/* Filters */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {/* Stock Filter */}
        <Select
          id="ddlAnnouncementStock"
          aria-label="Stock"
          value={stockId}
          onChange={(event) => {
            setStockId(event.target.value);
            resetPage();
          }}
        >
          <option value="">All stocks</option>

          {stocks.map((stock) => (
            <option key={stock.id} value={stock.id}>
              {stock.symbol} - {stock.name}
            </option>
          ))}
        </Select>

        {/* Exchange Filter */}
        <Select
          id="ddlAnnouncementExchange"
          aria-label="Exchange"
          value={exchange}
          onChange={(event) => {
            setExchange(event.target.value as '' | Exchange);
            resetPage();
          }}
        >
          <option value="">NSE and BSE</option>
          <option value="NSE">NSE</option>
          <option value="BSE">BSE</option>
        </Select>

        {/* Category Filter */}
        <Select
          id="ddlAnnouncementCategory"
          aria-label="Category"
          value={category}
          onChange={(event) => {
            setCategory(
              event.target.value as '' | AnnouncementCategory,
            );
            resetPage();
          }}
        >
          <option value="">All categories</option>

          {ANNOUNCEMENT_CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {CATEGORY_LABEL[item]}
            </option>
          ))}
        </Select>
      </div>

      {/* Loading */}
      {loading && <LoadingState label="Loading announcements..." />}

      {/* Error */}
      {!loading && !data && (
        <ErrorState message="Could not load announcements. Please try again." onRetry={() => setReloadKey(value => value + 1)} />
      )}

      {/* Empty State */}
      {!loading && data && data.items.length === 0 && (
        <EmptyState title="No announcements found." description="Try changing the filters." />
      )}

      {/* Announcement List */}
      {!loading && data && data.items.length > 0 && (
        <ul className="mt-6 space-y-3">
          {data.items.map((item) => {
            const open = openId === item.id;
            const source = safeUrl(item.sourceUrl);
            const pdf = safeUrl(item.pdfUrl);

            return (
              <li
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              >
                {/* Announcement Header */}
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

                    <Badge>{exchangeLabel(item)}</Badge>
                    <Badge tone={item.category === 'Dividend' || item.category === 'Bonus' ? 'success' : item.category === 'Listing' ? 'warning' : 'neutral'}>{CATEGORY_LABEL[item.category]}</Badge>

                    <span className="ml-auto text-slate-500 dark:text-slate-400">
                      {formatDateTime(item.publishedDateUtc)} IST
                    </span>
                  </div>

                  <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.subject}
                  </p>
                </button>

                {/* Expanded Details */}
                {open && (
                  <div className="space-y-3 border-t border-slate-200 px-4 py-3 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-300">
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {item.stockName}
                    </p>

                    {item.title && item.title !== item.subject && (
                      <p>{item.title}</p>
                    )}

                    {source || pdf ? (
                      <div className="flex flex-wrap gap-4">
                        {source && (
                          <a
                            href={source}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                          >
                            <ExternalLink
                              className="size-4"
                              aria-hidden="true"
                            />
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
                            <FileText
                              className="size-4"
                              aria-hidden="true"
                            />
                            PDF
                          </a>
                        )}
                      </div>
                    ) : (
                      <p className="text-slate-400">
                        No attachment.
                      </p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {/* Pagination */}
      {data && data.totalCount > 0 && (
        <div className="mt-6 flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
          <span>
            Page {data.page} of {totalPages} ({data.totalCount} total)
          </span>

          <div className="flex gap-2">
            <Button
              id="btnPreviousAnnouncementsPage"
              variant="outline"
              type="button"
              onClick={() => {
                setPage((value) => Math.max(value - 1, 1));
                setOpenId(null);
              }}
              disabled={page <= 1}
            >
              <ChevronLeft size={20} aria-hidden="true" />
              Prev
            </Button>

            <Button
              id="btnNextAnnouncementsPage"
              variant="outline"
              type="button"
              onClick={() => {
                setPage((value) =>
                  Math.min(value + 1, totalPages),
                );
                setOpenId(null);
              }}
              disabled={page >= totalPages}
            >
              Next
              <ChevronRight size={20} aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
