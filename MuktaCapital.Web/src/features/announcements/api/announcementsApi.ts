import api from '../../../api/axiosClient';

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

// Order backend ke enum jaisa hi rakho (enum number ho to bhi sahi naam mile)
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

const ANNOUNCEMENT_TYPES: readonly AnnouncementType[] = ['NSE', 'BSE', 'Both'];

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

export type ConcallDocumentType = 'Recording' | 'Presentation' | 'Transcript' | 'Other';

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

// Server enum ko number ya text, dono mein bhej sakta hai
interface AnnouncementDto extends Omit<Announcement, 'category' | 'type'> {
  category: string | number;
  type: string | number;
}

const toCategory = (value: string | number): AnnouncementCategory => {
  if (typeof value === 'number') return ANNOUNCEMENT_CATEGORIES[value] ?? 'Other';

  return (
    ANNOUNCEMENT_CATEGORIES.find((c) => c.toLowerCase() === value.toLowerCase()) ?? 'Other'
  );
};

const toType = (value: string | number): AnnouncementType => {
  if (typeof value === 'number') return ANNOUNCEMENT_TYPES[value] ?? 'NSE';

  return ANNOUNCEMENT_TYPES.find((t) => t.toLowerCase() === value.toLowerCase()) ?? 'NSE';
};

export const listStocks = async (signal?: AbortSignal): Promise<StockOption[]> => {
  const response = await api.get<StockOption[]>('/api/announcements/stocks', { signal });
  return response.data;
};

export const listAnnouncements = async (
  query: AnnouncementQuery,
  signal?: AbortSignal,
): Promise<PagedResult<Announcement>> => {
  const response = await api.get<PagedResult<AnnouncementDto>>('/api/announcements', {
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
  });

  return {
    ...response.data,
    items: response.data.items.map((item) => ({
      ...item,
      category: toCategory(item.category),
      type: toType(item.type),
    })),
  };
};

