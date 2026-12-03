import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const getMasterPlan = vi.fn();
const setMasterPlan = vi.fn();
vi.mock('@/services/api/pricing.api', () => ({ pricingService: { getMasterPlan: () => getMasterPlan(), setMasterPlan: (p: number) => setMasterPlan(p) } }));
vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }));

import { MasterPlanPriceCard, checkMasterPrice } from '../master-plan-price-card';

const base = { price: 60000, currency: 'INR', minPrice: 1, maxPrice: 10_000_000, updatedAt: '2026-12-01T10:00:00Z', updatedBy: null };

beforeEach(() => {
    getMasterPlan.mockResolvedValue(base);
    setMasterPlan.mockImplementation(async (price: number) => ({ ...base, price, updatedBy: { id: 'a', name: 'Asha' } }));
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('checkMasterPrice', () => {
    test.each([
        ['49999', 49999], ['49,999.5', 49999.5], ['1', 1],
    ])('accepts %s', (raw, price) => expect(checkMasterPrice(raw, 1, 10_000_000).price).toBe(price));
    test.each(['', 'abc', '0', '12.345', '-5', '20000000'])('rejects %p', (raw) => expect(checkMasterPrice(raw, 1, 10_000_000).error).toBeTruthy());
});

describe('MasterPlanPriceCard', () => {
    test('administrators change the price after confirming', async () => {
        render(<MasterPlanPriceCard canEdit />);
        fireEvent.click(await screen.findByRole('button', { name: /Change price/ }));
        const input = screen.getByLabelText('New price in rupees');
        fireEvent.change(input, { target: { value: '0' } });
        fireEvent.click(screen.getByRole('button', { name: 'Save price' }));
        expect(screen.getByRole('alert').textContent).toMatch(/at least/);
        expect(setMasterPlan).not.toHaveBeenCalled();

        fireEvent.change(input, { target: { value: '45000' } });
        fireEvent.click(screen.getByRole('button', { name: 'Save price' }));
        expect(await screen.findByText('Change the Master plan price?')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Change price' }));
        await waitFor(() => expect(setMasterPlan).toHaveBeenCalledWith(45000));
        expect(await screen.findByText(/Last changed by Asha/)).toBeTruthy();
    });

    test('others see the price read-only', async () => {
        render(<MasterPlanPriceCard canEdit={false} />);
        expect(await screen.findByText(/Only an administrator can change this/)).toBeTruthy();
        expect(screen.queryByRole('button', { name: /Change price/ })).toBeNull();
    });
});
