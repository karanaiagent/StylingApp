import { COLOR_HEX, type WardrobeItem } from '@/lib/wardrobe-items';
import { localDateKey } from '@/data/mock-looks';

export type ReportColorShare = {
  name: string;
  hex: string;
  pct: number;
};

export type ReportWornItem = {
  id: string;
  label: string;
  imageUri: string;
  timesWorn: number;
};

export type ReportUnusedItem = {
  id: string;
  label: string;
  imageUri: string;
};

export type WeeklyReport = {
  id: string;
  weekStart: string; // YYYY-MM-DD (Monday)
  weekEnd: string; // YYYY-MM-DD (Sunday)
  looksCreated: number;
  itemsAdded: number;
  daysLogged: number;
  wearMatchPct: number;
  matchedDays: number;
  suggestedDays: number;
  topColors: ReportColorShare[];
  mostWorn: ReportWornItem[];
  unusedItems: ReportUnusedItem[];
  insights: string[];
  createdAt: string;
};

export type OutfitLogLike = {
  date: string;
  matched: boolean;
  detectedItems?: { id?: string; label?: string; name?: string; color?: string }[];
};

export type RemixLookLike = {
  id: string;
  createdAt?: string;
};

function parseDateKey(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1);
}

export function toDateKey(date: Date) {
  return localDateKey(date);
}

/** Monday of the week containing `date` (local). */
export function weekStartFor(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0 Sun … 6 Sat
  const offset = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + offset);
  return d;
}

export function weekEndFor(start: Date) {
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return end;
}

