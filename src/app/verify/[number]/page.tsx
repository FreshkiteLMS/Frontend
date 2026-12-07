"use client";

import { use } from 'react';
import { Header } from '@/components/layout/header';
import { VerifyCertificate } from '@/components/certificates/verify-certificate';

/** Public: the page a certificate's QR code opens. */
export default function VerifyCertificatePage({ params }: { params: Promise<{ number: string }> }) {
    const { number } = use(params);
    return (
        <>
            <Header />
            <main className="min-h-[calc(100vh-4rem)] bg-gray-50 dark:bg-gray-950">
                <VerifyCertificate number={decodeURIComponent(number)} />
            </main>
        </>
    );
}
