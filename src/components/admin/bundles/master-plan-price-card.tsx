"use client";

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { Crown, Lock, Pencil, Repeat } from 'lucide-react';
import { pricingService, type MasterPlanPrice } from '@/services/api/pricing.api';
import { apiErrorMessage, apiFieldErrors } from '@/services/api/discount.api';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

const inr = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(n || 0);
const fmtDate = (s: string) => new Date(s).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

/** Client-side check matching the server rules; the server validates again. */
export function checkMasterPrice(raw: string, min: number, max: number): { price?: number; error?: string } {
    const s = raw.trim().replace(/,/g, '');
    if (!s) return { error: 'Enter a price.' };
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return { error: 'Enter a number of rupees, with at most 2 decimal places.' };
    const n = Number(s);
    if (n < min) return { error: `The price must be at least ${inr(min)}.` };
    if (n > max) return { error: `The price can be at most ${inr(max)}.` };
    return { price: n };
}

/**
 * The All-In-One (Master) plan price. Shown to everyone with admin access;
 * only real administrators can change it (the API enforces this too).
 */
export function MasterPlanPriceCard({ canEdit }: { canEdit: boolean }) {
    const [data, setData] = useState<MasterPlanPrice | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [editing, setEditing] = useState(false);
    const [value, setValue] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [pending, setPending] = useState<number | null>(null);
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        setLoadError(null);
        try {
            setData(await pricingService.getMasterPlan());
        } catch (err) {
            setLoadError(apiErrorMessage(err, 'Could not load the Master plan price.'));
        }
    }, []);
    useEffect(() => { load(); }, [load]);

    const startEdit = () => {
        if (!data) return;
        setValue(String(data.price));
        setError(null);
        setEditing(true);
    };

    const review = (e: React.FormEvent) => {
        e.preventDefault();
        if (!data) return;
        const r = checkMasterPrice(value, data.minPrice, data.maxPrice);
        if (r.error) { setError(r.error); return; }
        if (r.price === data.price) { setEditing(false); return; }
        setPending(r.price!);
    };

    const save = async () => {
        if (pending == null) return;
        setSaving(true);
        try {
            setData(await pricingService.setMasterPlan(pending));
            toast.success(`Master plan price is now ${inr(pending)}`);
            setEditing(false);
        } catch (err) {
            setError(apiFieldErrors(err).price || apiErrorMessage(err, 'Could not save the price.'));
        } finally {
            setSaving(false);
            setPending(null);
        }
    };

    return (
        <section aria-labelledby="master-plan-price" className="mb-6 rounded-2xl border border-orange-200 dark:border-orange-900/50 bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-950/30 dark:to-amber-950/20 p-5">
            <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                <span className="w-11 h-11 rounded-xl bg-orange-500 text-white flex items-center justify-center shrink-0"><Crown className="w-5 h-5" aria-hidden="true" /></span>
                <div className="flex-1 min-w-0">
                    <h2 id="master-plan-price" className="font-bold text-gray-900 dark:text-white">Master plan (All-In-One) price</h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">Gives access to every course. A new price applies to checkouts started after you save; payments already in progress keep their amount.</p>

                    {loadError ? (
                        <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-400">{loadError} <button type="button" onClick={load} className="font-semibold underline">Retry</button></p>
                    ) : !data ? (
                        <div className="mt-3 h-9 w-40 rounded-lg bg-orange-100 dark:bg-orange-900/30 animate-pulse" role="status" aria-label="Loading price" />
                    ) : editing ? (
                        <form onSubmit={review} className="mt-3 flex flex-col sm:flex-row sm:items-start gap-2" noValidate>
                            <div>
                                <label htmlFor="master-price-input" className="sr-only">New price in rupees</label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm" aria-hidden="true">₹</span>
                                    <input id="master-price-input" inputMode="decimal" autoFocus value={value}
                                        onChange={(e) => { setValue(e.target.value); setError(null); }}
                                        aria-invalid={!!error} aria-describedby={error ? 'master-price-error' : undefined}
                                        className="w-48 pl-7 pr-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-orange-500" />
                                </div>
                                {error && <p id="master-price-error" role="alert" className="mt-1 text-xs text-red-700 dark:text-red-400">{error}</p>}
                            </div>
                            <div className="flex gap-2">
                                <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold disabled:opacity-60">Save price</button>
                                <button type="button" onClick={() => setEditing(false)} disabled={saving} className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-white/60 dark:hover:bg-gray-800">Cancel</button>
                            </div>
                        </form>
                    ) : (
                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                            <span className="text-3xl font-black text-gray-900 dark:text-white">{inr(data.price)}</span>
                            {canEdit ? (
                                <button type="button" onClick={startEdit} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-orange-300 dark:border-orange-800 text-sm font-semibold text-orange-700 dark:text-orange-300 hover:bg-white/70 dark:hover:bg-orange-900/30">
                                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" /> Change price
                                </button>
                            ) : (
                                <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400"><Lock className="w-3.5 h-3.5" aria-hidden="true" /> Only an administrator can change this</span>
                            )}
                            <Link href="/admin/instalments?product=ALL_IN_ONE:ALL_IN_ONE" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 dark:border-blue-900 text-sm font-semibold text-blue-700 dark:text-blue-300 hover:bg-white/70 dark:hover:bg-blue-900/30">
                                <Repeat className="w-3.5 h-3.5" aria-hidden="true" /> Instalments
                            </Link>
                            <span className="text-xs text-gray-500 dark:text-gray-400 w-full">
                                {data.updatedBy ? `Last changed by ${data.updatedBy.name} on ${fmtDate(data.updatedAt)}` : 'Not changed in the admin panel yet'}
                            </span>
                        </div>
                    )}
                </div>
            </div>

            <ConfirmDialog
                open={pending != null}
                tone="primary"
                title="Change the Master plan price?"
                message={data && pending != null ? <>The price changes from <strong>{inr(data.price)}</strong> to <strong>{inr(pending)}</strong> for every new checkout. Existing subscribers are not affected.</> : ''}
                confirmLabel="Change price"
                busy={saving}
                onConfirm={save}
                onCancel={() => setPending(null)}
            />
        </section>
    );
}
