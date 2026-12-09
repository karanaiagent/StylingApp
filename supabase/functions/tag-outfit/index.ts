import { jsonResponse, optionsResponse } from '../_shared/cors.ts';
import { requireUser } from '../_shared/auth.ts';

/** Stub — Phase 6. Full cutout + wardrobe insert comes next. */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return optionsResponse();
  try {
    await requireUser(req);
    return jsonResponse(
      {
        ok: false,
        stub: true,
        error: 'tag-outfit is not implemented yet. App still uses on-device outfit analysis.',
      },
      501,
    );
  } catch (err) {
    if (err instanceof Response) return err;
    return jsonResponse({ error: 'Unexpected server error' }, 500);
  }
});
