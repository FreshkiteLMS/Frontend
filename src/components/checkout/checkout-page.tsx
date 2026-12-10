'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, CheckCircle2, Clock, Loader2, Lock, PackageX, Repeat, ShieldAlert } from 'lucide-react';
import { SellingNavbar } from '@/components/layout/selling-navbar';
import { ErrorState, useMounted } from '@/components/catalog/ui';
import { useAuth } from '@/hooks/use-auth';
import { loadCatalog, useCatalog } from '@/hooks/use-catalog';
import { refreshCourseAccess, useCourseAccess } from '@/hooks/use-course-access';
import { instalmentService, STATUS_LABEL, type InstalmentSubscription } from '@/services/api/instalment.api';
import { bundleSkills, categoryLabel, formatINR, loginHref, unitLabel } from '@/lib/catalog';
import { rupeesToPaise } from '@/lib/money';
import { ALL_ACCESS_ITEM_ID, checkoutHref, findCheckoutProduct, masterPlanFeatures, type CheckoutProduct } from '@/lib/checkout';
import type { Catalog } from '@/types/catalog';
import { OrderSummary } from './order-summary';
import { PaymentOptions } from './payment-options';
import { useCheckout, type Checkout } from './use-checkout';

/** Subscription states in which the server refuses a second purchase. */
const LIVE_PLAN = ['authenticated', 'active', 'pending', 'halted', 'paused'];

/** /student/checkout/:itemId — the one checkout for courses, bundles and the Master Subscription. */
export function CheckoutPage({ itemId }: { itemId: string }) {
    const mounted = useMounted();
    const { user } = useAuth();

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
            <SellingNavbar />
            <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
                <Link href="/student/courses" className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Back to courses
                </Link>
                <h1 className="mt-3 mb-6 text-2xl font-black tracking-tight text-gray-900 dark:text-white">Checkout</h1>

                {!mounted ? (
                    <Skeleton />
                ) : !user ? (
                    <StatePanel icon={<Lock />} title="Log in to continue" actions={<PrimaryLink href={loginHref(checkoutHref(itemId))}>Log in</PrimaryLink>}>
                        You need to be signed in as a student to buy this.
                    </StatePanel>
                ) : user.role !== 'student' ? (
                    <StatePanel icon={<ShieldAlert />} title="Purchases are for student accounts" actions={<PrimaryLink href="/student/courses">Browse courses</PrimaryLink>}>
                        You are signed in as {user.role}. Sign in with a student account to buy a course.
                    </StatePanel>
                ) : (
                    <StudentCheckout key={`${user.id}:${itemId}`} itemId={itemId} user={user} />
                )}
            </main>
        </div>
    );
}

