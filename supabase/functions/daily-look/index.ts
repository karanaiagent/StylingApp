import { jsonResponse, optionsResponse } from '../_shared/cors.ts';
import { requireUser } from '../_shared/auth.ts';

/** Stub — Phase 6. Daily look stays on-device for now. */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return optionsResponse();
  try {
    await requireUser(req);
    return jsonResponse(
      {
        ok: false,
        stub: true,
        error: 'daily-look is not implemented yet. App still builds today’s look on device.',
      },
      501,
    );
  } catch (err) {
    if (err instanceof Response) return err;
    return jsonResponse({ error: 'Unexpected server error' }, 500);
  }
});
