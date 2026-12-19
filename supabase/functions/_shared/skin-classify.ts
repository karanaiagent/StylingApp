/**
 * Pure colour-science classifier: Lab/ITA/hue → undertone, depth, 12-season.
 * Thresholds live in CONFIG so Phase 6 can tune without touching call sites.
 */

export type DepthBand =
  | 'very_light'
  | 'light'
  | 'intermediate'
  | 'tan'
  | 'brown'
  | 'dark';

export type DepthGroup = 'light' | 'medium' | 'deep';
export type Undertone = 'warm' | 'cool' | 'neutral' | 'olive';
export type ChromaClass = 'soft' | 'medium' | 'clear';
export type ContrastClass = 'low' | 'medium' | 'high';

export type SeasonKey =
  | 'Light Spring'
  | 'Warm Spring'
  | 'Clear Spring'
  | 'Light Summer'
  | 'Cool Summer'
  | 'Soft Summer'
  | 'Soft Autumn'
  | 'Warm Autumn'
  | 'Deep Autumn'
  | 'Clear Winter'
  | 'Cool Winter'
  | 'Deep Winter';

export type Lab = { L: number; a: number; b: number };

export const CONFIG = {
  /** ITA° depth bands (dermatology Individual Typology Angle). */
  ita: {
    veryLightMin: 55,
    lightMin: 41,
    intermediateMin: 28,
    tanMin: 10,
    brownMin: -30,
  },
  /** Hue angle (°): cool / neutral / warm; olive needs high hue + low a*. */
  hue: {
    coolMax: 55,
    neutralMax: 65,
    oliveHueMin: 70,
    oliveAMax: 10,
  },
  chroma: {
    softMax: 28,
    mediumMax: 38,
  },
  contrast: {
    lowMax: 25,
    mediumMax: 45,
  },
  /** Hue distance (°) from a cut-off that starts lowering confidence. */
  confidenceBoundaryDeg: 3,
} as const;

export function depthFromIta(ita: number): DepthBand {
  const { veryLightMin, lightMin, intermediateMin, tanMin, brownMin } = CONFIG.ita;
  if (ita > veryLightMin) return 'very_light';
  if (ita > lightMin) return 'light';
  if (ita > intermediateMin) return 'intermediate';
  if (ita > tanMin) return 'tan';
  if (ita >= brownMin) return 'brown';
  return 'dark';
}

export function depthGroupFrom(depth: DepthBand): DepthGroup {
  if (depth === 'very_light' || depth === 'light') return 'light';
  if (depth === 'intermediate' || depth === 'tan') return 'medium';
  return 'deep';
}

export function undertoneFrom(lab: Lab, hue: number): Undertone {
  const { coolMax, neutralMax, oliveHueMin, oliveAMax } = CONFIG.hue;
  if (hue > oliveHueMin && lab.a < oliveAMax) return 'olive';
  if (hue < coolMax) return 'cool';
  if (hue <= neutralMax) return 'neutral';
  return 'warm';
}

export function chromaClass(chroma: number): ChromaClass {
  if (chroma < CONFIG.chroma.softMax) return 'soft';
  if (chroma <= CONFIG.chroma.mediumMax) return 'medium';
  return 'clear';
}

export function contrastClass(contrast: number): ContrastClass {
  if (contrast < CONFIG.contrast.lowMax) return 'low';
  if (contrast <= CONFIG.contrast.mediumMax) return 'medium';
  return 'high';
}

export function seasonFrom(input: {
  undertone: Undertone;
  depthGroup: DepthGroup;
  chroma: ChromaClass;
  contrast: ContrastClass;
}): SeasonKey {
  const { undertone, depthGroup, chroma, contrast } = input;
  const clear = chroma === 'clear';
  const highContrast = contrast === 'high';

  if (undertone === 'warm') {
    if (depthGroup === 'light') return 'Light Spring';
    if (depthGroup === 'medium') return clear ? 'Warm Spring' : 'Warm Autumn';
    return 'Deep Autumn';
  }

  if (undertone === 'cool') {
    if (depthGroup === 'light') return 'Light Summer';
    if (depthGroup === 'medium') {
      return clear || highContrast ? 'Cool Winter' : 'Soft Summer';
    }
    return 'Deep Winter';
  }

  if (undertone === 'neutral') {
    if (depthGroup === 'light') return clear ? 'Clear Spring' : 'Light Summer';
    if (depthGroup === 'medium') return 'Soft Autumn';
    return highContrast ? 'Clear Winter' : 'Deep Autumn';
  }

  // olive
  if (depthGroup === 'deep') return 'Deep Autumn';
  return 'Soft Autumn';
}

/**
 * 0–1 confidence from hue distance to cool/neutral/warm cut-offs.
 * Lower when hue sits within CONFIG.confidenceBoundaryDeg of a threshold.
 */
export function confidence(hue: number): number {
  const { coolMax, neutralMax, oliveHueMin } = CONFIG.hue;
  const boundary = CONFIG.confidenceBoundaryDeg;
  const dist = Math.min(
    Math.abs(hue - coolMax),
    Math.abs(hue - neutralMax),
    Math.abs(hue - oliveHueMin),
  );
  if (dist >= boundary) return 1;
  // Exact on a cut-off → ~0.35; at boundary edge → ~0.9
  return Math.round((0.35 + (0.55 * dist) / boundary) * 100) / 100;
}

export function skinToneLabel(depth: DepthBand, undertone: Undertone): string {
  const depthWord =
    depth === 'very_light'
      ? 'Very Light'
      : depth === 'light'
        ? 'Light'
        : depth === 'intermediate'
          ? 'Medium'
          : depth === 'tan'
            ? 'Tan'
            : depth === 'brown'
              ? 'Deep'
              : 'Deep';
  const toneWord =
    undertone === 'warm'
      ? 'Warm'
      : undertone === 'cool'
        ? 'Cool'
        : undertone === 'olive'
          ? 'Olive'
          : 'Neutral';
  return `${depthWord} ${toneWord}`;
}

export type ClassifyInput = {
  lab: Lab;
  ita: number;
  hue: number;
  chroma: number;
  contrast: number;
};

export type ClassifyResult = {
  depth: DepthBand;
  depthGroup: DepthGroup;
  undertone: Undertone;
  chroma: ChromaClass;
  contrast: ContrastClass;
  season: SeasonKey;
  confidence: number;
  skin_tone: string;
};

/** Full classify pipeline from measured metrics. */
export function classifyMeasured(input: ClassifyInput): ClassifyResult {
  const depth = depthFromIta(input.ita);
  const depthGroup = depthGroupFrom(depth);
  const undertone = undertoneFrom(input.lab, input.hue);
  const chroma = chromaClass(input.chroma);
  const contrast = contrastClass(input.contrast);
  const season = seasonFrom({ undertone, depthGroup, chroma, contrast });
  return {
    depth,
    depthGroup,
    undertone,
    chroma,
    contrast,
    season,
    confidence: confidence(input.hue),
    skin_tone: skinToneLabel(depth, undertone),
  };
}
