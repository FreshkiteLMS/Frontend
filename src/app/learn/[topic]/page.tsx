import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SiteShell } from '@/components/marketing/SiteShell';
import { JsonLd } from '@/components/marketing/JsonLd';
import { CourseTile } from '@/components/marketing/CourseTile';
import { Arrow, FaqList, PageHero, SectionHeader, btnBlue, btnGhost } from '@/components/marketing/ui';
import { getCatalogServer } from '@/lib/catalog-server';
import { TOPICS, findTopic } from '@/lib/marketing/topics';
import { breadcrumbJsonLd, courseJsonLd, pageMetadata } from '@/lib/seo';

export const revalidate = 60;
export const dynamicParams = false;
export const generateStaticParams = () => TOPICS.map(t => ({ topic: t.slug }));

type Props = { params: Promise<{ topic: string }> };

export async function generateMetadata({ params }: Props) {
    const topic = findTopic((await params).topic);
    return topic ? pageMetadata({ title: topic.seoTitle, description: topic.seoDescription, path: `/learn/${topic.slug}` }) : {};
}

export default async function TopicPage({ params }: Props) {
    const topic = findTopic((await params).topic);
    if (!topic) notFound();
    const catalog = await getCatalogServer();
    const courses = (catalog?.courses ?? []).filter(topic.match).sort((a, b) => b.counts.lessons - a.counts.lessons);
    const related = topic.related.map(findTopic).filter(t => !!t);

    return (
        <SiteShell>
            <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Courses', path: '/catalog' }, { name: topic.name, path: `/learn/${topic.slug}` }])} />
            {courses.length > 0 && (
                <JsonLd data={{
                    '@context': 'https://schema.org',
                    '@type': 'ItemList',
                    name: `${topic.name} courses`,
                    itemListElement: courses.map((c, i) => ({ '@type': 'ListItem', position: i + 1, item: courseJsonLd(c) })),
                }} />
            )}
            <PageHero
                badge={topic.name}
                title={<>{topic.h1[0]} <span className="text-[#3b82f6]">{topic.h1[1]}</span></>}
                actions={<>
                    <a href="#courses" className={btnBlue}>See the Courses <Arrow /></a>
                    <Link href="/signup" className={btnGhost}>Create Free Account</Link>
                </>}
            >
                {topic.intro}
            </PageHero>

            <section aria-labelledby="learn-title" className="py-24 bg-white">
                <div className="max-w-7xl mx-auto px-6 lg:px-8">
                    <SectionHeader id="learn-title" badge="What You Get" title={<>What’s <span className="text-[#2563EB]">covered</span></>} />
                    <ul className="grid sm:grid-cols-2 gap-5">
                        {topic.points.map(p => (
                            <li key={p.title} className="border border-slate-200 rounded-2xl p-7 hover:shadow-lg transition-all duration-300 hover:-translate-y-1" style={{ borderTop: `3px solid ${topic.color}` }}>
                                <h3 className="text-lg font-bold text-[#0F172A] mb-2">{p.title}</h3>
                                <p className="text-sm text-slate-600 leading-relaxed">{p.text}</p>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            <section id="courses" aria-labelledby="courses-title" className="scroll-mt-16 py-24 bg-[#F8FAFC]">
                <div className="max-w-7xl mx-auto px-6 lg:px-8">
                    <SectionHeader id="courses-title" badge="Courses" title={<>{topic.name} <span className="text-[#2563EB]">courses</span></>}>
                        Open a course to read its complete curriculum, level and price.
                    </SectionHeader>
                    {courses.length > 0 && (
                        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-12">
                            {courses.map(c => <li key={c.id}><CourseTile course={c} /></li>)}
                        </ul>
                    )}
                    <div className="text-center"><Link href="/catalog" className={btnBlue}>Browse all courses <Arrow /></Link></div>
                </div>
            </section>

            <section aria-labelledby="faq-title" className="py-24 bg-white">
                <div className="max-w-7xl mx-auto px-6 lg:px-8">
                    <SectionHeader id="faq-title" badge="FAQ" title={<>Common <span className="text-[#2563EB]">questions</span></>} />
                    <FaqList items={topic.faqs} />
                    <nav aria-label="Related topics" className="mt-14 flex flex-wrap items-center justify-center gap-2.5">
                        <span className="text-sm text-slate-500 mr-1">Keep exploring:</span>
                        {related.map(t => (
                            <Link key={t.slug} href={`/learn/${t.slug}`} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 bg-[#F8FAFC] border border-slate-200 rounded-full px-4 py-2 hover:border-[#2563EB]/40 hover:text-[#2563EB] transition-colors">
                                <span aria-hidden="true">{t.icon}</span>{t.name}
                            </Link>
                        ))}
                        <Link href="/register" className="inline-flex items-center text-sm font-semibold text-slate-700 bg-[#F8FAFC] border border-slate-200 rounded-full px-4 py-2 hover:border-[#2563EB]/40 hover:text-[#2563EB] transition-colors">Free Java Training</Link>
                    </nav>
                </div>
            </section>
        </SiteShell>
    );
}
