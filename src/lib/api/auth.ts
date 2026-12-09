import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Session, User } from '@supabase/supabase-js';

export type AuthResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function notConfigured(): AuthResult<never> {
  return {
    ok: false,
    error: 'Supabase is not configured. Check your .env keys and restart Expo.',
  };
}

export function mapAuthError(error: { message?: string; status?: number } | null | undefined) {
  const message = (error?.message ?? '').toLowerCase();
  if (!message) return 'Something went wrong. Please try again.';
  if (message.includes('invalid login credentials')) {
    return 'Email or password is incorrect';
  }
  if (message.includes('email not confirmed')) {
    return 'Confirm your email with the code we sent, then try again.';
  }
  if (message.includes('user already registered') || message.includes('already been registered')) {
    return 'An account with this email already exists.';
  }
  if (
    message.includes('rate limit') ||
    message.includes('too many') ||
    message.includes('only request this after') ||
    message.includes('for security purposes')
  ) {
    return 'Too many attempts. Wait a few seconds and try again.';
  }
  if (message.includes('network') || message.includes('fetch')) {
    return 'No internet connection. Check your network and try again.';
  }
  if (message.includes('token') && message.includes('expired')) {
    return 'That code expired. Request a new one.';
  }
  if (message.includes('otp') || message.includes('token')) {
    return "That code isn't right. Try again.";
  }
  return error?.message || 'Something went wrong. Please try again.';
}

export async function signUpWithEmail(input: {
  email: string;
  password: string;
  fullName: string;
}): Promise<AuthResult<{ session: Session | null; user: User | null }>> {
  if (!isSupabaseConfigured()) return notConfigured();
  const email = input.email.trim().toLowerCase();
  // After confirm, browser opens this URL. Use the project host (not localhost)
  // so phones don't show "site can't be reached". Allow-list it under
  // Authentication → URL Configuration.
  const projectUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
  const { data, error } = await supabase.auth.signUp({
    email,
    password: input.password,
    options: {
      data: { full_name: input.fullName.trim() },
      ...(projectUrl ? { emailRedirectTo: projectUrl } : {}),
    },
  });
  if (error) return { ok: false, error: mapAuthError(error) };
  return { ok: true, data: { session: data.session, user: data.user } };
}

export async function verifyEmailOtp(input: {
  email: string;
  token: string;
  type: 'signup' | 'recovery';
}): Promise<AuthResult<{ session: Session | null; user: User | null }>> {
  if (!isSupabaseConfigured()) return notConfigured();
  const email = input.email.trim().toLowerCase();
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token: input.token.trim(),
    type: input.type === 'recovery' ? 'recovery' : 'signup',
  });
  if (error) return { ok: false, error: mapAuthError(error) };
  return { ok: true, data: { session: data.session, user: data.user } };
}

export async function resendEmailOtp(input: {
  email: string;
  type: 'signup' | 'recovery';
}): Promise<AuthResult> {
  if (!isSupabaseConfigured()) return notConfigured();
  const email = input.email.trim().toLowerCase();
  if (input.type === 'recovery') {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) return { ok: false, error: mapAuthError(error) };
    return { ok: true, data: undefined };
  }
  const { error } = await supabase.auth.resend({ type: 'signup', email });
  if (error) return { ok: false, error: mapAuthError(error) };
  return { ok: true, data: undefined };
}

export async function signInWithEmail(input: {
  email: string;
  password: string;
}): Promise<AuthResult<{ session: Session; user: User }>> {
  if (!isSupabaseConfigured()) return notConfigured();
  const email = input.email.trim().toLowerCase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: input.password,
  });
  if (error) return { ok: false, error: mapAuthError(error) };
  if (!data.session || !data.user) {
    return { ok: false, error: 'Could not start a session. Please try again.' };
  }
  return { ok: true, data: { session: data.session, user: data.user } };
}

export async function sendPasswordResetOtp(email: string): Promise<AuthResult> {
  if (!isSupabaseConfigured()) return notConfigured();
  const normalized = email.trim().toLowerCase();
  const { error } = await supabase.auth.resetPasswordForEmail(normalized);
  if (error) return { ok: false, error: mapAuthError(error) };
  return { ok: true, data: undefined };
}

export async function updatePassword(next: string): Promise<AuthResult> {
  if (!isSupabaseConfigured()) return notConfigured();
  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) return { ok: false, error: mapAuthError(error) };
  return { ok: true, data: undefined };
}

export async function signOut(): Promise<AuthResult> {
  if (!isSupabaseConfigured()) return notConfigured();
  const { error } = await supabase.auth.signOut();
  if (error) return { ok: false, error: mapAuthError(error) };
  return { ok: true, data: undefined };
}

export function displayNameFromUser(user: User | null | undefined) {
  const meta = user?.user_metadata as { full_name?: string; name?: string } | undefined;
  return (meta?.full_name || meta?.name || '').trim();
}
