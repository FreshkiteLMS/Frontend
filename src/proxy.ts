import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * First path segments that need a signed-in user. Everything else is the public
 * website, including robots.txt, sitemap.xml and unknown URLs, which must return a
 * real 404 rather than the login page. proxy.test.ts fails when a route is added
 * under src/app without being listed here or as public.
 */
export const PROTECTED_SEGMENTS = [
    'admin', 'certificates', 'chat', 'courses', 'friends', 'join-batch', 'leaderboard',
    'mentor', 'notifications', 'profile', 'settings', 'student', 'support',
] as const;

export function isProtectedPath(pathname: string): boolean {
    let segment = pathname.split('/')[1] ?? '';
    try { segment = decodeURIComponent(segment); } catch { /* malformed: compare as it is */ }
    return (PROTECTED_SEGMENTS as readonly string[]).includes(segment.toLowerCase());
}

/** Private pages stay out of search results, whether served or redirected to login. */
function noIndex(res: NextResponse): NextResponse {
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return res;
}

export function proxy(request: NextRequest) {
    const token = request.cookies.get('token')?.value;
    const { pathname } = request.nextUrl;

    // Check if token exists (basic auth check)
    const hasToken = !!token && token.length > 0;

    if (!isProtectedPath(pathname)) {
        // If logged-in user visits login/signup, redirect to home
        if (hasToken && (pathname === '/login' || pathname === '/signup')) {
            return NextResponse.redirect(new URL('/', request.url));
        }
        return NextResponse.next();
    }

    // Signed-in area. Remember where the user was going (e.g. an
    // invite link) so login can send them straight back.
    if (!hasToken) {
        const loginUrl = new URL('/login', request.url);
        loginUrl.searchParams.set('next', pathname + request.nextUrl.search);
        return noIndex(NextResponse.redirect(loginUrl));
    }

    return noIndex(NextResponse.next());
}

export const config = {
    matcher: [
        /*
         * Match all request paths except for the ones starting with:
         * - api (API routes)
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         */
        '/((?!api|_next/static|_next/image|favicon.ico).*)',
    ],
};
