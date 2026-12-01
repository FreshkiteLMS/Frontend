"use client";

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Inbox, Search, X } from 'lucide-react';
import { supportDeskApi, apiErrorMessage } from '@/services/api/support.api';
import { CATEGORIES, CATEGORY_LABEL, PRIORITIES, PRIORITY_LABEL, STATUS_LABEL, quickStatusOptions } from '@/lib/support';
import type { Assignee, StaffTicketList, TicketStatus } from '@/types/support';
import { PriorityLabel, StatusBadge, cardCls, categoryLabel, fmtDate, fmtRelative, inputCls } from '../shared';

export interface TicketFilters {
    q: string; status: string; category: string; priority: string; assignedTo: string; from: string; to: string;
}
export const EMPTY_FILTERS: TicketFilters = { q: '', status: '', category: '', priority: '', assignedTo: '', from: '', to: '' };

const STATUS_OPTIONS = [
    { v: '', label: 'All statuses' },
    { v: 'active', label: 'All open (needs work)' },
    ...(Object.keys(STATUS_LABEL) as TicketStatus[]).map(s => ({ v: s, label: STATUS_LABEL[s] })),
];

type SortKey = 'ticket' | 'priority' | 'status' | 'created' | 'updated';

/**
 * The desk's ticket table: server-side search, filters, sorting and paging.
 * `mine` = support mentor view (the API limits it to their tickets anyway).
 */
