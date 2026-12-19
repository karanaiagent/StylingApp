import type { ImageSourcePropType } from 'react-native';

export type WardrobeCategory =
  | 'top'
  | 'bottom'
  | 'outerwear'
  | 'dress'
  | 'shoes'
  | 'bag'
  | 'jewellery'
  | 'active';

export type WardrobeItem = {
  id: string;
  name: string;
  category: WardrobeCategory;
  colors: string[];
  image: ImageSourcePropType;
};

export type LookSlots = {
  outfit: string[];
  bag?: string;
  shoes?: string;
  jewellery?: string;
};

export type LookSource = 'daily' | 'alternate' | 'occasion';
export type LookStatus = 'suggested' | 'worn';

export type CoverKey =
  | 'daily'
  | 'alternate'
  | 'interview'
  | 'date'
  | 'wedding'
  | 'evening'
  | 'gym'
  | 'presentation'
  | 'travel';

export type DailyLook = {
  id: string;
  seedId: string;
  title: string;
  occasion: string | null;
  occasionId: string | null;
  itemIds: string[];
  slots: LookSlots;
  /** When set, Today Look uses the user's closet images instead of DEMO_WARDROBE. */
  liveItems?: WardrobeItem[];
  /** Single full outfit photo from the user's wardrobe (preferred hero). */
  heroImageUri?: string;
  /** Source remix look id when built from the user's Looks feed. */
  remixId?: string;
  /**
   * `outfit` = one wardrobe photo.
   * `remix` = exact piece collage from Looks → Wear Today (must stay identical).
   */
  displayMode?: 'outfit' | 'remix';
  colorAccent: string[];
  stylingTip: string;
  advice: string;
  reason: string;
  coverKey: CoverKey;
  weather: {
    tempF: number | null;
    condition: string;
  };
  source: LookSource;
  status: LookStatus;
  date: string;
  createdAt: string;
};

export type OccasionOption = {
  id: string;
  label: string;
  icon:
    | 'briefcase-outline'
    | 'heart-outline'
    | 'flower-outline'
    | 'wine-outline'
    | 'barbell-outline'
    | 'desktop-outline'
    | 'airplane-outline'
    | 'ellipsis-horizontal';
};

export const BASIC_DAILY_LIMIT = 3;

export const OCCASION_OPTIONS: OccasionOption[] = [
  { id: 'job_interview', label: 'Job Interview', icon: 'briefcase-outline' },
  { id: 'first_date', label: 'First Date', icon: 'heart-outline' },
  { id: 'wedding_guest', label: 'Wedding Guest', icon: 'flower-outline' },
  { id: 'girls_night', label: "Girls' Night", icon: 'wine-outline' },
  { id: 'gym', label: 'Gym', icon: 'barbell-outline' },
  { id: 'work_presentation', label: 'Work Presentation', icon: 'desktop-outline' },
  { id: 'travel', label: 'Travel', icon: 'airplane-outline' },
  { id: 'other', label: 'Other...', icon: 'ellipsis-horizontal' },
];

export const COVER_IMAGES: Record<CoverKey, ImageSourcePropType> = {
  daily: require('@/assets/images/look/hero-daily.jpg'),
  alternate: require('@/assets/images/look/hero-alternate.jpg'),
  interview: require('@/assets/images/look/hero-interview.jpg'),
  date: require('@/assets/images/look/hero-date.jpg'),
  wedding: require('@/assets/images/look/hero-wedding.jpg'),
  evening: require('@/assets/images/look/hero-evening.jpg'),
  gym: require('@/assets/images/look/hero-gym.jpg'),
  presentation: require('@/assets/images/look/hero-presentation.jpg'),
  travel: require('@/assets/images/look/hero-travel.jpg'),
};

