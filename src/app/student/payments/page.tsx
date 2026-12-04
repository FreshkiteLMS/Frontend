"use client";

import { Suspense } from 'react';
import { Header } from '@/components/layout/header';
import { InstalmentPaymentsPage } from '@/components/students/instalment-payments-page';

export default function StudentPaymentsPage() {
    return (
        <>
            <Header />
            {/* Reads ?subscription= after checkout. */}
            <Suspense fallback={<div className="text-center py-12 text-gray-500">Loading…</div>}>
                <InstalmentPaymentsPage />
            </Suspense>
        </>
    );
}
