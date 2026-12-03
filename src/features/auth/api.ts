import { apiClient } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';

import {
  loginResponseSchema,
  forgotPasswordResponseSchema,
  sessionSchema,
  toSession,
  type ForgotPasswordInput,
  type LoginInput,
  type User,
} from './schemas';

export const authApi = {
  async login(input: LoginInput) {
    const { data } = await apiClient.post(ENDPOINTS.auth.login, input);
    return toSession(loginResponseSchema.parse(data));
  },

  async refresh(refreshToken: string) {
    const { data } = await apiClient.post(ENDPOINTS.auth.refresh, {
      refreshToken,
    });
    return sessionSchema.parse(data);
  },

  async forgotPassword(input: ForgotPasswordInput) {
    const { data } = await apiClient.post(ENDPOINTS.auth.forgotPassword, input);
    return forgotPasswordResponseSchema.parse(
      typeof data === 'string' ? { message: data } : (data ?? {}),
    );
  },

  /**
   * Records the logout in the activity log (same body as the web app). The server keeps no
   * session, so the caller must still clear the local token. `screen` = where logout happened.
   */
  async logout(user: Pick<User, 'id' | 'email'> | null, screen = 'account') {
    if (!user?.id || !user.email) return;
    await apiClient.post(ENDPOINTS.auth.logout, {
      userId: user.id,
      userName: user.email,
      actionName: screen,
      ActionType: 'logout',
      ActionDetails: '',
    });
  },
};
