'use client';

import { CalendarClock, Info, RefreshCw } from 'lucide-react';
import { formatPaise } from '@/lib/money';
import type { Checkout } from './use-checkout';

/**
 * The ways to pay for this product. Every instalment figure comes from the
 * server; nothing is calculated here.
 */
export function PaymentOptions({ checkout, total, currency, locked }: {
    checkout: Checkout;
    /** What paying in full costs, in paise (after any coupon). */
    total: number;
    currency: string;
    locked: boolean;
}) {
    const { option, optionLoading, optionError, mode } = checkout;
    const plan = option?.plan ?? null;
    const available = !!option?.available && !!plan;
    const instalmentMode = mode === 'instalments';
    const upi = plan?.methods.upiAutopay;

    return (
        <section aria-labelledby="pay-mode-heading" className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-6 shadow-sm">
            <h2 id="pay-mode-heading" className="text-base font-bold text-gray-900 dark:text-white">Choose how to pay</h2>

            <div role="radiogroup" aria-label="Payment option" className="mt-4 grid gap-3">
                <OptionCard
                    checked={!instalmentMode}
                    onSelect={() => checkout.setMode('full')}
                    disabled={locked}
                    title="Pay in full"
                    amount={formatPaise(total, currency)}
                    detail="One payment today. No remaining instalments."
                />
                {plan && (
                    <OptionCard
                        checked={instalmentMode}
                        onSelect={() => checkout.setMode('instalments')}
                        disabled={locked || !available}
                        title={plan.period === 'monthly' && plan.interval === 1 ? 'Monthly instalments' : `${plan.frequencyLabel} instalments`}
                        amount={available ? formatPaise(plan.firstChargeAmount, currency) : undefined}
                        amountNote={available ? 'today' : undefined}
                        detail={available
                            ? `${plan.instalmentCount} automatic payments, ${formatPaise(plan.total, currency)} in total.`
                            : 'Not available for this purchase.'}
                    />
                )}
            </div>

            {optionLoading && !plan && (
                <div className="mt-3 h-20 rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse" role="status" aria-label="Checking instalment options" />
            )}
            {optionError && !optionLoading && (
                <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-gray-600 dark:text-gray-400" role="note">
                    <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> We couldn’t check for instalment plans.
                    <button type="button" onClick={checkout.retryOption} className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                        <RefreshCw className="w-3 h-3" aria-hidden="true" /> Try again
                    </button>
                </p>
            )}
            {plan && !available && option?.reason && (
                <p className="mt-3 flex items-start gap-1.5 text-xs text-gray-600 dark:text-gray-400" role="note">
                    <Info className="w-3.5 h-3.5 mt-px shrink-0" aria-hidden="true" /> {option.reason}
                </p>
            )}

            {instalmentMode && plan && (
                <div className="mt-4 rounded-xl border border-blue-100 dark:border-blue-900/50 bg-blue-50/60 dark:bg-blue-900/15 p-4 space-y-3 ui-fade-in" aria-live="polite">
                    {plan.upiNotice && (
                        <p className="flex items-start gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-300" role="note">
                            <Info className="w-3.5 h-3.5 mt-px shrink-0" aria-hidden="true" /> {plan.upiNotice}
                        </p>
                    )}
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Payment schedule</h3>
                    <ol className="space-y-1.5 text-sm" aria-label="Instalment schedule">
                        <ScheduleRow label={`Today — instalment 1${plan.upfrontAmount > 0 ? ' (includes upfront)' : ''}`} value={formatPaise(plan.firstChargeAmount, currency)} />
                        <ScheduleRow label={`Then ${plan.instalmentCount - 1} × ${plan.frequencyLabel.toLowerCase()}`} value={`${formatPaise(plan.instalmentAmount, currency)} each`} />
                        <li className="flex justify-between gap-4 pt-2 border-t border-dashed border-blue-200 dark:border-blue-800">
                            <span className="font-bold text-gray-900 dark:text-white">Total over {plan.instalmentCount} payments</span>
                            <span className="tabular-nums font-black text-gray-900 dark:text-white">{formatPaise(plan.total, currency)}</span>
                        </li>
                    </ol>
                    <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-400">
                        <li className="flex gap-1.5">
                            <CalendarClock className="w-3.5 h-3.5 mt-px shrink-0" aria-hidden="true" />
                            {upi
                                ? 'You will approve a UPI Autopay mandate in your UPI app with your UPI PIN.'
                                : 'You will authorise a recurring mandate on your card or bank account.'}
                            {' '}Later instalments are then debited automatically on schedule.
                        </li>
                        <li className="flex gap-1.5">
                            <Info className="w-3.5 h-3.5 mt-px shrink-0" aria-hidden="true" />
                            If a debit fails, Razorpay retries it; your access continues for {plan.graceDays} day{plan.graceDays === 1 ? '' : 's'} while it is unpaid. This is a recurring payment plan from us, not a bank EMI or loan.
                        </li>
                    </ul>
                    <label className="flex items-start gap-2.5 pt-1 text-sm text-gray-800 dark:text-gray-200 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={checkout.consent}
                            onChange={e => checkout.setConsent(e.target.checked)}
                            disabled={locked}
                            className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span>
                            I authorise {plan.instalmentCount} automatic payments totalling {formatPaise(plan.total, currency)} as shown above. I understand that cancelling later stops future payments but does not refund payments already made.
                        </span>
                    </label>
                </div>
            )}
        </section>
    );
}

function ScheduleRow({ label, value }: { label: string; value: string }) {
    return (
        <li className="flex justify-between gap-4">
            <span className="text-gray-700 dark:text-gray-300">{label}</span>
            <span className="tabular-nums font-semibold text-gray-900 dark:text-white whitespace-nowrap">{value}</span>
        </li>
    );
}

function OptionCard({ checked, onSelect, disabled, title, detail, amount, amountNote }: {
    checked: boolean;
    onSelect: () => void;
    disabled?: boolean;
    title: string;
    detail: string;
    amount?: string;
    amountNote?: string;
}) {
    return (
        <button
            type="button"
            role="radio"
            aria-checked={checked}
            disabled={disabled}
            onClick={onSelect}
            className={`flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900 disabled:cursor-not-allowed ${checked
                ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-900/20'
                : 'border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-700'} ${disabled && !checked ? 'opacity-60' : ''}`}
        >
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${checked ? 'border-blue-600' : 'border-gray-300 dark:border-gray-600'}`} aria-hidden="true">
                {checked && <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />}
            </span>
            <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-gray-900 dark:text-white">{title}</span>
                <span className="block text-xs text-gray-600 dark:text-gray-400">{detail}</span>
            </span>
            {amount && (
                <span className="shrink-0 text-right">
                    <span className="block text-base font-black tabular-nums text-gray-900 dark:text-white">{amount}</span>
                    {amountNote && <span className="block text-[11px] text-gray-500 dark:text-gray-400">{amountNote}</span>}
                </span>
            )}
        </button>
    );
}
