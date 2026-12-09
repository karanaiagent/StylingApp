/**
 * Temporary mock credentials until Supabase Auth is wired.
 * Used only as auth-store defaults — never render these on the Login screen.
 */
export const DEMO_AUTH = {
  email: 'demo@stylemuse.app',
  password: 'StyleMuse1!',
  fullName: 'Demo User',
} as const;
