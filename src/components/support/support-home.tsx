"use client";

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, Inbox, LifeBuoy, Plus, Search, MessageSquareReply } from 'lucide-react';
import { supportApi, apiErrorMessage } from '@/services/api/support.api';
import type { MyTicketList } from '@/types/support';
import { safeInternalLink } from '@/lib/support';
import { PriorityLabel, StatCard, StatusBadge, cardCls, categoryLabel, fmtDate, fmtRelative, inputCls, primaryBtn } from './shared';

const FILTERS = [
    { key: '', label: 'All' },
    { key: 'OPEN', label: 'Open' },
    { key: 'IN_PROGRESS', label: 'In progress' },
    { key: 'WAITING_FOR_USER', label: 'Needs your reply' },
    { key: 'RESOLVED', label: 'Resolved' },
    { key: 'CLOSED', label: 'Closed' },
];

/** Help & Support landing: how to get help, ticket counts and the user's own tickets. */
export function SupportHome() {
    const [data, setData] = useState<MyTicketList | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [status, setStatus] = useState('');
    const [q, setQ] = useState('');
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    // Where the user opened Help & Support from — attached to a new ticket as context.
    const from = safeInternalLink(useSearchParams().get('from'));
    const newHref = from ? `/support/new?from=${encodeURIComponent(from)}` : '/support/new';

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            setData(await supportApi.list({ status, q, page, limit: 10 }));
        } catch (e) {
            setError(apiErrorMessage(e, 'Could not load your tickets'));
        } finally {
            setLoading(false);
        }
    }, [status, q, page]);
    useEffect(() => { load(); }, [load]);

    const s = data?.stats;
    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
                <div className="flex items-start gap-3">
                    <span className="hidden sm:flex w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 items-center justify-center shrink-0">
                        <LifeBuoy className="w-6 h-6" aria-hidden="true" />
                    </span>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Help &amp; Support</h1>
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 max-w-xl">
                            Something not working? Create a ticket and our support team will get back to you here. You&apos;ll get a notification whenever we reply.
                        </p>
                    </div>
                </div>
                <Link href={newHref} className={primaryBtn}><Plus className="w-4 h-4" aria-hidden="true" /> Create new ticket</Link>
            </div>

            {s && s.total > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                    <StatCard label="Total tickets" value={s.total} onClick={() => { setStatus(''); setPage(1); }} active={status === ''} />
                    <StatCard label="Open" value={s.open} tone="text-blue-600 dark:text-blue-400" onClick={() => { setStatus('OPEN'); setPage(1); }} active={status === 'OPEN'} />
                    <StatCard label="In progress" value={s.inProgress} tone="text-violet-600 dark:text-violet-400" hint={s.waitingForYou ? `${s.waitingForYou} need${s.waitingForYou === 1 ? 's' : ''} your reply` : undefined} onClick={() => { setStatus('IN_PROGRESS'); setPage(1); }} active={status === 'IN_PROGRESS'} />
                    <StatCard label="Resolved" value={s.resolved} tone="text-emerald-600 dark:text-emerald-400" onClick={() => { setStatus('RESOLVED'); setPage(1); }} active={status === 'RESOLVED'} />
                </div>
            )}

            {s && s.waitingForYou > 0 && status !== 'WAITING_FOR_USER' && (
                <button type="button" onClick={() => { setStatus('WAITING_FOR_USER'); setPage(1); }} className="w-full mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-800/50 dark:bg-amber-900/20 px-4 py-3 text-sm text-amber-900 dark:text-amber-200 text-left">
                    <MessageSquareReply className="w-4 h-4 shrink-0" aria-hidden="true" />
                    Our support team is waiting for your reply on {s.waitingForYou} ticket{s.waitingForYou === 1 ? '' : 's'}.
                </button>
            )}

            <section className={cardCls} aria-labelledby="my-tickets">
                <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex flex-col lg:flex-row lg:items-center gap-3">
                    <h2 id="my-tickets" className="text-base font-bold text-gray-900 dark:text-white shrink-0">My tickets</h2>
                    <div className="flex gap-1 overflow-x-auto -mx-1 px-1 lg:flex-1" role="tablist" aria-label="Filter by status">
                        {FILTERS.map(f => (
                            <button key={f.key} type="button" role="tab" aria-selected={status === f.key} onClick={() => { setStatus(f.key); setPage(1); }}
                                className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${status === f.key ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
                                {f.label}
                            </button>
                        ))}
                    </div>
                    <form className="relative lg:w-64" onSubmit={e => { e.preventDefault(); setQ(search.trim()); setPage(1); }} role="search">
                        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Ticket ID or subject" aria-label="Search tickets by ID or subject" className={`${inputCls} pl-9`} />
                    </form>
                </div>

                {loading && !data ? (
                    <div className="p-4 space-y-2" role="status" aria-label="Loading">{[0, 1, 2].map(i => <div key={i} className="h-16 bg-gray-100 dark:bg-gray-800/60 rounded-xl animate-pulse" />)}</div>
                ) : error ? (
                    <div className="p-8 text-center" role="alert">
                        <p className="text-red-600 dark:text-red-400 font-medium">{error}</p>
                        <button type="button" onClick={load} className="mt-2 text-sm text-blue-600 hover:underline">Try again</button>
                    </div>
                ) : !data || data.rows.length === 0 ? (
                    <div className="p-12 text-center">
                        <Inbox className="w-10 h-10 text-gray-300 dark:text-gray-700 mx-auto mb-3" aria-hidden="true" />
                        <p className="font-medium text-gray-700 dark:text-gray-300">{q || status ? 'No tickets match' : 'You have no support tickets'}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{q || status ? 'Try another filter or search.' : 'When you need help, create a ticket and track it here.'}</p>
                    </div>
                ) : (
                    <>
                        <ul className={`divide-y divide-gray-100 dark:divide-gray-800 ${loading ? 'opacity-60' : ''}`}>
                            {data.rows.map(t => (
                                <li key={t.id}>
                                    <Link href={`/support/tickets/${t.ticketNumber}`} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 px-4 py-3.5 hover:bg-gray-50 dark:hover:bg-gray-800/40 focus-visible:bg-gray-50 outline-none">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="font-mono text-xs text-gray-500">{t.ticketNumber}</span>
                                                <StatusBadge status={t.status} viewer="user" />
                                                {t.status === 'WAITING_FOR_USER' && <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">Reply needed</span>}
                                            </div>
                                            <p className="mt-0.5 font-semibold text-gray-900 dark:text-white truncate">{t.subject}</p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                                {categoryLabel(t.category)} · Created {fmtDate(t.createdAt)}{t.assignee ? ` · Handled by ${t.assignee.name}` : ''}
                                            </p>
                                        </div>
                                        <div className="flex sm:flex-col items-center sm:items-end gap-3 sm:gap-1 shrink-0">
                                            <PriorityLabel priority={t.priority} />
                                            <span className="text-xs text-gray-500 dark:text-gray-400">Updated {fmtRelative(t.lastActivityAt)}</span>
                                        </div>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        {data.meta.totalPages > 1 && (
                            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-gray-800">
                                <span className="text-xs text-gray-500">Page {data.meta.page} of {data.meta.totalPages}</span>
                                <div className="flex gap-2">
                                    <button type="button" onClick={() => setPage(p => p - 1)} disabled={page <= 1} className="p-1.5 border border-gray-200 dark:border-gray-700 rounded-lg disabled:opacity-40" aria-label="Previous page"><ChevronLeft className="w-4 h-4" /></button>
                                    <button type="button" onClick={() => setPage(p => p + 1)} disabled={page >= data.meta.totalPages} className="p-1.5 border border-gray-200 dark:border-gray-700 rounded-lg disabled:opacity-40" aria-label="Next page"><ChevronRight className="w-4 h-4" /></button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </section>
        </div>
    );
}
