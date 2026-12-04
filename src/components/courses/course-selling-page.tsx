"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MotionConfig } from "framer-motion";
import { BookOpen, CheckCircle2, GraduationCap, KeyRound, Package, PlayCircle } from "lucide-react";
import { SellingNavbar } from "@/components/layout/selling-navbar";
import { HomeFooter } from "@/components/home/HomeFooter";
import { bundleCourses } from "@/components/home/BundleShowcase";
import { CourseExplorer } from "@/components/catalog/course-explorer";
import { AllAccessCard, BundleCardSkeleton, CatalogBundleCard } from "@/components/catalog/bundle-card";
import { MyCoursesPanel } from "@/components/catalog/my-courses-panel";
import { BundleDetailsLoader, CourseDetailsLoader } from "@/components/catalog/details";
import { EmptyState, ErrorState, Reveal, useMounted } from "@/components/catalog/ui";
import { Modal } from "@/components/ui/modal";
import { AccessRequestControl } from "./access-request-control";
import type { CatalogCourse } from "@/types/catalog";
import { useAuth } from "@/hooks/use-auth";
import { useCourseAccess } from "@/hooks/use-course-access";
import { useCatalog } from "@/hooks/use-catalog";

type Tab = "courses" | "bundles" | "mine";
type Open = { type: "course" | "bundle"; id: string } | null;

/** Reads/writes `?course=` / `?bundle=` / `?tab=` so details can be linked to (e.g. after login). */
function readLocation(): { open: Open; tab: Tab | null } {
    if (typeof window === "undefined") return { open: null, tab: null };
    const q = new URLSearchParams(window.location.search);
    const course = q.get("course");
    const bundle = q.get("bundle");
    const tab = q.get("tab");
    return {
        open: course ? { type: "course", id: course } : bundle ? { type: "bundle", id: bundle } : null,
        tab: tab === "courses" || tab === "bundles" || tab === "mine" ? tab : null,
    };
}
function writeLocation(open: Open, tab: Tab) {
    const q = new URLSearchParams();
    if (tab !== "bundles") q.set("tab", tab);
    if (open) q.set(open.type, open.id);
    const qs = q.toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
}

/**
 * Student "Buy Courses" store. Same catalog, cards, curriculum and details as
 * the public homepage; adds enrollment state, My Courses and approval requests.
 * Purchases go through the existing PaymentButton → Razorpay → server verification.
 */
