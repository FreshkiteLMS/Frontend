import { SiteShell } from '@/components/marketing/SiteShell';
import { JsonLd } from '@/components/marketing/JsonLd';
import { PageHero } from '@/components/marketing/ui';
import ApplySection from '@/components/marketing/ApplySection';
import { CONTACT } from '@/lib/marketing/content';
import { breadcrumbJsonLd, organizationJsonLd, pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
    title: 'Contact Freshkite | Courses, Training & Demos',
    description: 'Talk to Freshkite about online programming courses, the training program in Cuddalore, or a demo of Freshkite LMS, School ERP and PrepHire AI.',
    path: '/contact',
});

const WAYS = [
    { label: 'Call', value: CONTACT.phone1Display, href: `tel:+91${CONTACT.phone1}` },
    { label: 'WhatsApp', value: 'Start a chat', href: CONTACT.whatsapp },
    { label: 'Email', value: CONTACT.email, href: `mailto:${CONTACT.email}` },
    { label: 'Visit', value: CONTACT.addressShort, href: 'https://www.google.com/maps/search/?api=1&query=KSMS+Campus+Sivanandhapuram+Cuddalore+Tamil+Nadu+607003' },
];

export default function ContactPage() {
    return (
        <SiteShell>
            <JsonLd data={organizationJsonLd} />
            <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Contact', path: '/contact' }])} />
            <PageHero badge="Contact" title={<>Talk to the <span className="text-[#2563EB]">Freshkite</span> team</>}>
                Questions about a course, the training program, or a product demo for your institution? Reach us directly.
            </PageHero>
            <section aria-label="Contact details" className="py-16 bg-[#F8FAFC]">
                <ul className="max-w-7xl mx-auto px-6 lg:px-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {WAYS.map(w => (
                        <li key={w.label}>
                            <a
                                href={w.href}
                                {...(w.href.startsWith('https') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                className="block h-full bg-white border border-slate-200 rounded-2xl p-6 hover:border-[#2563EB]/30 hover:shadow-lg hover:shadow-slate-200/60 transition-all duration-300 hover:-translate-y-1"
                            >
                                <span className="block text-xs font-semibold uppercase tracking-wide text-[#2563EB] mb-2">{w.label}</span>
                                <span className="block text-sm font-bold text-[#0F172A] break-words">{w.value}</span>
                            </a>
                        </li>
                    ))}
                </ul>
            </section>
            <ApplySection />
        </SiteShell>
    );
}
