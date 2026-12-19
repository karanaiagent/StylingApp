import { Platform } from 'react-native';
import { unzlibSync, zlibSync } from 'fflate';
import * as FileSystem from 'expo-file-system/legacy';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { REMIX_MATCH_VERSION } from '@/lib/constants';
import type { RemixLook, RemixLookPiece } from '@/lib/remix-engine';
import {
  resolveOutfitRenderUri,
  saveWardrobeImage,
} from '@/lib/wardrobe-image-store';

const COVER_WIDTH = 900;
const COVER_HEIGHT = 1200;
const COVER_BG = { r: 247, g: 241, b: 234, a: 255 };

type Slot = { x: number; y: number; w: number; h: number };

type RgbaImage = {
  width: number;
  height: number;
  data: Uint8Array;
};

export function lookCoverImageId(lookId: string) {
  return `look-cover-${lookId}`;
}

/** A look cover is real only when it resolves to a displayable image. */
export function resolvedLookCoverUri(look: RemixLook) {
  if (!look.coverUri) return '';
  const coverId = lookCoverImageId(look.id);
  const rendered = resolveOutfitRenderUri(coverId, look.coverUri);
  if (rendered) return rendered;
  if (
    !look.coverUri.startsWith('wardrobe-img:') &&
    !look.coverUri.startsWith('data:')
  ) {
    return look.coverUri;
  }
  return '';
}

function isRenderUri(uri?: string) {
  return Boolean(uri && !uri.startsWith('wardrobe-img:') && !uri.startsWith('data:'));
}

/**
 * Prefer the garment crop. A full outfit photo is only used when that upload
 * is a single closet item — never as one tile in a multi-outfit collage.
 */
function garmentUri(piece: RemixLookPiece) {
  const crop = resolveOutfitRenderUri(piece.id, piece.imageUri);
  if (isRenderUri(crop) && crop !== resolveOutfitRenderUri(piece.outfitId)) {
    return crop!;
  }

  const outfitUri = resolveOutfitRenderUri(piece.outfitId);
  const fallback =
    (isRenderUri(piece.imageUri) ? piece.imageUri : '') ||
    (isRenderUri(crop) ? crop! : '');

  // Restored closet items store one garment image per item id.
  if (fallback && (!outfitUri || fallback !== outfitUri || piece.id === piece.outfitId)) {
    return fallback;
  }
  if (crop && isRenderUri(crop) && piece.outfitId.startsWith('manual-')) {
    return crop;
  }
  return '';
}

function uniqueGarmentPieces(pieces: RemixLookPiece[]) {
  const seen = new Set<string>();
  const unique: RemixLookPiece[] = [];
  for (const piece of pieces) {
    const uri = garmentUri(piece);
    if (!uri || seen.has(uri)) continue;
    seen.add(uri);
    unique.push(piece);
  }
  return unique;
}

function singleFallbackUri(look: RemixLook) {
  for (const piece of look.pieces ?? []) {
    const uri =
      garmentUri(piece) ||
      resolveOutfitRenderUri(piece.id, piece.imageUri) ||
      resolveOutfitRenderUri(piece.outfitId, piece.imageUri) ||
      piece.imageUri;
    if (isRenderUri(uri)) return uri!;
  }
  return '';
}

/** Outfit-style placement so the finished cover reads as one look, not a tile grid. */
function slotsForPieces(pieces: RemixLookPiece[]): Slot[] {
  const hasDress = pieces.some((piece) => piece.category === 'dress');
  if (hasDress) {
    return pieces.map((piece) => {
      if (piece.category === 'dress') return { x: 0.18, y: 0.06, w: 0.64, h: 0.62 };
      if (piece.category === 'shoes') return { x: 0.28, y: 0.72, w: 0.44, h: 0.22 };
      if (piece.category === 'bag') return { x: 0.68, y: 0.42, w: 0.26, h: 0.28 };
      if (piece.category === 'jewellery') return { x: 0.06, y: 0.18, w: 0.22, h: 0.18 };
      return { x: 0.08, y: 0.7, w: 0.28, h: 0.22 };
    });
  }

  return pieces.map((piece) => {
    if (piece.category === 'outerwear') return { x: 0.12, y: 0.05, w: 0.5, h: 0.4 };
    if (piece.category === 'top') return { x: 0.22, y: 0.08, w: 0.56, h: 0.36 };
    if (piece.category === 'bottom') return { x: 0.24, y: 0.42, w: 0.52, h: 0.34 };
    if (piece.category === 'shoes') return { x: 0.28, y: 0.76, w: 0.44, h: 0.18 };
    if (piece.category === 'bag') return { x: 0.68, y: 0.46, w: 0.26, h: 0.26 };
    if (piece.category === 'jewellery') return { x: 0.06, y: 0.2, w: 0.2, h: 0.16 };
    return { x: 0.1, y: 0.7, w: 0.24, h: 0.2 };
  });
}

