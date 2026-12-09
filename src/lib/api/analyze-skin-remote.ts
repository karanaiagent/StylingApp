import type { SkinAnalysisResult } from '@/data/mock-style-profile';
import { analyzeSkinFromUri } from '@/lib/analyze-skin';
import { invokeFunction } from '@/lib/api/functions';
import { uploadUserImage } from '@/lib/api/storage';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/auth';

type RemoteAnalyzeResponse = {
  ok: boolean;
  analysis: SkinAnalysisResult;
  provider?: string;
  retake?: boolean;
  reason?: string;
};

function isSkinAnalysis(value: unknown): value is SkinAnalysisResult {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<SkinAnalysisResult>;
  return Boolean(v.skin_tone && v.undertone && v.best_colors && v.best_metal);
}

/**
 * Prefer Edge Function `analyze-skin` (upload to faces/ then invoke).
 * Falls back to on-device `analyzeSkinFromUri` if not signed in, not deployed, or failed.
 */
export async function analyzeSkinPreferRemote(
  uri: string | null | undefined,
  scanToken?: string,
): Promise<SkinAnalysisResult> {
  const localFallback = () => analyzeSkinFromUri(uri, scanToken);

  if (!uri || !isSupabaseConfigured()) {
    return localFallback();
  }

  const userId = useAuthStore.getState().userId;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!userId || !session) {
    return localFallback();
  }

  try {
    const relativePath = `scan-${Date.now()}.jpg`;
    const uploaded = await uploadUserImage({
      bucket: 'faces',
      userId,
      localUri: uri,
      relativePath,
      contentType: 'image/jpeg',
      upsert: true,
    });

    if (!uploaded.ok) {
      if (__DEV__) console.warn('[analyze-skin] upload failed, using local:', uploaded.error);
      return localFallback();
    }

    const remote = await invokeFunction<RemoteAnalyzeResponse>('analyze-skin', {
      facePath: uploaded.data.path,
    });

    if (!remote.ok) {
      if (__DEV__) {
        console.warn('[analyze-skin] edge failed, using local:', remote.error);
      }
      return localFallback();
    }

    const analysis = remote.data.analysis;
    if (!isSkinAnalysis(analysis)) {
      if (__DEV__) console.warn('[analyze-skin] bad payload, using local');
      return localFallback();
    }

    if (analysis.quality === 'retake') {
      // Keep behaviour simple: local engine always returns ok profiles today.
      return localFallback();
    }

    if (__DEV__) {
      console.log('[analyze-skin] edge ok via', remote.data.provider || 'unknown');
    }
    return analysis;
  } catch (e) {
    if (__DEV__) console.warn('[analyze-skin] exception, using local', e);
    return localFallback();
  }
}
