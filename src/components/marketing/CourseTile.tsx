import Link from 'next/link';
import type { CatalogCourse } from '@/types/catalog';
import { categoryLabel, difficultyLabel, formatINR, moduleWord, unitLabel } from '@/lib/catalog';
import { metaDescription } from '@/lib/seo';
import { CourseCover } from '@/components/catalog/ui';
import { Arrow } from './ui';

const CATEGORY_STYLE: Record<string, { icon: string; color: string }> = {
    web_development: { icon: '🌐', color: '#2563EB' },
    ai_ml: { icon: '🤖', color: '#22C55E' },
    data_science: { icon: '📊', color: '#0EA5E9' },
    dsa: { icon: '⚡', color: '#F97316' },
    problem_solving: { icon: '🧩', color: '#8B5CF6' },
    devops: { icon: '🚀', color: '#0891B2' },
};
const DEFAULT_STYLE = { icon: '📘', color: '#475569' };

const pill = 'text-[11px] font-medium px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-slate-200 text-slate-600 group-hover:border-slate-300 transition-colors duration-200';

/** A published course in the website's course-card design. `cover` adds the course image. */
export function CourseTile({ course, cover = false }: { course: CatalogCourse; cover?: boolean }) {
    const { icon, color } = CATEGORY_STYLE[course.category ?? ''] ?? DEFAULT_STYLE;
    const { counts } = course;
    const pills = [
        course.estimatedHours && `About ${course.estimatedHours} hours`,
        difficultyLabel(course.difficulty),
        counts.modules > 0 && `${counts.modules} ${moduleWord(course.kind, counts.modules)}`,
        counts.lessons > 0 && unitLabel(counts.unit, counts.lessons),
        counts.audioQuestions > 0 && `${counts.audioQuestions} speaking practice questions`,
        counts.assignments > 0 && `${counts.assignments} assignment${counts.assignments === 1 ? '' : 's'}`,
    ].filter(Boolean) as string[];

    return (
        <article
            className="group relative h-full bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-2xl hover:shadow-slate-200/80 hover:-translate-y-1.5 transition-all duration-300 flex flex-col"
            style={{ borderTop: `3px solid ${color}` }}
        >
            {cover && <CourseCover src={course.thumbnailUrl} kind={course.kind} sizes="aspect-[16/9]" className="bg-slate-100" />}
            <div className="p-6 flex flex-col flex-1">
                <div className="flex items-start justify-between mb-5">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0" style={{ backgroundColor: `${color}18`, border: `1px solid ${color}30` }} aria-hidden="true">
                        {icon}
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-slate-700" style={{ backgroundColor: `${color}12`, border: `1px solid ${color}40` }}>
                        {categoryLabel(course.category)}
                    </span>
                </div>
                <h3 className="text-[1.05rem] font-extrabold text-[#0F172A] mb-2 leading-snug">
                    {/* The whole card is the link target. */}
                    <Link href={`/catalog/${encodeURIComponent(course.id)}`} className="after:absolute after:inset-0">{course.title}</Link>
                </h3>
                <p className="text-slate-500 text-sm leading-relaxed mb-5 flex-1">{metaDescription(course.description, 150)}</p>
                <div className="h-px bg-slate-100 mb-4" />
                <ul className="flex flex-wrap gap-1.5 mb-5">
                    {pills.map(p => <li key={p} className={pill}>{p}</li>)}
                </ul>
                <div className="flex items-center justify-between">
                    <span className="text-lg font-extrabold text-[#0F172A]">{course.price > 0 ? formatINR(course.price) : ''}</span>
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB]" aria-hidden="true">View course <Arrow className="w-3.5 h-3.5" /></span>
                </div>
            </div>
            <div className="h-0.5 w-0 group-hover:w-full transition-all duration-500 ease-out" style={{ backgroundColor: color }} />
        </article>
    );
}
