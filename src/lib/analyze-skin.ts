import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImageManipulator from 'expo-image-manipulator';

import type { SkinAnalysisResult } from '@/data/mock-style-profile';

type Rgb = { r: number; g: number; b: number };

/** Distinct seasonal profiles — chosen from the face photo, never one fixed result. */
export const SKIN_ANALYSIS_PROFILES: SkinAnalysisResult[] = [
  {
    quality: 'ok',
    skin_tone: 'Medium Warm',
    undertone: 'warm',
    undertone_label: 'Warm Golden',
    undertone_hex: '#C4A3A0',
    headline: 'Earthy, Golden & Radiant',
    description:
      'Your warm undertone pairs beautifully with rich autumn hues and luminous metals. Soft neutrals keep looks polished while golden accents heighten your natural glow.',
    what_it_means: [
      'Warm metals and earthy tones will flatter your complexion',
      'Cool neons and icy blues can wash you out',
      'Layer soft neutrals with one rich accent color',
    ],
    season_palette: 'Warm Autumn',
    season_detail: 'Autumn — Deep & Warm',
    palette_description:
      'A rich autumn palette built around terracotta, olive, cream, and warm gold — colours that elevate your natural radiance.',
    best_colors: [
      { name: 'Terracotta', hex: '#C56A46', group: 'rich_warm' },
      { name: 'Burnt Orange', hex: '#C87941', group: 'rich_warm' },
      { name: 'Burgundy', hex: '#7A2E3A', group: 'rich_warm' },
      { name: 'Mustard', hex: '#C9A227', group: 'rich_warm' },
      { name: 'Coral', hex: '#E07A5F', group: 'rich_warm' },
      { name: 'Warm Gold', hex: '#C4A574', group: 'rich_warm' },
      { name: 'Olive', hex: '#6B7052', group: 'soft_neutral' },
      { name: 'Dusty Rose', hex: '#C9A9A6', group: 'soft_neutral' },
      { name: 'Sage', hex: '#9CAF88', group: 'soft_neutral' },
      { name: 'Mauve', hex: '#B58B9A', group: 'soft_neutral' },
      { name: 'Cream', hex: '#F5F0E6', group: 'soft_neutral' },
      { name: 'Chocolate', hex: '#4A3428', group: 'soft_neutral' },
    ],
    avoid_colors: [
      { name: 'Icy Blue', hex: '#A8C5D4' },
      { name: 'Stark White', hex: '#FFFFFF' },
      { name: 'Neon Pink', hex: '#FF4DA6' },
    ],
    best_metal: {
      name: 'Yellow Gold',
      reason: 'Warm yellow gold mirrors your golden undertone and brightens your features.',
    },
    second_metal: {
      name: 'Rose Gold',
      reason: 'A soft alternative that still complements warm skin without overpowering.',
    },
    stone_matches: [
      { name: 'Diamond', hex: '#F5F5F5' },
      { name: 'Ruby', hex: '#9B1B30' },
      { name: 'Amber', hex: '#C8782C' },
      { name: 'Citrine', hex: '#E4B61A' },
      { name: 'Pearl', hex: '#F3E9DC' },
    ],
  },
  {
    quality: 'ok',
    skin_tone: 'Fair Cool',
    undertone: 'cool',
    undertone_label: 'Cool Rosy',
    undertone_hex: '#D4B8B8',
    headline: 'Clear, Rosy & Polished',
    description:
      'Your cool undertone thrives with crisp jewel tones and silver light. Soft muted neutrals keep the look refined while icy accents sharpen your features.',
    what_it_means: [
      'Silver and white gold will brighten your complexion',
      'Mustard and orange can clash with your cool base',
      'Pair charcoal or soft grey with one jewel accent',
    ],
    season_palette: 'Cool Winter',
    season_detail: 'Winter — Clear & Cool',
    palette_description:
      'A cool winter palette of jewel tones, icy neutrals, and crisp contrast that flatters a rosy cool undertone.',
    best_colors: [
      { name: 'Ruby', hex: '#9B1B30', group: 'rich_warm' },
      { name: 'Emerald', hex: '#0F6B4C', group: 'rich_warm' },
      { name: 'Royal Blue', hex: '#2F4C8A', group: 'rich_warm' },
      { name: 'Berry', hex: '#8E3A59', group: 'rich_warm' },
      { name: 'Magenta', hex: '#A12B6E', group: 'rich_warm' },
      { name: 'Icy Lilac', hex: '#B7A7C9', group: 'rich_warm' },
      { name: 'Soft Grey', hex: '#C5C6C8', group: 'soft_neutral' },
      { name: 'Charcoal', hex: '#3A3A3C', group: 'soft_neutral' },
      { name: 'Cool Nude', hex: '#D8C6C0', group: 'soft_neutral' },
      { name: 'Slate', hex: '#6F7B86', group: 'soft_neutral' },
      { name: 'Porcelain', hex: '#F4F1F2', group: 'soft_neutral' },
      { name: 'Navy', hex: '#1E2A44', group: 'soft_neutral' },
    ],
    avoid_colors: [
      { name: 'Mustard', hex: '#C9A227' },
      { name: 'Tomato Red', hex: '#D94F2C' },
      { name: 'Warm Camel', hex: '#C2A06B' },
    ],
    best_metal: {
      name: 'Silver & Platinum',
      reason: 'Cool silver mirrors your rosy undertone and keeps skin looking fresh and clear.',
    },
    second_metal: {
      name: 'White Gold',
      reason: 'A luminous cooler metal that softens contrast without adding yellow warmth.',
    },
    stone_matches: [
      { name: 'Diamond', hex: '#F5F5F5' },
      { name: 'Sapphire', hex: '#2E5A88' },
      { name: 'Amethyst', hex: '#6B4C8A' },
      { name: 'Emerald', hex: '#0F6B4C' },
      { name: 'Pearl', hex: '#F3E9DC' },
    ],
  },
  {
    quality: 'ok',
    skin_tone: 'Light Soft',
    undertone: 'cool',
    undertone_label: 'Soft Cool',
    undertone_hex: '#CDB6B0',
    headline: 'Soft, Dusty & Serene',
    description:
      'Your soft cool coloring loves muted pastels and gentle contrast. Powdery blues and rose tones feel natural; harsh brights can overpower you.',
    what_it_means: [
      'Soft silver and rose-leaning cool metals flatter you',
      'Neon brights and stark black can feel too harsh',
      'Build looks with misty neutrals and one soft accent',
    ],
    season_palette: 'Soft Summer',
    season_detail: 'Summer — Soft & Cool',
    palette_description:
      'A soft summer palette of dusty rose, misty blue, lavender, and gentle greys that keeps your coloring serene.',
    best_colors: [
      { name: 'Dusty Rose', hex: '#C9A9A6', group: 'rich_warm' },
      { name: 'Soft Plum', hex: '#8F6B7A', group: 'rich_warm' },
      { name: 'Mist Blue', hex: '#8FA9B8', group: 'rich_warm' },
      { name: 'Lavender', hex: '#A896B8', group: 'rich_warm' },
      { name: 'Seafoam', hex: '#8FB5A8', group: 'rich_warm' },
      { name: 'Raspberry', hex: '#B45A6E', group: 'rich_warm' },
      { name: 'Dove Grey', hex: '#B8B4B2', group: 'soft_neutral' },
      { name: 'Soft Ivory', hex: '#F2EDE6', group: 'soft_neutral' },
      { name: 'Taupe', hex: '#A89488', group: 'soft_neutral' },
      { name: 'Blue Grey', hex: '#7E8B96', group: 'soft_neutral' },
      { name: 'Cocoa', hex: '#6B5348', group: 'soft_neutral' },
      { name: 'Pearl', hex: '#EDE6E0', group: 'soft_neutral' },
    ],
    avoid_colors: [
      { name: 'Neon Orange', hex: '#FF6A00' },
      { name: 'Pure Black', hex: '#111111' },
      { name: 'Bright Lemon', hex: '#F5D76E' },
    ],
    best_metal: {
      name: 'White Gold',
      reason: 'Soft white gold flatters cool-rosy skin without the harsh edge of bright silver.',
    },
    second_metal: {
      name: 'Rose Gold',
      reason: 'A gentle second option when you want a touch of warmth without losing cool harmony.',
    },
    stone_matches: [
      { name: 'Pearl', hex: '#F3E9DC' },
      { name: 'Moonstone', hex: '#D9E2EC' },
      { name: 'Rose Quartz', hex: '#E8B4B8' },
      { name: 'Aquamarine', hex: '#7FB8C9' },
      { name: 'Diamond', hex: '#F5F5F5' },
    ],
  },
  {
    quality: 'ok',
    skin_tone: 'Light Warm',
    undertone: 'warm',
    undertone_label: 'Light Peach',
    undertone_hex: '#E2C2A8',
    headline: 'Fresh, Peachy & Bright',
    description:
      'Your light warm undertone blooms in clear spring hues — coral, peach, warm greens, and creamy neutrals that keep your glow lively.',
    what_it_means: [
      'Yellow gold and rose gold both lift your peachy glow',
      'Icy greys and stark black can dull your warmth',
      'Reach for clear lights rather than heavy darks',
    ],
    season_palette: 'Light Spring',
    season_detail: 'Spring — Light & Warm',
    palette_description:
      'A light spring palette of peach, coral, warm greens, and creamy neutrals that keeps your coloring bright and fresh.',
    best_colors: [
      { name: 'Peach', hex: '#E8A987', group: 'rich_warm' },
      { name: 'Coral', hex: '#E07A5F', group: 'rich_warm' },
      { name: 'Warm Coral Pink', hex: '#E29A9A', group: 'rich_warm' },
      { name: 'Apple Green', hex: '#8FBF6A', group: 'rich_warm' },
      { name: 'Sky Aqua', hex: '#7EB8C4', group: 'rich_warm' },
      { name: 'Butter Yellow', hex: '#E6C96A', group: 'rich_warm' },
      { name: 'Ivory', hex: '#F7F1E5', group: 'soft_neutral' },
      { name: 'Warm Beige', hex: '#D8C3A8', group: 'soft_neutral' },
      { name: 'Camel', hex: '#C2A06B', group: 'soft_neutral' },
      { name: 'Soft Brown', hex: '#8B6A4F', group: 'soft_neutral' },
      { name: 'Cream', hex: '#F5F0E6', group: 'soft_neutral' },
      { name: 'Warm Taupe', hex: '#B9A28E', group: 'soft_neutral' },
    ],
    avoid_colors: [
      { name: 'Icy Grey', hex: '#C5C6C8' },
      { name: 'Burgundy Black', hex: '#3A1518' },
      { name: 'Electric Purple', hex: '#7A2BE2' },
    ],
    best_metal: {
      name: 'Rose Gold',
      reason: 'Rose gold echoes your peachy undertone and adds a soft luminous lift.',
    },
    second_metal: {
      name: 'Yellow Gold',
      reason: 'Classic warm gold still flatters your light spring coloring for everyday wear.',
    },
    stone_matches: [
      { name: 'Pearl', hex: '#F3E9DC' },
      { name: 'Citrine', hex: '#E4B61A' },
      { name: 'Peridot', hex: '#A8C96A' },
      { name: 'Coral', hex: '#E07A5F' },
      { name: 'Diamond', hex: '#F5F5F5' },
    ],
  },
  {
    quality: 'ok',
    skin_tone: 'Deep Cool',
    undertone: 'cool',
    undertone_label: 'Deep Cool',
    undertone_hex: '#8D6A5E',
    headline: 'Deep, Vivid & Bold',
    description:
      'Your deep cool coloring carries saturated jewel tones with ease. High-contrast looks feel intentional; washed pastels can look faded.',
    what_it_means: [
      'Silver, platinum, and white gold heighten depth',
      'Pastels and beige can look washed against your depth',
      'Lean into rich contrast and saturated accents',
    ],
    season_palette: 'Deep Winter',
    season_detail: 'Winter — Deep & Cool',
    palette_description:
      'A deep winter palette of vivid jewel tones, true black, and cool contrast that matches your depth and cool base.',
    best_colors: [
      { name: 'True Red', hex: '#B0122B', group: 'rich_warm' },
      { name: 'Pine Green', hex: '#0C4A3A', group: 'rich_warm' },
      { name: 'Royal Purple', hex: '#5B2C6F', group: 'rich_warm' },
      { name: 'Cobalt', hex: '#1F4E8C', group: 'rich_warm' },
      { name: 'Fuchsia', hex: '#C2185B', group: 'rich_warm' },
      { name: 'Icy Pink', hex: '#E8B4C8', group: 'rich_warm' },
      { name: 'True Black', hex: '#141414', group: 'soft_neutral' },
      { name: 'Cool White', hex: '#F7F7F8', group: 'soft_neutral' },
      { name: 'Charcoal', hex: '#3A3A3C', group: 'soft_neutral' },
      { name: 'Deep Navy', hex: '#152238', group: 'soft_neutral' },
      { name: 'Cool Espresso', hex: '#3B2A26', group: 'soft_neutral' },
      { name: 'Steel', hex: '#6B737B', group: 'soft_neutral' },
    ],
    avoid_colors: [
      { name: 'Camel', hex: '#C2A06B' },
      { name: 'Dusty Peach', hex: '#E2B8A0' },
      { name: 'Olive Drab', hex: '#6B7052' },
    ],
    best_metal: {
      name: 'Silver & Platinum',
      reason: 'Bright cool metals create clean contrast against deep cool skin and keep color vivid.',
    },
    second_metal: {
      name: 'White Gold',
      reason: 'A refined cooler metal that still supports high-contrast jewel looks.',
    },
    stone_matches: [
      { name: 'Diamond', hex: '#F5F5F5' },
      { name: 'Ruby', hex: '#9B1B30' },
      { name: 'Sapphire', hex: '#2E5A88' },
      { name: 'Onyx', hex: '#1A1A1A' },
      { name: 'Amethyst', hex: '#6B4C8A' },
    ],
  },
  {
    quality: 'ok',
    skin_tone: 'Medium Olive',
    undertone: 'olive',
    undertone_label: 'Olive Neutral',
    undertone_hex: '#B59A7A',
    headline: 'Earthy, Balanced & Modern',
    description:
      'Your olive undertone sits between warm and cool — muted earth tones, olive greens, and mixed metals keep you looking natural and current.',
    what_it_means: [
      'Mixed metals and soft gold work especially well',
      'Very icy pastels or neon pinks can fight your olive cast',
      'Ground outfits with olive, clay, and soft neutrals',
    ],
    season_palette: 'Soft Autumn',
    season_detail: 'Autumn — Soft & Olive',
    palette_description:
      'A soft autumn palette of olive, clay, moss, and muted golds that harmonises with an olive-neutral undertone.',
    best_colors: [
      { name: 'Olive', hex: '#6B7052', group: 'rich_warm' },
      { name: 'Moss', hex: '#7A8F5A', group: 'rich_warm' },
      { name: 'Clay', hex: '#B07A5A', group: 'rich_warm' },
      { name: 'Rust', hex: '#A85A3A', group: 'rich_warm' },
      { name: 'Muted Teal', hex: '#4F7A78', group: 'rich_warm' },
      { name: 'Warm Plum', hex: '#7A4E5C', group: 'rich_warm' },
      { name: 'Khaki', hex: '#A89A78', group: 'soft_neutral' },
      { name: 'Stone', hex: '#C8BDAA', group: 'soft_neutral' },
      { name: 'Espresso', hex: '#4A3428', group: 'soft_neutral' },
      { name: 'Warm Grey', hex: '#9A9188', group: 'soft_neutral' },
      { name: 'Sand', hex: '#D6C5A8', group: 'soft_neutral' },
      { name: 'Off White', hex: '#F3EEE5', group: 'soft_neutral' },
    ],
    avoid_colors: [
      { name: 'Hot Pink', hex: '#FF4DA6' },
      { name: 'Icy Blue', hex: '#A8C5D4' },
      { name: 'Stark White', hex: '#FFFFFF' },
    ],
    best_metal: {
      name: 'Mixed Metals',
      reason: 'Olive undertones often look best in mixed metals — soft gold with a cool accent.',
    },
    second_metal: {
      name: 'Yellow Gold',
      reason: 'Warm gold still complements olive skin when kept slightly muted rather than ultra-bright.',
    },
    stone_matches: [
      { name: 'Jade', hex: '#6B8F71' },
      { name: 'Tiger Eye', hex: '#B08540' },
      { name: 'Smoky Quartz', hex: '#8A7460' },
      { name: 'Pearl', hex: '#F3E9DC' },
      { name: 'Diamond', hex: '#F5F5F5' },
    ],
  },
  {
    quality: 'ok',
    skin_tone: 'Medium Neutral',
    undertone: 'neutral',
    undertone_label: 'True Neutral',
    undertone_hex: '#C4A994',
    headline: 'Balanced, Versatile & Clean',
    description:
      'Your neutral undertone wears both warm and cool accents well. Soft contrast and balanced metals keep your palette flexible day to night.',
    what_it_means: [
      'You can mix gold and silver without clashing',
      'Extremely warm orange or icy neon can still overwhelm',
      'Build a flexible core of soft neutrals plus one accent',
    ],
    season_palette: 'Soft Neutral',
    season_detail: 'All-season — Balanced',
    palette_description:
      'A flexible neutral palette of taupe, soft navy, blush, and muted greens that works across seasons.',
    best_colors: [
      { name: 'Soft Navy', hex: '#3E4F66', group: 'rich_warm' },
      { name: 'Blush', hex: '#D6A5A0', group: 'rich_warm' },
      { name: 'Muted Teal', hex: '#4F7A78', group: 'rich_warm' },
      { name: 'Soft Berry', hex: '#9A5A6A', group: 'rich_warm' },
      { name: 'Sage', hex: '#9CAF88', group: 'rich_warm' },
      { name: 'Warm Denim', hex: '#5B6F8A', group: 'rich_warm' },
      { name: 'Taupe', hex: '#A89488', group: 'soft_neutral' },
      { name: 'Stone', hex: '#C8BDAA', group: 'soft_neutral' },
      { name: 'Greige', hex: '#B5AEA6', group: 'soft_neutral' },
      { name: 'Cocoa', hex: '#6B5348', group: 'soft_neutral' },
      { name: 'Ivory', hex: '#F7F1E5', group: 'soft_neutral' },
      { name: 'Charcoal Soft', hex: '#4A4A4C', group: 'soft_neutral' },
    ],
    avoid_colors: [
      { name: 'Neon Lime', hex: '#B8FF00' },
      { name: 'Electric Blue', hex: '#00A3FF' },
      { name: 'Harsh Orange', hex: '#FF6A00' },
    ],
    best_metal: {
      name: 'Mixed Metals',
      reason: 'Neutral undertones handle mixed metals gracefully — wear gold and silver together.',
    },
    second_metal: {
      name: 'Rose Gold',
      reason: 'A soft middle-ground metal that never pulls too warm or too cool on neutral skin.',
    },
    stone_matches: [
      { name: 'Diamond', hex: '#F5F5F5' },
      { name: 'Pearl', hex: '#F3E9DC' },
      { name: 'Moonstone', hex: '#D9E2EC' },
      { name: 'Smoky Quartz', hex: '#8A7460' },
      { name: 'Sapphire', hex: '#2E5A88' },
    ],
  },
];

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

