'use client';

import { useState } from 'react';
import { loadRazorpayScript } from '../lib/razorpay';
import toast from 'react-hot-toast';

export interface RazorpayResponse {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
}

/** Checkout response for a subscription (UPI Autopay / recurring mandate). */
export interface RazorpaySubscriptionResponse {
    razorpay_payment_id: string;
    razorpay_subscription_id: string;
    razorpay_signature: string;
}

interface RazorpayOptions {
    key: string;
    /** One-time orders only; a subscription's amount comes from its plan. */
    amount?: number;
    currency?: string;
    name: string;
    description?: string;
    image?: string;
    /** One-time order checkout. */
    order_id?: string;
    /** Subscription checkout (mandate authorisation + first charge). */
    subscription_id?: string;
    /** Checkout display config, e.g. hide payment methods a plan doesn't allow. */
    config?: Record<string, unknown>;
    handler: (response: any) => void;
    prefill?: {
        name?: string;
        email?: string;
        contact?: string;
    };
    notes?: Record<string, string>;
    theme?: {
        color?: string;
    };
    modal?: {
        /** The student closed Razorpay without paying. */
        ondismiss?: () => void;
    };
}

export const useRazorpay = () => {
    const [isLoaded, setIsLoaded] = useState(false);

    /** Resolves false when Razorpay couldn't be loaded, so nothing opened. */
    const displayRazorpay = async (options: RazorpayOptions, onFailed?: (description: string) => void) => {
        const res = await loadRazorpayScript();

        if (!res) {
            toast.error('Payment service failed to load. Please check your connection and try again.');
            return false;
        }

        setIsLoaded(true);

        const rzp = new (window as any).Razorpay(options);

        rzp.on('payment.failed', function (response: any) {
            // This is triggered when payment is failed due to incorrect OTP, insufficient balance, etc.
            const error = response.error;
            console.error('Payment failed:', {
                code: error.code,
                description: error.description,
                source: error.source,
                step: error.step,
                reason: error.reason,
                order_id: error.metadata?.order_id,
                payment_id: error.metadata?.payment_id
            });
            toast.error(`Payment failed: ${error.description || 'Please try again.'}`);
            onFailed?.(error.description || 'Payment failed');
        });

        rzp.open();
        return true;
    };

    return { displayRazorpay, isLoaded };
};
