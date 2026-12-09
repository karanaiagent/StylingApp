/**
 * Self-contained remix quality check (no TS path aliases — Windows path-safe).
 * Mirrors src/lib/outfit-analysis.ts + src/lib/remix-engine.ts contracts.
 */

const REMIX_LOOK_COUNT = 25;
const COLORS = ['camel', 'ivory', 'taupe', 'cream', 'black', 'navy', 'charcoal', 'gold'];
const CORE_CATEGORIES = ['top', 'bottom', 'outerwear', 'dress'];

const NEUTRAL_MATCH = {
  camel: ['camel', 'ivory', 'taupe', 'cream', 'black', 'charcoal', 'gold'],
  ivory: ['ivory', 'camel', 'taupe', 'cream', 'navy', 'black', 'gold'],
  black: ['black', 'ivory', 'camel', 'charcoal', 'gold', 'taupe', 'navy'],
  taupe: ['taupe', 'camel', 'ivory', 'cream', 'charcoal', 'black'],
  cream: ['cream', 'ivory', 'camel', 'taupe', 'gold'],
  navy: ['navy', 'ivory', 'cream', 'camel', 'gold', 'black'],
  charcoal: ['charcoal', 'ivory', 'black', 'taupe', 'camel'],
  gold: ['gold', 'ivory', 'camel', 'black', 'cream', 'taupe'],
};

const STYLE_COMPAT = {
  formal: ['formal', 'smart', 'evening'],
  smart: ['smart', 'formal', 'casual', 'evening'],
  casual: ['casual', 'smart', 'formal'],
  evening: ['evening', 'smart', 'formal'],
};

const OCCASION_CATEGORY_FIT = {
  Work: { outerwear: 1, top: 1, bottom: 1, shoes: 0.85, bag: 0.8, jewellery: 0.55, dress: 0.5 },
  Date: { dress: 1, top: 0.9, bottom: 0.75, shoes: 0.9, jewellery: 0.95, bag: 0.8, outerwear: 0.7 },
  Weekend: { top: 1, bottom: 1, shoes: 0.95, bag: 0.85, outerwear: 0.7, jewellery: 0.5, dress: 0.55 },
  Casual: { top: 1, bottom: 1, shoes: 0.9, bag: 0.85, outerwear: 0.75, jewellery: 0.6, dress: 0.65 },
};

const LABELS = {
  top: ['Top', 'Shirt', 'Blouse', 'Knit'],
  bottom: ['Trousers', 'Pants', 'Jeans', 'Skirt'],
  outerwear: ['Blazer', 'Jacket', 'Coat'],
  dress: ['Dress'],
  shoes: ['Shoes', 'Heels', 'Flats', 'Sneakers'],
  bag: ['Bag', 'Tote', 'Purse'],
  jewellery: ['Jewellery', 'Earrings', 'Necklace'],
};

const FOCUS_BY_CATEGORY = {
  top: 'top',
  outerwear: 'top',
  dress: 'center',
  bottom: 'bottom',
  shoes: 'bottom',
  bag: 'bottom-right',
  jewellery: 'left',
};

function hashSeed(input) {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) h = (h * 31 + input.charCodeAt(i)) >>> 0;
  return h;
}

function pick(list, seed, salt = 0) {
  return list[(seed + salt) % list.length];
}

function styleForOccasion(occasion) {
  switch (occasion) {
    case 'Work':
      return 'formal';
    case 'Date':
      return 'evening';
    case 'Weekend':
      return 'casual';
    default:
      return 'smart';
  }
}

function affinityFor(primary, seed) {
  const base = { Casual: 0.28, Work: 0.28, Date: 0.28, Weekend: 0.28 };
  base[primary] = 0.96;
  const secondary = pick(
    ['Casual', 'Work', 'Date', 'Weekend'].filter((k) => k !== primary),
    seed,
    3,
  );
  base[secondary] = 0.62;
  return base;
}

