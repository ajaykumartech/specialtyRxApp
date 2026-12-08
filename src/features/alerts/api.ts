import { apiClient } from '@/api/client';
import { alertPaths, type AlertCategoryId } from '@/api/endpoints';
import type { FacilityFilter } from '@/features/facilities/store';

import { alertListResponseSchema, toAlertDetail, toAlertPage } from './schemas';

export const FIRST_PAGE = 1;

export const alertsApi = {
  async getList(params: {
    category: AlertCategoryId;
    page: number;
    search?: string;
    filter: FacilityFilter;
  }) {
    const { category, page, search, filter } = params;
    const { data } = await apiClient.get(alertPaths(category).list, {
      // Web list calls send showAll only when it's on, and one facilityIds per facility.
      params: {
        ...(filter.showAll ? { showAll: true } : {}),
        ...(filter.selectedIds.length > 0 ? { facilityIds: filter.selectedIds } : {}),
        ...(search ? { searchValue: search } : {}),
        ...(page > FIRST_PAGE ? { page } : {}),
      },
      paramsSerializer: { indexes: null },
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
