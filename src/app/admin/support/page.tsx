"use client";

import { Suspense } from 'react';
import { Header } from '@/components/layout/header';
import { SupportDesk } from '@/components/support/desk/support-desk';

export default function AdminSupportPage() {
    return (
        <>
            <Header />
            {/* Reads ?tab= deep links. */}
            <Suspense fallback={<div className="text-center py-12 text-gray-500">Loading…</div>}>
                <SupportDesk />
            </Suspense>
        </>
    );
}