export function TicketsTable({ level, mine, initial, assignees }: {
    level: 'manager' | 'agent';
    mine?: boolean;
    initial?: Partial<TicketFilters>;
    assignees: Assignee[];
}) {
    const [filters, setFilters] = useState<TicketFilters>({ ...EMPTY_FILTERS, ...initial });
    const [search, setSearch] = useState(initial?.q ?? '');
    const [sort, setSort] = useState<{ key: SortKey; order: 'asc' | 'desc' }>({ key: 'updated', order: 'desc' });
    const [page, setPage] = useState(1);
    const [data, setData] = useState<StaffTicketList | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [busyRow, setBusyRow] = useState<string | null>(null);

    // A preset from the overview / team tab replaces the current filters.
    useEffect(() => { setFilters({ ...EMPTY_FILTERS, ...initial }); setSearch(initial?.q ?? ''); setPage(1); }, [initial]);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const q = { ...filters, sort: sort.key, order: sort.order, page, limit: 20 };
            setData(mine ? await supportDeskApi.myQueue(q) : await supportDeskApi.list(q));
        } catch (e) {
            setError(apiErrorMessage(e, 'Could not load tickets'));
        } finally {
            setLoading(false);
        }
    }, [filters, sort, page, mine]);
    useEffect(() => { load(); }, [load]);

    const set = <K extends keyof TicketFilters>(k: K, v: TicketFilters[K]) => { setFilters(f => ({ ...f, [k]: v })); setPage(1); };
    const toggleSort = (key: SortKey) => setSort(s => ({ key, order: s.key === key && s.order === 'desc' ? 'asc' : 'desc' }));
    const anyFilter = Object.values(filters).some(Boolean);

    const quickStatus = async (id: string, status: TicketStatus) => {
        setBusyRow(id);
        try {
            await supportDeskApi.setStatus(id, status);
            toast.success(`Status changed to ${STATUS_LABEL[status]}`);
            await load();
        } catch (e) {
            toast.error(apiErrorMessage(e, 'Could not change the status'));
        } finally {
            setBusyRow(null);
        }
    };

    const SortTh = ({ k, label }: { k: SortKey; label: string }) => (
        <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap" aria-sort={sort.key === k ? (sort.order === 'asc' ? 'ascending' : 'descending') : 'none'}>
            <button type="button" onClick={() => toggleSort(k)} className="inline-flex items-center gap-1 uppercase hover:text-gray-800 dark:hover:text-gray-200">
                {label}{sort.key === k && (sort.order === 'asc' ? <ArrowUp className="w-3 h-3" aria-hidden="true" /> : <ArrowDown className="w-3 h-3" aria-hidden="true" />)}
            </button>
        </th>
    );
    const Th = ({ label }: { label: string }) => <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">{label}</th>;

    return (
        <div className="space-y-3">
            <div className="flex flex-col xl:flex-row gap-2">
                <form className="relative xl:w-72" role="search" onSubmit={e => { e.preventDefault(); set('q', search.trim()); }}>
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Ticket ID, subject, name, email…" aria-label="Search tickets" className={`${inputCls} pl-9`} />
                </form>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 flex-1">
                    <select aria-label="Status" className={inputCls} value={filters.status} onChange={e => set('status', e.target.value)}>
                        {STATUS_OPTIONS.map(o => <option key={o.v} value={o.v}>{o.label}</option>)}
                    </select>
                    <select aria-label="Category" className={inputCls} value={filters.category} onChange={e => set('category', e.target.value)}>
                        <option value="">All categories</option>
                        {CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
                    </select>
                    <select aria-label="Priority" className={inputCls} value={filters.priority} onChange={e => set('priority', e.target.value)}>
                        <option value="">All priorities</option>
                        {PRIORITIES.map(p => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
                    </select>
                    {level === 'manager' && !mine ? (
                        <select aria-label="Assigned to" className={inputCls} value={filters.assignedTo} onChange={e => set('assignedTo', e.target.value)}>
                            <option value="">Anyone</option>
                            <option value="unassigned">Unassigned</option>
                            <option value="me">Assigned to me</option>
                            {assignees.map(a => <option key={a.userId} value={a.userId}>{a.name}{a.kind === 'admin' ? ' (admin)' : ''}</option>)}
                            {filters.assignedTo && !['unassigned', 'me'].includes(filters.assignedTo) && !assignees.some(a => a.userId === filters.assignedTo) && <option value={filters.assignedTo}>Selected member</option>}
                        </select>
                    ) : <span className="hidden lg:block" />}
                    <input type="date" aria-label="Created from" className={inputCls} value={filters.from} onChange={e => set('from', e.target.value)} />
                    <input type="date" aria-label="Created to" className={inputCls} value={filters.to} onChange={e => set('to', e.target.value)} />
                </div>
                {anyFilter && (
                    <button type="button" onClick={() => { setFilters(EMPTY_FILTERS); setSearch(''); setPage(1); }} className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 px-2">
                        <X className="w-4 h-4" aria-hidden="true" /> Clear
                    </button>
                )}
            </div>

            {loading && !data ? (
                <div className="space-y-2" role="status" aria-label="Loading">{[0, 1, 2, 3].map(i => <div key={i} className="h-14 bg-gray-100 dark:bg-gray-800/60 rounded-xl animate-pulse" />)}</div>
            ) : error ? (
                <div className="p-8 text-center border border-red-200 dark:border-red-900/40 rounded-2xl" role="alert">
                    <p className="text-red-700 dark:text-red-400 font-medium">{error}</p>
                    <button type="button" onClick={load} className="mt-2 text-sm text-blue-600 hover:underline">Try again</button>
                </div>
            ) : !data || data.rows.length === 0 ? (
                <div className="p-12 text-center border border-dashed border-gray-200 dark:border-gray-800 rounded-2xl">
                    <Inbox className="w-10 h-10 text-gray-300 dark:text-gray-700 mx-auto mb-3" aria-hidden="true" />
                    <p className="font-medium text-gray-700 dark:text-gray-300">{anyFilter ? 'No tickets match these filters' : mine ? 'No tickets are assigned to you' : 'No tickets yet'}</p>
                </div>
            ) : (
                <div className={`${cardCls} overflow-hidden`}>
                    {/* Desktop table */}
                    <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-100 dark:border-gray-800">
                                <tr>
                                    <SortTh k="ticket" label="Ticket" /><Th label="Subject" /><Th label="User" /><Th label="Category" />
                                    <SortTh k="priority" label="Priority" /><Th label="Assigned to" /><SortTh k="status" label="Status" />
                                    <SortTh k="created" label="Created" /><SortTh k="updated" label="Updated" /><th className="px-4 py-3"><span className="sr-only">Actions</span></th>
                                </tr>
                            </thead>
                            <tbody className={`divide-y divide-gray-100 dark:divide-gray-800 ${loading ? 'opacity-60' : ''}`}>
                                {data.rows.map(t => {
                                    const options = quickStatusOptions(t.status, level);
                                    return (
                                        <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                                            <td className="px-4 py-3 font-mono text-xs whitespace-nowrap"><Link href={`/admin/support/tickets/${t.ticketNumber}`} className="text-blue-600 dark:text-blue-400 hover:underline">{t.ticketNumber}</Link></td>
                                            <td className="px-4 py-3 max-w-[18rem]"><Link href={`/admin/support/tickets/${t.ticketNumber}`} className="font-medium text-gray-900 dark:text-white hover:underline line-clamp-2">{t.subject}</Link>{t.lastReplyBy === 'user' && t.status !== 'CLOSED' && <span className="block text-[11px] text-blue-600 dark:text-blue-400">User replied last</span>}</td>
                                            <td className="px-4 py-3 max-w-[12rem]"><p className="truncate text-gray-900 dark:text-white">{t.requester?.name ?? '—'}</p><p className="truncate text-xs text-gray-500">{t.requester?.studentCode ?? t.requester?.email}</p></td>
                                            <td className="px-4 py-3 text-gray-600 dark:text-gray-300 whitespace-nowrap">{categoryLabel(t.category)}</td>
                                            <td className="px-4 py-3"><PriorityLabel priority={t.priority} /></td>
                                            <td className="px-4 py-3 whitespace-nowrap text-gray-700 dark:text-gray-300">{t.assignee?.name ?? <span className="text-amber-600 dark:text-amber-400 font-medium">Unassigned</span>}</td>
                                            <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                                            <td className="px-4 py-3 whitespace-nowrap text-gray-500">{fmtDate(t.createdAt)}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-gray-500">{fmtRelative(t.updatedAt)}</td>
                                            <td className="px-4 py-3">
                                                {options.length > 0 && (
                                                    <select aria-label={`Change status of ${t.ticketNumber}`} disabled={busyRow === t.id} value="" onChange={e => e.target.value && quickStatus(t.id, e.target.value as TicketStatus)}
                                                        className="text-xs px-2 py-1 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                                                        <option value="">Set status…</option>
                                                        {options.map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                                                    </select>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                    {/* Mobile cards */}
                    <ul className="md:hidden divide-y divide-gray-100 dark:divide-gray-800">
                        {data.rows.map(t => (
                            <li key={t.id}>
                                <Link href={`/admin/support/tickets/${t.ticketNumber}`} className="block px-4 py-3">
                                    <div className="flex items-center gap-2 flex-wrap"><span className="font-mono text-xs text-gray-500">{t.ticketNumber}</span><StatusBadge status={t.status} /><PriorityLabel priority={t.priority} /></div>
                                    <p className="mt-1 font-semibold text-gray-900 dark:text-white">{t.subject}</p>
                                    <p className="text-xs text-gray-500 mt-0.5">{t.requester?.name} · {categoryLabel(t.category)} · {t.assignee?.name ?? 'Unassigned'} · {fmtRelative(t.updatedAt)}</p>
                                </Link>
                            </li>
                        ))}
                    </ul>
                    {data.meta.totalPages > 1 && (
                        <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-gray-800">
                            <span className="text-xs text-gray-500">Page {data.meta.page} of {data.meta.totalPages} · {data.meta.total} tickets</span>
                            <div className="flex gap-2">
                                <button type="button" onClick={() => setPage(p => p - 1)} disabled={page <= 1} className="p-1.5 border border-gray-200 dark:border-gray-700 rounded-lg disabled:opacity-40" aria-label="Previous page"><ChevronLeft className="w-4 h-4" /></button>
                                <button type="button" onClick={() => setPage(p => p + 1)} disabled={page >= data.meta.totalPages} className="p-1.5 border border-gray-200 dark:border-gray-700 rounded-lg disabled:opacity-40" aria-label="Next page"><ChevronRight className="w-4 h-4" /></button>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
