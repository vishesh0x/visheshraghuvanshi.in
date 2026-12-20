/**
 * The code uploads images to R2. The code makes image URLs.
 *
 * R2 stores each original image. The site gives the image from
 * /media/<key>. A resized image uses a Cloudflare image
 * transformation URL:
 *   /cdn-cgi/image/width=800,quality=80,format=auto/media/<key>
 * The owner must enable transformations for the zone in the
 * Cloudflare dashboard. The helper uses the original URL if
 * transformations are inactive. The helper also uses the original
 * URL on localhost and workers.dev. Images then still work.
 */
import type { AppEnv } from './types';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export const UPLOAD_FOLDERS = [
  'drawings',
  'books',
  'life',
  'proof',
  'milestones',
  'site',
  'misc',
] as const;
export type UploadFolder = (typeof UPLOAD_FOLDERS)[number];

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'image/svg+xml': 'svg',
};

export function isSupportedImageType(contentType: string): boolean {
  return contentType.split(';')[0].trim().toLowerCase() in MIME_TO_EXT;
}

/** The function gives the normalized allowlist type, or null. */
export function normalizedImageType(contentType: string): string | null {
  const type = contentType.split(';')[0].trim().toLowerCase();
  return type in MIME_TO_EXT ? type : null;
}

export function extensionFor(contentType: string): string {
  return MIME_TO_EXT[contentType.split(';')[0].trim().toLowerCase()] ?? 'bin';
}

/**
 * The function checks the file type with magic bytes. The function
 * checks an SVG file for an <svg tag. The function returns an error
 * message or null.
 */
export function sniffImageProblem(
  bytes: Uint8Array,
  contentType: string,
): string | null {
  const type = contentType.split(';')[0].trim().toLowerCase();
  const startsWith = (signature: number[], offset = 0) =>
    signature.every((byte, i) => bytes[offset + i] === byte);
  const ascii = (text: string, offset = 0) =>
    startsWith([...text].map((ch) => ch.charCodeAt(0)), offset);

  switch (type) {
    case 'image/jpeg':
      return startsWith([0xff, 0xd8, 0xff]) ? null : 'The file is not a JPEG image. Select a JPEG image.';
    case 'image/png':
      return startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
        ? null
        : 'The file is not a PNG image. Select a PNG image.';
    case 'image/gif':
      return ascii('GIF87a') || ascii('GIF89a') ? null : 'The file is not a GIF image. Select a GIF image.';
    case 'image/webp':
      return ascii('RIFF') && ascii('WEBP', 8) ? null : 'The file is not a WebP image. Select a WebP image.';
    case 'image/avif':
      return ascii('ftyp', 4) && (ascii('avif', 8) || ascii('avis', 8))
        ? null
        : 'The file is not an AVIF image. Select an AVIF image.';
    case 'image/svg+xml': {
      const head = new TextDecoder().decode(bytes.slice(0, 1024)).toLowerCase();
      return head.includes('<svg') ? null : 'The file is not an SVG image. Select an SVG image.';
    }
    default:
      return 'Use only a JPEG, PNG, WebP, GIF, AVIF, or SVG image.';
  }
}


/**
 * The function removes photo metadata from an upload.
 * JPEG APP1 segments hold EXIF and XMP data.
 * PNG text and EXIF chunks hold metadata.
 * WebP EXIF and XMP chunks hold metadata.
 * Other types return with no change.
 */
export function stripImageMetadata(
  bytes: Uint8Array,
  contentType: string,
): Uint8Array {
  const type = normalizedImageType(contentType);
  if (type === 'image/jpeg') return stripJpeg(bytes);
  if (type === 'image/png') return stripPng(bytes);
  if (type === 'image/webp') return stripWebp(bytes);
  return bytes;
}

function stripJpeg(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return bytes;
  const parts: Uint8Array[] = [bytes.slice(0, 2)];
  let offset = 2;
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) break;
    const marker = bytes[offset + 1];
    // SOS starts the compressed scan. Keep the rest as 1 part.
    if (marker === 0xda) {
      parts.push(bytes.slice(offset));
      offset = bytes.length;
      break;
    }
    // Standalone markers have no length field.
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      parts.push(bytes.slice(offset, offset + 2));
      offset += 2;
      continue;
    }
    const length = (bytes[offset + 2] << 8) | bytes[offset + 3];
    if (length < 2 || offset + 2 + length > bytes.length) break;
    // APP1 (0xe1) holds EXIF and XMP. APP0 holds JFIF data.
    if (marker !== 0xe1) {
      parts.push(bytes.slice(offset, offset + 2 + length));
    }
    offset += 2 + length;
  }
  if (offset < bytes.length && parts.length > 1) {
    // A parse stop keeps the tail. The sniff test already passed.
    const joined = parts.reduce((sum, part) => sum + part.length, 0);
    if (joined <= 2) return bytes;
    parts.push(bytes.slice(offset));
  }
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

function stripPng(bytes: Uint8Array): Uint8Array {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length < 8 || !signature.every((b, i) => bytes[i] === b)) return bytes;
  const drop = new Set(['eXIf', 'tEXt', 'iTXt', 'zTXt']);
  const parts: Uint8Array[] = [bytes.slice(0, 8)];
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length =
      (bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3];
    const type = String.fromCharCode(
      bytes[offset + 4],
      bytes[offset + 5],
      bytes[offset + 6],
      bytes[offset + 7],
    );
    const total = 12 + length;
    if (length < 0 || offset + total > bytes.length) return bytes;
    if (!drop.has(type)) parts.push(bytes.slice(offset, offset + total));
    offset += total;
    if (type === 'IEND') break;
  }
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

