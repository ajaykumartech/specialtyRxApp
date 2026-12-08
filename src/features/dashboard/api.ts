import { apiClient } from '@/api/client';
import { ENDPOINTS, alertPaths, type AlertCategoryId } from '@/api/endpoints';
import { alertListResponseSchema, toAlertPage } from '@/features/alerts/schemas';
import { facilityQueryParams, type FacilityFilter } from '@/features/facilities/store';

import { summaryResponseSchema, toDashboardSummary } from './schemas';

export const dashboardApi = {
  async getSummary({ hideResolved, filter }: { hideResolved: boolean; filter: FacilityFilter }) {
    try {
      const { data } = await apiClient.get(ENDPOINTS.dashboard.summary, {
        // Same params as the web dashboard. With showAll off and no facilities selected
        // the API returns 0 for every count (web behaves the same).
        params: { hideResolved, ...facilityQueryParams(filter) },
        paramsSerializer: { indexes: null },
      });
      return toDashboardSummary(summaryResponseSchema.parse(data));
    } catch (error) {
      if (__DEV__) {
        const e = error as { response?: { status?: number; data?: unknown }; message?: string };
        console.warn(
          'Dashboard failed:',
          e.response?.status ?? '',
          e.message,
          JSON.stringify(e.response?.data ?? '').slice(0, 300),
        );
      }
      throw error;
    }
  },

  /**
   * Match counts per category for a search (Rx no, patient name, drug name).
   * /alerts/summary has no search support, so like the web app this asks each
   * category's list endpoint with `searchValue` and reads its `count`.
   */
  async getSearchCounts(params: {
    search: string;
    categories: AlertCategoryId[];
    hideResolved: boolean;
    filter: FacilityFilter;
    signal?: AbortSignal;
  }): Promise<Record<string, number>> {
    const { search, categories, hideResolved, filter, signal } = params;
    const counts: Record<string, number> = {};
    let next = 0;
    // At most 4 requests at a time.
    const worker = async () => {
      while (next < categories.length) {
        const category = categories[next++];
        const { data } = await apiClient.get(alertPaths(category).list, {
          params: {
            searchValue: search,
            ...(filter.showAll ? { showAll: true } : {}),
            ...(filter.selectedIds.length > 0 ? { facilityIds: filter.selectedIds } : {}),
            ...(hideResolved ? {} : { hideResolved: false }),
          },
          paramsSerializer: { indexes: null },
          signal,
        });
        const page = toAlertPage(alertListResponseSchema.parse(data), category, 1);
        counts[category] = page.total ?? page.items.length;
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, categories.length) }, worker));
    return counts;
  },
};
