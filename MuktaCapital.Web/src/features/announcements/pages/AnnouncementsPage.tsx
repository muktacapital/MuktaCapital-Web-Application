import { ChevronLeft, ChevronRight, ExternalLink, FileText, Headphones, Newspaper, Presentation,
  RefreshCw, Video,} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ANNOUNCEMENT_CATEGORIES, connectYouTube, listAnnouncements, listStocks,
  shareConcallToYouTube,type Announcement,type AnnouncementCategory,type AnnouncementConcallDocument,
  type Exchange,type PagedResult,type StockOption,
} from '../api/announcementsApi';
import { formatDateTime } from '../../../lib/format';
import {Badge,Button,EmptyState,ErrorState,LoadingState,Select,} from '../../../design-system';
import toast from 'react-hot-toast';

const PAGE_SIZE = 15;
// Component remount hone par bhi cache preserve rahega.
// Cache key me stock, exchange, category aur page include hain.
const announcementsCache = new Map<string, PagedResult<Announcement>>();

const CATEGORY_LABEL: Record<AnnouncementCategory, string> = {
  CorporateAction: 'Corporate action',
  Dividend: 'Dividend',
  Bonus: 'Bonus',
  Split: 'Split',
  Result: 'Result',
  Listing: 'Listing',
  Other: 'Other',
  Concall: 'Concall',
  AnnualReport: 'Annual report',
  CreditRating: 'Credit rating',
};

const FILTERS: {
  value: '' | AnnouncementCategory;
  label: string;
  path: string;
}[] = [
  { value: '', label: 'All updates', path: 'news' },
  { value: 'Concall', label: 'Concalls', path: 'concall' },
  { value: 'AnnualReport', label: 'Annual reports', path: 'annual-report' },
  { value: 'CreditRating', label: 'Credit ratings', path: 'credit-rating' },
];

