"use client";

import { Suspense } from 'react';
import { Header } from '@/components/layout/header';
import { SupportHome } from '@/components/support/support-home';

export default function SupportPage() {
    return (
        <>
            <Header />
            <main className="min-h-[calc(100vh-4rem)] bg-gray-50 dark:bg-gray-950">
                <Suspense fallback={null}>
                    <SupportHome />
                </Suspense>
            </main>
        </>
    );
}
