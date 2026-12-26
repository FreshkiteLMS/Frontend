import { describe, expect, it } from 'vitest';
import type { CatalogStats } from '@/types/catalog';
import { liveStats } from '../marketing/home-data';
import { COURSES, DOMAINS, PLACEMENTS } from '../marketing/content';
import { PROGRAM_SKILLS, programTopics } from '../marketing/program-skills';

const stats = { courses: 12, lessons: 300, problems: 0 } as CatalogStats;

describe('liveStats', () => {
    it('shows learner totals first when the API sends them', () => {
        const s = { ...stats, learners: { registered: 90, coursesCompleted: 7 } };
        expect(liveStats(s).map(i => i.value)).toEqual([90, 12, 7]);
    });
    it('leaves out unknown and zero figures', () => {
        expect(liveStats(stats).map(i => i.value)).toEqual([12, 300]);
        expect(liveStats(null)).toEqual([]);
    });
});

describe('marketing content', () => {
    it('gives every training program an anchor on /training', () => {
        const ids = COURSES.map(c => c.id);
        for (const d of DOMAINS) expect(ids).toContain(d.id);
    });
    it('only shows skills that are in that program’s published curriculum', () => {
        for (const d of DOMAINS) {
            expect(PROGRAM_SKILLS[d.id].length).toBeGreaterThan(3);
            for (const s of PROGRAM_SKILLS[d.id]) expect(programTopics(d.id)).toContain(s.topic);
        }
    });
    it('has the placements the homepage names', () => {
        for (const n of ['Nishok', 'Dilipan', 'Dinesh', 'Ramesh']) expect(PLACEMENTS.some(p => p.name === n)).toBe(true);
    });
});
