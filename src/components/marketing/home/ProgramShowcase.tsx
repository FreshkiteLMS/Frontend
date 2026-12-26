"use client";

import Image from 'next/image';
import Link from 'next/link';
import { useInView, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useMounted } from '@/components/catalog/ui';
import { PHASES, PLACEMENTS, PLACEMENT_COMPANIES, PRODUCTS } from '@/lib/marketing/content';
import { STORIES } from '@/lib/marketing/stories';
import { ProgramRows } from './ProgramRows';
import { Arrow } from '../ui';

interface Slide { id: string; title: string; body: ReactNode; link: { href: string; label: string } }

const card = 'rounded-xl border border-white/10 bg-white/[0.04]';
const placed = (name: string) => PLACEMENTS.find(p => p.name === name)!;
const TOP = PLACEMENTS.find(p => p.featured)!;
const MORE = ['Dilipan', 'Dinesh', 'Ramesh'].map(placed);
const QUOTE = STORIES.find(s => s.name === 'Dhilipan')!;

const slides: Slide[] = [
    {
        id: 'programs',
        title: 'Training programs',
        link: { href: '/training#programs', label: 'Explore programs' },
        body: <ProgramRows />,
    },
    {
        id: 'placements',
        title: 'Student placements',
        link: { href: '/training#placements', label: 'See all placements' },
        body: (
            <div className="flex flex-col gap-3 flex-1">
                <div className={`${card} flex items-stretch overflow-hidden flex-1`}>
                    <div className="relative w-28 sm:w-36 shrink-0">
                        <Image src={TOP.image} alt={`${TOP.name}, ${TOP.role} at ${TOP.company}`} fill sizes="144px" className="object-cover object-top" />
                    </div>
                    <div className="p-4 flex flex-col justify-center">
                        <p className="text-xs font-semibold text-[#86efac]">Highest placement</p>
                        <p className="mt-1 text-3xl font-extrabold text-white tracking-tight">{TOP.lpa}</p>
                        <p className="mt-1 text-sm text-slate-300">{TOP.name}, {TOP.role} at {TOP.company}</p>
                    </div>
                </div>
                <ul className="grid grid-cols-3 gap-3">
                    {MORE.map(p => (
                        <li key={p.name} className={`${card} p-3`}>
                            <Image src={p.image} alt="" width={36} height={36} className="w-9 h-9 rounded-full object-cover object-top" />
                            <p className="mt-2 text-sm font-bold text-white">{p.lpa}</p>
                            <p className="text-xs text-slate-400 leading-snug">{p.name}, {p.company}</p>
                        </li>
                    ))}
                </ul>
            </div>
        ),
    },
    {
        id: 'products',
        title: 'Our products',
        link: { href: '/products', label: 'View all products' },
        body: (
            <ul className="flex flex-col gap-3 flex-1">
                {PRODUCTS.map(p => (
                    <li key={p.id} className={`${card} group relative flex flex-1 items-center gap-4 p-3 hover:bg-white/[0.07] transition-colors`}>
                        <span className="relative w-28 sm:w-44 aspect-[16/10] shrink-0 overflow-hidden rounded-lg bg-white/5">
                            <Image src={p.image} alt="" fill sizes="176px" className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none" />
                        </span>
                        <div className="min-w-0">
                            <h3 className="text-sm font-bold text-white leading-snug">
                                <Link href={p.href} className="after:absolute after:inset-0">{p.name}</Link>
                            </h3>
                            <p className="mt-1 text-xs text-slate-300 leading-relaxed">{p.tagline}</p>
                            <p className="mt-1 text-xs text-slate-400 max-sm:hidden">{p.features.slice(0, 3).join(' · ')}</p>
                        </div>
                    </li>
                ))}
            </ul>
        ),
    },
    {
        id: 'outcomes',
        title: 'Career outcomes',
        link: { href: '/success-stories', label: 'Read student stories' },
        body: (
            <div className="flex flex-col gap-3 flex-1">
                <figure className={`${card} p-4 flex-1 flex flex-col justify-center`}>
                    <blockquote className="text-sm text-slate-200 leading-relaxed">“{QUOTE.quote}”</blockquote>
                    <figcaption className="mt-3 text-xs text-slate-400"><span className="font-bold text-white">{QUOTE.name}</span>, {QUOTE.role} at {QUOTE.company}</figcaption>
                </figure>
                <div className={`${card} p-4`}>
                    <h3 className="text-xs font-semibold text-slate-300">What students build</h3>
                    <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{[PHASES[0].projects[0], ...PHASES[1].projects].join(' · ')}</p>
                </div>
                <div className={`${card} p-4`}>
                    <h3 className="text-xs font-semibold text-slate-300">Where they work</h3>
                    <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{PLACEMENT_COMPANIES.join(' · ')}</p>
                </div>
            </div>
        ),
    },
];

/**
 * The hero's rotating panel. The slides sit in a native scroll-snap row, so they
 * swipe on touch, never change the panel's height, and stay readable without
 * JavaScript. The progress bar's CSS animation is the timer: pausing it pauses
 * the rotation, and nothing rotates for visitors who prefer reduced motion.
 */
