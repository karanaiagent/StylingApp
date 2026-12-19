import { useEffect } from 'react';

import { restoreSignedInUser } from '@/lib/api/user-data';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/auth';

/**
 * Syncs Supabase Auth session into the local auth store (Phase 2)
 * and hydrates profile / style / wardrobe / prefs from Postgres (Phase 5).
 */
export function SupabaseBootstrap() {
  useEffect(() => {
    let cancelled = false;

    const finishHydration = () => {
      if (!cancelled) useAuthStore.getState().setHasHydrated(true);
    };

    if (!isSupabaseConfigured()) {
      useAuthStore.setState({ cloudReady: true });
      finishHydration();
      return;
    }

    useAuthStore.setState({ cloudReady: false });

    void (async () => {
      const { data, error } = await supabase.auth.getSession();
      if (cancelled) return;
      if (error) {
        console.warn('[supabase] getSession error:', error.message);
        useAuthStore.getState().applySupabaseUser(null);
      } else {
        useAuthStore.getState().applySupabaseUser(data.session?.user ?? null);
        if (__DEV__) {
          console.log(
            '[supabase] connected — session:',
            data.session ? 'signed in' : 'signed out',
          );
        }
        if (data.session?.user) await restoreSignedInUser();
        else useAuthStore.setState({ cloudReady: true });
      }
      finishHydration();
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (cancelled) return;
      if (__DEV__) console.log('[supabase] auth event:', event);
      if (event === 'SIGNED_OUT') {
        useAuthStore.getState().applySupabaseUser(null);
        return;
      }
      if (session?.user) {
        useAuthStore.getState().applySupabaseUser(session.user);
        if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
          void restoreSignedInUser();
        }
      }
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  return null;
}
