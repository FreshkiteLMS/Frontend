import type { CatalogStats } from '@/types/catalog';

/** Live totals for the homepage strip, most meaningful first. Unknown or zero figures are left out, never guessed. */
export function liveStats(s: CatalogStats | null | undefined, limit = 3): { value: number; label: string }[] {
    if (!s) return [];
    return [
        { value: s.learners?.registered ?? 0, label: 'Registered students' },
        { value: s.courses, label: s.courses === 1 ? 'Published course' : 'Published courses' },
        { value: s.learners?.coursesCompleted ?? 0, label: 'Courses completed by students' },
        { value: s.lessons, label: 'Structured lessons' },
        { value: s.problems, label: 'Coding problems' },
    ].filter(i => i.value > 0).slice(0, limit);
}
