/**
 * Social links for the dashboard. The dashboard has fixed rows
 * for known platforms. The dashboard also has custom rows with a
 * label and a URL. The kind selects the icon in the footer and
 * on the contact page. For an old link with no kind, the code
 * uses the label or URL to select the icon.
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
    hint: 'Leave the field empty to hide the link.',
  },
  {
    kind: 'github',
    label: 'GitHub',
    icon: 'github',
    placeholder: 'https://github.com/yourname',
    hint: 'Leave the field empty to hide the link.',
  },
  {
    kind: 'x',
    label: 'X',
    icon: 'x-social',
    placeholder: 'https://x.com/yourname',
    hint: 'Leave the field empty to hide the link.',
  },
  {
    kind: 'linkedin',
    label: 'LinkedIn',
    icon: 'linkedin',
    placeholder: 'https://linkedin.com/in/yourname',
    hint: 'Leave the field empty to hide the link.',
  },
  {
    kind: 'youtube',
    label: 'YouTube',
    icon: 'youtube',
    placeholder: 'https://youtube.com/@yourname',
    hint: 'Leave the field empty to hide the link.',
  },
  {
    kind: 'email',
    label: 'Email',
    icon: 'mail',
    placeholder: 'mailto:you@example.com',
    hint: 'Use a mailto: link. Leave the field empty to hide the link.',
  },
  {
    kind: 'website',
    label: 'Website',
    icon: 'globe',
    placeholder: 'https://your-other-site.example',
    hint: 'Use this field for a portfolio or a different website.',
  },
];

export const SOCIAL_KINDS: SocialKind[] = [
  ...SOCIAL_PLATFORMS.map((platform) => platform.kind),
  'custom',
];

/** Get the kind of a link with no saved kind. */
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
  if (label.includes('website') || label.includes('portfolio')) {
    return 'website';
  }
  return 'custom';
}

export function socialIcon(link: SocialLink): string {
  const kind = inferSocialKind(link);
  return SOCIAL_PLATFORMS.find((platform) => platform.kind === kind)?.icon ?? 'link';
}

/** The function reports a safe social link URL scheme. */
export function isSafeSocialUrl(url: string): boolean {
  const value = url.trim();
  return value.length <= 500 && /^(https?:\/\/|mailto:)/i.test(value);
}

/** Return only links with a label and a safe URL. */
export function visibleSocialLinks(links: SocialLink[]): SocialLink[] {
  return links.filter(
    (link) => link.label.trim() && isSafeSocialUrl(link.url),
  );
}

/** Get the email social link as an address, if the link exists. */
export function socialEmail(links: SocialLink[]): string {
  const link = visibleSocialLinks(links).find(
    (entry) => inferSocialKind(entry) === 'email',
  );
  return link ? link.url.replace(/^mailto:/i, '').split('?')[0].trim() : '';
}

/** Get a short form of a URL for the contact page. */
export function socialDisplayUrl(link: SocialLink): string {
  if (link.url.startsWith('mailto:')) return link.url.slice('mailto:'.length);
  return link.url.replace(/^https?:\/\//i, '').replace(/\/$/, '');
}
