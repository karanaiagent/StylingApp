import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import type { Database } from '@/lib/database.types';

/**
 * Expo public env (from `.env`):
 * - EXPO_PUBLIC_SUPABASE_URL
 * - EXPO_PUBLIC_SUPABASE_ANON_KEY  (Publishable key)
 *   or EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
 *
 * Auth storage: AsyncStorage on iOS/Android (Expo Go safe).
 * Web uses window.localStorage. Do NOT use expo-sqlite/localStorage here —
 * that crashes Expo Go with "Cannot find native module 'ExpoSQLite'".
 */
const supabaseUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim();
const supabaseKey = (
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  ''
).trim();

const authStorage =
  Platform.OS === 'web'
    ? typeof globalThis.localStorage !== 'undefined'
      ? globalThis.localStorage
      : AsyncStorage
    : AsyncStorage;

export function isSupabaseConfigured() {
  if (!supabaseUrl || !supabaseKey) return false;
  if (supabaseUrl.includes('YOUR_PROJECT_REF')) return false;
  if (supabaseKey.includes('YOUR_KEY_HERE')) return false;
  return supabaseUrl.startsWith('https://') && supabaseKey.length > 20;
}

if (__DEV__ && !isSupabaseConfigured()) {
  console.warn(
    '[supabase] Missing or placeholder EXPO_PUBLIC_SUPABASE_URL / key in .env. ' +
      'Paste Project URL + Publishable key, then restart with: npx expo start -c',
  );
}

export const supabase = createClient<Database>(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseKey || 'placeholder-key',
  {
    auth: {
      storage: authStorage,
      autoRefreshToken: true,
      persistSession: true,
      // Native has no auth callback URL to parse; web OAuth may need this later.
      detectSessionInUrl: Platform.OS === 'web',
    },
  },
);

// Keep token refresh aligned with app foreground (Expo / Supabase mobile guidance).
AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    void supabase.auth.startAutoRefresh();
  } else {
    void supabase.auth.stopAutoRefresh();
  }
});
