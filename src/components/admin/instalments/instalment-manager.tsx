"use client";

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, Repeat, Search, Settings2 } from 'lucide-react';
import { formatPaise } from '@/lib/money';
import { apiErrorMessage } from '@/services/api/discount.api';
import {
    adminInstalmentService, STATUS_LABEL, STATUS_TONE,
    type AdminStatusFilter, type AdminSubscriptionRow, type AutopaySettings, type InstalmentProductRow,
} from '@/services/api/instalment.api';
import { AccountSettingsCard } from './account-settings-card';
import { PlanEditor } from './plan-editor';
import { SubscriptionDetail } from './subscription-detail';

const FILTERS: Array<{ value: AdminStatusFilter; label: string }> = [
    { value: '', label: 'All' },
    { value: 'active', label: 'Active' },
    { value: 'pending', label: 'Pending' },
    { value: 'failed', label: 'Failed' },
    { value: 'halted', label: 'Halted' },
    { value: 'paused', label: 'Paused' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'awaiting', label: 'Awaiting authorisation' },
    { value: 'review', label: 'Needs review' },
];

const TYPE_LABEL = { COURSE: 'Course', BUNDLE: 'Bundle', ALL_IN_ONE: 'Master plan' } as const;
const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');

/**
 * Admin: UPI Autopay / instalments. Two tabs — the agreements students hold,
 * and per-product plan configuration with the Razorpay account settings.
 * Deep link: /admin/instalments?product=COURSE:<id> opens that product's plan.
 */
export function InstalmentManager() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const deepLink = searchParams.get('product');
    const [tab, setTab] = useState<'subscriptions' | 'plans'>(deepLink ? 'plans' : 'subscriptions');

    return (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
            <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
                <div className="flex items-start gap-3">
                    <span className="flex w-10 h-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                        <Repeat className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div>
                        <h1 className="text-xl font-black text-gray-900 dark:text-white">UPI Autopay / Instalments</h1>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Recurring instalment plans collected by Razorpay Subscriptions.</p>
                    </div>
                </div>
                <div role="tablist" aria-label="Instalment sections" className="inline-flex rounded-xl bg-gray-100 dark:bg-gray-800 p-1">
                    {(['subscriptions', 'plans'] as const).map(t => (
                        <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => { setTab(t); if (deepLink && t === 'subscriptions') router.replace('/admin/instalments'); }}
                            className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${tab === t ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}>
                            {t === 'subscriptions' ? 'Student plans' : 'Plans & settings'}
                        </button>
                    ))}
                </div>
            </div>
            {tab === 'subscriptions' ? <SubscriptionsTab /> : <PlansTab deepLink={deepLink} onDeepLinkHandled={() => router.replace('/admin/instalments')} />}
        </main>
    );
}

