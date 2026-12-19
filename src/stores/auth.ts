import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@supabase/supabase-js';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { displayNameFromUser, signOut as supabaseSignOut } from '@/lib/api/auth';
import { unregisterPushTokens } from '@/lib/api/push-tokens';
import { cancelLocalNotificationSchedules } from '@/lib/notification-schedule';
import { clearUserScopedData } from '@/lib/session';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  hydrateWardrobeImages,
  persistUserImage,
  resolveUserImage,
  toPersistableImageUri,
  USER_IMAGE_IDS,
} from '@/lib/wardrobe-image-store';
import { useWardrobeStore } from '@/stores/wardrobe';

function syncProfileLater() {
  void import('@/lib/api/user-data').then((mod) => mod.syncProfileFromLocal());
}

type PendingSignup = {
  email: string;
  password: string;
  fullName: string;
};

type AuthState = {
  email: string;
  /** Kept only for staged signup before OTP — never persisted. */
  password: string;
  fullName: string;
  avatarUri: string | null;
  authProvider: 'email' | 'google' | 'apple';
  userId: string | null;
  isLoggedIn: boolean;
  hasHydrated: boolean;
  /** True after this session's Supabase profile/wardrobe hydrate finishes. */
  cloudReady: boolean;
  /**
   * Staged signup identity. Wardrobe is NOT wiped until
   * `confirmPendingAccount` after OTP verify succeeds.
   */
  pendingSignup: PendingSignup | null;
  pendingOAuth: 'google' | 'apple' | null;
  setHasHydrated: (value: boolean) => void;
  stageSignupCredentials: (email: string, password: string, fullName: string) => void;
  beginOAuthAccount: (provider: 'google' | 'apple') => void;
  confirmPendingAccount: (user?: User | null) => void;
  /** Sync profile + logged-in flag from a Supabase session user. */
  applySupabaseUser: (user: User | null) => void;
  updateProfile: (patch: {
    fullName?: string;
    email?: string;
    avatarUri?: string | null;
  }) => Promise<void>;
  avatarDisplayUri: () => string | null;
  /** Local profile only — password changes go through Supabase `updatePassword`. */
  updatePassword: (next: string) => void;
  establishSession: () => void;
  clearPendingAccount: () => void;
  logout: () => Promise<void>;
  deleteAccount: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      email: '',
      password: '',
      fullName: '',
      avatarUri: null,
      authProvider: 'email',
      userId: null,
      isLoggedIn: false,
      hasHydrated: false,
      cloudReady: !isSupabaseConfigured(),
      pendingSignup: null,
      pendingOAuth: null,

      setHasHydrated: (value) => set({ hasHydrated: value }),

      stageSignupCredentials: (email, password, fullName) => {
        const nextEmail = email.trim().toLowerCase();
        set({
          pendingSignup: {
            email: nextEmail,
            password,
            fullName: fullName.trim(),
          },
          pendingOAuth: null,
        });
      },

      beginOAuthAccount: (provider) => {
        set({
          pendingOAuth: provider,
          pendingSignup: null,
        });
      },

      confirmPendingAccount: (user) => {
        const state = get();
        const signup = state.pendingSignup;
        const oauth = state.pendingOAuth;

        if (!signup && !oauth) {
          if (user) get().applySupabaseUser(user);
          else set({ isLoggedIn: true });
          return;
        }

        // Confirmed new account — clear previous local user data only now.
        clearUserScopedData();
        if (user?.id) useWardrobeStore.setState({ ownerUserId: user.id });
        set({ avatarUri: null });

        if (signup) {
          set({
            email: user?.email?.toLowerCase() || signup.email,
            password: '',
            fullName: displayNameFromUser(user) || signup.fullName,
            avatarUri: null,
            authProvider: 'email',
            userId: user?.id ?? null,
            isLoggedIn: true,
            pendingSignup: null,
            pendingOAuth: null,
          });
          return;
        }

        set({
          email: user?.email?.toLowerCase() || '',
          password: '',
          fullName:
            displayNameFromUser(user) ||
            (oauth === 'google' ? 'Google User' : 'Apple User'),
          avatarUri: null,
          authProvider: oauth ?? 'email',
          userId: user?.id ?? null,
          isLoggedIn: true,
          pendingSignup: null,
          pendingOAuth: null,
        });
      },

      applySupabaseUser: (user) => {
        if (!user) {
          set({
            isLoggedIn: false,
            userId: null,
            password: '',
            pendingSignup: null,
            pendingOAuth: null,
            cloudReady: true,
          });
          return;
        }
        const metaName = displayNameFromUser(user);
        set({
          isLoggedIn: true,
          userId: user.id,
          email: (user.email ?? '').toLowerCase(),
          fullName: metaName || get().fullName,
          authProvider: 'email',
          password: '',
          pendingSignup: null,
          pendingOAuth: null,
        });
      },

      updateProfile: async (patch) => {
        let nextAvatar: string | null | undefined = patch.avatarUri;
        if (patch.avatarUri) {
          const stored = await persistUserImage(USER_IMAGE_IDS.avatar, patch.avatarUri);
          nextAvatar = resolveUserImage(USER_IMAGE_IDS.avatar, stored) || patch.avatarUri;
        } else if (patch.avatarUri === null) {
          nextAvatar = null;
        }
        set({
          ...(patch.fullName !== undefined ? { fullName: patch.fullName.trim() } : {}),
          ...(patch.email !== undefined
            ? { email: patch.email.trim().toLowerCase() }
            : {}),
          ...(patch.avatarUri !== undefined ? { avatarUri: nextAvatar ?? null } : {}),
        });
        syncProfileLater();
      },

      avatarDisplayUri: () =>
        resolveUserImage(USER_IMAGE_IDS.avatar, get().avatarUri) || get().avatarUri,

      updatePassword: () => {
        // Password is owned by Supabase Auth — screens call lib/api/auth.updatePassword.
        set({ password: '' });
      },

      establishSession: () => {
        const state = get();
        if (state.pendingSignup || state.pendingOAuth) {
          get().confirmPendingAccount();
          return;
        }
        set({ isLoggedIn: true });
      },

      clearPendingAccount: () => {
        set({ pendingSignup: null, pendingOAuth: null, password: '' });
      },

      logout: async () => {
        const userId = get().userId;
        try {
          const { flushUserDataToCloud } = await import('@/lib/api/user-data');
          await flushUserDataToCloud();
        } catch {
          // Cloud flush is best-effort; local logout must still complete.
        }
        clearUserScopedData();
        set({
          isLoggedIn: false,
          userId: null,
          avatarUri: null,
          password: '',
          pendingSignup: null,
          pendingOAuth: null,
          cloudReady: true,
        });
        await unregisterPushTokens(userId);
        await cancelLocalNotificationSchedules();
        if (isSupabaseConfigured()) {
          await supabaseSignOut();
        }
      },

      deleteAccount: () => {
        const userId = get().userId;
        clearUserScopedData();
        set({
          email: '',
          password: '',
          fullName: '',
          avatarUri: null,
          authProvider: 'email',
          userId: null,
          isLoggedIn: false,
          pendingSignup: null,
          pendingOAuth: null,
        });
        void (async () => {
          await unregisterPushTokens(userId);
          await cancelLocalNotificationSchedules();
          if (isSupabaseConfigured()) {
            await supabaseSignOut();
          }
        })();
      },
    }),
    {
      name: 'stylemuse-auth',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        email: state.email,
        fullName: state.fullName,
        avatarUri: toPersistableImageUri(state.avatarUri, USER_IMAGE_IDS.avatar),
        authProvider: state.authProvider,
        userId: state.userId,
        // Session truth comes from Supabase — do not persist isLoggedIn/password.
      }),
      onRehydrateStorage: () => (_state, error) => {
        if (error) {
          useAuthStore.setState({ hasHydrated: true, password: '' });
          return;
        }
        // Keep hasHydrated false until SupabaseBootstrap finishes session sync,
        // unless Supabase isn't configured (local/dev fallback).
        if (!isSupabaseConfigured()) {
          useAuthStore.setState({ hasHydrated: true, password: '', isLoggedIn: false });
        } else {
          useAuthStore.setState({ password: '' });
        }

        void (async () => {
          const current = useAuthStore.getState();
          if (!current.avatarUri) return;
          await hydrateWardrobeImages([
            { id: USER_IMAGE_IDS.avatar, uri: current.avatarUri },
          ]);
          const avatarUri =
            resolveUserImage(USER_IMAGE_IDS.avatar, current.avatarUri) || current.avatarUri;
          useAuthStore.setState({ avatarUri });
        })();
      },
    },
  ),
);
