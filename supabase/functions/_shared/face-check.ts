/**
 * Photo quality gate + skin region boxes for analyze-skin.
 * Gemini finds the face and boxes; colour is measured later from pixels.
 */

import { callGeminiJson } from './ai.ts';

/** Normalised box in image coordinates (0–1). */
export type NormBox = { x: number; y: number; w: number; h: number };

export type FaceRegions = {
  left_cheek: NormBox;
  right_cheek: NormBox;
  forehead: NormBox;
  hair: NormBox | null;
  left_iris: NormBox | null;
  right_iris: NormBox | null;
  eye_white: NormBox | null;
};

export type FaceQuality = {
  face_count: number;
  facing_forward: boolean;
  blur: 'low' | 'medium' | 'high';
  heavy_filter_or_makeup: boolean;
  lighting: 'good' | 'dim' | 'colored' | 'harsh' | 'backlit';
  notes: string;
};

export type CheckFaceResult =
  | { ok: true; regions: FaceRegions; quality: FaceQuality }
  | { ok: false; retake: true; reason: string }
  | { ok: false; error: string; status?: number };

type Box2d = number[] | null | undefined;

const FACE_CHECK_SYSTEM = `You check selfies for a skin-colour app.
Return JSON only. Detect faces and judge the photo. Give bounding boxes as box_2d
[ymin, xmin, ymax, xmax] on a 0-1000 scale for: left_cheek, right_cheek,
forehead (bare skin only: no eyes, brows, hair, beard, glasses, shadows, highlights),
hair (a patch of head hair, or null if bald/covered), left_iris, right_iris,
eye_white (sclera of one eye, or null).`;

const FACE_CHECK_PROMPT =
  'Inspect this selfie. Count faces, judge quality, and return the region boxes.';

/** Gemini responseSchema (OpenAPI-like). */
const FACE_CHECK_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    face_count: { type: 'integer' },
    facing_forward: { type: 'boolean' },
    blur: { type: 'string', enum: ['low', 'medium', 'high'] },
    heavy_filter_or_makeup: { type: 'boolean' },
    lighting: {
      type: 'string',
      enum: ['good', 'dim', 'colored', 'harsh', 'backlit'],
    },
    notes: { type: 'string' },
    regions: {
      type: 'object',
      properties: {
        left_cheek: box2dProperty(),
        right_cheek: box2dProperty(),
        forehead: box2dProperty(),
        hair: nullableBox2dProperty(),
        left_iris: nullableBox2dProperty(),
        right_iris: nullableBox2dProperty(),
        eye_white: nullableBox2dProperty(),
      },
      required: [
        'left_cheek',
        'right_cheek',
        'forehead',
        'hair',
        'left_iris',
        'right_iris',
        'eye_white',
      ],
    },
  },
  required: [
    'face_count',
    'facing_forward',
    'blur',
    'heavy_filter_or_makeup',
    'lighting',
    'notes',
    'regions',
  ],
};

function box2dProperty() {
  return {
    type: 'object',
    properties: {
      box_2d: {
        type: 'array',
        items: { type: 'number' },
        minItems: 4,
        maxItems: 4,
        description: '[ymin, xmin, ymax, xmax] on a 0-1000 scale',
      },
    },
    required: ['box_2d'],
  };
}

function nullableBox2dProperty() {
  return {
    type: 'object',
    nullable: true,
    properties: {
      box_2d: {
        type: 'array',
        items: { type: 'number' },
        minItems: 4,
        maxItems: 4,
        description: '[ymin, xmin, ymax, xmax] on a 0-1000 scale',
      },
    },
    required: ['box_2d'],
  };
}

