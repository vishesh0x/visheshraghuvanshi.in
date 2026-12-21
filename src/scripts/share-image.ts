/**
 * The share image is the picture that social apps and chat apps
 * show for a link to the site. These apps do not show SVG images.
 * The browser draws a 1200 x 630 PNG on a canvas with the site
 * fonts. The script uploads the PNG to R2 and saves the key in the
 * share_image_key setting. Pages with no image of their own use it.
 */
import { api, apiUpload } from './api';
import { logoFaviconHref, logoMarkText, logoUsesUpload, logoWordmarkText } from '../lib/logo';
import type { SiteSettings } from '../lib/types';

const WIDTH = 1200;
const HEIGHT = 630;
const PAD = 72;
// The values match the tokens --ink, --paper, --accent and the
// dark theme --ink2 in global.css. A canvas cannot read CSS variables.
const COLOURS = { ink: '#0C0D12', paper: '#F7F5F0', accent: '#F08A1C', ink2: '#CDCAC5' };
const DISPLAY = '"Journal Display", "Journal Display Fallback", sans-serif';
const SERIF = '"Journal Serif", "Journal Serif Fallback", serif';
const UI = '"Journal UI", system-ui, sans-serif';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

/** The function cuts the text to 1 line that fits the width. */
function fitLine(ctx: CanvasRenderingContext2D, text: string, width: number): string {
  if (ctx.measureText(text).width <= width) return text;
  const words = text.split(/\s+/);
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(`${next}…`).width > width) break;
    line = next;
  }
  return `${line || text.slice(0, 40)}…`;
}

function draw(
  canvas: HTMLCanvasElement,
  settings: SiteSettings,
  logo: HTMLImageElement | null,
): void {
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = COLOURS.ink;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // The logo, at the top left.
  const logoSize = 88;
  if (logo) {
    if (logoUsesUpload(settings)) {
      const scale = Math.min(logoSize / logo.naturalWidth, logoSize / logo.naturalHeight) || 1;
      const w = logo.naturalWidth * scale;
      const h = logo.naturalHeight * scale;
      ctx.drawImage(logo, PAD, PAD + (logoSize - h) / 2, w, h);
    } else {
      // The asterisk mark is ink. A paper edge shows it on the ink background.
      ctx.drawImage(logo, PAD, PAD, logoSize, logoSize);
      ctx.strokeStyle = COLOURS.paper;
      ctx.lineWidth = 2;
      ctx.strokeRect(PAD + 1, PAD + 1, logoSize - 2, logoSize - 2);
    }
  } else if (!logoUsesUpload(settings)) {
    // The letter marks show as paper on ink, as in the site footer.
    const text =
      settings.logo_preset === 'wordmark'
        ? logoWordmarkText(settings).slice(0, 2).toUpperCase()
        : logoMarkText(settings);
    ctx.fillStyle = COLOURS.paper;
    if (settings.logo_preset === 'initial-circle') {
      ctx.beginPath();
      ctx.arc(PAD + logoSize / 2, PAD + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(PAD, PAD, logoSize, logoSize);
    }
    ctx.fillStyle = COLOURS.ink;
    ctx.font = `800 ${text.length > 1 ? 36 : 52}px ${DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, PAD + logoSize / 2, PAD + logoSize / 2 + 3);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  // The domain, at the top right.
  ctx.fillStyle = COLOURS.ink2;
  ctx.font = `500 28px ${UI}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(location.host, WIDTH - PAD, PAD + logoSize / 2);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // The name: as large as the width permits.
  const name = settings.display_name.trim() || settings.site_title || location.host;
  let size = 176;
  ctx.font = `800 ${size}px ${DISPLAY}`;
  while (size > 64 && ctx.measureText(name).width > WIDTH - PAD * 2) {
    size -= 4;
    ctx.font = `800 ${size}px ${DISPLAY}`;
  }
  ctx.fillStyle = COLOURS.paper;
  ctx.fillText(fitLine(ctx, name, WIDTH - PAD * 2), PAD, 430);

  // An orange rule, then the tagline.
  ctx.fillStyle = COLOURS.accent;
  ctx.fillRect(PAD, 466, 120, 6);
  const tagline = (settings.tagline || settings.site_title || '').trim();
  if (tagline) {
    ctx.fillStyle = COLOURS.ink2;
    ctx.font = `400 38px ${SERIF}`;
    ctx.fillText(fitLine(ctx, tagline, WIDTH - PAD * 2), PAD, 546);
  }
}

async function renderShareImage(settings: SiteSettings): Promise<Blob | null> {
  await Promise.all([
    document.fonts.load(`800 100px ${DISPLAY}`),
    document.fonts.load(`400 38px ${SERIF}`),
    document.fonts.load(`500 28px ${UI}`),
  ]).catch(() => undefined);
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  // The script draws the letter marks itself. It loads an image only
  // for an uploaded logo and for the asterisk.
  const needsImage = logoUsesUpload(settings) || settings.logo_preset === 'asterisk';
  const logo = needsImage ? await loadImage(logoFaviconHref(settings)) : null;
  draw(canvas, settings, logo);
  const toBlob = () =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  try {
    return await toBlob();
  } catch {
    // Some browsers block a canvas that has an SVG image. Draw again with no logo.
    draw(canvas, settings, null);
    try {
      return await toBlob();
    } catch {
      return null;
    }
  }
}

/**
 * The function makes a new share image, saves its key and removes
 * the old image. It gives the new key, or null if a step fails.
 */
export async function refreshShareImage(settings: SiteSettings): Promise<string | null> {
  try {
    const blob = await renderShareImage(settings);
    if (!blob) return null;
    const file = new File([blob], 'share.png', { type: 'image/png' });
    const upload = await apiUpload<{ key: string }>(file, 'site');
    const oldKey = settings.share_image_key;
    await api('/api/admin/settings', { method: 'PUT', body: { share_image_key: upload.key } });
    if (oldKey && oldKey !== upload.key) {
      await api('/api/admin/media/delete', { method: 'POST', body: { key: oldKey } }).catch(
        () => undefined,
      );
    }
    return upload.key;
  } catch {
    return null;
  }
}