function hexFromRgb({ r, g, b }: Rgb): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

async function sampleRgbFromWeb(uri: string): Promise<Rgb | null> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return null;

  return new Promise((resolve) => {
    const img = new (globalThis as any).Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const size = 48;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const x0 = 16;
        const y0 = 14;
        const w = 16;
        const h = 18;
        const data = ctx.getImageData(x0, y0, w, h).data;
        let r = 0;
        let g = 0;
        let b = 0;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) {
          const pr = data[i]!;
          const pg = data[i + 1]!;
          const pb = data[i + 2]!;
          const lum = (pr + pg + pb) / 3;
          if (lum < 40 || lum > 245) continue;
          r += pr;
          g += pg;
          b += pb;
          count += 1;
        }
        if (!count) {
          resolve(null);
          return;
        }
        resolve({ r: r / count, g: g / count, b: b / count });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = uri;
  });
}

/**
 * Build a content fingerprint strong enough that two different photos
 * almost never collide (temp camera paths often reuse the same URI).
 */
async function fingerprintUri(uri: string): Promise<string> {
  try {
    const tiny = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 64 } }],
      { compress: 0.55, format: ImageManipulator.SaveFormat.JPEG, base64: true },
    );
    const base64 = tiny.base64 ?? '';
    if (base64.length > 32) {
      // Hash chunks across the whole payload — not just head/tail.
      const step = Math.max(1, Math.floor(base64.length / 48));
      let sparse = '';
      for (let i = 0; i < base64.length; i += step) {
        sparse += base64[i];
      }
      return `b64:${base64.length}:${hashString(base64)}:${hashString(sparse)}:${base64.slice(0, 80)}:${base64.slice(-80)}`;
    }
  } catch {
    // fall through
  }

  try {
    const info = await FileSystem.getInfoAsync(uri);
    const size = info.exists && 'size' in info ? info.size : 0;
    const mod =
      info.exists && 'modificationTime' in info && info.modificationTime
        ? info.modificationTime
        : 0;
    return `meta:${uri}:${size}:${mod}`;
  } catch {
    return `uri:${uri}:${Date.now()}`;
  }
}

