"use client";

import Link from 'next/link';
import type { ReactNode } from 'react';
import { BadgePercent, Check, CheckCircle2, Infinity as InfinityIcon, Package } from 'lucide-react';
import type { CatalogBundle, CatalogCourse } from '@/types/catalog';
import { bundleHours, bundleLevelRange, bundleSkills, formatINR } from '@/lib/catalog';
import { useCourseAccess } from '@/hooks/use-course-access';
import { CourseCover, useMounted } from './ui';
import { DetailsArrow, PurchaseAction } from './purchase-action';

export const bundleDetailsHref = (b: Pick<CatalogBundle, 'id'>) => `/catalog/bundles/${encodeURIComponent(b.id)}`;

/** Savings line, shown only when the bundle is genuinely cheaper than its courses bought one by one. */
export function BundlePrice({ bundle, tone = 'dark' }: { bundle: CatalogBundle; tone?: 'dark' | 'light' }) {
    const muted = tone === 'dark' ? 'text-indigo-200/70' : 'text-gray-400';
    const strong = tone === 'dark' ? 'text-white' : 'text-gray-900 dark:text-white';
    return (
        <div>
            <div className="flex items-baseline gap-2 flex-wrap">
                <span className={`text-3xl font-black tracking-tight ${strong}`}>{formatINR(bundle.price)}</span>
                {bundle.savings > 0 && (
                    <span className={`text-sm font-semibold line-through ${muted}`}>
                        <span className="sr-only">Courses bought separately: </span>{formatINR(bundle.combinedPrice)}
                    </span>
                )}
            </div>
            {bundle.savings > 0 && (
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-500 dark:text-emerald-400">
                    <BadgePercent className="w-3.5 h-3.5" aria-hidden="true" />
                    Save {formatINR(bundle.savings)}{bundle.savingsPercent > 0 ? ` (${bundle.savingsPercent}%)` : ''} vs. buying separately
                </p>
            )}
        </div>
    );
}

/**
 * A bundle as a complete learning path: cover, outcome, the skills and courses
 * it includes, honest totals, real pricing (savings only when genuine), and
 * two actions — explore the path, or buy it. Owned bundles say so and lead
 * to the student's learning path instead of a second purchase.
 */
