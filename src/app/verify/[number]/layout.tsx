import type { Metadata } from 'next';
import type { ReactNode } from 'react';

// Opened from a certificate's QR code. It names a person, so it stays out of search results.
export const metadata: Metadata = {
    title: 'Certificate Verification | Freshkite',
    alternates: { canonical: null },
    robots: { index: false, follow: false },
};

export default function VerifyNumberLayout({ children }: { children: ReactNode }) {
    return children;
}
