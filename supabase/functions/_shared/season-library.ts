/**
 * 12-season personal colour libraries + depth adjustment toward measured skin L.
 */

import type { SeasonKey } from './skin-classify.ts';
import { rgbToLab, toHex, type Lab, type Rgb } from './skin-measure.ts';

export type ColorChip = {
  name: string;
  hex: string;
  group: 'rich_warm' | 'soft_neutral';
};

export type MetalMatch = { name: string; reason: string };
export type StoneMatch = { name: string; hex: string };

export type SeasonLibraryEntry = {
  season: SeasonKey;
  season_detail: string;
  palette_description: string;
  best_colors: ColorChip[];
  avoid_colors: { name: string; hex: string }[];
  best_metal: MetalMatch;
  second_metal: MetalMatch;
  stone_matches: StoneMatch[];
};

function c(
  name: string,
  hex: string,
  group: 'rich_warm' | 'soft_neutral',
): ColorChip {
  return { name, hex, group };
}

function metalWarm() {
  return {
    best_metal: {
      name: 'Yellow Gold',
      reason: 'Warm yellow gold mirrors golden undertones and brightens the complexion.',
    },
    second_metal: {
      name: 'Rose Gold',
      reason: 'A soft warm alternative that still flatters without overpowering.',
    },
  };
}

function metalCool() {
  return {
    best_metal: {
      name: 'Silver & Platinum',
      reason: 'Cool silver mirrors rosy or clear cool undertones and keeps skin looking fresh.',
    },
    second_metal: {
      name: 'White Gold',
      reason: 'A luminous cooler metal that softens contrast without adding yellow warmth.',
    },
  };
}

function metalSoftAutumn() {
  return {
    best_metal: {
      name: 'Mixed Metals',
      reason: 'Soft Autumn / olive-leaning colouring often looks best in mixed metals.',
    },
    second_metal: {
      name: 'Yellow Gold',
      reason: 'Muted warm gold still complements Soft Autumn when kept slightly soft.',
    },
  };
}

function metalNeutral() {
  return {
    best_metal: {
      name: 'Mixed Metals',
      reason: 'Neutral undertones handle mixed metals gracefully — gold and silver together.',
    },
    second_metal: {
      name: 'Rose Gold',
      reason: 'A soft middle-ground metal that never pulls too warm or too cool.',
    },
  };
}

