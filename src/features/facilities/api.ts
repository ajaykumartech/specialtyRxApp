import { apiClient } from '@/api/client';
import { ENDPOINTS, buildPath } from '@/api/endpoints';

import { parseFacilities, parseSavedFilters } from './schemas';

export const facilitiesApi = {
  async list() {
    const { data } = await apiClient.get(ENDPOINTS.facilities.list);
    return parseFacilities(data);
  },

  async savedFilters() {
    const { data } = await apiClient.get(ENDPOINTS.facilities.filters);
    return parseSavedFilters(data);
  },

  async createFilter(input: { name: string; facilityIds: string[] }) {
    await apiClient.post(ENDPOINTS.facilities.filters, input);
  },

  async deleteFilter(id: string) {
    await apiClient.delete(buildPath(ENDPOINTS.facilities.filter, { id }));
  },
};
