import type { ReactNode } from 'react';

/* Building blocks of the Freshkite website design, shared by every public page. */

export const HERO_GRID = {
    backgroundImage: 'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
    backgroundSize: '48px 48px',
};
export const SECTION_GRID = {
    backgroundImage: 'linear-gradient(to right, #64748b 1px, transparent 1px), linear-gradient(to bottom, #64748b 1px, transparent 1px)',
    backgroundSize: '48px 48px',
};

export const btn = 'inline-flex items-center justify-center gap-2 font-semibold px-8 py-4 rounded-xl transition-all duration-200 hover:-translate-y-0.5 text-sm';
export const btnBlue = `${btn} bg-[#2563EB] text-white hover:bg-[#1d4ed8] hover:shadow-lg hover:shadow-[#2563EB]/30`;
export const btnGreen = `${btn} bg-[#22C55E] text-white hover:bg-[#16a34a] hover:shadow-lg hover:shadow-[#22C55E]/30`;
export const btnGhost = `${btn} bg-white/5 border border-white/10 text-white hover:bg-white/10 hover:border-white/20`;
export const btnWhite = `${btn} bg-white border border-slate-200 text-slate-700 hover:border-slate-300 hover:shadow-md`;

/** Card list that swipes sideways on phones; add grid columns for sm and up. Items need `swipeItem`. */
export const swipeRow = 'max-sm:flex max-sm:overflow-x-auto max-sm:snap-x max-sm:snap-mandatory max-sm:-mx-6 max-sm:px-6 max-sm:scroll-px-6 max-sm:pb-4 scrollbar-hide sm:grid';
export const swipeItem = 'max-sm:w-[80%] max-sm:shrink-0 max-sm:snap-start';

export function Arrow({ className = 'w-4 h-4' }: { className?: string }) {
    return (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
        </svg>
    );
}

export function LiveDot() {
    return (
        <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#22C55E]" />
        </span>
    );
}

const BADGE = {
    light: ['bg-[#2563EB]/5 border-[#2563EB]/15', 'text-[#2563EB]'],
    green: ['bg-[#22C55E]/5 border-[#22C55E]/20', 'text-[#15803d]'],
    dark: ['bg-white/5 border-white/10', 'text-slate-400'],
    hero: ['bg-[#2563EB]/10 border-[#2563EB]/20', 'text-[#93c5fd]'],
} as const;

export function Badge({ children, tone = 'light', live = false }: { children: ReactNode; tone?: keyof typeof BADGE; live?: boolean }) {
    return (
        <div className={`inline-flex items-center gap-2.5 border rounded-full px-4 py-1.5 mb-6 ${BADGE[tone][0]}`}>
            {live && <LiveDot />}
            <span className={`text-xs font-semibold tracking-wide uppercase ${BADGE[tone][1]}`}>{children}</span>
        </div>
    );
}

export function SectionHeader({ id, badge, tone = 'light', title, children }: {
    id?: string; badge?: string; tone?: keyof typeof BADGE; title: ReactNode; children?: ReactNode;
}) {
    const dark = tone === 'dark';
    return (
        <div className="text-center max-w-2xl mx-auto mb-12">
            {badge && <Badge tone={tone}>{badge}</Badge>}
            <h2 id={id} className={`text-3xl lg:text-4xl font-extrabold mb-4 leading-tight tracking-tight text-balance ${dark ? 'text-white' : 'text-[#0F172A]'}`}>{title}</h2>
            {children && <p className={`text-base leading-relaxed ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{children}</p>}
        </div>
    );
}

/** The dark hero band every inner page opens with. */
export function PageHero({ badge, title, children, actions }: { badge: string; title: ReactNode; children?: ReactNode; actions?: ReactNode }) {
    return (
        <section className="relative bg-[#0F172A] overflow-hidden">
            <div className="absolute inset-0 opacity-[0.06]" style={HERO_GRID} aria-hidden="true" />
            <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-[#8B5CF6]/5 rounded-full blur-[100px] pointer-events-none" aria-hidden="true" />
            <div className="relative max-w-7xl mx-auto px-6 lg:px-8 pt-32 pb-20 text-center">
                <Badge tone="hero">{badge}</Badge>
                <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem] font-extrabold text-white leading-[1.1] tracking-tight mb-6">{title}</h1>
                {children && <p className="text-lg text-slate-400 leading-relaxed max-w-2xl mx-auto">{children}</p>}
                {actions && <div className="mt-10 flex flex-col sm:flex-row justify-center gap-4">{actions}</div>}
            </div>
        </section>
    );
}

export interface Faq { q: string; a: string }

export function FaqList({ items }: { items: Faq[] }) {
    return (
        <div className="max-w-3xl mx-auto space-y-3">
            {items.map(f => (
                <details key={f.q} className="group bg-white border border-slate-200 rounded-2xl hover:border-slate-300 transition-colors">
                    <summary className="flex items-center justify-between gap-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden px-6 py-5">
                        <h3 className="font-bold text-[#0F172A] text-[0.95rem]">{f.q}</h3>
                        <svg className="w-4 h-4 text-[#2563EB] shrink-0 transition-transform duration-200 group-open:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                        </svg>
                    </summary>
                    <p className="px-6 pb-5 text-slate-600 text-sm leading-relaxed">{f.a}</p>
                </details>
            ))}
        </div>
    );
}
