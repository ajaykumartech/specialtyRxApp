import { apiClient } from '@/api/client';
import { alertPaths, type AlertCategoryId } from '@/api/endpoints';

import { alertListResponseSchema, toAlertDetail, toAlertPage } from './schemas';

export const FIRST_PAGE = 1;

export const alertsApi = {
  async getList(params: { category: AlertCategoryId; page: number; search?: string }) {
    const { category, page, search } = params;
    const { data } = await apiClient.get(alertPaths(category).list, {
      params: {
        showAll: true,
        ...(search ? { searchValue: search } : {}),
        ...(page > FIRST_PAGE ? { page } : {}),
      },
    });
    return toAlertPage(alertListResponseSchema.parse(data), category, page);
  },

  async getDetail(params: { category: AlertCategoryId; id: string; detailId: string }) {
    const { category, id, detailId } = params;
    const path = alertPaths(category, detailId).detail!;
    const { data } = await apiClient.get(path, { params: { archived: false } });
    return toAlertDetail(data, category, id);
  },
};
