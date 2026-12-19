import type { SkinAnalysisResult } from '@/data/mock-style-profile';
import { invokeFunction } from '@/lib/api/functions';
import { isSupabaseConfigured } from '@/lib/supabase';

export type MetalAnswer = 'gold' | 'silver' | 'both';
export type VeinsAnswer = 'green' | 'blue' | 'mix';

type ConfirmToneResponse = {
  ok?: boolean;
  updated?: boolean;
  analysis?: SkinAnalysisResult;
  error?: string;
};

export type ConfirmToneResult =
  | { ok: true; updated: boolean; analysis?: SkinAnalysisResult }
  | { ok: false; error: string };

function isSkinAnalysis(value: unknown): value is SkinAnalysisResult {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<SkinAnalysisResult>;
  return Boolean(v.skin_tone && v.undertone && v.best_colors && v.best_metal);
}

/**
 * Send undertone confirm answers to Edge Function `confirm-tone`.
 * Low-confidence scans may return a reclassified analysis (no new photo / no Gemini).
 */
export async function confirmTone(input: {
  metal: MetalAnswer;
  veins: VeinsAnswer;
}): Promise<ConfirmToneResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: 'Supabase is not configured' };
  }

  const remote = await invokeFunction<ConfirmToneResponse>('confirm-tone', {
    metal: input.metal,
    veins: input.veins,
  });

  if (!remote.ok) {
    return { ok: false, error: remote.error || 'Could not save your answers' };
  }

  const payload = remote.data;
  if (payload.analysis && isSkinAnalysis(payload.analysis)) {
    return {
      ok: true,
      updated: Boolean(payload.updated),
      analysis: payload.analysis,
    };
  }

  return { ok: true, updated: Boolean(payload.updated) };
}
