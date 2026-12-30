import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

const replace = vi.hoisted(() => vi.fn());
const getStudentCourses = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({
    useRouter: () => ({ replace, push: vi.fn() }),
    useSearchParams: () => new URLSearchParams(),
    usePathname: () => '/student',
}));
vi.mock('@/hooks/use-auth', () => ({ useAuth: () => ({ user: { id: 'new', role: 'student', name: 'New Student' }, isLoading: false }) }));
vi.mock('@/services/api/student.api', () => ({ studentService: { getStudentCourses, getDashboardStats: vi.fn().mockResolvedValue({ id: null, enrolledCourses: 0 }) } }));
vi.mock('@/services/api/account.api', () => ({
    profileService: {
        get: vi.fn().mockResolvedValue({ restricted: false, academic: { stats: null, activity: null } }),
        timeline: vi.fn().mockResolvedValue({ data: [] }),
        problems: vi.fn(),
    },
}));

import { __resetLearningStores } from '@/hooks/use-my-learning';
import StudentPage from '../page';

beforeEach(() => { __resetLearningStores(); getStudentCourses.mockResolvedValue({ displayItems: [] }); });
afterEach(() => { cleanup(); vi.clearAllMocks(); });

test('a student with no courses stays on the main dashboard and is pointed to the store', async () => {
    render(<StudentPage />);
    expect(await screen.findByText('Your learning starts here')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Explore bundles/ }).getAttribute('href')).toBe('/student/courses');
    expect(replace).not.toHaveBeenCalled();
});
