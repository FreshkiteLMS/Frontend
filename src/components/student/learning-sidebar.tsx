"use client";

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useDeferredValue, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
    Brain, ChevronDown, ChevronsLeft, ChevronsRight, Compass, GraduationCap, LayoutDashboard, Search, Sparkles, X,
    type LucideIcon,
} from 'lucide-react';
import { useMyLearning } from '@/hooks/use-my-learning';
import { searchLearning, type LearningBundle, type LearningCourse, type MyLearning } from '@/lib/learning';
import { useSidebarPrefs } from './sidebar-prefs';
import { CourseStatusMark, LearningThumb, ProgressRing, Skeleton } from './learning-ui';

export const courseHref = (c: Pick<LearningCourse, 'id'>) => `/student/courses/${encodeURIComponent(c.id)}`;
export const bundleHref = (b: Pick<LearningBundle, 'id'>) => `/student/learning?bundle=${encodeURIComponent(b.id)}`;

const MAIN_NAV: { href: string; label: string; icon: LucideIcon; exact?: boolean }[] = [
    { href: '/student', label: 'Overview', icon: LayoutDashboard, exact: true },
    { href: '/student/learning', label: 'My Learning', icon: GraduationCap },
    { href: '/student/courses', label: 'Browse courses', icon: Compass, exact: true },
];

/** Arrow keys move between items of the navigation (Tab still works as usual). */
function onNavKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[data-nav-item]'));
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (i === -1 && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : e.key === 'ArrowDown' ? Math.min(items.length - 1, i + 1) : Math.max(0, i - 1);
    items[next]?.focus();
}

function useActive() {
    const pathname = usePathname() || '';
    const params = useSearchParams();
    const bundleParam = pathname === '/student/learning' ? params?.get('bundle') ?? null : null;
    return {
        pathname,
        isCourse: (c: LearningCourse) => pathname === courseHref(c) || (!!c._id && pathname === `/student/courses/${c._id}`),
        isBundle: (b: LearningBundle) => bundleParam === b.id,
        isNav: (href: string, exact?: boolean) => {
            // A bundle overview is highlighted on its bundle, not on "My Learning".
            if (href === '/student/learning') return pathname === href && !bundleParam;
            return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
        },
    };
}

// ─── Full sidebar ───────────────────────────────────────────────────────────

/**
 * The student's persistent learning navigation: overview links, owned bundles
 * (expandable, with their courses in path order), individual courses and
 * problem-solving practice, plus a course search. Used on desktop as a column
 * and on mobile inside the drawer.
 */
export function LearningSidebarPanel({ onCollapse, onClose, autoFocusSearch = false }: {
    /** Desktop: switch to the compact rail. */
    onCollapse?: () => void;
    /** Drawer: close it. */
    onClose?: () => void;
    autoFocusSearch?: boolean;
}) {
    const { data, loading, error, reload } = useMyLearning();
    const [query, setQuery] = useState('');
    const deferred = useDeferredValue(query);
    const results = useMemo(() => (data && deferred.trim() ? searchLearning(data, deferred) : null), [data, deferred]);
    const active = useActive();

    return (
        <div className="flex flex-col h-full min-h-0">
            <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-3">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-gray-400 dark:text-gray-500">My learning</p>
                {onCollapse && (
                    <button type="button" onClick={onCollapse} aria-label="Collapse sidebar" title="Collapse sidebar"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                        <ChevronsLeft className="w-4 h-4" aria-hidden="true" />
                    </button>
                )}
                {onClose && (
                    <button type="button" onClick={onClose} aria-label="Close navigation"
                        className="p-2 -mr-1 rounded-lg text-gray-500 hover:text-gray-800 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800">
                        <X className="w-5 h-5" aria-hidden="true" />
                    </button>
                )}
            </div>

            <div className="px-3 pb-3">
                <label className="relative block">
                    <span className="sr-only">Search your courses</span>
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" aria-hidden="true" />
                    <input
                        type="search"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Escape' && query) { e.stopPropagation(); setQuery(''); } }}
                        autoFocus={autoFocusSearch}
                        placeholder="Search your courses"
                        className="w-full h-9 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 pl-9 pr-3 text-sm text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-gray-900"
                    />
                </label>
            </div>

            <nav aria-label="Learning" onKeyDown={onNavKeyDown} className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 pb-6 [scrollbar-width:thin]">
                <ul className="space-y-0.5">
                    {MAIN_NAV.map(item => (
                        <li key={item.href}>
                            <NavRow href={item.href} icon={<item.icon className="w-[18px] h-[18px]" aria-hidden="true" />} label={item.label} active={active.isNav(item.href, item.exact)} />
                        </li>
                    ))}
                </ul>

                {results ? (
                    <SearchResults results={results} query={deferred} isActive={active.isCourse} />
                ) : loading ? (
                    <SidebarSkeleton />
                ) : error ? (
                    <div className="mt-6 px-2 text-sm text-gray-500 dark:text-gray-400" role="alert">
                        Couldn’t load your courses.{' '}
                        <button type="button" onClick={() => void reload()} className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">Try again</button>
                    </div>
                ) : data && data.all.length === 0 ? (
                    <div className="mt-6 mx-1 rounded-xl border border-dashed border-gray-200 dark:border-gray-800 p-4 text-center">
                        <Sparkles className="w-5 h-5 mx-auto text-blue-500 mb-2" aria-hidden="true" />
                        <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">No courses yet</p>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Courses and bundles you enrol in appear here.</p>
                        <Link href="/student/courses" className="mt-3 inline-block text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline">Browse bundles →</Link>
                    </div>
                ) : data ? (
                    <LearningTree data={data} active={active} />
                ) : null}
            </nav>

            {data && data.all.length > 0 && <SidebarFooter data={data} />}
        </div>
    );
}