const safeUrl = (url: string | null | undefined): string | null => {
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

const CONCALL_RESOURCES = [
  { type: 'Transcript', label: 'Transcript', icon: FileText },
  { type: 'Presentation', label: 'PPT', icon: Presentation },
  { type: 'Recording', label: 'REC', icon: Headphones },
] as const;

interface Loaded {
  key: string;
  data: PagedResult<Announcement> | null;
}

export default function AnnouncementsPage() {
  // TODO: apne login user ke role se lagao. Test ke liye true karo.
  const isAdmin: boolean = false;
  const navigate = useNavigate();
  const routerLocation = useLocation();

  const [stocks, setStocks] = useState<StockOption[]>([]);
  const [stockId, setStockId] = useState('');
  const [exchange, setExchange] = useState<'' | Exchange>('');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  // YouTube upload states
  const [uploadingRecordingId, setUploadingRecordingId] = useState<string | null>(null);
  const [uploadedRecordings, setUploadedRecordings] = useState<Record<string, string>>({});
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});

  // Reload button ke click ko normal tab navigation se alag pehchanne ke liye.
  const previousReloadKey = useRef(reloadKey);

  const category: '' | AnnouncementCategory =
    routerLocation.pathname.endsWith('/concall')
      ? 'Concall'
      : routerLocation.pathname.endsWith('/annual-report')
        ? 'AnnualReport'
        : routerLocation.pathname.endsWith('/credit-rating')
          ? 'CreditRating'
          : '';

  // Har filter combination ka alag cache key.
  // reloadKey ko cache key me include nahi karna hai.
  const requestKey = [
    stockId || 'all-stocks',
    exchange || 'all-exchanges',
    category || 'all-categories',
    page,
  ].join('|');

  const loading = loaded?.key !== requestKey;
  const data = loaded?.key === requestKey ? loaded.data : null;

  const totalPages = data
    ? Math.max(Math.ceil(data.totalCount / data.pageSize), 1)
    : 1;

  useEffect(() => {
    setPage(1);
    setOpenId(null);
  }, [category]);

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

  useEffect(() => {
    const controller = new AbortController();

    // Reload button click hua hai ya normal tab/filter navigation?
    const forceReload = previousReloadKey.current !== reloadKey;
    previousReloadKey.current = reloadKey;

    // Cache available hai aur manual Reload nahi hua, to API call skip karo.
    const cachedData = announcementsCache.get(requestKey);

    if (cachedData && !forceReload) {
      setLoaded({ key: requestKey, data: cachedData });
      return () => controller.abort();
    }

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
          // Fresh API response ko cache me save karo.
          announcementsCache.set(requestKey, result);
          setLoaded({ key: requestKey, data: result });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          // Refresh fail ho to purana cached data available ho to use dikhao.
          const fallbackData = announcementsCache.get(requestKey) ?? null;
          setLoaded({ key: requestKey, data: fallbackData });
        }
      });

    return () => controller.abort();
  }, [stockId, exchange, category, page, requestKey, reloadKey]);

  const resetPage = () => {
    setPage(1);
    setOpenId(null);
  };

  const handleCategoryChange = (nextCategory: '' | AnnouncementCategory) => {
    const selectedFilter = FILTERS.find(
      (filter) => filter.value === nextCategory,
    );

    if (!selectedFilter) return;

    const basePath = routerLocation.pathname.replace(
      /\/(news|concall|annual-report|credit-rating)\/?$/,
      '',
    );

    navigate(`${basePath}/${selectedFilter.path}`);
  };

  const handleToggle = (item: Announcement) => {
    setOpenId((current) => (current === item.id ? null : item.id));
  };

  const handleConnectYouTube = async () => {
    try {
      await connectYouTube();
    } catch {
      toast.error('YouTube could not connect.');
    }
  };

  // Share Concall REC recording to YouTube
  const handleShareToYouTube = async (
    item: Announcement,
    document: AnnouncementConcallDocument,
  ) => {
    // Ek waqt mein ek hi recording upload hogi.
    if (uploadingRecordingId !== null) return;

    const recordingUrl = safeUrl(document.documentUrl);

    if (!recordingUrl) {
      setUploadErrors((prev) => ({
        ...prev,
        [document.id]: 'Invalid recording URL.',
      }));
      return;
    }

    setUploadingRecordingId(document.id);

    setUploadErrors((prev) => ({
      ...prev,
      [document.id]: '',
    }));

    try {
      const youtubeUrl = await shareConcallToYouTube({
        recordingUrl,
        title: `${item.stockSymbol} - Concall Recording`,
        description: `${item.stockName} - Concall recording uploaded from MuktaCapital.`,
      });

      if (!safeUrl(youtubeUrl)) {
        setUploadErrors((prev) => ({
          ...prev,
          [document.id]:
            'Video URL nahi mila. YouTube Studio check karo, dobara upload mat karo.',
        }));
        return;
      }

      // Successful upload ka YouTube URL state mein save karo.
      setUploadedRecordings((prev) => ({
        ...prev,
        [document.id]: youtubeUrl,
      }));
    } catch (error: unknown) {
      const apiData = (
        error as {
          response?: { data?: { code?: string; message?: string } };
        }
      ).response?.data;

      const message =
        apiData?.code === 'YOUTUBE_RECONNECT'
          ? isAdmin
            ? 'YouTube expire ho gaya. Upar "Connect YouTube" dabao.'
            : 'YouTube connection expire ho gaya hai. Admin se contact karo.'
          : apiData?.message ?? 'Upload fail ho gaya. Thodi der baad try karo.';

      setUploadErrors((prev) => ({
        ...prev,
        [document.id]: message,
      }));
    } finally {
      setUploadingRecordingId(null);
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
            <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
              Announcements & Concalls
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              NSE and BSE disclosures, with concall documents when available.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {isAdmin && (
            <Button
              id="btnConnectYouTube"
              variant="outline"
              type="button"
              onClick={handleConnectYouTube}
            >
              <Video size={20} aria-hidden="true" />
              Connect YouTube
            </Button>
          )}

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
      </div>

      {/* Category buttons; clicking changes the URL */}
      <div className="mt-5 inline-flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-900">
        {FILTERS.map((filter) => (
          <button
            key={filter.path}
            type="button"
            aria-pressed={category === filter.value}
            onClick={() => handleCategoryChange(filter.value)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              category === filter.value
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Stock, exchange and category dropdowns */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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

        <Select
          id="ddlAnnouncementCategory"
          aria-label="Category"
          value={category}
          onChange={(event) => {
            handleCategoryChange(
              event.target.value as '' | AnnouncementCategory,
            );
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

      {loading && <LoadingState label="Loading announcements..." />}

      {!loading && !data && (
        <ErrorState
          message="Could not load announcements. Please try again."
          onRetry={() => setReloadKey((value) => value + 1)}
        />
      )}

      {!loading && data && data.items.length === 0 && (
        <EmptyState
          title="No announcements found."
          description="Try changing the filters."
        />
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
                className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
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

                    <Badge>{exchangeLabel(item)}</Badge>
                    <Badge
                      tone={
                        item.category === 'Dividend' ||
                        item.category === 'Bonus'
                          ? 'success'
                          : item.category === 'Listing' ||
                              item.category === 'Concall'
                            ? 'warning'
                            : 'neutral'
                      }
                    >
                      {CATEGORY_LABEL[item.category]}
                    </Badge>

                    <span className="ml-auto text-slate-500 dark:text-slate-400">
                      {formatDateTime(item.publishedDateUtc)} IST
                    </span>
                  </div>

                  <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.subject}
                  </p>

                  {item.concall?.title &&
                    item.concall.title !== item.subject && (
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                        {item.concall.title}
                      </p>
                    )}
                </button>

                {item.concall && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-4 py-3 dark:border-slate-800">
                    {item.concall.eventDateUtc && (
                      <span className="mr-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                        Scheduled {formatDateTime(item.concall.eventDateUtc)} IST
                      </span>
                    )}

                    {safeUrl(item.concall.meetingUrl) && (
                      <a
                        href={safeUrl(item.concall.meetingUrl)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
                      >
                        <ExternalLink className="size-4" aria-hidden="true" />
                        Call registration
                      </a>
                    )}

                    {CONCALL_RESOURCES.flatMap((resource) => {
                      const documents =
                        item.concall?.documents.filter(
                          (candidate) =>
                            candidate.documentType === resource.type &&
                            safeUrl(candidate.documentUrl),
                        ) ?? [];

                      const Icon = resource.icon;

                      if (documents.length === 0) {
                        return (
                          <div
                            key={resource.type}
                            className="flex flex-wrap items-center gap-2"
                          >
                            <span
                              aria-disabled="true"
                              title={`${resource.label} link is not available yet`}
                              className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-400 dark:border-slate-700 dark:text-slate-500"
                            >
                              <Icon className="size-4" aria-hidden="true" />
                              {resource.label}
                            </span>

                            {resource.type === 'Recording' && (
                              <button
                                type="button"
                                disabled
                                title="REC recording is not available"
                                className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-400 opacity-60 dark:border-slate-700 dark:text-slate-500"
                              >
                                <Video className="size-4" aria-hidden="true" />
                                Share to YouTube
                              </button>
                            )}
                          </div>
                        );
                      }

                      return documents.map((document) => {
                        const uploadedUrl = uploadedRecordings[document.id];
                        const isUploading = uploadingRecordingId === document.id;
                        const uploadError = uploadErrors[document.id];

                        return (
                          <div
                            key={document.id}
                            className="flex flex-wrap items-center gap-2"
                          >
                            {/* Original document / recording link */}
                            <a
                              href={safeUrl(document.documentUrl)!}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={document.title}
                              className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
                            >
                              <Icon className="size-4" aria-hidden="true" />
                              {resource.label}
                            </a>

                            {/* Share to YouTube */}
                            {resource.type === 'Recording' && (
                              <>
                                {uploadedUrl ? (
                                  <a
                                    href={uploadedUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-md border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-400"
                                  >
                                    <Video className="size-4" />
                                    Uploaded Successfully
                                    <ExternalLink className="size-3" />
                                  </a>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleShareToYouTube(item, document)}
                                    disabled={uploadingRecordingId !== null}
                                    className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400"
                                  >
                                    <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true">
                                      <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
                                    </svg>
                                    {isUploading ? 'Uploading...' : 'Share to YouTube'}
                                  </button>
                                )}

                                {uploadError && (
                                  <span
                                    role="alert"
                                    className="w-full text-xs text-red-600 dark:text-red-400"
                                  >
                                    {uploadError}
                                  </span>
                                )}
                              </>
                            )}
                          </div>
                        );
                      });
                    })}

                    {item.concall.documents
                      .filter(
                        (document) =>
                          document.documentType === 'Other' &&
                          !document.documentUrl.toLowerCase().endsWith('.xml'),
                      )
                      .map((document) => {
                        const url = safeUrl(document.documentUrl);

                        return url ? (
                          <a
                            key={document.id}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={document.title}
                            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <ExternalLink className="size-4" aria-hidden="true" />
                            Filing
                          </a>
                        ) : null;
                      })}
                  </div>
                )}

                {item.stockDocument && (
                  <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 px-4 py-3 dark:border-slate-800">
                    {safeUrl(item.stockDocument.documentUrl) && (
                      <a
                        href={safeUrl(item.stockDocument.documentUrl)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={item.stockDocument.title}
                        className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300"
                      >
                        <FileText className="size-4" aria-hidden="true" />
                        {item.stockDocument.documentType === 'AnnualReport'
                          ? 'Annual report'
                          : 'Rating report'}
                      </a>
                    )}

                    {item.stockDocument.documentType === 'AnnualReport' &&
                      item.stockDocument.fiscalYear && (
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          FY {item.stockDocument.fiscalYear}
                        </span>
                      )}

                    {item.stockDocument.documentType === 'CreditRating' && (
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {[
                          item.stockDocument.ratingAgency,
                          item.stockDocument.ratingValue,
                          item.stockDocument.outlook,
                        ]
                          .filter(Boolean)
                          .join(' · ') || 'Rating details in source report'}
                      </span>
                    )}
                  </div>
                )}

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
                setPage((value) => Math.min(value + 1, totalPages));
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