import { SiteShell } from '@/components/marketing/SiteShell';
import { JsonLd } from '@/components/marketing/JsonLd';
import { PageHero } from '@/components/marketing/ui';
import { TeamSection } from '@/components/landing/TeamSection';
import { SITE_URL, ORGANIZATION_ID, breadcrumbJsonLd, pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
    title: 'About Freshkite: Our Team & Mentors',
    description: 'Meet the engineers and mentors behind Freshkite, led by founder Bala Shanmugam, a NIT Trichy graduate with 20+ years at Qualcomm and Amdocs.',
    path: '/team',
});

const person = (name: string, jobTitle: string) => ({ '@type': 'Person', name, jobTitle });

export default function TeamPage() {
    return (
        <SiteShell>
            <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'About us', path: '/team' }])} />
            <JsonLd data={{
                '@context': 'https://schema.org',
                '@type': 'AboutPage',
                url: `${SITE_URL}/team`,
                mainEntity: {
                    '@type': 'EducationalOrganization',
                    '@id': ORGANIZATION_ID,
                    name: 'Freshkite',
                    url: SITE_URL,
                    employee: [
                        person('Bala Shanmugam', 'Founder and CEO'),
                        person('Balamurugan', 'Director - Technology'),
                        person('Siddharth', 'Full Stack Developer'),
                        person('Sri Kanth', 'UI/UX Designer'),
                        person('Vejey Suriya', 'Backend Specialist'),
                        person('Ragul', 'DevOps Engineer'),
                        person('Saranya', 'Frontend Engineer'),
                    ],
                },
            }} />
            <PageHero badge="About Us" title={<>The team at <span className="text-[#2563EB]">Freshkite</span></>}>
                20+ year industry veterans and passionate builders, dedicated to your engineering career growth.
            </PageHero>
            <TeamSection showBackground={false} />
        </SiteShell>
    );
}
