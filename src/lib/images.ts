/**
 * Image uploads to R2 and image URL building.
 *
 * Originals are stored in R2 and served from /media/<key>. Resized
 * variants use Cloudflare image transformation URLs:
 *   /cdn-cgi/image/width=800,quality=80,format=auto/media/<key>
 * Transformations need to be enabled for the zone in the Cloudflare
 * dashboard. When they are off, or the site is running somewhere
 * transformations cannot work (localhost, workers.dev), the helper
 * falls back to the original URL so images never break.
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

export function extensionFor(contentType: string): string {
  return MIME_TO_EXT[contentType.split(';')[0].trim().toLowerCase()] ?? 'bin';
}

/**
 * Check the file really is the image type it claims to be, using
 * magic bytes (or an <svg tag for SVG). Returns an error or null.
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
      return startsWith([0xff, 0xd8, 0xff]) ? null : 'File is not a JPEG image.';
    case 'image/png':
      return startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
        ? null
        : 'File is not a PNG image.';
    case 'image/gif':
      return ascii('GIF87a') || ascii('GIF89a') ? null : 'File is not a GIF image.';
    case 'image/webp':
      return ascii('RIFF') && ascii('WEBP', 8) ? null : 'File is not a WebP image.';
    case 'image/avif':
      return ascii('ftyp', 4) && (ascii('avif', 8) || ascii('avis', 8))
        ? null
        : 'File is not an AVIF image.';
    case 'image/svg+xml': {
      const head = new TextDecoder().decode(bytes.slice(0, 1024)).toLowerCase();
      return head.includes('<svg') ? null : 'File is not an SVG image.';
    }
    default:
      return 'Only JPEG, PNG, WebP, GIF, AVIF and SVG images are allowed.';
  }
}

export function makeImageKey(folder: UploadFolder, contentType: string): string {
  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${folder}/${yyyy}/${mm}/${crypto.randomUUID()}.${extensionFor(contentType)}`;
}

/** Public URL of the original image. */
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
  /** Origin the page is being served from, when known. */
  origin?: string;
  /** Value of the IMAGE_TRANSFORMS env var. */
  transformsSetting?: string;
}

/**
 * Build a possibly transformed image URL.
 *
 * Falls back to the original when no transform is requested, when
 * IMAGE_TRANSFORMS is not "on", or when the origin cannot serve
 * /cdn-cgi/image/ (localhost and workers.dev have no zone transforms).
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

/** Serve an object from R2 with long lived cache headers. */
export async function serveMedia(
  env: AppEnv,
  key: string,
  request: Request,
): Promise<Response> {
  if (!key || key.includes('..')) return new Response('Not found', { status: 404 });
  const object = await env.MEDIA.get(key);
  if (!object) return new Response('Not found', { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  // Keys contain a UUID, so content at a URL never changes.
  headers.set('cache-control', 'public, max-age=31536000, immutable');
  headers.set('x-content-type-options', 'nosniff');
  const contentType = headers.get('content-type') ?? '';
  if (contentType.includes('image/svg+xml')) {
    // Uploaded SVG must never run script in the site origin.
    headers.set('content-security-policy', "default-src 'none'; sandbox");
  }
  if (request.headers.get('if-none-match') === object.httpEtag) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(object.body, { headers });
}
