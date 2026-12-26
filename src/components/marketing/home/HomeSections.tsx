import Image from 'next/image';
import Link from 'next/link';
import { DOMAINS, YT_VIDEOS } from '@/lib/marketing/content';
import { STORIES } from '@/lib/marketing/stories';
import { Arrow, HERO_GRID, SECTION_GRID, SectionHeader, btnBlue, btnGhost, btnWhite } from '../ui';
import { ProgramShowcase } from './ProgramShowcase';

const POINTS = ['Practical learning', 'Industry-relevant curriculum', 'Project-based training', 'Career preparation'];

export function HomeHero() {
    return (
        <section className="relative bg-[#0F172A] overflow-hidden">
            <div className="absolute inset-0 opacity-[0.06]" style={HERO_GRID} aria-hidden="true" />
            <div className="relative max-w-7xl mx-auto px-6 lg:px-8 pt-28 pb-16 lg:pt-32 lg:pb-20 grid lg:grid-cols-2 gap-12 lg:gap-14 items-center">
                <div className="min-w-0">
                    <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold text-white leading-[1.08] tracking-tight mb-6 text-balance">
                        From Beginner to <span className="text-[#3b82f6]">Software Engineer</span>, At Your Own Pace.
                    </h1>
                    <p className="text-lg text-slate-300 leading-relaxed mb-8 max-w-lg">
                        Join a mentored training program with placement support, or take online courses in Java, web
                        development, DSA and more. Either way, you learn by building.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4">
                        <Link href="/training" className={btnBlue}>Explore Training Programs <Arrow /></Link>
                        <Link href="/catalog" className={btnGhost}>Explore Courses</Link>
                    </div>
                    <ul className="mt-8 grid grid-cols-2 gap-x-6 gap-y-2.5 max-w-md">
                        {POINTS.map(p => (
                            <li key={p} className="flex items-start gap-2 text-sm text-slate-300">
                                <span className="text-[#4ade80] font-bold" aria-hidden="true">✓</span>{p}
                            </li>
                        ))}
                    </ul>
                    <p className="mt-8 text-sm text-slate-400">
                        College student?{' '}
                        <Link href="/register" className="font-semibold text-white underline underline-offset-4 hover:text-[#93c5fd]">Join the free one-week Java training</Link>
                    </p>
                </div>
                <ProgramShowcase />
            </div>
        </section>
    );
}

