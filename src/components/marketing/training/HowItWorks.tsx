import { STEPS } from "@/lib/marketing/content";
import { SectionHeader } from "../ui";

export default function HowItWorks() {
  return (
    <section aria-labelledby="steps-title" className="py-16 lg:py-20 bg-white">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <SectionHeader id="steps-title" title={<>From application to <span className="text-[#2563EB]">your first software role</span></>} />
        <ol className="grid sm:grid-cols-2 lg:grid-cols-6 gap-6">
          {STEPS.map((s) => (
            <li key={s.step} className="border-t-2 border-[#2563EB] pt-4">
              <p className="text-sm font-black text-[#2563EB]" aria-hidden="true">{Number(s.step)}</p>
              <h3 className="mt-1 text-base font-bold text-[#0F172A]">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{s.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
