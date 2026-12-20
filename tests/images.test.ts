import { describe, expect, it } from 'vitest';
import {
  imageUrl,
  isSupportedImageType,
  makeImageKey,
  mediaUrl,
  sniffImageProblem,
} from '../src/lib/images';

describe('image urls', () => {
  it('builds original media urls', () => {
    expect(mediaUrl('drawings/2026/12/abc.jpg')).toBe('/media/drawings/2026/12/abc.jpg');
    expect(mediaUrl(null)).toBeNull();
  });

  it('builds transformation urls on a real zone', () => {
    expect(
      imageUrl(
        'drawings/a.jpg',
        { width: 800 },
        { origin: 'https://visheshraghuvanshi.in', transformsSetting: 'on' },
      ),
    ).toBe('/cdn-cgi/image/width=800,quality=82,format=auto/media/drawings/a.jpg');
  });

  it('falls back to the original when transforms cannot work', () => {
    const key = 'drawings/a.jpg';
    expect(imageUrl(key, { width: 800 }, { transformsSetting: 'off' })).toBe(
      '/media/drawings/a.jpg',
    );
    expect(
      imageUrl(key, { width: 800 }, { origin: 'http://localhost:4321' }),
    ).toBe('/media/drawings/a.jpg');
    expect(
      imageUrl(key, { width: 800 }, { origin: 'https://site.workers.dev' }),
    ).toBe('/media/drawings/a.jpg');
    expect(imageUrl(key, {}, { origin: 'https://example.com' })).toBe(
      '/media/drawings/a.jpg',
    );
    expect(imageUrl(null, { width: 800 })).toBeNull();
  });

  it('makes dated uuid keys in the chosen folder', () => {
    expect(makeImageKey('books', 'image/png')).toMatch(
      /^books\/\d{4}\/\d{2}\/[0-9a-f-]+\.png$/,
    );
  });
});

describe('upload sniffing', () => {
  it('accepts real signatures and rejects fakes', () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2]);
    expect(sniffImageProblem(png, 'image/png')).toBeNull();
    expect(sniffImageProblem(new TextEncoder().encode('not a png'), 'image/png')).not.toBeNull();
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    expect(sniffImageProblem(svg, 'image/svg+xml')).toBeNull();
    expect(sniffImageProblem(svg, 'text/html')).not.toBeNull();
  });

  it('only supports image types', () => {
    expect(isSupportedImageType('image/jpeg')).toBe(true);
    expect(isSupportedImageType('application/pdf')).toBe(false);
  });
});
