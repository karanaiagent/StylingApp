import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export type FunctionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status?: number; stub?: boolean };

/**
 * Invoke a deployed Supabase Edge Function with the current user session.
 */
export async function invokeFunction<T = unknown>(
  name: string,
  body?: Record<string, unknown>,
): Promise<FunctionResult<T>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: 'Supabase is not configured' };
  }

  const { data, error } = await supabase.functions.invoke(name, {
    body: body ?? {},
  });

  if (error) {
    // functions.invoke wraps non-2xx; try to read JSON message from context
    const status = (error as { context?: { status?: number } }).context?.status;
    const message = error.message || 'Edge function failed';
    const stub = Boolean(
      data && typeof data === 'object' && (data as { stub?: boolean }).stub,
    );
    return { ok: false, error: message, status, stub };
  }

  if (data && typeof data === 'object' && (data as { ok?: boolean }).ok === false) {
    const payload = data as { error?: string; stub?: boolean };
    return {
      ok: false,
      error: payload.error || 'Edge function returned an error',
      stub: payload.stub,
    };
  }

  return { ok: true, data: data as T };
}
