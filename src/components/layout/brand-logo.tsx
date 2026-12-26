"use client";

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import logo from '@/assets/marketing/logo.jpg';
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

/** The Freshkite logo used in every app header: the same mark and wordmark as the public site. */
export function BrandLogo({ className = '' }: { className?: string }) {
    const href = useBrandHomeHref();
    return (
        <Link href={href} className={`flex items-center gap-2 group shrink-0 ${className}`}>
            <span className="relative h-8 w-8 rounded-lg overflow-hidden shrink-0 border border-gray-200 dark:border-white/10">
                <Image src={logo} alt="" fill sizes="32px" className="object-cover" />
            </span>
            <span className="text-xl font-bold tracking-tight text-gray-900 dark:text-white leading-none">
                Fresh<span className="text-[#2563EB] dark:text-blue-400">kite</span>
            </span>
        </Link>
    );
}
