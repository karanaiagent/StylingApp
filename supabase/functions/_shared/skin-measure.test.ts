import { assertAlmostEquals, assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';

import { hexToRgb, rgbToLab } from './skin-measure.ts';

Deno.test('rgbToLab white ≈ L 100, a≈0, b≈0', () => {
  const lab = rgbToLab({ r: 255, g: 255, b: 255 });
  assertAlmostEquals(lab.L, 100, 0.5);
  assertAlmostEquals(lab.a, 0, 0.5);
  assertAlmostEquals(lab.b, 0, 0.5);
});

Deno.test('rgbToLab mid grey ≈ L 53.6', () => {
  const lab = rgbToLab({ r: 128, g: 128, b: 128 });
  assertAlmostEquals(lab.L, 53.6, 1.0);
  assertAlmostEquals(lab.a, 0, 0.5);
  assertAlmostEquals(lab.b, 0, 0.5);
});

Deno.test('rgbToLab #C68642 ≈ L 61.2 / a 18.0 / b 45.6', () => {
  const lab = rgbToLab(hexToRgb('#C68642'));
  assertAlmostEquals(lab.L, 61.2, 1.5);
  assertAlmostEquals(lab.a, 18.0, 2.0);
  assertAlmostEquals(lab.b, 45.6, 2.5);
});

Deno.test('hexToRgb round-trips common skin hex', () => {
  const rgb = hexToRgb('#C68642');
  assertEquals(rgb.r, 198);
  assertEquals(rgb.g, 134);
  assertEquals(rgb.b, 66);
});
