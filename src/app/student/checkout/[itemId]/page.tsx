"use client";

import { useParams } from 'next/navigation';
import { CheckoutPage } from '@/components/checkout/checkout-page';

export default function StudentCheckoutPage() {
    const { itemId } = useParams<{ itemId: string }>();
    return <CheckoutPage itemId={decodeURIComponent(itemId)} />;
}
