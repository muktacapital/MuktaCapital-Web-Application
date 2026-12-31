import api from '../../../api/axiosClient';

// ==================== Announcement Types ====================

export type AnnouncementCategory =
  | 'CorporateAction'
  | 'Dividend'
  | 'Bonus'
  | 'Split'
  | 'Result'
  | 'Listing'
  | 'Concall'
  | 'Other'
  | 'AnnualReport'
  | 'CreditRating';

export type AnnouncementType = 'NSE' | 'BSE' | 'Both';

export type Exchange = 'NSE' | 'BSE';

export const ANNOUNCEMENT_CATEGORIES: readonly AnnouncementCategory[] = [
  'CorporateAction',
  'Dividend',
  'Bonus',
  'Split',
  'Result',
  'Listing',
  'Other',
  'Concall',
  'AnnualReport',
  'CreditRating',
];

const ANNOUNCEMENT_TYPES: readonly AnnouncementType[] = [
  'NSE',
  'BSE',
  'Both',
];

// ==================== Announcement Interfaces ====================

export interface StockOption {
  id: string;
  symbol: string;
  name: string;
}

export interface Announcement {
  id: string;
  stockId: string;
  stockSymbol: string;
  stockName: string;
  exchange: string;
  subject: string;
  title: string;
  category: AnnouncementCategory;
  type: AnnouncementType;
  publishedDateUtc: string;
  sourceUrl: string | null;
  pdfUrl: string | null;
  concall?: AnnouncementConcall | null;
  stockDocument?: AnnouncementStockDocument | null;
}

export type ConcallDocumentType =
  | 'Recording'
  | 'Presentation'
  | 'Transcript'
  | 'Other';

export interface AnnouncementConcallDocument {
  id: string;
  documentType: ConcallDocumentType;
  title: string;
  documentUrl: string;
  source: string;
  publishedAtUtc: string;
}

export interface AnnouncementConcall {
  id: string;
  eventDateUtc: string | null;
  documents: AnnouncementConcallDocument[];
  meetingUrl?: string | null;
  title?: string | null;
}

export type StockDocumentType = 'AnnualReport' | 'CreditRating';

export interface AnnouncementStockDocument {
  id: string;
  documentType: StockDocumentType;
  title: string;
  documentUrl: string;
  source: string;
  fiscalYear: string | null;
  ratingAgency: string | null;
  ratingValue: string | null;
  outlook: string | null;
  publishedAtUtc: string;
}

// ==================== Common Interfaces ====================

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
}

export interface AnnouncementQuery {
  stockId?: string;
  exchange?: Exchange;
  category?: AnnouncementCategory;
  fromDate?: string;
  toDate?: string;
  page: number;
  pageSize: number;
}

// ==================== Announcement DTO Mapping ====================

interface AnnouncementDto
  extends Omit<Announcement, 'category' | 'type'> {
  category: string | number;
  type: string | number;
}

const toCategory = (value: string | number): AnnouncementCategory => {
  if (typeof value === 'number') {
    return ANNOUNCEMENT_CATEGORIES[value] ?? 'Other';
  }

  return (
    ANNOUNCEMENT_CATEGORIES.find(
      (c) => c.toLowerCase() === value.toLowerCase(),
    ) ?? 'Other'
  );
};

const toType = (value: string | number): AnnouncementType => {
  if (typeof value === 'number') {
    return ANNOUNCEMENT_TYPES[value] ?? 'NSE';
  }

  return (
    ANNOUNCEMENT_TYPES.find(
      (t) => t.toLowerCase() === value.toLowerCase(),
    ) ?? 'NSE'
  );
};

// ==================== Announcement APIs ====================

export const listStocks = async (
  signal?: AbortSignal,
): Promise<StockOption[]> => {
  const response = await api.get<StockOption[]>(
    '/api/announcements/stocks',
    { signal },
  );

  return response.data;
};

export const listAnnouncements = async (
  query: AnnouncementQuery,
  signal?: AbortSignal,
): Promise<PagedResult<Announcement>> => {
  const response = await api.get<PagedResult<AnnouncementDto>>(
    '/api/announcements',
    {
      params: {
        stockId: query.stockId,
        exchange: query.exchange,
        category: query.category,
        fromDate: query.fromDate,
        toDate: query.toDate,
        page: query.page,
        pageSize: query.pageSize,
      },
      signal,
    },
  );

  return {
    ...response.data,
    items: response.data.items.map((item) => ({
      ...item,
      category: toCategory(item.category),
      type: toType(item.type),
    })),
  };
};

// ==================== YouTube Interfaces ====================

export interface YouTubeUploadRequest {
  file: File;
  title: string;
  description: string;
}

export interface YouTubeShareRequest {
  recordingUrl: string;
  title: string;
  description: string;
}

// ==================== YouTube APIs ====================

// Backend string ya { data / value / result } dono bhej sakta hai.
const toVideoUrl = (body: any): string =>
  typeof body === 'string'
    ? body
    : body?.data ?? body?.value ?? body?.result ?? '';

// Google OAuth Connect (sirf admin)
export const connectYouTube = async (): Promise<void> => {
  const response = await api.get<{ authorizationUrl: string }>(
    '/api/YouTube/connect',
  );

  window.location.assign(response.data.authorizationUrl);
};

// Upload Video to YouTube
export const uploadYouTubeVideo = async ( request: YouTubeUploadRequest,signal?: AbortSignal,): Promise<string> => {
  const formData = new FormData();
  formData.append('file', request.file);
  formData.append('title', request.title);
  formData.append('description', request.description);

  const response = await api.post('/api/YouTube/upload', formData, {
    signal,
    timeout: 0,
  });

  return toVideoUrl(response.data);
};

// Share Concall REC Recording to YouTube
export const shareConcallToYouTube = async (
  request: YouTubeShareRequest,
  signal?: AbortSignal,
): Promise<string> => {
  const response = await api.post('/api/YouTube/share-concall', request, {
    signal,
    timeout: 0, // conversion mein kai minute lag sakte hain
  });

  return toVideoUrl(response.data);
};