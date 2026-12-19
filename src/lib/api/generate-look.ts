import { invokeFunction } from '@/lib/api/functions';

type GenerateResponse = {
  ok?: boolean;
  lookLocalId?: string;
  coverPath?: string;
  coverUrl?: string | null;
  reused?: boolean;
  error?: string;
};

export type GenerateLookResult =
  | { ok: true; coverUrl: string; coverPath: string }
  | { ok: false; error: string };

function readableGenerateError(error: string) {
  if (error === 'busy') {
    return 'Outfit images need a paid Gemini API plan with image-generation quota. The current API project cannot create look images.';
  }
  return error;
}

export async function generateLookImage(lookLocalId: string): Promise<GenerateLookResult> {
  let remote = await invokeFunction<GenerateResponse>('generate-remix', { lookLocalId });
  if (!remote.ok && remote.error?.toLowerCase().includes('try again')) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    remote = await invokeFunction<GenerateResponse>('generate-remix', { lookLocalId });
  }
  if (!remote.ok) {
    return { ok: false, error: readableGenerateError(remote.error || 'Could not generate this look') };
  }
  const coverUrl = remote.data.coverUrl || '';
  const coverPath = remote.data.coverPath || '';
  if (!coverUrl) {
    return { ok: false, error: 'Look image was not saved' };
  }
  return { ok: true, coverUrl, coverPath };
}
