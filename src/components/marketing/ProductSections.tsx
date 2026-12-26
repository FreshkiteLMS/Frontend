import Image from 'next/image';
import Link from 'next/link';
import { PRODUCTS } from '@/lib/marketing/content';
import { Arrow, SECTION_GRID, SectionHeader, btnWhite } from './ui';

/** The homepage's three product cards. */
export function ProductCards() {
    return (
        <section id="products" aria-labelledby="products-title" className="scroll-mt-16 py-20 bg-white">
            <div className="max-w-7xl mx-auto px-6 lg:px-8">
                <SectionHeader id="products-title" title={<>Our <span className="text-[#2563EB]">Products</span></>}>
                    Software for schools, training institutes and recruiters, from the team that runs the training.
                </SectionHeader>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {PRODUCTS.map(p => (
                        <div
                            key={p.id}
                            className="group relative bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-2xl hover:shadow-slate-200/80 hover:-translate-y-2 transition-all duration-300 flex flex-col"
                            style={{ borderTop: `3px solid ${p.color}` }}
                        >
                            <div className="relative h-52 overflow-hidden shrink-0" style={{ backgroundColor: `${p.color}08` }}>
                                <Image src={p.image} alt={`${p.name} screenshot`} fill className="object-cover transition-transform duration-500 group-hover:scale-105" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
                                <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent" />
                            </div>
                            <div className="p-6 flex flex-col flex-1">
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0" style={{ backgroundColor: `${p.color}15`, border: `1px solid ${p.color}25` }} aria-hidden="true">{p.icon}</div>
                                    <div>
                                        <h3 className="text-[1rem] font-extrabold text-[#0F172A] leading-snug">{p.name}</h3>
                                        <p className="text-[11px] font-medium" style={{ color: p.color }}>{p.tagline}</p>
                                    </div>
                                </div>
                                <p className="text-slate-500 text-sm leading-relaxed mb-5 flex-1">{p.description}</p>
                                <div className="h-px bg-slate-100 mb-4" />
                                <div className="flex flex-wrap gap-1.5 mb-5">
                                    {p.features.map(f => (
                                        <span key={f} className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-slate-200 text-slate-600 group-hover:border-slate-300 transition-colors">{f}</span>
                                    ))}
                                </div>
                                <Link href={p.href} className="inline-flex items-center justify-center gap-2 font-semibold text-sm px-5 py-3 rounded-xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg text-white" style={{ backgroundColor: p.color }}>
                                    Explore Product<span className="sr-only">: {p.name}</span> <Arrow />
                                </Link>
                            </div>
                            <div className="h-0.5 w-0 group-hover:w-full transition-all duration-500 ease-out" style={{ backgroundColor: p.color }} />
                        </div>
                    ))}
                </div>
                <p className="mt-12 text-center"><Link href="/products" className={btnWhite}>View All Products <Arrow /></Link></p>
            </div>
        </section>
    );
}

/** Alternating image/text rows, one per product. */
export function ProductSpotlights() {
    return (
        <section aria-label="A closer look at each platform" className="py-16 lg:py-20 bg-white">
            <div className="max-w-7xl mx-auto px-6 lg:px-8">
                <div className="space-y-16 lg:space-y-24">
                    {PRODUCTS.map((p, i) => (
                        <div key={p.id} id={p.id} className={`scroll-mt-20 flex flex-col ${i % 2 === 0 ? 'lg:flex-row' : 'lg:flex-row-reverse'} items-center gap-8 lg:gap-20`}>
                            <div className="w-full lg:w-1/2 shrink-0">
                                <div className="relative rounded-2xl overflow-hidden shadow-2xl shadow-slate-200 aspect-[16/10]" style={{ background: `linear-gradient(135deg, ${p.color}15, ${p.color}04)` }}>
                                    <Image src={p.image} alt={`${p.name}: ${p.tagline}`} fill className="object-cover" sizes="(max-width: 1024px) 100vw, 50vw" />
                                </div>
                            </div>
                            <div className="w-full lg:w-1/2">
                                <div className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 mb-5 text-xs font-semibold uppercase tracking-wide" style={{ backgroundColor: `${p.color}10`, border: `1px solid ${p.color}20`, color: p.color }}>
                                    {p.icon} {p.name}
                                </div>
                                <h2 className="text-2xl lg:text-3xl font-extrabold text-[#0F172A] mb-3 leading-tight tracking-tight">{p.tagline}</h2>
                                <p className="text-slate-500 leading-relaxed mb-7 text-[0.95rem]">{p.overview}</p>
                                <div className="grid grid-cols-2 gap-2.5 mb-8">
                                    {p.features.map(f => (
                                        <div key={f} className="flex items-center gap-2.5">
                                            <div className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 text-[10px] font-bold" style={{ backgroundColor: `${p.color}15`, color: p.color }} aria-hidden="true">✓</div>
                                            <span className="text-sm text-slate-600 font-medium">{f}</span>
                                        </div>
                                    ))}
                                </div>
                                <Link href={p.href} className="inline-flex items-center gap-2 font-semibold text-sm px-6 py-3.5 rounded-xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg text-white" style={{ backgroundColor: p.color }}>
                                    {p.buttonLabel} <Arrow />
                                </Link>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

/* The website's six reasons. Two were reworded: the products don't exchange data today,
   and no uptime commitment is published. */
const WHY = [
    { title: 'Purpose-built for education', text: 'Every feature is designed around how institutions actually operate, not generic software adapted for education.' },
    { title: 'One product suite', text: 'Learning, school administration and hiring, covered by products from the same team.' },
    { title: 'Data-driven decisions', text: 'Dashboards give administrators, educators, and students the information they need to act.' },
    { title: 'Built by practitioners', text: 'Designed by educators and engineers with 20+ years of industry experience, not just product managers.' },
    { title: 'Access under control', text: 'Role-based access keeps students, mentors and administrators to the areas meant for them.' },
    { title: 'Ongoing partnership', text: 'We support institutions through onboarding, training, and continuous product improvement, not just at deployment.' },
];

export function WhyFreshkiteProducts() {
    return (
        <section aria-labelledby="why-title" className="py-16 lg:py-20 bg-[#0F172A] relative overflow-hidden">
            <div className="absolute inset-0 opacity-[0.04]" style={SECTION_GRID} aria-hidden="true" />
            <div className="relative max-w-7xl mx-auto px-6 lg:px-8">
                <SectionHeader id="why-title" tone="dark" title={<>Built for the way <span className="text-[#3b82f6]">institutions work</span></>} />
                <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-8">
                    {WHY.map(w => (
                        <li key={w.title} className="border-l-2 border-[#3b82f6] pl-5">
                            <h3 className="font-bold text-white mb-1.5 text-base">{w.title}</h3>
                            <p className="text-slate-400 text-sm leading-relaxed">{w.text}</p>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
