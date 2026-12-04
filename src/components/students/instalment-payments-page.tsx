"use client";

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { AlertTriangle, CalendarClock, CheckCircle2, CreditCard, ExternalLink, Loader2, RefreshCw, Repeat, ShieldCheck, XCircle } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { formatPaise } from '@/lib/money';
import { apiErrorMessage } from '@/services/api/discount.api';
import { refreshCourseAccess } from '@/hooks/use-course-access';
import {
    instalmentService, STATUS_LABEL, STATUS_TONE,
    type InstalmentRowStatus, type InstalmentSubscription,
} from '@/services/api/instalment.api';

const fmtDate = (iso: string | null) =>
    iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const ROW_STATUS: Record<InstalmentRowStatus, { label: string; cls: string }> = {
    paid: { label: 'Paid', cls: 'text-emerald-700 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-900/30' },
    scheduled: { label: 'Next', cls: 'text-blue-700 bg-blue-50 dark:text-blue-300 dark:bg-blue-900/30' },
    overdue: { label: 'Pending', cls: 'text-amber-800 bg-amber-50 dark:text-amber-300 dark:bg-amber-900/30' },
    upcoming: { label: 'Upcoming', cls: 'text-gray-600 bg-gray-100 dark:text-gray-400 dark:bg-gray-800' },
    cancelled: { label: 'Not collected', cls: 'text-gray-500 bg-gray-100 dark:text-gray-500 dark:bg-gray-800' },
};

const autopayLabel = (s: InstalmentSubscription) => {
    if (s.mandateStatus === 'revoked') return 'Mandate cancelled';
    if (s.mandateStatus === 'pending') return 'Not authorised yet';
    const method = s.paymentMethod === 'upi' ? 'UPI Autopay' : s.paymentMethod === 'card' ? 'Card mandate' : s.paymentMethod === 'emandate' ? 'Bank e-mandate' : 'Autopay';
    return s.status === 'paused' ? `${method} paused` : isOpen(s) ? `${method} on` : `${method} ended`;
};
const isOpen = (s: InstalmentSubscription) => ['created', 'authenticated', 'active', 'pending', 'halted', 'paused'].includes(s.status);