function SubscriptionsTab() {
    const [status, setStatus] = useState<AdminStatusFilter>('');
    const [query, setQuery] = useState('');
    const [q, setQ] = useState('');
    const [page, setPage] = useState(1);
    const [rows, setRows] = useState<AdminSubscriptionRow[] | null>(null);
    const [meta, setMeta] = useState<{ total: number; totalPages: number } | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [openId, setOpenId] = useState<string | null>(null);

    useEffect(() => {
        const t = window.setTimeout(() => { setQ(query.trim()); setPage(1); }, 300);
        return () => window.clearTimeout(t);
    }, [query]);

    const load = useCallback(async () => {
        try {
            const r = await adminInstalmentService.list({ status, q, page, limit: 20 });
            setRows(r.data);
            setMeta(r.meta);
            setError(null);
        } catch (err) {
            setError(apiErrorMessage(err, 'Could not load instalment plans.'));
        }
    }, [status, q, page]);
    useEffect(() => { load(); }, [load]);

    return (
        <section aria-label="Student instalment plans">
            <div className="flex flex-wrap items-center gap-2 mb-4">
                {FILTERS.map(f => (
                    <button key={f.value || 'all'} type="button" onClick={() => { setStatus(f.value); setPage(1); }} aria-pressed={status === f.value}
                        className={`rounded-full px-3 py-1 text-xs font-semibold border transition-colors ${status === f.value ? 'bg-blue-600 border-blue-600 text-white' : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-blue-300'}`}>
                        {f.label}
                    </button>
                ))}
                <label className="relative ml-auto">
                    <span className="sr-only">Search</span>
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" aria-hidden="true" />
                    <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Student, Student ID, product, sub_…" className="w-64 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 pl-9 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500/40" />
                </label>
            </div>

            {error && <p role="alert" className="text-sm text-red-700 dark:text-red-400 mb-3">{error}</p>}
            <div className="overflow-x-auto rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-left text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-800">
                            <th scope="col" className="px-4 py-3">Student</th>
                            <th scope="col" className="px-4 py-3">Product</th>
                            <th scope="col" className="px-4 py-3 text-right">Total</th>
                            <th scope="col" className="px-4 py-3 text-right">Instalment</th>
                            <th scope="col" className="px-4 py-3">Paid / left</th>
                            <th scope="col" className="px-4 py-3">Next payment</th>
                            <th scope="col" className="px-4 py-3">Status</th>
                            <th scope="col" className="px-4 py-3">Last payment</th>
                            <th scope="col" className="px-4 py-3">Razorpay ID</th>
                        </tr>
                    </thead>
                    <tbody>
                        {!rows && !error && <tr><td colSpan={9} className="px-4 py-10 text-center text-gray-500">Loading…</td></tr>}
                        {rows?.length === 0 && <tr><td colSpan={9} className="px-4 py-10 text-center text-gray-500">No instalment plans match.</td></tr>}
                        {rows?.map(r => (
                            <tr key={r.id} onClick={() => setOpenId(r.id)} className="cursor-pointer border-b border-gray-50 dark:border-gray-800/60 hover:bg-gray-50 dark:hover:bg-gray-800/40">
                                <td className="px-4 py-3">
                                    <button type="button" onClick={(e) => { e.stopPropagation(); setOpenId(r.id); }} className="text-left font-semibold text-gray-900 dark:text-white hover:underline">{r.student?.name ?? 'Unknown'}</button>
                                    <div className="text-xs text-gray-500">{r.student?.studentCode ?? '—'}</div>
                                </td>
                                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{r.productName}</td>
                                <td className="px-4 py-3 text-right tabular-nums">{formatPaise(r.total, r.currency)}</td>
                                <td className="px-4 py-3 text-right tabular-nums">{formatPaise(r.instalmentAmount, r.currency)}<div className="text-[11px] text-gray-500">{r.frequencyLabel}</div></td>
                                <td className="px-4 py-3 tabular-nums">{r.paidCount} / {r.remainingCount}</td>
                                <td className="px-4 py-3">{fmtDate(r.nextChargeAt)}</td>
                                <td className="px-4 py-3">
                                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${STATUS_TONE[r.status]}`}>{STATUS_LABEL[r.status]}</span>
                                    {r.needsReview && <div className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5">Needs review</div>}
                                </td>
                                <td className={`px-4 py-3 text-xs font-semibold ${r.lastPaymentStatus === 'failed' ? 'text-red-700 dark:text-red-400' : r.lastPaymentStatus === 'paid' ? 'text-emerald-700 dark:text-emerald-400' : 'text-gray-500'}`}>{r.lastPaymentStatus ?? '—'}</td>
                                <td className="px-4 py-3 font-mono text-xs text-gray-500">{r.razorpaySubscriptionId ?? '—'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {meta && meta.totalPages > 1 && (
                <div className="mt-3 flex items-center justify-end gap-2 text-sm">
                    <span className="text-gray-500">{meta.total} plans · page {page} of {meta.totalPages}</span>
                    <button type="button" disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="rounded-lg border border-gray-200 dark:border-gray-700 p-1.5 disabled:opacity-40" aria-label="Previous page"><ChevronLeft className="w-4 h-4" /></button>
                    <button type="button" disabled={page >= meta.totalPages} onClick={() => setPage(p => p + 1)} className="rounded-lg border border-gray-200 dark:border-gray-700 p-1.5 disabled:opacity-40" aria-label="Next page"><ChevronRight className="w-4 h-4" /></button>
                </div>
            )}
            {openId && <SubscriptionDetail id={openId} onClose={() => setOpenId(null)} onChanged={load} />}
        </section>
    );
}

function PlansTab({ deepLink, onDeepLinkHandled }: { deepLink: string | null; onDeepLinkHandled: () => void }) {
    const [data, setData] = useState<{ settings: AutopaySettings; products: InstalmentProductRow[] } | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [editing, setEditing] = useState<InstalmentProductRow | null>(null);
    const [filter, setFilter] = useState('');
    const [type, setType] = useState<'' | 'COURSE' | 'BUNDLE' | 'ALL_IN_ONE'>('');

    const load = useCallback(async () => {
        try {
            setData(await adminInstalmentService.plans());
            setError(null);
        } catch (err) {
            setError(apiErrorMessage(err, 'Could not load products.'));
        }
    }, []);
    useEffect(() => { load(); }, [load]);

    // ?product=TYPE:id from the course / bundle / Master plan screens.
    useEffect(() => {
        if (!deepLink || !data) return;
        const [t, ...rest] = deepLink.split(':');
        const id = rest.join(':');
        const row = data.products.find(p => p.productType === t.toUpperCase() && (t.toUpperCase() === 'ALL_IN_ONE' || p.productId === id));
        if (row) setEditing(row);
        onDeepLinkHandled();
    }, [deepLink, data, onDeepLinkHandled]);

    const products = useMemo(() => {
        const f = filter.trim().toLowerCase();
        return (data?.products ?? []).filter(p => (!type || p.productType === type) && (!f || p.name.toLowerCase().includes(f)));
    }, [data, filter, type]);

    return (
        <div className="space-y-5">
            {error && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{error}</p>}
            {data && <AccountSettingsCard settings={data.settings} onSaved={(s) => setData(d => (d ? { ...d, settings: s } : d))} />}

            <section aria-label="Product instalment plans" className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900">
                <div className="flex flex-wrap items-center gap-2 p-4 border-b border-gray-100 dark:border-gray-800">
                    <h2 className="font-bold text-gray-900 dark:text-white mr-auto">Products</h2>
                    <select value={type} onChange={e => setType(e.target.value as typeof type)} className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm" aria-label="Product type">
                        <option value="">All types</option><option value="ALL_IN_ONE">Master plan</option><option value="BUNDLE">Bundles</option><option value="COURSE">Courses</option>
                    </select>
                    <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Filter by name" aria-label="Filter by name" className="w-56 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm" />
                </div>
                <ul className="divide-y divide-gray-50 dark:divide-gray-800">
                    {!data && !error && <li className="p-6 text-center text-gray-500">Loading…</li>}
                    {products.map(p => (
                        <li key={`${p.productType}:${p.productId}`} className="flex flex-wrap items-center gap-3 px-4 py-3">
                            <div className="min-w-0 flex-1">
                                <p className="font-semibold text-gray-900 dark:text-white truncate">{p.name}</p>
                                <p className="text-xs text-gray-500">{TYPE_LABEL[p.productType]} · {formatPaise(p.price)}{p.status !== 'active' ? ` · ${p.status}` : ''}</p>
                            </div>
                            <div className="text-xs text-right">
                                {!p.plan ? <span className="text-gray-500">No instalments</span>
                                    : !p.valid ? <span className="font-semibold text-red-700 dark:text-red-400">Plan no longer fits the price — edit it</span>
                                        : p.plan.enabled && p.preview ? (
                                            <>
                                                <span className="font-semibold text-gray-900 dark:text-white">{p.preview.instalmentCount} × {formatPaise(p.preview.instalmentAmount)} · {p.preview.frequencyLabel}</span>
                                                {p.eligibility && !p.eligibility.available && <span className="block text-amber-700 dark:text-amber-400">{p.eligibility.reason}</span>}
                                            </>
                                        ) : <span className="text-gray-500">Instalments off</span>}
                            </div>
                            <button type="button" onClick={() => setEditing(p)} disabled={!(p.price > 0)} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50">
                                <Settings2 className="w-3.5 h-3.5" aria-hidden="true" /> {p.plan ? 'Edit' : 'Set up'}
                            </button>
                        </li>
                    ))}
                </ul>
            </section>
            {editing && <PlanEditor product={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
        </div>
    );
}
