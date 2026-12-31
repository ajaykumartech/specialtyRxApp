import { create } from 'zustand';

import { useAlertListStore } from '@/features/alerts/store';
import { isExpired, userSchema, type Session, type User } from '@/features/auth/schemas';
import { useFacilityFilter } from '@/features/facilities/store';
import { secureStorage } from '@/services/secureStorage';

type AuthState = {
  user: User | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  signIn: (session: Session) => Promise<void>;
  updateUser: (user: User) => Promise<void>;
  signOut: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isHydrated: false,

  async hydrate() {
    try {
      let session = await secureStorage.getSession();
      if (session && isExpired(session.expiresAt)) {
        await secureStorage.clearSession();
        session = null;
      }
      const user = session ? userSchema.safeParse(session.user) : null;
      set({
        user: user?.success ? user.data : null,
        isAuthenticated: !!user?.success,
        isHydrated: true,
      });
    } catch {
      set({ user: null, isAuthenticated: false, isHydrated: true });
    }
  },

  async signIn(session) {
    await secureStorage.setSession(session);
    set({ user: session.user, isAuthenticated: true });
  },

  async updateUser(user) {
    if (!useAuthStore.getState().isAuthenticated) return;
    set({ user });
    await secureStorage.setUser(user);
  },

  async signOut() {
    await secureStorage.clearSession();
    // Like the web app: the next user starts without a facility filter.
    await useFacilityFilter.getState().reset();
    useAlertListStore.getState().reset();
    set({ user: null, isAuthenticated: false });
  },
}));