function pieceBlueprint(index, seed, style) {
  const byStyle = {
    formal: [
      ['outerwear', 'top', 'bottom', 'shoes'],
      ['outerwear', 'top', 'bottom', 'bag'],
      ['top', 'bottom', 'shoes', 'bag'],
      ['outerwear', 'bottom', 'shoes', 'jewellery'],
    ],
    smart: [
      ['top', 'bottom', 'shoes', 'bag'],
      ['outerwear', 'top', 'bottom', 'shoes'],
      ['top', 'bottom', 'bag', 'jewellery'],
      ['outerwear', 'top', 'bottom', 'bag'],
    ],
    casual: [
      ['top', 'bottom', 'shoes', 'bag'],
      ['top', 'bottom', 'shoes'],
      ['top', 'bottom', 'bag', 'jewellery'],
      ['outerwear', 'top', 'bottom', 'shoes'],
    ],
    evening: [
      ['dress', 'shoes', 'bag', 'jewellery'],
      ['dress', 'shoes', 'jewellery'],
      ['top', 'bottom', 'shoes', 'jewellery'],
      ['outerwear', 'dress', 'shoes', 'bag'],
    ],
  };
  return byStyle[style][(index + seed) % byStyle[style].length];
}

function colorsMatch(a, b) {
  return NEUTRAL_MATCH[a]?.includes(b) ?? a === b;
}

function stylesMatch(a, b) {
  return STYLE_COMPAT[a]?.includes(b) ?? a === b;
}

function analyzeOutfitPhoto(outfitId, uri, outfitIndex) {
  const seed = hashSeed(`${outfitId}:${uri}:${outfitIndex}`);
  const primaryOccasion = pick(['Casual', 'Work', 'Date', 'Weekend'], seed, outfitIndex);
  const style = styleForOccasion(primaryOccasion);
  const occasions = affinityFor(primaryOccasion, seed);
  const dominant = pick(COLORS, seed, 1);
  const secondary = pick(COLORS, seed, 5);
  const categories = pieceBlueprint(outfitIndex, seed, style);

  const pieces = categories.map((category, pieceIndex) => ({
    id: `${outfitId}-${category}-${pieceIndex}`,
    outfitId,
    imageUri: uri,
    category,
    label: `${pick(LABELS[category], seed, pieceIndex + outfitIndex)} #${outfitIndex + 1}`,
    color: pieceIndex === 0 ? dominant : pick([dominant, secondary], seed, pieceIndex),
    style,
    focus: FOCUS_BY_CATEGORY[category],
    occasions,
  }));

  return { pieces, dominantColors: [dominant, secondary], primaryOccasion, style };
}

const REMIX_LOOK_TEMPLATES = [
  { title: 'Quiet Luxury', description: 'd', occasion: 'Casual', slots: ['outerwear', 'top', 'bottom', 'bag'] },
  { title: 'Urban Minimal', description: 'd', occasion: 'Casual', slots: ['top', 'bottom', 'shoes'] },
  { title: 'Weekend Ease', description: 'd', occasion: 'Weekend', slots: ['top', 'bottom', 'shoes', 'bag'] },
  { title: 'Interview Poise', description: 'd', occasion: 'Work', slots: ['outerwear', 'top', 'bottom', 'shoes'] },
  { title: 'Date Soft', description: 'd', occasion: 'Date', slots: [['dress', 'top'], 'bottom', 'shoes', 'jewellery'] },
  { title: 'Boardroom Calm', description: 'd', occasion: 'Work', slots: ['outerwear', 'bottom', 'bag', 'shoes'] },
  { title: 'Evening Ease', description: 'd', occasion: 'Date', slots: [['dress', 'top'], 'bottom', 'shoes', 'jewellery'] },
  { title: 'Coffee Walk', description: 'd', occasion: 'Weekend', slots: ['top', 'bottom', 'shoes'] },
  { title: 'Client Day', description: 'd', occasion: 'Work', slots: ['outerwear', 'top', 'bottom', 'bag'] },
  { title: 'Gallery Night', description: 'd', occasion: 'Date', slots: [['dress', 'top'], 'bottom', 'bag', 'jewellery'] },
  { title: 'Soft Commute', description: 'd', occasion: 'Work', slots: ['top', 'bottom', 'shoes', 'bag'] },
  { title: 'Brunch Neutrals', description: 'd', occasion: 'Casual', slots: ['top', 'bottom', 'bag', 'jewellery'] },
  { title: 'Dinner Date', description: 'd', occasion: 'Date', slots: [['dress', 'top'], 'bottom', 'shoes', 'bag'] },
  { title: 'Travel Light', description: 'd', occasion: 'Weekend', slots: ['top', 'bottom', 'outerwear', 'bag'] },
  { title: 'Studio Focus', description: 'd', occasion: 'Work', slots: ['outerwear', 'top', 'bottom', 'shoes'] },
  { title: 'Park Afternoon', description: 'd', occasion: 'Weekend', slots: ['top', 'bottom', 'shoes'] },
  { title: 'City Errands', description: 'd', occasion: 'Casual', slots: ['top', 'bottom', 'shoes', 'bag'] },
  { title: 'After-Hours', description: 'd', occasion: 'Date', slots: ['top', 'bottom', 'shoes', 'jewellery'] },
  { title: 'Monday Reset', description: 'd', occasion: 'Work', slots: ['top', 'bottom', 'bag', 'shoes'] },
  { title: 'Golden Hour', description: 'd', occasion: 'Casual', slots: ['top', 'bottom', 'outerwear', 'jewellery'] },
  { title: 'Market Morning', description: 'd', occasion: 'Weekend', slots: ['top', 'bottom', 'bag', 'shoes'] },
  { title: 'Desk to Drinks', description: 'd', occasion: 'Date', slots: ['top', 'bottom', 'shoes', 'jewellery'] },
  { title: 'Sunday Reset', description: 'd', occasion: 'Weekend', slots: ['top', 'bottom', 'shoes', 'bag'] },
  { title: 'Editorial Workday', description: 'd', occasion: 'Work', slots: ['outerwear', 'top', 'bottom', 'jewellery'] },
  { title: 'Everyday Grace', description: 'd', occasion: 'Casual', slots: ['top', 'bottom', 'shoes', 'bag'] },
];

