import type { SkinAnalysisResult } from '@/data/mock-style-profile';
import { invokeFunction } from '@/lib/api/functions';
import { uploadUserImage } from '@/lib/api/storage';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/auth';

type RemoteAnalyzeResponse = {
  ok?: boolean;
  analysis?: SkinAnalysisResult;
  provider?: string;
  retake?: boolean;
  reason?: string;
  error?: string;
};

export type AnalyzeSkinResult =
  | { ok: true; analysis: SkinAnalysisResult }
  | { ok: false; retake: true; reason: string }
  | { ok: false; error: string };

export type AnalyzeSkinStage = 'upload' | 'analyze';

function isSkinAnalysis(value: unknown): value is SkinAnalysisResult {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<SkinAnalysisResult>;
  return Boolean(v.skin_tone && v.undertone && v.best_colors && v.best_metal);
}

/**
 * Upload the face photo and run Edge Function `analyze-skin`.
 * Never invents a local/preset result — only real analysis, retake, or error.
 */
export async function analyzeSkin(
  uri: string | null | undefined,
  options?: { onStage?: (stage: AnalyzeSkinStage) => void },
): Promise<AnalyzeSkinResult> {
  if (!uri) {
    return { ok: false, error: 'No photo to analyse. Please take or choose a photo.' };
  }

  if (!isSupabaseConfigured()) {
    return { ok: false, error: 'Scan is unavailable right now' };
  }

  const userId = useAuthStore.getState().userId;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!userId || !session) {
    return { ok: false, error: 'Please sign in to scan' };
  }

  try {
    options?.onStage?.('upload');
    const relativePath = `scan-${Date.now()}.jpg`;
    const { useOnboardingStore } = await import('@/stores/onboarding');
    const onboarding = useOnboardingStore.getState();
    const uploaded = await uploadUserImage({
      bucket: 'faces',
      userId,
      localUri: onboarding.faceCaptureUri || uri,
      fallbackUris: [uri, onboarding.faceDisplayUri(), onboarding.faceUri],
      relativePath,
      contentType: 'image/jpeg',
      upsert: true,
    });

    if (!uploaded.ok) {
      return { ok: false, error: uploaded.error || 'Could not upload your photo' };
    }

    options?.onStage?.('analyze');
    const remote = await invokeFunction<RemoteAnalyzeResponse>('analyze-skin', {
      facePath: uploaded.data.path,
    });

    if (!remote.ok) {
      if (remote.retake) {
        return {
          ok: false,
          retake: true,
          reason: remote.reason || remote.error || 'Please retake the photo',
        };
      }
      if (remote.status === 429 || remote.error === 'busy') {
        return { ok: false, error: 'busy' };
      }
      return {
        ok: false,
        error: remote.error || 'Scan is unavailable right now',
      };
    }

    const payload = remote.data;
    if (payload.retake) {
      return {
        ok: false,
        retake: true,
        reason: payload.reason || 'Please retake the photo',
      };
    }

    const analysis = payload.analysis;
    if (!isSkinAnalysis(analysis)) {
      return { ok: false, error: 'We couldn’t analyse your photo. Please try again.' };
    }

    if (analysis.quality === 'retake') {
      return {
        ok: false,
        retake: true,
        reason:
          ('retake_reason' in analysis &&
          typeof (analysis as { retake_reason?: string }).retake_reason === 'string'
            ? (analysis as { retake_reason?: string }).retake_reason
            : null) || 'Please retake the photo',
      };
    }

    return {
      ok: true,
      analysis: {
        ...analysis,
        provider: typeof payload.provider === 'string' ? payload.provider : analysis.provider,
      },
    };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : 'We couldn’t analyse your photo. Please try again.',
    };
  }
}
