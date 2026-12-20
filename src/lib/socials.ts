/**
 * Social links: the known platforms the dashboard offers as fixed
 * rows, plus custom label and URL rows. The kind decides which hand
 * drawn icon is shown in the footer and on the contact page. Older
 * links saved before kinds existed are recognised from their label
 * or URL, so nothing the owner already saved loses its icon.
 */
import type { SocialKind, SocialLink } from './types';

export interface SocialPlatform {
  kind: Exclude<SocialKind, 'custom'>;
  label: string;
  icon: string;
  placeholder: string;
  hint: string;
}

export const SOCIAL_PLATFORMS: SocialPlatform[] = [
  {
    kind: 'instagram',
    label: 'Instagram',
    icon: 'instagram',
    placeholder: 'https://instagram.com/yourname',
    hint: 'Leave empty to hide it everywhere.',
  },
  {
    kind: 'github',
    label: 'GitHub',
    icon: 'github',
    placeholder: 'https://github.com/yourname',
    hint: 'Leave empty to hide it everywhere.',
  },
  {
    kind: 'x',
    label: 'X',
    icon: 'x-social',
    placeholder: 'https://x.com/yourname',
    hint: 'Leave empty to hide it everywhere.',
  },
  {
    kind: 'linkedin',
    label: 'LinkedIn',
    icon: 'linkedin',
    placeholder: 'https://linkedin.com/in/yourname',
    hint: 'Leave empty to hide it everywhere.',
  },
  {
    kind: 'youtube',
    label: 'YouTube',
    icon: 'youtube',
    placeholder: 'https://youtube.com/@yourname',
    hint: 'Leave empty to hide it everywhere.',
  },
  {
    kind: 'email',
    label: 'Email',
    icon: 'mail',
    placeholder: 'mailto:you@example.com',
    hint: 'A mailto: link. Leave empty to hide it.',
  },
  {
    kind: 'website',
    label: 'Website',
    icon: 'globe',
    placeholder: 'https://your-other-site.example',
    hint: 'Your portfolio or other site, for example a .cv page.',
  },
];

export const SOCIAL_KINDS: SocialKind[] = [
  ...SOCIAL_PLATFORMS.map((platform) => platform.kind),
  'custom',
];

/** Work out the kind of a link that was saved without one. */
export function inferSocialKind(link: SocialLink): SocialKind {
  if (link.kind && SOCIAL_KINDS.includes(link.kind)) return link.kind;
  const url = link.url.trim().toLowerCase();
  const label = link.label.trim().toLowerCase();
  if (url.startsWith('mailto:') || label === 'email' || label === 'mail') return 'email';
  let host = '';
  try {
    host = new URL(url).hostname.replace(/^www\./, '');
  } catch {
    host = '';
  }
  if (host === 'instagram.com' || label.includes('instagram')) return 'instagram';
  if (host === 'github.com' || label.includes('github')) return 'github';
  if (host === 'x.com' || host === 'twitter.com' || label === 'x' || label.includes('twitter')) {
    return 'x';
  }
  if (host.endsWith('linkedin.com') || label.includes('linkedin')) return 'linkedin';
  if (host === 'youtube.com' || host === 'youtu.be' || label.includes('youtube')) {
    return 'youtube';
  }
  if (
    label.includes('website') ||
    label.includes('portfolio') ||
    label.endsWith('.cv') ||
    label.includes('.cv')
  ) {
    return 'website';
  }
  return 'custom';
}

export function socialIcon(link: SocialLink): string {
  const kind = inferSocialKind(link);
  return SOCIAL_PLATFORMS.find((platform) => platform.kind === kind)?.icon ?? 'link';
}

/** Only links with both a label and a URL ever render. */
export function visibleSocialLinks(links: SocialLink[]): SocialLink[] {
  return links.filter((link) => link.label.trim() && link.url.trim());
}

/** The email social link as a plain address, if one is set. */
export function socialEmail(links: SocialLink[]): string {
  const link = visibleSocialLinks(links).find(
    (entry) => inferSocialKind(entry) === 'email',
  );
  return link ? link.url.replace(/^mailto:/i, '').split('?')[0].trim() : '';
}

/** Short display form of a URL for the contact page. */
export function socialDisplayUrl(link: SocialLink): string {
  if (link.url.startsWith('mailto:')) return link.url.slice('mailto:'.length);
  return link.url.replace(/^https?:\/\//i, '').replace(/\/$/, '');
}
