import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SiteShell } from '@/components/marketing/SiteShell';
import { JsonLd } from '@/components/marketing/JsonLd';
import { Arrow, HERO_GRID, SECTION_GRID, btn, btnGhost } from '@/components/marketing/ui';
import { PRODUCTS } from '@/lib/marketing/content';
import { PRODUCT_PAGES } from '@/lib/marketing/products';
import { breadcrumbJsonLd, pageMetadata } from '@/lib/seo';

export const dynamicParams = false;
export const generateStaticParams = () => PRODUCT_PAGES.map(p => ({ slug: p.slug }));

type Props = { params: Promise<{ slug: string }> };

const find = (slug: string) => ({ page: PRODUCT_PAGES.find(p => p.slug === slug), product: PRODUCTS.find(p => p.id === slug) });

export async function generateMetadata({ params }: Props) {
    const { slug } = await params;
    const { page } = find(slug);
    return page ? pageMetadata({ title: page.seoTitle, description: page.seoDescription, path: `/products/${slug}` }) : {};
}

export default async function ProductPage({ params }: Props) {
    const { slug } = await params;
    const { page, product } = find(slug);
    if (!page || !product) notFound();
    const { color } = page;
    return (
        <SiteShell>
            <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Products', path: '/products' }, { name: product.name, path: `/products/${slug}` }])} />

            <section className="relative min-h-[70vh] bg-[#0F172A] flex items-center overflow-hidden">
                <div className="absolute inset-0 opacity-[0.06]" style={HERO_GRID} aria-hidden="true" />
                <div className="relative max-w-7xl mx-auto px-6 lg:px-8 pt-28 pb-20 grid lg:grid-cols-2 gap-16 items-center w-full">
                    <div>
                        <div className="inline-flex items-center border rounded-full px-4 py-1.5 mb-8" style={{ backgroundColor: `${color}1a`, borderColor: `${color}33` }}>
                            <span className="text-xs font-semibold tracking-wide uppercase" style={{ color: page.badgeColor }}>Freshkite Product</span>
                        </div>
                        <h1 className="text-4xl sm:text-5xl font-extrabold text-white leading-[1.1] tracking-tight mb-4">{page.name[0]} <span style={{ color }}>{page.name[1]}</span></h1>
                        <p className="text-xl text-slate-300 font-medium mb-4">{product.tagline}</p>
                        <p className="text-slate-400 leading-relaxed mb-8 max-w-lg">{product.description}</p>
                        <div className="flex flex-col sm:flex-row gap-4">
                            <Link href="/contact" className={`${btn} text-white hover:shadow-lg`} style={{ backgroundColor: color }}>Request Demo <Arrow /></Link>
                            <Link href="/products" className={btnGhost}>← Back to Products</Link>
                        </div>
                    </div>
                    <div className="hidden lg:block relative rounded-2xl overflow-hidden shadow-2xl aspect-[16/10]" style={{ background: `linear-gradient(135deg, ${color}15, ${color}05)` }}>
                        <Image src={product.image} alt={`${product.name}: ${product.tagline}`} fill className="object-cover" preload sizes="50vw" />
                        <div className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/10" />
                    </div>
                </div>
            </section>

            <section className="py-20 bg-white">
                <div className="max-w-3xl mx-auto px-6 text-center">
                    <div className="inline-flex items-center border rounded-full px-4 py-1.5 mb-6" style={{ backgroundColor: `${color}08`, borderColor: `${color}20` }}>
                        <span className="text-xs font-semibold tracking-wide uppercase" style={{ color }}>Product Overview</span>
                    </div>
                    <h2 className="text-2xl lg:text-3xl font-extrabold text-[#0F172A] mb-6 tracking-tight leading-tight">{page.overviewTitle}</h2>
                    <p className="text-slate-500 text-base leading-relaxed">{product.overview}</p>
                </div>
            </section>

            <section className="py-20 bg-[#F8FAFC]">
                <div className="max-w-7xl mx-auto px-6 lg:px-8">
                    <div className="text-center max-w-xl mx-auto mb-14">
                        <h2 className="text-2xl lg:text-3xl font-extrabold text-[#0F172A] mb-3 tracking-tight">Platform <span style={{ color }}>Features</span></h2>
                        <p className="text-slate-500 text-sm leading-relaxed">{page.featuresIntro}</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {page.features.map(f => (
                            <div key={f.title} className="bg-white border border-slate-200 rounded-2xl p-6 hover:shadow-xl hover:shadow-slate-200/60 hover:-translate-y-1 transition-all duration-300" style={{ borderTop: `3px solid ${color}` }}>
                                <div className="w-11 h-11 rounded-xl flex items-center justify-center text-xl mb-4" style={{ backgroundColor: `${color}10`, border: `1px solid ${color}20` }} aria-hidden="true">{f.icon}</div>
                                <h3 className="font-bold text-[#0F172A] mb-2">{f.title}</h3>
                                <p className="text-slate-500 text-sm leading-relaxed">{f.description}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="py-20 bg-[#0F172A] relative overflow-hidden">
                <div className="absolute inset-0 opacity-[0.04]" style={SECTION_GRID} aria-hidden="true" />
                <div className="relative max-w-7xl mx-auto px-6 lg:px-8">
                    <div className="text-center max-w-xl mx-auto mb-14">
                        <h2 className="text-2xl lg:text-3xl font-extrabold text-white mb-3 tracking-tight">Who is it <span style={{ color }}>built for?</span></h2>
                        <p className="text-slate-400 text-sm leading-relaxed">{page.benefitsIntro}</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                        {product.benefits.map(b => (
                            <div key={b.title} className="bg-white/[0.04] border border-white/10 rounded-2xl p-6 hover:bg-white/[0.06] hover:border-white/15 transition-all duration-200">
                                <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-4 font-bold text-xs" style={{ backgroundColor: `${color}20`, color }} aria-hidden="true">✓</div>
                                <h3 className="font-bold text-white mb-2">{b.title}</h3>
                                <p className="text-slate-400 text-sm leading-relaxed">{b.description}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="py-20 bg-white">
                <div className="max-w-7xl mx-auto px-6 lg:px-8">
                    <div className="rounded-2xl p-10 text-center border" style={{ background: `linear-gradient(135deg, ${color}08, ${color}03)`, borderColor: `${color}20` }}>
                        <h2 className="text-2xl lg:text-3xl font-extrabold text-[#0F172A] mb-3 tracking-tight">Interested in this solution?</h2>
                        <p className="text-slate-500 text-base leading-relaxed mb-8 max-w-md mx-auto">{page.ctaText}</p>
                        <Link href="/contact" className={`${btn} text-white hover:shadow-lg`} style={{ backgroundColor: color }}>Contact Us <Arrow /></Link>
                    </div>
                </div>
            </section>
        </SiteShell>
    );
}
