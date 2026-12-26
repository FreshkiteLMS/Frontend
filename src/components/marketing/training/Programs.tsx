import Link from "next/link";
import { COURSES, DOMAINS, PHASES } from "@/lib/marketing/content";
import { SectionHeader, btnBlue, btnWhite } from "../ui";

const SECTIONS = [
  { href: "#programs", label: "Programs" },
  { href: "#placements", label: "Placements" },
  { href: "#curriculum", label: "Curriculum" },
  { href: "#method", label: "How we teach" },
  { href: "#fees", label: "Fees" },
  { href: "#team", label: "Mentors" },
];

/** Stays under the site header, so every part of this long page is one tap away. */
export function SectionNav() {
  return (
    <nav aria-label="On this page" className="sticky top-16 z-30 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 flex items-center gap-4">
        <ul className="flex-1 min-w-0 flex gap-6 overflow-x-auto scrollbar-hide">
          {SECTIONS.map((s) => (
            <li key={s.href}>
              <a href={s.href} className="block py-3.5 text-sm font-medium text-slate-600 hover:text-[#2563EB] whitespace-nowrap transition-colors">{s.label}</a>
            </li>
          ))}
        </ul>
        <a href="#apply" className="shrink-0 bg-[#2563EB] text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-[#1d4ed8] transition-colors">Apply</a>
      </div>
    </nav>
  );
}

/** DSA and system design are one program on the homepage and two courses here, so its outcomes are split. */
const outcomesOf = (id: string) => {
  const joint = DOMAINS.find((d) => d.id === "dsa")!.outcomes;
  if (id === "dsa") return joint.slice(0, 1);
  if (id === "system-design") return joint.slice(1);
  return DOMAINS.find((d) => d.id === id)?.outcomes;
};

export function Programs() {
  return (
    <section id="programs" aria-labelledby="programs-title" className="scroll-mt-28 py-16 lg:py-20 bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <SectionHeader id="programs-title" title={<>Six courses. <span className="text-[#2563EB]">One program.</span></>}>
          Enroll once for all six courses, with lifetime access that includes future course updates.
        </SectionHeader>
        <ul className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
          {COURSES.map((c) => (
            <li key={c.id} id={c.id} className="scroll-mt-32 bg-white border border-slate-200 rounded-2xl p-6 target:border-[#2563EB] target:ring-2 target:ring-[#2563EB]/20">
              <div className="flex items-center gap-3 mb-3">
                <span className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl shrink-0" style={{ backgroundColor: `${c.color}18`, border: `1px solid ${c.color}40` }} aria-hidden="true">{c.icon}</span>
                <div>
                  <h3 className="text-base font-extrabold text-[#0F172A] leading-snug">{c.title}</h3>
                  <p className="text-xs font-medium text-slate-500">{c.duration}</p>
                </div>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">{c.description}</p>
              {outcomesOf(c.id) && (
                <ul className="mt-4 space-y-1.5">
                  {outcomesOf(c.id)!.map((o) => (
                    <li key={o} className="flex items-start gap-2 text-sm text-slate-700 leading-snug">
                      <span className="text-[#15803d] font-bold" aria-hidden="true">✓</span>{o}
                    </li>
                  ))}
                </ul>
              )}
              <details className="group mt-4 border-t border-slate-100 pt-3">
                <summary className="flex items-center justify-between cursor-pointer list-none [&::-webkit-details-marker]:hidden py-1.5 text-sm font-semibold text-[#2563EB]">
                  <span>{c.topics.length} topics covered<span className="sr-only"> in {c.title}</span></span>
                  <svg className="w-4 h-4 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                  </svg>
                </summary>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {c.topics.map((t) => (
                    <li key={t} className="text-xs font-medium px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-slate-200 text-slate-600">{t}</li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Curriculum() {
  return (
    <section id="curriculum" aria-labelledby="curriculum-title" className="scroll-mt-28 py-16 lg:py-20 bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <SectionHeader id="curriculum-title" title={<>A nine-month path, <span className="text-[#2563EB]">in two phases</span></>} />
        <ol className="grid lg:grid-cols-2 gap-5">
          {PHASES.map((p) => (
            <li key={p.title} className="bg-white border border-slate-200 rounded-2xl p-7">
              <div className="flex items-baseline justify-between gap-4 mb-4">
                <h3 className="text-lg font-extrabold text-[#0F172A]">{p.title}</h3>
                <p className="text-sm font-semibold text-[#2563EB] whitespace-nowrap">{p.length}</p>
              </div>
              <ul className="space-y-2">
                {p.items.map((i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-slate-600 leading-relaxed">
                    <span className="text-[#15803d] font-bold" aria-hidden="true">✓</span>{i}
                  </li>
                ))}
              </ul>
              <h4 className="mt-5 pt-5 border-t border-slate-100 text-sm font-bold text-[#0F172A]">Projects you build</h4>
              <ul className="mt-2 space-y-1.5 list-disc pl-5 text-sm text-slate-600">
                {p.projects.map((x) => <li key={x}>{x}</li>)}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Ways to join. The program fee isn't published, so the page says how to get it rather than quoting one. */
export function Fees() {
  const options = [
    {
      title: "Career training program", price: "Fee shared when you apply",
      points: ["All six courses with lifetime access", "Live classes and mentors", "Career preparation and placement support"],
      cta: { href: "#apply", label: "Apply Now", primary: true },
    },
    {
      title: "Online courses", price: "Priced per course",
      points: ["Self-paced, in your browser", "Buy one course or a bundle", "Coding practice and progress tracking"],
      cta: { href: "/catalog", label: "See Course Prices", primary: false },
    },
    {
      title: "One-week Java training", price: "Free",
      points: ["For college students", "Java and problem-solving basics", "Three-month internship for students who perform well"],
      cta: { href: "/register", label: "Register for Free", primary: false },
    },
  ];
  return (
    <section id="fees" aria-labelledby="fees-title" className="scroll-mt-28 pt-16 lg:pt-20 bg-white">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <SectionHeader id="fees-title" title={<>Fees and <span className="text-[#2563EB]">ways to join</span></>} />
        <ul className="grid lg:grid-cols-3 gap-5">
          {options.map((o) => (
            <li key={o.title} className={`flex flex-col rounded-2xl p-7 border bg-white ${o.cta.primary ? "border-[#2563EB] ring-1 ring-[#2563EB]" : "border-slate-200"}`}>
              <h3 className="text-sm font-semibold text-slate-600">{o.title}</h3>
              <p className="mt-1 text-xl font-extrabold text-[#0F172A] tracking-tight">{o.price}</p>
              <ul className="mt-5 mb-7 space-y-2 flex-1">
                {o.points.map((p) => (
                  <li key={p} className="flex items-start gap-2.5 text-sm text-slate-600">
                    <span className="text-[#15803d] font-bold" aria-hidden="true">✓</span>{p}
                  </li>
                ))}
              </ul>
              <Link href={o.cta.href} className={o.cta.primary ? btnBlue : btnWhite}>{o.cta.label}</Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
