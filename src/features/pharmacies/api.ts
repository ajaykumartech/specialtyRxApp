import { apiClient } from '@/api/client';
import { ENDPOINTS, buildPath } from '@/api/endpoints';

import {
  parsePharmacies,
  parsePharmacyFacilities,
  parsePharmacyUsers,
  parseSecureForms,
} from './schemas';

export const pharmaciesApi = {
  async list() {
    const { data } = await apiClient.get(ENDPOINTS.pharmacies.list);
    return parsePharmacies(data);
  },

  /** Every facility with its pharmID; the screens filter by pharmacy. */
  async facilities() {
    const { data } = await apiClient.get(ENDPOINTS.facilities.list);
    return parsePharmacyFacilities(data);
  },

  async users(pharmId: string) {
    const { data } = await apiClient.get(ENDPOINTS.pharmacies.users, {
      params: { pharmID: pharmId },
    });
    return parsePharmacyUsers(data, pharmId);
  },

  async forms(pharmId: string) {
    const { data } = await apiClient.get(
      buildPath(ENDPOINTS.pharmacies.secureFormConfigs, { pharmId }),
    );
    return parseSecureForms(data);
  },
};