export function formatWeekRange(startKey: string, endKey: string) {
  const start = parseDateKey(startKey);
  const end = parseDateKey(endKey);
  const left = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
    return `${left} – ${end.getDate()}`;
  }
  const right = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${left} – ${right}`;
}

export function reportIdForWeek(weekStartKey: string) {
  return `wr-${weekStartKey}`;
}

export function isEmptyWeeklyReport(report: WeeklyReport | null | undefined) {
  if (!report) return true;
  return (
    report.daysLogged === 0 &&
    report.looksCreated === 0 &&
    report.itemsAdded === 0 &&
    report.mostWorn.length === 0 &&
    report.wearMatchPct === 0
  );
}

function titleCase(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function daysBetweenInclusive(startKey: string, endKey: string) {
  const keys: string[] = [];
  const cursor = parseDateKey(startKey);
  const end = parseDateKey(endKey);
  while (cursor <= end) {
    keys.push(toDateKey(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return keys;
}

function honestInsights(input: {
  daysLogged: number;
  looksCreated: number;
  itemsAdded: number;
  topColor?: string;
  matchPct: number;
}) {
  if (input.daysLogged === 0 && input.looksCreated === 0 && input.itemsAdded === 0) {
    return [] as string[];
  }

  const insights: string[] = [];
  if (input.daysLogged > 0) {
    insights.push(
      input.topColor
        ? `You reached for ${input.topColor} across your logged days this week.`
        : `You logged ${input.daysLogged} day${input.daysLogged === 1 ? '' : 's'} this week — keep the streak going.`,
    );
  } else {
    insights.push('No outfit logs yet this week. Upload what you wore to unlock colour and match insights.');
  }

  if (input.looksCreated > 0) {
    insights.push(
      `You created ${input.looksCreated} look${input.looksCreated === 1 ? '' : 's'} this week. Keep remixing underworn pieces.`,
    );
  } else if (input.itemsAdded > 0) {
    insights.push(
      `You added ${input.itemsAdded} item${input.itemsAdded === 1 ? '' : 's'} to your wardrobe — remix them in Looks.`,
    );
  }

  if (input.daysLogged > 0) {
    insights.push(
      input.matchPct >= 50
        ? `You matched ${input.matchPct}% of suggested looks — your instincts are locking in.`
        : `Try one suggested look mid-week to lift your match rate.`,
    );
  }

  return insights.slice(0, 3);
}

/**
 * Build a weekly report from local journal + wardrobe activity only.
 * Empty weeks stay empty — no invented demo percentages.
 */
export function buildWeeklyReport(args: {
  weekStart: Date;
  logs: OutfitLogLike[];
  looks: RemixLookLike[];
  items: WardrobeItem[];
  now?: Date;
}): WeeklyReport {
  const weekStart = new Date(args.weekStart);
  weekStart.setHours(0, 0, 0, 0);
  const weekEnd = weekEndFor(weekStart);
  const startKey = toDateKey(weekStart);
  const endKey = toDateKey(weekEnd);
  const weekKeys = new Set(daysBetweenInclusive(startKey, endKey));
  const now = args.now ?? new Date();
  const weekEndMs = weekEnd.getTime() + 86400000 - 1;

  const logsInWeek = args.logs.filter((log) => weekKeys.has(log.date));
  const daysLogged = new Set(logsInWeek.map((l) => l.date)).size;
  const matchedDays = logsInWeek.filter((l) => l.matched).length;
  // Only count days that actually had a suggestion comparison.
  const suggestedDays = logsInWeek.length;
  const wearMatchPct =
    suggestedDays > 0 ? Math.round((matchedDays / suggestedDays) * 100) : 0;

  // Real timestamps only — never invent “all remixes happened this week.”
  const looksCreated = args.looks.filter((look) => {
    if (!look.createdAt) return false;
    const t = new Date(look.createdAt).getTime();
    return t >= weekStart.getTime() && t <= weekEndMs;
  }).length;

  const itemsAdded = args.items.filter((item) => {
    const t = new Date(item.addedAt).getTime();
    return t >= weekStart.getTime() && t <= weekEndMs;
  }).length;

  // Prefer colours from this week's logs; fall back to pieces that were actually worn.
  const colorCounts = new Map<string, { name: string; hex: string; count: number }>();
  let usedLogColors = false;
  for (const log of logsInWeek) {
    for (const detected of log.detectedItems ?? []) {
      const raw = (detected.color || '').toLowerCase().trim();
      if (!raw) continue;
      usedLogColors = true;
      const key = raw;
      const prev = colorCounts.get(key);
      if (prev) prev.count += 1;
      else {
        colorCounts.set(key, {
          name: titleCase(raw),
          hex: COLOR_HEX[raw as keyof typeof COLOR_HEX] ?? '#C4A574',
          count: 1,
        });
      }
    }
  }

  if (!usedLogColors) {
    for (const item of args.items) {
      if (item.wornCount <= 0) continue;
      const key = item.color;
      const prev = colorCounts.get(key);
      if (prev) prev.count += item.wornCount;
      else {
        colorCounts.set(key, {
          name: titleCase(item.color),
          hex: COLOR_HEX[item.color] ?? '#C4A574',
          count: item.wornCount,
        });
      }
    }
  }

  const colorTotal = Array.from(colorCounts.values()).reduce((sum, c) => sum + c.count, 0);
  let topColors: ReportColorShare[] = colorTotal
    ? Array.from(colorCounts.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 5)
        .map((c) => ({
          name: c.name,
          hex: c.hex,
          pct: Math.round((c.count / colorTotal) * 100),
        }))
    : [];

  if (topColors.length) {
    const sum = topColors.reduce((s, c) => s + c.pct, 0);
    if (sum !== 100) {
      topColors = topColors.map((c, i) =>
        i === 0 ? { ...c, pct: Math.max(1, c.pct + (100 - sum)) } : c,
      );
    }
  }

  const mostWorn: ReportWornItem[] = [...args.items]
    .sort((a, b) => b.wornCount - a.wornCount || b.addedAt.localeCompare(a.addedAt))
    .filter((item) => item.wornCount > 0)
    .slice(0, 3)
    .map((item) => ({
      id: item.id,
      label: item.label,
      imageUri: item.imageUri,
      timesWorn: item.wornCount,
    }));

  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  const unusedItems: ReportUnusedItem[] = args.items
    .filter((item) => {
      const age = now.getTime() - new Date(item.addedAt).getTime();
      return age >= thirtyDaysMs && item.wornCount === 0;
    })
    .slice(0, 6)
    .map((item) => ({
      id: item.id,
      label: item.label,
      imageUri: item.imageUri,
    }));

  return {
    id: reportIdForWeek(startKey),
    weekStart: startKey,
    weekEnd: endKey,
    looksCreated,
    itemsAdded,
    daysLogged,
    wearMatchPct,
    matchedDays,
    suggestedDays,
    topColors,
    mostWorn,
    unusedItems,
    insights: honestInsights({
      daysLogged,
      looksCreated,
      itemsAdded,
      topColor: topColors[0]?.name.toLowerCase(),
      matchPct: wearMatchPct,
    }),
    createdAt: now.toISOString(),
  };
}

/** Current week + previous completed weeks. */
export function previousWeekStarts(count: number, from = new Date()) {
  const starts: Date[] = [];
  let cursor = weekStartFor(from);
  for (let i = 0; i < count; i += 1) {
    starts.push(new Date(cursor));
    cursor = new Date(cursor);
    cursor.setDate(cursor.getDate() - 7);
  }
  return starts;
}
