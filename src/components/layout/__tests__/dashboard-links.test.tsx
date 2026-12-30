import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';

const auth = vi.hoisted(() => ({ user: null as null | { id: string; role: string; name: string } }));
vi.mock('@/hooks/use-auth', () => ({ useAuth: () => ({ user: auth.user, logout: vi.fn() }) }));
vi.mock('@/components/layout/theme-provider', () => ({ useTheme: () => ({ theme: 'light', setTheme: vi.fn() }) }));
vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

import { SiteNavbar } from '@/components/marketing/SiteNavbar';
import { SellingNavbar } from '../selling-navbar';

afterEach(cleanup);

describe.each([['student', '/student'], ['mentor', '/mentor'], ['admin', '/admin']])('signed in as %s', (role, home) => {
    test('homepage Dashboard → Browse courses → main dashboard', async () => {
        auth.user = { id: 'u', role, name: 'U' };
        render(<SiteNavbar />);
        expect((await screen.findByRole('link', { name: 'Dashboard' })).getAttribute('href')).toBe('/student/courses');
        cleanup();
        render(<SellingNavbar />);
        await waitFor(() => expect(screen.getByRole('link', { name: /My dashboard/ }).getAttribute('href')).toBe(home));
    });
});

test('signed out, neither bar offers a dashboard', () => {
    auth.user = null;
    render(<><SiteNavbar /><SellingNavbar /></>);
    expect(screen.queryByRole('link', { name: /dashboard/i })).toBeNull();
});
