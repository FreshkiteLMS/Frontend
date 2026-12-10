import type { Catalog, CatalogBundle, CatalogCourse } from '@/types/catalog';

/**
 * Shared by the store and the checkout page. A checkout URL only ever names
 * WHAT is being bought — never a price, plan or discount.
 */

/** Product id of the All-In-One Master Subscription, as the payment API expects it. */
export const ALL_ACCESS_ITEM_ID = 'master-subscription';
export const MASTER_PLAN_TITLE = 'All-in-One Master Subscription';

export const checkoutHref = (itemId: string) => `/student/checkout/${encodeURIComponent(itemId)}`;

export type CheckoutProduct =
    | { kind: 'all-access'; itemId: string; name: string; price: number }
    | { kind: 'bundle'; itemId: string; name: string; price: number; bundle: CatalogBundle; courses: CatalogCourse[] }
    | { kind: 'course'; itemId: string; name: string; price: number; course: CatalogCourse };

/** The published product behind a checkout URL, or null when it isn't on sale. */
export function findCheckoutProduct(catalog: Catalog, itemId: string): CheckoutProduct | null {
    if (itemId === ALL_ACCESS_ITEM_ID) {
        return catalog.courses.length > 0
            ? { kind: 'all-access', itemId, name: MASTER_PLAN_TITLE, price: catalog.allAccess.price }
            : null;
    }
    const bundle = catalog.bundles.find(b => b.id === itemId);
    if (bundle) {
        const courses = bundle.courseIds.map(id => catalog.courses.find(c => c.id === id)).filter(Boolean) as CatalogCourse[];
        return { kind: 'bundle', itemId: bundle.id, name: bundle.name, price: bundle.price, bundle, courses };
    }
    // Some older course cards link with the database id rather than the course UUID.
    const course = catalog.courses.find(c => c.id === itemId || c._id === itemId);
    return course ? { kind: 'course', itemId: course.id, name: course.title, price: course.price, course } : null;
}

/** What the Master Subscription includes — only content types the catalog really has. */
export function masterPlanFeatures(catalog: Catalog): string[] {
    const { stats } = catalog;
    const count = catalog.allAccess.courseCount;
    return [
        `All ${count} published course${count === 1 ? '' : 's'}`,
        'Courses added later, at no extra cost',
        'Lessons and learning material in every course',
        stats.problems > 0 && 'Coding practice problems',
        stats.aptitudeQuestions > 0 && 'Aptitude practice questions',
        stats.audioQuestions > 0 && 'Spoken-answer assessments',
        stats.assignments > 0 && 'Course assignments',
    ].filter(Boolean) as string[];
}

/* ── Per-tab memory, so a refresh doesn't lose a coupon or an unconfirmed payment ── */

export type PendingPayment =
    | { kind: 'order'; paymentId: string; body: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string } }
    | { kind: 'subscription'; paymentId: string; body: { subscriptionId: string; razorpay_payment_id: string; razorpay_subscription_id?: string; razorpay_signature: string } };

const read = (key: string): string | null => {
    try { return window.sessionStorage.getItem(key); } catch { return null; }
};
const write = (key: string, value: string | null) => {
    try {
        if (value === null) window.sessionStorage.removeItem(key);
        else window.sessionStorage.setItem(key, value);
    } catch { /* storage unavailable: the server webhook still completes the payment */ }
};

const pendingKey = (userId: string, itemId: string) => `fk:checkout-pending:${userId}:${itemId}`;
const couponKey = (userId: string, itemId: string) => `fk:checkout-coupon:${userId}:${itemId}`;

export const pendingPaymentStore = {
    get(userId: string, itemId: string): PendingPayment | null {
        try {
            const value = JSON.parse(read(pendingKey(userId, itemId)) ?? 'null');
            return value && (value.kind === 'order' || value.kind === 'subscription') && value.body ? value : null;
        } catch {
            return null;
        }
    },
    set: (userId: string, itemId: string, value: PendingPayment) => write(pendingKey(userId, itemId), JSON.stringify(value)),
    clear: (userId: string, itemId: string) => write(pendingKey(userId, itemId), null),
};

export const savedCouponStore = {
    get: (userId: string, itemId: string) => read(couponKey(userId, itemId)),
    set: (userId: string, itemId: string, code: string | null) => write(couponKey(userId, itemId), code),
};