export function ProgramShowcase() {
    const mounted = useMounted();
    const reduce = useReducedMotion();
    const root = useRef<HTMLElement>(null);
    const track = useRef<HTMLDivElement>(null);
    const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
    const target = useRef<number | null>(null); // slide a button or the timer is scrolling to
    const inView = useInView(root, { amount: 0.4 });
    const [index, setIndex] = useState(0);
    const [stopped, setStopped] = useState(false);
    const [hovered, setHovered] = useState(false);
    const [focused, setFocused] = useState(false);
    const [touching, setTouching] = useState(false);
    const held = hovered || focused || touching;
    const active = Math.min(index, slides.length - 1);
    const rotates = mounted && !reduce && !stopped;

    useEffect(() => () => clearTimeout(settle.current), []);

    const go = (to: number) => {
        const next = (to + slides.length) % slides.length;
        setIndex(next);
        target.current = next;
        const el = track.current;
        el?.scrollTo({ left: next * el.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
    };
    // After a swipe, follow the slide the visitor stopped on.
    const onScroll = () => {
        clearTimeout(settle.current);
        settle.current = setTimeout(() => {
            const el = track.current;
            if (!el?.clientWidth) return;
            const at = Math.round(el.scrollLeft / el.clientWidth);
            if (target.current !== null && at !== target.current) return; // still on its way
            target.current = null;
            setIndex(at);
        }, 120);
    };

    const control = 'w-11 h-11 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-[#60a5fa]';

    return (
        <section
            ref={root}
            aria-roledescription="carousel"
            aria-label="Programs, placements and products"
            className="min-w-0 rounded-2xl border border-white/10 bg-[#111c33] shadow-2xl shadow-black/30 overflow-hidden"
            onPointerEnter={e => { if (e.pointerType === 'mouse') setHovered(true); }}
            onPointerLeave={() => setHovered(false)}
            onFocus={e => setFocused(e.target.matches(':focus-visible'))}
            onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}
        >
            <div ref={track} onScroll={onScroll} onWheel={() => { target.current = null; }} onTouchStart={() => { target.current = null; setTouching(true); }} onTouchEnd={() => setTouching(false)} onTouchCancel={() => setTouching(false)} aria-live={rotates && !held ? 'off' : 'polite'} className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide">
                {slides.map((s, i) => (
                    <div
                        key={s.id}
                        role="group"
                        aria-roledescription="slide"
                        aria-label={`${i + 1} of ${slides.length}: ${s.title}`}
                        inert={mounted && i !== active}
                        className={`w-full shrink-0 snap-center snap-always min-h-[29rem] p-5 sm:p-6 flex flex-col transition-[opacity,transform] duration-500 motion-reduce:transition-none ${mounted && i !== active ? 'opacity-30 scale-[0.98]' : ''}`}
                    >
                        <div className="flex items-baseline justify-between gap-4 mb-4">
                            <h2 className="text-lg font-bold text-white tracking-tight">{s.title}</h2>
                            <Link href={s.link.href} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#93c5fd] hover:text-white transition-colors whitespace-nowrap">
                                {s.link.label} <Arrow className="w-3 h-3" />
                            </Link>
                        </div>
                        {s.body}
                    </div>
                ))}
            </div>

            <div className={`flex items-center gap-1 border-t border-white/10 px-3 py-1.5 ${mounted ? '' : 'invisible'}`}>
                <button type="button" onClick={() => go(active - 1)} aria-label="Previous slide" className={control}><ChevronLeft className="w-5 h-5" aria-hidden="true" /></button>
                <div className="flex-1 flex items-center">
                    {slides.map((s, i) => (
                        <button key={s.id} type="button" onClick={() => go(i)} aria-label={`Show ${s.title.toLowerCase()}`} aria-current={i === active || undefined} className="group flex-1 h-11 px-1 flex items-center focus-visible:outline-2 focus-visible:outline-[#60a5fa] rounded">
                            <span className={`block w-full h-1 rounded-full overflow-hidden transition-colors ${i === active ? 'bg-white/50' : 'bg-white/15 group-hover:bg-white/30'}`}>
                                {i === active && (
                                    <span
                                        key={`${active}-${rotates}`}
                                        className={`block h-full rounded-full bg-[#3b82f6] ${rotates ? 'showcase-fill' : ''}`}
                                        style={rotates ? { animationPlayState: held || !inView ? 'paused' : 'running' } : undefined}
                                        onAnimationEnd={() => go(active + 1)}
                                    />
                                )}
                            </span>
                        </button>
                    ))}
                </div>
                {!reduce && (
                    <button type="button" onClick={() => setStopped(s => !s)} aria-label={stopped ? 'Start automatic rotation' : 'Stop automatic rotation'} className={control}>
                        {stopped ? <Play className="w-4 h-4" aria-hidden="true" /> : <Pause className="w-4 h-4" aria-hidden="true" />}
                    </button>
                )}
                <button type="button" onClick={() => go(active + 1)} aria-label="Next slide" className={control}><ChevronRight className="w-5 h-5" aria-hidden="true" /></button>
            </div>
        </section>
    );
}
