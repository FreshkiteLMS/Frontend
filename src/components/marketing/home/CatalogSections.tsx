"use client";

import type { ReactNode } from 'react';
import Link from 'next/link';
import type { Catalog, CatalogStats } from '@/types/catalog';
import { useCatalog } from '@/hooks/use-catalog';
import { AnimatedCounter } from '@/components/catalog/ui';
import { bundleCourses, formatINR } from '@/lib/catalog';
import { PLACEMENTS, STATS } from '@/lib/marketing/content';
import { liveStats } from '@/lib/marketing/home-data';
import { BundleTile } from '../BundleTile';
import { Arrow, SectionHeader, btnBlue, btnWhite, swipeItem, swipeRow } from '../ui';

/*
 * The homepage's live LMS sections. The server renders them from the catalog; when
 * the API was unreachable at that moment, the browser fetches it instead.
 */
interface Props { initial: Catalog | null }

const TOP_PLACEMENT = PLACEMENTS.find(p => p.featured)!;

const STAT_COLORS = ['#2563EB', '#CA8A04', '#7C3AED'];

/** Live, anonymous platform totals plus the best published placement. Program facts stand in when the API is down. */
export function StatsBar({ initial }: Props) {
    const live = liveStats(useCatalog(initial).catalog?.stats);
    const items: { value: ReactNode; label: string; color: string }[] = live.length
        ? [
            ...live.map((s, i) => ({ value: <AnimatedCounter value={s.value} />, label: s.label, color: STAT_COLORS[i] })),
            { value: TOP_PLACEMENT.lpa, label: 'Highest placement', color: '#16A34A' },
        ]
        : STATS;
    return (
        <section aria-label="Freshkite at a glance" className="bg-white border-b border-slate-200">
            <dl className="max-w-7xl mx-auto px-6 lg:px-8 py-10 grid grid-cols-2 lg:grid-cols-4 gap-8 lg:divide-x divide-slate-100">
                {items.map(i => (
                    <div key={i.label} className="flex flex-col-reverse items-center text-center px-4">
                        <dt className="text-sm text-slate-600 font-medium leading-snug">{i.label}</dt>
                        <dd className="text-2xl lg:text-3xl font-extrabold mb-1.5 tracking-tight" style={{ color: i.color }}>{i.value}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}

/** What the platform does today. Items that depend on content only appear while published courses use them. */
export function platformFeatures(s: CatalogStats | null): { title: string; description: string }[] {
    const has = (n: number | undefined) => (n ?? 0) > 0;
    return [
        { title: 'Structured learning paths', description: 'Courses are organised into modules and lessons, so you always know what comes next.' },
        has(s?.assignments) && { title: 'Practical assignments', description: 'Hands-on assignments inside courses turn what you read into something you’ve built.' },
        { title: 'Real-world projects', description: 'Training students build full-stack apps, deploy to Kubernetes and design complete systems.' },
        has(s?.problems) && { title: 'Coding practice', description: 'Work through problems by topic and difficulty, and keep track of what you’ve solved.' },
        (has(s?.audioQuestions) || has(s?.problems)) && { title: 'AI-assisted evaluation', description: 'Explain your approach or answer out loud, and get a score with written feedback.' },
        { title: 'Progress tracking', description: 'Your dashboard shows progress for every course and where to pick up next.' },
        { title: 'Career preparation', description: 'Resume reviews, mock interviews and placement support are part of the training program.' },
        { title: 'Mentors when you’re stuck', description: 'Ask doubts, discuss with peers and message mentors inside the platform.' },
    ].filter(f => !!f);
}

export function FeaturesSection({ initial }: Props) {
    const { catalog } = useCatalog(initial);
    return (
        <section id="features" aria-labelledby="features-title" className="scroll-mt-16 py-20 bg-white">
            <div className="max-w-7xl mx-auto px-6 lg:px-8 grid lg:grid-cols-[1fr_2fr] gap-10 lg:gap-16">
                <div>
                    <h2 id="features-title" className="text-3xl lg:text-4xl font-extrabold text-[#0F172A] mb-4 leading-tight tracking-tight">Why Freshkite?</h2>
                    <p className="text-base text-slate-600 leading-relaxed">You learn software by writing it. Lessons, practice, feedback and mentors are in one place, so you spend your time building.</p>
                </div>
                <ul className="grid sm:grid-cols-2 gap-x-10 gap-y-7">
                    {platformFeatures(catalog?.stats ?? null).map(f => (
                        <li key={f.title} className="border-l-2 border-[#2563EB] pl-5">
                            <h3 className="text-base font-bold text-[#0F172A] mb-1">{f.title}</h3>
                            <p className="text-sm text-slate-600 leading-relaxed">{f.description}</p>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}

/**
 * Published bundles as the catalog API returns them: it leaves out unpublished
 * bundles and those with no published course. `home` is the homepage's online
 * courses section; /training shows the same cards plus the All-In-One plan.
 */
export function BundlesSection({ initial, home = false }: Props & { home?: boolean }) {
    const { catalog, loading, error, retry } = useCatalog(initial);
    const bundles = catalog?.bundles ?? [];
    const plan = !home && catalog && catalog.allAccess.price > 0 && catalog.courses.length > 0 ? catalog.allAccess : null;
    if (!home && !bundles.length && !plan) return null;
    const byId = new Map((catalog?.courses ?? []).map(c => [c.id, c]));
    const grid = `${swipeRow} sm:grid-cols-2 gap-5 ${bundles.length % 4 === 0 ? 'xl:grid-cols-4' : 'lg:grid-cols-3'}`;
    return (
        <section id="bundles" aria-labelledby="bundles-title" className={`scroll-mt-28 ${home ? 'py-20 bg-[#F8FAFC]' : 'py-14 lg:py-16 bg-white'}`}>
            <div className="max-w-7xl mx-auto px-6 lg:px-8">
                <SectionHeader id="bundles-title" title={home ? <>Popular <span className="text-[#2563EB]">online courses</span></> : <>Online course bundles, <span className="text-[#2563EB]">one price</span></>}>
                    Each bundle groups self-paced courses into one learning path, in a recommended order, at one price.
                </SectionHeader>
                {bundles.length > 0 ? (
                    <ul className={grid}>
                        {bundles.map(b => <li key={b.id} className={swipeItem}><BundleTile bundle={b} courses={bundleCourses(b, byId)} /></li>)}
                    </ul>
                ) : loading ? (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5" role="status" aria-label="Loading bundles">
                        {[0, 1, 2].map(i => <div key={i} className="h-[30rem] rounded-2xl bg-slate-100 animate-pulse motion-reduce:animate-none" />)}
                    </div>
                ) : home && (
                    <div className="text-center text-slate-500 text-sm">
                        <p>{error ? 'We couldn’t load the bundles right now.' : 'New bundles are on the way.'}</p>
                        {error && <button type="button" onClick={retry} className="mt-3 font-semibold text-[#2563EB] hover:underline">Try again</button>}
                    </div>
                )}
                {home && <p className="mt-12 text-center"><Link href="/catalog" className={btnWhite}>Browse the full course catalog <Arrow /></Link></p>}
                {plan && (
                    <div className="mt-10 rounded-2xl bg-[#0F172A] p-7 flex flex-col sm:flex-row items-center justify-between gap-5">
                        <div>
                            <p className="font-bold text-white text-base mb-1.5">All-In-One plan: all {plan.courseCount} courses for {formatINR(plan.price)}</p>
                            <p className="text-slate-400 text-sm">One purchase for every published course, including courses added later.</p>
                        </div>
                        <Link href="/catalog#plans" className={`${btnBlue} shrink-0 whitespace-nowrap`}>See the plan <Arrow /></Link>
                    </div>
                )}
            </div>
        </section>
    );
}
