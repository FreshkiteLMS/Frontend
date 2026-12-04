"use client";

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { AlertTriangle, Loader2, Pause, Play, RefreshCw, XCircle } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { formatPaise } from '@/lib/money';
import { apiErrorMessage } from '@/services/api/discount.api';
import { adminInstalmentService, STATUS_LABEL, STATUS_TONE, type AdminSubscriptionDetail } from '@/services/api/instalment.api';

const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');

type Action = 'pause' | 'resume' | 'cancel' | 'reconcile';

/** One agreement: summary, schedule, ledger, webhook history and the supported operations. */
export function SubscriptionDetail({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
    const [d, setD] = useState<AdminSubscriptionDetail | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState<Action | null>(null);
    const [confirm, setConfirm] = useState<Action | null>(null);
    const [reason, setReason] = useState('');

    const load = useCallback(async () => {
        try {
            setD(await adminInstalmentService.detail(id));
            setError(null);
        } catch (err) {
            setError(apiErrorMessage(err, 'Could not load this plan.'));
        }
    }, [id]);
    useEffect(() => { load(); }, [load]);

    const run = async (action: Action) => {
        setBusy(action);
        try {
            if (action === 'reconcile') setD(await adminInstalmentService.reconcile(id));
            else {
                if (action === 'pause') await adminInstalmentService.pause(id, reason || undefined);
                if (action === 'resume') await adminInstalmentService.resume(id, reason || undefined);
                if (action === 'cancel') await adminInstalmentService.cancel(id, reason || undefined);
                await load();
            }
            toast.success(action === 'reconcile' ? 'Reconciled with Razorpay' : `Plan ${action === 'pause' ? 'paused' : action === 'resume' ? 'resumed' : 'cancelled'}`);
            setConfirm(null);
            setReason('');
            onChanged();
        } catch (err) {
            toast.error(apiErrorMessage(err));
        } finally {
            setBusy(null);
        }
    };

    const c = d?.currency ?? 'INR';
    const btn = 'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold disabled:opacity-60';

    return (
        <Modal open onClose={busy ? () => undefined : onClose} title={d?.productName ?? 'Instalment plan'} description={d?.student ? `${d.student.name}${d.student.studentCode ? ` · ${d.student.studentCode}` : ''} · ${d.student.email}` : undefined} size="2xl">
            {error && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{error}</p>}
            {!d && !error && <div className="h-64 rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse" role="status" aria-label="Loading" />}
            {d && (
                <div className="space-y-5 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${STATUS_TONE[d.status]}`}>{STATUS_LABEL[d.status]}</span>
                        <span className="text-xs text-gray-500">Mandate: {d.mandateStatus}{d.paymentMethod ? ` · ${d.paymentMethod}` : ''}</span>
                        <span className="text-xs text-gray-500">Access: {d.access.permanent ? 'permanent' : d.access.granted ? (d.access.until ? `until ${fmt(d.access.until)}` : 'active') : 'none'}</span>
                    </div>
                    {d.needsReview && (
                        <p className="flex items-start gap-1.5 rounded-xl bg-amber-50 dark:bg-amber-900/20 p-3 text-xs text-amber-900 dark:text-amber-200" role="alert">
                            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" /> {d.needsReview}
                        </p>
                    )}
                    <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <Stat label="Total payable" value={formatPaise(d.total, c)} hint={d.couponCode ? `coupon ${d.couponCode}` : undefined} />
                        <Stat label="Instalment" value={formatPaise(d.instalmentAmount, c)} hint={d.frequencyLabel} />
                        <Stat label="Paid / remaining" value={`${d.paidCount} / ${d.remainingCount}`} hint={`Razorpay reports ${d.rzpPaidCount} paid`} />
                        <Stat label="Next payment" value={d.nextChargeAt ? fmt(d.nextChargeAt) : '—'} />
                        <Stat label="Amount paid" value={formatPaise(d.amountPaid, c)} />
                        <Stat label="Outstanding" value={formatPaise(d.outstanding, c)} />
                        <Stat label="Last payment" value={d.lastPaymentStatus ?? '—'} hint={d.lastFailureReason ?? (d.lastPaymentAt ? fmt(d.lastPaymentAt) : undefined)} />
                        <Stat label="Last reconciled" value={fmt(d.lastReconciledAt)} />
                    </dl>
                    <p className="text-xs text-gray-500 break-all">
                        Razorpay subscription <code>{d.razorpaySubscriptionId ?? '—'}</code> · plan <code>{d.razorpayPlanId}</code>{d.razorpayCustomerId ? <> · customer <code>{d.razorpayCustomerId}</code></> : null}
                    </p>

                    <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Payments ledger</h3>
                        {d.payments?.length ? (
                            <div className="overflow-x-auto">
                                <table className="w-full text-xs">
                                    <thead><tr className="text-left text-gray-500 border-b border-gray-100 dark:border-gray-800">
                                        <th className="py-1.5 pr-3">#</th><th className="py-1.5 pr-3 text-right">Amount</th><th className="py-1.5 pr-3">Status</th><th className="py-1.5 pr-3">Method</th><th className="py-1.5 pr-3">When</th><th className="py-1.5 pr-3">Payment / invoice</th><th className="py-1.5">Source</th>
                                    </tr></thead>
                                    <tbody>
                                        {[...d.payments].sort((a, b) => (a.sequence ?? 999) - (b.sequence ?? 999)).map(p => (
                                            <tr key={p.id} className="border-b border-gray-50 dark:border-gray-800/60">
                                                <td className="py-1.5 pr-3 tabular-nums">{p.sequence ?? '—'}</td>
                                                <td className="py-1.5 pr-3 tabular-nums text-right">{formatPaise(p.amount, c)}{p.amountMismatch && <span className="ml-1 text-amber-700" title="Differs from the agreed schedule">⚠</span>}</td>
                                                <td className={`py-1.5 pr-3 font-semibold ${p.status === 'paid' ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>{p.status}{p.failureReason ? ` — ${p.failureReason}` : ''}</td>
                                                <td className="py-1.5 pr-3">{p.method ?? '—'}</td>
                                                <td className="py-1.5 pr-3">{fmt(p.paidAt ?? p.createdAt)}</td>
                                                <td className="py-1.5 pr-3 font-mono break-all">{p.razorpayPaymentId}{p.razorpayInvoiceId ? ` / ${p.razorpayInvoiceId}` : ''}</td>
                                                <td className="py-1.5">{p.source}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : <p className="text-xs text-gray-500">No payments recorded yet.</p>}
                    </div>

                    <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Webhook events</h3>
                        {d.webhookEvents.length ? (
                            <ul className="space-y-1 text-xs">
                                {d.webhookEvents.map(e => (
                                    <li key={e.eventId} className="flex flex-wrap gap-x-3">
                                        <span className="font-mono">{e.event}</span>
                                        <span className={e.status === 'processed' ? 'text-emerald-700 dark:text-emerald-400' : e.status === 'failed' ? 'text-red-700 dark:text-red-400' : 'text-gray-500'}>{e.status}{e.attempts > 1 ? ` (${e.attempts} attempts)` : ''}</span>
                                        <span className="text-gray-500">{fmt(e.receivedAt)}</span>
                                        {e.lastError && <span className="text-red-600">{e.lastError}</span>}
                                    </li>
                                ))}
                            </ul>
                        ) : <p className="text-xs text-gray-500">None received yet.</p>}
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                        <button type="button" className={`${btn} border-gray-200 dark:border-gray-700`} disabled={!!busy || !d.razorpaySubscriptionId} onClick={() => run('reconcile')}>
                            {busy === 'reconcile' ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />} Reconcile with Razorpay
                        </button>
                        {d.status === 'active' && <button type="button" className={`${btn} border-violet-200 text-violet-700 dark:border-violet-900 dark:text-violet-300`} disabled={!!busy} onClick={() => setConfirm('pause')}><Pause className="w-3.5 h-3.5" aria-hidden="true" /> Pause</button>}
                        {d.status === 'paused' && <button type="button" className={`${btn} border-emerald-200 text-emerald-700 dark:border-emerald-900 dark:text-emerald-300`} disabled={!!busy} onClick={() => setConfirm('resume')}><Play className="w-3.5 h-3.5" aria-hidden="true" /> Resume</button>}
                        {d.canCancel && <button type="button" className={`${btn} border-red-200 text-red-700 dark:border-red-900 dark:text-red-400`} disabled={!!busy} onClick={() => setConfirm('cancel')}><XCircle className="w-3.5 h-3.5" aria-hidden="true" /> Cancel plan</button>}
                    </div>
                </div>
            )}

            <ConfirmDialog
                open={!!confirm && confirm !== 'reconcile'}
                title={confirm === 'pause' ? 'Pause automatic payments?' : confirm === 'resume' ? 'Resume automatic payments?' : 'Cancel this instalment plan?'}
                tone={confirm === 'cancel' ? 'danger' : 'primary'}
                busy={!!busy}
                confirmLabel={confirm === 'pause' ? 'Pause' : confirm === 'resume' ? 'Resume' : 'Cancel plan'}
                cancelLabel="Back"
                onCancel={() => { setConfirm(null); setReason(''); }}
                onConfirm={() => confirm && run(confirm)}
                message={
                    <div className="space-y-2 text-sm">
                        <p>
                            {confirm === 'pause' && 'Razorpay stops collecting instalments until you resume. The student keeps access while paused.'}
                            {confirm === 'resume' && 'Razorpay resumes collecting instalments on the schedule.'}
                            {confirm === 'cancel' && 'The mandate is cancelled on Razorpay and no further instalments are collected. If money is outstanding the student loses access. Payments already made are not refunded automatically.'}
                        </p>
                        <label className="block">
                            <span className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Reason (saved in the audit log)</span>
                            <input value={reason} onChange={e => setReason(e.target.value)} maxLength={500} className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm" />
                        </label>
                    </div>
                }
            />
        </Modal>
    );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
    return (
        <div>
            <dt className="text-[11px] text-gray-500">{label}</dt>
            <dd className="font-bold tabular-nums text-gray-900 dark:text-white">{value}</dd>
            {hint && <dd className="text-[11px] text-gray-500 truncate">{hint}</dd>}
        </div>
    );
}