function StudentCheckout({ itemId, user }: { itemId: string; user: { id: string; name?: string; email?: string } }) {
    const { catalog, error, retry } = useCatalog();
    const access = useCourseAccess();

    // A checkout must not show a price loaded earlier in the visit.
    const [fresh, setFresh] = useState(false);
    useEffect(() => {
        let cancelled = false;
        loadCatalog(true).finally(() => { if (!cancelled) setFresh(true); });
        return () => { cancelled = true; };
    }, []);

    const product = catalog && fresh ? findCheckoutProduct(catalog, itemId) : null;
    const reloadCatalog = useCallback(() => { void loadCatalog(true); }, []);
    const checkout = useCheckout(product, itemId, user, reloadCatalog);

    const [plans, setPlans] = useState<InstalmentSubscription[] | null>(null);
    useEffect(() => {
        let cancelled = false;
        instalmentService.mine()
            .then(rows => { if (!cancelled) setPlans(rows); })
            // The server still refuses a duplicate purchase if this check fails.
            .catch(() => { if (!cancelled) setPlans([]); });
        return () => { cancelled = true; };
    }, [checkout.subscriptionBlocked]);

    const owned = !!product && (
        product.kind === 'all-access' ? access.fullAccess
            : product.kind === 'bundle' ? access.ownsBundle({ _id: product.bundle.id, courses: product.bundle.courseIds.map(courseId => ({ courseId })) })
                : access.hasCourse({ id: product.course.id, _id: product.course._id })
    );

    if (checkout.phase === 'done') {
        return (
            <StatePanel icon={<CheckCircle2 />} tone="success" title="Payment confirmed">
                <span role="status">Taking you to your learning…</span>
            </StatePanel>
        );
    }
    if (checkout.pending && (checkout.phase === 'verifying' || checkout.phase === 'unconfirmed')) {
        return <Confirmation checkout={checkout} owned={owned} openHref={product ? openHref(product) : '/student'} />;
    }
    if (error) return <ErrorState message="We couldn’t load this checkout. Please try again." onRetry={retry} />;
    if (!catalog || !fresh) return <Skeleton />;
    if (!product) {
        return (
            <StatePanel icon={<PackageX />} title="This item isn’t available" actions={<PrimaryLink href="/student/courses">Browse courses</PrimaryLink>}>
                It may have been unpublished or the link is out of date. Nothing was charged.
            </StatePanel>
        );
    }
    if (!access.ready || !plans) return <Skeleton />;
    if (owned) {
        return (
            <StatePanel icon={<CheckCircle2 />} tone="success" title="You already have access" actions={<PrimaryLink href={openHref(product)}>Start learning</PrimaryLink>}>
                {product.name} is already unlocked for you — there’s nothing to pay.
            </StatePanel>
        );
    }
    const ids = product.kind === 'course' ? [product.course.id, product.course._id] : [product.itemId];
    const samePlan = (s: InstalmentSubscription) => product.kind === 'all-access'
        ? s.productType === 'ALL_IN_ONE'
        : s.productType === (product.kind === 'bundle' ? 'BUNDLE' : 'COURSE') && ids.includes(s.productId);
    const live = plans.find(s => samePlan(s) && LIVE_PLAN.includes(s.status));
    if (live) {
        return (
            <StatePanel icon={<Repeat />} title="You already have an instalment plan" actions={<PrimaryLink href={`/student/payments?subscription=${encodeURIComponent(live.id)}`}>View payments</PrimaryLink>}>
                Your plan for {product.name} is “{STATUS_LABEL[live.status]}”. Manage or settle it from Payments instead of paying again.
            </StatePanel>
        );
    }
    if (!(product.price > 0)) {
        return (
            <StatePanel icon={<PackageX />} title="Not on sale yet" actions={<PrimaryLink href="/student/courses">Browse courses</PrimaryLink>}>
                {product.name} has no price set. Please check back later.
            </StatePanel>
        );
    }

    const listPrice = rupeesToPaise(product.price);
    const unfinished = plans.some(s => samePlan(s) && s.status === 'created');

    return (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
            <div className="space-y-6 min-w-0">
                <ProductInfo product={product} catalog={catalog} />
                {unfinished && (
                    <p role="note" className="flex items-start gap-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 p-4 text-sm text-amber-800 dark:text-amber-300">
                        <Clock className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                        You started an instalment authorisation for this but didn’t finish it. Choose instalments to continue, or pay in full.
                    </p>
                )}
                <PaymentOptions checkout={checkout} total={checkout.coupon?.finalAmount ?? listPrice} currency="INR" locked={checkout.phase !== 'idle'} />
            </div>
            <div className="lg:sticky lg:top-20">
                <OrderSummary checkout={checkout} productName={product.name} itemId={product.itemId} listPrice={listPrice} currency="INR" />
            </div>
        </div>
    );
}

const openHref = (p: CheckoutProduct) =>
    p.kind === 'course' ? `/student/courses/${p.course.id}`
        : p.kind === 'bundle' ? `/student/learning?bundle=${encodeURIComponent(p.bundle.id)}`
            : '/student';

/** Money has left the student but the server hasn't confirmed it yet: never offer to pay again from here. */
function Confirmation({ checkout, owned, openHref: href }: { checkout: Checkout; owned: boolean; openHref: string }) {
    const waiting = checkout.phase === 'unconfirmed';
    const { pending, rejected } = checkout;

    // Razorpay's webhook can complete the purchase on its own; watch for the access to appear.
    useEffect(() => {
        if (!waiting || rejected || owned) return;
        let tries = 0;
        const timer = window.setInterval(() => {
            void refreshCourseAccess();
            if (++tries >= 12) window.clearInterval(timer);
        }, 5000);
        return () => window.clearInterval(timer);
    }, [waiting, rejected, owned]);

    if (!waiting) {
        return (
            <StatePanel icon={<Loader2 className="animate-spin" />} title="Verifying your payment">
                <span role="status">Please keep this page open. This usually takes a few seconds.</span>
            </StatePanel>
        );
    }
    if (owned) {
        return (
            <StatePanel icon={<CheckCircle2 />} tone="success" title="Payment confirmed" actions={<PrimaryLink href={href} onClick={checkout.forgetPending}>Start learning</PrimaryLink>}>
                Your access is active.
            </StatePanel>
        );
    }
    return (
        <StatePanel
            icon={<Clock />}
            tone="warning"
            title={rejected ? 'We couldn’t confirm this payment' : 'Your payment is still being confirmed'}
            actions={
                <>
                    <button type="button" onClick={checkout.retryConfirm} className={primaryClass}>Check again</button>
                    <Link href="/support" className={secondaryClass}>Contact support</Link>
                    {rejected && <button type="button" onClick={checkout.forgetPending} className={secondaryClass}>Return to checkout</button>}
                </>
            }
        >
            {checkout.notice && <span role="alert" className="block mb-2">{checkout.notice.text}</span>}
            Please don’t pay again. If money was debited, it is reconciled with Razorpay automatically.
            {pending && <span className="block mt-2 text-xs">Payment reference: <span className="font-mono">{pending.paymentId}</span></span>}
        </StatePanel>
    );
}

