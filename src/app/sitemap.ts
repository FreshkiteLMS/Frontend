import type { MetadataRoute } from 'next';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { getCatalogServer } from '@/lib/catalog-server';
import { PRODUCT_PAGES } from '@/lib/marketing/products';
import { TOPICS } from '@/lib/marketing/topics';
import { absoluteUrl } from '@/lib/seo';

export const revalidate = 60;

const STATIC_PATHS = ['/', '/catalog', '/training', '/register', '/products', '/team', '/success-stories', '/contact', '/verify'];

/**
 * Every indexable page. Courses and bundles come from the live catalog, which
 * only lists published ones. When the API can't be reached this throws, so Next
 * keeps serving the last complete sitemap instead of one with no courses. A build
 * has nothing to fall back on: it lists the fixed pages, and the next refresh adds the rest.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const catalog = await getCatalogServer();
    if (!catalog && process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD) {
        throw new Error('Sitemap not refreshed: the course catalog is unavailable');
    }
    return [
        ...STATIC_PATHS,
        ...TOPICS.map(t => `/learn/${t.slug}`),
        ...PRODUCT_PAGES.map(p => `/products/${p.slug}`),
    ].map((path): MetadataRoute.Sitemap[number] => ({ url: absoluteUrl(path) })).concat(
        (catalog?.courses ?? []).map(c => ({
            url: absoluteUrl(`/catalog/${encodeURIComponent(c.id)}`),
            ...(c.updatedAt ? { lastModified: c.updatedAt } : {}),
        })),
        (catalog?.bundles ?? []).map(b => ({ url: absoluteUrl(`/catalog/bundles/${encodeURIComponent(b.id)}`) })),
    );
}
