import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';

vi.mock('@/services/api/discount.api', async (orig) => ({
    ...(await orig<typeof import('@/services/api/discount.api')>()),
    discountService: { validate: vi.fn() },
}));

import { CheckoutModal, type PaymentMode } from '../CheckoutModal';
import type { InstalmentOption } from '@/services/api/instalment.api';

afterEach(() => cleanup());

const plan = (over: Partial<NonNullable<InstalmentOption['plan']>> = {}): NonNullable<InstalmentOption['plan']> => ({
    productName: 'Full Stack Program',
    pricing: { originalAmount: 3_000_000, discountAmount: 0, finalAmount: 3_000_000 },
    couponCode: null,
    currency: 'INR',
    total: 3_000_000,
    instalmentAmount: 500_000,
    instalmentCount: 6,
    firstChargeAmount: 500_000,
    upfrontAmount: 0,
    roundingAdjustment: 0,
    maxDebit: 500_000,
    period: 'monthly',
    interval: 1,
    frequencyLabel: 'Monthly',
    graceDays: 7,
    methods: { upiAutopay: true, otherMandates: false },
    upiNotice: null,
    ...over,
});

function Harness({ option, onPay = () => undefined }: { option: InstalmentOption; onPay?: () => void }) {
    const [mode, setMode] = useState<PaymentMode>('full');
    const [consent, setConsent] = useState(false);
    return (
        <CheckoutModal
            open
            onClose={() => undefined}
            productName="Full Stack Program"
            itemId="course-1"
            listPrice={3_000_000}
            currency="INR"
            applied={null}
            onApplied={() => undefined}
            paying={false}
            couponError={null}
            onCouponError={() => undefined}
            onPay={onPay}
            instalments={{ loading: false, option, mode, onModeChange: setMode, consent, onConsentChange: setConsent }}
        />
    );
}

describe('CheckoutModal — UPI Autopay instalments', () => {
    test('offers both options, defaulting to full payment', () => {
        render(<Harness option={{ available: true, reason: null, plan: plan() }} />);
        expect(screen.getByRole('radio', { name: /Pay in full/ })).toHaveProperty('ariaChecked', 'true');
        expect(screen.getByRole('radio', { name: /UPI Autopay \/ Monthly Instalments/ })).toBeTruthy();
        expect(screen.getByRole('button', { name: /Pay ₹30,000/ })).toBeTruthy();
    });

    test('shows the server schedule and requires explicit consent before authorising', () => {
        const onPay = vi.fn();
        render(<Harness option={{ available: true, reason: null, plan: plan() }} onPay={onPay} />);
        fireEvent.click(screen.getByRole('radio', { name: /UPI Autopay/ }));
        expect(screen.getByText(/Then 5 × monthly/)).toBeTruthy();
        expect(screen.getByText(/Total over 6 payments/)).toBeTruthy();
        expect(screen.getByText(/not a bank EMI/)).toBeTruthy();
        const pay = screen.getByRole('button', { name: /Authorise UPI Autopay · pay ₹5,000 now/ }) as HTMLButtonElement;
        expect(pay.disabled).toBe(true);
        fireEvent.click(pay);
        expect(onPay).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole('checkbox'));
        expect(pay.disabled).toBe(false);
        fireEvent.click(pay);
        expect(onPay).toHaveBeenCalledTimes(1);
    });

    test('explains why instalments are unavailable instead of offering them', () => {
        render(<Harness option={{ available: false, reason: 'A single debit of ₹20,000 is above the UPI Autopay limit of ₹15,000. You can pay the full amount instead.', plan: plan({ instalmentAmount: 2_000_000 }) }} />);
        const radio = screen.getByRole('radio', { name: /UPI Autopay/ }) as HTMLButtonElement;
        expect(radio.disabled).toBe(true);
        expect(screen.getByText(/above the UPI Autopay limit of ₹15,000/)).toBeTruthy();
    });

    test('names the alternative mandate when UPI Autopay is not possible but cards are allowed', () => {
        render(<Harness option={{ available: true, reason: null, plan: plan({ methods: { upiAutopay: false, otherMandates: true }, upiNotice: 'UPI Autopay is not available for this amount. You can authorise these instalments with a card or bank e-mandate instead.' }) }} />);
        fireEvent.click(screen.getByRole('radio', { name: /UPI Autopay/ }));
        expect(screen.getByText(/card or bank e-mandate instead/)).toBeTruthy();
        expect(screen.getByRole('button', { name: /Authorise Card \/ bank e-mandate/ })).toBeTruthy();
    });

    test('without an instalment plan the sheet is unchanged', () => {
        render(<Harness option={{ available: false, reason: 'Instalments are not offered for this product.', plan: null }} />);
        expect(screen.queryByRole('radiogroup')).toBeNull();
        expect(screen.getByRole('button', { name: /Pay ₹30,000/ })).toBeTruthy();
    });
});
