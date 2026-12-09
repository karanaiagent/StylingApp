import { router, type Href } from 'expo-router';

/** Safe navigation helper while Expo typed routes catch up to new screens. */
export function push(href: string, params?: Record<string, string>) {
  if (params) {
    router.push({ pathname: href as any, params });
    return;
  }
  router.push(href as Href);
}

export function replace(href: string, params?: Record<string, string>) {
  if (params) {
    router.replace({ pathname: href as any, params });
    return;
  }
  router.replace(href as Href);
}

/**
 * Avoid "GO_BACK was not handled" when the screen was opened via replace/redirect
 * and has no history entry.
 */
export function safeBack(fallback: string = '/(auth)/splash') {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace(fallback as Href);
}
