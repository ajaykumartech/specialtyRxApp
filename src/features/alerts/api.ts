import { apiClient } from '@/api/client';
import { alertPaths, type AlertCategoryId } from '@/api/endpoints';

import { alertListResponseSchema, toAlertPage } from './schemas';

/** First page number. Change to 0 if the API turns out to be zero-based. */
export const FIRST_PAGE = 1;

export const alertsApi = {
  /** GET /<category path>?showAll=true&searchValue=…&page=… */
  async getList(params: { category: AlertCategoryId; page: number; search?: string }) {
    const { category, page, search } = params;
    const { data } = await apiClient.get(alertPaths(category).list, {
      params: {
        showAll: true,
        ...(search ? { searchValue: search } : {}),
        page,
      },
    });
    return toAlertPage(alertListResponseSchema.parse(data), category, page);
  },
};
