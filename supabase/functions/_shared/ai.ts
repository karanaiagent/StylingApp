/**
 * Vision / JSON helper for StyleMuse Edge Functions.
 * Provider: Google Gemini only (GEMINI_API_KEY + GEMINI_VISION_MODEL).
 */

export type VisionJsonResult =
  | {
      ok: true;
      data: Record<string, unknown>;
      provider: string;
    }
  | {
      ok: false;
      error: string;
      status?: number;
    };

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

const SKIN_SCHEMA_HINT = `{
  "quality": "ok" | "retake",
  "retake_reason": string (optional),
  "skin_tone": string,
  "undertone": "warm" | "cool" | "neutral" | "olive",
  "undertone_label": string,
  "undertone_hex": "#RRGGBB",
  "headline": string,
  "description": string,
  "what_it_means": string[3],
  "season_palette": string,
  "season_detail": string,
  "palette_description": string,
  "best_colors": [{"name": string, "hex": "#RRGGBB", "group": "rich_warm" | "soft_neutral"}] (12 items),
  "avoid_colors": [{"name": string, "hex": "#RRGGBB"}] (3 items),
  "best_metal": {"name": string, "reason": string},
  "second_metal": {"name": string, "reason": string},
  "stone_matches": [{"name": string, "hex": "#RRGGBB"}] (5 items)
}`;

export function geminiModelName() {
  return Deno.env.get('GEMINI_VISION_MODEL') || DEFAULT_GEMINI_MODEL;
}

export function hasVisionProvider() {
  return Boolean(Deno.env.get('GEMINI_API_KEY'));
}

const DEFAULT_GEMINI_IMAGE_MODEL = 'gemini-nano-banana-3';

export function geminiImageModelName() {
  return Deno.env.get('GEMINI_IMAGE_MODEL') || DEFAULT_GEMINI_IMAGE_MODEL;
}

export type GeminiImagePart = {
  mimeType: string;
  data: string;
};

export type GeminiImageResult =
  | { ok: true; mimeType: string; data: string }
  | { ok: false; error: string; status?: number };

function geminiErrorSnippet(rawText: string) {
  return rawText.replace(/\s+/g, ' ').trim().slice(0, 400);
}

function classifyImage429(rawText: string) {
  const text = rawText.toLowerCase();
  const quotaBlocked =
    text.includes('free_tier') ||
    text.includes('free tier') ||
    text.includes('limit: 0') ||
    text.includes('billing') ||
    text.includes('plan and billing') ||
    text.includes('not supported');
  if (quotaBlocked) {
    return {
      retryable: false,
      error:
        'Outfit images need a paid Gemini API plan with image-generation quota. The current API project cannot create look images.',
    };
  }
  return {
    retryable: true,
    error: 'Gemini is busy generating images. Please try again in a minute.',
  };
}

function readInlineImage(part: Record<string, unknown> | undefined) {
  if (!part) return null;
  const inline = (part.inlineData || part.inline_data) as
    | { mimeType?: string; mime_type?: string; data?: string }
    | undefined;
  if (!inline?.data) return null;
  return {
    mimeType: inline.mimeType || inline.mime_type || 'image/png',
    data: inline.data,
  };
}

/**
 * Gemini image generation. Reference images are sent as inline data.
 * Never invents an image when the model returns text only.
 */
