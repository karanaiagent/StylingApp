import Constants from 'expo-constants';

/**
 * Keep in sync with `expo.version` in app.json (and package.json).
 * Used only when Expo config is unavailable (rare / early boot).
 */
export const APP_VERSION_FALLBACK = '1.0.0';

/** Single source of truth for Settings / About — prefers app.json via Expo. */
export function getAppVersion(): string {
  return (
    Constants.expoConfig?.version ||
    Constants.nativeAppVersion ||
    APP_VERSION_FALLBACK
  );
}