function base64ToBytes(base64: string): Uint8Array {
  const cleaned = base64.includes(',') ? base64.split(',')[1]! : base64;
  if (typeof globalThis.atob === 'function') {
    const binary = globalThis.atob(cleaned);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const sanitized = cleaned.replace(/[^A-Za-z0-9+/=]/g, '');
  const output: number[] = [];
  for (let i = 0; i < sanitized.length; i += 4) {
    const a = alphabet.indexOf(sanitized[i]!);
    const b = alphabet.indexOf(sanitized[i + 1]!);
    const c = sanitized[i + 2] === '=' ? -1 : alphabet.indexOf(sanitized[i + 2]!);
    const d = sanitized[i + 3] === '=' ? -1 : alphabet.indexOf(sanitized[i + 3]!);
    output.push((a << 2) | (b >> 4));
    if (c >= 0) output.push(((b & 15) << 4) | (c >> 2));
    if (d >= 0) output.push(((c & 3) << 6) | d);
  }
  return Uint8Array.from(output);
}

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof globalThis.btoa === 'function') {
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]!);
    return globalThis.btoa(binary);
  }
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let output = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i]!;
    const b = i + 1 < bytes.length ? bytes[i + 1]! : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2]! : 0;
    const triple = (a << 16) | (b << 8) | c;
    output += alphabet[(triple >> 18) & 63];
    output += alphabet[(triple >> 12) & 63];
    output += i + 1 < bytes.length ? alphabet[(triple >> 6) & 63] : '=';
    output += i + 2 < bytes.length ? alphabet[triple & 63] : '=';
  }
  return output;
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc ^= bytes[i]!;
    for (let bit = 0; bit < 8; bit += 1) {
      const mask = -(crc & 1);
      crc = (crc >>> 1) ^ (0xedb88320 & mask);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeU32(target: Uint8Array, offset: number, value: number) {
  target[offset] = (value >>> 24) & 255;
  target[offset + 1] = (value >>> 16) & 255;
  target[offset + 2] = (value >>> 8) & 255;
  target[offset + 3] = value & 255;
}

function readU32(bytes: Uint8Array, offset: number) {
  return (
    ((bytes[offset]! << 24) | (bytes[offset + 1]! << 16) | (bytes[offset + 2]! << 8) | bytes[offset + 3]!) >>>
    0
  );
}

function paeth(a: number, b: number, c: number) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePng(bytes: Uint8Array): RgbaImage {
  if (bytes.length < 8) throw new Error('Invalid PNG');
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idat: Uint8Array[] = [];

  while (offset + 8 <= bytes.length) {
    const length = readU32(bytes, offset);
    const type = String.fromCharCode(
      bytes[offset + 4]!,
      bytes[offset + 5]!,
      bytes[offset + 6]!,
      bytes[offset + 7]!,
    );
    const dataStart = offset + 8;
    const data = bytes.subarray(dataStart, dataStart + length);
    if (type === 'IHDR') {
      width = readU32(data, 0);
      height = readU32(data, 4);
      bitDepth = data[8]!;
      colorType = data[9]!;
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset = dataStart + length + 4;
  }

  if (!width || !height || bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) {
    throw new Error('Unsupported PNG');
  }

  const compressed = new Uint8Array(idat.reduce((sum, chunk) => sum + chunk.length, 0));
  let cursor = 0;
  for (const chunk of idat) {
    compressed.set(chunk, cursor);
    cursor += chunk.length;
  }

  const inflated = unzlibSync(compressed);
  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const rgba = new Uint8Array(width * height * 4);
  let src = 0;
  let prev = new Uint8Array(stride);

  for (let y = 0; y < height; y += 1) {
    const filter = inflated[src]!;
    src += 1;
    const row = inflated.subarray(src, src + stride);
    src += stride;
    const recon = new Uint8Array(stride);
    for (let i = 0; i < stride; i += 1) {
      const left = i >= bpp ? recon[i - bpp]! : 0;
      const up = prev[i]!;
      const upLeft = i >= bpp ? prev[i - bpp]! : 0;
      const raw = row[i]!;
      if (filter === 0) recon[i] = raw;
      else if (filter === 1) recon[i] = (raw + left) & 255;
      else if (filter === 2) recon[i] = (raw + up) & 255;
      else if (filter === 3) recon[i] = (raw + Math.floor((left + up) / 2)) & 255;
      else recon[i] = (raw + paeth(left, up, upLeft)) & 255;
    }
    for (let x = 0; x < width; x += 1) {
      const dest = (y * width + x) * 4;
      const srcPx = x * bpp;
      rgba[dest] = recon[srcPx]!;
      rgba[dest + 1] = recon[srcPx + 1]!;
      rgba[dest + 2] = recon[srcPx + 2]!;
      rgba[dest + 3] = bpp === 4 ? recon[srcPx + 3]! : 255;
    }
    prev = recon;
  }

  return { width, height, data: rgba };
}

function encodePng(image: RgbaImage): Uint8Array {
  const stride = image.width * 4;
  const raw = new Uint8Array((stride + 1) * image.height);
  for (let y = 0; y < image.height; y += 1) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    raw.set(image.data.subarray(y * stride, y * stride + stride), rowStart + 1);
  }
  const compressed = zlibSync(raw);

  const signature = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = new Uint8Array(13);
  writeU32(ihdr, 0, image.width);
  writeU32(ihdr, 4, image.height);
  ihdr[8] = 8;
  ihdr[9] = 6;

  const chunks = [
    ['IHDR', ihdr],
    ['IDAT', compressed],
    ['IEND', new Uint8Array()],
  ] as const;

  let total = signature.length;
  for (const [, data] of chunks) total += 12 + data.length;
  const out = new Uint8Array(total);
  out.set(signature, 0);
  let offset = signature.length;
  for (const [type, data] of chunks) {
    writeU32(out, offset, data.length);
    out[offset + 4] = type.charCodeAt(0);
    out[offset + 5] = type.charCodeAt(1);
    out[offset + 6] = type.charCodeAt(2);
    out[offset + 7] = type.charCodeAt(3);
    out.set(data, offset + 8);
    const crcBytes = new Uint8Array(4 + data.length);
    crcBytes[0] = type.charCodeAt(0);
    crcBytes[1] = type.charCodeAt(1);
    crcBytes[2] = type.charCodeAt(2);
    crcBytes[3] = type.charCodeAt(3);
    crcBytes.set(data, 4);
    writeU32(out, offset + 8 + data.length, crc32(crcBytes));
    offset += 12 + data.length;
  }
  return out;
}

function drawContain(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  imageWidth: number,
  imageHeight: number,
  slot: Slot,
) {
  const boxX = slot.x * COVER_WIDTH;
  const boxY = slot.y * COVER_HEIGHT;
  const boxW = slot.w * COVER_WIDTH;
  const boxH = slot.h * COVER_HEIGHT;
  const scale = Math.min(boxW / imageWidth, boxH / imageHeight);
  const drawW = imageWidth * scale;
  const drawH = imageHeight * scale;
  ctx.drawImage(image, boxX + (boxW - drawW) / 2, boxY + (boxH - drawH) / 2, drawW, drawH);
}

async function loadHtmlImage(uri: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    if (!uri.startsWith('blob:') && !uri.startsWith('data:')) {
      image.crossOrigin = 'anonymous';
    }
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not load look piece image'));
    image.src = uri;
  });
}

