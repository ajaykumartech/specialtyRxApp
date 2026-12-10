import * as SecureStore from 'expo-secure-store';

const KEYS = {
  accessToken: 'auth.accessToken',
  refreshToken: 'auth.refreshToken',
  expiresAt: 'auth.expiresAt',
  user: 'auth.user',
  biometricToken: 'biometric.token',
  biometricExpiresAt: 'biometric.expiresAt',
  /** Old key from when FaceID needed a refresh token; removed on clear. */
  legacyBiometricRefreshToken: 'biometric.refreshToken',
} as const;

export type BiometricToken = { token: string; expiresAt?: string };

export type StoredSession = {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: string;
  user: unknown;
};

function save(key: string, value: unknown) {
  if (typeof value !== 'string') {
    return Promise.reject(
      new Error(
        `SecureStore: "${key}" must be a string, got ${value === null ? 'null' : typeof value}`,
      ),
    );
  }
  return SecureStore.setItemAsync(key, value);
}

function setOrDelete(key: string, value: string | undefined) {
  return value ? save(key, value) : SecureStore.deleteItemAsync(key);
}

export const secureStorage = {
  getAccessToken: () => SecureStore.getItemAsync(KEYS.accessToken),

  async getSession(): Promise<StoredSession | null> {
    const [accessToken, refreshToken, expiresAt, user] = await Promise.all([
      SecureStore.getItemAsync(KEYS.accessToken),
      SecureStore.getItemAsync(KEYS.refreshToken),
      SecureStore.getItemAsync(KEYS.expiresAt),
      SecureStore.getItemAsync(KEYS.user),
    ]);
    if (!accessToken || !user) return null;
    return {
      accessToken,
      refreshToken: refreshToken ?? undefined,
      expiresAt: expiresAt ?? undefined,
      user: JSON.parse(user),
    };
  },

  async setSession(session: StoredSession) {
    await save(KEYS.accessToken, session.accessToken);
    await setOrDelete(KEYS.refreshToken, session.refreshToken);
    await setOrDelete(KEYS.expiresAt, session.expiresAt);
    await save(KEYS.user, JSON.stringify(session.user));
  },

  setUser(user: unknown) {
    return save(KEYS.user, JSON.stringify(user));
  },

  async clearSession() {
    await Promise.all([
      SecureStore.deleteItemAsync(KEYS.accessToken),
      SecureStore.deleteItemAsync(KEYS.refreshToken),
      SecureStore.deleteItemAsync(KEYS.expiresAt),
      SecureStore.deleteItemAsync(KEYS.user),
    ]);
  },

  /**
   * FaceID sign-in keeps its own copy of the latest login token so it survives logout. The backend
   * has no refresh tokens, so after the FaceID prompt this token is exchanged for a new one
   * (/loginWithToken). It works until the token expires; a password sign-in then renews it.
   */
  async getBiometricToken(): Promise<BiometricToken | null> {
    const [token, expiresAt] = await Promise.all([
      SecureStore.getItemAsync(KEYS.biometricToken),
      SecureStore.getItemAsync(KEYS.biometricExpiresAt),
    ]);
    return token ? { token, expiresAt: expiresAt ?? undefined } : null;
  },

  async setBiometricToken({ token, expiresAt }: BiometricToken) {
    await save(KEYS.biometricToken, token);
    await setOrDelete(KEYS.biometricExpiresAt, expiresAt);
  },

  async clearBiometricToken() {
    await Promise.all([
      SecureStore.deleteItemAsync(KEYS.biometricToken),
      SecureStore.deleteItemAsync(KEYS.biometricExpiresAt),
      SecureStore.deleteItemAsync(KEYS.legacyBiometricRefreshToken),
    ]);
  },
};
