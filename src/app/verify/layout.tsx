import type { ReactNode } from 'react';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
    title: 'Verify a Certificate | Freshkite',
    description: 'Check that a Freshkite certificate is genuine by entering its certificate ID.',
    path: '/verify',
});

export default function VerifyLayout({ children }: { children: ReactNode }) {
    return children;
}