function slotCategories(slot) {
  return Array.isArray(slot) ? slot : [slot];
}

function isCore(category) {
  return CORE_CATEGORIES.includes(category);
}

function coreSignature(pieces) {
  const core = pieces
    .filter((p) => isCore(p.category))
    .map((p) => `${p.category}:${p.outfitId}`)
    .sort();
  if (core.length) return core.join('|');
  return pieces
    .map((p) => `${p.category}:${p.outfitId}`)
    .sort()
    .join('|');
}

function scorePiece(piece, occasion, anchor, usedPieceIds, usedOutfitIds, lookIndex, slotIndex) {
  if (usedPieceIds.has(piece.id)) return -Infinity;
  if (usedOutfitIds.has(piece.outfitId)) return -Infinity;
  const occasionScore = piece.occasions[occasion] ?? 0;
  if (occasionScore < 0.45) return -Infinity;
  const catFit = OCCASION_CATEGORY_FIT[occasion]?.[piece.category] ?? 0.4;
  if (catFit < 0.5) return -Infinity;
  if (anchor) {
    if (!colorsMatch(anchor.color, piece.color)) return -Infinity;
    if (isCore(piece.category) && !stylesMatch(anchor.style, piece.style)) return -Infinity;
  }
  let score = occasionScore * 100 + catFit * 40;
  if (anchor && colorsMatch(anchor.color, piece.color)) score += 35;
  if (anchor && stylesMatch(anchor.style, piece.style)) score += 30;
  else if (anchor && !isCore(piece.category)) score += 10;
  score += ((piece.outfitIndex * 7 + slotIndex * 3 + lookIndex) % 11) * 0.25;
  return score;
}

function pickForSlot(catalog, slot, occasion, selected, lookIndex, slotIndex, rankOffset = 0) {
  const allowed = new Set(slotCategories(slot));
  const usedPieceIds = new Set(selected.map((p) => p.id));
  const usedOutfitIds = new Set(selected.map((p) => p.outfitId));
  const anchor = selected.find((p) => isCore(p.category)) ?? selected[0] ?? null;
  const ranked = catalog
    .filter((piece) => allowed.has(piece.category))
    .map((piece) => ({
      piece,
      score: scorePiece(piece, occasion, anchor, usedPieceIds, usedOutfitIds, lookIndex, slotIndex),
    }))
    .filter((row) => Number.isFinite(row.score))
    .sort((a, b) => b.score - a.score);
  if (!ranked.length) return null;
  return ranked[rankOffset % ranked.length].piece;
}

