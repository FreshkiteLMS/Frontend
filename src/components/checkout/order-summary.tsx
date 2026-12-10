'use client';

import { useRef, useState } from 'react';
import { AlertCircle, BadgePercent, Check, Info, Loader2, Lock, ShieldCheck, X } from 'lucide-react';
import { apiErrorMessage, discountService } from '@/services/api/discount.api';
import { formatPaise } from '@/lib/money';
import type { Checkout } from './use-checkout';

/**
 * What the student is about to pay, with the coupon field and the pay button.
 * Coupon figures come from the server's quote, and the order is priced again on
 * the server when "Proceed to Payment" is pressed.
 */
export function OrderSummary({ checkout, productName, itemId, listPrice, currency }: {
    checkout: Checkout;
    productName: string;
    itemId: string;
    /** List price in paise. */
    listPrice: number;
    currency: string;
}) {
    const { coupon, option, phase, notice, mode } = checkout;
    const original = coupon?.originalAmount ?? listPrice;
    const discount = coupon?.discountAmount ?? 0;
    const total = coupon?.finalAmount ?? listPrice;
    const plan = mode === 'instalments' ? option?.plan ?? null : null;

    const working = phase !== 'idle';
    const needsConsent = !!plan && !checkout.consent;
    const disabled = working || needsConsent || (!!plan && checkout.optionLoading);
    const payNow = plan ? plan.firstChargeAmount : total;
    const finalTotal = plan ? plan.total : total;

    return (
        <section aria-labelledby="summary-heading" className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-6 shadow-sm space-y-5">
            <h2 id="summary-heading" className="text-base font-bold text-gray-900 dark:text-white">Order summary</h2>

            <CouponField checkout={checkout} itemId={itemId} currency={currency} disabled={working} />

            <dl className="space-y-2.5 text-sm border-t border-gray-100 dark:border-gray-800 pt-4">
                <Row label="Product" value={<span className="font-semibold text-right">{productName}</span>} />
                <Row label="Price" value={<span className={discount > 0 ? 'line-through text-gray-400' : ''}>{formatPaise(original, currency)}</span>} />
                {discount > 0 && (
                    <div className="flex items-center justify-between gap-4 text-emerald-700 dark:text-emerald-400 ui-fade-in">
                        <dt className="flex items-center gap-1.5">
                            <BadgePercent className="w-4 h-4" aria-hidden="true" /> Discount ({coupon?.coupon.code})
                        </dt>
                        <dd className="tabular-nums font-semibold">−{formatPaise(discount, currency)}</dd>
                    </div>
                )}
                <Row label="Payment plan" value={plan ? `${plan.instalmentCount} instalments` : 'Full payment'} />
                {plan && <Row label="Remaining after today" value={formatPaise(plan.total - plan.firstChargeAmount, currency)} />}
                <Row label="Total cost" value={formatPaise(finalTotal, currency)} />
                <div className="flex items-end justify-between gap-4 pt-3 border-t border-dashed border-gray-200 dark:border-gray-700">
                    <dt className="font-bold text-gray-900 dark:text-white">Payable today</dt>
                    <dd className="text-2xl font-black tabular-nums text-gray-900 dark:text-white" aria-live="polite" data-testid="payable-today">
                        {formatPaise(payNow, currency)}
                    </dd>
                </div>
            </dl>

            {notice && (
                <p
                    role={notice.tone === 'error' ? 'alert' : 'status'}
                    className={`flex items-start gap-2 rounded-xl px-3.5 py-3 text-xs font-medium ${notice.tone === 'error'
                        ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300'
                        : 'bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-200'}`}
                >
                    {notice.tone === 'error'
                        ? <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        : <Info className="w-4 h-4 shrink-0" aria-hidden="true" />}
                    {notice.text}
                </p>
            )}

            <div className="space-y-2.5">
                <button
                    type="button"
                    onClick={checkout.pay}
                    disabled={disabled}
                    className="w-full inline-flex items-center justify-center gap-2 h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-[15px] shadow-lg shadow-blue-600/20 transition-colors disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900"
                >
                    {working ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Lock className="w-4 h-4" aria-hidden="true" />}
                    {phase === 'starting' ? 'Preparing secure payment…' : phase === 'paying' ? 'Complete payment in Razorpay…' : 'Proceed to Payment'}
                </button>
                {needsConsent && (
                    <p className="text-center text-xs text-gray-600 dark:text-gray-400">Tick the authorisation box to continue.</p>
                )}
                <p className="flex items-start justify-center gap-1.5 text-center text-[11px] text-gray-500 dark:text-gray-400">
                    <ShieldCheck className="w-3.5 h-3.5 mt-px shrink-0" aria-hidden="true" />
                    Payments are processed securely by Razorpay. Access is granted once our server verifies the payment.
                </p>
            </div>
        </section>
    );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div className="flex items-start justify-between gap-4">
            <dt className="text-gray-600 dark:text-gray-400 shrink-0">{label}</dt>
            <dd className="tabular-nums font-medium text-gray-900 dark:text-white min-w-0">{value}</dd>
        </div>
    );
}

