"use client";

import Link from 'next/link';
import { ArrowRight, Check, Infinity as InfinityIcon } from 'lucide-react';
import { AccessRequestControl } from '@/components/courses/access-request-control';
import { useAuth } from '@/hooks/use-auth';
import { useCourseAccess } from '@/hooks/use-course-access';
import { ALL_ACCESS_ITEM_ID, checkoutHref, MASTER_PLAN_TITLE, masterPlanFeatures } from '@/lib/checkout';
import type { Catalog } from '@/types/catalog';
import { useMounted } from './ui';

/**
 * The Master Subscription as the student store presents it: what it includes
 * and two ways in. The price is shown on the checkout page, not here.
 */
export function MasterPlanCard({ catalog }: { catalog: Catalog }) {
    const mounted = useMounted();
    const { user } = useAuth();
    const access = useCourseAccess();
    const isStudent = mounted && user?.role === 'student';

    return (
        <article aria-labelledby="master-plan-title" className="rounded-2xl border-2 border-blue-600/80 dark:border-blue-500/70 bg-white dark:bg-gray-900 shadow-xl shadow-blue-900/10 p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center gap-6">
            <div className="flex-1 min-w-0">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/30 px-2.5 py-1 rounded-full">
                    <InfinityIcon className="w-3.5 h-3.5" aria-hidden="true" /> Complete access
                </span>
                <h2 id="master-plan-title" className="mt-3 text-xl sm:text-2xl font-black tracking-tight text-gray-900 dark:text-white">{MASTER_PLAN_TITLE}</h2>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">One plan for the complete learning experience.</p>
                <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2" aria-label="Included in the Master Subscription">
                    {masterPlanFeatures(catalog).map(feature => (
                        <li key={feature} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                            <Check className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" /> {feature}
                        </li>
                    ))}
                </ul>
            </div>

            {isStudent && (
                <div className="lg:w-64 shrink-0 space-y-2.5">
                    {!access.ready ? (
                        <div className="h-12 rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse" role="status" aria-label="Checking your access" />
                    ) : (
                        <>
                            <Link
                                href={checkoutHref(ALL_ACCESS_ITEM_ID)}
                                className="inline-flex w-full items-center justify-center gap-2 h-12 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[15px] font-bold shadow-lg shadow-blue-600/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900"
                            >
                                Get Full Access <ArrowRight className="w-4 h-4" aria-hidden="true" />
                            </Link>
                            <AccessRequestControl
                                type="ALL_IN_ONE"
                                id="ALL_IN_ONE"
                                name="Master Subscription"
                                label="Request for Full Access"
                                className="h-12 text-sm"
                            />
                        </>
                    )}
                </div>
            )}
        </article>
    );
}
