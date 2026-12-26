import Link from 'next/link';
import { CONTACT } from '@/lib/marketing/content';
import { TOPICS } from '@/lib/marketing/topics';
import { LiveDot } from './ui';

const EXPLORE = [
    { label: 'Course catalog', href: '/catalog' },
    { label: 'Training program', href: '/training' },
    { label: 'Free Java Training', href: '/register' },
    { label: 'Products', href: '/products' },
    { label: 'Success stories', href: '/success-stories' },
    { label: 'About us', href: '/team' },
    { label: 'Contact', href: '/contact' },
    { label: 'Verify a certificate', href: '/verify' },
    { label: 'Student login', href: '/login' },
];

const PHONE = 'M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z';
const MAIL = 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z';

const heading = 'text-white text-xs font-bold mb-5 uppercase tracking-widest';
const link = 'text-slate-400 text-sm hover:text-white transition-colors duration-200';

function ContactLink({ href, icon, children }: { href: string; icon: string; children: string }) {
    return (
        <li>
            <a href={href} className={`${link} flex items-center gap-2.5`}>
                <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={icon} />
                </svg>
                {children}
            </a>
        </li>
    );
}

export function SiteFooter() {
    return (
        <footer className="bg-[#0F172A] border-t border-white/5">
            <div className="max-w-7xl mx-auto px-6 lg:px-8 py-16">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10">
                    <div className="sm:col-span-2">
                        <div className="flex items-center gap-2 mb-4">
                            <div className="w-7 h-7 bg-[#2563EB] rounded-lg flex items-center justify-center shrink-0" aria-hidden="true">
                                <span className="text-white text-xs font-black tracking-tighter">FK</span>
                            </div>
                            <span className="text-white text-xl font-bold tracking-tight">Fresh<span className="text-[#3b82f6]">kite</span></span>
                        </div>
                        <p className="text-slate-400 text-sm leading-relaxed max-w-sm mb-6">
                            Structured programming courses, coding practice and AI feedback online, and a mentored
                            software engineering career program on campus in Cuddalore.
                        </p>
                        <div className="flex items-center gap-2 text-sm">
                            <LiveDot />
                            <span className="text-slate-400">Enrollments currently open</span>
                        </div>
                    </div>

                    <nav aria-label="Learn">
                        <h2 className={heading}>Learn</h2>
                        <ul className="space-y-3">
                            {TOPICS.map(t => <li key={t.slug}><Link href={`/learn/${t.slug}`} className={link}>{t.name}</Link></li>)}
                        </ul>
                    </nav>

                    <nav aria-label="Explore">
                        <h2 className={heading}>Explore</h2>
                        <ul className="space-y-3">
                            {EXPLORE.map(l => <li key={l.href}><Link href={l.href} className={link}>{l.label}</Link></li>)}
                        </ul>
                    </nav>

                    <div>
                        <h2 className={heading}>Contact</h2>
                        <ul className="space-y-4">
                            <ContactLink href={`tel:+91${CONTACT.phone1}`} icon={PHONE}>{CONTACT.phone1Display}</ContactLink>
                            <ContactLink href={`tel:+91${CONTACT.phone2}`} icon={PHONE}>{CONTACT.phone2Display}</ContactLink>
                            <ContactLink href={`mailto:${CONTACT.email}`} icon={MAIL}>{CONTACT.email}</ContactLink>
                            <li className="text-slate-400 text-sm leading-relaxed">
                                KSMS Campus, Sivanandhapuram,<br />Cuddalore OT, 607003,<br />Tamil Nadu, India
                                <a
                                    href="https://www.google.com/maps/search/?api=1&query=KSMS+Campus+Sivanandhapuram+Cuddalore+Tamil+Nadu+607003"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-2 block text-xs text-[#60a5fa] hover:text-[#93c5fd] transition-colors font-medium"
                                >
                                    Open in Google Maps
                                </a>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="mt-14 pt-8 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
                    <p>© {new Date().getFullYear()} Freshkite. All rights reserved.</p>
                    <p>Mentored by industry. Driven by purpose.</p>
                </div>
            </div>
        </footer>
    );
}
