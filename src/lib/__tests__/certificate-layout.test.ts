import { describe, expect, it } from 'vitest';
import { applyTextTransform, elementCorners, formatDate, insidePage, layoutText, MIN_FONT_SIZE, placeholdersIn, substitute } from '../certificate-layout';
import type { TextElement } from '@/types/certificates';

/**
 * The same cases as Backend/src/__tests__/services/certificateLayout.test.ts:
 * the editor's copy of the layout rules must give the PDF engine's answers.
 */
const measure = (t: string, s: number) => Array.from(t).length * s * 0.5;
const metrics = { ascent: 800, descent: -200, unitsPerEm: 1000 };
const style = { fontSize: 20, lineHeight: 1.2, multiline: false, autoShrink: true, align: 'center' as const, verticalAlign: 'middle' as const };

describe('layoutText (mirror of the server)', () => {
    it('keeps the size when the text fits and centres it', () => {
        const l = layoutText('Hello', { width: 200, height: 40 }, style, measure, metrics);
        expect(l.fontSize).toBe(20);
        expect(l.lines[0].x).toBeCloseTo(75);
        expect(l.lines[0].baseline).toBeCloseTo(26);
    });

    it('shrinks, then cuts with an ellipsis, never wider than the box', () => {
        const shrunk = layoutText('A very long student name indeed', { width: 100, height: 40 }, style, measure, metrics);
        expect(shrunk.shrunk).toBe(true);
        expect(shrunk.lines[0].width).toBeLessThanOrEqual(100.01);
        const cut = layoutText('A very long student name indeed', { width: 60, height: 30 }, { ...style, autoShrink: false }, measure, metrics);
        expect(cut.truncated).toBe(true);
        expect(cut.lines[0].text.endsWith('…')).toBe(true);
        const tiny = layoutText('x'.repeat(500), { width: 50, height: 10 }, style, measure, metrics);
        expect(tiny.fontSize).toBe(MIN_FONT_SIZE);
    });

    it('wraps by words exactly like the server', () => {
        const l = layoutText('one two three four\nfive', { width: 100, height: 200 }, { ...style, multiline: true, autoShrink: false, align: 'left' }, measure, metrics);
        expect(l.lines.map(x => x.text)).toEqual(['one two', 'three four', 'five']);
        const cut = layoutText('aa bb cc dd ee ff gg hh', { width: 30, height: 50 }, { ...style, multiline: true, autoShrink: false }, measure, metrics);
        expect(cut.lines).toHaveLength(2);
        expect(cut.lines[1].text.endsWith('…')).toBe(true);
    });

    it('handles placeholders, transforms and dates like the server', () => {
        expect(placeholdersIn('{{ a }} and {{b}} and {{a}}')).toEqual(['a', 'b']);
        expect(substitute('Hi {{name}}!', { name: 'Asha' })).toBe('Hi Asha!');
        expect(applyTextTransform('asha verma', 'capitalize')).toBe('Asha Verma');
        expect(formatDate('2026-12-01', 'Do MMMM YYYY')).toBe('1st December 2026');
        expect(formatDate('2026-03-04', 'DD/MM/YYYY')).toBe('04/03/2026');
    });

    it('detects elements that leave the page, rotation included', () => {
        const base = { x: 0.05, y: 0.4, width: 0.9, height: 0.1, rotation: 0 } as TextElement;
        expect(insidePage(base, 842, 595)).toBe(true);
        expect(insidePage({ ...base, rotation: 45 }, 842, 595)).toBe(false);
        expect(elementCorners({ x: 0, y: 0, width: 1, height: 1, rotation: 0 }, 100, 50)[2]).toEqual({ x: 100, y: 50 });
    });
});
