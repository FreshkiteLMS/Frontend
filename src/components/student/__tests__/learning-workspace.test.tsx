import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

const nav = vi.hoisted(() => ({ pathname: '/student', search: '' }));
const getStudentCourses = vi.hoisted(() => vi.fn());
const getDashboardStats = vi.hoisted(() => vi.fn());
const profileGet = vi.hoisted(() => vi.fn());
const timeline = vi.hoisted(() => vi.fn());
const problems = vi.hoisted(() => vi.fn());
const auth = vi.hoisted(() => ({ user: { id: 'u1', role: 'student', name: 'Siddharth Rao', email: 's@x.dev' } as Record<string, string> }));

vi.mock('next/navigation', () => ({
    usePathname: () => nav.pathname,
    useSearchParams: () => new URLSearchParams(nav.search),
    useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
vi.mock('@/hooks/use-auth', () => ({ useAuth: () => ({ user: auth.user, isLoading: false }) }));
vi.mock('@/services/api/student.api', () => ({ studentService: { getStudentCourses, getDashboardStats } }));
vi.mock('@/services/api/account.api', () => ({ profileService: { get: profileGet, timeline, problems } }));
vi.mock('@/components/layout/header', () => ({ Header: () => <header>app header</header> }));

import { __resetLearningStores } from '@/hooks/use-my-learning';
import { __resetSidebarPrefs } from '../sidebar-prefs';
import { LearningSidebarPanel } from '../learning-sidebar';
import { StudentShell } from '../student-shell';
import { StudentDashboard } from '@/components/dashboard/student-dashboard';

let wide = true;
beforeAll(() => {
    window.matchMedia = ((q: string) => ({
        matches: q.includes('1024') ? wide : true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
    window.scrollTo = () => {};
});

const c = (id: string, over: Record<string, unknown> = {}) => ({ id, title: id, progress: 0, completedSections: 0, totalSections: 10, status: 'not-started', ...over });
const displayItems = [
    { type: 'group', id: 'fs', name: 'Full Stack Development', progress: 55, status: 'in-progress', courses: [c('React JS', { progress: 100, completedSections: 10, status: 'completed' }), c('Node.js', { progress: 10, completedSections: 1, status: 'in-progress' })] },
    { type: 'group', id: 'ds', name: 'Data Science Mastery', progress: 0, status: 'not-started', courses: [c('Pandas')] },
    { type: 'individual', ...c('Python Programming', { progress: 40, completedSections: 4, status: 'in-progress' }) },
    { type: 'individual', ...c('Basic Problem Solving', { templateType: 'problem-solving', totalSections: 50, completedSections: 5, progress: 10, status: 'in-progress' }) },
];
const days = (counts: number[]) => counts.map((count, i) => ({ date: `2026-11-${String(i + 1).padStart(2, '0')}`, count }));

beforeEach(() => {
    vi.clearAllMocks();
    __resetLearningStores();
    __resetSidebarPrefs();
    window.localStorage.clear();
    nav.pathname = '/student';
    nav.search = '';
    wide = true;
    auth.user = { id: 'u1', role: 'student', name: 'Siddharth Rao', email: 's@x.dev' };
    getStudentCourses.mockResolvedValue({ displayItems });
    profileGet.mockResolvedValue({
        restricted: false,
        academic: {
            stats: { assessments_completed: 2 },
            activity: { calendar: days([0, 1, 0, 2, 3, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 2, 0, 1, 3, 2]), streak: { current: 3, longest: 6, active_today: true }, timezone: 'Asia/Kolkata', learning_days: 17 },
        },
    });
    timeline.mockResolvedValue({ data: [
        { type: 'lesson_completed', at: new Date(Date.now() - 3_600_000).toISOString(), title: 'Express routing', course_id: 'Node.js', course_title: 'Node.js', detail: null },
        { type: 'lesson_completed', at: new Date(Date.now() - 86_400_000 * 2).toISOString(), title: 'Lists', course_id: 'Python Programming', course_title: 'Python Programming', detail: null },
    ] });
    problems.mockResolvedValue({ total_solved: 5, total_problems: 50, by_difficulty: { easy: { solved: 4, total: 20 }, medium: { solved: 1, total: 20 }, hard: { solved: 0, total: 10 } }, by_category: [], recent: [] });
});
afterEach(cleanup);

describe('Learning sidebar', () => {
    test('groups bundles, individual courses and problem solving, with direct course links', async () => {
        nav.pathname = '/student/courses/Node.js';
        render(<LearningSidebarPanel />);
        const bundles = await screen.findByRole('region', { name: /My bundles/ });
        expect(within(bundles).getByRole('link', { name: /Full Stack Development/ }).getAttribute('href')).toBe('/student/learning?bundle=fs');
        // The bundle containing the open course is expanded; its course is marked current.
        const active = within(bundles).getByRole('link', { name: /Node\.js/ });
        expect(active.getAttribute('aria-current')).toBe('page');
        expect(active.getAttribute('href')).toBe('/student/courses/Node.js');
        expect(within(bundles).getByLabelText('Completed')).toBeTruthy(); // React JS is done

        const individual = screen.getByRole('region', { name: /Individual courses/ });
        expect(within(individual).getAllByRole('link').map(l => l.textContent)).toEqual([expect.stringContaining('Python Programming')]);
        const practice = screen.getByRole('region', { name: /Problem solving/ });
        expect(within(practice).getByRole('link', { name: /Basic Problem Solving/ })).toBeTruthy();
    });

    test('bundle groups expand and collapse independently, and the choice is remembered', async () => {
        render(<LearningSidebarPanel />);
        const fs = await screen.findByRole('button', { name: 'Collapse Full Stack Development' });
        const ds = screen.getByRole('button', { name: 'Expand Data Science Mastery' });
        expect(fs.getAttribute('aria-expanded')).toBe('true');
        expect(ds.getAttribute('aria-expanded')).toBe('false');
        fireEvent.click(ds);
        expect(screen.getByRole('button', { name: 'Collapse Data Science Mastery' }).getAttribute('aria-expanded')).toBe('true');
        expect(screen.getByRole('button', { name: 'Collapse Full Stack Development' })).toBeTruthy();
        expect(JSON.parse(window.localStorage.getItem('fk:learning-sidebar:v1')!).open).toEqual({ ds: true });
    });

    test('search filters courses across bundles', async () => {
        render(<LearningSidebarPanel />);
        await screen.findByRole('region', { name: /My bundles/ });
        fireEvent.change(screen.getByRole('searchbox', { name: 'Search your courses' }), { target: { value: 'full stack' } });
        const results = await screen.findByRole('region', { name: 'Search results' });
        expect(within(results).getAllByRole('link').map(l => l.getAttribute('href'))).toEqual(['/student/courses/React%20JS', '/student/courses/Node.js']);
        fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzz' } });
        expect(await screen.findByText(/No courses match/)).toBeTruthy();
    });

    test('empty state for a student with no courses', async () => {
        getStudentCourses.mockResolvedValue({ displayItems: [] });
        render(<LearningSidebarPanel />);
        expect(await screen.findByText('No courses yet')).toBeTruthy();
        expect(screen.getByRole('link', { name: /Browse bundles/ }).getAttribute('href')).toBe('/student/courses');
    });
});

describe('Student shell', () => {
    test('desktop sidebar collapses to an icon rail and back', async () => {
        render(<StudentShell><p>page</p></StudentShell>);
        await screen.findByRole('region', { name: /My bundles/ });
        fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
        expect(await screen.findByRole('button', { name: 'Expand sidebar' })).toBeTruthy();
        expect(screen.getByRole('link', { name: /Full Stack Development · 55%/ })).toBeTruthy(); // bundle icon with tooltip label
        fireEvent.click(screen.getByRole('button', { name: 'Expand sidebar' }));
        expect(await screen.findByRole('button', { name: 'Collapse sidebar' })).toBeTruthy();
    });

    test('beside the course player the rail opens the full list as a dialog, closed with Escape', async () => {
        nav.pathname = '/student/courses/Node.js';
        render(<StudentShell><p>player</p></StudentShell>);
        fireEvent.click(await screen.findByRole('button', { name: 'Expand sidebar' }));
        const dialog = await screen.findByRole('dialog', { name: 'Learning navigation' });
        expect(await within(dialog).findByRole('link', { name: /Node\.js/ })).toBeTruthy();
        fireEvent.keyDown(document, { key: 'Escape' });
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    test('staff get the plain page without the student sidebar', () => {
        auth.user = { id: 'a1', role: 'admin', name: 'Admin', email: 'a@x.dev' };
        render(<StudentShell><p>page</p></StudentShell>);
        expect(screen.getByText('page')).toBeTruthy();
        expect(screen.queryByRole('complementary', { name: 'Learning sidebar' })).toBeNull();
    });
});

describe('Student dashboard', () => {
    test('greets, resumes the most recent course and shows real analytics', async () => {
        render(<StudentDashboard />);
        expect(await screen.findByRole('heading', { level: 1, name: /Siddharth!/ })).toBeTruthy();
        expect(await screen.findByText('3-day learning streak')).toBeTruthy();

        const cont = screen.getByRole('region', { name: 'Node.js' });
        expect(within(cont).getByText('Continue learning', { selector: 'p' })).toBeTruthy();
        expect(within(cont).getByText(/Part of Full Stack Development/)).toBeTruthy();
        expect(within(cont).getByText(/Express routing/)).toBeTruthy();
        expect(within(cont).getByRole('link', { name: /Continue learning/ }).getAttribute('href')).toBe('/student/courses/Node.js');

        const summary = screen.getByRole('list', { name: 'Learning summary' });
        await waitFor(() => expect(within(summary).getByText('17')).toBeTruthy()); // learning days (whole history)
        // (100 + 10 + 0 + 40 + 10) / 5 courses with content
        expect(within(summary).getByText('32')).toBeTruthy();
        expect(within(summary).getByText('Longest: 6 days')).toBeTruthy();

        // Today's goal: today's count (2) of the default target (3).
        expect(screen.getByRole('img', { name: '2 of 3 done today' })).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Decrease daily target' }));
        expect(await screen.findByRole('img', { name: '2 of 2 done today' })).toBeTruthy();
        expect(screen.getByText('Goal reached!')).toBeTruthy();

        expect(screen.getByRole('region', { name: 'Recent activity' }).textContent).toContain('Express routing');
        expect(await screen.findByText('problems solved')).toBeTruthy();
        const journey = screen.getByRole('region', { name: 'Your learning journey' });
        expect(within(journey).getByRole('link', { name: /Continue.*Node\.js/ }).getAttribute('href')).toBe('/student/courses/Node.js');
    });

    test('a new student sees encouraging zero states, not invented numbers', async () => {
        getStudentCourses.mockResolvedValue({ displayItems: [{ type: 'individual', ...c('Intro') }] });
        profileGet.mockResolvedValue({ restricted: false, academic: { stats: { assessments_completed: 0 }, activity: { calendar: days(Array(30).fill(0)), streak: { current: 0, longest: 0, active_today: false }, timezone: 'UTC', learning_days: 0 } } });
        timeline.mockResolvedValue({ data: [] });
        render(<StudentDashboard />);
        expect(await screen.findByText('No streak yet')).toBeTruthy();
        const start = await screen.findByRole('region', { name: 'Intro' });
        expect(within(start).getByRole('link', { name: /Start course/ }).getAttribute('href')).toBe('/student/courses/Intro');
        expect(screen.getByText(/Lessons you complete and problems you solve will show up here/)).toBeTruthy();
        expect(screen.getByText(/No learning activity in the last 7 days/)).toBeTruthy();
        expect(problems).not.toHaveBeenCalled(); // no problem-solving course → no practice request
    });
});
