import api from './axios';

/**
 * Instalments (UPI Autopay / recurring payments via Razorpay Subscriptions).
 * Every amount is integer paise and is computed by the server; the client
 * only names the product, an optional coupon code and the student's consent.
 */

export type SubscriptionStatus =
    | 'created' | 'authenticated' | 'active' | 'pending' | 'halted' | 'paused'
    | 'cancelled' | 'completed' | 'expired' | 'superseded';

export type InstalmentRowStatus = 'paid' | 'scheduled' | 'overdue' | 'upcoming' | 'cancelled';

export interface InstalmentMethods { upiAutopay: boolean; otherMandates: boolean }

export interface InstalmentScheduleSummary {
    currency: string;
    total: number;
    instalmentAmount: number;
    instalmentCount: number;
    firstChargeAmount: number;
    upfrontAmount: number;
    roundingAdjustment: number;
    maxDebit: number;
    period: 'weekly' | 'monthly' | 'yearly';
    interval: number;
    frequencyLabel: string;
}

export interface InstalmentOption {
    available: boolean;
    reason: string | null;
    plan: (InstalmentScheduleSummary & {
        productName: string;
        pricing: { originalAmount: number; discountAmount: number; finalAmount: number };
        couponCode: string | null;
        graceDays: number;
        methods: InstalmentMethods;
        upiNotice: string | null;
    }) | null;
}

export interface InstalmentRow {
    sequence: number;
    amount: number;
    status: InstalmentRowStatus;
    date: string | null;
    paymentId: string | null;
    method: string | null;
}

export interface InstalmentLedgerEntry {
    id: string;
    sequence: number | null;
    amount: number;
    status: 'paid' | 'failed';
    method: string | null;
    paidAt: string | null;
    failureReason: string | null;
    razorpayPaymentId: string;
    razorpayInvoiceId: string | null;
    amountMismatch: boolean;
    source: 'checkout' | 'webhook' | 'reconcile';
    createdAt: string;
}

export interface InstalmentSubscription {
    id: string;
    productType: 'COURSE' | 'BUNDLE' | 'ALL_IN_ONE';
    productId: string;
    productName: string;
    currency: string;
    total: number;
    pricing: { originalAmount: number; discountAmount: number; finalAmount: number };
    couponCode: string | null;
    instalmentAmount: number;
    firstChargeAmount: number;
    upfrontAmount: number;
    frequencyLabel: string;
    period: string;
    interval: number;
    totalCount: number;
    paidCount: number;
    remainingCount: number;
    amountPaid: number;
    outstanding: number;
    nextChargeAt: string | null;
    status: SubscriptionStatus;
    mandateStatus: 'pending' | 'authenticated' | 'revoked';
    paymentMethod: string | null;
    lastPaymentStatus: 'paid' | 'failed' | null;
    lastPaymentAt: string | null;
    lastFailureReason: string | null;
    settled: boolean;
    settledAt: string | null;
    graceDays: number;
    pastDueSince: string | null;
    access: { granted: boolean; until: string | null; permanent: boolean };
    razorpaySubscriptionId: string | null;
    createdAt: string;
    cancelledAt: string | null;
    completedAt: string | null;
    canCancel: boolean;
    canResolve: boolean;
    schedule?: InstalmentRow[];
    payments?: InstalmentLedgerEntry[];
}

export interface StartedCheckout {
    subscription: InstalmentSubscription;
    razorpaySubscriptionId: string;
    keyId: string;
    methods: InstalmentMethods;
    reused: boolean;
}

/* ── Admin ── */

export interface AutopaySettings {
    subscriptionsEnabled: boolean;
    upiAutopayEnabled: boolean;
    upiMaxDebitRupees: number | null;
    verificationNote: string;
    updatedAt: string | null;
    updatedBy: string | null;
}

export interface InstalmentPlanConfig {
    id: string;
    productType: 'COURSE' | 'BUNDLE' | 'ALL_IN_ONE';
    productId: string;
    enabled: boolean;
    upiAutopayEnabled: boolean;
    allowOtherMandates: boolean;
    period: 'weekly' | 'monthly' | 'yearly';
    interval: number;
    frequencyLabel: string;
    instalmentCount: number;
    upfrontAmount: number;
    graceDays: number;
    updatedAt: string;
}

export interface Eligibility {
    available: boolean;
    reason: string | null;
    methods: InstalmentMethods;
    upiNotice: string | null;
    upiLimit: number | null;
}

export interface InstalmentProductRow {
    productType: 'COURSE' | 'BUNDLE' | 'ALL_IN_ONE';
    productId: string;
    name: string;
    price: number;
    status: string;
    plan: InstalmentPlanConfig | null;
    preview: InstalmentScheduleSummary | null;
    eligibility: Eligibility | null;
    valid: boolean;
}

export interface PlanInput {
    enabled: boolean;
    upiAutopayEnabled: boolean;
    allowOtherMandates: boolean;
    period: 'weekly' | 'monthly' | 'yearly';
    interval: number;
    instalmentCount: number;
    upfrontAmount: number; // paise
    graceDays: number;
}

export interface AdminSubscriptionRow extends InstalmentSubscription {
    student: { userId: string; studentId: string | null; studentCode: string | null; name: string; email: string } | null;
    needsReview: string | null;
}

export interface AdminSubscriptionDetail extends AdminSubscriptionRow {
    lastReconciledAt: string | null;
    razorpayPlanId: string;
    razorpayCustomerId: string | null;
    rzpPaidCount: number;
    webhookEvents: Array<{ eventId: string; event: string; status: string; attempts: number; lastError: string | null; receivedAt: string; processedAt: string | null }>;
}

