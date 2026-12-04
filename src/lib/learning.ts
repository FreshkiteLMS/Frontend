/**
 * The student's learning workspace, derived from existing API data only:
 *  - GET /students/:id/courses  → `displayItems` (bundles with their courses in
 *    the admin's order, plus individual courses) with per-course progress;
 *  - GET /profiles/:me          → streaks, activity calendar, counts (built by
 *    the backend from timestamped records: lessons completed, problems solved,
 *    assessments submitted, questions completed — never page visits);
 *  - GET /profiles/:me/timeline → recent learning events.
 * Everything here is pure so the metric definitions can be tested.
 */
import type { TimelineEvent } from '@/types/profile';

export type CourseStatus = 'completed' | 'in-progress' | 'not-started';

export interface LearningCourse {
    id: string;
    _id?: string;
    title: string;
    description?: string;
    thumbnail_url?: string | null;
    templateType?: string;
    progress: number;
    completedSections: number;
    totalSections: number;
    status: CourseStatus;
    /** Bundle this course is shown under, if any. */
    bundleId: string | null;
    bundleName: string | null;
}

export interface LearningBundle {
    id: string;
    name: string;
    image_url?: string | null;
    document_url?: string | null;
    progress: number;
    status: CourseStatus;
    courses: LearningCourse[];
}

export interface MyLearning {
    bundles: LearningBundle[];
    /** Courses outside any bundle (problem-solving ones are listed under `practice`). */
    individual: LearningCourse[];
    /** Every problem-solving course the student holds, bundled or not. */
    practice: LearningCourse[];
    /** Every course once, bundle courses first in bundle order. */
    all: LearningCourse[];
}

export const PROBLEM_TEMPLATE = 'problem-solving';
export const isPractice = (c: Pick<LearningCourse, 'templateType'>) => c.templateType === PROBLEM_TEMPLATE;

const toStatus = (s: unknown, progress: number): CourseStatus =>
    s === 'completed' || s === 'in-progress' || s === 'not-started'
        ? s
        : progress >= 100 ? 'completed' : progress > 0 ? 'in-progress' : 'not-started';

function toCourse(raw: any, bundle: { id: string; name: string } | null): LearningCourse {
    const progress = Math.max(0, Math.min(100, Math.round(Number(raw?.progress) || 0)));
    return {
        id: String(raw?.id ?? raw?._id ?? ''),
        _id: raw?._id ? String(raw._id) : undefined,
        title: String(raw?.title ?? 'Untitled course'),
        description: raw?.description ?? '',
        thumbnail_url: raw?.thumbnail_url ?? null,
        templateType: raw?.templateType,
        progress,
        completedSections: Number(raw?.completedSections) || 0,
        totalSections: Number(raw?.totalSections) || 0,
        status: toStatus(raw?.status, progress),
        bundleId: bundle?.id ?? null,
        bundleName: bundle?.name ?? null,
    };
}

/** Shape the `displayItems` of GET /students/:id/courses for the workspace. */
export function buildMyLearning(displayItems: unknown): MyLearning {
    const items: any[] = Array.isArray(displayItems) ? displayItems : [];
    const bundles: LearningBundle[] = [];
    const individual: LearningCourse[] = [];
    const seen = new Set<string>();
    const all: LearningCourse[] = [];
    const add = (c: LearningCourse) => { if (c.id && !seen.has(c.id)) { seen.add(c.id); all.push(c); } };

    for (const item of items) {
        if (item?.type === 'group') {
            const ref = { id: String(item.id), name: String(item.name ?? 'Bundle') };
            const courses = (Array.isArray(item.courses) ? item.courses : []).map((c: any) => toCourse(c, ref)).filter((c: LearningCourse) => c.id);
            if (!courses.length) continue;
            const progress = Math.max(0, Math.min(100, Math.round(Number(item.progress) || 0)));
            bundles.push({
                id: ref.id, name: ref.name, image_url: item.image_url ?? null, document_url: item.document_url ?? null,
                progress, status: toStatus(item.status, progress), courses,
            });
            courses.forEach(add);
        }
    }
    for (const item of items) {
        if (item?.type === 'group') continue;
        const c = toCourse(item, null);
        if (!c.id || seen.has(c.id)) continue;
        add(c);
        if (!isPractice(c)) individual.push(c);
    }
    return { bundles, individual, practice: all.filter(isPractice), all };
}

/** Courses that have content to complete (an empty course has no meaningful percentage). */
export const measurable = (courses: LearningCourse[]) => courses.filter(c => c.totalSections > 0);

/**
 * Average course progress: the mean completion percentage over the student's
 * courses that have content. Each course counts once (a bundle is not an extra
 * "course"); courses with nothing to complete yet are left out. Null if none.
 */
export function averageProgress(courses: LearningCourse[]): number | null {
    const m = measurable(courses);
    if (!m.length) return null;
    return Math.round(m.reduce((s, c) => s + c.progress, 0) / m.length);
}

/** Completed units across courses, by unit kind. */
export function unitTotals(courses: LearningCourse[]) {
    let lessons = 0;
    let problems = 0;
    let questions = 0;
    for (const c of courses) {
        if (c.templateType === PROBLEM_TEMPLATE) problems += c.completedSections;
        else if (c.templateType === 'aptitude') questions += c.completedSections;
        else lessons += c.completedSections;
    }
    return { lessons, problems, questions };
}

