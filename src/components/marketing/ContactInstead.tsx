import { CONTACT } from "@/lib/marketing/content";

/** Shown in place of a form whose delivery service isn't configured on this deployment. */
export default function ContactInstead({ title, text }: { title: string; text: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
      <h3 className="text-xl font-bold text-[#0F172A] mb-1.5">{title}</h3>
      <p className="text-sm text-slate-500 leading-relaxed mb-6">{text}</p>
      <div className="flex flex-col gap-3">
        <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center bg-[#2563EB] text-white font-semibold px-6 py-3.5 rounded-xl hover:bg-[#1d4ed8] transition-colors text-sm">
          Chat on WhatsApp
        </a>
        <a href={`tel:+91${CONTACT.phone1}`} className="inline-flex items-center justify-center bg-white border border-slate-200 text-slate-700 font-semibold px-6 py-3.5 rounded-xl hover:border-slate-300 transition-colors text-sm">
          Call {CONTACT.phone1Display}
        </a>
      </div>
    </div>
  );
}
