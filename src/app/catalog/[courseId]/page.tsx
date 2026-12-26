import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { PublicCoursePage } from '@/components/catalog/catalog-pages';
import { JsonLd } from '@/components/marketing/JsonLd';
import { getCourseServer } from '@/lib/catalog-server';
import { absoluteUrl, breadcrumbJsonLd, courseJsonLd, pageMetadata } from '@/lib/seo';

export const revalidate = 60;

const load = cache((id: string) => getCourseServer(id));
type Props = { params: Promise<{ courseId: string }> };

/** "Javascript Course Online"; titles that already say "course" are left alone. */
const courseSeoTitle = (c: { title: string; kind: string }) =>
    `${c.title}${/course/i.test(c.title) ? '' : c.kind === 'problems' ? ': Coding Practice Online' : ' Course Online'} | Freshkite`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { courseId } = await params;
    const { data, notFound: missing } = await load(courseId);
    if (missing) return { title: 'Course | Freshkite', robots: { index: false } };
    // API down: no noindex, or a brief outage could drop a published course from search.
    if (!data) return { title: 'Course | Freshkite', alternates: { canonical: absoluteUrl(`/catalog/${encodeURIComponent(courseId)}`) } };
    return pageMetadata({
        title: courseSeoTitle(data),
        description: data.description || data.overview || `Learn ${data.title} online with Freshkite.`,
        path: `/catalog/${encodeURIComponent(data.id)}`,
    });
}

export default async function CoursePage({ params }: Props) {
    const { courseId } = await params;
    const { data, notFound: missing } = await load(courseId);
    if (missing) notFound();
    return (
        <>
            {data && <JsonLd data={{ '@context': 'https://schema.org', ...courseJsonLd(data) }} />}
            {data && <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Courses', path: '/catalog' }, { name: data.title, path: `/catalog/${encodeURIComponent(data.id)}` }])} />}
            <PublicCoursePage id={courseId} initial={data} />
        </>
    );
}
