import { PublicCatalogPage } from '@/components/catalog/catalog-pages';
import { JsonLd } from '@/components/marketing/JsonLd';
import { getCatalogServer } from '@/lib/catalog-server';
import { breadcrumbJsonLd, pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
    title: 'Online Programming Courses: Full Catalog | Freshkite',
    description: 'Browse every Freshkite programming course and bundle. Filter by category and level, compare prices, and read the full curriculum before you enrol.',
    path: '/catalog',
});

export default async function CatalogPage({ searchParams }: { searchParams: Promise<{ category?: string | string[] }> }) {
    const [catalog, params] = await Promise.all([getCatalogServer(), searchParams]);
    const category = typeof params.category === 'string' ? params.category.slice(0, 60) : undefined;
    return (
        <>
            <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Courses', path: '/catalog' }])} />
            <PublicCatalogPage initialCatalog={catalog} initialCategory={category} />
        </>
    );
}
