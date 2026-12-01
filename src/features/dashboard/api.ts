import { apiClient } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';

import { summaryResponseSchema, toDashboardSummary } from './schemas';

export const dashboardApi = {
  async getSummary(params: { hideResolved: boolean }) {
    try {
      const { data } = await apiClient.get(ENDPOINTS.dashboard.summary, {
        // without showAll the API returns 0 for every count. TODO: facilityIds filter
        params: { ...params, showAll: true },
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
};
