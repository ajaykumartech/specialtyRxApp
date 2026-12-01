import { apiClient } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { toUser, tokenInfoResponseSchema } from '@/features/auth/schemas';

import { appInfoSchema } from './schemas';

export const accountApi = {
  async getProfile() {
    const { data } = await apiClient.get(ENDPOINTS.account.profile);
    const res = tokenInfoResponseSchema.parse(data);
    return toUser(res.userInfo, res.roles);
  },

  async changePassword(input: { currentPassword: string; newPassword: string }) {
    await apiClient.put(ENDPOINTS.account.changePassword, input);
  },

  async saveUserSettings(payload: {
    UserId: string | number;
    settingValues: Record<string, string>;
  }) {
    await apiClient.post(ENDPOINTS.user.settings, payload);
  },

  async getAppInfo() {
    const { data } = await apiClient.get(ENDPOINTS.app.info);
    return appInfoSchema.parse(data);
  },
};
