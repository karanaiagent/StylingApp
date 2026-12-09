import type { PieceCategory } from '@/lib/outfit-analysis';
import { currencyForMarket as currencyCodeForMarket, formatMoney } from '@/lib/pricing';
import type { WardrobeGap } from '@/lib/wardrobe-gaps';

export type ShopOffer = {
  id: string;
  gapId: string;
  retailer: string;
  title: string;
  /** Always null until a real shopping API is wired — UI says "See price on site". */
  price: number | null;
  currency: string;
  url: string;
  imageUri?: string;
  sizeHint: string;
  description: string;
  /** Honest CTA, e.g. "Search on Myntra". */
  ctaLabel?: string;
  /** Clean query used for the retailer search URL. */
  searchQuery?: string;
};

export type Market = 'IN' | 'US' | 'UK' | 'EU' | 'GLOBAL';

type RetailerDef = {
  name: string;
  markets: Market[];
  ctaLabel: string;
  buildUrl: (query: string, market: Market) => string;
};

/** Search-query encoding — spaces as `+` (matches retailer search URLs). */
function encodeSearchQuery(query: string) {
  return encodeURIComponent(query.trim()).replace(/%20/g, '+');
}

const RETAILERS: RetailerDef[] = [
  {
    name: 'Amazon',
    markets: ['IN', 'US', 'UK', 'GLOBAL'],
    ctaLabel: 'Search on Amazon',
    buildUrl: (q, market) => {
      const term = encodeSearchQuery(q);
      if (market === 'IN') {
        return `https://www.amazon.in/s?k=${term}`;
      }
      if (market === 'UK') {
        return `https://www.amazon.co.uk/s?k=${term}`;
      }
      return `https://www.amazon.com/s?k=${term}`;
    },
  },
  {
    name: 'Myntra',
    markets: ['IN'],
    ctaLabel: 'Search on Myntra',
    buildUrl: (q) => `https://www.myntra.com/search?q=${encodeSearchQuery(q)}`,
  },
  {
    name: 'Ajio',
    markets: ['IN'],
    ctaLabel: 'Search on Ajio',
    buildUrl: (q) => `https://www.ajio.com/search/?text=${encodeSearchQuery(q)}`,
  },
  {
    name: 'Flipkart',
    markets: ['IN'],
    ctaLabel: 'Search on Flipkart',
    buildUrl: (q) => `https://www.flipkart.com/search?q=${encodeSearchQuery(q)}`,
  },
  {
    name: 'Nykaa Fashion',
    markets: ['IN'],
    ctaLabel: 'Search on Nykaa',
    // `/search?q=` 503s — live search uses catalogsearch/result.
    buildUrl: (q) => {
      const term = encodeSearchQuery(q);
      return `https://www.nykaafashion.com/catalogsearch/result/?q=${term}&searchType=ManualSearch&internalSearchTerm=${term}&typedSearchTerm=${term}`;
    },
  },
  {
    name: 'ASOS',
    markets: ['US', 'UK', 'EU', 'GLOBAL'],
    ctaLabel: 'Search on ASOS',
    buildUrl: (q, market) => {
      const term = encodeSearchQuery(q);
      return market === 'UK' || market === 'EU'
        ? `https://www.asos.com/search/?q=${term}`
        : `https://www.asos.com/us/search/?q=${term}`;
    },
  },
  {
    name: 'ZARA',
    markets: ['IN', 'US', 'UK', 'EU', 'GLOBAL'],
    ctaLabel: 'Search on ZARA',
    buildUrl: (q, market) => {
      const term = encodeSearchQuery(q);
      if (market === 'IN') {
        return `https://www.zara.com/in/en/search?searchTerm=${term}&section=WOMAN`;
      }
      if (market === 'UK') {
        return `https://www.zara.com/uk/en/search?searchTerm=${term}&section=WOMAN`;
      }
      if (market === 'EU') {
        return `https://www.zara.com/es/en/search?searchTerm=${term}&section=WOMAN`;
      }
      return `https://www.zara.com/us/en/search?searchTerm=${term}&section=WOMAN`;
    },
  },
  {
    name: 'H&M',
    markets: ['IN', 'US', 'UK', 'EU', 'GLOBAL'],
    ctaLabel: 'Search on H&M',
    buildUrl: (q, market) => {
      const term = encodeSearchQuery(q);
      if (market === 'IN') {
        return `https://www2.hm.com/en_in/search-results.html?q=${term}`;
      }
      if (market === 'UK') {
        return `https://www2.hm.com/en_gb/search-results.html?q=${term}`;
      }
      if (market === 'EU') {
        return `https://www2.hm.com/en_eu/search-results.html?q=${term}`;
      }
      return `https://www2.hm.com/en_us/search-results.html?q=${term}`;
    },
  },
  {
    name: 'Mango',
    markets: ['US', 'UK', 'EU', 'GLOBAL'],
    ctaLabel: 'Search on Mango',
    buildUrl: (q) => `https://shop.mango.com/us/en/search?q=${encodeSearchQuery(q)}`,
  },
  {
    name: 'Nordstrom',
    markets: ['US'],
    ctaLabel: 'Search on Nordstrom',
    buildUrl: (q) => `https://www.nordstrom.com/sr?keyword=${encodeSearchQuery(q)}`,
  },
];

