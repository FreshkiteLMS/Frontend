import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { MyAccess } from '@/types/student';
import type { Catalog, CatalogCourse } from '@/types/catalog';
import type { InstalmentOption, InstalmentSubscription } from '@/services/api/instalment.api';
import { formatPaise, previewDiscount } from '@/lib/money';

const auth = vi.hoisted(() => ({ user: null as null | { id: string; role: string; name: string; email: string } }));
const api = vi.hoisted(() => ({
    getMyAccess: vi.fn(), getCatalog: vi.fn(),
    createOrder: vi.fn(), verifyPayment: vi.fn(),
    validate: vi.fn(),
    options: vi.fn(), start: vi.fn(), verify: vi.fn(), mine: vi.fn(),
    replace: vi.fn(), open: vi.fn(),
}));

vi.mock('@/hooks/use-auth', () => ({ useAuth: () => ({ user: auth.user, isLoading: false }) }));
vi.mock('@/services/api/student.api', () => ({ studentService: { getMyAccess: api.getMyAccess } }));
vi.mock('@/services/api/catalog.api', () => ({ catalogService: { getCatalog: api.getCatalog } }));
vi.mock('@/services/api/payment.api', () => ({ paymentService: { createOrder: api.createOrder, verifyPayment: api.verifyPayment } }));
vi.mock('@/services/api/discount.api', async (orig) => ({
    ...(await orig<typeof import('@/services/api/discount.api')>()),
    discountService: { validate: api.validate },
}));
vi.mock('@/services/api/instalment.api', async (orig) => ({
    ...(await orig<typeof import('@/services/api/instalment.api')>()),
    instalmentService: { options: api.options, start: api.start, verify: api.verify, mine: api.mine },
}));
vi.mock('@/hooks/useRazorpay', () => ({ useRazorpay: () => ({ displayRazorpay: api.open, isLoaded: true }) }));
vi.mock('@/components/layout/selling-navbar', () => ({ SellingNavbar: () => null }));
vi.mock('next/navigation', () => {
    const router = { push: vi.fn(), replace: (...a: unknown[]) => api.replace(...a) };
    return { useRouter: () => router };
});
vi.mock('react-hot-toast', () => ({ default: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

import { __resetCatalogStore } from '@/hooks/use-catalog';
import { CheckoutPage } from '../checkout-page';

const course: CatalogCourse = {
    id: 'uuid-java', _id: 'oid-java', title: 'Java Basics', description: 'Start with Java', category: 'web_development', difficulty: 'beginner',
    templateType: 'structured-course', kind: 'structured', price: 5000, thumbnailUrl: null, estimatedHours: null, tags: [],
    counts: { modules: 2, lessons: 5, unit: 'lessons', audioQuestions: 0, assignments: 0 }, bundleIds: ['bundle-1'], createdAt: null, updatedAt: null,
};
const catalog: Catalog = {
    courses: [course],
    bundles: [{ id: 'bundle-1', name: 'Java Full Stack', description: 'Front to back', imageUrl: null, price: 30000, courseIds: [course.id], courseCount: 1, totals: { modules: 2, lessons: 5 }, combinedPrice: 30000, savings: 0, savingsPercent: 0, createdAt: null }],
    categories: [],
    stats: { courses: 1, bundles: 1, modules: 2, lessons: 5, problems: 12, aptitudeQuestions: 0, audioQuestions: 0, assignments: 0, students: 1, categories: 1 },
    allAccess: { price: 90000, currency: 'INR', courseCount: 1 },
    currency: 'INR',
    generatedAt: '2026-12-01T00:00:00Z',
};

const access = (over: Partial<MyAccess> = {}): MyAccess => ({ fullAccess: false, bundleIds: [], courses: [], grants: [], ...over });
const noPlan: InstalmentOption = { available: false, reason: 'Instalments are not offered for this product.', plan: null };
const plan = (over: Partial<NonNullable<InstalmentOption['plan']>> = {}): NonNullable<InstalmentOption['plan']> => ({
    productName: 'Java Full Stack', pricing: { originalAmount: 3_000_000, discountAmount: 0, finalAmount: 3_000_000 }, couponCode: null,
    currency: 'INR', total: 3_000_000, instalmentAmount: 500_000, instalmentCount: 6, firstChargeAmount: 500_000, upfrontAmount: 0,
    roundingAdjustment: 0, maxDebit: 500_000, period: 'monthly', interval: 1, frequencyLabel: 'Monthly', graceDays: 7,
    methods: { upiAutopay: true, otherMandates: false }, upiNotice: null, ...over,
});
const quote = {
    valid: true as const,
    coupon: { code: 'JAVA20', name: 'Java 20', description: '', discountType: 'percentage' as const, value: 20, expiresAt: null },
    product: { type: 'BUNDLE', id: 'bundle-1', name: 'Java Full Stack' },
    currency: 'INR', originalAmount: 3_000_000, discountAmount: 600_000, finalAmount: 2_400_000,
};
const apiError = (status: number, code: string, message: string) => ({ response: { status, data: { error: { code, message } } } });

/** What the page handed to Razorpay, so a test can act as the payment window. */
const razorpay = () => api.open.mock.calls[api.open.mock.calls.length - 1] as [any, (d: string) => void];
const response = { razorpay_order_id: 'order_1', razorpay_payment_id: 'pay_1', razorpay_signature: 'sig' };

let seq = 0;
const signIn = (role = 'student') => { auth.user = { id: `buyer-${++seq}`, role, name: 'S', email: 's@x.dev' }; };

beforeEach(() => {
    vi.resetAllMocks();
    window.sessionStorage.clear();
    __resetCatalogStore();
    signIn();
    api.getCatalog.mockResolvedValue(catalog);
    api.getMyAccess.mockResolvedValue(access());
    api.options.mockResolvedValue(noPlan);
    api.mine.mockResolvedValue([]);
    api.open.mockResolvedValue(true);
    api.createOrder.mockResolvedValue({ orderId: 'order_1', amount: 3_000_000, currency: 'INR', keyId: 'rzp_test' });
    api.verifyPayment.mockResolvedValue({});
});
afterEach(cleanup);

const proceed = () => screen.findByRole('button', { name: /Proceed to Payment/ }) as Promise<HTMLButtonElement>;
const payable = () => screen.getByTestId('payable-today').textContent;

describe('money helpers', () => {
    test('formats paise as rupees and previews discounts like the server', () => {
        expect(formatPaise(400000)).toBe('₹4,000');
        expect(formatPaise(123456)).toBe('₹1,234.56');
        expect(previewDiscount('percentage', 20, 500000)).toEqual({ discount: 100000, final: 400000, belowMinimum: false });
        expect(previewDiscount('fixed', 500, 300000)).toEqual({ discount: 50000, final: 250000, belowMinimum: false });
        expect(previewDiscount('fixed', 3000, 300000).belowMinimum).toBe(true);
    });
});

describe('Checkout page', () => {
    test.each([
        ['master-subscription', 'All-in-One Master Subscription', '₹90,000'],
        ['bundle-1', 'Java Full Stack', '₹30,000'],
        ['uuid-java', 'Java Basics', '₹5,000'],
        ['oid-java', 'Java Basics', '₹5,000'], // older cards link by database id
    ])('prices %s from the catalog', async (itemId, name, price) => {
        render(<CheckoutPage itemId={itemId} />);
        expect(await screen.findByRole('heading', { name })).toBeTruthy();
        await proceed();
        expect(payable()).toBe(price);
        expect(screen.getByRole('radio', { name: /Pay in full/ }).getAttribute('aria-checked')).toBe('true');
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    test('full payment: orders the product, verifies on the server, then goes to the dashboard', async () => {
        render(<CheckoutPage itemId="bundle-1" />);
        fireEvent.click(await proceed());
        await waitFor(() => expect(api.open).toHaveBeenCalled());
        expect(api.createOrder).toHaveBeenCalledWith(expect.objectContaining({ notes: { itemType: 'bundle', itemId: 'bundle-1' }, couponCode: undefined }));
        expect(razorpay()[0].order_id).toBe('order_1');
        expect(api.verifyPayment).not.toHaveBeenCalled();
        razorpay()[0].handler(response);
        await waitFor(() => expect(api.replace).toHaveBeenCalledWith('/student?success=true'));
        expect(api.verifyPayment).toHaveBeenCalledWith(response);
        expect(window.sessionStorage.length).toBe(0);
    });

    test('a double click starts only one payment', async () => {
        render(<CheckoutPage itemId="bundle-1" />);
        const button = await proceed();
        fireEvent.click(button);
        fireEvent.click(button);
        await waitFor(() => expect(api.open).toHaveBeenCalled());
        expect(api.createOrder).toHaveBeenCalledTimes(1);
        expect((screen.getByRole('button', { name: /Complete payment in Razorpay/ }) as HTMLButtonElement).disabled).toBe(true);
    });

    test('closing Razorpay or a failed payment returns to checkout and grants nothing', async () => {
        render(<CheckoutPage itemId="bundle-1" />);
        fireEvent.click(await proceed());
        await waitFor(() => expect(api.open).toHaveBeenCalled());
        razorpay()[0].modal.ondismiss();
        expect(await screen.findByText(/Payment window closed/)).toBeTruthy();

        fireEvent.click(await proceed());
        await waitFor(() => expect(api.open).toHaveBeenCalledTimes(2));
        razorpay()[1]('Insufficient balance');
        razorpay()[0].modal.ondismiss();
        expect((await screen.findByRole('alert')).textContent).toContain('Insufficient balance');
        expect((await proceed()).disabled).toBe(false);
        expect(api.verifyPayment).not.toHaveBeenCalled();
    });

    test('Razorpay failing to load is reported and the button works again', async () => {
        api.open.mockResolvedValue(false);
        render(<CheckoutPage itemId="bundle-1" />);
        fireEvent.click(await proceed());
        expect((await screen.findByRole('alert')).textContent).toContain('could not load');
        expect((await proceed()).disabled).toBe(false);
    });

    test('delayed verification survives a refresh and never offers to pay again', async () => {
        api.verifyPayment.mockRejectedValue({ message: 'Network Error' });
        const first = render(<CheckoutPage itemId="bundle-1" />);
        fireEvent.click(await proceed());
        await waitFor(() => expect(api.open).toHaveBeenCalled());
        razorpay()[0].handler(response);
        expect(await screen.findByText('Your payment is still being confirmed')).toBeTruthy();
        expect(screen.queryByRole('button', { name: /Proceed to Payment/ })).toBeNull();

        first.unmount(); // refresh
        api.verifyPayment.mockResolvedValue({});
        render(<CheckoutPage itemId="bundle-1" />);
        await waitFor(() => expect(api.replace).toHaveBeenCalledWith('/student?success=true'));
        expect(api.verifyPayment).toHaveBeenLastCalledWith(response);
        expect(api.createOrder).toHaveBeenCalledTimes(1);
    });

    test('a refused verification shows the payment reference and allows returning', async () => {
        api.verifyPayment.mockRejectedValue(apiError(400, 'BAD_REQUEST', 'This payment does not match the order.'));
        render(<CheckoutPage itemId="bundle-1" />);
        fireEvent.click(await proceed());
        await waitFor(() => expect(api.open).toHaveBeenCalled());
        razorpay()[0].handler(response);
        expect(await screen.findByText('pay_1')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Return to checkout' }));
        expect(await proceed()).toBeTruthy();
    });

    test('instalments: server schedule, live summary and explicit consent', async () => {
        api.options.mockResolvedValue({ available: true, reason: null, plan: plan() });
        api.start.mockResolvedValue({ subscription: { id: 'sub-1', totalCount: 6 }, razorpaySubscriptionId: 'sub_rzp', keyId: 'rzp_test', methods: { upiAutopay: true, otherMandates: false }, reused: false });
        api.verify.mockResolvedValue({ processing: false });
        render(<CheckoutPage itemId="bundle-1" />);
        fireEvent.click(await screen.findByRole('radio', { name: /Monthly instalments/ }));
        expect(payable()).toBe('₹5,000');
        expect(screen.getByText('₹25,000')).toBeTruthy(); // remaining after today
        expect(screen.getByText(/Then 5 × monthly/)).toBeTruthy();
        expect(screen.getByText(/not a bank EMI/)).toBeTruthy();
        const button = await proceed();
        expect(button.disabled).toBe(true);
        fireEvent.click(screen.getByRole('checkbox'));
        expect(button.disabled).toBe(false);
        fireEvent.click(button);
        await waitFor(() => expect(api.open).toHaveBeenCalled());
        expect(api.start).toHaveBeenCalledWith('bundle-1', undefined);
        expect(api.createOrder).not.toHaveBeenCalled();
        expect(razorpay()[0].subscription_id).toBe('sub_rzp');
        razorpay()[0].handler({ razorpay_payment_id: 'pay_s', razorpay_subscription_id: 'sub_rzp', razorpay_signature: 'sig' });
        await waitFor(() => expect(api.replace).toHaveBeenCalledWith('/student/payments?subscription=sub-1'));
        expect(api.verify).toHaveBeenCalledWith(expect.objectContaining({ subscriptionId: 'sub-1', razorpay_payment_id: 'pay_s' }));
    });

    test('unavailable instalments are explained, and an alternative mandate is named', async () => {
        api.options.mockResolvedValue({ available: false, reason: 'A single debit is above the UPI Autopay limit.', plan: plan() });
        const first = render(<CheckoutPage itemId="bundle-1" />);
        const radio = await screen.findByRole('radio', { name: /Monthly instalments/ }) as HTMLButtonElement;
        expect(radio.disabled).toBe(true);
        expect(screen.getByText(/above the UPI Autopay limit/)).toBeTruthy();

        first.unmount();
        api.options.mockResolvedValue({ available: true, reason: null, plan: plan({ methods: { upiAutopay: false, otherMandates: true }, upiNotice: 'Authorise with a card or bank e-mandate instead.' }) });
        render(<CheckoutPage itemId="bundle-1" />);
        fireEvent.click(await screen.findByRole('radio', { name: /Monthly instalments/ }));
        expect(screen.getByText(/card or bank e-mandate instead/)).toBeTruthy();
        expect(screen.getByText(/mandate on your card or bank account/)).toBeTruthy();
    });

    test('coupon: server quote updates the summary, is sent by code only, and survives a refresh', async () => {
        api.validate.mockResolvedValue(quote);
        api.createOrder.mockResolvedValue({ orderId: 'order_1', amount: 2_400_000, currency: 'INR' });
        const first = render(<CheckoutPage itemId="bundle-1" />);
        await proceed();
        fireEvent.change(screen.getByRole('textbox', { name: 'Coupon code' }), { target: { value: 'java20' } });
        fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
        await waitFor(() => expect(payable()).toBe('₹24,000'));
        expect(api.validate).toHaveBeenCalledWith('JAVA20', 'bundle-1');
        expect(screen.getByText(/You save ₹6,000/)).toBeTruthy();

        first.unmount();
        render(<CheckoutPage itemId="bundle-1" />);
        await waitFor(() => expect(payable()).toBe('₹24,000'));
        fireEvent.click(await proceed());
        await waitFor(() => expect(api.createOrder).toHaveBeenCalledWith(expect.objectContaining({ couponCode: 'JAVA20' })));
    });

    test('an invalid coupon, or one that expires before paying, restores the full price', async () => {
        api.validate.mockResolvedValueOnce({ valid: false, reason: 'COUPON_OTHER_BUNDLE', message: 'This coupon is not valid for this bundle.' }).mockResolvedValue(quote);
        api.createOrder.mockRejectedValue(apiError(400, 'COUPON_EXPIRED', 'This coupon has expired.'));
        render(<CheckoutPage itemId="bundle-1" />);
        await proceed();
        const input = screen.getByRole('textbox', { name: 'Coupon code' });
        fireEvent.change(input, { target: { value: 'react10' } });
        fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
        expect((await screen.findByRole('alert')).textContent).toContain('not valid for this bundle');
        expect(payable()).toBe('₹30,000');
        fireEvent.change(input, { target: { value: 'java20' } });
        fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
        await waitFor(() => expect(payable()).toBe('₹24,000'));
        fireEvent.click(await proceed());
        await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('has expired'));
        expect(payable()).toBe('₹30,000');
    });

    test('already owned: no payment offered', async () => {
        api.getMyAccess.mockResolvedValue(access({ fullAccess: true }));
        render(<CheckoutPage itemId="master-subscription" />);
        expect(await screen.findByText('You already have access')).toBeTruthy();
        expect(screen.queryByRole('button', { name: /Proceed to Payment/ })).toBeNull();
    });

    test('a live instalment plan sends the student to Payments', async () => {
        api.mine.mockResolvedValue([{ id: 'sub-9', productType: 'ALL_IN_ONE', productId: 'ALL_IN_ONE', status: 'halted' } as InstalmentSubscription]);
        render(<CheckoutPage itemId="master-subscription" />);
        expect(await screen.findByText('You already have an instalment plan')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'View payments' }).getAttribute('href')).toBe('/student/payments?subscription=sub-9');
    });

    test('unknown or withdrawn products cannot be bought', async () => {
        render(<CheckoutPage itemId="bundle-gone" />);
        expect(await screen.findByText('This item isn’t available')).toBeTruthy();
        expect(api.createOrder).not.toHaveBeenCalled();
    });

    test('signed-out visitors are sent to log in and back; staff cannot buy', async () => {
        auth.user = null;
        const first = render(<CheckoutPage itemId="bundle-1" />);
        expect((await screen.findByRole('link', { name: 'Log in' })).getAttribute('href')).toBe('/login?next=%2Fstudent%2Fcheckout%2Fbundle-1');
        first.unmount();
        signIn('admin');
        render(<CheckoutPage itemId="bundle-1" />);
        expect(await screen.findByText('Purchases are for student accounts')).toBeTruthy();
    });
});
