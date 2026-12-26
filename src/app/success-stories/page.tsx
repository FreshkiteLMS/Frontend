import Link from 'next/link';
import { SiteShell } from '@/components/marketing/SiteShell';
import { JsonLd } from '@/components/marketing/JsonLd';
import { Arrow, PageHero, btnBlue } from '@/components/marketing/ui';
import { SuccessStories } from '@/components/landing/SuccessStories';
import { breadcrumbJsonLd, pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
    title: 'Student Success Stories & Placements | Freshkite',
    description: 'Read how Freshkite learners moved into software engineering roles at companies such as Qualcomm, Netgear and Avasoft, in their own words.',
    path: '/success-stories',
});

export default function SuccessStoriesPage() {
    return (
        <SiteShell>
            <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Success stories', path: '/success-stories' }])} />
            <PageHero
                badge="Alumni Results"
                title={<>Success <span className="text-[#2563EB]">stories</span></>}
                actions={<Link href="/signup" className={btnBlue}>Start Your Journey <Arrow /></Link>}
            >
                Engineers who trained with Freshkite and moved into software roles.
            </PageHero>
            <SuccessStories />
        </SiteShell>
    );
}
