"use client";

import { useCallback, useEffect, useState } from 'react';
import { supportDeskApi, apiErrorMessage } from '@/services/api/support.api';
import { CATEGORY_LABEL, PRIORITY_LABEL, STATUS_LABEL } from '@/lib/support';
import type { SupportAnalytics } from '@/types/support';
import { StatCard, cardCls, inputCls } from '../shared';

const fmtHours = (h: number | null) => (h === null ? '—' : h < 1 ? `${Math.round(h * 60)} min` : h < 48 ? `${h} h` : `${Math.round((h / 24) * 10) / 10} days`);

/** Every figure is computed by the API from stored tickets (optionally limited to a creation date range). */
export function AnalyticsTab() {
    const [range, setRange] = useState({ from: '', to: '' });
    const [d, setD] = useState<SupportAnalytics | null>(null);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setError(null);
        try { setD(await supportDeskApi.analytics(range)); } catch (e) { setError(apiErrorMessage(e, 'Could not load analytics')); }
    }, [range]);
    useEffect(() => { load(); }, [load]);

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-end gap-3">
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">Created from
                    <input type="date" className={`${inputCls} mt-1`} value={range.from} onChange={e => setRange(r => ({ ...r, from: e.target.value }))} />
                </label>
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">to
                    <input type="date" className={`${inputCls} mt-1`} value={range.to} onChange={e => setRange(r => ({ ...r, to: e.target.value }))} />
                </label>
                {(range.from || range.to) && <button type="button" onClick={() => setRange({ from: '', to: '' })} className="text-sm text-blue-600 hover:underline pb-2">All time</button>}
            </div>

            {error ? <p className="text-red-600" role="alert">{error}</p> : !d ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3" role="status" aria-label="Loading">{[0, 1, 2, 3].map(i => <div key={i} className="h-24 bg-gray-100 dark:bg-gray-800/60 rounded-2xl animate-pulse" />)}</div>
            ) : (
                <>
                    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
                        <StatCard label="Total tickets" value={d.total} />
                        <StatCard label="Open" value={d.open} tone="text-blue-600 dark:text-blue-400" />
                        <StatCard label="Resolved / closed" value={d.resolved} tone="text-emerald-600 dark:text-emerald-400" />
                        <StatCard label="Unassigned (open)" value={d.unassigned} tone="text-amber-600 dark:text-amber-400" />
                        <StatCard label="Avg. resolution time" value={fmtHours(d.averageResolutionHours)} hint={`${d.resolvedCount} resolved ticket${d.resolvedCount === 1 ? '' : 's'}`} />
                        <StatCard label="Avg. first response" value={fmtHours(d.averageFirstResponseHours)} />
                    </div>
                    <div className="grid lg:grid-cols-3 gap-5">
                        <Breakdown title="By status" rows={d.byStatus.map(x => ({ label: STATUS_LABEL[x.key], count: x.count }))} total={d.total} />
                        <Breakdown title="By category" rows={d.byCategory.map(x => ({ label: CATEGORY_LABEL[x.key], count: x.count }))} total={d.total} />
                        <Breakdown title="By priority" rows={d.byPriority.map(x => ({ label: PRIORITY_LABEL[x.key], count: x.count }))} total={d.total} />
                    </div>
                    <section className={`${cardCls} overflow-hidden`} aria-label="Tickets per support member">
                        <h2 className="px-4 py-3 text-sm font-bold text-gray-900 dark:text-white border-b border-gray-100 dark:border-gray-800">Per support member</h2>
                        {d.byAssignee.length === 0 ? <p className="px-4 py-6 text-sm text-gray-500">No tickets have been assigned yet.</p> : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead className="bg-gray-50 dark:bg-gray-800/50">
                                        <tr>{['Member', 'Assigned', 'Open now', 'Resolved', 'Avg. resolution'].map(h => <th key={h} scope="col" className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>)}</tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                        {d.byAssignee.map(p => (
                                            <tr key={p.userId}>
                                                <td className="px-4 py-2.5 font-medium text-gray-900 dark:text-white">{p.name}{p.role === 'admin' && <span className="ml-1 text-xs text-gray-500">(admin)</span>}</td>
                                                <td className="px-4 py-2.5">{p.assigned}</td>
                                                <td className="px-4 py-2.5">{p.active}</td>
                                                <td className="px-4 py-2.5">{p.resolved}</td>
                                                <td className="px-4 py-2.5">{fmtHours(p.avgResolutionHours)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Resolution time runs from creation to the latest resolution. Tickets closed without being resolved are not counted as resolved.</p>
                </>
            )}
        </div>
    );
}

function Breakdown({ title, rows, total }: { title: string; rows: { label: string; count: number }[]; total: number }) {
    return (
        <section className={`${cardCls} p-4`} aria-label={title}>
            <h2 className="text-sm font-bold text-gray-900 dark:text-white mb-3">{title}</h2>
            <ul className="space-y-2">
                {rows.map(r => (
                    <li key={r.label}>
                        <div className="flex justify-between text-xs"><span className="text-gray-700 dark:text-gray-300">{r.label}</span><span className="font-semibold text-gray-900 dark:text-white">{r.count}</span></div>
                        <div className="mt-1 h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden" aria-hidden="true">
                            <div className="h-full bg-blue-500" style={{ width: total ? `${(r.count / total) * 100}%` : 0 }} />
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}