/** Women's wardrobe only — elegant neutrals for StyleMuse. */
export const DEMO_WARDROBE: WardrobeItem[] = [
  {
    id: 'w-blouse',
    name: 'Ivory Silk Blouse',
    category: 'top',
    colors: ['#F7F4F1'],
    image: require('@/assets/images/look/w-blouse.jpg'),
  },
  {
    id: 'w-knit',
    name: 'Cream Knit Top',
    category: 'top',
    colors: ['#F3EEE7'],
    image: require('@/assets/images/look/w-knit.jpg'),
  },
  {
    id: 'w-camisole',
    name: 'Black Silk Camisole',
    category: 'top',
    colors: ['#1C1917'],
    image: require('@/assets/images/look/w-camisole.jpg'),
  },
  {
    id: 'w-blazer',
    name: 'Camel Tailored Blazer',
    category: 'outerwear',
    colors: ['#C4B09A'],
    image: require('@/assets/images/look/w-blazer.jpg'),
  },
  {
    id: 'w-hoodie',
    name: 'Cream Soft Hoodie',
    category: 'outerwear',
    colors: ['#EDE6DC'],
    image: require('@/assets/images/look/w-hoodie.jpg'),
  },
  {
    id: 'w-trousers',
    name: 'Charcoal Wide Trousers',
    category: 'bottom',
    colors: ['#3A342F'],
    image: require('@/assets/images/look/w-trousers.jpg'),
  },
  {
    id: 'w-camel-pants',
    name: 'Camel Wide Pants',
    category: 'bottom',
    colors: ['#C2A888'],
    image: require('@/assets/images/look/w-camel-pants.jpg'),
  },
  {
    id: 'w-leggings',
    name: 'Taupe Sculpt Leggings',
    category: 'active',
    colors: ['#8C7B6B'],
    image: require('@/assets/images/look/w-leggings.jpg'),
  },
  {
    id: 'w-dress',
    name: 'Champagne Midi Dress',
    category: 'dress',
    colors: ['#E8D5BF'],
    image: require('@/assets/images/look/w-dress.jpg'),
  },
  {
    id: 'w-bag',
    name: 'Cognac Shoulder Bag',
    category: 'bag',
    colors: ['#A67C52'],
    image: require('@/assets/images/look/w-bag.jpg'),
  },
  {
    id: 'w-tote',
    name: 'Espresso Tote',
    category: 'bag',
    colors: ['#4A3428'],
    image: require('@/assets/images/look/w-tote.jpg'),
  },
  {
    id: 'w-clutch',
    name: 'Pearl Clutch',
    category: 'bag',
    colors: ['#F5F0E6'],
    image: require('@/assets/images/look/w-clutch.jpg'),
  },
  {
    id: 'w-heels',
    name: 'Nude Strappy Heels',
    category: 'shoes',
    colors: ['#D2B48C'],
    image: require('@/assets/images/look/w-heels.jpg'),
  },
  {
    id: 'w-pumps',
    name: 'Nude Pointed Pumps',
    category: 'shoes',
    colors: ['#C9B29A'],
    image: require('@/assets/images/look/w-pumps.jpg'),
  },
  {
    id: 'w-loafers',
    name: 'Soft Tan Loafers',
    category: 'shoes',
    colors: ['#B08968'],
    image: require('@/assets/images/look/w-loafers.jpg'),
  },
  {
    id: 'w-sneakers',
    name: 'Ivory Leather Sneakers',
    category: 'shoes',
    colors: ['#F7F4F1'],
    image: require('@/assets/images/look/w-sneakers.jpg'),
  },
  {
    id: 'w-scarf',
    name: 'Silk Neutral Scarf',
    category: 'jewellery',
    colors: ['#C4A574'],
    image: require('@/assets/images/look/w-scarf.jpg'),
  },
  {
    id: 'w-gold',
    name: 'Warm Gold Hoops',
    category: 'jewellery',
    colors: ['#C4A574'],
    image: require('@/assets/images/look/w-gold.jpg'),
  },
];

export const WARDROBE_BY_ID = Object.fromEntries(
  DEMO_WARDROBE.map((item) => [item.id, item]),
) as Record<string, WardrobeItem>;

type LookSeed = {
  id: string;
  title: string;
  occasion: string | null;
  occasionId: string | null;
  slots: LookSlots;
  colorAccent: string[];
  stylingTip: string;
  advice: string;
  reason: string;
  coverKey: CoverKey;
  source: LookSource;
};

