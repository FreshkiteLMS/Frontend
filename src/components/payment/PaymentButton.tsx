'use client';

import Link from 'next/link';
import { checkoutHref } from '@/lib/checkout';

interface PaymentButtonProps {
    /** Course id, bundle id or the Master Subscription id. */
    itemId: string;
    className?: string;
    label?: string;
}

/**
 * The buy button. It only opens the checkout page, which loads the price and
 * payment options itself and takes the student through Razorpay.
 */
export default function PaymentButton({ itemId, className, label }: PaymentButtonProps) {
    return (
        <Link
            href={checkoutHref(itemId)}
            // Buy buttons sit inside clickable cards.
            onClick={e => e.stopPropagation()}
            className={className ?? 'bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2.5 px-6 rounded-xl shadow-lg shadow-indigo-600/20 transition-all min-w-[120px] flex items-center justify-center gap-2'}
        >
            {label ?? 'Buy Now'}
        </Link>
    );
}
