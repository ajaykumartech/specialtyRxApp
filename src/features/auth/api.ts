import { apiClient } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';

import {
  jwtExpiry,
  loginResponseSchema,
  forgotPasswordResponseSchema,
  toSession,
  toUser,
  tokenExchangeResponseSchema,
  tokenInfoResponseSchema,
  type ForgotPasswordInput,
  type LoginInput,
  type Session,
  type User,
} from './schemas';

export const authApi = {
  async login(input: LoginInput) {
    const { data } = await apiClient.post(ENDPOINTS.auth.login, input);
    return toSession(loginResponseSchema.parse(data));
  },

  /**
   * FaceID sign-in: trade a still-valid token for a new one (same call the web app makes for SSO
   * links), then load the profile with it.
   */
  async exchangeToken(token: string): Promise<Session> {
    const { data } = await apiClient.post(ENDPOINTS.auth.loginWithToken, null, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const res = tokenExchangeResponseSchema.parse(data);
    const info = await apiClient.get(ENDPOINTS.user.tokenInfo, {
      headers: { Authorization: `Bearer ${res.token}` },
    });
    const profile = tokenInfoResponseSchema.parse(info.data);
    return {
      accessToken: res.token,
      expiresAt: res.expiration ?? jwtExpiry(res.token),
      user: toUser(profile.userInfo, profile.roles, profile.entitiesAndRoles),
    };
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