/** One short category noun — avoids stuffing "women top blouse shirt" into every query. */
const CATEGORY_NOUN: Record<PieceCategory, string> = {
  top: 'top',
  bottom: 'trousers',
  outerwear: 'blazer',
  dress: 'dress',
  shoes: 'shoes',
  bag: 'handbag',
  jewellery: 'jewellery',
};

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function marketFromLocale(): Market | null {
  try {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale || '';
    const region = locale.split(/[-_]/)[1]?.toUpperCase();
    if (region === 'IN') return 'IN';
    if (region === 'GB' || region === 'UK') return 'UK';
    if (region === 'US' || region === 'CA') return 'US';
    if (
      region &&
      ['DE', 'FR', 'IT', 'ES', 'NL', 'BE', 'AT', 'IE', 'PT', 'SE', 'DK', 'FI', 'PL'].includes(
        region,
      )
    ) {
      return 'EU';
    }

    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') return 'IN';
    if (tz === 'Europe/London') return 'UK';
    if (tz.startsWith('America/')) return 'US';
    if (tz.startsWith('Europe/')) return 'EU';
  } catch {
    // ignore
  }
  return null;
}

/** Prefer onboarding city, then device locale/timezone — never force India for everyone. */
export function detectMarket(city?: string | null): Market {
  const place = (city ?? '').toLowerCase();
  if (
    /india|mumbai|delhi|bengaluru|bangalore|hyderabad|chennai|pune|kolkata|ahmedabad|jaipur|lucknow|noida|gurgaon|gurugram/.test(
      place,
    )
  ) {
    return 'IN';
  }
  if (/uk|united kingdom|london|manchester|birmingham|edinburgh|glasgow/.test(place)) {
    return 'UK';
  }
  if (/paris|berlin|madrid|rome|amsterdam|milan|europe|germany|france|spain|italy/.test(place)) {
    return 'EU';
  }
  if (
    /usa|united states|new york|los angeles|chicago|seattle|austin|san francisco|toronto|canada/.test(
      place,
    )
  ) {
    return 'US';
  }

  return marketFromLocale() ?? 'GLOBAL';
}

function currencyForMarket(market: Market) {
  return currencyCodeForMarket(market);
}

export function marketLabel(market: Market) {
  switch (market) {
    case 'IN':
      return 'India';
    case 'UK':
      return 'United Kingdom';
    case 'EU':
      return 'Europe';
    case 'US':
      return 'United States';
    default:
      return 'International';
  }
}

/**
 * Clean retailer search query — no duplicated colour words.
 * Example: Camel + "Camel Tailored Blazer" → "women camel tailored blazer"
 */
export function buildGapSearchQuery(gap: WardrobeGap) {
  const color = gap.colorName.trim();
  let label = gap.name.trim();
  if (color) {
    label = label.replace(new RegExp(`^${escapeRegExp(color)}\\s+`, 'i'), '').trim();
  }

  const noun = CATEGORY_NOUN[gap.category] ?? gap.category;
  const raw = ['women', color, label, noun]
    .join(' ')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const seen = new Set<string>();
  const tokens: string[] = [];
  for (const token of raw.split(' ')) {
    if (!token || seen.has(token)) continue;
    seen.add(token);
    tokens.push(token);
  }
  return tokens.join(' ');
}

/**
 * Build retailer **search** offers for a wardrobe gap (not exact product SKUs).
 * Live prices need a shopping API later.
 */
export function buildShopOffers(
  gap: WardrobeGap,
  opts?: { city?: string | null; imageUri?: string; limit?: number; market?: Market },
): ShopOffer[] {
  const market = opts?.market ?? detectMarket(opts?.city);
  const query = buildGapSearchQuery(gap);
  const currency = currencyForMarket(market);
  const limit = opts?.limit ?? 8;

  const preferred = RETAILERS.filter((retailer) => retailer.markets.includes(market));
  const fallback = RETAILERS.filter((retailer) => !retailer.markets.includes(market));
  // Prefer region matches; only fill with global fallbacks if short.
  const ordered = (
    preferred.length >= 3 ? preferred : [...preferred, ...fallback]
  ).slice(0, limit);

  return ordered.map((retailer) => ({
    id: `${gap.id}-${retailer.name.toLowerCase().replace(/\s+/g, '-')}`,
    gapId: gap.id,
    retailer: retailer.name,
    title: `${gap.colorName} ${gap.name.replace(new RegExp(`^${escapeRegExp(gap.colorName)}\\s+`, 'i'), '')}`.trim(),
    price: null,
    currency,
    url: retailer.buildUrl(query, market),
    imageUri: opts?.imageUri,
    sizeHint: 'Check size on site',
    description: `Search results for “${query}” on ${retailer.name} — not an exact product match.`,
    ctaLabel: retailer.ctaLabel,
    searchQuery: query,
  }));
}

export function formatOfferPrice(offer: Pick<ShopOffer, 'price' | 'currency'>) {
  if (offer.price == null) return 'Compare price on site';
  return formatMoney(offer.price, offer.currency);
}
