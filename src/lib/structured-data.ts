/**
 * Structured data (JSON-LD) for search engines and AI search tools.
 *
 * Each public page has one @graph. The graph has the WebSite, the
 * Person who writes the site, the page itself and, on a sub page, a
 * BreadcrumbList. A page can add its main entity (for example a Book
 * or an ItemList of books).
 *
 * All values come from the settings and the entries. This file does
 * not add facts that the owner did not write.
 */
import { mediaUrl } from './images';
import { visibleSocialLinks } from './socials';
import { notePlainText, wordCount } from './note-text';
import type { Book, Drawing, LifeItem, Milestone, Note, SiteSettings } from './types';

export type JsonLdNode = Record<string, unknown>;

export type PageSchemaType =
  | 'WebPage'
  | 'ProfilePage'
  | 'CollectionPage'
  | 'ItemPage'
  | 'ContactPage'
  | 'AboutPage'
  | 'ImageGallery';

export interface Crumb {
  name: string;
  path: string;
}

export interface PageSchema {
  /** The schema.org type of the page. The default is WebPage. */
  type?: PageSchemaType;
  /** The path from the home page to this page. The home page is added. */
  breadcrumbs?: Crumb[];
  /** The main thing on the page, for example a Book. */
  mainEntity?: JsonLdNode;
  /** More nodes for the graph. */
  extra?: JsonLdNode[];
  /** ISO dates. */
  datePublished?: string | null;
  dateModified?: string | null;
  /** An absolute or root-relative image of the page. */
  image?: string | null;
}

/** Remove keys with no value, so the output has no empty fields. */
export function compact<T extends JsonLdNode>(node: T): T {
  const out: JsonLdNode = {};
  for (const [key, value] of Object.entries(node)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value) && value.length === 0) continue;
    out[key] = value;
  }
  return out as T;
}

export function absolute(path: string | null | undefined, origin: string): string | undefined {
  if (!path) return undefined;
  try {
    return new URL(path, origin).href;
  } catch {
    return undefined;
  }
}

function isoDate(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const date = value.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined;
}

export const ids = (origin: string) => ({
  website: `${origin}/#website`,
  person: `${origin}/#person`,
});

export function personName(settings: Pick<SiteSettings, 'display_name' | 'site_title'>): string {
  return settings.display_name.trim() || settings.site_title.trim();
}

/** The person who writes the site. The data comes from the settings only. */
export function personNode(settings: SiteSettings, origin: string): JsonLdNode {
  const imageKey = settings.avatar_image_key || settings.hero_image_key;
  const sameAs = visibleSocialLinks(settings.social_links)
    .map((link) => link.url.trim())
    .filter((link) => /^https:\/\//i.test(link));
  const place = (settings.location ?? '').trim();
  return compact({
    '@type': 'Person',
    '@id': ids(origin).person,
    name: personName(settings),
    url: `${origin}/`,
    image: imageKey ? absolute(mediaUrl(imageKey), origin) : undefined,
    homeLocation: place ? { '@type': 'Place', name: place } : undefined,
    sameAs,
    mainEntityOfPage: `${origin}/`,
  });
}

export function websiteNode(settings: SiteSettings, origin: string): JsonLdNode {
  const name = settings.site_title.trim() || personName(settings);
  const alternate = personName(settings);
  return compact({
    '@type': 'WebSite',
    '@id': ids(origin).website,
    url: `${origin}/`,
    name,
    alternateName: alternate && alternate !== name ? alternate : undefined,
    description: [settings.tagline, settings.bio].map((text) => (text ?? '').trim()).filter(Boolean).join(' '),
    inLanguage: 'en',
    author: { '@id': ids(origin).person },
    publisher: { '@id': ids(origin).person },
    copyrightHolder: { '@id': ids(origin).person },
  });
}

export function breadcrumbNode(crumbs: Crumb[], origin: string, pageUrl: string): JsonLdNode {
  const all = [{ name: 'Home', path: '/' }, ...crumbs];
  return {
    '@type': 'BreadcrumbList',
    '@id': `${pageUrl}#breadcrumb`,
    itemListElement: all.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: absolute(crumb.path, origin),
    })),
  };
}

