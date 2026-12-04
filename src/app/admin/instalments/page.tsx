"use client";

import { Suspense } from 'react';
import { Header } from '@/components/layout/header';
import { InstalmentManager } from '@/components/admin/instalments/instalment-manager';

export default function AdminInstalmentsPage() {
    return (
        <>
            <Header />
            {/* Reads ?product=TYPE:id deep links from the course, bundle and Master plan screens. */}
            <Suspense fallback={<div className="text-center py-12 text-gray-500">Loading…</div>}>
                <InstalmentManager />
            </Suspense>
        </>
    );
}
