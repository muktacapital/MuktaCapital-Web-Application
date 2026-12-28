import api from '../../../api/axiosClient';
import type { PagedResult } from './superAdminApi';

export interface SyncResult {
  success: boolean;
  message: string;
  fetchedCount: number;
  newAnnouncementsSaved: number;
  alreadyInDatabase: number;
  crossExchangeDuplicates: number;
  newConcallsSaved: number;
  newConcallDocumentsSaved: number;
  newStockDocumentsSaved: number;
  errors: string[];
}

export interface FetchLog {
  id: string;
  exchange: string;
  status: string;
  totalAnnouncementsFound: number;
  newAnnouncements: number;
  duplicateAnnouncements: number;
  fetchStartedIst: string;
  indianFetchTime: string;
  errorMessage: string | null;
  fetchType: string | null;
}

export interface FetchHistoryQuery {
  exchange?: string;
  status?: string;
  page: number;
  pageSize: number;
}

/** Abhi sync chalao. Kai exchanges ka internet fetch hota hai, isliye lamba timeout (2 minute). */
export const syncAnnouncementsNow = async (): Promise<SyncResult> => {
  const response = await api.post<SyncResult>('/api/superadmin/announcements/sync', null, {
    timeout: 120_000,
  });
  return response.data;
};

export const getFetchHistory = async (
  query: FetchHistoryQuery,
  signal?: AbortSignal,
): Promise<PagedResult<FetchLog>> => {
  const response = await api.get<PagedResult<FetchLog>>('/api/superadmin/announcements/history', {
    params: query,
    signal,
  });
  return response.data;
};