/** The full graph of one page. */
export function pageGraph(options: {
  settings: SiteSettings;
  origin: string;
  url: string;
  title: string;
  description: string;
  schema: PageSchema;
}): JsonLdNode {
  const { settings, origin, url, title, description, schema } = options;
  const crumbs = schema.breadcrumbs ?? [];
  const nodes: JsonLdNode[] = [websiteNode(settings, origin), personNode(settings, origin)];
  const page = compact({
    '@type': schema.type ?? 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: title,
    description,
    inLanguage: 'en',
    isPartOf: { '@id': ids(origin).website },
    author: { '@id': ids(origin).person },
    about: schema.type === 'ProfilePage' ? undefined : { '@id': ids(origin).person },
    mainEntity: schema.type === 'ProfilePage'
      ? { '@id': ids(origin).person }
      : schema.mainEntity?.['@id']
        ? { '@id': schema.mainEntity['@id'] }
        : undefined,
    breadcrumb: crumbs.length ? { '@id': `${url}#breadcrumb` } : undefined,
    primaryImageOfPage: schema.image ? { '@type': 'ImageObject', url: absolute(schema.image, origin) } : undefined,
    datePublished: isoDate(schema.datePublished),
    dateModified: isoDate(schema.dateModified),
  });
  nodes.push(page);
  if (crumbs.length) nodes.push(breadcrumbNode(crumbs, origin, url));
  if (schema.mainEntity) nodes.push(schema.mainEntity);
  if (schema.extra) nodes.push(...schema.extra);
  return { '@context': 'https://schema.org', '@graph': nodes };
}

/* ---------- Entries ---------- */

export function bookNode(book: Book, origin: string, coverPath?: string | null): JsonLdNode {
  const url = `${origin}/bookshelf/${encodeURIComponent(book.id)}`;
  const review = book.rating !== null || book.note.trim()
    ? compact({
        '@type': 'Review',
        author: { '@id': ids(origin).person },
        reviewRating: book.rating !== null
          ? { '@type': 'Rating', ratingValue: book.rating, bestRating: 5, worstRating: 1 }
          : undefined,
        reviewBody: book.note.trim(),
        datePublished: isoDate(book.finished_at),
      })
    : undefined;
  return compact({
    '@type': 'Book',
    '@id': `${url}#book`,
    name: book.title,
    url,
    author: book.author.trim() ? { '@type': 'Person', name: book.author.trim() } : undefined,
    numberOfPages: book.total_pages ?? undefined,
    image: absolute(coverPath ?? mediaUrl(book.cover_image_key), origin),
    review,
  });
}

/** A list of entries, each with its position. */
export function itemList(name: string, url: string, items: JsonLdNode[]): JsonLdNode {
  return {
    '@type': 'ItemList',
    '@id': `${url}#list`,
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item,
    })),
  };
}

export function lifeItemNode(item: LifeItem, origin: string): JsonLdNode {
  const url = `${origin}/life-list/${encodeURIComponent(item.id)}`;
  return compact({
    '@type': 'CreativeWork',
    '@id': `${url}#dream`,
    name: item.title,
    url,
    author: { '@id': ids(origin).person },
    dateCreated: isoDate(item.created_at),
    dateModified: isoDate(item.updated_at),
    hasPart: item.ladder.length
      ? {
          '@type': 'ItemList',
          name: 'Steps',
          numberOfItems: item.ladder.length,
          itemListElement: item.ladder.map((step, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: step.label,
          })),
        }
      : undefined,
  });
}

export function milestoneNode(milestone: Milestone, origin: string): JsonLdNode {
  const url = `${origin}/milestones/${encodeURIComponent(milestone.id)}`;
  return compact({
    '@type': 'CreativeWork',
    '@id': `${url}#milestone`,
    name: milestone.title,
    url,
    author: { '@id': ids(origin).person },
    about: { '@id': ids(origin).person },
    genre: milestone.category,
    temporalCoverage: isoDate(milestone.date),
    image: absolute(mediaUrl(milestone.image_key), origin),
    text: milestone.note.trim(),
  });
}

export function drawingNode(drawing: Drawing, origin: string): JsonLdNode {
  return compact({
    '@type': 'VisualArtwork',
    '@id': `${origin}/sketchbook#drawing-${drawing.id}`,
    name: drawing.title || undefined,
    artform: 'Drawing',
    creator: { '@id': ids(origin).person },
    image: absolute(mediaUrl(drawing.image_key), origin),
    description: drawing.note.trim() || drawing.image_alt.trim(),
    dateCreated: isoDate(drawing.drawn_date),
  });
}

export function noteNode(
  note: Note,
  origin: string,
  options: { withBody: boolean },
): JsonLdNode {
  const url = `${origin}/notes/${encodeURIComponent(note.slug)}`;
  const text = notePlainText(note.body);
  return compact({
    '@type': 'BlogPosting',
    '@id': `${url}#note`,
    headline: note.title.slice(0, 110),
    name: note.title,
    url,
    mainEntityOfPage: url,
    description: note.summary.trim(),
    author: { '@id': ids(origin).person },
    publisher: { '@id': ids(origin).person },
    isPartOf: { '@id': ids(origin).website },
    inLanguage: 'en',
    datePublished: isoDate(note.published_at),
    dateModified: isoDate(note.updated_at),
    wordCount: wordCount(note.body),
    articleBody: options.withBody ? text : undefined,
  });
}
