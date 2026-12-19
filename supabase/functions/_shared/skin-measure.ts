/**
 * Pixel measurement for face colour (CIELAB / ITA / hue).
 * No presets — reads real JPEG bytes inside region boxes from face-check.
 */

import jpeg from 'npm:jpeg-js@0.4.4';

import type { FaceRegions, NormBox } from './face-check.ts';

export type Rgb = { r: number; g: number; b: number };
export type Lab = { L: number; a: number; b: number };

export type MeasuredFace = {
  skin_rgb: Rgb;
  skin_hex: string;
  hair_hex: string;
  eye_hex: string;
  lab: Lab;
  ita: number;
  hue: number;
  chroma: number;
  hair_L: number;
  contrast: number;
  pixel_count: number;
  white_balanced: boolean;
};

export type MeasureFaceResult =
  | { ok: true; measured: MeasuredFace }
  | { ok: false; retake: true; reason: string };

type DecodedImage = { width: number; height: number; data: Uint8Array };

export function isJpegBytes(bytes: Uint8Array): boolean {
  return bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8;
}

export function decode(bytes: Uint8Array): DecodedImage {
  const decoded = jpeg.decode(bytes, {
    useTArray: true,
    maxMemoryUsageInMB: 256,
  }) as { width: number; height: number; data: Uint8Array };
  return {
    width: decoded.width,
    height: decoded.height,
    data: decoded.data,
  };
}

function median(xs: number[]): number {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)]!;
}

