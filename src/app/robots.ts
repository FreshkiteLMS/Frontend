import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';
import { PROTECTED_SEGMENTS } from '@/proxy';

export default function robots(): MetadataRoute.Robots {
    // Vercel preview deployments must not compete with the real site.
    if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') {
        return { rules: { userAgent: '*', disallow: '/' } };
    }
    return {
        rules: {
            userAgent: '*',
            allow: '/',
            // Crawl control only; proxy.ts is what keeps these pages private.
            // /login?next=… stays crawlable so its canonical (/login) can be read.
            // "$" and "/" keep /courses private without also matching longer public paths.
            disallow: PROTECTED_SEGMENTS.flatMap(s => [`/${s}$`, `/${s}/`]),
        },
        sitemap: `${SITE_URL}/sitemap.xml`,
    };
}
