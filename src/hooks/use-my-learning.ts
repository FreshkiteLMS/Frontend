"use client";

import { useEffect } from 'react';
import { useAuth } from './use-auth';
import { studentService } from '@/services/api/student.api';
import { profileService } from '@/services/api/account.api';
import { createResource } from '@/lib/resource-store';
import { buildMyLearning, type MyLearning } from '@/lib/learning';
import { ACCESS_UPDATED_WINDOW_EVENT } from './use-chat-socket';
import type { ProblemStats, ProfileFull, ProfileStats, TimelineEvent } from '@/types/profile';

/**
 * The student's courses grouped for the workspace (sidebar, dashboard, store).
 * Uses GET /students/:id/courses — the same enriched list the dashboard always
 * used. The user id resolves directly for most accounts; legacy records keyed
 * by another id form are found through /students/dashboard, which also creates
 * the Student record for bundle-only holders (as before).
 */
async function fetchMyLearning(userId: string): Promise<MyLearning> {
    let data: any;
    try {
        data = await studentService.getStudentCourses(userId);
    } catch {
        const stats = await studentService.getDashboardStats();
        if (!stats?.id) return buildMyLearning([]);
        data = await studentService.getStudentCourses(stats.id);
    }
    return buildMyLearning(Array.isArray(data) ? [] : data?.displayItems);
}

export interface LearningInsights {
    stats: ProfileStats | null;
    activity: NonNullable<ProfileFull['academic']>['activity'];
    timeline: TimelineEvent[];
}

/** Streaks, calendar, counts and recent events from the student's own profile (owner view: never privacy-filtered). */
async function fetchInsights(userId: string): Promise<LearningInsights> {
    const [profile, timeline] = await Promise.all([
        profileService.get(userId),
        profileService.timeline(userId, 1).catch(() => ({ data: [] as TimelineEvent[] })),
    ]);
    const academic = !profile.restricted ? profile.academic : null;
    return { stats: academic?.stats ?? null, activity: academic?.activity ?? null, timeline: timeline.data ?? [] };
}

const learning = createResource(fetchMyLearning);
const insights = createResource(fetchInsights);
const problems = createResource((userId: string) => profileService.problems(userId));

let listening = false;
function listenForAccessChanges() {
    if (listening || typeof window === 'undefined') return;
    listening = true;
    // An admin approved a request / a purchase completed: refresh in place.
    window.addEventListener(ACCESS_UPDATED_WINDOW_EVENT, () => { learning.refreshAll(); insights.refreshAll(); });
}

function useStudentKey() {
    const { user, isLoading } = useAuth();
    const isStudent = !isLoading && user?.role === 'student' && !!user.id;
    return { key: isStudent ? user!.id : null, isStudent, authLoading: isLoading, user };
}

export function useMyLearning(opts: { maxAgeMs?: number } = {}) {
    const { key, isStudent, authLoading } = useStudentKey();
    useEffect(listenForAccessChanges, []);
    const r = learning.useResource(key, opts);
    return { ...r, loading: authLoading || r.loading, isStudent };
}

export function useLearningInsights(opts: { maxAgeMs?: number } = {}) {
    const { key } = useStudentKey();
    return insights.useResource(key, opts);
}

export function useProblemStats(enabled: boolean) {
    const { key } = useStudentKey();
    return problems.useResource(enabled ? key : null, { maxAgeMs: 60_000 });
}

export type { ProblemStats };

/** Test helper. */
export function __resetLearningStores() { learning.__reset(); insights.__reset(); problems.__reset(); }
