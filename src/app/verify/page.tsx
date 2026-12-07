"use client";

import { Header } from '@/components/layout/header';
import { VerifyCertificate } from '@/components/certificates/verify-certificate';

/** Public: anyone can check a certificate ID, signed in or not. */
export default function VerifyPage() {
    return (
        <>
            <Header />
            <main className="min-h-[calc(100vh-4rem)] bg-gray-50 dark:bg-gray-950">
                <VerifyCertificate />
            </main>
        </>
    );
}
