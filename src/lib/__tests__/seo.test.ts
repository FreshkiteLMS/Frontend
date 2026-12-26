import { afterEach, describe, expect, test, vi } from 'vitest';
import { courseJsonLd, metaDescription, pageMetadata, resolveSiteUrl } from '@/lib/seo';
import { TOPICS, findTopic } from '@/lib/marketing/topics';
import { PRODUCT_PAGES } from '@/lib/marketing/products';
import { isProtectedPath } from '@/proxy';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('site URL', () => {
    test('localhost and missing values never become canonical URLs', () => {
        for (const v of [undefined, '', 'http://localhost:3000', 'https://localhost', 'nonsense', 'https://frontend-git-x.vercel.app', 'https://freshkite.in']) {
            expect(resolveSiteUrl(v)).toBe('https://www.freshkite.in');
        }
        expect(resolveSiteUrl('https://example.org/')).toBe('https://example.org');
    });
});

describe('metadata', () => {
    test('descriptions are one line and cut at a word', () => {
        const d = metaDescription('React course\nLearn to build. '.repeat(20));
        expect(d.length).toBeLessThanOrEqual(158);
        expect(d).not.toContain('\n');
        expect(d.endsWith('…')).toBe(true);
    });

    test('canonical URLs are absolute', () => {
        expect(pageMetadata({ title: 't', description: 'd', path: '/x' }).alternates?.canonical).toBe('https://www.freshkite.in/x');
    });

    test('landing and product pages have unique titles and descriptions of a sensible length', () => {
        const all = [...TOPICS, ...PRODUCT_PAGES];
        expect(new Set(all.map(t => t.seoTitle)).size).toBe(all.length);
        expect(new Set(all.map(t => t.seoDescription)).size).toBe(all.length);
        for (const t of all) {
            expect(t.seoTitle.length, t.slug).toBeLessThanOrEqual(65);
            expect(t.seoDescription.length, t.slug).toBeLessThanOrEqual(158);
        }
    });

    test('related topics exist', () => {
        for (const t of TOPICS) for (const r of t.related) expect(findTopic(r), r).toBeTruthy();
    });

    test('course data omits an unset price and duration', () => {
        const json = JSON.stringify(courseJsonLd({ id: 'a', title: 'A', description: '', price: 0, estimatedHours: null }));
        expect(json).not.toContain('offers');
        expect(json).not.toContain('courseWorkload');
    });
});

describe('crawling', () => {
    test('robots lists the sitemap and keeps private areas out', () => {
        const r = robots();
        expect(r.sitemap).toBe('https://www.freshkite.in/sitemap.xml');
        const rules = r.rules as { disallow: string[] };
        expect(rules.disallow).toContain('/admin/');
        expect(rules.disallow).not.toContain('/');
        expect(rules.disallow.some(d => /^\/(_next|catalog|learn|login)/.test(d))).toBe(false);
    });

    test('preview deployments are not crawlable', () => {
        vi.stubEnv('VERCEL_ENV', 'preview');
        expect(robots().rules).toEqual({ userAgent: '*', disallow: '/' });
    });

    test('an outage never replaces a full sitemap with one that has no courses', async () => {
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')));
        await expect(sitemap()).rejects.toThrow('unavailable');
    });

    test('a build with the API down still lists the fixed pages, and no private ones', async () => {
        vi.stubEnv('NEXT_PHASE', 'phase-production-build');
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')));
        const urls = (await sitemap()).map(e => e.url);
        expect(urls).toContain('https://www.freshkite.in');
        expect(urls).toContain('https://www.freshkite.in/learn/java-programming-course');
        expect(new Set(urls).size).toBe(urls.length);
        for (const url of urls) {
            expect(isProtectedPath(new URL(url).pathname), url).toBe(false);
            expect(url).not.toMatch(/\?|\/(login|signup)$/);
        }
    });

    test('the sitemap includes published courses and bundles', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ data: { courses: [{ id: 'c1', updatedAt: '2026-12-01T00:00:00.000Z' }], bundles: [{ id: 'b1' }] } })));
        const entries = await sitemap();
        expect(entries).toContainEqual({ url: 'https://www.freshkite.in/catalog/c1', lastModified: '2026-12-01T00:00:00.000Z' });
        expect(entries).toContainEqual({ url: 'https://www.freshkite.in/catalog/bundles/b1' });
    });
});
