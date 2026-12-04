"use client";

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useDeferredValue, useMemo, useState } from 'react';
import { ArrowLeft, Brain, Compass, GraduationCap, Layers, Search, SearchX, X } from 'lucide-react';
import { useMyLearning } from '@/hooks/use-my-learning';
import { BundleCard } from '@/components/dashboard/bundle-card';
import { EmptyState, ErrorState } from '@/components/catalog/ui';
import { unitWord, type CourseStatus, type LearningBundle, type LearningCourse } from '@/lib/learning';
import { courseHref } from './learning-sidebar';
import { LearningThumb, ProgressBar, Skeleton, StatusPill } from './learning-ui';

type Filter = 'all' | CourseStatus;
const FILTERS: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'in-progress', label: 'In progress' },
    { key: 'not-started', label: 'Not started' },
    { key: 'completed', label: 'Completed' },
];

/**
 * Every course the student holds, grouped as in the sidebar: bundles (as
 * learning paths), individual courses and problem-solving practice. With
 * `?bundle=<id>` it is that bundle's learning overview.
 */
export function MyLearningPage() {
    const params = useSearchParams();
    const bundleId = params?.get('bundle') ?? null;
    const { data, loading, error, reload } = useMyLearning({ maxAgeMs: 15_000 });

    if (error) return <Page><ErrorState message="We couldn’t load your courses." onRetry={() => void reload()} /></Page>;
    if (loading || !data) return <Page><ListSkeleton /></Page>;

    if (bundleId) {
        const bundle = data.bundles.find(b => b.id === bundleId);
        return <Page><BundleOverview bundle={bundle ?? null} /></Page>;
    }
    return <Page><LearningList bundles={data.bundles} individual={data.individual} practice={data.practice} total={data.all.length} /></Page>;
}

function Page({ children }: { children: React.ReactNode }) {
    return <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">{children}</div>;
}

function BundleOverview({ bundle }: { bundle: LearningBundle | null }) {
    const router = useRouter();
    const back = (
        <Link href="/student/learning" className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-5">
            <ArrowLeft className="w-4 h-4" aria-hidden="true" /> All my learning
        </Link>
    );
    if (!bundle) {
        return (
            <>
                {back}
                <EmptyState icon={<Layers className="w-6 h-6" />} title="This bundle isn’t in your learning"
                    description="It may have been removed, or your access has ended."
                    action={<Link href="/student/courses" className="px-4 py-2 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-sm font-semibold">Browse bundles</Link>} />
            </>
        );
    }
    const done = bundle.courses.filter(c => c.status === 'completed').length;
    return (
        <>
            {back}
            <header className="mb-5">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">Bundle learning path</p>
                <h1 className="mt-1 text-2xl sm:text-3xl font-black tracking-tight text-gray-900 dark:text-white">{bundle.name}</h1>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {done} of {bundle.courses.length} courses completed · {bundle.courses.length - done} remaining · follow the courses in order for the best results.
                </p>
            </header>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                <BundleCard bundle={bundle} collapsed={false} onToggle={() => {}} onOpenCourse={id => router.push(`/student/courses/${encodeURIComponent(id)}`)} />
            </div>
        </>
    );
}

