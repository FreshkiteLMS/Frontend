"use client";

import { use } from 'react';
import { Header } from '@/components/layout/header';
import { UserTicketDetailView } from '@/components/support/user-ticket-detail';

export default function SupportTicketPage({ params }: { params: Promise<{ ticketId: string }> }) {
    const { ticketId } = use(params);
    return (
        <>
            <Header />
            <main className="min-h-[calc(100vh-4rem)] bg-gray-50 dark:bg-gray-950">
                <UserTicketDetailView ticketId={decodeURIComponent(ticketId)} />
            </main>
        </>
    );
}
