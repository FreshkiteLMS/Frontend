import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { PublicBundlePage } from '@/components/catalog/catalog-pages';
import { JsonLd } from '@/components/marketing/JsonLd';
import { getBundleServer } from '@/lib/catalog-server';
import { absoluteUrl, breadcrumbJsonLd, pageMetadata } from '@/lib/seo';

export const revalidate = 60;

const load = cache((id: string) => getBundleServer(id));
type Props = { params: Promise<{ bundleId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { bundleId } = await params;
    const { data, notFound: missing } = await load(bundleId);
    if (missing) return { title: 'Course bundle | Freshkite', robots: { index: false } };
    // API down: no noindex, or a brief outage could drop a published bundle from search.
    if (!data) return { title: 'Course bundle | Freshkite', alternates: { canonical: absoluteUrl(`/catalog/bundles/${encodeURIComponent(bundleId)}`) } };
    return pageMetadata({
        title: `${data.name} Course Bundle | Freshkite`,
        description: `${data.courseCount} courses in one learning path. ${data.description}`,
        path: `/catalog/bundles/${data.id}`,
    });
}

export default async function BundlePage({ params }: Props) {
    const { bundleId } = await params;
    const { data, notFound: missing } = await load(bundleId);
    if (missing) notFound();
    return (
        <>
            {data && <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Courses', path: '/catalog' }, { name: data.name, path: `/catalog/bundles/${data.id}` }])} />}
            <PublicBundlePage id={bundleId} initial={data} />
        </>
    );
}
