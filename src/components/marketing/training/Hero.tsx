import { STATS } from "@/lib/marketing/content";
import { Arrow, Badge, HERO_GRID, btnBlue, btnGhost } from "../ui";

const FACTS = [
  { label: "Duration", value: "9 months, in two phases" },
  { label: "Classes", value: "Live, in small batches" },
  { label: "Campus", value: "Cuddalore, Tamil Nadu" },
  { label: "Career support", value: "Mock interviews, referrals and placement assistance" },
];

export default function Hero() {
  return (
    <section className="relative bg-[#0F172A] overflow-hidden">
      <div className="absolute inset-0 opacity-[0.06]" style={HERO_GRID} aria-hidden="true" />
      <div className="relative max-w-7xl mx-auto px-6 lg:px-8 pt-28 pb-14 grid lg:grid-cols-[1.2fr_1fr] gap-10 lg:gap-14 items-center">
        <div>
          <Badge tone="hero" live>Enrollments open</Badge>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-white leading-[1.1] tracking-tight mb-5 text-balance">
            Software engineering training, with mentors and <span className="text-[#3b82f6]">placement support</span>
          </h1>
          <p className="text-lg text-slate-300 leading-relaxed mb-8 max-w-xl">
            One career program covering web, AI, embedded systems, DSA and system design. You learn in live
            classes from mentors with real industry experience, and build projects throughout.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <a href="#apply" className={btnBlue}>Apply Now <Arrow /></a>
            <a href="#apply" className={btnGhost}>Get the Brochure</a>
          </div>
        </div>
        <dl className="rounded-2xl border border-white/10 bg-[#111c33] divide-y divide-white/10">
          {FACTS.map((f) => (
            <div key={f.label} className="px-6 py-4 flex items-baseline justify-between gap-6">
              <dt className="text-sm text-slate-400 shrink-0">{f.label}</dt>
              <dd className="text-sm font-semibold text-white text-right">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <dl className="relative border-t border-white/10 max-w-7xl mx-auto px-6 lg:px-8 py-7 grid grid-cols-2 lg:grid-cols-4 gap-6">
        {STATS.map((s) => (
          <div key={s.label} className="flex flex-col-reverse">
            <dt className="text-sm text-slate-400 mt-0.5">{s.label}</dt>
            <dd className="text-2xl font-extrabold tracking-tight" style={{ color: s.color === "#2563EB" ? "#60a5fa" : s.color }}>{s.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
