"use client";

import Link from 'next/link';
import { useMemo } from 'react';
import { GraduationCap, PlayCircle } from 'lucide-react';
import type { CatalogCourse } from '@/types/catalog';
import { useLearningInsights, useMyLearning } from '@/hooks/use-my-learning';
import { lastActivityByCourse, relativeTime, type LearningCourse } from '@/lib/learning';
import { ProgressBar, StatusPill } from '@/components/student/learning-ui';
import { CourseCover, EmptyState } from './ui';

/**
 * The store's "My courses" tab. Which courses are listed comes from the
 * access resolver (exactly what the backend lets the student open); progress
 * and last activity come from the student's learning data when available.
 */
export function MyCoursesPanel({ courses, ready, onBrowse }: { courses: CatalogCourse[]; ready: boolean; onBrowse: () => void }) {
    const learning = useMyLearning({ maxAgeMs: 30_000 });
    const insights = useLearningInsights({ maxAgeMs: 30_000 });
    const progress = useMemo(() => {
        const m = new Map<string, LearningCourse>();
        for (const c of learning.data?.all ?? []) { m.set(c.id, c); if (c._id) m.set(c._id, c); }
        return m;
    }, [learning.data]);
    const last = useMemo(() => lastActivityByCourse(insights.data?.timeline ?? []), [insights.data]);

    if (!ready) return <p className="text-sm text-gray-500" role="status">Checking your enrollments…</p>;
    if (!courses.length) {
        return (
            <EmptyState
                icon={<GraduationCap className="w-6 h-6" />}
                title="You haven’t enrolled in a course yet"
                description="Courses you buy, get through a bundle or are given access to will appear here."
                action={<button type="button" onClick={onBrowse} className="px-4 py-2 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-sm font-semibold">Explore bundles</button>}
            />
        );
    }

    return (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {courses.map(c => {
                const p = progress.get(c.id) ?? progress.get(c._id);
                const event = last.get(c.id);
                const href = `/student/courses/${encodeURIComponent(c.id)}`;
                const cta = !p ? 'Open course' : p.status === 'completed' ? 'Review course' : p.status === 'in-progress' ? 'Continue learning' : 'Start course';
                return (
                    <li key={c.id}>
                        <article aria-labelledby={`mine-${c.id}`} className="flex flex-col h-full rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 overflow-hidden">
                            <div className="relative aspect-[16/9] bg-gray-100 dark:bg-gray-800">
                                <CourseCover src={c.thumbnailUrl} title={c.title} kind={c.kind} />
                                {p && <span className="absolute top-3 right-3"><StatusPill status={p.status} /></span>}
                            </div>
                            <div className="p-5 flex flex-col flex-1">
                                <h3 id={`mine-${c.id}`} className="font-bold text-[15px] leading-snug text-gray-900 dark:text-white line-clamp-2">{c.title}</h3>
                                {p?.bundleName && <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400 truncate">{p.bundleName}</p>}
                                <div className="mt-auto pt-4">
                                    {p ? (
                                        <>
                                            <div className="flex justify-between text-xs mb-1.5 text-gray-500 dark:text-gray-400">
                                                <span>{p.completedSections} / {p.totalSections} done</span>
                                                <span className="font-semibold tabular-nums">{p.progress}%</span>
                                            </div>
                                            <ProgressBar value={p.progress} label={`${c.title}: ${p.progress}% complete`} />
                                        </>
                                    ) : learning.loading ? (
                                        <div className="h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 animate-pulse" aria-hidden="true" />
                                    ) : null}
                                    <p className="mt-2 h-4 text-[11px] text-gray-400 truncate">
                                        {event ? <>Last activity <time dateTime={event.at}>{relativeTime(event.at)}</time></> : ''}
                                    </p>
                                    <Link href={href} className="mt-3 inline-flex w-full items-center justify-center gap-2 h-10 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 transition-colors">
                                        <PlayCircle className="w-4 h-4" aria-hidden="true" /> {cta}
                                    </Link>
                                </div>
                            </div>
                        </article>
                    </li>
                );
            })}
        </ul>
    );
}
