/**
 * Vision helper for StyleMuse Edge Functions.
 * Set ONE of: OPENAI_API_KEY (preferred), ANTHROPIC_API_KEY, GEMINI_API_KEY.
 * If none is set, callers should use a deterministic mock fallback.
 */

export type VisionJsonResult = {
  ok: true;
  data: Record<string, unknown>;
  provider: string;
} | {
  ok: false;
  error: string;
};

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

export function hasVisionProvider() {
  return Boolean(
    Deno.env.get('OPENAI_API_KEY') ||
      Deno.env.get('ANTHROPIC_API_KEY') ||
      Deno.env.get('GEMINI_API_KEY'),
  );
}

export async function callVisionJson(input: {
  system: string;
  prompt: string;
  /** raw base64 without data: prefix */
  imageBase64: string;
  mimeType?: string;
}): Promise<VisionJsonResult> {
  const mime = input.mimeType || 'image/jpeg';
  if (Deno.env.get('OPENAI_API_KEY')) {
    return callOpenAi(input.system, input.prompt, input.imageBase64, mime);
  }
  if (Deno.env.get('ANTHROPIC_API_KEY')) {
    return callAnthropic(input.system, input.prompt, input.imageBase64, mime);
  }
  if (Deno.env.get('GEMINI_API_KEY')) {
    return callGemini(input.system, input.prompt, input.imageBase64, mime);
  }
  return { ok: false, error: 'No vision API key configured on the server' };
}

export function skinAnalysisSystemPrompt() {
  return `You are a professional personal colour analyst for a fashion app called StyleMuse.
Analyse the face photo and return ONLY valid JSON matching this shape (no markdown):
${SKIN_SCHEMA_HINT}
If the image is blurry, too dark, no face, or heavy filters, set quality to "retake" and explain in retake_reason.`;
}

async function callOpenAi(
  system: string,
  prompt: string,
  imageBase64: string,
  mime: string,
): Promise<VisionJsonResult> {
  const key = Deno.env.get('OPENAI_API_KEY')!;
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: Deno.env.get('OPENAI_VISION_MODEL') || 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            {
              type: 'image_url',
              image_url: { url: `data:${mime};base64,${imageBase64}` },
            },
          ],
        },
      ],
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    return { ok: false, error: `OpenAI error ${res.status}: ${text.slice(0, 200)}` };
  }
  const json = await res.json();
  const content = json?.choices?.[0]?.message?.content;
  return parseJsonContent(content, 'openai');
}

async function callAnthropic(
  system: string,
  prompt: string,
  imageBase64: string,
  mime: string,
): Promise<VisionJsonResult> {
  const key = Deno.env.get('ANTHROPIC_API_KEY')!;
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: Deno.env.get('ANTHROPIC_VISION_MODEL') || 'claude-3-5-haiku-latest',
      max_tokens: 2000,
      system,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: mime, data: imageBase64 },
            },
            { type: 'text', text: prompt },
          ],
        },
      ],
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    return { ok: false, error: `Anthropic error ${res.status}: ${text.slice(0, 200)}` };
  }
  const json = await res.json();
  const content = json?.content?.find((c: { type: string }) => c.type === 'text')?.text;
  return parseJsonContent(content, 'anthropic');
}

async function callGemini(
  system: string,
  prompt: string,
  imageBase64: string,
  mime: string,
): Promise<VisionJsonResult> {
  const key = Deno.env.get('GEMINI_API_KEY')!;
  const model = Deno.env.get('GEMINI_VISION_MODEL') || 'gemini-2.0-flash';
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: `${system}\n\n${prompt}` },
              { inline_data: { mime_type: mime, data: imageBase64 } },
            ],
          },
        ],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    },
  );
  if (!res.ok) {
    const text = await res.text();
    return { ok: false, error: `Gemini error ${res.status}: ${text.slice(0, 200)}` };
  }
  const json = await res.json();
  const content = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  return parseJsonContent(content, 'gemini');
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