export function toHex({ r, g, b }: Rgb): string {
  const to = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${to(r)}${to(g)}${to(b)}`;
}

export function hexToRgb(hex: string): Rgb {
  const cleaned = hex.replace('#', '').trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  const n = Number.parseInt(full, 16);
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
  };
}

type SampleMode = 'skin' | 'all';

/** Median RGB of pixels inside the boxes. */
export function sampleRegions(
  img: DecodedImage,
  boxes: NormBox[],
  mode: SampleMode = 'skin',
): { r: number; g: number; b: number; n: number } | null {
  const r: number[] = [];
  const g: number[] = [];
  const b: number[] = [];

  for (const box of boxes) {
    const x0 = Math.floor(box.x * img.width);
    const y0 = Math.floor(box.y * img.height);
    const x1 = Math.ceil((box.x + box.w) * img.width);
    const y1 = Math.ceil((box.y + box.h) * img.height);

    for (let y = Math.max(0, y0); y < Math.min(img.height, y1); y++) {
      for (let x = Math.max(0, x0); x < Math.min(img.width, x1); x++) {
        const i = (y * img.width + x) * 4;
        const R = img.data[i]!;
        const G = img.data[i + 1]!;
        const B = img.data[i + 2]!;
        const lum = 0.299 * R + 0.587 * G + 0.114 * B;

        if (mode === 'skin') {
          if (lum < 35 || lum > 245) continue; // shadow or shine
          if (!(R > G && R > B)) continue; // not skin-like
        }

        r.push(R);
        g.push(G);
        b.push(B);
      }
    }
  }

  if (r.length < 1) return null;
  return { r: median(r), g: median(g), b: median(b), n: r.length };
}

/** Scale channels so a neutral reference (eye white) becomes grey. */
export function whiteBalance(
  c: Rgb,
  ref?: Rgb | null,
): Rgb {
  if (!ref || ref.r < 1 || ref.g < 1 || ref.b < 1) return c;
  const m = (ref.r + ref.g + ref.b) / 3;
  return {
    r: Math.min(255, (c.r * m) / ref.r),
    g: Math.min(255, (c.g * m) / ref.g),
    b: Math.min(255, (c.b * m) / ref.b),
  };
}

/** True when the sample looks like a usable sclera / neutral highlight. */
export function isGoodWhiteRef(c: Rgb): boolean {
  const lum = 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
  const max = Math.max(c.r, c.g, c.b);
  const min = Math.min(c.r, c.g, c.b);
  const sat = max === 0 ? 0 : (max - min) / max;
  return lum >= 160 && sat <= 0.22;
}

export function rgbToLab({ r, g, b }: Rgb): Lab {
  const lin = (v: number) => {
    const x = v / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  const R = lin(r);
  const G = lin(g);
  const B = lin(b);
  const X = (0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047;
  const Y = 0.2126729 * R + 0.7151522 * G + 0.072175 * B;
  const Z = (0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const L = 116 * f(Y) - 16;
  const a = 500 * (f(X) - f(Y));
  const bb = 200 * (f(Y) - f(Z));
  return { L, a, b: bb };
}

export function skinMetrics(lab: Lab) {
  const ita = (Math.atan2(lab.L - 50, lab.b) * 180) / Math.PI;
  const hue = (Math.atan2(lab.b, lab.a) * 180) / Math.PI;
  const chroma = Math.hypot(lab.a, lab.b);
  return { ita, hue, chroma };
}

/**
 * Measure skin / hair / eye colour from JPEG bytes + face-check regions.
 */
export function measureFace(
  bytes: Uint8Array,
  regions: FaceRegions,
): MeasureFaceResult {
  if (!isJpegBytes(bytes)) {
    return { ok: false, retake: true, reason: 'Please use a JPEG photo' };
  }

  let img: DecodedImage;
  try {
    img = decode(bytes);
  } catch {
    return { ok: false, retake: true, reason: 'Please use a JPEG photo' };
  }

  const skinSample = sampleRegions(
    img,
    [regions.left_cheek, regions.right_cheek, regions.forehead],
    'skin',
  );
  if (!skinSample || skinSample.n < 200) {
    return {
      ok: false,
      retake: true,
      reason: 'Move closer so your face fills the oval.',
    };
  }

  let whiteBalanced = false;
  let skinRgb: Rgb = { r: skinSample.r, g: skinSample.g, b: skinSample.b };

  let eyeRef: Rgb | null = null;
  if (regions.eye_white) {
    const eyeWhite = sampleRegions(img, [regions.eye_white], 'all');
    if (eyeWhite && isGoodWhiteRef(eyeWhite)) {
      eyeRef = { r: eyeWhite.r, g: eyeWhite.g, b: eyeWhite.b };
      skinRgb = whiteBalance(skinRgb, eyeRef);
      whiteBalanced = true;
    }
  }

  let hairRgb: Rgb = { r: 40, g: 30, b: 25 };
  let hair_L = rgbToLab(hairRgb).L;
  if (regions.hair) {
    const hairSample = sampleRegions(img, [regions.hair], 'all');
    if (hairSample && hairSample.n > 20) {
      hairRgb = { r: hairSample.r, g: hairSample.g, b: hairSample.b };
      if (eyeRef) hairRgb = whiteBalance(hairRgb, eyeRef);
      hair_L = rgbToLab(hairRgb).L;
    }
  }

  let eyeRgb: Rgb = { r: 60, g: 50, b: 40 };
  const irisBoxes = [regions.left_iris, regions.right_iris].filter(
    (b): b is NormBox => Boolean(b),
  );
  if (irisBoxes.length) {
    const irisSample = sampleRegions(img, irisBoxes, 'all');
    if (irisSample && irisSample.n > 10) {
      eyeRgb = { r: irisSample.r, g: irisSample.g, b: irisSample.b };
    }
  }

  const lab = rgbToLab(skinRgb);
  const { ita, hue, chroma } = skinMetrics(lab);

  return {
    ok: true,
    measured: {
      skin_rgb: skinRgb,
      skin_hex: toHex(skinRgb),
      hair_hex: toHex(hairRgb),
      eye_hex: toHex(eyeRgb),
      lab,
      ita,
      hue,
      chroma,
      hair_L,
      contrast: lab.L - hair_L,
      pixel_count: skinSample.n,
      white_balanced: whiteBalanced,
    },
  };
}
