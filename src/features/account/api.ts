import { isAxiosError } from 'axios';

import { apiClient } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { toUser, tokenInfoResponseSchema } from '@/features/auth/schemas';

import { appInfoSchema } from './schemas';

export class WrongPasswordError extends Error {}

export const accountApi = {
  async getProfile() {
    const { data } = await apiClient.get(ENDPOINTS.account.profile);
    const res = tokenInfoResponseSchema.parse(data);
    return toUser(res.userInfo, res.roles, res.entitiesAndRoles);
  },

  // /edituserinfo doesn't check the current password, so confirm it with /login first
  async changePassword(input: { email: string; currentPassword: string; newPassword: string }) {
    try {
      await apiClient.post(ENDPOINTS.auth.login, {
        email: input.email,
        password: input.currentPassword,
      });
    } catch (error) {
      if (isAxiosError(error) && error.response && error.response.status < 500) {
        throw new WrongPasswordError('Your current password is incorrect.');
      }
      throw error;
    }
    await apiClient.post(ENDPOINTS.account.changePassword, {
      email: input.email,
      password: input.newPassword,
    });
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
