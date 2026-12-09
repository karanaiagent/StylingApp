/** Deterministic skin JSON when no vision API key is configured (dev / deploy smoke test). */

export function mockSkinAnalysisFromSeed(seed: string): Record<string, unknown> {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  const warm = hash % 2 === 0;

  if (warm) {
    return {
      quality: 'ok',
      skin_tone: 'Medium Warm',
      undertone: 'warm',
      undertone_label: 'Warm Golden',
      undertone_hex: '#C4A3A0',
      headline: 'Earthy, Golden & Radiant',
      description:
        'Your warm undertone pairs beautifully with rich autumn hues and luminous metals.',
      what_it_means: [
        'Warm metals and earthy tones will flatter your complexion',
        'Cool neons and icy blues can wash you out',
        'Layer soft neutrals with one rich accent color',
      ],
      season_palette: 'Warm Autumn',
      season_detail: 'Autumn — Deep & Warm',
      palette_description:
        'A rich autumn palette built around terracotta, olive, cream, and warm gold.',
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
        reason: 'Warm yellow gold mirrors your golden undertone.',
      },
      second_metal: {
        name: 'Rose Gold',
        reason: 'A soft alternative that still complements warm skin.',
      },
      stone_matches: [
        { name: 'Diamond', hex: '#F5F5F5' },
        { name: 'Ruby', hex: '#9B1B30' },
        { name: 'Amber', hex: '#C8782C' },
        { name: 'Citrine', hex: '#E4B61A' },
        { name: 'Pearl', hex: '#F3E9DC' },
      ],
      _source: 'edge-mock',
    };
  }

  return {
    quality: 'ok',
    skin_tone: 'Fair Cool',
    undertone: 'cool',
    undertone_label: 'Cool Rosy',
    undertone_hex: '#D4B8B8',
    headline: 'Clear, Rosy & Polished',
    description:
      'Your cool undertone thrives with crisp jewel tones and silver light.',
    what_it_means: [
      'Silver and white gold will brighten your complexion',
      'Mustard and orange can clash with your cool base',
      'Pair charcoal or soft grey with one jewel accent',
    ],
    season_palette: 'Cool Winter',
    season_detail: 'Winter — Clear & Cool',
    palette_description:
      'A cool winter palette of jewel tones, icy neutrals, and crisp contrast.',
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
      name: 'Silver',
      reason: 'Cool silver brightens a rosy cool undertone.',
    },
    second_metal: {
      name: 'White Gold',
      reason: 'A refined cool metal that stays polished day to night.',
    },
    stone_matches: [
      { name: 'Sapphire', hex: '#2F4C8A' },
      { name: 'Amethyst', hex: '#6B3FA0' },
      { name: 'Diamond', hex: '#F5F5F5' },
      { name: 'Moonstone', hex: '#D8E2EC' },
      { name: 'Pearl', hex: '#F3E9DC' },
    ],
    _source: 'edge-mock',
  };
}