function CouponField({ checkout, itemId, currency, disabled }: { checkout: Checkout; itemId: string; currency: string; disabled: boolean }) {
    const { coupon, couponError, setCoupon, setCouponError } = checkout;
    const [code, setCode] = useState('');
    const [checking, setChecking] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const apply = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = code.trim();
        if (!trimmed || checking || disabled) return;
        setChecking(true);
        setCouponError(null);
        try {
            const quote = await discountService.validate(trimmed, itemId);
            if (quote.valid) {
                setCoupon(quote);
                setCode('');
            } else {
                setCouponError(quote.message);
                inputRef.current?.focus();
            }
        } catch (err) {
            setCouponError(apiErrorMessage(err, 'Could not check this coupon. Please try again.'));
        } finally {
            setChecking(false);
        }
    };

    if (coupon) {
        return (
            <div className="flex items-center gap-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 px-3.5 py-3 ui-pop-in" role="status">
                <Check className="w-4 h-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                        <span className="font-mono tracking-wide">{coupon.coupon.code}</span> applied
                    </p>
                    <p className="text-xs text-emerald-700/90 dark:text-emerald-400/90">
                        {coupon.coupon.discountType === 'percentage' ? `${coupon.coupon.value}% off` : `${formatPaise(Math.round(coupon.coupon.value * 100), currency)} off`}
                        {' · '}You save {formatPaise(coupon.discountAmount, currency)}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => { setCoupon(null); setCouponError(null); }}
                    disabled={disabled}
                    className="shrink-0 inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 disabled:opacity-50"
                >
                    <X className="w-3.5 h-3.5" aria-hidden="true" /> Remove
                </button>
            </div>
        );
    }

    return (
        <form onSubmit={apply} className="space-y-1.5" noValidate>
            <label htmlFor="checkout-coupon" className="block text-xs font-semibold text-gray-600 dark:text-gray-400">Coupon code</label>
            <div className="flex gap-2">
                <input
                    id="checkout-coupon"
                    ref={inputRef}
                    value={code}
                    onChange={e => { setCode(e.target.value.toUpperCase()); if (couponError) setCouponError(null); }}
                    placeholder="Enter code"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    maxLength={32}
                    aria-invalid={!!couponError}
                    aria-describedby={couponError ? 'checkout-coupon-error' : undefined}
                    className={`min-w-0 flex-1 rounded-xl border bg-white dark:bg-gray-800 px-3.5 py-2.5 text-sm font-mono tracking-wide text-gray-900 dark:text-white placeholder:font-sans placeholder:tracking-normal placeholder:text-gray-400 outline-none transition focus:ring-2 ${couponError ? 'border-red-300 dark:border-red-700 focus:ring-red-500/40' : 'border-gray-200 dark:border-gray-700 focus:ring-blue-500/40 focus:border-blue-500'}`}
                />
                <button
                    type="submit"
                    disabled={!code.trim() || checking || disabled}
                    className="shrink-0 inline-flex items-center justify-center min-w-[76px] rounded-xl border border-gray-300 dark:border-gray-700 px-4 text-sm font-bold text-gray-800 dark:text-gray-200 hover:border-blue-500 hover:text-blue-700 dark:hover:text-blue-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    {checking ? <Loader2 className="w-4 h-4 animate-spin" aria-label="Checking coupon" /> : 'Apply'}
                </button>
            </div>
            {couponError && (
                <p id="checkout-coupon-error" role="alert" className="flex items-start gap-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                    <X className="w-3.5 h-3.5 mt-px shrink-0" aria-hidden="true" /> {couponError}
                </p>
            )}
        </form>
    );
}
