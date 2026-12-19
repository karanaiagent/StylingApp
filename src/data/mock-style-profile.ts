export type ColorChip = {
  name: string;
  hex: string;
  group: 'rich_warm' | 'soft_neutral';
};

export type MetalMatch = {
  name: string;
  reason: string;
};

export type StoneMatch = {
  name: string;
  hex: string;
};

export type MeasuredSkinBlock = {
  skin_hex: string;
  hair_hex: string;
  eye_hex: string;
  L: number;
  a: number;
  b: number;
  ita: number;
  hue: number;
  chroma: number;
  contrast: number;
};

export type SkinAnalysisResult = {
  quality: 'ok' | 'retake';
  retake_reason?: string;
  skin_tone: string;
  undertone: 'warm' | 'cool' | 'neutral' | 'olive';
  undertone_label: string;
  undertone_hex: string;
  headline: string;
  description: string;
  what_it_means: string[];
  season_palette: string;
  season_detail: string;
  palette_description: string;
  best_colors: ColorChip[];
  avoid_colors: { name: string; hex: string }[];
  best_metal: MetalMatch;
  second_metal: MetalMatch;
  stone_matches: StoneMatch[];
  /** Present from scan_version 2+ (measure → classify pipeline). */
  measured?: MeasuredSkinBlock;
  confidence?: number;
  scan_version?: number;
  /** Echoed from analyze-skin response for __DEV__ debug (e.g. gemini). */
  provider?: string;
};

/**
 * Legacy sample payload for non-scan demos only.
 * The face-scan flow must never use this — real results come from analyze-skin.
 */
export const MOCK_SKIN_ANALYSIS: SkinAnalysisResult = {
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
};

export const BODY_SHAPES = [
  {
    id: 'hourglass',
    label: 'Hourglass',
    tip: 'Balanced bust and hips with a defined waist.',
  },
  {
    id: 'triangle',
    label: 'Triangle',
    tip: 'Hips wider than shoulders; add volume up top.',
  },
  {
    id: 'round',
    label: 'Round',
    tip: 'Fuller midsection; elongate with vertical lines.',
  },
  {
    id: 'rectangle',
    label: 'Rectangle',
    tip: 'Straighter silhouette; create shape at the waist.',
  },
  {
    id: 'inverted_triangle',
    label: 'Inverted Triangle',
    tip: 'Broader shoulders; balance with volume below.',
  },
] as const;

export const DRESS_CODES = [
  {
    id: 'corporate',
    title: 'Corporate / Office',
    description: 'Structured tailoring, classic professional wear',
    icon: 'briefcase-outline' as const,
  },
  {
    id: 'casual',
    title: 'Casual / WFH',
    description: 'Comfortable, clean, easily put-together looks',
    icon: 'home-outline' as const,
  },
  {
    id: 'creative',
    title: 'Creative / Freelance',
    description: 'Expressive, trendy, or smart-casual mixes',
    icon: 'color-palette-outline' as const,
  },
  {
    id: 'student',
    title: 'Student',
    description: 'Functional, casual, and cost-conscious basics',
    icon: 'school-outline' as const,
  },
  {
    id: 'active',
    title: 'Active / On-the-go',
    description: 'Performance fabrics, sporty utility, comfort',
    icon: 'walk-outline' as const,
  },
] as const;

export const STYLE_PERSONALITIES = [
  { id: 'classic', label: 'Classic', image: require('@/assets/images/styles/classic.jpg') },
  { id: 'minimalist', label: 'Minimalist', image: require('@/assets/images/styles/minimalist.jpg') },
  { id: 'trendy', label: 'Trendy', image: require('@/assets/images/styles/trendy.jpg') },
  { id: 'bohemian', label: 'Bohemian', image: require('@/assets/images/styles/bohemian.jpg') },
  { id: 'streetwear', label: 'Streetwear', image: require('@/assets/images/styles/streetwear.jpg') },
  { id: 'elegant', label: 'Elegant', image: require('@/assets/images/styles/elegant.jpg') },
  { id: 'sporty', label: 'Sporty', image: require('@/assets/images/styles/sporty.jpg') },
  { id: 'romantic', label: 'Romantic', image: require('@/assets/images/styles/romantic.jpg') },
] as const;

export { CITY_SUGGESTIONS, searchCities, type CityOption } from '@/data/cities';

export function deriveStyleArchetype(vibes: string[]): string {
  if (vibes.includes('classic') && vibes.includes('romantic')) {
    return 'Classic with Romantic accents';
  }
  if (vibes.includes('minimalist')) return 'Refined Minimalist';
  if (vibes.includes('streetwear')) return 'Modern Street Classic';
  if (vibes.includes('bohemian')) return 'Earthy Bohemian';
  if (vibes.length) {
    const first = vibes[0]!;
    return `${first.charAt(0).toUpperCase()}${first.slice(1)} Inspired`;
  }
  return 'Balanced Everyday';
}
