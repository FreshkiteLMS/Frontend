"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MotionConfig } from "framer-motion";
import { BookOpen, GraduationCap, KeyRound, LayoutDashboard, Package } from "lucide-react";
import { SellingNavbar } from "@/components/layout/selling-navbar";
import { useBrandHomeHref } from "@/components/layout/brand-logo";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { bundleCourses } from "@/lib/catalog";
import { CourseExplorer } from "@/components/catalog/course-explorer";
import { BundleCardSkeleton, CatalogBundleCard } from "@/components/catalog/bundle-card";
import { MasterPlanCard } from "@/components/catalog/master-plan-card";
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
 * Buying opens the checkout page (/student/checkout/:itemId).
 */
export function CourseSellingPage() {
    const { user } = useAuth();
    // The signed-in user is only known in the browser; gate user-specific UI on mount so hydration matches.
    const mounted = useMounted();
    const isStudent = mounted && user?.role === "student";
    const access = useCourseAccess();
    const dashboardHref = useBrandHomeHref();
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
    const requestControl = (type: "COURSE" | "BUNDLE", id: string, name: string, courseIds?: string[]) =>
        isStudent ? <AccessRequestControl type={type} id={id} name={name} courseIds={courseIds} /> : null;

    const byId = useMemo(() => new Map((catalog?.courses ?? []).map(c => [c.id, c])), [catalog]);
    const myCourses = useMemo(
        () => (catalog?.courses ?? []).filter(c => access.hasCourse({ id: c.id, _id: c._id })),
        [catalog, access],
    );
    const openCourse = (c: CatalogCourse) => show({ type: "course", id: c.id });

    const tabs: { key: Tab; label: string; icon: typeof BookOpen; count?: number }[] = [
        { key: "bundles", label: "Bundles", icon: Package, count: catalog?.bundles.length },
        { key: "courses", label: "All courses", icon: BookOpen, count: catalog?.courses.length },
        ...(isStudent ? [{ key: "mine" as Tab, label: "My courses", icon: GraduationCap, count: access.ready ? myCourses.length : undefined }] : []),
    ];

    const openBundle = open?.type === "bundle" ? catalog?.bundles.find(b => b.id === open.id) : undefined;
    const openCourseName = open?.type === "course" ? byId.get(open.id)?.title : undefined;

    return (
        <MotionConfig reducedMotion="user">
            <div className="min-h-screen bg-gray-50 dark:bg-gray-950 overflow-x-clip">
                <SellingNavbar />

                {/* Header: deliberately short, so the plans are visible without scrolling */}
                <header className="bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <h1 className="text-xl sm:text-2xl font-black tracking-tight">
                                {mounted && access.fullAccess ? "You have full access to every course" : "Build Skills. Unlock Your Potential."}
                            </h1>
                            <p className="mt-1 text-sm text-blue-100/80">
                                {mounted && access.fullAccess
                                    ? "Open any course below to start learning."
                                    : "Choose a plan, a learning path or a single course."}
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 shrink-0">
                            {isStudent && (
                                <Link href="/student/access-requests" className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-200 hover:text-white">
                                    <KeyRound className="w-4 h-4" aria-hidden="true" /> Your access requests
                                </Link>
                            )}
                            {mounted && user && (
                                <Link href={dashboardHref} className="inline-flex items-center gap-2 bg-white text-blue-700 hover:bg-blue-50 font-bold px-4 py-2 rounded-xl text-sm">
                                    <LayoutDashboard className="w-4 h-4" aria-hidden="true" /> Go to dashboard
                                </Link>
                            )}
                        </div>
                    </div>
                </header>

                <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-20">
                    {/* Master Subscription: the first purchase option */}
                    {tab !== "mine" && catalog && catalog.allAccess.price > 0 && catalog.courses.length > 0 && !access.fullAccess && (
                        <div className="mb-8">
                            <MasterPlanCard catalog={catalog} />
                        </div>
                    )}

                    {/* Tabs */}
                    <div role="tablist" aria-label="Store sections" className="inline-flex max-w-full overflow-x-auto scrollbar-hide gap-1 p-1.5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm mb-6">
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

                <SiteFooter />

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
