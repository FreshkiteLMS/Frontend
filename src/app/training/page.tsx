import { SiteShell } from '@/components/marketing/SiteShell';
import { JsonLd } from '@/components/marketing/JsonLd';
import Hero from '@/components/marketing/training/Hero';
import { Curriculum, Fees, Programs, SectionNav } from '@/components/marketing/training/Programs';
import WhyFreshkite from '@/components/marketing/training/WhyFreshkite';
import FounderSection from '@/components/marketing/training/FounderSection';
import CareerReadiness from '@/components/marketing/training/CareerReadiness';
import Placements from '@/components/marketing/training/Placements';
import Team from '@/components/marketing/training/Team';
import HowItWorks from '@/components/marketing/training/HowItWorks';
import YouTubeVideos from '@/components/marketing/training/YouTubeVideos';
import ApplySection from '@/components/marketing/ApplySection';
import { BundlesSection } from '@/components/marketing/home/CatalogSections';
import { getCatalogServer } from '@/lib/catalog-server';
import { COURSES } from '@/lib/marketing/content';
import { ORGANIZATION_ID, SITE_URL, absoluteUrl, breadcrumbJsonLd, pageMetadata } from '@/lib/seo';

// Bundle prices come from the live catalog.
export const revalidate = 60;

const description = 'Software engineering training in Cuddalore, Tamil Nadu: live classes in web, AI, embedded systems, DSA and system design, with mentors and placement support.';

export const metadata = pageMetadata({
    title: 'Software Engineering Training & Placement | Freshkite',
    description,
    path: '/training',
});

export default async function TrainingPage() {
    const catalog = await getCatalogServer();
    return (
        <SiteShell>
            <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Training', path: '/training' }])} />
            <JsonLd data={{
                '@context': 'https://schema.org',
                '@type': 'Course',
                name: 'Freshkite Software Engineering Career Program',
                description,
                url: absoluteUrl('/training'),
                timeRequired: 'P9M',
                teaches: COURSES.map(c => c.title),
                provider: { '@type': 'EducationalOrganization', '@id': ORGANIZATION_ID, name: 'Freshkite', url: SITE_URL },
            }} />
            <Hero />
            <SectionNav />
            <Programs />
            <Placements />
            <Curriculum />
            <WhyFreshkite />
            <Fees />
            <BundlesSection initial={catalog} />
            <CareerReadiness />
            <HowItWorks />
            <FounderSection />
            <Team />
            <YouTubeVideos />
            <ApplySection />
        </SiteShell>
    );
}
