import Link from 'next/link';
import type { CatalogBundle, CatalogCourse } from '@/types/catalog';
import { formatINR } from '@/lib/catalog';
import { metaDescription } from '@/lib/seo';
import { CourseCover, CoverImage } from '@/components/catalog/ui';
import { Arrow } from './ui';

const SHOWN = 4;

/** A published bundle in the website's card design. The whole card opens the bundle page, where it is bought. */
export function BundleTile({ bundle: b, courses }: { bundle: CatalogBundle; courses: CatalogCourse[] }) {
    const cover = <CourseCover src={courses[0]?.thumbnailUrl ?? null} kind={courses[0]?.kind ?? 'structured'} />;
    return (
        <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-300 hover:-translate-y-1.5 hover:border-[#2563EB]/40 hover:shadow-2xl hover:shadow-slate-200/80 motion-reduce:transform-none">
            <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
                <div className="h-full transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none" aria-hidden="true">
                    {b.imageUrl ? <CoverImage src={b.imageUrl} fallback={cover} className="h-full w-full object-cover" /> : cover}
                </div>
                <p className="absolute left-3 top-3 rounded-full bg-[#0F172A]/90 px-3 py-1 text-xs font-semibold text-white">{b.courseCount} course{b.courseCount === 1 ? '' : 's'}</p>
            </div>
            <div className="flex flex-1 flex-col p-5">
                <h3 className="text-lg font-extrabold leading-snug text-[#0F172A]">
                    <Link href={`/catalog/bundles/${encodeURIComponent(b.id)}`} className="after:absolute after:inset-0">{b.name}</Link>
                </h3>
                {b.description && <p className="mt-2 text-sm leading-relaxed text-slate-600 line-clamp-3">{metaDescription(b.description, 150)}</p>}
                <ul className="mb-5 mt-4 flex-1 space-y-2" aria-label="Courses included">
                    {courses.slice(0, SHOWN).map(c => (
                        <li key={c.id} className="flex items-start gap-2 text-sm font-medium leading-snug text-slate-700">
                            <span className="font-bold text-[#15803d]" aria-hidden="true">✓</span>{c.title}
                        </li>
                    ))}
                    {courses.length > SHOWN && <li className="pl-5 text-sm text-slate-500">and {courses.length - SHOWN} more</li>}
                </ul>
                <div className="border-t border-slate-100 pt-4">
                    <p className="flex flex-wrap items-baseline gap-x-2">
                        <span className="text-2xl font-extrabold text-[#0F172A]">{formatINR(b.price)}</span>
                        {b.savings > 0 && <span className="text-sm text-slate-500 line-through"><span className="sr-only">Bought separately: </span>{formatINR(b.combinedPrice)}</span>}
                    </p>
                    <p className="mt-1 min-h-4 text-xs font-semibold text-[#15803d]">{b.savings > 0 && `Save ${formatINR(b.savings)} vs. buying separately`}</p>
                    <span className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white transition-colors group-hover:bg-[#1d4ed8]" aria-hidden="true">View Bundle <Arrow /></span>
                </div>
            </div>
        </article>
    );
}