/** Convert Gemini box_2d [ymin, xmin, ymax, xmax] (0–1000) → {x,y,w,h} (0–1). */
export function box2dToNorm(box2d: Box2d): NormBox | null {
  if (!Array.isArray(box2d) || box2d.length < 4) return null;
  const ymin = Number(box2d[0]);
  const xmin = Number(box2d[1]);
  const ymax = Number(box2d[2]);
  const xmax = Number(box2d[3]);
  if (![ymin, xmin, ymax, xmax].every((n) => Number.isFinite(n))) return null;

  const y0 = clamp01(ymin / 1000);
  const x0 = clamp01(xmin / 1000);
  const y1 = clamp01(ymax / 1000);
  const x1 = clamp01(xmax / 1000);
  const w = Math.max(0, x1 - x0);
  const h = Math.max(0, y1 - y0);
  if (w <= 0 || h <= 0) return null;
  return { x: x0, y: y0, w, h };
}

function clamp01(n: number) {
  return Math.min(1, Math.max(0, n));
}

function readRegionBox(raw: unknown): NormBox | null {
  if (raw == null) return null;
  if (Array.isArray(raw)) return box2dToNorm(raw);
  if (typeof raw === 'object') {
    const obj = raw as { box_2d?: Box2d };
    return box2dToNorm(obj.box_2d);
  }
  return null;
}

function retakeReason(quality: FaceQuality): string | null {
  if (quality.face_count === 0) {
    return "We couldn't find a face. Fill the oval with your face.";
  }
  if (quality.face_count > 1) {
    return 'Only one face please.';
  }
  if (!quality.facing_forward) {
    return 'Look straight at the camera.';
  }
  if (quality.blur === 'high') {
    return 'The photo is blurry. Hold the phone steady.';
  }
  if (quality.heavy_filter_or_makeup) {
    return 'Please remove filters or heavy makeup for an accurate scan.';
  }
  if (quality.lighting !== 'good') {
    return 'Face a window in daylight and avoid yellow bulbs.';
  }
  return null;
}

function parseBlur(value: unknown): FaceQuality['blur'] {
  if (value === 'low' || value === 'medium' || value === 'high') return value;
  return 'medium';
}

function parseLighting(value: unknown): FaceQuality['lighting'] {
  if (
    value === 'good' ||
    value === 'dim' ||
    value === 'colored' ||
    value === 'harsh' ||
    value === 'backlit'
  ) {
    return value;
  }
  return 'dim';
}

export async function checkFace(
  imageBase64: string,
  mimeType = 'image/jpeg',
): Promise<CheckFaceResult> {
  const vision = await callGeminiJson({
    system: FACE_CHECK_SYSTEM,
    prompt: FACE_CHECK_PROMPT,
    imageBase64,
    mimeType,
    schema: FACE_CHECK_SCHEMA,
  });

  if (!vision.ok) {
    return {
      ok: false,
      error: vision.error,
      status: vision.status,
    };
  }

  const data = vision.data;
  const quality: FaceQuality = {
    face_count: Math.max(0, Math.round(Number(data.face_count) || 0)),
    facing_forward: Boolean(data.facing_forward),
    blur: parseBlur(data.blur),
    heavy_filter_or_makeup: Boolean(data.heavy_filter_or_makeup),
    lighting: parseLighting(data.lighting),
    notes: typeof data.notes === 'string' ? data.notes : '',
  };

  const reason = retakeReason(quality);
  if (reason) {
    return { ok: false, retake: true, reason };
  }

  const rawRegions = (data.regions ?? {}) as Record<string, unknown>;
  const left_cheek = readRegionBox(rawRegions.left_cheek);
  const right_cheek = readRegionBox(rawRegions.right_cheek);
  const forehead = readRegionBox(rawRegions.forehead);

  if (!left_cheek || !right_cheek || !forehead) {
    return {
      ok: false,
      retake: true,
      reason: "We couldn't find a face. Fill the oval with your face.",
    };
  }

  const regions: FaceRegions = {
    left_cheek,
    right_cheek,
    forehead,
    hair: readRegionBox(rawRegions.hair),
    left_iris: readRegionBox(rawRegions.left_iris),
    right_iris: readRegionBox(rawRegions.right_iris),
    eye_white: readRegionBox(rawRegions.eye_white),
  };

  return { ok: true, regions, quality };
}
