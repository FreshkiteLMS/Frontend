"use client";

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Loader2, ShieldCheck } from 'lucide-react';
import { apiErrorMessage } from '@/services/api/discount.api';
import { adminInstalmentService, type AutopaySettings } from '@/services/api/instalment.api';

/**
 * Razorpay account eligibility. Nothing is assumed: instalments stay off until
 * an administrator confirms Subscriptions / UPI Autopay are activated on the
 * Razorpay account and enters the per-debit limit Razorpay confirmed.
 */
export function AccountSettingsCard({ settings, onSaved }: { settings: AutopaySettings; onSaved: (s: AutopaySettings) => void }) {
    const [form, setForm] = useState({
        subscriptionsEnabled: settings.subscriptionsEnabled,
        upiAutopayEnabled: settings.upiAutopayEnabled,
        upiMaxDebitRupees: settings.upiMaxDebitRupees?.toString() ?? '',
        verificationNote: settings.verificationNote,
    });
    const [saving, setSaving] = useState(false);
    useEffect(() => {
        setForm({
            subscriptionsEnabled: settings.subscriptionsEnabled,
            upiAutopayEnabled: settings.upiAutopayEnabled,
            upiMaxDebitRupees: settings.upiMaxDebitRupees?.toString() ?? '',
            verificationNote: settings.verificationNote,
        });
    }, [settings]);

    const save = async () => {
        setSaving(true);
        try {
            const saved = await adminInstalmentService.saveSettings({
                subscriptionsEnabled: form.subscriptionsEnabled,
                upiAutopayEnabled: form.upiAutopayEnabled,
                upiMaxDebitRupees: form.upiMaxDebitRupees.trim() ? Number(form.upiMaxDebitRupees) : null,
                verificationNote: form.verificationNote,
            });
            onSaved(saved);
            toast.success('Recurring payment settings saved');
        } catch (err) {
            toast.error(apiErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    return (
        <section className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm" aria-labelledby="acct-heading">
            <div className="flex items-start gap-3">
                <span className="flex w-9 h-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
                    <ShieldCheck className="w-4.5 h-4.5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                    <h2 id="acct-heading" className="font-bold text-gray-900 dark:text-white">Razorpay account eligibility</h2>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                        Turn these on only after confirming in your Razorpay Dashboard (or with Razorpay support) that Subscriptions and UPI Autopay are activated.
                        Razorpay publishes different UPI Autopay limits (₹15,000 by default and higher for some business categories), so enter the per-debit limit confirmed for <em>your</em> account.
                    </p>
                </div>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Toggle label="Razorpay Subscriptions activated" checked={form.subscriptionsEnabled} onChange={v => setForm(f => ({ ...f, subscriptionsEnabled: v, upiAutopayEnabled: v ? f.upiAutopayEnabled : false }))} />
                <Toggle label="UPI Autopay activated" checked={form.upiAutopayEnabled} disabled={!form.subscriptionsEnabled} onChange={v => setForm(f => ({ ...f, upiAutopayEnabled: v }))} />
                <label className="text-sm">
                    <span className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Max UPI Autopay debit (₹, verified)</span>
                    <input
                        inputMode="numeric"
                        value={form.upiMaxDebitRupees}
                        onChange={e => setForm(f => ({ ...f, upiMaxDebitRupees: e.target.value.replace(/[^0-9]/g, '') }))}
                        placeholder="e.g. 15000"
                        className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                </label>
                <label className="text-sm">
                    <span className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Verification note</span>
                    <input
                        value={form.verificationNote}
                        maxLength={500}
                        onChange={e => setForm(f => ({ ...f, verificationNote: e.target.value }))}
                        placeholder="Where/when the limit was confirmed"
                        className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                </label>
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    {settings.updatedAt ? `Last changed ${new Date(settings.updatedAt).toLocaleString('en-IN')}` : 'Not configured yet — instalments are not offered.'}
                </p>
                <button type="button" onClick={save} disabled={saving} className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60">
                    {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />} Save
                </button>
            </div>
        </section>
    );
}

export function Toggle({ label, checked, onChange, disabled, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; hint?: string }) {
    return (
        <label className={`flex items-start gap-3 text-sm ${disabled ? 'opacity-50' : 'cursor-pointer'}`}>
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                disabled={disabled}
                onClick={() => onChange(!checked)}
                className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${checked ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'}`}
            >
                <span className={`inline-block h-4 w-4 translate-y-0.5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4.5' : 'translate-x-0.5'}`} />
            </button>
            <span>
                <span className="font-medium text-gray-900 dark:text-white">{label}</span>
                {hint && <span className="block text-xs text-gray-500 dark:text-gray-400">{hint}</span>}
            </span>
        </label>
    );
}
