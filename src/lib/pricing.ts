import type { Market } from '@/lib/shop-offers';

/** Display currency for a market — shared by Shop, Wishlist, and Subscription. */
export function currencyForMarket(market: Market): string {
  switch (market) {
    case 'IN':
      return 'INR';
    case 'UK':
      return 'GBP';
    case 'EU':
      return 'EUR';
    default:
      return 'USD';
  }
}

export function localeForMarket(market: Market): string {
  switch (market) {
    case 'IN':
      return 'en-IN';
    case 'UK':
      return 'en-GB';
    case 'EU':
      return 'en-IE';
    case 'US':
      return 'en-US';
    default:
      return 'en';
  }
}

/** Format a money amount for the given ISO currency code. */
export function formatMoney(
  amount: number,
  currency: string,
  market?: Market,
): string {
  const locale = market ? localeForMarket(market) : undefined;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: currency === 'INR' ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

/**
 * Indicative Pro list prices by market (UI only until RevenueCat / store IAP).
 * Final charge always comes from App Store / Play Store.
 */
const PRO_LIST_PRICES: Record<
  Market,
  { monthly: number; yearly: number; currency: string }
> = {
  IN: { monthly: 399, yearly: 2999, currency: 'INR' },
  US: { monthly: 4.99, yearly: 39.99, currency: 'USD' },
  UK: { monthly: 4.99, yearly: 39.99, currency: 'GBP' },
  EU: { monthly: 4.99, yearly: 39.99, currency: 'EUR' },
  GLOBAL: { monthly: 4.99, yearly: 39.99, currency: 'USD' },
};

export type ProPlanPrices = {
  market: Market;
  currency: string;
  monthly: number;
  yearly: number;
  monthlyLabel: string;
  yearlyLabel: string;
  disclaimer: string;
};

export function getProPlanPrices(market: Market): ProPlanPrices {
  const row = PRO_LIST_PRICES[market];
  const disclaimer =
    market === 'GLOBAL'
      ? 'Indicative USD pricing. Final price varies by store and region.'
      : `Shown for ${marketLabelShort(market)}. Final price is set by the App Store / Google Play.`;

  return {
    market,
    currency: row.currency,
    monthly: row.monthly,
    yearly: row.yearly,
    monthlyLabel: formatMoney(row.monthly, row.currency, market),
    yearlyLabel: formatMoney(row.yearly, row.currency, market),
    disclaimer,
  };
}

function marketLabelShort(market: Market) {
  switch (market) {
    case 'IN':
      return 'India';
    case 'UK':
      return 'the UK';
    case 'EU':
      return 'Europe';
    case 'US':
      return 'the US';
    default:
      return 'your region';
  }
}
