"use client";

import { Suspense } from 'react';
import { Header } from '@/components/layout/header';
import { NewTicketForm } from '@/components/support/new-ticket-form';

export default function NewSupportTicketPage() {
    return (
        <>
            <Header />
            <main className="min-h-[calc(100vh-4rem)] bg-gray-50 dark:bg-gray-950">
                {/* Reads ?from= (the page the user was on). */}
                <Suspense fallback={null}>
                    <NewTicketForm />
                </Suspense>
            </main>
        </>
    );
}
