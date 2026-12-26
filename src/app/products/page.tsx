import Link from 'next/link';
import { SiteShell } from '@/components/marketing/SiteShell';
import { JsonLd } from '@/components/marketing/JsonLd';
import { ProductSpotlights, WhyFreshkiteProducts } from '@/components/marketing/ProductSections';
import { Arrow, PageHero, btnBlue } from '@/components/marketing/ui';
import { breadcrumbJsonLd, pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
    title: 'Education Software: LMS, School ERP & PrepHire AI | Freshkite',
    description: 'Software for schools, training institutes and recruiters: Freshkite LMS for online learning, School ERP for administration, and PrepHire AI for interviews.',
    path: '/products',
});

export default function ProductsPage() {
    return (
        <SiteShell>
            <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Products', path: '/products' }])} />
            <PageHero
                badge="Freshkite Software Solutions"
                title={<>Freshkite <span className="text-[#2563EB]">Products</span></>}
                actions={<Link href="/contact" className={btnBlue}>Book a Demo <Arrow /></Link>}
            >
                Three platforms for education: Freshkite LMS for learning, School ERP for administration, and PrepHire AI for interview preparation and hiring.
            </PageHero>
            <ProductSpotlights />
            <WhyFreshkiteProducts />
            <section className="py-20 bg-[#F8FAFC]">
                <div className="relative max-w-7xl mx-auto px-6 lg:px-8 text-center">
                    <h2 className="text-2xl lg:text-3xl font-extrabold text-[#0F172A] mb-4 tracking-tight">Ready to see it in action?</h2>
                    <p className="text-slate-600 text-base leading-relaxed mb-8 max-w-lg mx-auto">
                        Schedule a demo with the Freshkite team and explore how our products can work for your institution.
                    </p>
                    <Link href="/contact" className={btnBlue}>Contact Us <Arrow /></Link>
                </div>
            </section>
        </SiteShell>
    );
}