export async function callGeminiImage(input: {
  prompt: string;
  images: GeminiImagePart[];
  aspectRatio?: string;
  imageSize?: string;
}): Promise<GeminiImageResult> {
  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) {
    return { ok: false, error: 'No vision API key configured on the server' };
  }

  const model = geminiImageModelName();
  const parts: Array<Record<string, unknown>> = [{ text: input.prompt }];
  for (const image of input.images) {
    parts.push({
      inline_data: {
        mime_type: image.mimeType || 'image/jpeg',
        data: image.data,
      },
    });
  }

  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  const configs: Array<Record<string, unknown>> = [
    {
      responseModalities: ['TEXT', 'IMAGE'],
      imageConfig: {
        aspectRatio: input.aspectRatio || '3:4',
        imageSize: input.imageSize || '1K',
      },
      thinkingConfig: { thinkingLevel: 'MINIMAL' },
    },
    {
      responseModalities: ['TEXT', 'IMAGE'],
      imageConfig: {
        aspectRatio: input.aspectRatio || '3:4',
        imageSize: input.imageSize || '1K',
      },
    },
  ];

  let lastError: GeminiImageResult = { ok: false, error: 'Image generation failed' };
  let retriedRateLimit = false;

  for (let configIndex = 0; configIndex < configs.length; configIndex += 1) {
    const started = Date.now();
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': key,
        },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: configs[configIndex],
        }),
      });

      const durationMs = Date.now() - started;
      const rawText = await res.text();

      if (res.status === 429) {
        const snippet = geminiErrorSnippet(rawText);
        const classified = classifyImage429(rawText);
        console.warn(
          `[gemini-image] model=${model} durationMs=${durationMs} status=429 error=${snippet}`,
        );
        if (classified.retryable && !retriedRateLimit) {
          retriedRateLimit = true;
          await new Promise((resolve) => setTimeout(resolve, 1500));
          configIndex -= 1;
          continue;
        }
        return { ok: false, error: classified.error, status: 429 };
      }

      if (!res.ok) {
        const snippet = rawText.slice(0, 240);
        console.warn(
          `[gemini-image] model=${model} durationMs=${durationMs} status=${res.status} error=${snippet}`,
        );
        lastError = {
          ok: false,
          error: `Gemini image error ${res.status}: ${snippet}`,
          status: res.status,
        };
        // First config may be rejected if thinkingLevel is unsupported.
        if (res.status === 400 && configIndex === 0) continue;
        if ((res.status === 500 || res.status === 503) && configIndex === 0) continue;
        return lastError;
      }

      let json: Record<string, unknown>;
      try {
        json = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        return {
          ok: false,
          error: `Gemini image error: non-JSON response: ${rawText.slice(0, 200)}`,
          status: res.status,
        };
      }

      const usage = json.usageMetadata as
        | { promptTokenCount?: number; candidatesTokenCount?: number; totalTokenCount?: number }
        | undefined;
      console.log(
        `[gemini-image] model=${model} durationMs=${durationMs}` +
          (usage
            ? ` tokens prompt=${usage.promptTokenCount ?? '?'} candidates=${usage.candidatesTokenCount ?? '?'} total=${usage.totalTokenCount ?? '?'}`
            : ' tokens=n/a'),
      );

      const candidates = json.candidates as
        | Array<{ content?: { parts?: Array<Record<string, unknown>> } }>
        | undefined;
      const responseParts = candidates?.[0]?.content?.parts ?? [];
      for (const part of responseParts) {
        const image = readInlineImage(part);
        if (image) return { ok: true, ...image };
      }

      lastError = { ok: false, error: 'Gemini returned no image', status: 502 };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      lastError = { ok: false, error: `Gemini image request failed: ${message.slice(0, 200)}` };
    }
  }

  return lastError;
}

export function skinAnalysisSystemPrompt() {
  return `You are a professional personal colour analyst for a fashion app called StyleMuse.
Analyse the face photo and return ONLY valid JSON matching this shape (no markdown):
${SKIN_SCHEMA_HINT}
If the image is blurry, too dark, no face, or heavy filters, set quality to "retake" and explain in retake_reason.`;
}

type CallGeminiJsonInput = {
  system: string;
  prompt: string;
  /** raw base64 without data: prefix — omit for text-only calls */
  imageBase64?: string;
  mimeType?: string;
  /** Gemini responseSchema (OpenAPI-like object). Optional. */
  schema?: Record<string, unknown>;
};

/**
 * Structured Gemini JSON call. Image is optional (text-only must work).
 * Key is sent via x-goog-api-key header (not the URL query string).
 */
