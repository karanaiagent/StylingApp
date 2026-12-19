import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export type FunctionResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: string;
      status?: number;
      stub?: boolean;
      retake?: boolean;
      reason?: string;
    };

type ErrorPayload = {
  error?: string;
  retake?: boolean;
  reason?: string;
  stub?: boolean;
  ok?: boolean;
};

async function readErrorPayload(
  error: { message?: string; context?: unknown },
  data: unknown,
): Promise<{ payload: ErrorPayload | null; status?: number }> {
  const context = error.context as
    | { status?: number; json?: () => Promise<unknown> }
    | Response
    | undefined;

  let status =
    context && typeof context === 'object' && 'status' in context
      ? context.status
      : undefined;

  if (context && typeof (context as { json?: unknown }).json === 'function') {
    try {
      const payload = (await (context as { json: () => Promise<unknown> }).json()) as ErrorPayload;
      return { payload, status };
    } catch {
      // fall through
    }
  }

  if (data && typeof data === 'object') {
    return { payload: data as ErrorPayload, status };
  }

  return { payload: null, status };
}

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
    const { payload, status } = await readErrorPayload(error, data);
    const stub = Boolean(payload?.stub);
    if (payload?.retake) {
      return {
        ok: false,
        error: payload.reason || payload.error || 'Please retake the photo',
        status: status ?? 422,
        stub,
        retake: true,
        reason: payload.reason || payload.error || 'Please retake the photo',
      };
    }
    return {
      ok: false,
      error: payload?.error || error.message || 'Edge function failed',
      status,
      stub,
    };
  }

  if (data && typeof data === 'object' && (data as { ok?: boolean }).ok === false) {
    const payload = data as ErrorPayload;
    if (payload.retake) {
      return {
        ok: false,
        error: payload.reason || payload.error || 'Please retake the photo',
        status: 422,
        stub: payload.stub,
        retake: true,
        reason: payload.reason || payload.error || 'Please retake the photo',
      };
    }
    return {
      ok: false,
      error: payload.error || 'Edge function returned an error',
      stub: payload.stub,
    };
  }

  return { ok: true, data: data as T };
}
