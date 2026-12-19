import { requireUser } from '../_shared/auth.ts';
import { callGeminiJson, hasVisionProvider } from '../_shared/ai.ts';
import { jsonResponse, optionsResponse } from '../_shared/cors.ts';
import { bytesToBase64, mimeFromPath } from '../_shared/image-bytes.ts';

const CATEGORIES = ['top', 'bottom', 'dress', 'outerwear', 'shoes', 'bag', 'jewellery'] as const;
const COLORS = ['camel', 'ivory', 'black', 'taupe', 'cream', 'navy', 'charcoal', 'gold', 'red'] as const;
const STYLES = ['formal', 'smart', 'casual', 'evening'] as const;

type Body = {
  imagePath?: string;
  bucket?: 'outfits' | 'items';
  imageBase64?: string;
  mimeType?: string;
};

const TAG_SCHEMA = {
  type: 'object',
  properties: {
    quality: { type: 'string', enum: ['ok', 'retake'] },
    retake_reason: { type: 'string' },
    category: { type: 'string', enum: [...CATEGORIES] },
    label: { type: 'string' },
    color_name: { type: 'string' },
    color_family: { type: 'string', enum: [...COLORS] },
    pattern: { type: 'string' },
    style: { type: 'string', enum: [...STYLES] },
    description: { type: 'string' },
  },
  required: ['quality', 'category', 'label', 'color_name', 'color_family', 'pattern', 'style', 'description'],
};

function asString(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return optionsResponse();
  if (req.method !== 'POST') return jsonResponse({ error: 'POST only' }, 405);

  try {
    const ctx = await requireUser(req);
    if (!hasVisionProvider()) {
      return jsonResponse({ ok: false, error: 'Item tagging is unavailable right now' }, 503);
    }

    const body = (await req.json().catch(() => ({}))) as Body;
    const userId = ctx.user.id;
    let imageBase64 = body.imageBase64?.trim() || '';
    let mimeType = body.mimeType || 'image/jpeg';
    const imagePath = body.imagePath?.trim() || '';
    const bucket = body.bucket === 'items' ? 'items' : 'outfits';

    if (!imageBase64 && imagePath) {
      if (!imagePath.startsWith(`${userId}/`)) {
        return jsonResponse({ error: 'imagePath must be under your user folder' }, 403);
      }
      const { data, error } = await ctx.supabase.storage.from(bucket).download(imagePath);
      if (error || !data) {
        return jsonResponse({ error: error?.message || 'Could not download item image' }, 400);
      }
      imageBase64 = bytesToBase64(new Uint8Array(await data.arrayBuffer()));
      mimeType = mimeFromPath(imagePath);
    }

    if (!imageBase64) {
      return jsonResponse({ error: 'Provide imagePath or imageBase64' }, 400);
    }

    const result = await callGeminiJson({
      system:
        'You tag one clothing photo for a wardrobe app. Return ONLY JSON. ' +
        'The photo must contain exactly one clothing item: a top, bottom, dress, outerwear, shoes, bag, or jewellery. ' +
        'If the photo shows a person wearing a full outfit, several garments, or no clothing item, set quality to retake.',
      prompt:
        'Identify the single clothing item in this photo. ' +
        'label should be a short real name such as "navy linen shirt" or "black loafers". ' +
        'color_name is the visible colour. color_family must be the closest of the allowed families. ' +
        'pattern is solid, striped, floral, checked, printed, or another short pattern name. ' +
        'Do not invent garments that are not in the photo.',
      imageBase64,
      mimeType,
      schema: TAG_SCHEMA,
    });

    if (!result.ok) {
      const status = result.status === 429 || result.error === 'busy' ? 429 : 502;
      return jsonResponse({ ok: false, error: result.error }, status);
    }

    const data = result.data;
    const quality = asString(data.quality) === 'retake' ? 'retake' : 'ok';
    if (quality === 'retake') {
      return jsonResponse(
        {
          ok: false,
          retake: true,
          reason:
            asString(data.retake_reason) ||
            'Please upload one clothing item per photo, not a full outfit.',
        },
        422,
      );
    }

    const category = asString(data.category);
    const colorFamily = asString(data.color_family);
    const style = asString(data.style);
    if (!CATEGORIES.includes(category as (typeof CATEGORIES)[number])) {
      return jsonResponse({ ok: false, error: 'Could not identify this clothing item' }, 422);
    }
    if (!COLORS.includes(colorFamily as (typeof COLORS)[number])) {
      return jsonResponse({ ok: false, error: 'Could not read the item colour' }, 422);
    }
    if (!STYLES.includes(style as (typeof STYLES)[number])) {
      return jsonResponse({ ok: false, error: 'Could not read the item style' }, 422);
    }

    return jsonResponse({
      ok: true,
      tag: {
        category,
        label: asString(data.label) || category,
        colorName: asString(data.color_name) || colorFamily,
        color: colorFamily,
        pattern: asString(data.pattern) || 'solid',
        style,
        description: asString(data.description),
      },
    });
  } catch (err) {
    if (err instanceof Response) return err;
    return jsonResponse({ error: 'Unexpected server error' }, 500);
  }
});