export function CatalogBundleCard({ bundle, courses, onOpenBundle, secondary }: {
    bundle: CatalogBundle;
    /** The bundle's courses, resolved from the catalog, in bundle order. */
    courses: CatalogCourse[];
    onOpenBundle?: (bundle: CatalogBundle) => void;
    secondary?: ReactNode;
}) {
    const access = useCourseAccess();
    const mounted = useMounted();
    const owned = mounted && access.ownsBundle({ _id: bundle.id, courses: bundle.courseIds.map(courseId => ({ courseId })) });
    const titleId = `bundle-${bundle.id}-title`;
    const preview = courses.slice(0, 4);
    const skills = bundleSkills(courses, 5);
    const hours = bundleHours(courses);
    const levels = bundleLevelRange(courses);
    const facts = [
        `${bundle.courseCount} course${bundle.courseCount === 1 ? '' : 's'}`,
        bundle.totals.modules > 0 && `${bundle.totals.modules} modules`,
        bundle.totals.lessons > 0 && `${bundle.totals.lessons.toLocaleString('en-IN')} lessons`,
        hours && `~${hours} hours`,
    ].filter(Boolean) as string[];
    const exploreClass = 'group/btn inline-flex w-full items-center justify-center gap-2 h-12 px-6 rounded-xl text-[15px] font-bold text-white bg-white/10 hover:bg-white/15 ring-1 ring-white/20 hover:ring-white/35 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';

    return (
        <article
            aria-labelledby={titleId}
            className="group relative flex flex-col h-full rounded-3xl overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 text-white ring-1 ring-white/10 shadow-xl shadow-indigo-950/30 transition-all duration-300 hover:-translate-y-1 hover:shadow-indigo-700/30 hover:ring-indigo-400/40 motion-reduce:transform-none"
        >
            {/* Cover: the bundle image, else a collage of its course covers. */}
            <div className="relative h-36 sm:h-40 overflow-hidden" aria-hidden="true">
                {bundle.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- admin-provided URLs on arbitrary hosts
                    <img src={bundle.imageUrl} alt="" loading="lazy" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04] motion-reduce:transform-none" />
                ) : preview.length ? (
                    <div className="grid h-full gap-0.5" style={{ gridTemplateColumns: `repeat(${Math.min(3, preview.length)}, minmax(0, 1fr))` }}>
                        {preview.slice(0, 3).map(c => (
                            <div key={c.id} className="h-full overflow-hidden"><CourseCover src={c.thumbnailUrl} title="" kind={c.kind} className="transition-transform duration-700 group-hover:scale-[1.06] motion-reduce:transform-none" /></div>
                        ))}
                    </div>
                ) : (
                    <div className="h-full bg-gradient-to-br from-indigo-600 to-blue-700" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
            </div>

            <div className="relative pt-5 px-6 sm:px-7 pb-6 sm:pb-7 flex flex-col flex-1">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-indigo-100 bg-indigo-500/20 ring-1 ring-white/20 px-2.5 py-1 rounded-full">
                        <Package className="w-3 h-3" aria-hidden="true" /> Learning path
                    </span>
                    {owned && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-[0.14em] text-emerald-100 bg-emerald-500/25 ring-1 ring-emerald-300/40 px-2.5 py-1 rounded-full">
                            <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> You own this
                        </span>
                    )}
                </div>
                <h3 id={titleId} className="mt-3 text-xl sm:text-2xl font-black leading-tight tracking-tight">{bundle.name}</h3>
                <p className="mt-1.5 text-xs font-semibold text-indigo-200/80">
                    {facts.join(' · ')}{levels ? ` · ${levels.from === levels.to ? levels.from : `${levels.from} → ${levels.to}`}` : ''}
                </p>

                {bundle.description && <p className="mt-3 text-sm text-indigo-100/80 leading-relaxed line-clamp-3">{bundle.description}</p>}

                {skills.length > 0 && (
                    <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Skills you’ll build">
                        {skills.map(s => (
                            <li key={s} className="text-[11px] font-semibold px-2 py-1 rounded-md bg-white/10 ring-1 ring-white/10 text-indigo-50">{s}</li>
                        ))}
                    </ul>
                )}

                <ul className="mt-5 space-y-2" aria-label="Courses included">
                    {preview.map(c => (
                        <li key={c.id} className="flex items-center gap-2.5 text-sm">
                            <span className="w-5 h-5 rounded-full bg-emerald-400/15 ring-1 ring-emerald-300/30 flex items-center justify-center shrink-0">
                                <Check className="w-3 h-3 text-emerald-300" aria-hidden="true" />
                            </span>
                            <span className="truncate text-indigo-50/90">{c.title}</span>
                        </li>
                    ))}
                    {courses.length > preview.length && (
                        <li className="text-xs font-semibold text-indigo-200/70 pl-7">+ {courses.length - preview.length} more course{courses.length - preview.length === 1 ? '' : 's'}</li>
                    )}
                </ul>

                <div className="mt-auto pt-6">
                    <div className="mb-4"><BundlePrice bundle={bundle} /></div>
                    <div className="space-y-2.5">
                        {onOpenBundle ? (
                            <button type="button" onClick={() => onOpenBundle(bundle)} className={exploreClass} aria-describedby={titleId}>
                                Explore bundle <DetailsArrow />
                            </button>
                        ) : (
                            <Link href={bundleDetailsHref(bundle)} className={exploreClass} aria-describedby={titleId}>
                                Explore bundle <DetailsArrow />
                            </Link>
                        )}
                        <PurchaseAction
                            size="lg"
                            product={{ type: 'bundle', id: bundle.id, name: bundle.name, price: bundle.price, courseIds: bundle.courseIds }}
                            secondary={secondary}
                        />
                    </div>
                </div>
            </div>
        </article>
    );
}

export function BundleCardSkeleton() {
    return (
        <div className="rounded-3xl overflow-hidden bg-slate-900/90 ring-1 ring-white/5 h-[34rem]" aria-hidden="true">
            <div className="h-40 bg-white/5 animate-pulse motion-reduce:animate-none" />
            <div className="p-7 space-y-3">
                <div className="h-3 w-24 rounded bg-white/10" />
                <div className="h-6 w-3/4 rounded bg-white/10" />
                <div className="h-3 w-full rounded bg-white/5" />
                <div className="h-3 w-5/6 rounded bg-white/5" />
            </div>
        </div>
    );
}

/** The All-In-One plan (every published course), priced by the server config. */
export function AllAccessCard({ price, courseCount, secondary, compact = false }: { price: number; courseCount: number; secondary?: ReactNode; compact?: boolean }) {
    return (
        <article aria-labelledby="all-access-title" className="relative overflow-hidden rounded-3xl p-[1px] bg-gradient-to-br from-blue-500 via-indigo-500 to-fuchsia-500 shadow-xl shadow-indigo-900/20">
            <div className={`relative h-full rounded-[calc(1.5rem-1px)] bg-white dark:bg-gray-950 ${compact ? 'p-6' : 'p-6 sm:p-8'} flex flex-col md:flex-row md:items-center gap-6`}>
                <div className="flex-1 min-w-0">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-1 rounded-full">
                        <InfinityIcon className="w-3 h-3" aria-hidden="true" /> All-In-One plan
                    </span>
                    <h3 id="all-access-title" className="mt-3 text-2xl font-black tracking-tight text-gray-900 dark:text-white">Every course, one purchase</h3>
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 max-w-xl">
                        Access to all {courseCount} published course{courseCount === 1 ? '' : 's'} on the platform — including courses added later.
                    </p>
                </div>
                <div className="md:w-72 shrink-0">
                    <p className="text-3xl font-black text-gray-900 dark:text-white mb-3">{formatINR(price)}</p>
                    <PurchaseAction size="lg" product={{ type: 'all-access', name: 'Freshkite All-In-One plan', price }} secondary={secondary} />
                </div>
            </div>
        </article>
    );
}