async function renderCoverOnWeb(pieces: RemixLookPiece[]): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = COVER_WIDTH;
  canvas.height = COVER_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not create look image');

  ctx.fillStyle = '#F7F1EA';
  ctx.fillRect(0, 0, COVER_WIDTH, COVER_HEIGHT);

  const slots = slotsForPieces(pieces);
  for (let index = 0; index < pieces.length; index += 1) {
    const uri = garmentUri(pieces[index]!);
    if (!uri) continue;
    try {
      const image = await loadHtmlImage(uri);
      drawContain(
        ctx,
        image,
        image.naturalWidth || image.width,
        image.naturalHeight || image.height,
        slots[index]!,
      );
    } catch {
      // Skip a missing piece rather than failing the whole look cover.
    }
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (value) => (value ? resolve(value) : reject(new Error('Could not encode look image'))),
      'image/jpeg',
      0.92,
    );
  });
  return URL.createObjectURL(blob);
}

function blitContain(target: RgbaImage, source: RgbaImage, slot: Slot) {
  const boxX = Math.round(slot.x * COVER_WIDTH);
  const boxY = Math.round(slot.y * COVER_HEIGHT);
  const boxW = Math.round(slot.w * COVER_WIDTH);
  const boxH = Math.round(slot.h * COVER_HEIGHT);
  const scale = Math.min(boxW / source.width, boxH / source.height);
  const drawW = Math.max(1, Math.round(source.width * scale));
  const drawH = Math.max(1, Math.round(source.height * scale));
  const dx = boxX + Math.round((boxW - drawW) / 2);
  const dy = boxY + Math.round((boxH - drawH) / 2);

  for (let y = 0; y < drawH; y += 1) {
    const srcY = Math.min(source.height - 1, Math.floor((y / drawH) * source.height));
    const destY = dy + y;
    if (destY < 0 || destY >= COVER_HEIGHT) continue;
    for (let x = 0; x < drawW; x += 1) {
      const srcX = Math.min(source.width - 1, Math.floor((x / drawW) * source.width));
      const destX = dx + x;
      if (destX < 0 || destX >= COVER_WIDTH) continue;
      const srcIdx = (source.width * srcY + srcX) * 4;
      const destIdx = (COVER_WIDTH * destY + destX) * 4;
      const alpha = source.data[srcIdx + 3]! / 255;
      target.data[destIdx] = Math.round(source.data[srcIdx]! * alpha + target.data[destIdx]! * (1 - alpha));
      target.data[destIdx + 1] = Math.round(
        source.data[srcIdx + 1]! * alpha + target.data[destIdx + 1]! * (1 - alpha),
      );
      target.data[destIdx + 2] = Math.round(
        source.data[srcIdx + 2]! * alpha + target.data[destIdx + 2]! * (1 - alpha),
      );
      target.data[destIdx + 3] = 255;
    }
  }
}

