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
  if (!key || key.includes('..')) return new Response('The file does not exist.', { status: 404 });
  const object = await env.MEDIA.get(key);
  if (!object) return new Response('The file does not exist.', { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  // A key has a UUID. The content at a URL does not change.
  headers.set('cache-control', 'public, max-age=31536000, immutable');
  headers.set('x-content-type-options', 'nosniff');
  const contentType = headers.get('content-type') ?? '';
  if (contentType.includes('image/svg+xml')) {
    // An uploaded SVG file must not run a script in the site origin.
    headers.set('content-security-policy', "default-src 'none'; sandbox");
  }
  if (request.headers.get('if-none-match') === object.httpEtag) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(object.body, { headers });
}