function hasRequiredCore(pieces) {
  const cats = new Set(pieces.map((p) => p.category));
  if (cats.has('dress')) return true;
  if (cats.has('top') && cats.has('bottom')) return true;
  if (cats.has('outerwear') && cats.has('bottom')) return true;
  return false;
}

function isLookCompatible(pieces, occasion) {
  if (pieces.length < 2) return false;
  if (!hasRequiredCore(pieces)) return false;
  const core = pieces.filter((p) => isCore(p.category));
  const anchor = core[0] ?? pieces[0];
  if (!pieces.every((p) => colorsMatch(anchor.color, p.color))) return false;
  if (!core.every((p) => stylesMatch(anchor.style, p.style))) return false;
  if (!pieces.every((p) => (p.occasions[occasion] ?? 0) >= 0.45)) return false;
  return true;
}

function toRemixPiece(piece) {
  return {
    id: piece.id,
    outfitId: piece.outfitId,
    outfitIndex: piece.outfitIndex,
    label: piece.label,
    category: piece.category,
    color: piece.color,
    style: piece.style,
    imageUri: piece.imageUri,
    focus: piece.focus,
  };
}

function generateRemixLooks(outfits) {
  const cappedOutfits = outfits.slice(0, 15);
  const workingCatalog = cappedOutfits.flatMap((outfit, index) =>
    (outfit.pieces ?? [])
      .filter((piece) => Boolean(piece.imageUri || outfit.uri))
      .map((piece) => ({
        ...piece,
        imageUri: piece.imageUri || outfit.uri,
        outfitIndex: index + 1,
        outfitId: piece.outfitId || outfit.id,
        style: piece.style ?? outfit.style ?? 'smart',
      })),
  );
  if (!workingCatalog.length) return [];
  const workingOutfitCount = cappedOutfits.length;

  const templates = REMIX_LOOK_TEMPLATES.slice(0, REMIX_LOOK_COUNT);
  const usedCoreSignatures = new Set();
  const pieceUsage = new Map();
  const looks = [];

  function tryBuild(template, lookIndex, attempt) {
    const selected = [];
    const occasionPool = workingCatalog
      .filter((p) => (p.occasions[template.occasion] ?? 0) >= 0.45)
      .sort((a, b) => {
        const ua = pieceUsage.get(a.id) ?? 0;
        const ub = pieceUsage.get(b.id) ?? 0;
        if (ua !== ub) return ua - ub;
        return (b.occasions[template.occasion] ?? 0) - (a.occasions[template.occasion] ?? 0);
      });
    const pool = occasionPool.length ? occasionPool : workingCatalog;
    const rotated = [
      ...pool.slice((lookIndex + attempt * 5) % pool.length),
      ...pool.slice(0, (lookIndex + attempt * 5) % pool.length),
    ];
    for (let slotIndex = 0; slotIndex < template.slots.length; slotIndex += 1) {
      const picked = pickForSlot(
        rotated,
        template.slots[slotIndex],
        template.occasion,
        selected,
        lookIndex + attempt,
        slotIndex,
        slotIndex === 0 ? attempt : Math.floor(attempt / 2),
      );
      if (picked) selected.push(picked);
    }
    if (!isLookCompatible(selected, template.occasion)) return null;
    const outfitsUsed = new Set(selected.map((p) => p.outfitId));
    if (workingOutfitCount >= 3 && outfitsUsed.size < 2) return null;
    const coreSig = coreSignature(selected.map(toRemixPiece));
    if (usedCoreSignatures.has(coreSig)) return null;
    return selected;
  }

  for (let lookIndex = 0; lookIndex < templates.length; lookIndex += 1) {
    const template = templates[lookIndex];
    let selected = null;
    for (let attempt = 0; attempt < 28; attempt += 1) {
      selected = tryBuild(template, lookIndex, attempt);
      if (selected) break;
    }
    if (!selected) continue;
    usedCoreSignatures.add(coreSignature(selected.map(toRemixPiece)));
    selected.forEach((piece) => {
      pieceUsage.set(piece.id, (pieceUsage.get(piece.id) ?? 0) + 1);
    });
    const pieces = selected.map(toRemixPiece);
    looks.push({
      id: `remix-${String(looks.length + 1).padStart(2, '0')}`,
      title: template.title,
      shortItemsLine: pieces.map((p) => p.label).join(' · '),
      description: template.description,
      occasion: template.occasion,
      pieces,
      sourceOutfitIds: Array.from(new Set(pieces.map((p) => p.outfitId))),
      matchVersion: 5,
    });
  }

  let fillPass = 0;
  while (looks.length < REMIX_LOOK_COUNT && fillPass < REMIX_LOOK_COUNT * 4) {
    const template = templates[fillPass % templates.length];
    const selected = tryBuild(template, looks.length + fillPass, fillPass + 3);
    fillPass += 1;
    if (!selected) continue;
    usedCoreSignatures.add(coreSignature(selected.map(toRemixPiece)));
    selected.forEach((piece) => {
      pieceUsage.set(piece.id, (pieceUsage.get(piece.id) ?? 0) + 1);
    });
    const pieces = selected.map(toRemixPiece);
    looks.push({
      id: `remix-${String(looks.length + 1).padStart(2, '0')}`,
      title: template.title,
      shortItemsLine: pieces.map((p) => p.label).join(' · '),
      description: template.description,
      occasion: template.occasion,
      pieces,
      sourceOutfitIds: Array.from(new Set(pieces.map((p) => p.outfitId))),
      matchVersion: 5,
    });
  }

  return looks.slice(0, REMIX_LOOK_COUNT);
}

