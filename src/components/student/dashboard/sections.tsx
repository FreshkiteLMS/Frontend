"use client";

import Link from 'next/link';
import { useSyncExternalStore, type ReactNode } from 'react';
import {
    ArrowRight, Award, BookOpenCheck, Brain, CalendarCheck2, CheckCircle2, ClipboardCheck, Compass, Flame, GraduationCap,
    Info, ListChecks, Minus, Play, Plus, Sparkles, Target, TrendingUp, Trophy,
} from 'lucide-react';
import type { ProblemStats, TimelineEvent } from '@/types/profile';
import {
    ACTIVITY_LABEL, nextInBundle, relativeTime, unitWord,
    type ContinuePick, type LearningBundle, type LearningCourse,
} from '@/lib/learning';
import { bundleHref, courseHref } from '../learning-sidebar';
import { LearningThumb, Panel, PanelTitle, ProgressBar, ProgressRing, Skeleton } from '../learning-ui';

// ─── Welcome ────────────────────────────────────────────────────────────────

export function Welcome({ greeting, firstName, message, streak }: {
    greeting: string; firstName: string; message: string;
    streak: { current: number; longest: number; active_today: boolean } | null;
}) {
    return (
        <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="min-w-0">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900 dark:text-white">
                    {greeting}, {firstName}!
                </h1>
                <p className="mt-1 text-[15px] text-gray-600 dark:text-gray-400">{message}</p>
            </div>
            <StreakChip streak={streak} />
        </header>
    );
}

function StreakChip({ streak }: { streak: { current: number; longest: number; active_today: boolean } | null }) {
    if (!streak) return <Skeleton className="h-12 w-52 rounded-xl" />;
    const live = streak.current > 0;
    return (
        <div className={`self-start sm:self-auto inline-flex items-center gap-3 rounded-xl border px-4 py-2.5 ${live
            ? 'border-orange-200 bg-orange-50 dark:border-orange-900/60 dark:bg-orange-950/30'
            : 'border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900'}`}>
            <Flame className={`w-6 h-6 shrink-0 ${live ? 'text-orange-500' : 'text-gray-300 dark:text-gray-600'}`} aria-hidden="true" />
            <div className="leading-tight">
                <p className="text-sm font-bold text-gray-900 dark:text-white">
                    {live ? `${streak.current}-day learning streak` : 'No streak yet'}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                    {live
                        ? streak.active_today ? 'You learned today — nice!' : 'Learn today to keep it going'
                        : 'Complete a lesson today to start one'}
                </p>
            </div>
        </div>
    );
}

// ─── Continue learning ──────────────────────────────────────────────────────

const lastText = (e: TimelineEvent) => `${ACTIVITY_LABEL[e.type]} “${e.title}” · ${relativeTime(e.at)}`;

