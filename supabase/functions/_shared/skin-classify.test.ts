import {
  assertEquals,
  assertAlmostEquals,
} from 'https://deno.land/std@0.224.0/assert/mod.ts';

import {
  chromaClass,
  classifyMeasured,
  confidence,
  contrastClass,
  depthFromIta,
  depthGroupFrom,
  seasonFrom,
  skinToneLabel,
  undertoneFrom,
  type SeasonKey,
} from './skin-classify.ts';

Deno.test('same inputs always return the same season', () => {
  const input = {
    lab: { L: 60, a: 15, b: 40 },
    ita: 20,
    hue: 70,
    chroma: 42,
    contrast: 30,
  };
  const a = classifyMeasured(input);
  const b = classifyMeasured(input);
  assertEquals(a, b);
  assertEquals(a.season, 'Warm Spring');
});

Deno.test('depthFromIta bands and groups', () => {
  assertEquals(depthFromIta(60), 'very_light');
  assertEquals(depthFromIta(50), 'light');
  assertEquals(depthFromIta(35), 'intermediate');
  assertEquals(depthFromIta(15), 'tan');
  assertEquals(depthFromIta(0), 'brown');
  assertEquals(depthFromIta(-40), 'dark');

  assertEquals(depthGroupFrom('very_light'), 'light');
  assertEquals(depthGroupFrom('light'), 'light');
  assertEquals(depthGroupFrom('intermediate'), 'medium');
  assertEquals(depthGroupFrom('tan'), 'medium');
  assertEquals(depthGroupFrom('brown'), 'deep');
  assertEquals(depthGroupFrom('dark'), 'deep');
});

Deno.test('undertoneFrom cool / neutral / warm / olive', () => {
  assertEquals(undertoneFrom({ L: 60, a: 20, b: 20 }, 50), 'cool');
  assertEquals(undertoneFrom({ L: 60, a: 15, b: 25 }, 60), 'neutral');
  assertEquals(undertoneFrom({ L: 60, a: 18, b: 40 }, 70), 'warm');
  assertEquals(undertoneFrom({ L: 55, a: 8, b: 35 }, 72), 'olive');
});

Deno.test('chromaClass and contrastClass', () => {
  assertEquals(chromaClass(20), 'soft');
  assertEquals(chromaClass(30), 'medium');
  assertEquals(chromaClass(45), 'clear');
  assertEquals(contrastClass(10), 'low');
  assertEquals(contrastClass(30), 'medium');
  assertEquals(contrastClass(50), 'high');
});

Deno.test('seasonFrom covers every table branch', () => {
  const cases: Array<{
    undertone: 'warm' | 'cool' | 'neutral' | 'olive';
    depthGroup: 'light' | 'medium' | 'deep';
    chroma: 'soft' | 'medium' | 'clear';
    contrast: 'low' | 'medium' | 'high';
    season: SeasonKey;
  }> = [
    // warm
    { undertone: 'warm', depthGroup: 'light', chroma: 'soft', contrast: 'low', season: 'Light Spring' },
    { undertone: 'warm', depthGroup: 'medium', chroma: 'clear', contrast: 'low', season: 'Warm Spring' },
    { undertone: 'warm', depthGroup: 'medium', chroma: 'soft', contrast: 'low', season: 'Warm Autumn' },
    { undertone: 'warm', depthGroup: 'deep', chroma: 'clear', contrast: 'high', season: 'Deep Autumn' },
    // cool
    { undertone: 'cool', depthGroup: 'light', chroma: 'soft', contrast: 'low', season: 'Light Summer' },
    { undertone: 'cool', depthGroup: 'medium', chroma: 'clear', contrast: 'low', season: 'Cool Winter' },
    { undertone: 'cool', depthGroup: 'medium', chroma: 'soft', contrast: 'high', season: 'Cool Winter' },
    { undertone: 'cool', depthGroup: 'medium', chroma: 'soft', contrast: 'low', season: 'Soft Summer' },
    { undertone: 'cool', depthGroup: 'deep', chroma: 'soft', contrast: 'low', season: 'Deep Winter' },
    // neutral
    { undertone: 'neutral', depthGroup: 'light', chroma: 'clear', contrast: 'low', season: 'Clear Spring' },
    { undertone: 'neutral', depthGroup: 'light', chroma: 'soft', contrast: 'low', season: 'Light Summer' },
    { undertone: 'neutral', depthGroup: 'medium', chroma: 'medium', contrast: 'medium', season: 'Soft Autumn' },
    { undertone: 'neutral', depthGroup: 'deep', chroma: 'soft', contrast: 'high', season: 'Clear Winter' },
    { undertone: 'neutral', depthGroup: 'deep', chroma: 'soft', contrast: 'low', season: 'Deep Autumn' },
    // olive
    { undertone: 'olive', depthGroup: 'light', chroma: 'soft', contrast: 'low', season: 'Soft Autumn' },
    { undertone: 'olive', depthGroup: 'medium', chroma: 'clear', contrast: 'high', season: 'Soft Autumn' },
    { undertone: 'olive', depthGroup: 'deep', chroma: 'clear', contrast: 'high', season: 'Deep Autumn' },
  ];

  for (const row of cases) {
    assertEquals(
      seasonFrom({
        undertone: row.undertone,
        depthGroup: row.depthGroup,
        chroma: row.chroma,
        contrast: row.contrast,
      }),
      row.season,
      `${row.undertone}/${row.depthGroup}/${row.chroma}/${row.contrast}`,
    );
  }
});

Deno.test('confidence lower near hue thresholds', () => {
  assertEquals(confidence(40), 1);
  assertEquals(confidence(80), 1);
  assertAlmostEquals(confidence(55), 0.35, 0.01);
  assertAlmostEquals(confidence(56.5), 0.625, 0.05);
});

Deno.test('skinToneLabel examples', () => {
  assertEquals(skinToneLabel('intermediate', 'warm'), 'Medium Warm');
  assertEquals(skinToneLabel('brown', 'cool'), 'Deep Cool');
  assertEquals(skinToneLabel('tan', 'olive'), 'Tan Olive');
});