export const SEASON_LIBRARY: Record<SeasonKey, SeasonLibraryEntry> = {
  'Light Spring': {
    season: 'Light Spring',
    season_detail: 'Spring — Light & Warm',
    palette_description:
      'A light spring palette of peach, coral, warm greens, and creamy neutrals that keeps colouring bright and fresh.',
    best_colors: [
      c('Peach', '#E8A987', 'rich_warm'),
      c('Coral', '#E07A5F', 'rich_warm'),
      c('Warm Coral Pink', '#E29A9A', 'rich_warm'),
      c('Apple Green', '#8FBF6A', 'rich_warm'),
      c('Sky Aqua', '#7EB8C4', 'rich_warm'),
      c('Butter Yellow', '#E6C96A', 'rich_warm'),
      c('Ivory', '#F7F1E5', 'soft_neutral'),
      c('Warm Beige', '#D8C3A8', 'soft_neutral'),
      c('Camel', '#C2A06B', 'soft_neutral'),
      c('Soft Brown', '#8B6A4F', 'soft_neutral'),
      c('Cream', '#F5F0E6', 'soft_neutral'),
      c('Warm Taupe', '#B9A28E', 'soft_neutral'),
    ],
    avoid_colors: [
      { name: 'Icy Grey', hex: '#C5C6C8' },
      { name: 'Burgundy Black', hex: '#3A1518' },
      { name: 'Electric Purple', hex: '#7A2BE2' },
    ],
    ...metalWarm(),
    stone_matches: [
      { name: 'Pearl', hex: '#F3E9DC' },
      { name: 'Citrine', hex: '#E4B61A' },
      { name: 'Peridot', hex: '#A8C96A' },
      { name: 'Coral', hex: '#E07A5F' },
      { name: 'Diamond', hex: '#F5F5F5' },
    ],
  },

  'Warm Spring': {
    season: 'Warm Spring',
    season_detail: 'Spring — Warm & Clear',
    palette_description:
      'A clear warm spring palette of tomato, golden yellow, warm turquoise, and bright camel that keeps the glow lively.',
    best_colors: [
      c('Tomato', '#D94F2C', 'rich_warm'),
      c('Golden Yellow', '#E2B84A', 'rich_warm'),
      c('Warm Turquoise', '#2FA6A0', 'rich_warm'),
      c('Coral', '#E07A5F', 'rich_warm'),
      c('Warm Green', '#6BA84F', 'rich_warm'),
      c('Apricot', '#E8A06A', 'rich_warm'),
      c('Camel', '#C2A06B', 'soft_neutral'),
      c('Ivory', '#F7F1E5', 'soft_neutral'),
      c('Warm Beige', '#D8C3A8', 'soft_neutral'),
      c('Light Bronze', '#B08A5A', 'soft_neutral'),
      c('Cream', '#F5F0E6', 'soft_neutral'),
      c('Soft Brown', '#8B6A4F', 'soft_neutral'),
    ],
    avoid_colors: [
      { name: 'Icy Blue', hex: '#A8C5D4' },
      { name: 'Stark Black', hex: '#111111' },
      { name: 'Magenta', hex: '#C2185B' },
    ],
    ...metalWarm(),
    stone_matches: [
      { name: 'Citrine', hex: '#E4B61A' },
      { name: 'Amber', hex: '#C8782C' },
      { name: 'Peridot', hex: '#A8C96A' },
      { name: 'Pearl', hex: '#F3E9DC' },
      { name: 'Diamond', hex: '#F5F5F5' },
    ],
  },

  'Clear Spring': {
    season: 'Clear Spring',
    season_detail: 'Spring — Clear & Bright',
    palette_description:
      'A clear spring palette of vivid coral, emerald, bright navy accents, and crisp warm neutrals with clean contrast.',
    best_colors: [
      c('Bright Coral', '#F06A4D', 'rich_warm'),
      c('Emerald', '#0F6B4C', 'rich_warm'),
      c('Clear Red', '#D62828', 'rich_warm'),
      c('Warm Aqua', '#3DB8C0', 'rich_warm'),
      c('Goldenrod', '#D4A017', 'rich_warm'),
      c('Bright Peppermint', '#4CAF7A', 'rich_warm'),
      c('Warm Ivory', '#F8F1E3', 'soft_neutral'),
      c('Light Camel', '#D2B48C', 'soft_neutral'),
      c('Soft Navy', '#3E4F66', 'soft_neutral'),
      c('Warm Grey', '#A89888', 'soft_neutral'),
      c('Cream', '#F5F0E6', 'soft_neutral'),
      c('Tan', '#C4A484', 'soft_neutral'),
    ],
    avoid_colors: [
      { name: 'Dusty Mauve', hex: '#B58B9A' },
      { name: 'Olive Drab', hex: '#6B7052' },
      { name: 'Muted Grey', hex: '#9A9A9A' },
    ],
    ...metalWarm(),
    stone_matches: [
      { name: 'Diamond', hex: '#F5F5F5' },
      { name: 'Emerald', hex: '#0F6B4C' },
      { name: 'Citrine', hex: '#E4B61A' },
      { name: 'Pearl', hex: '#F3E9DC' },
      { name: 'Coral', hex: '#E07A5F' },
    ],
  },

  'Light Summer': {
    season: 'Light Summer',
    season_detail: 'Summer — Light & Cool',
    palette_description:
      'A light summer palette of powder blue, soft rose, lavender, and cool soft neutrals that stays gentle and clear.',
    best_colors: [
      c('Powder Blue', '#A8C5D4', 'rich_warm'),
      c('Soft Rose', '#D4A5A5', 'rich_warm'),
      c('Lavender', '#A896B8', 'rich_warm'),
      c('Seafoam', '#8FB5A8', 'rich_warm'),
      c('Soft Raspberry', '#C46B7A', 'rich_warm'),
      c('Periwinkle', '#8FA3C4', 'rich_warm'),
      c('Soft Grey', '#C5C6C8', 'soft_neutral'),
      c('Cool Ivory', '#F4F1F2', 'soft_neutral'),
      c('Dove', '#B8B4B2', 'soft_neutral'),
      c('Cool Taupe', '#A89490', 'soft_neutral'),
      c('Pearl', '#EDE6E0', 'soft_neutral'),
      c('Blue Grey', '#7E8B96', 'soft_neutral'),
    ],
    avoid_colors: [
      { name: 'Tomato Red', hex: '#D94F2C' },
      { name: 'Mustard', hex: '#C9A227' },
      { name: 'Warm Camel', hex: '#C2A06B' },
    ],
    ...metalCool(),
    stone_matches: [
      { name: 'Pearl', hex: '#F3E9DC' },
      { name: 'Moonstone', hex: '#D9E2EC' },
      { name: 'Rose Quartz', hex: '#E8B4B8' },
      { name: 'Aquamarine', hex: '#7FB8C9' },
      { name: 'Diamond', hex: '#F5F5F5' },
    ],
  },

  'Cool Summer': {
    season: 'Cool Summer',
    season_detail: 'Summer — Cool & Clear',
    palette_description:
      'A cool summer palette of raspberry, soft navy, cool pink, and blue-greys with gentle contrast.',
    best_colors: [
      c('Raspberry', '#B45A6E', 'rich_warm'),
      c('Soft Navy', '#3E4F66', 'rich_warm'),
      c('Cool Pink', '#D48AA0', 'rich_warm'),
      c('Blueberry', '#5B6F9A', 'rich_warm'),
      c('Cool Teal', '#4F7A8A', 'rich_warm'),
      c('Plum Rose', '#8F6B7A', 'rich_warm'),
      c('Cool Grey', '#A8ADB4', 'soft_neutral'),
      c('Soft White', '#F7F7F8', 'soft_neutral'),
      c('Slate', '#6F7B86', 'soft_neutral'),
      c('Cool Nude', '#D8C6C0', 'soft_neutral'),
      c('Charcoal Soft', '#4A4A4C', 'soft_neutral'),
      c('Blue Grey', '#7E8B96', 'soft_neutral'),
    ],
    avoid_colors: [
      { name: 'Orange', hex: '#FF6A00' },
      { name: 'Warm Gold', hex: '#C4A574' },
      { name: 'Olive', hex: '#6B7052' },
    ],
    ...metalCool(),
    stone_matches: [
      { name: 'Sapphire', hex: '#2E5A88' },
      { name: 'Amethyst', hex: '#6B4C8A' },
      { name: 'Pearl', hex: '#F3E9DC' },
      { name: 'Moonstone', hex: '#D9E2EC' },
      { name: 'Diamond', hex: '#F5F5F5' },
    ],
  },

  'Soft Summer': {
    season: 'Soft Summer',
    season_detail: 'Summer — Soft & Cool',
    palette_description:
      'A soft summer palette of dusty rose, misty blue, lavender, and gentle greys that keeps colouring serene.',
    best_colors: [
      c('Dusty Rose', '#C9A9A6', 'rich_warm'),
      c('Soft Plum', '#8F6B7A', 'rich_warm'),
      c('Mist Blue', '#8FA9B8', 'rich_warm'),
      c('Lavender', '#A896B8', 'rich_warm'),
      c('Seafoam', '#8FB5A8', 'rich_warm'),
      c('Raspberry', '#B45A6E', 'rich_warm'),
      c('Dove Grey', '#B8B4B2', 'soft_neutral'),
      c('Soft Ivory', '#F2EDE6', 'soft_neutral'),
      c('Taupe', '#A89488', 'soft_neutral'),
      c('Blue Grey', '#7E8B96', 'soft_neutral'),
      c('Cocoa', '#6B5348', 'soft_neutral'),
      c('Pearl', '#EDE6E0', 'soft_neutral'),
    ],
    avoid_colors: [
      { name: 'Neon Orange', hex: '#FF6A00' },
      { name: 'Pure Black', hex: '#111111' },
      { name: 'Bright Lemon', hex: '#F5D76E' },
    ],
    ...metalCool(),
    stone_matches: [
      { name: 'Pearl', hex: '#F3E9DC' },
      { name: 'Moonstone', hex: '#D9E2EC' },
      { name: 'Rose Quartz', hex: '#E8B4B8' },
      { name: 'Aquamarine', hex: '#7FB8C9' },
      { name: 'Diamond', hex: '#F5F5F5' },
    ],
  },

  'Soft Autumn': {
    season: 'Soft Autumn',
    season_detail: 'Autumn — Soft & Olive',
    palette_description:
      'A soft autumn palette of olive, clay, moss, and muted golds that harmonises with olive-neutral undertones.',
    best_colors: [
      c('Olive', '#6B7052', 'rich_warm'),
      c('Moss', '#7A8F5A', 'rich_warm'),
      c('Clay', '#B07A5A', 'rich_warm'),
      c('Rust', '#A85A3A', 'rich_warm'),
      c('Muted Teal', '#4F7A78', 'rich_warm'),
      c('Warm Plum', '#7A4E5C', 'rich_warm'),
      c('Khaki', '#A89A78', 'soft_neutral'),
      c('Stone', '#C8BDAA', 'soft_neutral'),
      c('Espresso', '#4A3428', 'soft_neutral'),
      c('Warm Grey', '#9A9188', 'soft_neutral'),
      c('Sand', '#D6C5A8', 'soft_neutral'),
      c('Off White', '#F3EEE5', 'soft_neutral'),
    ],
    avoid_colors: [
      { name: 'Hot Pink', hex: '#FF4DA6' },
      { name: 'Icy Blue', hex: '#A8C5D4' },
      { name: 'Stark White', hex: '#FFFFFF' },
    ],
    ...metalSoftAutumn(),
    stone_matches: [
      { name: 'Jade', hex: '#6B8F71' },
      { name: 'Tiger Eye', hex: '#B08540' },
      { name: 'Smoky Quartz', hex: '#8A7460' },
      { name: 'Pearl', hex: '#F3E9DC' },
      { name: 'Diamond', hex: '#F5F5F5' },
    ],
  },

  'Warm Autumn': {
    season: 'Warm Autumn',
    season_detail: 'Autumn — Deep & Warm',
    palette_description:
      'A rich autumn palette built around terracotta, olive, cream, and warm gold — colours that elevate natural radiance.',
    best_colors: [
      c('Terracotta', '#C56A46', 'rich_warm'),
      c('Burnt Orange', '#C87941', 'rich_warm'),
      c('Burgundy', '#7A2E3A', 'rich_warm'),
      c('Mustard', '#C9A227', 'rich_warm'),
      c('Coral', '#E07A5F', 'rich_warm'),
      c('Warm Gold', '#C4A574', 'rich_warm'),
      c('Olive', '#6B7052', 'soft_neutral'),
      c('Dusty Rose', '#C9A9A6', 'soft_neutral'),
      c('Sage', '#9CAF88', 'soft_neutral'),
      c('Mauve', '#B58B9A', 'soft_neutral'),
      c('Cream', '#F5F0E6', 'soft_neutral'),
      c('Chocolate', '#4A3428', 'soft_neutral'),
    ],
    avoid_colors: [
      { name: 'Icy Blue', hex: '#A8C5D4' },
      { name: 'Stark White', hex: '#FFFFFF' },
      { name: 'Neon Pink', hex: '#FF4DA6' },
    ],
    ...metalWarm(),
    stone_matches: [
      { name: 'Diamond', hex: '#F5F5F5' },
      { name: 'Ruby', hex: '#9B1B30' },
      { name: 'Amber', hex: '#C8782C' },
      { name: 'Citrine', hex: '#E4B61A' },
      { name: 'Pearl', hex: '#F3E9DC' },
    ],
  },

  'Deep Autumn': {
    season: 'Deep Autumn',
    season_detail: 'Autumn — Deep & Rich',
    palette_description:
      'A deep autumn palette of forest, rust, aubergine, and warm dark neutrals with rich, grounded contrast.',
    best_colors: [
      c('Forest', '#2F4F3A', 'rich_warm'),
      c('Rust', '#A85A3A', 'rich_warm'),
      c('Aubergine', '#5C2A3A', 'rich_warm'),
      c('Burnt Gold', '#B08A2E', 'rich_warm'),
      c('Deep Teal', '#2F5E5A', 'rich_warm'),
      c('Tomato Deep', '#B03A2E', 'rich_warm'),
      c('Espresso', '#3B2A26', 'soft_neutral'),
      c('Warm Charcoal', '#3A342E', 'soft_neutral'),
      c('Camel Deep', '#A07840', 'soft_neutral'),
      c('Chocolate', '#4A3428', 'soft_neutral'),
      c('Warm Ivory', '#EFE6D8', 'soft_neutral'),
      c('Olive Deep', '#4A5238', 'soft_neutral'),
    ],
    avoid_colors: [
      { name: 'Pastel Pink', hex: '#F2C4D0' },
      { name: 'Icy Blue', hex: '#A8C5D4' },
      { name: 'Stark White', hex: '#FFFFFF' },
    ],
    ...metalWarm(),
    stone_matches: [
      { name: 'Tiger Eye', hex: '#B08540' },
      { name: 'Garnet', hex: '#7A1F2B' },
      { name: 'Amber', hex: '#C8782C' },
      { name: 'Smoky Quartz', hex: '#8A7460' },
      { name: 'Diamond', hex: '#F5F5F5' },
    ],
  },

  'Clear Winter': {
    season: 'Clear Winter',
    season_detail: 'Winter — Clear & Bright',
    palette_description:
      'A clear winter palette of true red, emerald, icy pink, and crisp black-white contrast.',
    best_colors: [
      c('True Red', '#B0122B', 'rich_warm'),
      c('Emerald', '#0F6B4C', 'rich_warm'),
      c('Royal Purple', '#5B2C6F', 'rich_warm'),
      c('Cobalt', '#1F4E8C', 'rich_warm'),
      c('Fuchsia', '#C2185B', 'rich_warm'),
      c('Icy Pink', '#E8B4C8', 'rich_warm'),
      c('True Black', '#141414', 'soft_neutral'),
      c('Cool White', '#F7F7F8', 'soft_neutral'),
      c('Charcoal', '#3A3A3C', 'soft_neutral'),
      c('Deep Navy', '#152238', 'soft_neutral'),
      c('Cool Espresso', '#3B2A26', 'soft_neutral'),
      c('Steel', '#6B737B', 'soft_neutral'),
    ],
    avoid_colors: [
      { name: 'Camel', hex: '#C2A06B' },
      { name: 'Dusty Peach', hex: '#E2B8A0' },
      { name: 'Olive Drab', hex: '#6B7052' },
    ],
    ...metalNeutral(),
    stone_matches: [
      { name: 'Diamond', hex: '#F5F5F5' },
      { name: 'Ruby', hex: '#9B1B30' },
      { name: 'Sapphire', hex: '#2E5A88' },
      { name: 'Emerald', hex: '#0F6B4C' },
      { name: 'Onyx', hex: '#1A1A1A' },
    ],
  },

  'Cool Winter': {
    season: 'Cool Winter',
    season_detail: 'Winter — Clear & Cool',
    palette_description:
      'A cool winter palette of jewel tones, icy neutrals, and crisp contrast that flatters a rosy cool undertone.',
    best_colors: [
      c('Ruby', '#9B1B30', 'rich_warm'),
      c('Emerald', '#0F6B4C', 'rich_warm'),
      c('Royal Blue', '#2F4C8A', 'rich_warm'),
      c('Berry', '#8E3A59', 'rich_warm'),
      c('Magenta', '#A12B6E', 'rich_warm'),
      c('Icy Lilac', '#B7A7C9', 'rich_warm'),
      c('Soft Grey', '#C5C6C8', 'soft_neutral'),
      c('Charcoal', '#3A3A3C', 'soft_neutral'),
      c('Cool Nude', '#D8C6C0', 'soft_neutral'),
      c('Slate', '#6F7B86', 'soft_neutral'),
      c('Porcelain', '#F4F1F2', 'soft_neutral'),
      c('Navy', '#1E2A44', 'soft_neutral'),
    ],
    avoid_colors: [
      { name: 'Mustard', hex: '#C9A227' },
      { name: 'Tomato Red', hex: '#D94F2C' },
      { name: 'Warm Camel', hex: '#C2A06B' },
    ],
    ...metalCool(),
    stone_matches: [
      { name: 'Diamond', hex: '#F5F5F5' },
      { name: 'Sapphire', hex: '#2E5A88' },
      { name: 'Amethyst', hex: '#6B4C8A' },
      { name: 'Emerald', hex: '#0F6B4C' },
      { name: 'Pearl', hex: '#F3E9DC' },
    ],
  },

  'Deep Winter': {
    season: 'Deep Winter',
    season_detail: 'Winter — Deep & Cool',
    palette_description:
      'A deep winter palette of vivid jewel tones, true black, and cool contrast that matches depth and a cool base.',
    best_colors: [
      c('True Red', '#B0122B', 'rich_warm'),
      c('Pine Green', '#0C4A3A', 'rich_warm'),
      c('Royal Purple', '#5B2C6F', 'rich_warm'),
      c('Cobalt', '#1F4E8C', 'rich_warm'),
      c('Fuchsia', '#C2185B', 'rich_warm'),
      c('Icy Pink', '#E8B4C8', 'rich_warm'),
      c('True Black', '#141414', 'soft_neutral'),
      c('Cool White', '#F7F7F8', 'soft_neutral'),
      c('Charcoal', '#3A3A3C', 'soft_neutral'),
      c('Deep Navy', '#152238', 'soft_neutral'),
      c('Cool Espresso', '#3B2A26', 'soft_neutral'),
      c('Steel', '#6B737B', 'soft_neutral'),
    ],
    avoid_colors: [
      { name: 'Camel', hex: '#C2A06B' },
      { name: 'Dusty Peach', hex: '#E2B8A0' },
      { name: 'Olive Drab', hex: '#6B7052' },
    ],
    ...metalCool(),
    stone_matches: [
      { name: 'Diamond', hex: '#F5F5F5' },
      { name: 'Ruby', hex: '#9B1B30' },
      { name: 'Sapphire', hex: '#2E5A88' },
      { name: 'Onyx', hex: '#1A1A1A' },
      { name: 'Amethyst', hex: '#6B4C8A' },
    ],
  },
};

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