export function ContinueLearning({ primary, others, loading, allDone, empty }: {
    primary: ContinuePick | null; others: ContinuePick[]; loading: boolean; allDone: boolean; empty: boolean;
}) {
    if (loading) {
        return <Panel className="p-5 sm:p-6 h-full"><div className="flex gap-5"><Skeleton className="hidden sm:block w-44 h-28 rounded-xl" /><div className="flex-1 space-y-3"><Skeleton className="h-3 w-28" /><Skeleton className="h-6 w-3/4" /><Skeleton className="h-2 w-full" /><Skeleton className="h-11 w-44 rounded-xl" /></div></div></Panel>;
    }
    if (!primary) {
        return (
            <Panel className="p-6 sm:p-8 h-full flex flex-col justify-center" aria-labelledby="continue-title">
                <div className="flex items-start gap-4">
                    <span className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        {allDone ? <Trophy className="w-6 h-6" aria-hidden="true" /> : <Sparkles className="w-6 h-6" aria-hidden="true" />}
                    </span>
                    <div>
                        <h2 id="continue-title" className="text-lg font-bold text-gray-900 dark:text-white">
                            {allDone ? 'You’ve completed every course you’re enrolled in' : empty ? 'Your learning starts here' : 'Your courses are being prepared'}
                        </h2>
                        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                            {allDone ? 'Outstanding work. Pick your next learning path to keep growing.'
                                : empty ? 'Choose a learning path to begin.' : 'Content for your courses will appear here as soon as it’s published.'}
                        </p>
                        <Link href="/student/courses" className="mt-4 inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-sm font-bold">
                            <Compass className="w-4 h-4" aria-hidden="true" /> Explore bundles
                        </Link>
                    </div>
                </div>
            </Panel>
        );
    }

    const c = primary.course;
    const resume = primary.mode === 'resume';
    return (
        <section aria-labelledby="continue-title" className="h-full rounded-2xl overflow-hidden bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white shadow-lg shadow-blue-900/15 flex flex-col">
            <div className="relative p-5 sm:p-6 flex flex-col sm:flex-row gap-5 flex-1">
                <div className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />
                <Link href={courseHref(c)} tabIndex={-1} aria-hidden="true" className="relative shrink-0 block w-full sm:w-48 aspect-video sm:aspect-auto sm:h-[7.5rem] rounded-xl overflow-hidden ring-1 ring-white/20">
                    <LearningThumb src={c.thumbnail_url} templateType={c.templateType} className="w-full h-full" />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/0 hover:bg-black/20 transition-colors">
                        <span className="w-11 h-11 rounded-full bg-white/95 text-blue-700 flex items-center justify-center shadow-lg"><Play className="w-5 h-5 ml-0.5 fill-current" /></span>
                    </span>
                </Link>
                <div className="relative flex-1 min-w-0 flex flex-col">
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-blue-100">{resume ? 'Continue learning' : 'Start learning'}</p>
                    <h2 id="continue-title" className="mt-1 text-xl sm:text-2xl font-black leading-tight tracking-tight line-clamp-2">{c.title}</h2>
                    {c.bundleName && <p className="mt-1 text-sm text-blue-100/90 truncate">Part of {c.bundleName}</p>}
                    {primary.last && <p className="mt-2 text-xs text-blue-100/80 line-clamp-1">Last activity: {lastText(primary.last)}</p>}
                    <div className="mt-auto pt-4">
                        <div className="flex items-center justify-between text-xs font-semibold text-blue-50 mb-1.5">
                            <span>{c.completedSections} of {c.totalSections} {unitWord(c, c.totalSections)}</span>
                            <span className="tabular-nums">{c.progress}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-white/20 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={c.progress} aria-label={`${c.title}: ${c.progress}% complete`}>
                            <div className="h-full rounded-full bg-white transition-[width] duration-700 motion-reduce:transition-none" style={{ width: `${c.progress}%` }} />
                        </div>
                    </div>
                </div>
            </div>
            <div className="relative px-5 sm:px-6 pb-5 sm:pb-6 flex flex-col sm:flex-row sm:items-center gap-3">
                <Link href={courseHref(c)} className="shrink-0 whitespace-nowrap inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-white text-blue-700 hover:bg-blue-50 font-bold text-sm shadow-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-blue-700">
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" /> {resume ? 'Continue learning' : 'Start course'}
                </Link>
                {others.length > 0 && (
                    <ul className="flex flex-wrap gap-2 sm:ml-2" aria-label="Also in progress">
                        {others.map(o => (
                            <li key={o.course.id}>
                                <Link href={courseHref(o.course)} className="inline-flex items-center gap-2 h-9 max-w-[14rem] pl-1.5 pr-3 rounded-lg bg-white/10 hover:bg-white/20 ring-1 ring-white/15 text-xs font-semibold transition-colors">
                                    <ProgressRing value={o.course.progress} size={22} stroke={2.5} tone="white" />
                                    <span className="truncate">{o.course.title}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    );
}

// ─── KPIs ───────────────────────────────────────────────────────────────────

export interface Kpi { key: string; label: string; value: ReactNode; detail: ReactNode; icon: ReactNode; tone: string; info: string }

export function KpiGrid({ items, loading }: { items: Kpi[]; loading: boolean }) {
    return (
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" aria-label="Learning summary">
            {items.map(k => (
                <li key={k.key}>
                    <Panel as="div" className="p-4 sm:p-5 h-full">
                        <div className="flex items-center justify-between gap-2">
                            <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${k.tone}`}>{k.icon}</span>
                            <span className="group relative">
                                <Info className="w-3.5 h-3.5 text-gray-300 dark:text-gray-600" aria-hidden="true" />
                                <span className="sr-only">{k.info}</span>
                                <span role="tooltip" className="pointer-events-none absolute right-0 top-full mt-1.5 w-56 rounded-lg bg-gray-900 dark:bg-gray-700 p-2.5 text-[11px] leading-snug text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 z-20" aria-hidden="true">{k.info}</span>
                            </span>
                        </div>
                        {loading ? (
                            <div className="mt-3 space-y-2"><Skeleton className="h-7 w-16" /><Skeleton className="h-3 w-24" /></div>
                        ) : (
                            <>
                                <p className="mt-3 text-2xl sm:text-[28px] font-black tracking-tight text-gray-900 dark:text-white tabular-nums leading-none">{k.value}</p>
                                <p className="mt-1.5 text-sm font-semibold text-gray-700 dark:text-gray-300">{k.label}</p>
                                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{k.detail}</p>
                            </>
                        )}
                    </Panel>
                </li>
            ))}
        </ul>
    );
}

export const KPI_ICONS = {
    streak: <Flame className="w-[18px] h-[18px]" aria-hidden="true" />,
    days: <CalendarCheck2 className="w-[18px] h-[18px]" aria-hidden="true" />,
    progress: <TrendingUp className="w-[18px] h-[18px]" aria-hidden="true" />,
    completed: <Award className="w-[18px] h-[18px]" aria-hidden="true" />,
};

/** Small secondary figures under the activity chart. */
export function MiniStats({ items }: { items: { label: string; value: number | string; icon: ReactNode }[] }) {
    return (
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {items.map(i => (
                <div key={i.label} className="rounded-xl bg-gray-50 dark:bg-gray-950/60 border border-gray-100 dark:border-gray-800 px-3 py-2.5">
                    <dt className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-500 dark:text-gray-400">{i.icon}{i.label}</dt>
                    <dd className="mt-0.5 text-lg font-black text-gray-900 dark:text-white tabular-nums">{i.value}</dd>
                </div>
            ))}
        </dl>
    );
}

export const MINI_ICONS = {
    lessons: <BookOpenCheck className="w-3.5 h-3.5" aria-hidden="true" />,
    problems: <Brain className="w-3.5 h-3.5" aria-hidden="true" />,
    assessments: <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />,
    week: <ListChecks className="w-3.5 h-3.5" aria-hidden="true" />,
};

// ─── Daily goal ─────────────────────────────────────────────────────────────

const GOAL_KEY = 'fk:daily-goal:v1';
const DEFAULT_GOAL = 3;
const goalListeners = new Set<() => void>();
const readGoal = () => {
    try {
        const n = Number(window.localStorage.getItem(GOAL_KEY));
        return Number.isInteger(n) && n >= 1 && n <= 20 ? n : DEFAULT_GOAL;
    } catch { return DEFAULT_GOAL; }
};
const writeGoal = (n: number) => {
    try { window.localStorage.setItem(GOAL_KEY, String(n)); } catch { /* ignore */ }
    goalListeners.forEach(l => l());
};

/**
 * A personal daily target of learning actions (lessons, problems, questions or
 * assessments completed today, in the student's timezone). The target is a
 * local preference; today's count comes from the activity calendar.
 */
export function DailyGoal({ done, loading }: { done: number; loading: boolean }) {
    const target = useSyncExternalStore(
        l => { goalListeners.add(l); return () => { goalListeners.delete(l); }; },
        readGoal,
        () => DEFAULT_GOAL,
    );
    const pct = Math.min(100, Math.round((done / target) * 100));
    const remaining = Math.max(0, target - done);
    const reached = done >= target;

    return (
        <Panel className="p-5 sm:p-6 h-full flex flex-col" aria-labelledby="goal-title">
            <PanelTitle id="goal-title" hint="Lessons, problems, questions or assessments completed today">Today’s learning goal</PanelTitle>
            <div className="flex items-center gap-5 flex-1">
                {loading ? <Skeleton className="w-24 h-24 rounded-full" /> : (
                    <ProgressRing value={pct} size={96} stroke={9} tone={reached ? 'green' : 'blue'} label={`${done} of ${target} done today`}>
                        <span className="text-center leading-none">
                            <span className="block text-2xl font-black text-gray-900 dark:text-white tabular-nums">{done}</span>
                            <span className="block text-[11px] font-semibold text-gray-500 dark:text-gray-400 mt-0.5">of {target}</span>
                        </span>
                    </ProgressRing>
                )}
                <div className="min-w-0" aria-live="polite">
                    {reached ? (
                        <p className="flex items-center gap-1.5 text-sm font-bold text-emerald-600 dark:text-emerald-400"><CheckCircle2 className="w-4 h-4" aria-hidden="true" /> Goal reached!</p>
                    ) : (
                        <p className="text-sm font-bold text-gray-900 dark:text-white">{remaining} more to go</p>
                    )}
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {reached ? 'Every extra step today strengthens your streak.' : done === 0 ? 'One short session is all it takes to start.' : 'You’re on your way — keep the momentum.'}
                    </p>
                </div>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-3">
                <span id="goal-target-label" className="text-xs font-semibold text-gray-500 dark:text-gray-400 flex items-center gap-1.5"><Target className="w-3.5 h-3.5" aria-hidden="true" /> Daily target</span>
                <div className="flex items-center gap-1" role="group" aria-labelledby="goal-target-label">
                    <button type="button" onClick={() => writeGoal(Math.max(1, target - 1))} disabled={target <= 1} aria-label="Decrease daily target"
                        className="w-8 h-8 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40">
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <span className="w-8 text-center text-sm font-bold tabular-nums text-gray-900 dark:text-white" aria-live="polite">{target}</span>
                    <button type="button" onClick={() => writeGoal(Math.min(20, target + 1))} disabled={target >= 20} aria-label="Increase daily target"
                        className="w-8 h-8 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40">
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                </div>
            </div>
        </Panel>
    );
}

// ─── Learning journey ───────────────────────────────────────────────────────

export function LearningJourney({ bundles, individual, loading }: { bundles: LearningBundle[]; individual: LearningCourse[]; loading: boolean }) {
    const shownBundles = bundles.slice(0, 3);
    const shownCourses = individual.slice(0, Math.max(0, 4 - shownBundles.length));
    const hidden = bundles.length - shownBundles.length + individual.length - shownCourses.length;

    return (
        <Panel className="p-5 sm:p-6" aria-labelledby="journey-title">
            <PanelTitle id="journey-title" hint="Your bundles and courses at a glance"
                action={<Link href="/student/learning" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">View all<span className="sr-only"> my learning</span> <ArrowRight className="w-4 h-4" aria-hidden="true" /></Link>}>
                Your learning journey
            </PanelTitle>
            {loading ? (
                <div className="space-y-3">{[0, 1].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>
            ) : !shownBundles.length && !shownCourses.length ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">Courses and bundles you enrol in will appear here.</p>
            ) : (
                <ul className="space-y-3">
                    {shownBundles.map(b => <li key={b.id}><BundleJourneyRow bundle={b} /></li>)}
                    {shownCourses.map(c => <li key={c.id}><CourseJourneyRow course={c} /></li>)}
                    {hidden > 0 && <li className="text-xs text-gray-500 dark:text-gray-400 pl-1">+ {hidden} more in <Link href="/student/learning" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">My Learning</Link></li>}
                </ul>
            )}
        </Panel>
    );
}

const rowCard = 'flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-950/40 p-3.5 hover:border-blue-200 dark:hover:border-blue-900 transition-colors';

function BundleJourneyRow({ bundle }: { bundle: LearningBundle }) {
    const done = bundle.courses.filter(c => c.status === 'completed').length;
    const left = bundle.courses.length - done;
    const next = nextInBundle(bundle);
    return (
        <div className={rowCard}>
            <div className="flex items-center gap-3 flex-1 min-w-0">
                <LearningThumb src={bundle.image_url} kind="bundle" className="w-12 h-12 rounded-xl" />
                <div className="min-w-0 flex-1">
                    <Link href={bundleHref(bundle)} className="block font-bold text-gray-900 dark:text-white truncate hover:text-blue-700 dark:hover:text-blue-300">{bundle.name}</Link>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{done} of {bundle.courses.length} courses completed{left > 0 ? ` · ${left} remaining` : ''}</p>
                    <div className="mt-2 flex items-center gap-2">
                        <ProgressBar value={bundle.progress} label={`${bundle.name}: ${bundle.progress}% complete`} />
                        <span className="text-xs font-semibold tabular-nums text-gray-600 dark:text-gray-300 w-9 text-right">{bundle.progress}%</span>
                    </div>
                </div>
            </div>
            {next ? (
                <Link href={courseHref(next)} className="shrink-0 inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors">
                    {next.status === 'in-progress' ? 'Continue' : 'Start next'}<span className="sr-only">: {next.title}</span> <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
            ) : (
                <span className="shrink-0 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400"><CheckCircle2 className="w-4 h-4" aria-hidden="true" /> Completed</span>
            )}
        </div>
    );
}

function CourseJourneyRow({ course }: { course: LearningCourse }) {
    const done = course.status === 'completed';
    return (
        <div className={rowCard}>
            <div className="flex items-center gap-3 flex-1 min-w-0">
                <LearningThumb src={course.thumbnail_url} templateType={course.templateType} className="w-12 h-12 rounded-xl" />
                <div className="min-w-0 flex-1">
                    <p className="font-bold text-gray-900 dark:text-white truncate">{course.title}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Individual course · {course.completedSections} of {course.totalSections} {unitWord(course, course.totalSections)}</p>
                    <div className="mt-2 flex items-center gap-2">
                        <ProgressBar value={course.progress} label={`${course.title}: ${course.progress}% complete`} />
                        <span className="text-xs font-semibold tabular-nums text-gray-600 dark:text-gray-300 w-9 text-right">{course.progress}%</span>
                    </div>
                </div>
            </div>
            <Link href={courseHref(course)} className={`shrink-0 inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg text-sm font-semibold transition-colors ${done ? 'border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-gray-800' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}>
                {done ? 'Review' : course.status === 'in-progress' ? 'Continue' : 'Start'}<span className="sr-only">: {course.title}</span> <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
        </div>
    );
}

// ─── Recent activity ────────────────────────────────────────────────────────

const EVENT_ICON: Record<TimelineEvent['type'], { icon: typeof BookOpenCheck; cls: string }> = {
    lesson_completed: { icon: BookOpenCheck, cls: 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-300' },
    problem_solved: { icon: Brain, cls: 'bg-violet-50 text-violet-600 dark:bg-violet-900/30 dark:text-violet-300' },
    assessment_submitted: { icon: ClipboardCheck, cls: 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-300' },
    question_completed: { icon: ListChecks, cls: 'bg-sky-50 text-sky-600 dark:bg-sky-900/30 dark:text-sky-300' },
    course_enrolled: { icon: GraduationCap, cls: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300' },
    course_completed: { icon: Award, cls: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-300' },
    certificate_earned: { icon: Trophy, cls: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-300' },
};

export function RecentActivity({ events, loading }: { events: TimelineEvent[]; loading: boolean }) {
    const shown = events.slice(0, 6);
    return (
        <Panel className="p-5 sm:p-6 h-full" aria-labelledby="recent-title">
            <PanelTitle id="recent-title">Recent activity</PanelTitle>
            {loading ? (
                <div className="space-y-4">{[0, 1, 2, 3].map(i => <div key={i} className="flex gap-3"><Skeleton className="w-8 h-8 rounded-lg" /><div className="flex-1 space-y-1.5"><Skeleton className="h-3 w-4/5" /><Skeleton className="h-2.5 w-1/2" /></div></div>)}</div>
            ) : shown.length === 0 ? (
                <div className="text-center py-6">
                    <Sparkles className="w-6 h-6 mx-auto text-gray-300 dark:text-gray-600 mb-2" aria-hidden="true" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">Lessons you complete and problems you solve will show up here.</p>
                </div>
            ) : (
                <ol className="space-y-3.5">
                    {shown.map((e, i) => {
                        const s = EVENT_ICON[e.type];
                        return (
                            <li key={`${e.at}-${i}`} className="flex items-start gap-3">
                                <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${s.cls}`}><s.icon className="w-4 h-4" aria-hidden="true" /></span>
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm text-gray-800 dark:text-gray-200 leading-snug line-clamp-2">
                                        <span className="text-gray-500 dark:text-gray-400">{ACTIVITY_LABEL[e.type]}</span> <span className="font-semibold">{e.title}</span>
                                    </p>
                                    <p className="text-xs text-gray-400 truncate">
                                        {e.course_title && e.course_title !== e.title ? `${e.course_title} · ` : ''}<time dateTime={e.at}>{relativeTime(e.at)}</time>
                                    </p>
                                </div>
                            </li>
                        );
                    })}
                </ol>
            )}
        </Panel>
    );
}

// ─── Problem solving ────────────────────────────────────────────────────────

export function ProblemPractice({ stats, loading, target }: { stats: ProblemStats | null; loading: boolean; target: LearningCourse | null }) {
    const levels: { key: 'easy' | 'medium' | 'hard'; label: string; cls: string }[] = [
        { key: 'easy', label: 'Easy', cls: 'bg-emerald-500' },
        { key: 'medium', label: 'Medium', cls: 'bg-amber-500' },
        { key: 'hard', label: 'Hard', cls: 'bg-rose-500' },
    ];
    return (
        <Panel className="p-5 sm:p-6 h-full flex flex-col" aria-labelledby="practice-title">
            <PanelTitle id="practice-title" hint="Problems solved across your problem-solving courses">Problem solving</PanelTitle>
            {loading ? (
                <div className="space-y-3"><Skeleton className="h-8 w-24" />{[0, 1, 2].map(i => <Skeleton key={i} className="h-3 w-full" />)}</div>
            ) : !stats ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">Practice stats are unavailable right now.</p>
            ) : (
                <>
                    <p className="text-3xl font-black text-gray-900 dark:text-white tabular-nums">
                        {stats.total_solved}<span className="text-base font-semibold text-gray-400"> / {stats.total_problems}</span>
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">problems solved</p>
                    <dl className="mt-4 space-y-2.5">
                        {levels.map(l => {
                            const d = stats.by_difficulty[l.key];
                            if (!d || !d.total) return null;
                            const pct = Math.round((d.solved / d.total) * 100);
                            return (
                                <div key={l.key}>
                                    <div className="flex justify-between text-xs mb-1">
                                        {/* Difficulty is named in text, never by colour alone. */}
                                        <dt className="font-semibold text-gray-700 dark:text-gray-300">{l.label}</dt>
                                        <dd className="tabular-nums text-gray-500 dark:text-gray-400">{d.solved} / {d.total}</dd>
                                    </div>
                                    <div className="h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden" aria-hidden="true">
                                        <div className={`h-full rounded-full ${l.cls}`} style={{ width: `${pct}%` }} />
                                    </div>
                                </div>
                            );
                        })}
                    </dl>
                </>
            )}
            {target && (
                <Link href={courseHref(target)} className="mt-auto pt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                    Practise now<span className="sr-only">: {target.title}</span> <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
            )}
        </Panel>
    );
}