function LearningTree({ data, active }: { data: MyLearning; active: ReturnType<typeof useActive> }) {
    const { prefs, setBundleOpen } = useSidebarPrefs();
    const containsActive = (b: LearningBundle) => b.courses.some(active.isCourse) || active.isBundle(b);
    // Default: open the bundle you're in; if you're in none, the first one.
    const anyActive = data.bundles.some(containsActive);
    const isOpen = (b: LearningBundle, i: number) => prefs.open[b.id] ?? (containsActive(b) || (!anyActive && i === 0));

    return (
        <>
            {data.bundles.length > 0 && (
                <NavSection title="My bundles" count={data.bundles.length}>
                    {data.bundles.map((b, i) => (
                        <BundleGroup key={b.id} bundle={b} open={isOpen(b, i)} onToggle={o => setBundleOpen(b.id, o)} active={active} />
                    ))}
                </NavSection>
            )}
            {data.individual.length > 0 && (
                <NavSection title="Individual courses" count={data.individual.length}>
                    {data.individual.map(c => <li key={c.id}><CourseRow course={c} active={active.isCourse(c)} /></li>)}
                </NavSection>
            )}
            {data.practice.length > 0 && (
                <NavSection title="Problem solving" count={data.practice.length} icon={<Brain className="w-3.5 h-3.5" aria-hidden="true" />}>
                    {data.practice.map(c => <li key={c.id}><CourseRow course={c} active={active.isCourse(c)} showBundle /></li>)}
                </NavSection>
            )}
        </>
    );
}

function NavSection({ title, count, icon, children }: { title: string; count: number; icon?: ReactNode; children: ReactNode }) {
    const id = `sidebar-section-${title.toLowerCase().replace(/\s+/g, '-')}`;
    return (
        <section className="mt-5" aria-labelledby={id}>
            <h3 id={id} className="flex items-center gap-1.5 px-2 mb-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-gray-400 dark:text-gray-500">
                {icon}{title}<span className="ml-auto font-semibold tabular-nums">{count}</span>
            </h3>
            <ul className="space-y-0.5">{children}</ul>
        </section>
    );
}

const rowBase = 'relative flex items-center gap-2.5 rounded-lg px-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';
const rowIdle = 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/70 hover:text-gray-900 dark:hover:text-white';
const rowActive = 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300 font-semibold';
const ActiveBar = () => <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-blue-600 dark:bg-blue-400" aria-hidden="true" />;

