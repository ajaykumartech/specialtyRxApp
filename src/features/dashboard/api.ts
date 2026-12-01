import { apiClient } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';

import { summaryResponseSchema, toDashboardSummary } from './schemas';

export const dashboardApi = {
  async getSummary(params: { hideResolved: boolean }) {
    try {
      const { data } = await apiClient.get(ENDPOINTS.dashboard.summary, {
        // showAll=true = count alerts across every facility the user can see (same as the web app).
        // Without it the API returns 0 for everything. TODO D-02: send facilityIds once the
        // Facility Filter is built.
        params: { ...params, showAll: true },
      });
      return toDashboardSummary(summaryResponseSchema.parse(data));
    } catch (error) {
      // Dev only: shows why the dashboard failed (status + validation issues).
      if (__DEV__) {
        const e = error as { response?: { status?: number; data?: unknown }; message?: string };
        console.warn('Dashboard failed:', e.response?.status ?? '', e.message, JSON.stringify(e.response?.data ?? '').slice(0, 300));
      }
      throw error;
    }
  },
};