export function InstalmentPaymentsPage() {
    const searchParams = useSearchParams();
    const highlight = searchParams.get('subscription');
    const [subs, setSubs] = useState<InstalmentSubscription[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        try {
            setSubs(await instalmentService.mine());
            setError(null);
        } catch (err) {
            setError(apiErrorMessage(err, 'Could not load your payments.'));
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    // Straight after checkout the first charge may still be confirming: check back a few times.
    useEffect(() => {
        if (!highlight || !subs) return;
        const s = subs.find(x => x.id === highlight);
        if (!s || s.paidCount > 0 || !['created', 'authenticated'].includes(s.status)) return;
        let tries = 0;
        const t = window.setInterval(async () => {
            tries++;
            try {
                const fresh = await instalmentService.get(highlight);
                setSubs(list => list?.map(x => (x.id === fresh.id ? fresh : x)) ?? null);
                if (fresh.paidCount > 0) { await refreshCourseAccess(); window.clearInterval(t); }
            } catch { /* keep the last state */ }
            if (tries >= 8) window.clearInterval(t);
        }, 5000);
        return () => window.clearInterval(t);
    }, [highlight, subs]);

    const replace = (fresh: InstalmentSubscription) => setSubs(list => list?.map(x => (x.id === fresh.id ? fresh : x)) ?? null);

    return (
        <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
            <div className="flex items-start gap-3 mb-6">
                <span className="flex w-10 h-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                    <Repeat className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                    <h1 className="text-xl font-black text-gray-900 dark:text-white">Payments &amp; instalments</h1>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Your UPI Autopay instalment plans and every payment made on them.</p>
                </div>
            </div>

            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 p-4 text-sm text-red-700 dark:text-red-300">{error}</p>}

            {!subs && !error && (
                <div className="space-y-4" role="status" aria-label="Loading">
                    {[0, 1].map(i => <div key={i} className="h-48 rounded-2xl bg-gray-100 dark:bg-gray-800 animate-pulse" />)}
                </div>
            )}

            {subs && subs.length === 0 && (
                <div className="rounded-2xl border border-dashed border-gray-200 dark:border-gray-700 p-10 text-center">
                    <CreditCard className="w-8 h-8 mx-auto text-gray-400" aria-hidden="true" />
                    <p className="mt-3 font-semibold text-gray-900 dark:text-white">No instalment plans yet</p>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">When a course offers UPI Autopay / Monthly Instalments, you can choose it at checkout.</p>
                    <Link href="/student/courses" className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700">Browse courses</Link>
                </div>
            )}

            <div className="space-y-5">
                {subs?.map(s => <SubscriptionCard key={s.id} sub={s} highlighted={s.id === highlight} onChange={replace} />)}
            </div>
        </main>
    );
}

function SubscriptionCard({ sub, highlighted, onChange }: { sub: InstalmentSubscription; highlighted: boolean; onChange: (s: InstalmentSubscription) => void }) {
    const [busy, setBusy] = useState<null | 'refresh' | 'resolve' | 'cancel'>(null);
    const [confirmCancel, setConfirmCancel] = useState(false);
    const c = sub.currency;

    const refresh = async () => {
        setBusy('refresh');
        try {
            onChange(await instalmentService.refresh(sub.id));
            await refreshCourseAccess();
            toast.success('Status updated from Razorpay');
        } catch (err) {
            toast.error(apiErrorMessage(err, 'Could not refresh right now.'));
        } finally { setBusy(null); }
    };

    const resolve = async () => {
        setBusy('resolve');
        try {
            const r = await instalmentService.resolve(sub.id);
            if (r.url) {
                window.open(r.url, '_blank', 'noopener,noreferrer');
                toast(r.message, { icon: 'ℹ️', duration: 6000 });
            } else toast.error(r.message);
        } catch (err) {
            toast.error(apiErrorMessage(err));
        } finally { setBusy(null); }
    };

    const cancel = async () => {
        setBusy('cancel');
        try {
            onChange(await instalmentService.cancel(sub.id));
            await refreshCourseAccess();
            setConfirmCancel(false);
            toast.success('Instalment plan cancelled. No further payments will be collected.');
        } catch (err) {
            toast.error(apiErrorMessage(err, 'Could not cancel. Please try again or contact support.'));
        } finally { setBusy(null); }
    };

    const past = sub.status === 'pending' || sub.status === 'halted';

    return (
        <article id={`sub-${sub.id}`} className={`rounded-2xl border bg-white dark:bg-gray-900 shadow-sm ${highlighted ? 'border-blue-400 ring-2 ring-blue-500/20' : 'border-gray-100 dark:border-gray-800'}`} aria-labelledby={`sub-title-${sub.id}`}>
            <header className="flex flex-wrap items-start justify-between gap-3 p-5 border-b border-gray-100 dark:border-gray-800">
                <div className="min-w-0">
                    <h2 id={`sub-title-${sub.id}`} className="text-base font-bold text-gray-900 dark:text-white truncate">{sub.productName}</h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        UPI Autopay / {sub.frequencyLabel} instalments · started {fmtDate(sub.createdAt)}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${STATUS_TONE[sub.status]}`}>{STATUS_LABEL[sub.status]}</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-gray-50 dark:bg-gray-800 px-2.5 py-0.5 text-xs font-medium text-gray-700 dark:text-gray-300">
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" /> {autopayLabel(sub)}
                    </span>
                </div>
            </header>

            {past && (
                <div className={`mx-5 mt-4 flex flex-wrap items-start gap-3 rounded-xl p-3.5 text-sm ${sub.status === 'halted' ? 'bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300' : 'bg-amber-50 text-amber-900 dark:bg-amber-900/20 dark:text-amber-200'}`} role="alert">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                    <div className="flex-1 min-w-[12rem]">
                        <p className="font-semibold">{sub.status === 'halted' ? 'Automatic payments have stopped' : 'Your last instalment failed'}</p>
                        <p className="text-xs mt-0.5 opacity-90">
                            {sub.status === 'pending' ? 'Razorpay will retry automatically. Keep enough balance in your linked account. ' : 'Pay the outstanding instalment to restart your plan. '}
                            {sub.access.granted && sub.access.until ? `Access continues until ${fmtDate(sub.access.until)}.` : !sub.access.granted ? 'Your access is paused until it is paid.' : ''}
                            {sub.lastFailureReason ? ` Reason: ${sub.lastFailureReason}.` : ''}
                        </p>
                    </div>
                    {sub.canResolve && (
                        <button type="button" onClick={resolve} disabled={!!busy} className="inline-flex items-center gap-1.5 rounded-lg bg-white/80 dark:bg-gray-900/60 px-3 py-1.5 text-xs font-bold hover:bg-white disabled:opacity-60">
                            {busy === 'resolve' ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />} Pay outstanding
                        </button>
                    )}
                </div>
            )}

            <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-3 p-5 text-sm">
                <Stat label="Total price" value={formatPaise(sub.total, c)} hint={sub.couponCode ? `with ${sub.couponCode}` : undefined} />
                <Stat label="Instalment" value={`${formatPaise(sub.instalmentAmount, c)}`} hint={`${sub.frequencyLabel}${sub.firstChargeAmount !== sub.instalmentAmount ? ` · first ${formatPaise(sub.firstChargeAmount, c)}` : ''}`} />
                <Stat label="Instalments paid" value={`${sub.paidCount} of ${sub.totalCount}`} hint={`${sub.remainingCount} remaining`} />
                <Stat label="Next payment" value={sub.nextChargeAt ? fmtDate(sub.nextChargeAt) : '—'} hint={sub.nextChargeAt && sub.remainingCount > 0 ? formatPaise(sub.instalmentAmount, c) : undefined} />
                <Stat label="Paid so far" value={formatPaise(sub.amountPaid, c)} />
                <Stat label="Outstanding" value={formatPaise(sub.outstanding, c)} />
                <Stat label="Access" value={sub.access.permanent ? 'Yours to keep' : sub.access.granted ? 'Active' : 'Not active'} />
            </dl>

            {sub.schedule && (
                <div className="px-5 pb-2 overflow-x-auto">
                    <table className="w-full text-sm">
                        <caption className="sr-only">Instalment history for {sub.productName}</caption>
                        <thead>
                            <tr className="text-left text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-800">
                                <th scope="col" className="py-2 pr-4 font-semibold">Instalment</th>
                                <th scope="col" className="py-2 pr-4 font-semibold text-right">Amount</th>
                                <th scope="col" className="py-2 pr-4 font-semibold">Date</th>
                                <th scope="col" className="py-2 font-semibold">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sub.schedule.map(r => (
                                <tr key={r.sequence} className="border-b border-gray-50 dark:border-gray-800/60 last:border-0">
                                    <td className="py-2 pr-4 tabular-nums text-gray-900 dark:text-white">{r.sequence}</td>
                                    <td className="py-2 pr-4 tabular-nums text-right text-gray-900 dark:text-white">{formatPaise(r.amount, c)}</td>
                                    <td className="py-2 pr-4 text-gray-600 dark:text-gray-400">{r.date ? `${r.status === 'paid' ? '' : 'Due '}${fmtDate(r.date)}` : '—'}</td>
                                    <td className="py-2">
                                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${ROW_STATUS[r.status].cls}`}>
                                            {r.status === 'paid' ? <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> : r.status === 'overdue' ? <AlertTriangle className="w-3 h-3" aria-hidden="true" /> : r.status === 'cancelled' ? <XCircle className="w-3 h-3" aria-hidden="true" /> : <CalendarClock className="w-3 h-3" aria-hidden="true" />}
                                            {ROW_STATUS[r.status].label}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <footer className="flex flex-wrap items-center justify-between gap-2 p-5 pt-3">
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    Payments are collected by Razorpay. {sub.razorpaySubscriptionId ? `Reference ${sub.razorpaySubscriptionId}.` : ''}
                </p>
                <div className="flex gap-2">
                    {isOpen(sub) && sub.status !== 'created' && (
                        <button type="button" onClick={refresh} disabled={!!busy} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-60">
                            {busy === 'refresh' ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />} Refresh status
                        </button>
                    )}
                    {sub.canCancel && (
                        <button type="button" onClick={() => setConfirmCancel(true)} disabled={!!busy} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900 px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-60">
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" /> {sub.status === 'created' ? 'Discard checkout' : 'Cancel plan'}
                        </button>
                    )}
                </div>
            </footer>

            <ConfirmDialog
                open={confirmCancel}
                title="Cancel this instalment plan?"
                tone="danger"
                busy={busy === 'cancel'}
                confirmLabel="Cancel plan"
                cancelLabel="Keep plan"
                onCancel={() => setConfirmCancel(false)}
                onConfirm={cancel}
                message={
                    <div className="space-y-2 text-sm">
                        <p>No further instalments will be collected and your Autopay mandate will be cancelled.</p>
                        {sub.paidCount > 0 && (
                            <p>
                                You have paid {formatPaise(sub.amountPaid, c)} of {formatPaise(sub.total, c)}. Because {formatPaise(sub.outstanding, c)} is still unpaid,
                                <strong> your access to {sub.productName} will end</strong>.
                            </p>
                        )}
                        <p><strong>Payments already made are not refunded automatically.</strong> Contact support if you believe you are owed a refund.</p>
                    </div>
                }
            />
        </article>
    );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
    return (
        <div>
            <dt className="text-xs text-gray-500 dark:text-gray-400">{label}</dt>
            <dd className="font-bold tabular-nums text-gray-900 dark:text-white">{value}</dd>
            {hint && <dd className="text-[11px] text-gray-500 dark:text-gray-400">{hint}</dd>}
        </div>
    );
}