function NavRow({ href, icon, label, active }: { href: string; icon: ReactNode; label: string; active: boolean }) {
    return (
        <Link href={href} data-nav-item aria-current={active ? 'page' : undefined} className={`${rowBase} h-9 font-medium ${active ? rowActive : rowIdle}`}>
            {active && <ActiveBar />}
            <span className={active ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-gray-500'}>{icon}</span>
            <span className="truncate">{label}</span>
        </Link>
    );
}

function CourseRow({ course, active, indent = false, showBundle = false }: { course: LearningCourse; active: boolean; indent?: boolean; showBundle?: boolean }) {
    return (
        <Link
            href={courseHref(course)}
            data-nav-item
            aria-current={active ? 'page' : undefined}
            title={course.title}
            className={`${rowBase} min-h-9 py-1.5 ${indent ? 'pl-3' : ''} ${active ? rowActive : rowIdle}`}
        >
            {active && <ActiveBar />}
            <CourseStatusMark course={course} />
            <span className="min-w-0 flex-1">
                <span className="block truncate leading-snug">{course.title}</span>
                {showBundle && course.bundleName && <span className="block truncate text-[11px] font-normal text-gray-400">{course.bundleName}</span>}
            </span>
            {course.status === 'in-progress' && <span className="text-[11px] tabular-nums text-gray-400 shrink-0">{course.progress}%</span>}
        </Link>
    );
}

function BundleGroup({ bundle, open, onToggle, active }: { bundle: LearningBundle; open: boolean; onToggle: (open: boolean) => void; active: ReturnType<typeof useActive> }) {
    const listId = `sidebar-bundle-${bundle.id}`;
    const done = bundle.courses.filter(c => c.status === 'completed').length;
    const selected = active.isBundle(bundle);
    return (
        <li>
            <div className={`group flex items-center rounded-lg ${selected ? 'bg-blue-50 dark:bg-blue-500/10' : 'hover:bg-gray-100 dark:hover:bg-gray-800/70'}`}>
                <button
                    type="button"
                    data-nav-item
                    onClick={() => onToggle(!open)}
                    onKeyDown={e => {
                        if (e.key === 'ArrowRight' && !open) { e.preventDefault(); onToggle(true); }
                        if (e.key === 'ArrowLeft' && open) { e.preventDefault(); onToggle(false); }
                    }}
                    aria-expanded={open}
                    aria-controls={listId}
                    aria-label={`${open ? 'Collapse' : 'Expand'} ${bundle.name}`}
                    className="p-1.5 ml-0.5 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                    <ChevronDown className={`w-4 h-4 transition-transform duration-200 motion-reduce:transition-none ${open ? '' : '-rotate-90'}`} aria-hidden="true" />
                </button>
                <Link
                    href={bundleHref(bundle)}
                    data-nav-item
                    aria-current={selected ? 'page' : undefined}
                    className={`flex-1 min-w-0 flex items-center gap-2.5 py-1.5 pr-2 rounded-lg text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${selected ? 'text-blue-700 dark:text-blue-300' : 'text-gray-800 dark:text-gray-200'}`}
                >
                    <LearningThumb src={bundle.image_url} kind="bundle" className="w-7 h-7 rounded-md" />
                    <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold leading-snug">{bundle.name}</span>
                        <span className="block text-[11px] text-gray-400">{done}/{bundle.courses.length} courses · {bundle.progress}%</span>
                    </span>
                    <ProgressRing value={bundle.progress} size={18} stroke={2.5} tone={bundle.status === 'completed' ? 'green' : 'blue'} />
                </Link>
            </div>
            {/* grid-rows trick animates height without measuring. */}
            <div id={listId} className={`grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                <ul className="overflow-hidden ml-[18px] pl-2 border-l border-gray-200 dark:border-gray-800 space-y-0.5" aria-label={`${bundle.name} courses`} inert={!open ? true : undefined}>
                    {bundle.courses.map(c => <li key={c.id} className="first:mt-0.5 last:mb-1"><CourseRow course={c} active={active.isCourse(c)} indent /></li>)}
                </ul>
            </div>
        </li>
    );
}

function SearchResults({ results, query, isActive }: { results: LearningCourse[]; query: string; isActive: (c: LearningCourse) => boolean }) {
    return (
        <section className="mt-5" aria-label="Search results">
            <p className="px-2 mb-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-gray-400" aria-live="polite">
                {results.length} result{results.length === 1 ? '' : 's'}
            </p>
            {results.length ? (
                <ul className="space-y-0.5">{results.map(c => <li key={c.id}><CourseRow course={c} active={isActive(c)} showBundle /></li>)}</ul>
            ) : (
                <p className="px-2 text-sm text-gray-500 dark:text-gray-400">No courses match “{query.trim()}”.</p>
            )}
        </section>
    );
}

function SidebarFooter({ data }: { data: MyLearning }) {
    const done = data.all.filter(c => c.status === 'completed').length;
    return (
        <div className="px-4 py-3 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400 flex items-center gap-2">
            <ProgressRing value={data.all.length ? (done / data.all.length) * 100 : 0} size={18} tone="green" />
            <span><span className="font-semibold text-gray-800 dark:text-gray-200 tabular-nums">{done}</span> of {data.all.length} courses completed</span>
        </div>
    );
}

function SidebarSkeleton() {
    return (
        <div className="mt-5 space-y-2 px-1" aria-busy="true" aria-label="Loading your courses">
            <Skeleton className="h-3 w-20 mb-3" />
            {[0, 1, 2].map(i => <div key={i} className="flex items-center gap-2.5"><Skeleton className="w-7 h-7 rounded-md" /><Skeleton className="h-3 flex-1" /></div>)}
            <Skeleton className="h-3 w-24 mt-5 mb-3" />
            {[0, 1].map(i => <div key={i} className="flex items-center gap-2.5"><Skeleton className="w-4 h-4 rounded-full" /><Skeleton className="h-3 flex-1" /></div>)}
        </div>
    );
}

// ─── Compact rail ───────────────────────────────────────────────────────────

/** Icon-only rail (desktop compact mode, tablets, and beside the course player). */
export function LearningSidebarRail({ onExpand, onSearch }: { onExpand: () => void; onSearch: () => void }) {
    const { data, loading } = useMyLearning();
    const active = useActive();
    const bundleShown = data?.bundles.slice(0, 6) ?? [];
    const practiceTarget = data?.practice[0];

    return (
        <nav aria-label="Learning" onKeyDown={onNavKeyDown} className="flex flex-col items-center h-full py-3 gap-1">
            <RailButton label="Expand sidebar" onClick={onExpand}><ChevronsRight className="w-[18px] h-[18px]" aria-hidden="true" /></RailButton>
            <RailButton label="Search your courses" onClick={onSearch}><Search className="w-[18px] h-[18px]" aria-hidden="true" /></RailButton>
            <span className="my-1 h-px w-8 bg-gray-200 dark:bg-gray-800" aria-hidden="true" />
            {MAIN_NAV.map(item => (
                <RailLink key={item.href} href={item.href} label={item.label} active={active.isNav(item.href, item.exact)}>
                    <item.icon className="w-[18px] h-[18px]" aria-hidden="true" />
                </RailLink>
            ))}
            {(loading || bundleShown.length > 0) && <span className="my-1 h-px w-8 bg-gray-200 dark:bg-gray-800" aria-hidden="true" />}
            {loading && [0, 1, 2].map(i => <Skeleton key={i} className="w-9 h-9 rounded-lg" />)}
            {bundleShown.map(b => (
                <RailLink key={b.id} href={bundleHref(b)} label={`${b.name} · ${b.progress}%`} active={active.isBundle(b) || b.courses.some(active.isCourse)}>
                    <span className="relative">
                        <LearningThumb src={b.image_url} kind="bundle" className="w-7 h-7 rounded-md" />
                        <span className="absolute -right-1.5 -bottom-1.5 bg-white dark:bg-gray-900 rounded-full p-px"><ProgressRing value={b.progress} size={14} stroke={2} /></span>
                    </span>
                </RailLink>
            ))}
            {data && data.bundles.length > bundleShown.length && (
                <RailButton label={`${data.bundles.length - bundleShown.length} more bundles`} onClick={onExpand}>
                    <span className="text-[11px] font-bold">+{data.bundles.length - bundleShown.length}</span>
                </RailButton>
            )}
            {practiceTarget && (
                <RailLink href={courseHref(practiceTarget)} label="Problem solving" active={data!.practice.some(active.isCourse)}>
                    <Brain className="w-[18px] h-[18px]" aria-hidden="true" />
                </RailLink>
            )}
        </nav>
    );
}

const railItem = 'group relative flex items-center justify-center w-10 h-10 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';
function Tooltip({ label }: { label: string }) {
    return (
        <span role="tooltip" className="pointer-events-none absolute left-full ml-3 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-md bg-gray-900 dark:bg-gray-700 px-2 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 z-50">
            {label}
        </span>
    );
}
function RailLink({ href, label, active, children }: { href: string; label: string; active: boolean; children: ReactNode }) {
    return (
        <Link href={href} data-nav-item aria-label={label} aria-current={active ? 'page' : undefined}
            className={`${railItem} ${active ? 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'}`}>
            {children}
            <Tooltip label={label} />
        </Link>
    );
}
function RailButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
    return (
        <button type="button" data-nav-item onClick={onClick} aria-label={label}
            className={`${railItem} text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white`}>
            {children}
            <Tooltip label={label} />
        </button>
    );
}