async function loadPieceImage(uri: string): Promise<RgbaImage | null> {
  try {
    const context = ImageManipulator.manipulate(uri);
    context.resize({ width: 640 });
    const renderedImage = await context.renderAsync();
    const rendered = await renderedImage.saveAsync({
      compress: 1,
      format: SaveFormat.PNG,
      base64: true,
    });
    if (!rendered.base64) return null;
    return decodePng(base64ToBytes(rendered.base64));
  } catch {
    return null;
  }
}

async function renderCoverOnNative(pieces: RemixLookPiece[]): Promise<string> {
  const canvas: RgbaImage = {
    width: COVER_WIDTH,
    height: COVER_HEIGHT,
    data: new Uint8Array(COVER_WIDTH * COVER_HEIGHT * 4),
  };
  for (let i = 0; i < canvas.data.length; i += 4) {
    canvas.data[i] = COVER_BG.r;
    canvas.data[i + 1] = COVER_BG.g;
    canvas.data[i + 2] = COVER_BG.b;
    canvas.data[i + 3] = COVER_BG.a;
  }

  const slots = slotsForPieces(pieces);
  for (let index = 0; index < pieces.length; index += 1) {
    const uri = garmentUri(pieces[index]!);
    if (!uri) continue;
    const image = await loadPieceImage(uri);
    if (!image) continue;
    blitContain(canvas, image, slots[index]!);
  }

  const encoded = encodePng(canvas);
  const dest = `${FileSystem.cacheDirectory}look-cover-${Date.now()}.png`;
  await FileSystem.writeAsStringAsync(dest, bytesToBase64(encoded), {
    encoding: FileSystem.EncodingType.Base64,
  });
  return dest;
}

/** Render one look into a single image and persist it for the Looks grid. */
export async function renderAndSaveLookCover(look: RemixLook): Promise<string> {
  const garments = uniqueGarmentPieces(look.pieces ?? []).slice(0, 6);
  const imageId = lookCoverImageId(look.id);

  // One garment image is already a single clear look photo — do not collage it.
  if (garments.length === 1) {
    const sourceUri = garmentUri(garments[0]!);
    if (!sourceUri) return '';
    await saveWardrobeImage(imageId, sourceUri);
    return resolveOutfitRenderUri(imageId, sourceUri) || sourceUri;
  }

  if (garments.length >= 2) {
    const sourceUri =
      Platform.OS === 'web' ? await renderCoverOnWeb(garments) : await renderCoverOnNative(garments);
    await saveWardrobeImage(imageId, sourceUri);
    return resolveOutfitRenderUri(imageId, sourceUri) || sourceUri;
  }

  const fallback = singleFallbackUri(look);
  if (!fallback) return '';
  await saveWardrobeImage(imageId, fallback);
  return resolveOutfitRenderUri(imageId, fallback) || fallback;
}

export async function attachLookCovers(looks: RemixLook[]): Promise<RemixLook[]> {
  const next: RemixLook[] = [];
  for (const look of looks) {
    const existing = resolveOutfitRenderUri(lookCoverImageId(look.id), look.coverUri);
    if (existing && look.matchVersion === REMIX_MATCH_VERSION) {
      next.push({ ...look, coverUri: existing });
      continue;
    }
    try {
      const coverUri = await renderAndSaveLookCover(look);
      if (coverUri) {
        next.push({ ...look, coverUri });
        continue;
      }
    } catch {
      // Fall through to a single source image so the look still appears.
    }
    const fallback = singleFallbackUri(look);
    if (fallback) next.push({ ...look, coverUri: fallback });
  }
  return next;
}