export async function callGeminiJson(input: CallGeminiJsonInput): Promise<VisionJsonResult> {
  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) {
    return { ok: false, error: 'No vision API key configured on the server' };
  }

  const model = geminiModelName();
  const mime = input.mimeType || 'image/jpeg';

  const parts: Array<Record<string, unknown>> = [
    { text: `${input.system}\n\n${input.prompt}` },
  ];
  if (input.imageBase64?.trim()) {
    parts.push({
      inline_data: {
        mime_type: mime,
        data: input.imageBase64.trim(),
      },
    });
  }

  const generationConfig: Record<string, unknown> = {
    responseMimeType: 'application/json',
    temperature: 0,
  };
  if (input.schema) {
    generationConfig.responseSchema = input.schema;
  }

  const body = JSON.stringify({
    contents: [{ parts }],
    generationConfig,
  });

  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  const started = Date.now();
  let attempt = 0;
  let lastError: VisionJsonResult | null = null;

  while (attempt < 2) {
    attempt += 1;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': key,
        },
        body,
      });

      const durationMs = Date.now() - started;
      const rawText = await res.text();

      if (res.status === 429) {
        console.warn(
          `[gemini] model=${model} durationMs=${durationMs} status=429 rate_limited`,
        );
        return { ok: false, error: 'busy', status: 429 };
      }

      if (!res.ok) {
        const snippet = rawText.slice(0, 200);
        console.warn(
          `[gemini] model=${model} durationMs=${durationMs} status=${res.status} error=${snippet}`,
        );
        lastError = {
          ok: false,
          error: `Gemini error ${res.status}: ${snippet}`,
          status: res.status,
        };
        // Retry once on transient server errors
        if ((res.status === 500 || res.status === 503) && attempt < 2) {
          continue;
        }
        return lastError;
      }

      let json: Record<string, unknown>;
      try {
        json = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        return {
          ok: false,
          error: `Gemini error: non-JSON response: ${rawText.slice(0, 200)}`,
          status: res.status,
        };
      }

      const usage = json.usageMetadata as
        | {
            promptTokenCount?: number;
            candidatesTokenCount?: number;
            totalTokenCount?: number;
          }
        | undefined;
      console.log(
        `[gemini] model=${model} durationMs=${durationMs}` +
          (usage
            ? ` tokens prompt=${usage.promptTokenCount ?? '?'} candidates=${usage.candidatesTokenCount ?? '?'} total=${usage.totalTokenCount ?? '?'}`
            : ' tokens=n/a'),
      );

      const candidates = json.candidates as
        | Array<{ content?: { parts?: Array<{ text?: string }> } }>
        | undefined;
      const content = candidates?.[0]?.content?.parts?.[0]?.text;
      return parseJsonContent(content, 'gemini');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      lastError = {
        ok: false,
        error: `Gemini request failed: ${message.slice(0, 200)}`,
      };
      if (attempt < 2) continue;
      return lastError;
    }
  }

  return lastError ?? { ok: false, error: 'Gemini request failed' };
}

/**
 * Back-compat wrapper used by analyze-skin. Prefer callGeminiJson for new code.
 * Image optional so text-only flows can reuse this later.
 */
export async function callVisionJson(input: {
  system: string;
  prompt: string;
  imageBase64?: string;
  mimeType?: string;
  schema?: Record<string, unknown>;
}): Promise<VisionJsonResult> {
  if (!hasVisionProvider()) {
    return { ok: false, error: 'No vision API key configured on the server' };
  }
  return callGeminiJson(input);
}

function parseJsonContent(content: unknown, provider: string): VisionJsonResult {
  if (typeof content !== 'string' || !content.trim()) {
    return { ok: false, error: `${provider} returned empty content` };
  }
  try {
    const cleaned = content.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const data = JSON.parse(cleaned) as Record<string, unknown>;
    return { ok: true, data, provider };
  } catch {
    return { ok: false, error: `${provider} returned non-JSON content` };
  }
}
