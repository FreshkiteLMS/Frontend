import { WHY_US } from "@/lib/marketing/content";
import { swipeItem, swipeRow } from "../ui";

export default function WhyFreshkite() {
  return (
    <>
      {/* ── Why Us Section ───────────────────────────────────────────── */}
      <section id="method" className="scroll-mt-28 py-16 lg:py-20 bg-[#0F172A] relative overflow-hidden">
        {/* Subtle grid */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `
              linear-gradient(to right, #94a3b8 1px, transparent 1px),
              linear-gradient(to bottom, #94a3b8 1px, transparent 1px)
            `,
            backgroundSize: "48px 48px",
          }}
        />
        <div className="absolute top-0 right-0 w-[400px] h-[400px] rounded-full blur-[100px] pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-6 lg:px-8">
          {/* Header */}
          <div className="max-w-2xl mb-10">
            <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-1.5 mb-6">
              <span className="text-xs font-semibold text-slate-300 tracking-wide uppercase">
                Not Like Other Training Centres
              </span>
            </div>
            <h2 className="text-3xl lg:text-4xl font-extrabold text-white mb-4 leading-tight">
              We teach the way{" "}
              <span className="text-[#2563EB]">the industry works</span>
            </h2>
            <p className="text-lg text-slate-400 leading-relaxed">
              Forget passive lectures and pre-recorded videos. At Freshkite, every class is live,
              every session is hands-on, and every student builds something real.
            </p>
          </div>

          {/* Differentiator cards */}
          <div className={`${swipeRow} sm:grid-cols-2 lg:grid-cols-3 gap-5`}>
            {WHY_US.map((item, index) => (
              <div
                key={item.title}
                className={`${swipeItem} rounded-2xl p-6 border transition-all duration-200 hover:-translate-y-0.5 ${
                  index === 0
                    ? "bg-[#2563EB] border-[#2563EB] shadow-lg shadow-[#2563EB]/20"
                    : "bg-white/[0.04] border-white/10 hover:bg-white/[0.07] hover:border-white/15"
                }`}
              >
                <div className="text-2xl mb-4">{item.icon}</div>
                <h3
                  className={`text-base font-bold mb-2 ${
                    index === 0 ? "text-white" : "text-white"
                  }`}
                >
                  {item.title}
                </h3>
                <p
                  className={`text-sm leading-relaxed ${
                    index === 0 ? "text-blue-100" : "text-slate-400"
                  }`}
                >
                  {item.description}
                </p>
              </div>
            ))}
          </div>

          {/* Bottom comparison strip */}
          <details className="group mt-8 border border-white/10 rounded-2xl bg-white/[0.02]">
            <summary className="flex items-center justify-between gap-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden px-6 py-5 text-sm font-semibold text-white">
              How Freshkite compares with a typical training centre
              <svg className="w-4 h-4 shrink-0 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
              </svg>
            </summary>
            <div className="grid sm:grid-cols-2 gap-6 px-6 pb-6">
              {/* Other centres */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-5 h-5 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                    <svg className="w-3 h-3 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Typical Training Centres
                  </span>
                </div>
                <ul className="space-y-2.5">
                  {[
                    "Pre-recorded videos, no interaction",
                    "Theory-heavy, project-light",
                    "One domain, limited scope",
                    "Large classrooms, no personal attention",
                    "Certificates with no real portfolio",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2.5 text-sm text-slate-500">
                      <div className="w-1.5 h-1.5 rounded-full bg-red-500/50 shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Freshkite */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-5 h-5 rounded-full bg-[#22C55E]/10 border border-[#22C55E]/20 flex items-center justify-center">
                    <svg className="w-3 h-3 text-[#22C55E]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span className="text-xs font-bold text-[#86efac] uppercase tracking-wider">
                    Freshkite
                  </span>
                </div>
                <ul className="space-y-2.5">
                  {[
                    "Live sessions, real-time Q&A every class",
                    "Build projects from day one",
                    "Web, AI, Embedded & DSA — full spectrum",
                    "Small batches, mentored individually",
                    "GitHub portfolio that gets you hired",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2.5 text-sm text-white/80">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#22C55E] shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </details>
        </div>
      </section>
    </>
  );
}