export type AdminStatusFilter = '' | 'active' | 'pending' | 'failed' | 'halted' | 'paused' | 'completed' | 'cancelled' | 'awaiting' | 'review';

const data = <T>(p: Promise<{ data: { data: T } }>) => p.then(r => r.data.data);

export const instalmentService = {
    options: (itemId: string, couponCode?: string) =>
        data<InstalmentOption>(api.get('/payments/instalment-options', { params: { itemId, couponCode: couponCode || undefined } })),
    start: (itemId: string, couponCode: string | undefined) =>
        data<StartedCheckout>(api.post('/payments/subscriptions', { itemId, couponCode: couponCode || undefined, acceptTerms: true })),
    verify: (body: { subscriptionId: string; razorpay_payment_id: string; razorpay_subscription_id?: string; razorpay_signature: string }) =>
        data<{ subscription: InstalmentSubscription; processing: boolean }>(api.post('/payments/subscriptions/verify', body)),
    mine: () => data<InstalmentSubscription[]>(api.get('/payments/subscriptions')),
    get: (id: string) => data<InstalmentSubscription>(api.get(`/payments/subscriptions/${id}`)),
    refresh: (id: string) => data<InstalmentSubscription>(api.post(`/payments/subscriptions/${id}/refresh`)),
    resolve: (id: string) => data<{ url: string | null; amount: number | null; message: string }>(api.post(`/payments/subscriptions/${id}/resolve`)),
    cancel: (id: string) => data<InstalmentSubscription>(api.post(`/payments/subscriptions/${id}/cancel`, { confirm: true })),
};

export const adminInstalmentService = {
    settings: () => data<AutopaySettings>(api.get('/admin/instalments/settings')),
    saveSettings: (body: Partial<Pick<AutopaySettings, 'subscriptionsEnabled' | 'upiAutopayEnabled' | 'upiMaxDebitRupees' | 'verificationNote'>>) =>
        data<AutopaySettings>(api.put('/admin/instalments/settings', body)),
    plans: () => data<{ settings: AutopaySettings; products: InstalmentProductRow[] }>(api.get('/admin/instalments/plans')),
    preview: (productType: string, productId: string, input: PlanInput) =>
        data<{ schedule: InstalmentScheduleSummary; eligibility: Eligibility; product: { name: string; price: number } }>(
            api.post('/admin/instalments/plans/preview', { productType, productId, ...input })),
    savePlan: (productType: string, productId: string, input: PlanInput) =>
        data<{ plan: InstalmentPlanConfig; preview: InstalmentScheduleSummary; eligibility: Eligibility }>(
            api.put(`/admin/instalments/plans/${productType}/${encodeURIComponent(productId)}`, input)),
    list: (params: { status?: AdminStatusFilter; q?: string; page?: number; limit?: number }) =>
        data<{ data: AdminSubscriptionRow[]; meta: { page: number; limit: number; total: number; totalPages: number } }>(
            api.get('/admin/instalments/subscriptions', { params: { ...params, status: params.status || undefined, q: params.q || undefined } })),
    detail: (id: string) => data<AdminSubscriptionDetail>(api.get(`/admin/instalments/subscriptions/${id}`)),
    pause: (id: string, reason?: string) => data<InstalmentSubscription>(api.post(`/admin/instalments/subscriptions/${id}/pause`, { reason })),
    resume: (id: string, reason?: string) => data<InstalmentSubscription>(api.post(`/admin/instalments/subscriptions/${id}/resume`, { reason })),
    cancel: (id: string, reason?: string) => data<InstalmentSubscription>(api.post(`/admin/instalments/subscriptions/${id}/cancel`, { reason })),
    reconcile: (id: string) => data<AdminSubscriptionDetail>(api.post(`/admin/instalments/subscriptions/${id}/reconcile`)),
};

/** Student-facing label for a status (never "EMI": this is merchant-managed recurring billing). */
export const STATUS_LABEL: Record<SubscriptionStatus, string> = {
    created: 'Awaiting authorisation',
    authenticated: 'Autopay authorised',
    active: 'Active',
    pending: 'Payment failed — retrying',
    halted: 'On hold — payment needed',
    paused: 'Paused',
    cancelled: 'Cancelled',
    completed: 'Completed',
    expired: 'Expired',
    superseded: 'Replaced',
};

export const STATUS_TONE: Record<SubscriptionStatus, string> = {
    created: 'bg-gray-100 text-gray-700 ring-gray-500/20 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-600/40',
    authenticated: 'bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-900/30 dark:text-blue-300 dark:ring-blue-500/30',
    active: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-900/30 dark:text-emerald-400 dark:ring-emerald-500/30',
    pending: 'bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-900/30 dark:text-amber-300 dark:ring-amber-500/30',
    halted: 'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-900/30 dark:text-red-400 dark:ring-red-500/30',
    paused: 'bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-900/30 dark:text-violet-300 dark:ring-violet-500/30',
    cancelled: 'bg-gray-100 text-gray-600 ring-gray-500/20 dark:bg-gray-800 dark:text-gray-400 dark:ring-gray-600/40',
    completed: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-900/30 dark:text-emerald-400 dark:ring-emerald-500/30',
    expired: 'bg-gray-100 text-gray-500 ring-gray-500/20 dark:bg-gray-800 dark:text-gray-500 dark:ring-gray-600/40',
    superseded: 'bg-gray-100 text-gray-500 ring-gray-500/20 dark:bg-gray-800 dark:text-gray-500 dark:ring-gray-600/40',
};
