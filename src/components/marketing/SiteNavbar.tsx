"use client";

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import logo from '@/assets/marketing/logo.jpg';
import { useAuth } from '@/hooks/use-auth';
import { useBrandHomeHref } from '@/components/layout/brand-logo';
import { useMounted } from '@/components/catalog/ui';

const NAV_LINKS = [
    { label: 'Home', href: '/' },
    { label: 'Training', href: '/training' },
    { label: 'Products', href: '/products' },
    { label: 'About', href: '/team' },
    { label: 'Contact', href: '/contact' },
];

/**
 * The public site's navigation. `overHero`: the page opens with a dark hero, so
 * the bar starts transparent and turns white on scroll. Signed-in users get a
 * route to their own home (student, mentor or admin) instead of Login / Get Started.
 */
export function SiteNavbar({ overHero = true }: { overHero?: boolean }) {
    const pathname = usePathname();
    const [scrolled, setScrolled] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const { user } = useAuth();
    const mounted = useMounted();
    const homeHref = useBrandHomeHref();
    const signedIn = mounted && !!user;
    const solid = scrolled || !overHero;

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 20);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
    const cta = signedIn ? { label: 'Dashboard', href: homeHref } : { label: 'Get Started', href: '/signup' };
    const close = () => setMenuOpen(false);

    return (
        <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${solid ? 'bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs' : 'bg-transparent'}`}>
            <nav aria-label="Main" className="max-w-7xl mx-auto px-6 lg:px-8 h-16 flex items-center justify-between">
                <Link href="/" className="flex items-center gap-2" aria-label="Freshkite home">
                    <span className="relative h-9 w-9 rounded-lg overflow-hidden shrink-0 border border-white/10">
                        <Image src={logo} alt="" fill sizes="36px" className="object-cover" />
                    </span>
                    <span className={`text-xl font-bold tracking-tight transition-colors duration-300 ${solid ? 'text-[#0F172A]' : 'text-white'}`}>
                        Fresh<span className="text-[#2563EB]">kite</span>
                    </span>
                </Link>

                <div className="hidden lg:flex items-center gap-7 xl:gap-8">
                    {NAV_LINKS.map(link => (
                        <Link
                            key={link.href}
                            href={link.href}
                            aria-current={isActive(link.href) ? 'page' : undefined}
                            className={`text-sm font-medium transition-colors duration-200 ${isActive(link.href)
                                ? solid ? 'text-[#2563EB]' : 'text-[#60a5fa]'
                                : solid ? 'text-slate-600 hover:text-[#2563EB]' : 'text-slate-300 hover:text-white'}`}
                        >
                            {link.label}
                        </Link>
                    ))}
                </div>

                <div className="hidden lg:flex items-center gap-5">
                    {!signedIn && (
                        <Link href="/login" className={`text-sm font-semibold transition-colors duration-200 ${solid ? 'text-slate-700 hover:text-[#2563EB]' : 'text-white hover:text-[#93c5fd]'}`}>
                            Login
                        </Link>
                    )}
                    <Link href={cta.href} className="bg-[#2563EB] text-white text-sm font-semibold px-5 py-2.5 rounded-lg hover:bg-[#1d4ed8] transition-colors duration-200 hover:shadow-md hover:shadow-[#2563EB]/20">
                        {cta.label}
                    </Link>
                </div>

                <button
                    type="button"
                    onClick={() => setMenuOpen(o => !o)}
                    aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                    aria-expanded={menuOpen}
                    aria-controls="site-mobile-nav"
                    className={`lg:hidden p-2.5 -mr-2.5 rounded-lg transition-colors ${solid ? 'text-slate-600 hover:text-[#0F172A] hover:bg-slate-100' : 'text-slate-300 hover:text-white hover:bg-white/10'}`}
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={menuOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'} />
                    </svg>
                </button>
            </nav>

            {menuOpen && (
                <div id="site-mobile-nav" className="lg:hidden bg-white border-t border-slate-200 px-6 py-5 flex flex-col gap-3 shadow-lg max-h-[calc(100dvh-4rem)] overflow-y-auto">
                    {NAV_LINKS.map(link => (
                        <Link
                            key={link.href}
                            href={link.href}
                            onClick={close}
                            aria-current={isActive(link.href) ? 'page' : undefined}
                            className={`text-sm font-medium transition-colors py-1.5 ${isActive(link.href) ? 'text-[#2563EB]' : 'text-slate-700 hover:text-[#2563EB]'}`}
                        >
                            {link.label}
                        </Link>
                    ))}
                    <div className="pt-4 mt-1 border-t border-slate-100 flex flex-col gap-3">
                        {!signedIn && (
                            <Link href="/login" onClick={close} className="block border border-slate-200 text-slate-700 text-sm font-semibold px-5 py-3 rounded-lg text-center hover:border-slate-300 transition-colors">
                                Login
                            </Link>
                        )}
                        <Link href={cta.href} onClick={close} className="block bg-[#2563EB] text-white text-sm font-semibold px-5 py-3 rounded-lg text-center hover:bg-[#1d4ed8] transition-colors">
                            {cta.label}
                        </Link>
                    </div>
                </div>
            )}
        </header>
    );
}
