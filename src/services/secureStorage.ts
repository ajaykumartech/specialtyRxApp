import * as SecureStore from 'expo-secure-store';

const KEYS = {
  accessToken: 'auth.accessToken',
  refreshToken: 'auth.refreshToken',
  expiresAt: 'auth.expiresAt',
  user: 'auth.user',
  biometricRefreshToken: 'biometric.refreshToken',
} as const;

export type StoredSession = {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: string;
  user: unknown;
};

/** Like SecureStore.setItemAsync, but the error names the key and the bad value's type. */
function save(key: string, value: unknown) {
  if (typeof value !== 'string') {
    return Promise.reject(
      new Error(`SecureStore: "${key}" must be a string, got ${value === null ? 'null' : typeof value}`),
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
    // Read fields explicitly (no parameter destructuring) and save one at a time,
    // so a failure names exactly one key.
    await save(KEYS.accessToken, session.accessToken);
    await setOrDelete(KEYS.refreshToken, session.refreshToken);
    await setOrDelete(KEYS.expiresAt, session.expiresAt);
    await save(KEYS.user, JSON.stringify(session.user));
  },

  /** Replaces only the saved user (e.g. after refreshing it from /tokeninfo). */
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
   * Biometric sign-in keeps its own refresh token so it survives logout.
   * It is only read after a successful biometric prompt.
   */
  getBiometricRefreshToken: () => SecureStore.getItemAsync(KEYS.biometricRefreshToken),
  setBiometricRefreshToken: (token: string) =>
    save(KEYS.biometricRefreshToken, token),
  clearBiometricRefreshToken: () => SecureStore.deleteItemAsync(KEYS.biometricRefreshToken),
};
