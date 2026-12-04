"use client";

import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { AlertTriangle, CheckCircle2, Loader2, Repeat } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { formatPaise, rupeesToPaise } from '@/lib/money';
import { apiErrorMessage, apiFieldErrors } from '@/services/api/discount.api';
import {
    adminInstalmentService,
    type Eligibility, type InstalmentProductRow, type InstalmentScheduleSummary, type PlanInput,
} from '@/services/api/instalment.api';
import { Toggle } from './account-settings-card';

const MAX_INTERVAL = { weekly: 8, monthly: 12, yearly: 3 } as const;

/**
 * Instalment configuration for one product, with a live server-calculated
 * preview (the same maths checkout uses). Invalid configurations cannot be saved.
 */
export function PlanEditor({ product, onClose, onSaved }: { product: InstalmentProductRow; onClose: () => void; onSaved: () => void }) {
    const p = product.plan;
    const [form, setForm] = useState({
        enabled: p?.enabled ?? true,
        upiAutopayEnabled: p?.upiAutopayEnabled ?? true,
        allowOtherMandates: p?.allowOtherMandates ?? false,
        period: (p?.period ?? 'monthly') as PlanInput['period'],
        interval: String(p?.interval ?? 1),
        instalmentCount: String(p?.instalmentCount ?? 6),
        upfront: p?.upfrontAmount ? String(p.upfrontAmount / 100) : '',
        graceDays: String(p?.graceDays ?? 7),
    });
    const [preview, setPreview] = useState<{ schedule: InstalmentScheduleSummary; eligibility: Eligibility } | null>(null);
    const [previewError, setPreviewError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const input: PlanInput = useMemo(() => ({
        enabled: form.enabled,
        upiAutopayEnabled: form.upiAutopayEnabled,
        allowOtherMandates: form.allowOtherMandates,
        period: form.period,
        interval: Number(form.interval) || 0,
        instalmentCount: Number(form.instalmentCount) || 0,
        upfrontAmount: form.upfront.trim() ? rupeesToPaise(Number(form.upfront)) : 0,
        graceDays: form.graceDays.trim() === '' ? 0 : Number(form.graceDays),
    }), [form]);

    // Debounced server preview.
    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        const t = window.setTimeout(async () => {
            try {
                const r = await adminInstalmentService.preview(product.productType, product.productId, input);
                if (cancelled) return;
                setPreview({ schedule: r.schedule, eligibility: r.eligibility });
                setPreviewError(null);
                setFieldErrors({});
            } catch (err) {
                if (cancelled) return;
                setPreview(null);
                setPreviewError(apiErrorMessage(err, 'This configuration is not valid.'));
                setFieldErrors(apiFieldErrors(err));
            } finally {
                if (!cancelled) setLoading(false);
            }
        }, 350);
        return () => { cancelled = true; window.clearTimeout(t); };
    }, [input, product.productType, product.productId]);

    const save = async () => {
        setSaving(true);
        try {
            await adminInstalmentService.savePlan(product.productType, product.productId, input);
            toast.success(`Instalments ${input.enabled ? 'saved' : 'turned off'} for ${product.name}`);
            onSaved();
        } catch (err) {
            toast.error(apiErrorMessage(err));
            setFieldErrors(apiFieldErrors(err));
        } finally {
            setSaving(false);
        }
    };

    const cannotOffer = input.enabled && preview && !preview.eligibility.available;
    const field = 'w-full rounded-xl border bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500/40';
    const err = (k: string) => fieldErrors[k] ? <span className="block mt-1 text-xs text-red-600 dark:text-red-400" role="alert">{fieldErrors[k]}</span> : null;
    const border = (k: string) => (fieldErrors[k] ? 'border-red-300 dark:border-red-700' : 'border-gray-200 dark:border-gray-700');

    return (
        <Modal
            open
            onClose={saving ? () => undefined : onClose}
            title="Instalment plan"
            description={`${product.name} · list price ${formatPaise(product.price)}`}
            size="xl"
            icon={<span className="flex w-9 h-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"><Repeat className="w-4 h-4" aria-hidden="true" /></span>}
            footer={
                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                    <button type="button" onClick={onClose} disabled={saving} className="rounded-xl border border-gray-200 dark:border-gray-700 px-4 py-2 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800">Cancel</button>
                    <button type="button" onClick={save} disabled={saving || loading || (!!previewError && input.enabled) || !!cannotOffer} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed">
                        {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />} Save plan
                    </button>
                </div>
            }
        >
            <div className="grid gap-6 lg:grid-cols-2">
                <div className="space-y-4">
                    <Toggle label="Offer instalment payments" checked={form.enabled} onChange={v => setForm(f => ({ ...f, enabled: v }))} hint="Students can still pay in full." />
                    <Toggle label="UPI Autopay" checked={form.upiAutopayEnabled} onChange={v => setForm(f => ({ ...f, upiAutopayEnabled: v }))} hint="Subject to the verified account limit." />
                    <Toggle label="Also allow card / bank e-mandate" checked={form.allowOtherMandates} onChange={v => setForm(f => ({ ...f, allowOtherMandates: v }))} hint="Offered (and explained) when UPI Autopay is not available for the amount." />
                    <div className="grid grid-cols-2 gap-3">
                        <label className="text-sm">
                            <span className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Billing frequency</span>
                            <select value={form.period} onChange={e => setForm(f => ({ ...f, period: e.target.value as PlanInput['period'], interval: '1' }))} className={`${field} ${border('period')}`}>
                                <option value="weekly">Weekly</option>
                                <option value="monthly">Monthly</option>
                                <option value="yearly">Yearly</option>
                            </select>
                            {err('period')}
                        </label>
                        <label className="text-sm">
                            <span className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Every</span>
                            <input type="number" min={1} max={MAX_INTERVAL[form.period]} value={form.interval} onChange={e => setForm(f => ({ ...f, interval: e.target.value }))} className={`${field} ${border('interval')}`} aria-describedby="interval-help" />
                            <span id="interval-help" className="block mt-1 text-[11px] text-gray-500">{form.period === 'weekly' ? 'week(s)' : form.period === 'yearly' ? 'year(s)' : 'month(s) — 3 = quarterly'}</span>
                            {err('interval')}
                        </label>
                        <label className="text-sm">
                            <span className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Number of instalments</span>
                            <input type="number" min={2} max={60} value={form.instalmentCount} onChange={e => setForm(f => ({ ...f, instalmentCount: e.target.value }))} className={`${field} ${border('instalmentCount')}`} />
                            {err('instalmentCount')}
                        </label>
                        <label className="text-sm">
                            <span className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Upfront amount (₹, optional)</span>
                            <input inputMode="decimal" value={form.upfront} onChange={e => setForm(f => ({ ...f, upfront: e.target.value.replace(/[^0-9.]/g, '') }))} placeholder="0" className={`${field} ${border('upfrontAmount')}`} />
                            {err('upfrontAmount')}
                        </label>
                        <label className="text-sm col-span-2">
                            <span className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Grace period after a failed payment (days)</span>
                            <input type="number" min={0} max={30} value={form.graceDays} onChange={e => setForm(f => ({ ...f, graceDays: e.target.value }))} className={`${field} ${border('graceDays')}`} />
                            <span className="block mt-1 text-[11px] text-gray-500">Access continues this long while an instalment is unpaid; it is restored as soon as the payment succeeds.</span>
                            {err('graceDays')}
                        </label>
                    </div>
                </div>

                <section aria-label="Pricing preview" aria-live="polite" className="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-4 h-fit">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3 flex items-center gap-1.5">
                        Preview at list price {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                    </h3>
                    {previewError && <p className="flex items-start gap-1.5 text-sm text-red-700 dark:text-red-400" role="alert"><AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />{previewError}</p>}
                    {preview && (
                        <div className="space-y-3 text-sm">
                            <dl className="space-y-1.5">
                                <Row label="Total product price" value={formatPaise(preview.schedule.total)} />
                                <Row label={`First payment${preview.schedule.upfrontAmount ? ' (incl. upfront)' : ''}`} value={formatPaise(preview.schedule.firstChargeAmount)} />
                                <Row label={`Then ${preview.schedule.instalmentCount - 1} × ${preview.schedule.frequencyLabel.toLowerCase()}`} value={formatPaise(preview.schedule.instalmentAmount)} />
                                <Row label="Largest single debit" value={formatPaise(preview.schedule.maxDebit)} />
                                <div className="flex justify-between gap-4 pt-2 border-t border-dashed border-gray-200 dark:border-gray-700 font-bold text-gray-900 dark:text-white">
                                    <dt>Sum of payments</dt><dd className="tabular-nums">{formatPaise(preview.schedule.firstChargeAmount + preview.schedule.instalmentAmount * (preview.schedule.instalmentCount - 1))}</dd>
                                </div>
                            </dl>
                            {preview.schedule.roundingAdjustment > 0 && (
                                <p className="text-xs text-gray-600 dark:text-gray-400">
                                    The price doesn&apos;t divide evenly, so {formatPaise(preview.schedule.roundingAdjustment)} is added to the first payment (Razorpay charges the same amount every cycle).
                                </p>
                            )}
                            <p className="text-xs text-gray-600 dark:text-gray-400">With a coupon, instalments are recalculated from the discounted amount at checkout.</p>
                            {preview.eligibility.available ? (
                                <p className="flex items-start gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    {preview.eligibility.methods.upiAutopay ? 'Can be offered with UPI Autopay.' : 'Can be offered with card / bank e-mandate.'}
                                    {preview.eligibility.upiNotice ? ` ${preview.eligibility.upiNotice}` : ''}
                                </p>
                            ) : (
                                <p className="flex items-start gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-300" role="alert">
                                    <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" /> {preview.eligibility.reason}
                                </p>
                            )}
                        </div>
                    )}
                </section>
            </div>
        </Modal>
    );
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex justify-between gap-4">
            <dt className="text-gray-600 dark:text-gray-400">{label}</dt>
            <dd className="tabular-nums font-semibold text-gray-900 dark:text-white">{value}</dd>
        </div>
    );
}