// --- run ---
const outfits = Array.from({ length: 15 }, (_, i) => {
  const id = `outfit-${i}`;
  const uri = `wardrobe-photo://user/${i}.jpg`;
  return {
    id,
    uri,
    createdAt: new Date().toISOString(),
    status: 'ready',
    ...analyzeOutfitPhoto(id, uri, i),
  };
});

const looks = generateRemixLooks(outfits);
const uploadUris = new Set(outfits.map((o) => o.uri));
const coreSigs = new Set();
let failures = 0;

function fail(msg) {
  failures += 1;
  console.error('FAIL:', msg);
}

console.log('uploads', outfits.length);
console.log('piece inventory', outfits.reduce((n, o) => n + o.pieces.length, 0));
console.log('looks generated', looks.length, '(max', REMIX_LOOK_COUNT + ')');

if (looks.length < 1) fail('expected at least 1 look');
if (looks.length > REMIX_LOOK_COUNT) fail('exceeded max look count');

for (const look of looks) {
  if (look.matchVersion !== 5) fail(`${look.id} bad matchVersion`);
  if (look.pieces.length < 2) fail(`${look.id} too few pieces`);
  if (look.pieces.some((p) => !uploadUris.has(p.imageUri))) {
    fail(`${look.id} uses non-wardrobe image`);
  }
  const listed = look.shortItemsLine.split(' · ');
  const labels = look.pieces.map((p) => p.label);
  if (listed.join('|') !== labels.join('|')) fail(`${look.id} preview list mismatch`);

  const core = look.pieces.filter((p) => CORE_CATEGORIES.includes(p.category));
  const anchor = core[0] ?? look.pieces[0];
  for (const piece of look.pieces) {
    if (!colorsMatch(anchor.color, piece.color)) {
      fail(`${look.id} colour mismatch ${anchor.color} vs ${piece.color}`);
    }
  }
  for (const piece of core) {
    if (!stylesMatch(anchor.style, piece.style)) {
      fail(`${look.id} style mismatch ${anchor.style} vs ${piece.style}`);
    }
  }

  const sig = coreSignature(look.pieces);
  if (coreSigs.has(sig)) fail(`duplicate core signature: ${sig}`);
  coreSigs.add(sig);

  if (new Set(look.pieces.map((p) => p.outfitId)).size < 2) {
    fail(`${look.id} not mixed across uploads`);
  }
}

const byOcc = looks.reduce((acc, look) => {
  acc[look.occasion] = (acc[look.occasion] ?? 0) + 1;
  return acc;
}, {});
console.log('by occasion', byOcc);
console.log(
  'sample looks:\n',
  looks
    .slice(0, 5)
    .map((l) => `  ${l.id} [${l.occasion}] ${l.shortItemsLine} <- ${l.sourceOutfitIds.join(',')}`)
    .join('\n'),
);

if (failures) {
  console.error(`\n${failures} failure(s)`);
  process.exit(1);
}
console.log('OK: all remix quality checks passed');
