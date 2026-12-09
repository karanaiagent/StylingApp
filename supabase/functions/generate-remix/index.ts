import { jsonResponse, optionsResponse } from '../_shared/cors.ts';
import { requireUser } from '../_shared/auth.ts';

/** Stub — Phase 6. Remix stays on-device until this is filled in. */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return optionsResponse();
  try {
    await requireUser(req);
    return jsonResponse(
      {
        ok: false,
        stub: true,
        error: 'generate-remix is not implemented yet. App still uses the local remix engine.',
      },
      501,
    );
  } catch (err) {
    if (err instanceof Response) return err;
    return jsonResponse({ error: 'Unexpected server error' }, 500);
  }
});