function ProductInfo({ product, catalog }: { product: CheckoutProduct; catalog: Catalog }) {
    let kind = 'Master Subscription';
    let description = 'One plan for the complete learning experience.';
    let included: string[] = [];
    let extra: string | null = null;
    if (product.itemId === ALL_ACCESS_ITEM_ID) {
        included = masterPlanFeatures(catalog);
    } else if (product.kind === 'bundle') {
        kind = 'Bundle';
        description = product.bundle.description || bundleSkills(product.courses).join(' · ');
        included = product.courses.map(c => c.title);
        if (product.bundle.savings > 0) extra = `You save ${formatINR(product.bundle.savings)} compared with buying these courses separately (${formatINR(product.bundle.combinedPrice)}).`;
    } else if (product.kind === 'course') {
        const c = product.course;
        kind = categoryLabel(c.category);
        description = c.description;
        included = [`${c.counts.modules} module${c.counts.modules === 1 ? '' : 's'}`, unitLabel(c.counts.unit, c.counts.lessons)];
    }

    return (
        <section aria-labelledby="product-heading" className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-6 shadow-sm">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-blue-600 dark:text-blue-400">{kind}</span>
            <h2 id="product-heading" className="mt-1 text-xl font-black tracking-tight text-gray-900 dark:text-white">{product.name}</h2>
            {description && <p className="mt-1.5 text-sm text-gray-600 dark:text-gray-400 line-clamp-3">{description}</p>}
            {included.length > 0 && (
                <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2" aria-label="What’s included">
                    {included.map(item => (
                        <li key={item} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                            <Check className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" /> {item}
                        </li>
                    ))}
                </ul>
            )}
            {extra && <p className="mt-4 text-sm font-semibold text-emerald-700 dark:text-emerald-400">{extra}</p>}
            <p className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                Paying in full gives you access with no expiry date.
            </p>
        </section>
    );
}

const primaryClass = 'inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition-colors';
const secondaryClass = 'inline-flex items-center justify-center h-11 px-5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:border-blue-400 transition-colors';

function PrimaryLink({ href, children, onClick }: { href: string; children: ReactNode; onClick?: () => void }) {
    return <Link href={href} onClick={onClick} className={primaryClass}>{children}</Link>;
}

function StatePanel({ icon, title, children, actions, tone = 'info' }: {
    icon: ReactNode; title: string; children: ReactNode; actions?: ReactNode; tone?: 'info' | 'success' | 'warning';
}) {
    const tones = {
        info: 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
        success: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400',
        warning: 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
    };
    return (
        <section className="max-w-xl mx-auto rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-8 text-center shadow-sm">
            <span className={`mx-auto flex w-12 h-12 items-center justify-center rounded-full [&>svg]:w-6 [&>svg]:h-6 ${tones[tone]}`} aria-hidden="true">{icon}</span>
            <h2 className="mt-4 text-lg font-bold text-gray-900 dark:text-white">{title}</h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{children}</p>
            {actions && <div className="mt-6 flex flex-wrap justify-center gap-3">{actions}</div>}
        </section>
    );
}

function Skeleton() {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-6" role="status" aria-label="Loading checkout">
            <div className="space-y-6">
                <div className="h-48 rounded-2xl bg-gray-200/70 dark:bg-gray-800 animate-pulse" />
                <div className="h-44 rounded-2xl bg-gray-200/70 dark:bg-gray-800 animate-pulse" />
            </div>
            <div className="h-80 rounded-2xl bg-gray-200/70 dark:bg-gray-800 animate-pulse" />
        </div>
    );
}