export function CourseSellingPage() {
    const { user } = useAuth();
    // The signed-in user is only known in the browser; gate user-specific UI on mount so hydration matches.
    const mounted = useMounted();
    const isStudent = mounted && user?.role === "student";
    const access = useCourseAccess();
    const { catalog, loading, error, retry } = useCatalog();

    // Bundles first: a learning path is the most valuable way in, so it's the default view.
    const [tab, setTab] = useState<Tab>("bundles");
    const [open, setOpen] = useState<Open>(null);

    useEffect(() => {
        const loc = readLocation();
        if (loc.tab) setTab(loc.tab);
        if (loc.open) setOpen(loc.open);
    }, []);

    const show = useCallback((next: Open, nextTab: Tab = tab) => {
        setOpen(next);
        writeLocation(next, nextTab);
    }, [tab]);
    const switchTab = (t: Tab) => { setTab(t); writeLocation(open, t); };

    // "Request access" (admin approval, no payment) under every buy button.
    const requestControl = (type: "COURSE" | "BUNDLE" | "ALL_IN_ONE", id: string, name: string, courseIds?: string[]) =>
        isStudent ? <AccessRequestControl type={type} id={id} name={name} courseIds={courseIds} /> : null;

    const byId = useMemo(() => new Map((catalog?.courses ?? []).map(c => [c.id, c])), [catalog]);
    const myCourses = useMemo(
        () => (catalog?.courses ?? []).filter(c => access.hasCourse({ id: c.id, _id: c._id })),
        [catalog, access],
    );
    const openCourse = (c: CatalogCourse) => show({ type: "course", id: c.id });

    const tabs: { key: Tab; label: string; icon: typeof BookOpen; count?: number }[] = [
        { key: "bundles", label: "Bundles", icon: Package, count: catalog ? catalog.bundles.length + (catalog.allAccess.price > 0 && catalog.courses.length ? 1 : 0) : undefined },
        { key: "courses", label: "All courses", icon: BookOpen, count: catalog?.courses.length },
        ...(isStudent ? [{ key: "mine" as Tab, label: "My courses", icon: GraduationCap, count: access.ready ? myCourses.length : undefined }] : []),
    ];

    const openBundle = open?.type === "bundle" ? catalog?.bundles.find(b => b.id === open.id) : undefined;
    const openCourseName = open?.type === "course" ? byId.get(open.id)?.title : undefined;

    return (
        <MotionConfig reducedMotion="user">
            <div className="min-h-screen bg-gray-50 dark:bg-gray-950 overflow-x-clip">
                <SellingNavbar />

                {/* Header */}
                <header className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white">
                    <div className="hero-blob absolute -top-32 -right-24 w-[520px] h-[520px] rounded-full bg-blue-600/20 blur-3xl pointer-events-none" aria-hidden="true" />
                    <div className="hero-blob hero-blob--slow absolute -bottom-40 -left-24 w-[420px] h-[420px] rounded-full bg-indigo-600/20 blur-3xl pointer-events-none" aria-hidden="true" />
                    <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-24 sm:pt-16 sm:pb-28">
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-300">Freshkite learning paths</p>
                        <h1 className="mt-3 text-3xl sm:text-5xl font-black tracking-tight leading-[1.08] max-w-3xl">
                            {mounted && access.fullAccess ? "You have full access to every course" : "Build Skills. Unlock Your Potential."}
                        </h1>
                        <p className="mt-4 text-blue-100/80 text-base sm:text-lg max-w-2xl">
                            {mounted && access.fullAccess
                                ? "Everything below is already unlocked for you — open any course to start learning."
                                : "Choose a learning path, master practical skills and move closer to your career goals."}
                        </p>
                        {!(mounted && access.fullAccess) && (
                            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-blue-100/85">
                                {["Structured paths, in a recommended order", "See the full curriculum before you buy", "Coupons applied at checkout"].map(t => (
                                    <li key={t} className="inline-flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-300" aria-hidden="true" />{t}</li>
                                ))}
                            </ul>
                        )}
                        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                            {mounted && access.hasAnyAccess && (
                                <Link href="/student" className="inline-flex items-center gap-2 bg-white text-blue-700 hover:bg-blue-50 font-black px-6 py-3 rounded-xl text-sm shadow-xl shadow-blue-950/30">
                                    <PlayCircle className="w-4 h-4" aria-hidden="true" /> Continue learning
                                </Link>
                            )}
                            {isStudent && (
                                <Link href="/student/access-requests" className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-200 hover:text-white">
                                    <KeyRound className="w-4 h-4" aria-hidden="true" /> Your access requests
                                </Link>
                            )}
                        </div>
                    </div>
                </header>

                <main className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 pb-20">
                    {/* Tabs */}
                    <div role="tablist" aria-label="Store sections" className="inline-flex max-w-full overflow-x-auto scrollbar-hide gap-1 p-1.5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-xl shadow-gray-900/5 mb-8">
                        {tabs.map(t => {
                            const on = t.key === tab;
                            return (
                                <button
                                    key={t.key}
                                    id={`store-tab-${t.key}`}
                                    role="tab"
                                    type="button"
                                    aria-selected={on}
                                    aria-controls={`store-panel-${t.key}`}
                                    onClick={() => switchTab(t.key)}
                                    className={`inline-flex items-center gap-2 h-10 px-4 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${on ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow" : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"}`}
                                >
                                    <t.icon className="w-4 h-4" aria-hidden="true" /> {t.label}
                                    {t.count !== undefined && <span className={`text-xs ${on ? "opacity-70" : "text-gray-400"}`}>{t.count}</span>}
                                </button>
                            );
                        })}
                    </div>

                    {error ? (
                        <ErrorState message="Failed to load courses. Please try again." onRetry={retry} />
                    ) : (
                        <>
                            <div id="store-panel-courses" role="tabpanel" aria-labelledby="store-tab-courses" hidden={tab !== "courses"}>
                                <CourseExplorer courses={catalog?.courses ?? []} categories={catalog?.categories ?? []} loading={loading} onOpenCourse={openCourse} />
                            </div>

                            <div id="store-panel-bundles" role="tabpanel" aria-labelledby="store-tab-bundles" hidden={tab !== "bundles"}>
                                {loading ? (
                                    <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6" aria-busy="true" aria-label="Loading bundles">
                                        {[0, 1, 2].map(i => <li key={i}><BundleCardSkeleton /></li>)}
                                    </ul>
                                ) : catalog && catalog.bundles.length > 0 ? (
                                    <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                                        {catalog.bundles.map((b, i) => (
                                            <Reveal as="li" key={b.id} delay={(i % 3) * 0.06}>
                                                <CatalogBundleCard
                                                    bundle={b}
                                                    courses={bundleCourses(b, byId)}
                                                    onOpenBundle={bundle => show({ type: "bundle", id: bundle.id })}
                                                    secondary={requestControl("BUNDLE", b.id, b.name, b.courseIds)}
                                                />
                                            </Reveal>
                                        ))}
                                    </ul>
                                ) : (
                                    <EmptyState
                                        icon={<Package className="w-6 h-6" />}
                                        title="No bundles available yet."
                                        description="Check back soon or explore individual courses."
                                        action={<button type="button" onClick={() => switchTab("courses")} className="px-4 py-2 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-sm font-semibold">Browse all courses</button>}
                                    />
                                )}
                                {catalog && catalog.allAccess.price > 0 && catalog.courses.length > 0 && !access.fullAccess && (
                                    <div className="mt-10">
                                        <p className="text-sm font-bold text-gray-900 dark:text-white mb-3">Want everything?</p>
                                        <AllAccessCard
                                            price={catalog.allAccess.price}
                                            courseCount={catalog.allAccess.courseCount}
                                            secondary={requestControl("ALL_IN_ONE", "ALL_IN_ONE", "Master Subscription")}
                                        />
                                    </div>
                                )}
                            </div>

                            {isStudent && (
                                <div id="store-panel-mine" role="tabpanel" aria-labelledby="store-tab-mine" hidden={tab !== "mine"}>
                                    {tab === "mine" && (
                                        <MyCoursesPanel courses={myCourses} ready={access.ready} onBrowse={() => switchTab("bundles")} />
                                    )}
                                </div>
                            )}
                        </>
                    )}
                </main>

                <HomeFooter categories={catalog?.categories} />

                <Modal
                    open={!!open}
                    onClose={() => show(null)}
                    size="2xl"
                    title={open?.type === "bundle" ? (openBundle?.name ?? "Bundle details") : (openCourseName ?? "Course details")}
                    description={open?.type === "bundle" ? "Bundle details" : "Course details"}
                    bodyClassName="p-5 sm:p-7"
                >
                    {open?.type === "course" && (
                        <CourseDetailsLoader
                            key={open.id}
                            id={open.id}
                            variant="modal"
                            onOpenBundle={id => show({ type: "bundle", id })}
                            secondary={requestControl("COURSE", open.id, openCourseName ?? "this course")}
                        />
                    )}
                    {open?.type === "bundle" && (
                        <BundleDetailsLoader
                            key={open.id}
                            id={open.id}
                            variant="modal"
                            onOpenCourse={id => show({ type: "course", id })}
                            secondary={openBundle ? requestControl("BUNDLE", openBundle.id, openBundle.name, openBundle.courseIds) : null}
                        />
                    )}
                </Modal>
            </div>
        </MotionConfig>
    );
}
