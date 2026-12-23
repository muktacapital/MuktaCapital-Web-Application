import api from '../../../api/axiosClient';

export type AnnouncementCategory =
  | 'CorporateAction'
  | 'Dividend'
  | 'Bonus'
  | 'Split'
  | 'Result'
  | 'Listing'
  | 'Other';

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
  isRead: boolean;
  sourceUrl: string | null;
  pdfUrl: string | null;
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
  unreadOnly?: boolean;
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
  isRead: query.unreadOnly ? false : undefined,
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

/** Mere liye read mark karo. Fail ho to toast nahi (agli load server ki asli state dikha degi). */
export const markAnnouncementRead = async (id: string): Promise<void> => {
  await api.post(`/api/announcements/${id}/read`, null, { skipErrorToast: true });
};