export const unitWord = (c: Pick<LearningCourse, 'templateType'>, n: number) =>
    c.templateType === PROBLEM_TEMPLATE ? (n === 1 ? 'problem' : 'problems')
        : c.templateType === 'aptitude' ? (n === 1 ? 'question' : 'questions')
            : n === 1 ? 'lesson' : 'lessons';

/** The most recent learning event per course (timeline is newest first). */
export function lastActivityByCourse(events: TimelineEvent[] = []): Map<string, TimelineEvent> {
    const out = new Map<string, TimelineEvent>();
    for (const e of events) {
        if (!e.course_id || out.has(e.course_id)) continue;
        if (e.type === 'course_enrolled' || e.type === 'certificate_earned') continue;
        out.set(e.course_id, e);
    }
    return out;
}

export interface ContinuePick {
    course: LearningCourse;
    last: TimelineEvent | null;
    mode: 'resume' | 'start';
}

/**
 * What to resume: the incomplete course the student most recently learned in
 * (by real activity), else any in-progress course, else the first course not
 * started yet (bundle order). Courses without content are skipped. The course
 * page itself opens on the first incomplete lesson.
 */
export function pickContinue(courses: LearningCourse[], events: TimelineEvent[] = []): { primary: ContinuePick | null; others: ContinuePick[] } {
    const last = lastActivityByCourse(events);
    const open = measurable(courses).filter(c => c.status !== 'completed');
    const time = (c: LearningCourse) => { const e = last.get(c.id); return e ? Date.parse(e.at) || 0 : 0; };
    const active = open.filter(c => c.status === 'in-progress' || last.has(c.id))
        .sort((a, b) => time(b) - time(a) || b.progress - a.progress);
    const picks: ContinuePick[] = active.map(c => ({ course: c, last: last.get(c.id) ?? null, mode: 'resume' }));
    if (!picks.length) {
        const first = open.find(c => c.status === 'not-started');
        if (first) picks.push({ course: first, last: null, mode: 'start' });
    }
    return { primary: picks[0] ?? null, others: picks.slice(1, 4) };
}

/** The next course in a bundle's path: first in progress, else first not finished. */
export function nextInBundle(bundle: Pick<LearningBundle, 'courses'>): LearningCourse | null {
    return bundle.courses.find(c => c.status === 'in-progress')
        ?? bundle.courses.find(c => c.status !== 'completed')
        ?? null;
}

// ─── Activity calendar ──────────────────────────────────────────────────────

export interface CalendarDay { date: string; count: number }

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** "2026-12-04" (a date in the student's zone) → weekday, without shifting the day. */
export const weekdayOf = (date: string) => WEEKDAY[new Date(`${date}T00:00:00Z`).getUTCDay()] ?? '';
export const shortDate = (date: string) =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** The calendar ends on "today" in the student's timezone. */
export function lastDays(calendar: CalendarDay[] = [], n = 7): CalendarDay[] {
    return calendar.slice(-n);
}

/** Learning actions per 7-day block, oldest first, ending today. */
export function weeklyTotals(calendar: CalendarDay[] = [], weeks = 12): { start: string; end: string; count: number }[] {
    const days = calendar.slice(-weeks * 7);
    const out: { start: string; end: string; count: number }[] = [];
    for (let i = days.length; i > 0; i -= 7) {
        const chunk = days.slice(Math.max(0, i - 7), i);
        if (!chunk.length) continue;
        out.unshift({ start: chunk[0].date, end: chunk[chunk.length - 1].date, count: chunk.reduce((s, d) => s + d.count, 0) });
    }
    return out;
}

export function todayCount(calendar: CalendarDay[] = []): number {
    return calendar.length ? calendar[calendar.length - 1].count : 0;
}

/** Distinct learning days: the backend's whole-history figure, else what the calendar shows. */
export function totalLearningDays(activity: { learning_days?: number; calendar?: CalendarDay[] } | null | undefined): number {
    if (!activity) return 0;
    if (typeof activity.learning_days === 'number') return activity.learning_days;
    return (activity.calendar ?? []).filter(d => d.count > 0).length;
}

// ─── Copy helpers ───────────────────────────────────────────────────────────

export function greeting(hour: number): string {
    if (hour < 5) return 'Good evening';
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
}

export function relativeTime(iso: string, now = Date.now()): string {
    const t = Date.parse(iso);
    if (!Number.isFinite(t)) return '';
    const s = Math.max(0, Math.round((now - t) / 1000));
    if (s < 60) return 'just now';
    const m = Math.round(s / 60);
    if (m < 60) return `${m} min ago`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h}h ago`;
    const d = Math.round(h / 24);
    if (d === 1) return 'yesterday';
    if (d < 7) return `${d} days ago`;
    if (d < 30) return `${Math.round(d / 7)}w ago`;
    return new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export const ACTIVITY_LABEL: Record<TimelineEvent['type'], string> = {
    lesson_completed: 'Completed lesson',
    problem_solved: 'Solved problem',
    assessment_submitted: 'Submitted assessment',
    question_completed: 'Completed question',
    course_enrolled: 'Enrolled in',
    course_completed: 'Completed course',
    certificate_earned: 'Earned',
};

/** Case-insensitive search over course titles and bundle names. */
export function searchLearning(data: MyLearning, query: string): LearningCourse[] {
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return data.all.filter(c => {
        const hay = `${c.title} ${c.bundleName ?? ''}`.toLowerCase();
        return words.every(w => hay.includes(w));
    });
}
