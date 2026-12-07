"use client";

import { Suspense } from 'react';
import { Header } from '@/components/layout/header';
import { MyCertificates } from '@/components/certificates/my-certificates';

export default function MyCertificatesPage() {
    return (
        <>
            <Header />
            <main className="min-h-[calc(100vh-4rem)] bg-gray-50 dark:bg-gray-950">
                {/* Reads ?open=<certificate id> from notifications. */}
                <Suspense fallback={null}>
                    <MyCertificates />
                </Suspense>
            </main>
        </>
    );
}
