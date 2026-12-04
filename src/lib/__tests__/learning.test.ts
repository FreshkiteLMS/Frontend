import { describe, expect, test } from 'vitest';
import {
    averageProgress, buildMyLearning, greeting, lastDays, nextInBundle, pickContinue, searchLearning, todayCount,
    totalLearningDays, unitTotals, weeklyTotals,
} from '../learning';
import { bundleHours, bundleLevelRange, bundleSkills } from '../catalog';
import type { TimelineEvent } from '@/types/profile';

const course = (id: string, over: Record<string, unknown> = {}) => ({
    id, title: `Course ${id}`, progress: 0, completedSections: 0, totalSections: 10, status: 'not-started', ...over,
});

const items = [
    {
        type: 'group', id: 'b1', name: 'Full Stack', progress: 50, status: 'in-progress',
        courses: [course('react', { progress: 100, completedSections: 10, status: 'completed' }), course('node', { progress: 0 }), course('dsa-1', { templateType: 'problem-solving', totalSections: 40, completedSections: 4, progress: 10, status: 'in-progress' })],
    },
    { type: 'group', id: 'empty', name: 'Empty bundle', courses: [] },
    { type: 'individual', ...course('python', { progress: 30, completedSections: 3, status: 'in-progress' }) },
    { type: 'individual', ...course('sheet', { templateType: 'problem-solving', totalSections: 20 }) },
    { type: 'individual', ...course('draft', { totalSections: 0 }) },
    { type: 'individual', ...course('react') }, // duplicate of a bundle course
];

const ev = (type: TimelineEvent['type'], course_id: string, daysAgo: number, title = 'x'): TimelineEvent =>
    ({ type, at: new Date(Date.now() - daysAgo * 86_400_000).toISOString(), title, course_id, course_title: null, detail: null });

describe('buildMyLearning', () => {
    const data = buildMyLearning(items);

    test('keeps bundles with courses in order, and lists every course once', () => {
        expect(data.bundles.map(b => b.id)).toEqual(['b1']);
        expect(data.bundles[0].courses.map(c => c.id)).toEqual(['react', 'node', 'dsa-1']);
        expect(data.all.map(c => c.id)).toEqual(['react', 'node', 'dsa-1', 'python', 'sheet', 'draft']);
        expect(data.all.find(c => c.id === 'node')?.bundleName).toBe('Full Stack');
    });

    test('individual courses exclude bundle courses and problem-solving; practice collects all problem-solving', () => {
        expect(data.individual.map(c => c.id)).toEqual(['python', 'draft']);
        expect(data.practice.map(c => c.id)).toEqual(['dsa-1', 'sheet']);
    });

    test('tolerates missing data', () => {
        expect(buildMyLearning(undefined).all).toEqual([]);
    });
});

describe('metrics', () => {
    const data = buildMyLearning(items);

    test('average progress counts each course with content once (empty courses are left out)', () => {
        // react 100, node 0, dsa-1 10, python 30, sheet 0 → 140 / 5; "draft" has no content.
        expect(averageProgress(data.all)).toBe(28);
        expect(averageProgress([])).toBeNull();
    });

    test('unit totals split lessons, problems and questions', () => {
        expect(unitTotals(data.all)).toEqual({ lessons: 13, problems: 4, questions: 0 });
    });

    test('learning days prefer the whole-history figure', () => {
        expect(totalLearningDays({ learning_days: 42, calendar: [{ date: '2026-12-01', count: 1 }] })).toBe(42);
        expect(totalLearningDays({ calendar: [{ date: '2026-12-01', count: 1 }, { date: '2026-12-02', count: 0 }, { date: '2026-12-03', count: 3 }] })).toBe(2);
        expect(totalLearningDays(null)).toBe(0);
    });

    test('calendar helpers end on today', () => {
        const cal = Array.from({ length: 30 }, (_, i) => ({ date: `2026-11-${String(i + 1).padStart(2, '0')}`, count: i % 3 }));
        expect(lastDays(cal, 7).map(d => d.date)).toEqual(['2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30']);
        expect(todayCount(cal)).toBe(29 % 3);
        const weeks = weeklyTotals(cal, 2);
        expect(weeks).toHaveLength(2);
        expect(weeks[1]).toEqual({ start: '2026-11-24', end: '2026-11-30', count: cal.slice(-7).reduce((s, d) => s + d.count, 0) });
    });
});

describe('pickContinue', () => {
    const data = buildMyLearning(items);

    test('resumes the incomplete course with the most recent real activity', () => {
        const { primary, others } = pickContinue(data.all, [ev('problem_solved', 'dsa-1', 1, 'Two Sum'), ev('lesson_completed', 'python', 3), ev('lesson_completed', 'react', 0)]);
        expect(primary?.course.id).toBe('dsa-1'); // react is completed, so it is skipped
        expect(primary?.mode).toBe('resume');
        expect(primary?.last?.title).toBe('Two Sum');
        expect(others.map(o => o.course.id)).toEqual(['python']);
    });

    test('without activity: an in-progress course, else the first not started', () => {
        expect(pickContinue(data.all).primary?.course.id).toBe('python'); // ties broken by progress
        const fresh = buildMyLearning([{ type: 'individual', ...course('a') }, { type: 'individual', ...course('b') }]);
        expect(pickContinue(fresh.all).primary).toMatchObject({ mode: 'start', course: { id: 'a' } });
    });

    test('nothing to continue when every course is complete', () => {
        const done = buildMyLearning([{ type: 'individual', ...course('a', { progress: 100, status: 'completed' }) }]);
        expect(pickContinue(done.all).primary).toBeNull();
    });

    test('next course in a bundle follows the path order', () => {
        expect(nextInBundle(data.bundles[0])?.id).toBe('dsa-1');
    });
});

describe('copy helpers', () => {
    test('greeting follows the time of day', () => {
        expect(greeting(8)).toBe('Good morning');
        expect(greeting(14)).toBe('Good afternoon');
        expect(greeting(20)).toBe('Good evening');
    });
    test('search matches course and bundle names', () => {
        const data = buildMyLearning(items);
        expect(searchLearning(data, 'full stack node').map(c => c.id)).toEqual(['node']);
        expect(searchLearning(data, 'PYTHON').map(c => c.id)).toEqual(['python']);
        expect(searchLearning(data, ' ')).toEqual([]);
    });
});

describe('bundle summaries', () => {
    test('skills come from course tags, most common first', () => {
        expect(bundleSkills([{ tags: ['React', 'JS'] }, { tags: ['js', 'Node'] }, { tags: [] }])).toEqual(['JS', 'React', 'Node']);
    });
    test('hours only when every course has an estimate', () => {
        expect(bundleHours([{ estimatedHours: 10 }, { estimatedHours: 5.4 }])).toBe(15);
        expect(bundleHours([{ estimatedHours: 10 }, { estimatedHours: null }])).toBeNull();
        expect(bundleHours([])).toBeNull();
    });
    test('level range from stated difficulties', () => {
        expect(bundleLevelRange([{ difficulty: 'advanced' }, { difficulty: 'beginner' }, { difficulty: null }])).toEqual({ from: 'Beginner', to: 'Advanced' });
        expect(bundleLevelRange([{ difficulty: null }])).toBeNull();
    });
});