function stripWebp(bytes: Uint8Array): Uint8Array {
  const ascii = (start: number, text: string) =>
    [...text].every((ch, i) => bytes[start + i] === ch.charCodeAt(0));
  if (bytes.length < 12 || !ascii(0, 'RIFF') || !ascii(8, 'WEBP')) return bytes;
  const drop = new Set(['EXIF', 'XMP ']);
  const parts: Uint8Array[] = [];
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const type = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3],
    );
    const length =
      bytes[offset + 4] |
      (bytes[offset + 5] << 8) |
      (bytes[offset + 6] << 16) |
      (bytes[offset + 7] << 24);
    const total = 8 + length + (length % 2);
    if (length < 0 || offset + total > bytes.length) return bytes;
    if (!drop.has(type)) parts.push(bytes.slice(offset, offset + total));
    offset += total;
  }
  const bodyLength = 4 + parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(8 + bodyLength);
  out.set(bytes.slice(0, 8), 0);
  // RIFF size counts all bytes after the size field.
  const riffSize = bodyLength;
  out[4] = riffSize & 0xff;
  out[5] = (riffSize >> 8) & 0xff;
  out[6] = (riffSize >> 16) & 0xff;
  out[7] = (riffSize >> 24) & 0xff;
  out.set(new TextEncoder().encode('WEBP'), 8);
  let at = 12;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

export function makeImageKey(folder: UploadFolder, contentType: string): string {
  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${folder}/${yyyy}/${mm}/${crypto.randomUUID()}.${extensionFor(contentType)}`;
}

/** The function gives the public URL of the original image. */
export function mediaUrl(key: string | null | undefined): string | null {
  if (!key) return null;
  return `/media/${key.split('/').map(encodeURIComponent).join('/')}`;
}

export interface ImageTransformOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'auto' | 'webp' | 'avif' | 'jpeg' | 'png';
  fit?: 'cover' | 'contain' | 'scale-down' | 'crop' | 'pad';
}

export interface ImageUrlContext {
  /** The origin of the page, if the caller knows the origin. */
  origin?: string;
  /** The value of the IMAGE_TRANSFORMS env var. */
  transformsSetting?: string;
}

/**
 * The function makes an image URL. The URL can use a transformation.
 *
 * The function uses the original URL without a transformation
 * request. The function uses the original URL if IMAGE_TRANSFORMS
 * does not have the value "on". The function uses the original URL
 * if the origin cannot give /cdn-cgi/image/. Localhost and
 * workers.dev have no zone transformations.
 */
export function imageUrl(
  key: string | null | undefined,
  options: ImageTransformOptions = {},
  context: ImageUrlContext = {},
): string | null {
  const original = mediaUrl(key);
  if (!original) return null;

  const parts: string[] = [];
  if (options.width) parts.push(`width=${Math.round(options.width)}`);
  if (options.height) parts.push(`height=${Math.round(options.height)}`);
  if (options.fit) parts.push(`fit=${options.fit}`);
  parts.push(`quality=${options.quality ?? 82}`);
  parts.push(`format=${options.format ?? 'auto'}`);
  if (!options.width && !options.height) return original;

  if (context.transformsSetting !== undefined && context.transformsSetting !== 'on') {
    return original;
  }
  if (context.origin) {
    let host = '';
    try {
      host = new URL(context.origin).hostname;
    } catch {
      return original;
    }
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.endsWith('.workers.dev') ||
      host.endsWith('.pages.dev')
    ) {
      return original;
    }
  }
  return `/cdn-cgi/image/${parts.join(',')}${original}`;
}

/** The function gives an object from R2. The response has cache headers with a long life. */
export async function serveMedia(
  env: AppEnv,
  key: string,
  request: Request,
): Promise<Response> {
  // Only upload folders and demo images are public.
  // A private object in the bucket stays private here.
  const publicKey =
    /^(drawings|books|life|proof|milestones|site|misc|demo)\//.test(key) &&
    !key.includes('..') &&
    !key.includes('\\');
  if (!key || !publicKey) return new Response('The file does not exist.', { status: 404 });
  const object = await env.MEDIA.get(key);
  if (!object) return new Response('The file does not exist.', { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  // A key has a UUID. The content at a URL does not change.
  headers.set('cache-control', 'public, max-age=31536000, immutable');
  headers.set('x-content-type-options', 'nosniff');
  headers.set('x-frame-options', 'DENY');
  headers.set('referrer-policy', 'strict-origin-when-cross-origin');
  headers.set('cross-origin-resource-policy', 'cross-origin');
  const storedType = headers.get('content-type') ?? '';
  const normalized = normalizedImageType(storedType);
  if (normalized) headers.set('content-type', normalized);
  // An uploaded file must not run a script in the site origin.
  // The rule covers SVG files with any type case.
  headers.set('content-security-policy', "default-src 'none'; sandbox");
  if (request.headers.get('if-none-match') === object.httpEtag) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(object.body, { headers });
}
