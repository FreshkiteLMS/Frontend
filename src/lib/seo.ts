import type { Metadata } from 'next';
import { CONTACT } from '@/lib/marketing/content';

const DEFAULT_SITE_URL = 'https://www.freshkite.in';

/**
 * The public origin used in canonical URLs, the sitemap and structured data.
 * NEXT_PUBLIC_APP_URL overrides it, but a missing, localhost or preview value must never
 * reach a published page, so those fall back to the production domain.
 */
export function resolveSiteUrl(value: string | undefined): string {
    try {
        const url = new URL((value ?? '').trim());
        // The bare domain redirects to www, and *.vercel.app hosts are deployments, not the site.
        const usable = url.hostname !== 'localhost' && url.hostname !== 'freshkite.in' && !url.hostname.endsWith('.vercel.app');
        if (url.protocol === 'https:' && usable) return url.origin;
    } catch { /* not a URL */ }
    return DEFAULT_SITE_URL;
}
export const SITE_URL = resolveSiteUrl(process.env.NEXT_PUBLIC_APP_URL);
export const absoluteUrl = (path: string) => (path === '/' ? SITE_URL : `${SITE_URL}${path}`);

const OG_IMAGE = { url: '/og-image.png', width: 1200, height: 630, alt: 'Freshkite: learn programming online' };

/** One line of at most `max` characters, cut at a word. */
export function metaDescription(text: string, max = 158): string {
    const line = text.replace(/\s+/g, ' ').trim();
    if (line.length <= max) return line;
    return `${line.slice(0, max - 1).replace(/\s+\S*$/, '').replace(/[.,;:–-]+$/, '')}…`;
}

/** Complete metadata for an indexable public page: title, description, canonical and social tags. */
export function pageMetadata({ title, description, path, index = true }: {
    title: string; description: string; path: string; index?: boolean;
}): Metadata {
    const desc = metaDescription(description);
    return {
        title,
        description: desc,
        alternates: { canonical: absoluteUrl(path) },
        robots: index ? { index: true, follow: true } : { index: false, follow: true },
        openGraph: { type: 'website', locale: 'en_IN', siteName: 'Freshkite', title, description: desc, url: absoluteUrl(path), images: [OG_IMAGE] },
        twitter: { card: 'summary_large_image', title, description: desc, images: [OG_IMAGE.url] },
    };
}

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;

export const organizationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    '@id': ORGANIZATION_ID,
    name: 'Freshkite',
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    description: 'Online learning platform and training institute for programming and software engineering.',
    email: CONTACT.email,
    telephone: [`+91${CONTACT.phone1}`, `+91${CONTACT.phone2}`],
    address: {
        '@type': 'PostalAddress',
        streetAddress: 'KSMS Campus, Sivanandhapuram',
        addressLocality: 'Cuddalore',
        postalCode: '607003',
        addressRegion: 'Tamil Nadu',
        addressCountry: 'IN',
    },
    founder: { '@type': 'Person', name: 'Bala Shanmugam', alumniOf: { '@type': 'CollegeOrUniversity', name: 'NIT Trichy' } },
    sameAs: ['https://www.youtube.com/@freshkite'],
};

export const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: 'Freshkite',
    url: SITE_URL,
    inLanguage: 'en-IN',
    publisher: { '@id': ORGANIZATION_ID },
};

export interface Crumb { name: string; path: string }

export const breadcrumbJsonLd = (crumbs: Crumb[]) => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: absoluteUrl(c.path) })),
});

interface CourseLike {
    id: string; title: string; description: string; price: number; estimatedHours: number | null; learningObjectives?: string[];
}

/** schema.org Course from real catalog data only: no ratings, and no price or duration unless set. */
export const courseJsonLd = (c: CourseLike) => ({
    '@type': 'Course',
    name: c.title,
    description: metaDescription(c.description || c.title, 500),
    url: absoluteUrl(`/catalog/${encodeURIComponent(c.id)}`),
    provider: { '@type': 'EducationalOrganization', '@id': ORGANIZATION_ID, name: 'Freshkite', url: SITE_URL },
    ...(c.learningObjectives?.length ? { teaches: c.learningObjectives.slice(0, 10) } : {}),
    ...(c.price > 0 ? { offers: { '@type': 'Offer', price: c.price, priceCurrency: 'INR', category: 'Paid' } } : {}),
    hasCourseInstance: {
        '@type': 'CourseInstance',
        courseMode: 'Online',
        ...(c.estimatedHours ? { courseWorkload: `PT${Math.round(c.estimatedHours)}H` } : {}),
    },
});
