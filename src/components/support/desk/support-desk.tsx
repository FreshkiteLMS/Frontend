"use client";

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Headset } from 'lucide-react';
import { supportDeskApi, apiErrorMessage } from '@/services/api/support.api';
import { useStaffAccess } from '@/hooks/use-staff-access';
import { getSocket } from '@/services/socket';
import type { Assignee, StaffTicketRow, SupportOverview } from '@/types/support';
import { PriorityLabel, StatCard, StatusBadge, cardCls, fmtRelative } from '../shared';
import { TicketsTable, type TicketFilters } from './tickets-table';
import { AnalyticsTab } from './analytics-tab';
import { TeamTab } from './team-tab';

type Tab = 'overview' | 'tickets' | 'analytics' | 'team';

/**
 * The support desk at /admin/support.
 *   managers (admins, mentors with "Manage all support tickets"): overview, all tickets, analytics
 *   administrators additionally: support team management
 *   support mentors: their own queue only
 * The API scopes every request; this only decides what to show.
 */
export function SupportDesk() {
    const access = useStaffAccess();
    const router = useRouter();
    const params = useSearchParams();
    const [overview, setOverview] = useState<SupportOverview | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [assignees, setAssignees] = useState<Assignee[]>([]);
    const [nonce, setNonce] = useState(0);
    const tab = (params.get('tab') as Tab) || 'overview';
    const [preset, setPreset] = useState<Partial<TicketFilters>>({});

    useEffect(() => {
        let alive = true;
        supportDeskApi.overview()
            .then(o => { if (alive) { setOverview(o); setError(null); } })
            .catch(e => alive && setError(apiErrorMessage(e, 'Could not load the support desk')));
        return () => { alive = false; };
    }, [nonce]);

    useEffect(() => {
        if (overview?.level !== 'manager') return;
        supportDeskApi.assignees().then(setAssignees).catch(() => undefined);
    }, [overview?.level]);

    // New tickets / replies elsewhere refresh the figures.
    useEffect(() => {
        const socket = getSocket();
        const onUpdate = () => setNonce(n => n + 1);
        socket.on('support_ticket_updated', onUpdate);
        return () => { socket.off('support_ticket_updated', onUpdate); };
    }, []);

    const go = (t: Tab, filters?: Partial<TicketFilters>) => {
        if (filters) setPreset(filters);
        router.replace(`/admin/support${t === 'overview' ? '' : `?tab=${t}`}`, { scroll: false });
    };

    const level = overview?.level;
    const tabs = useMemo(() => {
        if (level === 'agent') return [] as { id: Tab; label: string }[];
        const list: { id: Tab; label: string }[] = [{ id: 'overview', label: 'Overview' }, { id: 'tickets', label: 'All tickets' }, { id: 'analytics', label: 'Analytics' }];
        if (access.isSuperAdmin) list.push({ id: 'team', label: 'Support team' });
        return list;
    }, [level, access.isSuperAdmin]);

    if (error) {
        return (
            <div className="max-w-3xl mx-auto px-4 py-16 text-center" role="alert">
                <Headset className="w-10 h-10 text-gray-300 mx-auto mb-3" aria-hidden="true" />
                <p className="font-medium text-gray-700 dark:text-gray-300">{error}</p>
                <p className="text-sm text-gray-500 mt-1">The support desk is for administrators and the support team.</p>
            </div>
        );
    }

    const s = overview?.stats;
    return (
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="mb-6">
                <p className="text-sm font-medium text-blue-600 dark:text-blue-400">Help &amp; Support</p>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{level === 'agent' ? 'My support queue' : 'Support desk'}</h1>
                <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                    {level === 'agent' ? 'Tickets assigned to you. Reply, add internal notes and move them through the workflow.' : 'Every ticket raised by learners and staff. Assign, prioritise and track them here.'}
                </p>
            </div>

            {tabs.length > 0 && (
                <div role="tablist" aria-label="Support desk sections" className="flex gap-1 border-b border-gray-200 dark:border-gray-800 mb-6 overflow-x-auto">
                    {tabs.map(t => (
                        <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => go(t.id)}
                            className={`px-4 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 -mb-px transition-colors ${tab === t.id ? 'border-blue-600 text-blue-700 dark:text-blue-300' : 'border-transparent text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'}`}>
                            {t.label}
                        </button>
                    ))}
                </div>
            )}

            {!overview || !s ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3" role="status" aria-label="Loading">{[0, 1, 2, 3].map(i => <div key={i} className="h-24 bg-gray-100 dark:bg-gray-800/60 rounded-2xl animate-pulse" />)}</div>
            ) : level === 'agent' ? (
                <div className="space-y-6">
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                        <StatCard label="Assigned to me" value={s.total} />
                        <StatCard label="New assignments" value={s.assigned + s.reopened} tone="text-indigo-600 dark:text-indigo-400" hint="not started yet" />
                        <StatCard label="In progress" value={s.inProgress} tone="text-violet-600 dark:text-violet-400" />
                        <StatCard label="Waiting for user" value={s.waitingForUser} tone="text-amber-600 dark:text-amber-400" />
                        <StatCard label="Resolved" value={s.resolved + s.closed} tone="text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <TicketsTable level="agent" mine assignees={[]} initial={preset} />
                </div>
            ) : tab === 'tickets' ? (
                <TicketsTable level="manager" assignees={assignees} initial={preset} />
            ) : tab === 'analytics' ? (
                <AnalyticsTab />
            ) : tab === 'team' && access.isSuperAdmin ? (
                <TeamTab onViewTickets={userId => go('tickets', { assignedTo: userId, status: '' })} />
            ) : (
                <div className="space-y-6">
                    <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
                        <StatCard label="Total tickets" value={s.total} onClick={() => go('tickets', { status: '' })} />
                        <StatCard label="New" value={s.new} tone="text-blue-600 dark:text-blue-400" hint="open, not assigned" onClick={() => go('tickets', { status: 'OPEN' })} />
                        <StatCard label="Open" value={s.open} hint="need work" onClick={() => go('tickets', { status: 'active' })} />
                        <StatCard label="Assigned" value={s.assigned} tone="text-indigo-600 dark:text-indigo-400" onClick={() => go('tickets', { status: 'ASSIGNED' })} />
                        <StatCard label="In progress" value={s.inProgress} tone="text-violet-600 dark:text-violet-400" onClick={() => go('tickets', { status: 'IN_PROGRESS' })} />
                        <StatCard label="Waiting for user" value={s.waitingForUser} tone="text-amber-600 dark:text-amber-400" onClick={() => go('tickets', { status: 'WAITING_FOR_USER' })} />
                        <StatCard label="Resolved" value={s.resolved} tone="text-emerald-600 dark:text-emerald-400" onClick={() => go('tickets', { status: 'RESOLVED' })} />
                        <StatCard label="Closed" value={s.closed} tone="text-gray-500" onClick={() => go('tickets', { status: 'CLOSED' })} />
                    </div>
                    <div className="grid lg:grid-cols-2 gap-5">
                        <Queue title="Unassigned" empty="Every open ticket has someone on it." rows={overview.unassigned} badge={s.unassigned} onMore={() => go('tickets', { assignedTo: 'unassigned', status: 'active' })} />
                        <Queue title="High priority" empty="No open high-priority tickets." rows={overview.highPriority} onMore={() => go('tickets', { priority: 'URGENT', status: 'active' })} />
                        <Queue title="Recent tickets" empty="No tickets yet." rows={overview.recent} onMore={() => go('tickets', {})} />
                        <Queue title="Waiting for user response" empty="Nobody owes us an answer." rows={overview.waitingForUser} onMore={() => go('tickets', { status: 'WAITING_FOR_USER' })} />
                        <Queue title="Recently resolved" empty="Nothing resolved yet." rows={overview.recentlyResolved} onMore={() => go('tickets', { status: 'RESOLVED' })} />
                    </div>
                </div>
            )}
        </div>
    );
}

function Queue({ title, rows, empty, onMore, badge }: { title: string; rows: StaffTicketRow[]; empty: string; onMore: () => void; badge?: number }) {
    return (
        <section className={cardCls} aria-label={title}>
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800">
                <h2 className="text-sm font-bold text-gray-900 dark:text-white">{title}{badge ? <span className="ml-2 text-xs font-semibold text-amber-600">{badge}</span> : null}</h2>
                <button type="button" onClick={onMore} className="text-xs text-blue-600 dark:text-blue-400 hover:underline">View all</button>
            </div>
            {rows.length === 0 ? <p className="px-4 py-6 text-sm text-gray-500 dark:text-gray-400">{empty}</p> : (
                <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                    {rows.map(t => (
                        <li key={t.id}>
                            <Link href={`/admin/support/tickets/${t.ticketNumber}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800/40">
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate"><span className="font-mono text-xs text-gray-500 mr-2">{t.ticketNumber}</span>{t.subject}</p>
                                    <p className="text-xs text-gray-500 truncate">{t.requester?.name} · {t.assignee?.name ?? 'Unassigned'} · {fmtRelative(t.updatedAt)}</p>
                                </div>
                                <PriorityLabel priority={t.priority} />
                                <StatusBadge status={t.status} />
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