/** Inverse of sRGB → Lab (D65) used in skin-measure.rgbToLab. */
export function labToRgb(lab: Lab): Rgb {
  const fy = (lab.L + 16) / 116;
  const fx = fy + lab.a / 500;
  const fz = fy - lab.b / 200;
  const finv = (t: number) => {
    const t3 = t * t * t;
    return t3 > 0.008856 ? t3 : (t - 16 / 116) / 7.787;
  };
  const X = finv(fx) * 0.95047;
  const Y = finv(fy);
  const Z = finv(fz) * 1.08883;
  const R = X * 3.2404542 + Y * -1.5371385 + Z * -0.4985314;
  const G = X * -0.969266 + Y * 1.8760108 + Z * 0.041556;
  const B = X * 0.0556434 + Y * -0.2040259 + Z * 1.0572252;
  const compand = (v: number) => {
    const c = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
    return clamp(Math.round(c * 255), 0, 255);
  };
  return { r: compand(R), g: compand(G), b: compand(B) };
}

/**
 * Shift each colour's L in Lab by (skinL - 65) * 0.25 so deeper skin gets deeper shades.
 * Keeps names; recomputes hex.
 */
export function adjustPaletteToDepth(
  colors: ColorChip[],
  skinL: number,
): ColorChip[] {
  const deltaL = (skinL - 65) * 0.25;
  return colors.map((color) => {
    const rgb = {
      r: Number.parseInt(color.hex.slice(1, 3), 16),
      g: Number.parseInt(color.hex.slice(3, 5), 16),
      b: Number.parseInt(color.hex.slice(5, 7), 16),
    };
    const lab = rgbToLab(rgb);
    const next: Lab = {
      L: clamp(lab.L + deltaL, 5, 95),
      a: lab.a,
      b: lab.b,
    };
    return {
      ...color,
      hex: toHex(labToRgb(next)),
    };
  });
}

export function getSeasonLibrary(season: SeasonKey): SeasonLibraryEntry {
  return SEASON_LIBRARY[season];
}

/** Library entry with palette shifted toward measured skin lightness. */
export function libraryForSeason(season: SeasonKey, skinL: number): SeasonLibraryEntry {
  const base = getSeasonLibrary(season);
  return {
    ...base,
    best_colors: adjustPaletteToDepth(base.best_colors, skinL),
  };
}