const LOOK_SEEDS: LookSeed[] = [
  {
    id: 'look-daily-elegant',
    title: 'Quiet Luxury',
    occasion: null,
    occasionId: null,
    slots: {
      outfit: ['w-knit', 'w-blazer', 'w-trousers'],
      bag: 'w-bag',
      shoes: 'w-sneakers',
      jewellery: 'w-gold',
    },
    colorAccent: ['#F3EEE7', '#C4B09A', '#A67C52', '#3A342F'],
    stylingTip: 'Let the camel blazer frame soft neutrals — polish without effort.',
    advice: 'Same wardrobe, softer silhouette. Elevated everyday ease.',
    reason: 'Warm neutrals that flatter a feminine autumn palette.',
    coverKey: 'daily',
    source: 'daily',
  },
  {
    id: 'look-alternate-soft',
    title: 'Soft Tailored',
    occasion: null,
    occasionId: null,
    slots: {
      outfit: ['w-blouse', 'w-camel-pants'],
      bag: 'w-tote',
      shoes: 'w-loafers',
      jewellery: 'w-gold',
    },
    colorAccent: ['#F7F4F1', '#C2A888', '#4A3428', '#C4A574'],
    stylingTip: 'Tuck the blouse and add gold hoops for quiet polish.',
    advice: 'Same vibe, different feel. Polished and modern.',
    reason: 'A lighter, cleaner alternate for the same day.',
    coverKey: 'alternate',
    source: 'alternate',
  },
  {
    id: 'look-interview',
    title: 'Interview Poise',
    occasion: 'Job Interview',
    occasionId: 'job_interview',
    slots: {
      outfit: ['w-blouse', 'w-blazer', 'w-trousers'],
      bag: 'w-bag',
      shoes: 'w-pumps',
      jewellery: 'w-gold',
    },
    colorAccent: ['#F7F4F1', '#C4B09A', '#3A342F', '#C9B29A'],
    stylingTip: 'Keep jewellery minimal — one warm gold accent reads confident.',
    advice: 'Clean lines that feel collected, never stiff.',
    reason: 'Structured camel and ivory for a composed first impression.',
    coverKey: 'interview',
    source: 'occasion',
  },
  {
    id: 'look-date',
    title: 'Date Soft',
    occasion: 'First Date',
    occasionId: 'first_date',
    slots: {
      outfit: ['w-camisole', 'w-camel-pants'],
      bag: 'w-clutch',
      shoes: 'w-heels',
      jewellery: 'w-gold',
    },
    colorAccent: ['#E8D5BF', '#C2A888', '#D2B48C', '#C4A574'],
    stylingTip: 'Swap structure for satin and let the heels soften the neutrals.',
    advice: 'Romantic ease with your warm palette intact.',
    reason: 'Softer fabrics and a dressier shoe for evening light.',
    coverKey: 'date',
    source: 'occasion',
  },
  {
    id: 'look-wedding',
    title: 'Guest Glow',
    occasion: 'Wedding Guest',
    occasionId: 'wedding_guest',
    slots: {
      outfit: ['w-dress'],
      bag: 'w-clutch',
      shoes: 'w-heels',
      jewellery: 'w-gold',
    },
    colorAccent: ['#E8D5BF', '#F5F0E6', '#D2B48C', '#C4A574'],
    stylingTip: 'Champagne silk with pearl and gold — celebratory, never loud.',
    advice: 'One refined dress does the work; accessories stay delicate.',
    reason: 'A feminine midi that photographs beautifully in warm light.',
    coverKey: 'wedding',
    source: 'occasion',
  },
  {
    id: 'look-girls-night',
    title: 'Evening Ease',
    occasion: "Girls' Night",
    occasionId: 'girls_night',
    slots: {
      outfit: ['w-camisole', 'w-camel-pants'],
      bag: 'w-tote',
      shoes: 'w-heels',
      jewellery: 'w-gold',
    },
    colorAccent: ['#1C1917', '#C2A888', '#4A3428', '#C4A574'],
    stylingTip: 'Black silk against camel — add a bold gold cuff and go.',
    advice: 'Night energy without leaving your palette.',
    reason: 'Fewer layers, stronger contrast for after-dark plans.',
    coverKey: 'evening',
    source: 'occasion',
  },
  {
    id: 'look-gym',
    title: 'Sculpt Soft',
    occasion: 'Gym',
    occasionId: 'gym',
    slots: {
      outfit: ['w-leggings', 'w-hoodie'],
      bag: 'w-bag',
      shoes: 'w-sneakers',
    },
    colorAccent: ['#EDE6DC', '#8C7B6B', '#F7F4F1', '#C4B09A'],
    stylingTip: 'Monochrome taupe activewear keeps the gym look elevated.',
    advice: 'Performance pieces that still feel StyleMuse.',
    reason: 'Soft neutrals that move with you and still look intentional.',
    coverKey: 'gym',
    source: 'occasion',
  },
  {
    id: 'look-presentation',
    title: 'Boardroom Calm',
    occasion: 'Work Presentation',
    occasionId: 'work_presentation',
    slots: {
      outfit: ['w-blouse', 'w-blazer', 'w-trousers'],
      bag: 'w-tote',
      shoes: 'w-pumps',
      jewellery: 'w-gold',
    },
    colorAccent: ['#F7F4F1', '#C4B09A', '#3A342F', '#C9B29A'],
    stylingTip: 'Button the blazer for the opener, then soften as you speak.',
    advice: 'Authoritative, approachable, camera-ready neutrals.',
    reason: 'High-contrast ivory and charcoal under office light.',
    coverKey: 'presentation',
    source: 'occasion',
  },
  {
    id: 'look-travel',
    title: 'Travel Soft',
    occasion: 'Travel',
    occasionId: 'travel',
    slots: {
      outfit: ['w-knit', 'w-camel-pants'],
      bag: 'w-bag',
      shoes: 'w-loafers',
      jewellery: 'w-scarf',
    },
    colorAccent: ['#F3EEE7', '#C2A888', '#B08968', '#C4A574'],
    stylingTip: 'Knit + wide pants + loafers — comfort that still looks styled.',
    advice: 'Airport-to-dinner ready in one soft silhouette.',
    reason: 'Breathable layers with a silk scarf for polish on the move.',
    coverKey: 'travel',
    source: 'occasion',
  },
  {
    id: 'look-other',
    title: 'Everyday Grace',
    occasion: 'Other',
    occasionId: 'other',
    slots: {
      outfit: ['w-blouse', 'w-camel-pants'],
      bag: 'w-bag',
      shoes: 'w-loafers',
      jewellery: 'w-gold',
    },
    colorAccent: ['#F7F4F1', '#C2A888', '#A67C52', '#C4A574'],
    stylingTip: 'A versatile base you can dress up with heels or down with sneakers.',
    advice: 'Flexible elegance for whatever the day becomes.',
    reason: 'Balanced neutrals that adapt to an open calendar.',
    coverKey: 'alternate',
    source: 'occasion',
  },
];

