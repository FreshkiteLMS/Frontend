import { SiteShell } from '@/components/marketing/SiteShell';
import { JsonLd } from '@/components/marketing/JsonLd';
import { FaqList, SectionHeader, type Faq } from '@/components/marketing/ui';
import { HomeFinalCta, HomeHero, HowLearningWorks, ProgramsSection, Testimonials } from '@/components/marketing/home/HomeSections';
import { BundlesSection, FeaturesSection, StatsBar } from '@/components/marketing/home/CatalogSections';
import { ProductCards } from '@/components/marketing/ProductSections';
import Placements from '@/components/marketing/training/Placements';
import { getCatalogServer } from '@/lib/catalog-server';
import { absoluteUrl, organizationJsonLd, pageMetadata, websiteJsonLd } from '@/lib/seo';

// Rebuilt at most once a minute, matching the catalog API cache.
export const revalidate = 60;

export const metadata = pageMetadata({
    title: 'Become a Software Engineer: Programming Courses | Freshkite',
    description: 'Go from beginner to software engineer with Freshkite: mentored training programs, online courses in Java, web development and DSA, and placement support.',
    path: '/',
});

const FAQS: Faq[] = [
    { q: 'Which training programs does Freshkite offer?', a: 'Web Development, AI Engineering, Embedded Systems Engineering, and DSA & System Design. The career program also covers problem solving and career preparation. The Training page lists the topics in each one.' },
    { q: 'How do I enroll?', a: 'For the training program, fill in the application form on the Training page or visit the campus in Cuddalore. For an online course, create an account, choose the course and pay online.' },
    { q: 'How much do the courses cost?', a: 'Each online course shows its own price in the course catalog, and bundles group related courses at one price. The training program fee is shared with you when you apply.' },
    { q: 'How long does it take to learn?', a: 'The training program runs for nine months: three months of foundations and six months of advanced learning. Online courses are self-paced, and course pages show the estimated hours where available.' },
    { q: 'Will I get a certificate?', a: 'Freshkite issues certificates with a certificate number. Anyone, including an employer, can confirm one is genuine on the Verify Certificate page.' },
    { q: 'What does placement support include?', a: 'Training program students get resume reviews, mock interviews, communication practice, referrals and interview scheduling. Published results are on the Training page and in Success Stories.' },
    { q: 'Can I learn fully online?', a: 'Yes. Online courses run in your browser, with lessons, coding problems and assignments you complete at your own pace. The mentored training program is separate and has live classes.' },
    { q: 'How long can I access a course I buy?', a: 'Courses you buy have no end date, so you can return to the lessons later. Your progress is saved in your account.' },
];

export default async function Home() {
    const catalog = await getCatalogServer();
    return (
        <SiteShell>
            <JsonLd data={organizationJsonLd} />
            <JsonLd data={websiteJsonLd} />
            {catalog && catalog.bundles.length > 0 && (
                <JsonLd data={{
                    '@context': 'https://schema.org',
                    '@type': 'ItemList',
                    name: 'Freshkite online course bundles',
                    itemListElement: catalog.bundles.map((b, i) => ({ '@type': 'ListItem', position: i + 1, name: b.name, url: absoluteUrl(`/catalog/bundles/${encodeURIComponent(b.id)}`) })),
                }} />
            )}
            <HomeHero />
            <StatsBar initial={catalog} />
            <ProgramsSection />
            <BundlesSection initial={catalog} home />
            <FeaturesSection initial={catalog} />
            <Placements compact />
            <ProductCards />
            <HowLearningWorks />
            <Testimonials />
            <section aria-labelledby="faq-title" className="py-20 bg-[#F8FAFC]">
                <div className="max-w-7xl mx-auto px-6 lg:px-8">
                    <SectionHeader id="faq-title" title="Frequently asked questions" />
                    <FaqList items={FAQS} />
                </div>
            </section>
            <HomeFinalCta />
        </SiteShell>
    );
}