function LearningList({ bundles, individual, practice, total }: { bundles: LearningBundle[]; individual: LearningCourse[]; practice: LearningCourse[]; total: number }) {
    const router = useRouter();
    const [filter, setFilter] = useState<Filter>('all');
    const [query, setQuery] = useState('');
    const q = useDeferredValue(query).toLowerCase().trim();
    // Fold bundles by default when there are several, so the page stays short.
    const [folded, setFolded] = useState<Set<string>>(() => new Set(bundles.length > 1 ? bundles.slice(1).map(b => b.id) : []));

    const match = useMemo(() => (c: LearningCourse) =>
        (filter === 'all' || c.status === filter) && (!q || c.title.toLowerCase().includes(q) || (c.bundleName ?? '').toLowerCase().includes(q)), [filter, q]);

    const shownBundles = bundles
        .map(b => ({ ...b, courses: b.courses.filter(match) }))
        .filter(b => b.courses.length > 0 || (!q && filter === 'all'));
    const shownIndividual = individual.filter(match);
    const shownPractice = practice.filter(match);
    const nothing = !shownBundles.length && !shownIndividual.length && !shownPractice.length;
    const open = (id: string) => router.push(`/student/courses/${encodeURIComponent(id)}`);

    if (total === 0) {
        return (
            <>
                <Title />
                <EmptyState icon={<GraduationCap className="w-6 h-6" />} title="You haven’t enrolled in a course yet"
                    description="Courses you buy, get through a bundle or are given access to appear here."
                    action={<Link href="/student/courses" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-sm font-semibold"><Compass className="w-4 h-4" aria-hidden="true" /> Browse bundles</Link>} />
            </>
        );
    }

    return (
        <>
            <Title />
            <div className="flex flex-col md:flex-row md:items-center gap-3 mb-6">
                <div role="group" aria-label="Filter by status" className="inline-flex max-w-full overflow-x-auto scrollbar-hide gap-1 p-1 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                    {FILTERS.map(f => (
                        <button key={f.key} type="button" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}
                            className={`h-8 px-3 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${filter === f.key ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
                            {f.label}
                        </button>
                    ))}
                </div>
                <label className="relative md:ml-auto md:w-72">
                    <span className="sr-only">Search my courses</span>
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" aria-hidden="true" />
                    <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search my courses"
                        className="w-full h-10 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 pl-9 pr-9 text-sm text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700"><X className="w-4 h-4" /></button>}
                </label>
            </div>

            {nothing ? (
                <EmptyState icon={<SearchX className="w-6 h-6" />} title="No courses match" description="Try another status or search term."
                    action={<button type="button" onClick={() => { setFilter('all'); setQuery(''); }} className="px-4 py-2 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-sm font-semibold">Clear filters</button>} />
            ) : (
                <div className="space-y-10">
                    {shownBundles.length > 0 && (
                        <Section title="My bundles" icon={<Layers className="w-4 h-4" aria-hidden="true" />} count={shownBundles.length}>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {shownBundles.map(b => (
                                    <BundleCard key={b.id} bundle={b} collapsed={folded.has(b.id) && !q && filter === 'all'}
                                        onToggle={() => setFolded(prev => { const n = new Set(prev); if (!n.delete(b.id)) n.add(b.id); return n; })}
                                        onOpenCourse={open} />
                                ))}
                            </div>
                        </Section>
                    )}
                    {shownIndividual.length > 0 && (
                        <Section title="Individual courses" icon={<GraduationCap className="w-4 h-4" aria-hidden="true" />} count={shownIndividual.length}>
                            <CourseGrid courses={shownIndividual} />
                        </Section>
                    )}
                    {shownPractice.length > 0 && (
                        <Section title="Problem solving" icon={<Brain className="w-4 h-4" aria-hidden="true" />} count={shownPractice.length}>
                            <CourseGrid courses={shownPractice} showBundle />
                        </Section>
                    )}
                </div>
            )}
        </>
    );
}

function Title() {
    return (
        <header className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900 dark:text-white">My Learning</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">All your bundles and courses, with your progress in each.</p>
        </header>
    );
}

function Section({ title, icon, count, children }: { title: string; icon: React.ReactNode; count: number; children: React.ReactNode }) {
    const id = `learning-${title.toLowerCase().replace(/\s+/g, '-')}`;
    return (
        <section aria-labelledby={id}>
            <h2 id={id} className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-white mb-4">
                <span className="text-gray-400">{icon}</span>{title}<span className="text-sm font-semibold text-gray-400 tabular-nums">{count}</span>
            </h2>
            {children}
        </section>
    );
}

export function CourseGrid({ courses, showBundle = false }: { courses: LearningCourse[]; showBundle?: boolean }) {
    return (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {courses.map(c => <li key={c.id}><LearningCourseCard course={c} showBundle={showBundle} /></li>)}
        </ul>
    );
}

/** An owned course with its progress and a direct continue action. */
export function LearningCourseCard({ course, showBundle = false }: { course: LearningCourse; showBundle?: boolean }) {
    const done = course.status === 'completed';
    return (
        <Link href={courseHref(course)}
            className="group flex flex-col h-full rounded-2xl border border-gray-200/80 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden hover:-translate-y-0.5 hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700 transition-all motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
            <div className="relative aspect-[16/8] overflow-hidden">
                <LearningThumb src={course.thumbnail_url} templateType={course.templateType} className="w-full h-full group-hover:scale-[1.04] transition-transform duration-500 motion-reduce:transform-none" />
                <span className="absolute top-3 right-3"><StatusPill status={course.status} /></span>
            </div>
            <div className="p-4 flex flex-col flex-1">
                <h3 className="font-semibold text-sm text-gray-900 dark:text-white leading-snug line-clamp-2 group-hover:text-blue-700 dark:group-hover:text-blue-300">{course.title}</h3>
                {showBundle && course.bundleName && <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400 truncate">{course.bundleName}</p>}
                <div className="mt-auto pt-4">
                    <div className="flex justify-between text-xs mb-1.5 text-gray-500 dark:text-gray-400">
                        <span>{course.completedSections} / {course.totalSections} {unitWord(course, course.totalSections)}</span>
                        <span className="font-semibold tabular-nums">{course.progress}%</span>
                    </div>
                    <ProgressBar value={course.progress} label={`${course.title}: ${course.progress}% complete`} />
                    <p className="mt-3 text-sm font-semibold text-blue-600 dark:text-blue-400">{done ? 'Review course →' : course.status === 'in-progress' ? 'Continue learning →' : 'Start course →'}</p>
                </div>
            </div>
        </Link>
    );
}

function ListSkeleton() {
    return (
        <div aria-busy="true" aria-label="Loading your courses">
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-72 mb-8" />
            <Skeleton className="h-40 rounded-2xl mb-4" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{[0, 1, 2].map(i => <Skeleton key={i} className="h-56 rounded-2xl" />)}</div>
        </div>
    );
}
