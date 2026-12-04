"use client";

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';

/**
 * Where the Freshkite logo leads: the signed-in user's own home
 * (admin → /admin, mentor → /mentor, everyone else → /student). Until the
 * client has mounted it is /student, so server and first render agree.
 */
export function useBrandHomeHref(): string {
    const { user } = useAuth();
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);
    const role = mounted ? (user?.role as string | undefined) : undefined;
    return role === 'admin' ? '/admin' : role === 'mentor' ? '/mentor' : '/student';
}

/** The official Freshkite wordmark used in every app header. */
export function BrandLogo({ className = '' }: { className?: string }) {
    const href = useBrandHomeHref();
    return (
        <Link href={href} className={`flex flex-col group shrink-0 ${className}`}>
            <span className="text-xl font-black tracking-tight text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-none">
                fresh<span className="text-blue-600 dark:text-blue-400">kite</span>
            </span>
            <span className="text-[9px] uppercase tracking-[0.2em] text-gray-400 dark:text-gray-500 font-semibold -mt-0.5">
                Earn while you learn
            </span>
        </Link>
    );
}
