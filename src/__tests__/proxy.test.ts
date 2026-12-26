import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { describe, expect, test } from 'vitest';
import { isProtectedPath, PROTECTED_SEGMENTS, proxy } from '@/proxy';

const PUBLIC_ROUTES = ['catalog', 'contact', 'learn', 'login', 'products', 'register', 'signup', 'success-stories', 'team', 'training', 'u', 'verify'];

const visit = (path: string, token?: string) =>
    proxy(new NextRequest(`https://www.freshkite.in${path}`, token ? { headers: { cookie: `token=${token}` } } : undefined));

describe('route access', () => {
    test('every route folder is deliberately public or protected', () => {
        const folders = readdirSync(join(process.cwd(), 'src/app'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
        expect(folders.sort()).toEqual([...PUBLIC_ROUTES, ...PROTECTED_SEGMENTS].sort());
    });

    test.each(PROTECTED_SEGMENTS)('/%s sends signed-out visitors to login and remembers the page', segment => {
        const res = visit(`/${segment}/x?tab=1`);
        expect(res.status).toBe(307);
        expect(res.headers.get('location')).toBe(`https://www.freshkite.in/login?next=${encodeURIComponent(`/${segment}/x?tab=1`)}`);
        expect(visit(`/${segment}`).status).toBe(307);
        expect(visit(`/${segment}/x`, 'jwt').status).toBe(200);
        expect(res.headers.get('x-robots-tag')).toContain('noindex');
        expect(visit(`/${segment}/x`, 'jwt').headers.get('x-robots-tag')).toContain('noindex');
    });

    test.each(['/', '/robots.txt', '/sitemap.xml', '/og-image.png', '/training', '/learn/coding-practice', '/no-such-page'])('%s is served without signing in', path => {
        expect(visit(path).headers.get('location')).toBeNull();
        expect(visit(path).headers.get('x-robots-tag')).toBeNull();
    });

    test('odd spellings of a protected path do not slip through', () => {
        expect(isProtectedPath('/Admin')).toBe(true);
        expect(isProtectedPath('/%61dmin/students')).toBe(true);
        expect(isProtectedPath('/administrator')).toBe(false);
    });

    test('signed-in users leave the login page', () => {
        expect(visit('/login', 'jwt').headers.get('location')).toBe('https://www.freshkite.in/');
    });
});
