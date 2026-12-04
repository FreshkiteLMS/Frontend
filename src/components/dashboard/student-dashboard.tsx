"use client";

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { PartyPopper, X } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useLearningInsights, useMyLearning, useProblemStats } from '@/hooks/use-my-learning';
import {
    averageProgress, greeting, lastDays, measurable, pickContinue, todayCount, totalLearningDays, unitTotals, weeklyTotals,
} from '@/lib/learning';
import { Panel, PanelTitle } from '@/components/student/learning-ui';
import { WeeklyActivityChart, WeeklyTrendChart } from '@/components/student/dashboard/activity-charts';
import {
    ContinueLearning, DailyGoal, KPI_ICONS, KpiGrid, LearningJourney, MINI_ICONS, MiniStats, ProblemPractice, RecentActivity, Welcome,
    type Kpi,
} from '@/components/student/dashboard/sections';

/** Revalidate in the background when returning from a course (data stays on screen). */
const FRESH_MS = 15_000;

/**
 * The student's overview: what to do next (continue learning, today's goal),
 * how it's going (streak, learning days, progress, completions, weekly
 * activity) and where they are in each learning path. Navigation to every
 * course lives in the learning sidebar, so nothing here is a long list.
 */
export function StudentDashboard() {
    const { user } = useAuth();
    const searchParams = useSearchParams();
    const [showSuccess, setShowSuccess] = useState(searchParams.get('success') === 'true');
    const learning = useMyLearning({ maxAgeMs: FRESH_MS });
    const insights = useLearningInsights({ maxAgeMs: FRESH_MS });
    const hasPractice = (learning.data?.practice.length ?? 0) > 0;
    const problems = useProblemStats(hasPractice);

    // Time of day is the device's; computed after mount so server and client agree.
    const [hour, setHour] = useState<number | null>(null);
    useEffect(() => setHour(new Date().getHours()), []);

    const data = learning.data;
    const activity = insights.data?.activity ?? null;
    const calendar = useMemo(() => activity?.calendar ?? [], [activity]);
    const timeline = useMemo(() => insights.data?.timeline ?? [], [insights.data]);

    const view = useMemo(() => {
        const all = data?.all ?? [];
        const { primary, others } = pickContinue(all, timeline);
        const withContent = measurable(all);
        return {
            primary, others,
            avg: averageProgress(all),
            measured: withContent.length,
            completed: all.filter(c => c.status === 'completed').length,
            inProgress: all.filter(c => c.status === 'in-progress').length,
            total: all.length,
            allDone: withContent.length > 0 && withContent.every(c => c.status === 'completed'),
            units: unitTotals(all),
        };
    }, [data, timeline]);

    const days7 = useMemo(() => lastDays(calendar, 7), [calendar]);
    const weeks = useMemo(() => weeklyTotals(calendar, 12), [calendar]);
    const today = todayCount(calendar);
    const week = days7.reduce((s, d) => s + d.count, 0);
    const streak = activity?.streak ?? (insights.error ? { current: 0, longest: 0, active_today: false } : null);

    const firstName = (user?.name || user?.username || 'there').split(' ')[0];
    const message = !data ? 'Let’s pick up where you left off.'
        : view.total === 0 ? 'Choose a learning path to get started.'
            : view.allDone ? 'Every course complete — time for your next challenge.'
                : streak && streak.current >= 3 ? 'You’re on a roll. Keep your learning momentum going.'
                    : view.primary?.mode === 'start' ? 'A great day to start something new.'
                        : 'You’re making progress. Keep your learning momentum going.';

    const insightsLoading = insights.loading;
    const kpis: Kpi[] = [
        {
            key: 'streak', label: 'Current streak', icon: KPI_ICONS.streak, tone: 'bg-orange-50 text-orange-600 dark:bg-orange-900/30 dark:text-orange-300',
            value: <>{streak?.current ?? 0}<span className="text-base font-semibold text-gray-400"> day{(streak?.current ?? 0) === 1 ? '' : 's'}</span></>,
            detail: `Longest: ${streak?.longest ?? 0} day${(streak?.longest ?? 0) === 1 ? '' : 's'}`,
            info: 'Consecutive days (in your timezone) on which you completed a lesson, solved a problem, completed a question or submitted an assessment. Opening a page does not count.',
        },
        {
            key: 'days', label: 'Learning days', icon: KPI_ICONS.days, tone: 'bg-sky-50 text-sky-600 dark:bg-sky-900/30 dark:text-sky-300',
            value: totalLearningDays(activity),
            detail: `${days7.filter(d => d.count > 0).length} of the last 7 days`,
            info: 'Distinct days on which you completed at least one learning activity.',
        },
        {
            key: 'progress', label: 'Average progress', icon: KPI_ICONS.progress, tone: 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-300',
            value: view.avg === null ? '—' : <>{view.avg}<span className="text-base font-semibold text-gray-400">%</span></>,
            detail: view.measured ? `Across ${view.measured} course${view.measured === 1 ? '' : 's'}` : 'No course content yet',
            info: 'The average completion of your courses, each course counted once. Courses with no published content yet are left out.',
        },
        {
            key: 'completed', label: 'Courses completed', icon: KPI_ICONS.completed, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-300',
            value: <>{view.completed}<span className="text-base font-semibold text-gray-400"> / {view.total}</span></>,
            detail: `${view.inProgress} in progress`,
            info: 'Courses where every lesson, problem or question is complete.',
        },
    ];

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
            {showSuccess && (
                <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4 flex items-center justify-between" role="status">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-emerald-100 dark:bg-emerald-900/40 rounded-xl">
                            <PartyPopper className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        </div>
                        <div>
                            <p className="font-bold text-emerald-900 dark:text-emerald-100 text-sm">Purchase Successful!</p>
                            <p className="text-xs text-emerald-700 dark:text-emerald-300">Your courses are being added. This may take a moment.</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        aria-label="Dismiss"
                        onClick={() => {
                            setShowSuccess(false);
                            window.history.replaceState({}, '', window.location.pathname);
                            void learning.reload();
                        }}
                        className="p-1.5 hover:bg-emerald-100 dark:hover:bg-emerald-800/40 rounded-lg text-emerald-600"
                    >
                        <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                </div>
            )}

            <Welcome greeting={hour === null ? 'Welcome back' : greeting(hour)} firstName={firstName} message={message} streak={streak} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
                <div className="lg:col-span-2">
                    <ContinueLearning
                        primary={view.primary}
                        others={view.others}
                        loading={learning.loading || (insightsLoading && !insights.error)}
                        allDone={view.allDone}
                        empty={view.total === 0}
                    />
                </div>
                <DailyGoal done={today} loading={insightsLoading} />
            </div>

            <KpiGrid items={kpis} loading={learning.loading || insightsLoading} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
                <Panel className="lg:col-span-2 p-5 sm:p-6" aria-labelledby="activity-title">
                    <PanelTitle id="activity-title" hint="Learning actions per day, last 7 days">Weekly activity</PanelTitle>
                    {insightsLoading ? (
                        <div className="h-[170px] rounded-xl bg-gray-50 dark:bg-gray-950/50 animate-pulse motion-reduce:animate-none" aria-hidden="true" />
                    ) : insights.error ? (
                        <p className="h-[120px] flex items-center justify-center text-sm text-gray-500 dark:text-gray-400" role="alert">
                            Activity is unavailable right now.
                            <button type="button" onClick={() => void insights.reload()} className="ml-1.5 font-semibold text-blue-600 dark:text-blue-400 hover:underline">Retry</button>
                        </p>
                    ) : (
                        <>
                            <div className="pt-6">
                                <WeeklyActivityChart days={days7} />
                            </div>
                            {week === 0 && (
                                <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">No learning activity in the last 7 days — complete a lesson to light up today’s bar.</p>
                            )}
                            {weeks.some(w => w.count > 0) && (
                                <div className="mt-6 pt-5 border-t border-gray-100 dark:border-gray-800">
                                    <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-3">Learning trend · last 12 weeks</p>
                                    <WeeklyTrendChart weeks={weeks} />
                                </div>
                            )}
                        </>
                    )}
                    <div className="mt-6">
                        <MiniStats items={[
                            { label: 'Lessons completed', value: view.units.lessons, icon: MINI_ICONS.lessons },
                            { label: 'Problems solved', value: view.units.problems, icon: MINI_ICONS.problems },
                            { label: 'Assessments', value: insights.data?.stats?.assessments_completed ?? 0, icon: MINI_ICONS.assessments },
                            { label: 'Actions this week', value: week, icon: MINI_ICONS.week },
                        ]} />
                    </div>
                </Panel>
                <RecentActivity events={timeline} loading={insightsLoading} />
            </div>

            <div className={`grid grid-cols-1 gap-4 sm:gap-6 ${hasPractice ? 'lg:grid-cols-3' : ''}`}>
                <div className={hasPractice ? 'lg:col-span-2' : ''}>
                    <LearningJourney bundles={data?.bundles ?? []} individual={data?.individual ?? []} loading={learning.loading} />
                </div>
                {hasPractice && (
                    <ProblemPractice
                        stats={problems.data}
                        loading={problems.loading}
                        target={data!.practice.find(c => c.status === 'in-progress') ?? data!.practice.find(c => c.status !== 'completed') ?? data!.practice[0]}
                    />
                )}
            </div>
        </div>
    );
}
