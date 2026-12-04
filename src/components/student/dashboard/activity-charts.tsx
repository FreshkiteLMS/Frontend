"use client";

import { useState } from 'react';
import { shortDate, weekdayOf, type CalendarDay } from '@/lib/learning';

/**
 * Single-series charts (one hue, no legend — the panel title names the series).
 * Thin bars with rounded data-ends on the baseline, recessive axis, a hover /
 * focus tooltip per mark, selective direct labels, and a visually hidden table.
 */

const plural = (n: number) => `${n} learning action${n === 1 ? '' : 's'}`;

export function WeeklyActivityChart({ days }: { days: CalendarDay[] }) {
    const max = Math.max(1, ...days.map(d => d.count));
    const peak = days.reduce((best, d, i) => (d.count > (days[best]?.count ?? -1) ? i : best), 0);
    const todayIndex = days.length - 1;
    const H = 120;

    return (
        <figure className="m-0">
            <ol className="flex justify-between gap-2 sm:gap-3" aria-hidden="true">
                {days.map((d, i) => {
                    const h = d.count ? Math.max(6, Math.round((d.count / max) * H)) : 0;
                    const isToday = i === todayIndex;
                    const showLabel = d.count > 0 && (i === peak || isToday);
                    return (
                        <li key={d.date} className="group relative flex-1 flex flex-col items-center">
                            <span className={`pointer-events-none absolute -top-7 ${i === 0 ? 'left-0' : i === todayIndex ? 'right-0' : 'left-1/2 -translate-x-1/2'} whitespace-nowrap rounded-md bg-gray-900 dark:bg-gray-700 px-2 py-1 text-[11px] font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 z-10`}>
                                {weekdayOf(d.date)} {shortDate(d.date)} · {plural(d.count)}
                            </span>
                            {/* The column is the hit target, larger than the mark. */}
                            <span className="w-full flex flex-col items-center justify-end border-b border-gray-200 dark:border-gray-800" style={{ height: H + 22 }}>
                                {showLabel && <span className="mb-1 text-[11px] font-semibold tabular-nums text-gray-600 dark:text-gray-300">{d.count}</span>}
                                <span
                                    className={`shrink-0 w-full max-w-[26px] rounded-t-[4px] transition-[height] duration-500 ease-out motion-reduce:transition-none ${isToday ? 'bg-blue-600 dark:bg-blue-400' : 'bg-blue-600/60 dark:bg-blue-400/60'} group-hover:bg-blue-700 dark:group-hover:bg-blue-300`}
                                    style={{ height: h }}
                                />
                            </span>
                            <span className={`pt-1.5 text-[11px] ${isToday ? 'font-bold text-gray-800 dark:text-gray-100' : 'font-medium text-gray-500 dark:text-gray-400'}`}>
                                {isToday ? 'Today' : weekdayOf(d.date)}
                            </span>
                        </li>
                    );
                })}
            </ol>
            <table className="sr-only">
                <caption>Learning actions in the last 7 days</caption>
                <thead><tr><th scope="col">Day</th><th scope="col">Learning actions</th></tr></thead>
                <tbody>{days.map(d => <tr key={d.date}><th scope="row">{weekdayOf(d.date)} {shortDate(d.date)}</th><td>{d.count}</td></tr>)}</tbody>
            </table>
        </figure>
    );
}

/** 12-week line of weekly learning actions, with a crosshair tooltip. */
export function WeeklyTrendChart({ weeks }: { weeks: { start: string; end: string; count: number }[] }) {
    const [hover, setHover] = useState<number | null>(null);
    if (weeks.length < 2) return null;
    const W = 320;
    const H = 72;
    const pad = 6;
    const max = Math.max(1, ...weeks.map(w => w.count));
    const x = (i: number) => pad + (i * (W - pad * 2)) / (weeks.length - 1);
    const y = (v: number) => H - pad - (v / max) * (H - pad * 2);
    const points = weeks.map((w, i) => `${x(i)},${y(w.count)}`).join(' ');
    const area = `${x(0)},${H - pad} ${points} ${x(weeks.length - 1)},${H - pad}`;
    const last = weeks[weeks.length - 1];
    const h = hover !== null ? weeks[hover] : null;

    return (
        <figure className="m-0">
            <div className="relative">
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[72px] overflow-visible" preserveAspectRatio="none" aria-hidden="true"
                    onMouseLeave={() => setHover(null)}>
                    <line x1={pad} x2={W - pad} y1={H - pad} y2={H - pad} className="stroke-gray-200 dark:stroke-gray-800" strokeWidth={1} vectorEffect="non-scaling-stroke" />
                    <polygon points={area} className="fill-blue-600/10 dark:fill-blue-400/10" />
                    <polyline points={points} fill="none" className="stroke-blue-600 dark:stroke-blue-400" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                    {hover !== null && (
                        <line x1={x(hover)} x2={x(hover)} y1={pad} y2={H - pad} className="stroke-gray-300 dark:stroke-gray-600" strokeWidth={1} vectorEffect="non-scaling-stroke" />
                    )}
                    {weeks.map((w, i) => (
                        <rect key={w.start} x={x(i) - (W / weeks.length) / 2} y={0} width={W / weeks.length} height={H} fill="transparent" onMouseEnter={() => setHover(i)} />
                    ))}
                </svg>
                {/* Markers as HTML so they stay round under the stretched SVG. */}
                {[hover ?? weeks.length - 1].map(i => (
                    <span key={i} className="pointer-events-none absolute w-2.5 h-2.5 -ml-[5px] -mt-[5px] rounded-full bg-blue-600 dark:bg-blue-400 ring-2 ring-white dark:ring-gray-900"
                        style={{ left: `${(x(i) / W) * 100}%`, top: `${(y(weeks[i].count) / H) * 100}%` }} aria-hidden="true" />
                ))}
                {h && (
                    <span className="pointer-events-none absolute -top-8 rounded-md bg-gray-900 dark:bg-gray-700 px-2 py-1 text-[11px] font-medium text-white shadow-lg whitespace-nowrap -translate-x-1/2"
                        style={{ left: `${Math.min(85, Math.max(15, (x(hover!) / W) * 100))}%` }}>
                        {shortDate(h.start)} – {shortDate(h.end)} · {plural(h.count)}
                    </span>
                )}
            </div>
            <figcaption className="mt-1.5 flex justify-between text-[11px] text-gray-500 dark:text-gray-400">
                <span>{shortDate(weeks[0].start)}</span>
                <span>This week: <span className="font-semibold text-gray-700 dark:text-gray-200 tabular-nums">{last.count}</span></span>
            </figcaption>
            <table className="sr-only">
                <caption>Learning actions per week, last {weeks.length} weeks</caption>
                <thead><tr><th scope="col">Week</th><th scope="col">Learning actions</th></tr></thead>
                <tbody>{weeks.map(w => <tr key={w.start}><th scope="row">{shortDate(w.start)} – {shortDate(w.end)}</th><td>{w.count}</td></tr>)}</tbody>
            </table>
        </figure>
    );
}
