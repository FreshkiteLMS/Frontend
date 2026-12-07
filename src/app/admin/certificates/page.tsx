"use client";

import { Suspense } from 'react';
import { Header } from '@/components/layout/header';
import { CertificateAdmin } from '@/components/certificates/admin/certificate-admin';

export default function AdminCertificatesPage() {
    return (
        <>
            <Header />
            {/* Reads ?tab=, ?job= and ?certificate= deep links. */}
            <Suspense fallback={<div className="text-center py-12 text-gray-500">Loading…</div>}>
                <CertificateAdmin />
            </Suspense>
        </>
    );
}
