"use client";

import { useState, type ReactNode } from 'react';
import { BookOpen, Brain, Calculator, CheckCircle2, Layers } from 'lucide-react';
import type { CourseStatus, LearningCourse } from '@/lib/learning';
import { PROBLEM_TEMPLATE } from '@/lib/learning';

/** Circular progress (0–100). Decorative unless `label` is given. */
export function ProgressRing({ value, size = 20, stroke = 2.5, tone = 'blue', label, children }: {
    value: number; size?: number; stroke?: number; tone?: 'blue' | 'green' | 'white'; label?: string; children?: ReactNode;
}) {
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const v = Math.max(0, Math.min(100, value));
    const color = tone === 'green' ? 'text-emerald-500' : tone === 'white' ? 'text-white' : 'text-blue-600 dark:text-blue-400';
    const track = tone === 'white' ? 'text-white/25' : 'text-gray-200 dark:text-gray-700';
    return (
        <span className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}
            role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className={`stroke-current ${track}`} />
                <circle
                    cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
                    strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)}
                    className={`stroke-current ${color} transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none`}
                />
            </svg>
            {children && <span className="absolute inset-0 flex items-center justify-center">{children}</span>}
        </span>
    );
}

export function ProgressBar({ value, tone, className = 'h-1.5', label }: { value: number; tone?: 'blue' | 'green'; className?: string; label?: string }) {
    const v = Math.max(0, Math.min(100, value));
    const fill = (tone ?? (v >= 100 ? 'green' : 'blue')) === 'green' ? 'bg-emerald-500' : 'bg-blue-600 dark:bg-blue-500';
    return (
        <div className={`w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden ${className}`}
            role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={v} aria-label={label ?? `${v}% complete`}>
            <div className={`h-full rounded-full ${fill} transition-[width] duration-700 ease-out motion-reduce:transition-none`} style={{ width: `${v}%` }} />
        </div>
    );
}

/** Course or bundle image with a branded fallback (never a broken image). */
export function LearningThumb({ src, kind = 'course', templateType, className = 'w-9 h-9 rounded-lg' }: {
    src?: string | null; kind?: 'course' | 'bundle'; templateType?: string; className?: string;
}) {
    const [failed, setFailed] = useState(false);
    if (src && !failed) {
        // eslint-disable-next-line @next/next/no-img-element -- admin-provided URLs on arbitrary hosts
        return <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className={`${className} object-cover shrink-0 bg-gray-100 dark:bg-gray-800`} />;
    }
    const Icon = kind === 'bundle' ? Layers : templateType === PROBLEM_TEMPLATE ? Brain : templateType === 'aptitude' ? Calculator : BookOpen;
    const bg = kind === 'bundle'
        ? 'from-indigo-500 to-blue-600'
        : templateType === PROBLEM_TEMPLATE ? 'from-violet-500 to-fuchsia-600' : templateType === 'aptitude' ? 'from-emerald-500 to-teal-600' : 'from-blue-500 to-sky-600';
    return (
        <span className={`${className} shrink-0 bg-gradient-to-br ${bg} text-white flex items-center justify-center`} aria-hidden="true">
            <Icon className="w-1/2 h-1/2" />
        </span>
    );
}

/** Completion state of a course in navigation: a check when done, else a progress ring. */
export function CourseStatusMark({ course }: { course: Pick<LearningCourse, 'status' | 'progress'> }) {
    if (course.status === 'completed') {
        return <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" aria-label="Completed" />;
    }
    return <ProgressRing value={course.progress} size={16} stroke={2.25} label={`${course.progress}% complete`} />;
}

const STATUS_STYLE: Record<CourseStatus, { label: string; cls: string }> = {
    completed: { label: 'Completed', cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' },
    'in-progress': { label: 'In progress', cls: 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
    'not-started': { label: 'Not started', cls: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300' },
};
export function StatusPill({ status }: { status: CourseStatus }) {
    const s = STATUS_STYLE[status];
    return <span className={`inline-flex items-center text-[11px] font-bold px-2 py-0.5 rounded-md ${s.cls}`}>{s.label}</span>;
}

/** Card surface shared by every dashboard panel. */
export function Panel({ children, className = '', as: As = 'section', ...rest }: { children: ReactNode; className?: string; as?: 'section' | 'div' | 'article' } & Record<string, unknown>) {
    return (
        <As className={`rounded-2xl border border-gray-200/80 dark:border-gray-800 bg-white dark:bg-gray-900 ${className}`} {...rest}>
            {children}
        </As>
    );
}

export function PanelTitle({ id, children, action, hint }: { id?: string; children: ReactNode; action?: ReactNode; hint?: ReactNode }) {
    return (
        <div className="flex items-start justify-between gap-3 mb-4">
            <div className="min-w-0">
                <h2 id={id} className="text-base font-bold text-gray-900 dark:text-white tracking-tight">{children}</h2>
                {hint && <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{hint}</p>}
            </div>
            {action && <div className="shrink-0">{action}</div>}
        </div>
    );
}

export function Skeleton({ className = '' }: { className?: string }) {
    return <div className={`rounded-lg bg-gray-100 dark:bg-gray-800 animate-pulse motion-reduce:animate-none ${className}`} aria-hidden="true" />;
}