export function localDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatLookDate(date = new Date()) {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function getCoverImage(coverKey: CoverKey | string | undefined | null) {
  if (coverKey && coverKey in COVER_IMAGES) {
    return COVER_IMAGES[coverKey as CoverKey];
  }
  return COVER_IMAGES.daily;
}

export function isValidLook(look: DailyLook | null | undefined): look is DailyLook {
  if (!look?.id) return false;
  // Pinned remix from Wear Today — collage pieces are the source of truth.
  if (look.displayMode === 'remix' && look.liveItems && look.liveItems.length >= 1) {
    return true;
  }
  // One real wardrobe photo is enough for Today's Look.
  if (look.heroImageUri) return true;
  if (look.liveItems && look.liveItems.length >= 1) return true;
  if (!Array.isArray(look.itemIds)) return false;
  // Legacy demo seeds
  return Boolean(look.coverKey && look.slots);
}

export function itemsForLook(look: DailyLook): WardrobeItem[] {
  if (look.liveItems?.length) return look.liveItems;
  return look.itemIds
    .map((id) => WARDROBE_BY_ID[id])
    .filter((item): item is WardrobeItem => Boolean(item));
}

export function slotItems(look: DailyLook, slot: keyof LookSlots): WardrobeItem[] {
  if (look.liveItems?.length) {
    const value = look.slots[slot];
    if (!value) return [];
    const ids = new Set(Array.isArray(value) ? value : [value]);
    return look.liveItems.filter((item) => ids.has(item.id));
  }
  const value = look.slots[slot];
  if (!value) return [];
  const ids = Array.isArray(value) ? value : [value];
  return ids.map((id) => WARDROBE_BY_ID[id]).filter((item): item is WardrobeItem => Boolean(item));
}

function materialize(seed: LookSeed, overrides?: Partial<DailyLook>): DailyLook {
  const itemIds = [
    ...seed.slots.outfit,
    seed.slots.bag,
    seed.slots.shoes,
    seed.slots.jewellery,
  ].filter((id): id is string => Boolean(id));

  return {
    id: seed.id,
    seedId: seed.id,
    title: seed.title,
    occasion: seed.occasion,
    occasionId: seed.occasionId,
    itemIds,
    slots: seed.slots,
    colorAccent: seed.colorAccent,
    stylingTip: seed.stylingTip,
    advice: seed.advice,
    reason: seed.reason,
    coverKey: seed.coverKey,
    weather: { tempF: null, condition: 'Weather unavailable' },
    source: seed.source,
    status: 'suggested',
    date: localDateKey(),
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

function resolveOccasionId(occasionLabel: string) {
  const byLabel = OCCASION_OPTIONS.find(
    (o) => o.label.toLowerCase() === occasionLabel.trim().toLowerCase(),
  );
  if (byLabel) return byLabel.id;
  const byId = OCCASION_OPTIONS.find((o) => o.id === occasionLabel);
  if (byId) return byId.id;
  return 'other';
}

export function pickDailyLook(excludeIds: string[] = []) {
  const daily = LOOK_SEEDS.filter((seed) => seed.source === 'daily');
  const available = daily.filter((seed) => !excludeIds.includes(seed.id));
  return materialize((available[0] ?? daily[0] ?? LOOK_SEEDS[0])!);
}

export function pickAlternateLook(excludeIds: string[] = []) {
  const alternates = LOOK_SEEDS.filter(
    (seed) => seed.source === 'alternate' || seed.source === 'daily',
  );
  const preferred = alternates.filter((seed) => !excludeIds.includes(seed.id));
  const seed =
    preferred.find((s) => s.source === 'alternate') ??
    preferred[0] ??
    LOOK_SEEDS.find((s) => s.source === 'alternate') ??
    LOOK_SEEDS[0]!;

  return materialize(seed, {
    id: `${seed.id}-alt-${Date.now()}`,
    seedId: seed.id,
    source: 'alternate',
    occasion: null,
    occasionId: null,
  });
}

export function pickOccasionLook(occasionLabel: string, excludeIds: string[] = []) {
  const occasionId = resolveOccasionId(occasionLabel);
  const option = OCCASION_OPTIONS.find((o) => o.id === occasionId);
  const label =
    occasionId === 'other' && occasionLabel.trim() && occasionLabel !== 'Other...'
      ? occasionLabel.trim()
      : (option?.label ?? 'Other');

  const match =
    LOOK_SEEDS.find((seed) => seed.occasionId === occasionId && !excludeIds.includes(seed.id)) ??
    LOOK_SEEDS.find((seed) => seed.occasionId === occasionId) ??
    LOOK_SEEDS.find((seed) => seed.occasionId === 'other') ??
    LOOK_SEEDS[0]!;

  return materialize(match, {
    id: `${match.id}-${Date.now()}`,
    seedId: match.id,
    occasion: label,
    occasionId,
    source: 'occasion',
    title: match.title,
  });
}
