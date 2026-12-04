"use client";

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { PanelLeftOpen } from 'lucide-react';
import { Header } from '@/components/layout/header';
import { useAuth } from '@/hooks/use-auth';
import { LearningSidebarPanel, LearningSidebarRail } from './learning-sidebar';
import { useMediaQuery, useSidebarPrefs } from './sidebar-prefs';

/**
 * Layout for the student's learning area (/student, /student/learning and the
 * course player). The sidebar lives in the route layout, so it stays mounted —
 * scroll position, open bundles and search survive navigation between courses.
 *
 *  - ≥1024px: full sidebar, collapsible to an icon rail (remembered);
 *  - 768–1023px, and beside the course player: icon rail, the full list opens
 *    as an overlay so reading space is never squeezed;
 *  - <768px: a "My learning" button opens the sidebar as a drawer.
 * Staff opening a course here get the plain page (the sidebar is the student's).
 */
export function StudentShell({ children }: { children: ReactNode }) {
    const { user } = useAuth();
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);
    const isStudent = mounted && user?.role === 'student';
    const pathname = usePathname() || '';
    const inPlayer = pathname.startsWith('/student/courses/');

    const wide = useMediaQuery('(min-width: 1024px)');
    const { prefs, setCompact } = useSidebarPrefs();
    const [drawer, setDrawer] = useState<{ open: boolean; search: boolean }>({ open: false, search: false });
    const openDrawer = useCallback((search = false) => setDrawer({ open: true, search }), []);
    const closeDrawer = useCallback(() => setDrawer(d => ({ ...d, open: false })), []);

    // Navigating closes the drawer.
    useEffect(() => { closeDrawer(); }, [pathname, closeDrawer]);

    if (!isStudent) {
        return (
            <>
                <Header />
                {children}
            </>
        );
    }

    const expanded = wide && !inPlayer && !prefs.compact;
    const expand = () => (wide && !inPlayer ? setCompact(false) : openDrawer());

    return (
        <>
            <Header />
            <div className="flex min-h-[calc(100vh-4rem)] bg-gray-50 dark:bg-gray-950">
                <aside
                    aria-label="Learning sidebar"
                    className={`hidden md:block shrink-0 z-30 border-r border-gray-200/80 dark:border-gray-800 bg-white dark:bg-gray-900 transition-[width] duration-200 ease-out motion-reduce:transition-none ${expanded ? 'w-72' : 'w-[68px]'}`}
                >
                    <div className="sticky top-16 h-[calc(100vh-4rem)]">
                        {expanded
                            ? <LearningSidebarPanel onCollapse={() => setCompact(true)} />
                            : <LearningSidebarRail onExpand={expand} onSearch={() => (wide && !inPlayer ? setCompact(false) : openDrawer(true))} />}
                    </div>
                </aside>

                <div className="flex-1 min-w-0">
                    <div className="md:hidden px-4 pt-3">
                        <button
                            type="button"
                            onClick={() => openDrawer()}
                            aria-haspopup="dialog"
                            aria-expanded={drawer.open}
                            className="inline-flex items-center gap-2 h-10 px-3.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-sm font-semibold text-gray-800 dark:text-gray-100 shadow-sm"
                        >
                            <PanelLeftOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" /> My learning
                        </button>
                    </div>
                    {children}
                </div>
            </div>
            <SidebarDrawer open={drawer.open} search={drawer.search} onClose={closeDrawer} />
        </>
    );
}

/** The full sidebar as a modal drawer (mobile, tablets, course player). */
function SidebarDrawer({ open, search, onClose }: { open: boolean; search: boolean; onClose: () => void }) {
    const panelRef = useRef<HTMLDivElement>(null);
    const returnFocus = useRef<HTMLElement | null>(null);

    useEffect(() => {
        if (!open) return;
        returnFocus.current = document.activeElement as HTMLElement | null;
        const panel = panelRef.current;
        if (!search) panel?.querySelector<HTMLElement>('[data-nav-item]')?.focus();
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') { e.preventDefault(); onClose(); }
            if (e.key === 'Tab' && panel) {
                // Keep focus inside the drawer.
                const f = Array.from(panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])'))
                    .filter(el => !el.closest('[inert]'));
                if (!f.length) return;
                const first = f[0];
                const last = f[f.length - 1];
                if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
                else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
            }
        };
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prevOverflow;
            returnFocus.current?.focus?.();
        };
    }, [open, search, onClose]);

    if (!open) return null;
    return (
        <div className="fixed inset-0 z-[60]">
            <div className="absolute inset-0 bg-gray-950/40 backdrop-blur-[1px] animate-[fadeIn_150ms_ease-out] motion-reduce:animate-none" onClick={onClose} aria-hidden="true" />
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-label="Learning navigation"
                className="absolute inset-y-0 left-0 w-[min(20rem,88vw)] bg-white dark:bg-gray-900 shadow-2xl border-r border-gray-200 dark:border-gray-800 animate-[slideInLeft_200ms_ease-out] motion-reduce:animate-none"
            >
                <LearningSidebarPanel onClose={onClose} autoFocusSearch={search} />
            </div>
        </div>
    );
}