/**
 * Local stand-in for the analyze-skin edge function.
 * Profile is chosen from the photo fingerprint (+ optional scan salt) so
 * results rotate across seasons/metals instead of always Warm Autumn.
 */
export async function analyzeSkinFromUri(
  uri?: string | null,
  salt: string = '',
): Promise<SkinAnalysisResult> {
  const source = (uri ?? '').trim();
  const photoFp = source
    ? await fingerprintUri(source)
    : `fallback-${Date.now()}-${Math.random()}`;
  // Salt (scan id) ensures a fresh analyze run does not stick on the prior
  // profile when the camera reuses the same temp path / similar selfie.
  const fingerprint = `${photoFp}::${salt || '0'}`;
  const seed = hashString(fingerprint);
  const profileCount = SKIN_ANALYSIS_PROFILES.length;
  // Direct index — do NOT collapse via warm/medium filters (that always
  // returned the same Autumn/Yellow Gold result).
  const base = SKIN_ANALYSIS_PROFILES[seed % profileCount]!;

  const sampled = source ? await sampleRgbFromWeb(source) : null;
  const rgb =
    sampled ??
    ({
      r: 90 + (seed % 120),
      g: 70 + ((seed >>> 8) % 110),
      b: 60 + ((seed >>> 16) % 110),
    } satisfies Rgb);

  return {
    ...base,
    // Keep seasonal copy from the selected profile; only tint the swatch
    // from the photo so the UI still feels photo-linked.
    undertone_hex: sampled ? hexFromRgb(rgb) : base.undertone_hex,
    quality: 'ok',
  };
}

export function paletteGroupLabels(analysis: SkinAnalysisResult): {
  accent: string;
  neutral: string;
} {
  switch (analysis.undertone) {
    case 'cool':
      return {
        accent: analysis.season_palette.includes('Summer') ? 'SOFT & COOL' : 'COOL & CLEAR',
        neutral: 'SOFT & NEUTRAL',
      };
    case 'olive':
      return { accent: 'EARTHY & MUTED', neutral: 'SOFT & NEUTRAL' };
    case 'neutral':
      return { accent: 'BALANCED ACCENTS', neutral: 'SOFT & NEUTRAL' };
    case 'warm':
    default:
      return {
        accent: analysis.season_palette.includes('Spring') ? 'CLEAR & WARM' : 'RICH & WARM',
        neutral: 'SOFT & NEUTRAL',
      };
  }
}
