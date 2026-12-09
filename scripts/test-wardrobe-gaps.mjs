/**
 * Smoke-test wardrobe gap scoring from a simulated closet.
 * Run: node scripts/test-wardrobe-gaps.mjs
 */

function colorsMatch(a, b) {
  const NEUTRAL = {
    camel: ['camel', 'ivory', 'taupe', 'cream', 'black', 'charcoal', 'gold'],
    ivory: ['ivory', 'camel', 'taupe', 'cream', 'navy', 'black', 'gold'],
    black: ['black', 'ivory', 'camel', 'charcoal', 'gold', 'taupe', 'navy'],
    taupe: ['taupe', 'camel', 'ivory', 'cream', 'charcoal', 'black'],
    cream: ['cream', 'ivory', 'camel', 'taupe', 'gold'],
    navy: ['navy', 'ivory', 'cream', 'camel', 'gold', 'black'],
    charcoal: ['charcoal', 'ivory', 'black', 'taupe', 'camel'],
    gold: ['gold', 'ivory', 'camel', 'black', 'cream', 'taupe'],
  };
  return NEUTRAL[a]?.includes(b) ?? a === b;
}

function countUnlock(category, color, items) {
  const match = items.filter((item) => colorsMatch(color, item.color));
  const by = (cat) => match.filter((i) => i.category === cat);
  const tops = by('top');
  const bottoms = by('bottom');
  const outer = by('outerwear');
  const dresses = by('dress');
  const shoes = by('shoes');
  const bags = by('bag');
  const jewellery = by('jewellery');
  if (category === 'outerwear') {
    return Math.max(bottoms.length, 1) * Math.max(tops.length + dresses.length, 1) + shoes.length + bags.length;
  }
  if (category === 'shoes') {
    return tops.length * bottoms.length + dresses.length * Math.max(outer.length, 1);
  }
  if (category === 'bag') return tops.length * bottoms.length + dresses.length + outer.length;
  if (category === 'dress') {
    return Math.max(shoes.length, 1) * Math.max(jewellery.length + bags.length + outer.length, 1);
  }
  return match.length;
}

const items = [
  { id: '1', category: 'top', color: 'ivory' },
  { id: '2', category: 'top', color: 'camel' },
  { id: '3', category: 'bottom', color: 'black' },
  { id: '4', category: 'bottom', color: 'taupe' },
  { id: '5', category: 'bag', color: 'black' },
];

const shoeUnlocks = countUnlock('shoes', 'ivory', items);
const blazerUnlocks = countUnlock('outerwear', 'ivory', items);

console.log('closet size', items.length);
console.log('shoes unlocks', shoeUnlocks);
console.log('blazer unlocks', blazerUnlocks);

if (shoeUnlocks < 1 || blazerUnlocks < 1) {
  console.error('FAIL: expected positive unlock counts');
  process.exit(1);
}
console.log('OK: gap unlock math works on wardrobe inventory');
