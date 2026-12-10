'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { env } from '@/config/env';
import { useRazorpay, type RazorpayResponse, type RazorpaySubscriptionResponse } from '@/hooks/useRazorpay';
import { refreshCourseAccess } from '@/hooks/use-course-access';
import { paymentService } from '@/services/api/payment.api';
import { instalmentService, type InstalmentOption } from '@/services/api/instalment.api';
import { apiErrorMessage, discountService, type CouponQuote } from '@/services/api/discount.api';
import { formatPaise, rupeesToPaise } from '@/lib/money';
import { pendingPaymentStore, savedCouponStore, type CheckoutProduct, type PendingPayment } from '@/lib/checkout';

export type AppliedCoupon = Extract<CouponQuote, { valid: true }>;
export type PaymentMode = 'full' | 'instalments';
/**
 * idle → starting (server creates the order) → paying (Razorpay open) →
 * verifying → done, or unconfirmed when the server couldn't confirm yet.
 */
export type CheckoutPhase = 'idle' | 'starting' | 'paying' | 'verifying' | 'unconfirmed' | 'done';
export interface CheckoutNotice { tone: 'info' | 'error'; text: string }

interface Buyer { id: string; name?: string; email?: string }

/**
 * Drives one checkout through the existing payment APIs. The server prices,
 * validates and verifies; this only sends WHAT is bought and the coupon code,
 * and never treats Razorpay's browser callback as proof of access.
 */
