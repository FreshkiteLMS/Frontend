"use client";

import { use } from 'react';
import { Header } from '@/components/layout/header';
import { StaffTicketDetailView } from '@/components/support/desk/staff-ticket-detail';

export default function AdminSupportTicketPage({ params }: { params: Promise<{ ticketId: string }> }) {
    const { ticketId } = use(params);
    return (
        <>
            <Header />
            <StaffTicketDetailView ticketId={decodeURIComponent(ticketId)} />
        </>
    );
}
