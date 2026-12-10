import { useMutation, useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { authenticateWithBiometrics, getBiometricSupport } from '@/services/biometrics';
import { secureStorage } from '@/services/secureStorage';
import { useAuthStore } from '@/store/authStore';

import { authApi } from './api';
import { isExpired, type ForgotPasswordInput, type LoginInput, type Session } from './schemas';

export class BiometricNotSetUpError extends Error {}
export class BiometricCancelledError extends Error {}
/** The saved token ran out. It is kept, so the next password sign-in renews FaceID silently. */
export class BiometricExpiredError extends Error {}

export function useBiometricSupport() {
  return useQuery({
    queryKey: ['biometric-support'],
    queryFn: getBiometricSupport,
    staleTime: Infinity,
  });
}

/** Returns the session; the caller decides when to call `completeSignIn`. */
export function useLogin() {
  return useMutation({
    mutationFn: (input: LoginInput) => authApi.login(input),
  });
}

export function useBiometricLogin() {
  return useMutation({
    mutationFn: async (label: string): Promise<Session> => {
      const stored = await secureStorage.getBiometricToken();
      if (!stored) throw new BiometricNotSetUpError();
      // Don't make the user scan their face for a token we already know is dead.
      if (isExpired(stored.expiresAt)) throw new BiometricExpiredError();

      const ok = await authenticateWithBiometrics(`Sign in to Specialty365 with ${label}`);
      if (!ok) throw new BiometricCancelledError();

      let session: Session;
      try {
        session = await authApi.exchangeToken(stored.token);
      } catch (error) {
        const status = isAxiosError(error) ? error.response?.status : undefined;
        if (status === 401 || status === 403) throw new BiometricExpiredError();
        throw error;
      }
      // Keep the newest token so FaceID keeps working for as long as the user keeps signing in.
      await saveBiometricToken(session);
      return session;
    },
    onSuccess: (session) => useAuthStore.getState().signIn(session),
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (input: ForgotPasswordInput) => authApi.forgotPassword(input),
  });
}

export function useLogout() {
  return useMutation({
    mutationFn: async () => {
      // Read the user before signOut clears it. The backend can't revoke tokens, so this only logs
      // the event; local sign-out must happen even if it fails.
      const { user, signOut } = useAuthStore.getState();
      await authApi.logout(user).catch(() => undefined);
      await signOut();
    },
  });
}

export function saveBiometricToken(session: Pick<Session, 'accessToken' | 'expiresAt'>) {
  return secureStorage.setBiometricToken({
    token: session.accessToken,
    expiresAt: session.expiresAt,
  });
}

export async function completeSignIn(session: Session, enableBiometrics: boolean) {
  if (enableBiometrics) await saveBiometricToken(session);
  await useAuthStore.getState().signIn(session);
}

export async function hasBiometricSignIn() {
  return !!(await secureStorage.getBiometricToken());
}