export function useCheckout(product: CheckoutProduct | null, itemId: string, buyer: Buyer, onUnavailable: () => void) {
    const router = useRouter();
    const { displayRazorpay } = useRazorpay();

    const [phase, setPhase] = useState<CheckoutPhase>('idle');
    const [notice, setNotice] = useState<CheckoutNotice | null>(null);
    const [pending, setPending] = useState<PendingPayment | null>(null);
    /** The server refused the verification outright (not just a delay). */
    const [rejected, setRejected] = useState(false);
    const [subscriptionBlocked, setSubscriptionBlocked] = useState(0);

    const [coupon, setCouponState] = useState<AppliedCoupon | null>(null);
    const [couponError, setCouponError] = useState<string | null>(null);

    const [option, setOption] = useState<InstalmentOption | null>(null);
    const [optionLoading, setOptionLoading] = useState(false);
    const [optionError, setOptionError] = useState(false);
    const [optionAttempt, setOptionAttempt] = useState(0);
    const [mode, setModeState] = useState<PaymentMode>('full');
    const [consent, setConsent] = useState(false);

    /** Set synchronously, so a double click can't start two payments before React re-renders. */
    const busy = useRef(false);
    const productId = product?.itemId ?? null;
    const couponCode = coupon?.coupon.code;

    const setCoupon = useCallback((next: AppliedCoupon | null) => {
        setCouponState(next);
        setConsent(false); // consent is for one specific schedule
        if (productId) savedCouponStore.set(buyer.id, productId, next?.coupon.code ?? null);
    }, [buyer.id, productId]);

    const setMode = useCallback((next: PaymentMode) => {
        setModeState(next);
        setConsent(false);
        setNotice(null);
    }, []);

    // After a refresh: put the coupon back (re-checked by the server).
    useEffect(() => {
        if (!productId) return;
        const code = savedCouponStore.get(buyer.id, productId);
        if (!code) return;
        let cancelled = false;
        discountService.validate(code, productId)
            .then(quote => {
                if (cancelled) return;
                if (quote.valid) setCouponState(quote);
                else savedCouponStore.set(buyer.id, productId, null);
            })
            .catch(() => undefined);
        return () => { cancelled = true; };
    }, [buyer.id, productId]);

    // Instalment plan for this product and coupon, priced by the server.
    useEffect(() => {
        if (!productId) return;
        let cancelled = false;
        setOptionLoading(true);
        setOptionError(false);
        instalmentService.options(productId, couponCode)
            .then(o => {
                if (cancelled) return;
                setOption(o);
                if (!o.available) setModeState('full');
            })
            .catch(() => {
                if (cancelled) return;
                setOption(null);
                setOptionError(true);
                setModeState('full');
            })
            .finally(() => { if (!cancelled) setOptionLoading(false); });
        return () => { cancelled = true; };
    }, [productId, couponCode, optionAttempt]);

    const release = () => { busy.current = false; setPhase('idle'); };

    const confirm = useCallback(async (record: PendingPayment, key: string) => {
        busy.current = true;
        setPending(record);
        setRejected(false);
        setNotice(null);
        setPhase('verifying');
        try {
            let destination = '/student?success=true';
            let processing = false;
            if (record.kind === 'order') {
                await paymentService.verifyPayment(record.body);
            } else {
                const result = await instalmentService.verify(record.body);
                processing = result.processing;
                destination = `/student/payments?subscription=${encodeURIComponent(record.body.subscriptionId)}`;
            }
            pendingPaymentStore.clear(buyer.id, key);
            savedCouponStore.set(buyer.id, key, null);
            setPhase('done');
            await refreshCourseAccess();
            if (record.kind === 'subscription') {
                if (processing) toast('Autopay authorised. We\'re waiting for Razorpay to confirm your first instalment — this usually takes a minute.', { icon: '⏳', duration: 7000 });
                else toast.success('Instalment plan active — you now have access.');
            }
            // replace: "back" must not return to a finished checkout.
            router.replace(destination);
        } catch (err: any) {
            const status = err?.response?.status;
            setRejected(status === 400 || status === 403 || status === 404);
            setNotice({ tone: 'error', text: apiErrorMessage(err, 'We could not reach the server to confirm this payment.') });
            setPhase('unconfirmed');
            busy.current = false;
        }
    }, [buyer.id, router]);

    // A payment made in this tab that wasn't confirmed before a refresh: confirm it, don't charge again.
    const resumed = useRef(false);
    useEffect(() => {
        if (resumed.current) return;
        resumed.current = true;
        const record = pendingPaymentStore.get(buyer.id, itemId);
        if (record) void confirm(record, itemId);
    }, [buyer.id, itemId, confirm]);

    const forgetPending = () => {
        pendingPaymentStore.clear(buyer.id, itemId);
        setPending(null);
        setNotice(null);
        release();
    };

    /** Closing Razorpay and payment errors shared by both payment types. */
    const razorpayCallbacks = () => {
        let paid = false;
        let failure: string | null = null;
        return {
            captured: (record: PendingPayment) => {
                paid = true;
                // Saved under the URL's id, which is what a refresh reads.
                pendingPaymentStore.set(buyer.id, itemId, record);
                void confirm(record, itemId);
            },
            failed: (description: string) => { failure = description; },
            dismissed: () => {
                if (paid) return;
                setConsent(false);
                setNotice(failure
                    ? { tone: 'error', text: `Payment failed: ${failure}. You can try again.` }
                    : { tone: 'info', text: 'Payment window closed before finishing. If money was debited, your access is added automatically — check before paying again.' });
                release();
            },
        };
    };

    const handleStartError = async (error: any, fallback: string) => {
        const code = error?.response?.data?.error?.code;
        release();
        // The server refuses to charge for something already owned.
        if (code === 'ALREADY_OWNED') {
            await refreshCourseAccess();
            setNotice({ tone: 'info', text: 'You already have access — no payment needed.' });
            return;
        }
        if (code === 'SUBSCRIPTION_EXISTS') {
            setSubscriptionBlocked(n => n + 1);
            setNotice({ tone: 'info', text: 'You already have an instalment plan for this. Manage it from Payments.' });
            return;
        }
        // The coupon stopped being valid between "Apply" and "Proceed".
        if (typeof code === 'string' && code.startsWith('COUPON_')) {
            setCoupon(null);
            setCouponError(apiErrorMessage(error));
            return;
        }
        if (error?.response?.status === 404) onUnavailable();
        setNotice({ tone: 'error', text: apiErrorMessage(error, fallback) });
    };

    const open = async (options: Parameters<typeof displayRazorpay>[0], onFailed: (d: string) => void) => {
        setPhase('paying');
        const opened = await displayRazorpay(options, onFailed);
        if (!opened) {
            release();
            setNotice({ tone: 'error', text: 'The payment service could not load. Nothing was charged — check your connection and try again.' });
        }
    };

    const prefill = { name: buyer.name || '', email: buyer.email || '', contact: '' };
    const instalmentsAvailable = !!option?.available && !!option.plan;
    const instalmentMode = mode === 'instalments' && instalmentsAvailable;

    const payInstalments = async (item: CheckoutProduct) => {
        try {
            const started = await instalmentService.start(item.itemId, couponCode);
            const { methods } = started;
            const hide: Array<{ method: string }> = [];
            if (!methods.upiAutopay) hide.push({ method: 'upi' });
            if (!methods.otherMandates) hide.push({ method: 'card' }, { method: 'emandate' }, { method: 'netbanking' });
            const rzp = razorpayCallbacks();
            await open({
                key: started.keyId || env.RAZORPAY_KEY_ID,
                subscription_id: started.razorpaySubscriptionId,
                name: 'Freshkite LMS',
                description: `${item.name.slice(0, 200)} · ${started.subscription.totalCount} instalments`,
                ...(hide.length ? { config: { display: { hide, preferences: { show_default_blocks: true } } } } : {}),
                // The server checks the signature against ITS stored subscription id
                // and fetches the payment from Razorpay.
                handler: (response: RazorpaySubscriptionResponse) => rzp.captured({
                    kind: 'subscription',
                    paymentId: response.razorpay_payment_id,
                    body: {
                        subscriptionId: started.subscription.id,
                        razorpay_payment_id: response.razorpay_payment_id,
                        razorpay_subscription_id: response.razorpay_subscription_id,
                        razorpay_signature: response.razorpay_signature,
                    },
                }),
                modal: { ondismiss: rzp.dismissed },
                prefill,
                theme: { color: '#2563eb' },
            }, rzp.failed);
        } catch (error) {
            await handleStartError(error, 'Could not start the instalment plan. Nothing was charged — please try again.');
        }
    };

    const payInFull = async (item: CheckoutProduct) => {
        try {
            // Only WHAT is bought and the coupon CODE matter; the server sets the amount.
            const expected = coupon?.finalAmount ?? rupeesToPaise(item.price);
            const order = await paymentService.createOrder({
                amount: expected,
                currency: 'INR',
                receipt: `rcpt_${item.itemId.slice(-10)}_${Date.now().toString().slice(-8)}`,
                notes: { itemType: item.kind === 'course' ? 'course' : 'bundle', itemId: item.itemId },
                couponCode,
            });
            if (order.amount !== expected) {
                toast(`The price was updated to ${formatPaise(order.amount, order.currency)}.`, { icon: 'ℹ️' });
            }
            const rzp = razorpayCallbacks();
            await open({
                key: order.keyId || env.RAZORPAY_KEY_ID,
                amount: order.amount,
                currency: order.currency,
                name: 'Freshkite LMS',
                description: item.name.slice(0, 250),
                order_id: order.orderId,
                handler: (response: RazorpayResponse) => rzp.captured({
                    kind: 'order',
                    paymentId: response.razorpay_payment_id,
                    body: {
                        razorpay_order_id: response.razorpay_order_id,
                        razorpay_payment_id: response.razorpay_payment_id,
                        razorpay_signature: response.razorpay_signature,
                    },
                }),
                modal: { ondismiss: rzp.dismissed },
                prefill,
                theme: { color: '#2563eb' },
            }, rzp.failed);
        } catch (error) {
            await handleStartError(error, 'Could not start the payment. Nothing was charged — please try again.');
        }
    };

    const pay = async () => {
        if (!product || busy.current) return;
        if (instalmentMode && (!consent || optionLoading)) return;
        busy.current = true;
        setNotice(null);
        setPhase('starting');
        if (instalmentMode) await payInstalments(product);
        else await payInFull(product);
    };

    return {
        phase,
        notice,
        pending,
        rejected,
        subscriptionBlocked,
        retryConfirm: () => { if (pending && !busy.current) void confirm(pending, itemId); },
        forgetPending,
        coupon,
        setCoupon,
        couponError,
        setCouponError,
        option,
        optionLoading,
        optionError,
        retryOption: () => setOptionAttempt(n => n + 1),
        mode: instalmentMode ? 'instalments' as const : 'full' as const,
        setMode,
        consent,
        setConsent,
        pay,
    };
}

export type Checkout = ReturnType<typeof useCheckout>;
