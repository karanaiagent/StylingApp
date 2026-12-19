/**
 * Friendly copy for a scan result. Gemini may write the prose; it must not
 * change season / colours / metals. On failure, template text from measured values.
 */

import { callGeminiJson } from './ai.ts';
import type { ClassifyResult } from './skin-classify.ts';
import type { SeasonLibraryEntry } from './season-library.ts';

export type ScanCopy = {
  headline: string;
  description: string;
  what_it_means: string[];
  palette_description: string;
  undertone_label: string;
};

const TEXT_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    headline: { type: 'string' },
    description: { type: 'string' },
    what_it_means: {
      type: 'array',
      items: { type: 'string' },
      minItems: 3,
      maxItems: 3,
    },
    palette_description: { type: 'string' },
    undertone_label: { type: 'string' },
  },
  required: [
    'headline',
    'description',
    'what_it_means',
    'palette_description',
    'undertone_label',
  ],
};

export function defaultUndertoneLabel(undertone: ClassifyResult['undertone']): string {
  switch (undertone) {
    case 'cool':
      return 'Cool Rosy';
    case 'olive':
      return 'Olive Neutral';
    case 'neutral':
      return 'True Neutral';
    case 'warm':
    default:
      return 'Warm Golden';
  }
}

/** Never invents a seasonal profile — only prose from already-chosen values. */
export function templateScanCopy(
  classified: ClassifyResult,
  library: SeasonLibraryEntry,
  skinHex: string,
): ScanCopy {
  const undertone_label = defaultUndertoneLabel(classified.undertone);
  return {
    headline: `${classified.season.split(' ').slice(-1)[0]} & ${undertone_label.split(' ')[0]}`,
    description:
      `Your colouring measures as ${classified.skin_tone.toLowerCase()}, placing you in the ${classified.season} season. ` +
      `${library.palette_description}`,
    what_it_means: [
      `${library.best_metal.name} will flatter your ${classified.undertone} undertone`,
      `Build looks from your ${classified.season} palette for natural harmony`,
      `Your measured skin swatch is ${skinHex}`,
    ],
    palette_description: library.palette_description,
    undertone_label,
  };
}

export async function writeScanCopy(input: {
  classified: ClassifyResult;
  library: SeasonLibraryEntry;
  measured: {
    skin_hex: string;
    L: number;
    a: number;
    b: number;
    ita: number;
    hue: number;
    chroma: number;
    contrast: number;
  };
}): Promise<ScanCopy> {
  const fallback = templateScanCopy(
    input.classified,
    input.library,
    input.measured.skin_hex,
  );

  const system = `You write short, friendly personal-colour copy for a fashion app called StyleMuse.
Return JSON only. You MUST NOT change the season, colours, metals, or measured numbers.
Use the provided season and metals exactly. undertone_label should be a short phrase like "Warm Golden" or "Cool Rosy".
description must be exactly two sentences. what_it_means must be exactly 3 short bullets.`;

  const prompt = `Write copy for this measured scan:
skin_tone: ${input.classified.skin_tone}
undertone: ${input.classified.undertone}
depth: ${input.classified.depth} (${input.classified.depthGroup})
season: ${input.classified.season}
season_detail: ${input.library.season_detail}
best_metal: ${input.library.best_metal.name}
second_metal: ${input.library.second_metal.name}
skin_hex: ${input.measured.skin_hex}
ITA: ${input.measured.ita.toFixed(1)}
hue: ${input.measured.hue.toFixed(1)}
chroma: ${input.measured.chroma.toFixed(1)}
contrast: ${input.measured.contrast.toFixed(1)}
palette_description_base: ${input.library.palette_description}`;

  const result = await callGeminiJson({
    system,
    prompt,
    schema: TEXT_SCHEMA,
  });

  if (!result.ok) {
    console.warn('[skin-text] Gemini text failed, using template:', result.error);
    return fallback;
  }

  const data = result.data;
  const bullets = Array.isArray(data.what_it_means)
    ? data.what_it_means.map((b) => String(b)).filter(Boolean).slice(0, 3)
    : [];
  while (bullets.length < 3) {
    bullets.push(fallback.what_it_means[bullets.length]!);
  }

  return {
    headline:
      typeof data.headline === 'string' && data.headline.trim()
        ? data.headline.trim()
        : fallback.headline,
    description:
      typeof data.description === 'string' && data.description.trim()
        ? data.description.trim()
        : fallback.description,
    what_it_means: bullets,
    palette_description:
      typeof data.palette_description === 'string' && data.palette_description.trim()
        ? data.palette_description.trim()
        : fallback.palette_description,
    undertone_label:
      typeof data.undertone_label === 'string' && data.undertone_label.trim()
        ? data.undertone_label.trim()
        : fallback.undertone_label,
  };
}