export function ProgramsSection() {
    return (
        <section id="programs" aria-labelledby="programs-title" className="scroll-mt-16 py-20 bg-white">
            <div className="max-w-7xl mx-auto px-6 lg:px-8">
                <SectionHeader id="programs-title" title={<>Training programs with <span className="text-[#2563EB]">live classes and mentors</span></>}>
                    Four paths into software engineering, taught by people who have worked in the industry.
                </SectionHeader>
                <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {DOMAINS.map(d => (
                        <li key={d.id} className="group relative flex flex-col bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-slate-300 hover:shadow-lg transition-all duration-200">
                            <div className="relative h-32 bg-[#0F172A] overflow-hidden" aria-hidden="true">
                                <div className="absolute inset-0 opacity-10" style={SECTION_GRID} />
                                <span className="absolute left-5 bottom-4 w-14 h-14 rounded-xl flex items-center justify-center text-3xl" style={{ backgroundColor: `${d.color}30`, border: `1px solid ${d.color}66` }}>{d.icon}</span>
                                <span className="absolute right-5 bottom-4 text-right text-[11px] leading-5 font-mono text-slate-400">
                                    {d.skills.slice(0, 3).map(s => <span key={s} className="block">{s}</span>)}
                                </span>
                            </div>
                            <div className="p-5 flex flex-col flex-1">
                                <h3 className="text-base font-extrabold text-[#0F172A] mb-2 leading-snug">{d.title}</h3>
                                <p className="text-sm text-slate-600 leading-relaxed mb-4">{d.description}</p>
                                <p className="text-xs font-bold text-[#0F172A] mb-2">You will learn to</p>
                                <ul className="space-y-1.5 mb-5 flex-1">
                                    {d.outcomes.map(o => (
                                        <li key={o} className="flex items-start gap-2 text-sm text-slate-600 leading-snug">
                                            <span className="text-[#15803d] font-bold" aria-hidden="true">✓</span>{o}
                                        </li>
                                    ))}
                                </ul>
                                <Link href={`/training#${d.id}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] after:absolute after:inset-0">
                                    View program<span className="sr-only">: {d.title}</span> <Arrow className="w-3.5 h-3.5" />
                                </Link>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}

const LEARNING_STEPS = [
    { title: 'Choose a program', text: 'Pick a mentored training program or an online course that matches your level.' },
    { title: 'Enroll', text: 'Apply for training, or create an account and pay for a course online.' },
    { title: 'Learn through structured lessons', text: 'Work through modules in order, with notes, videos and live classes in training.' },
    { title: 'Practice and complete assignments', text: 'Solve coding problems and submit work, with feedback on your answers.' },
    { title: 'Build projects', text: 'Turn what you learned into applications you can show an employer.' },
    { title: 'Prepare for career opportunities', text: 'Training students get resume reviews, mock interviews and placement support.' },
];

export function HowLearningWorks() {
    return (
        <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-16 py-20 bg-[#F8FAFC]">
            <div className="max-w-7xl mx-auto px-6 lg:px-8">
                <SectionHeader id="how-title" title="How learning works" />
                <ol className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-9">
                    {LEARNING_STEPS.map((s, i) => (
                        <li key={s.title} className="flex gap-4">
                            <span className="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center text-base font-black bg-[#2563EB] text-white" aria-hidden="true">{i + 1}</span>
                            <div>
                                <h3 className="text-base font-bold mb-1.5 text-[#0F172A]">{s.title}</h3>
                                <p className="text-sm leading-relaxed text-slate-600">{s.text}</p>
                            </div>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}

const QUOTES = ['Nishok', 'Dhilipan'].map(n => STORIES.find(s => s.name === n)!);
const VIDEO = YT_VIDEOS[1];

export function Testimonials() {
    return (
        <section aria-labelledby="testimonials-title" className="py-20 bg-white">
            <div className="max-w-7xl mx-auto px-6 lg:px-8">
                <SectionHeader id="testimonials-title" title={<>What our <span className="text-[#2563EB]">students say</span></>} />
                <div className="grid lg:grid-cols-3 gap-5">
                    {QUOTES.map(q => (
                        <figure key={q.name} className="flex flex-col bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6">
                            <blockquote className="flex-1 text-[0.95rem] text-slate-700 leading-relaxed">“{q.quote}”</blockquote>
                            <figcaption className="mt-6 flex items-center gap-3">
                                <Image src={q.image} alt="" width={48} height={48} className="w-12 h-12 rounded-full object-cover object-top" />
                                <span className="text-sm text-slate-600"><span className="block font-bold text-[#0F172A]">{q.name}</span>{q.role} at {q.company}</span>
                            </figcaption>
                        </figure>
                    ))}
                    <a href={`https://www.youtube.com/watch?v=${VIDEO.videoId}`} target="_blank" rel="noopener noreferrer" className="group flex flex-col bg-[#F8FAFC] border border-slate-200 rounded-2xl overflow-hidden hover:border-slate-300 hover:shadow-lg transition-all duration-200">
                        <span className="relative block aspect-video bg-[#0F172A]">
                            {/* eslint-disable-next-line @next/next/no-img-element -- YouTube's own thumbnail */}
                            <img src={`https://img.youtube.com/vi/${VIDEO.videoId}/hqdefault.jpg`} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
                            <span className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-lg" aria-hidden="true">
                                <svg className="w-5 h-5 text-[#0F172A] ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                            </span>
                        </span>
                        <span className="block p-5">
                            <span className="block text-sm font-bold text-[#0F172A] leading-snug">{VIDEO.title}</span>
                            <span className="mt-2 block text-sm font-semibold text-[#2563EB]">Watch on YouTube<span className="sr-only"> (opens in a new tab)</span></span>
                        </span>
                    </a>
                </div>
                <p className="mt-10 text-center"><Link href="/success-stories" className={btnWhite}>Read more success stories</Link></p>
            </div>
        </section>
    );
}

export function HomeFinalCta() {
    return (
        <section aria-labelledby="cta-title" className="relative py-20 bg-[#0F172A] overflow-hidden">
            <div className="absolute inset-0 opacity-[0.05]" style={HERO_GRID} aria-hidden="true" />
            <div className="relative max-w-3xl mx-auto px-6 lg:px-8 text-center">
                <h2 id="cta-title" className="text-3xl lg:text-4xl font-extrabold text-white mb-8 leading-tight tracking-tight text-balance">Your Journey to Becoming a Software Engineer Starts Here.</h2>
                <div className="flex flex-col sm:flex-row justify-center gap-4">
                    <Link href="/training" className={btnBlue}>Explore Training Programs <Arrow /></Link>
                    <Link href="/catalog" className={btnGhost}>Browse All Courses</Link>
                </div>
            </div>
        </section>
    );
}
